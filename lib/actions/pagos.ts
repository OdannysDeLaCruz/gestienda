"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, getTiendaAccess } from "@/lib/auth/dal";
import { ok, fail, round2, type ActionResult } from "@/lib/actions/types";
import {
  registrarPagoSchema,
  type RegistrarPagoInput,
} from "@/lib/validation/pagos";

/** Errores de negocio que se resuelven dentro de la transacción y se traducen a `fail()` afuera. */
class PagoDomainError extends Error {
  constructor(
    message: string,
    readonly code: "CUENTA_NO_EXISTE" | "CUENTA_CERRADA" | "SOBREPAGO"
  ) {
    super(message);
  }
}

/**
 * Registra un abono a una CuentaFiado. Dentro de una transacción: toma un
 * lock de fila sobre la CuentaFiado (`SELECT ... FOR UPDATE`), crea el Pago,
 * recalcula `totalPagado` como la suma de TODOS los pagos de esa cuenta
 * (evita drift acumulado), y si `totalPagado >= total` cierra la cuenta
 * (`estado: CERRADA`, `cerradaAt: now()`).
 *
 * CORRECCIÓN (revisión de seguridad): el chequeo de estado/sobrepago se hizo
 * primero fuera de la transacción, contra un snapshot ya potencialmente
 * obsoleto. Bajo dos abonos concurrentes a la misma cuenta, ambos podían leer
 * un `totalPagado` que no incluía el pago del otro (el `aggregate` corría sin
 * ningún lock), pasar el chequeo de sobrepago con datos viejos, y el último
 * `update` en terminar sobrescribía el `totalPagado` del otro ("lost
 * update"): un pago quedaba insertado en la tabla `Pago` pero desaparecía del
 * acumulado, dejando la cuenta con saldo pendiente incorrecto o sin cerrar
 * pese a estar saldada. El fix: todo (lock, chequeo de estado, chequeo de
 * sobrepago, insert, recálculo, cierre) ocurre ahora DENTRO de la misma
 * transacción, después de tomar el lock de fila, así un segundo pago
 * concurrente queda bloqueado hasta que el primero haga commit y ve datos
 * frescos al reanudar.
 *
 * DECISIÓN DE PRODUCTO (no explícita en el plan): NO se permite sobrepago.
 * Un abono que dejaría `totalPagado > total` se rechaza, informando el
 * máximo permitido (el saldo pendiente). Si en el futuro se quiere permitir
 * vueltos/sobrepago, este es el único punto a tocar.
 */
export async function registrarPago(
  input: RegistrarPagoInput
): Promise<ActionResult<{ pagoId: string; cerrada: boolean }>> {
  const user = await getCurrentUser();
  if (!user) return fail("No autenticado.");

  const parsed = registrarPagoSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Datos inválidos.");
  }
  const { cuentaFiadoId, monto, metodo } = parsed.data;

  // Resuelve tiendaId desde la cuenta para poder autorizar (sin lock, solo
  // lectura para saber a qué tienda pertenece; el lock real ocurre dentro
  // de la transacción, sobre la fila que sí se va a modificar).
  const cuentaParaAuth = await prisma.cuentaFiado.findUnique({
    where: { id: cuentaFiadoId },
    select: { tiendaId: true },
  });
  if (!cuentaParaAuth) return fail("La cuenta no existe.");

  const acceso = await getTiendaAccess(user.id, cuentaParaAuth.tiendaId);
  if (!acceso.allowed) return fail("No tienes acceso a esta cuenta.");

  try {
    const resultado = await prisma.$transaction(async (tx) => {
      // Lock de fila: serializa pagos concurrentes a la misma cuenta.
      // Prisma no expone FOR UPDATE en su API fluida, así que va crudo.
      const locked = await tx.$queryRaw<
        { id: string; estado: string; total: unknown }[]
      >`SELECT "id", "estado", "total" FROM "cuenta_fiado" WHERE "id" = ${cuentaFiadoId} FOR UPDATE`;

      const cuenta = locked[0];
      if (!cuenta) throw new PagoDomainError("La cuenta no existe.", "CUENTA_NO_EXISTE");
      if (cuenta.estado === "CERRADA") {
        throw new PagoDomainError(
          "Esta cuenta ya está cerrada; no se pueden registrar más pagos.",
          "CUENTA_CERRADA"
        );
      }

      const total = round2(Number(cuenta.total));

      // Crea el Pago.
      const pago = await tx.pago.create({
        data: {
          cuentaFiadoId,
          monto,
          metodo,
          registradoById: user.id,
        },
        select: { id: true },
      });

      // Recalcula totalPagado como la suma de TODOS los pagos de la cuenta
      // (no se acumula sobre el valor previo, para evitar drift), ya bajo
      // el lock de fila tomado arriba — ningún otro pago concurrente puede
      // colarse entre este cálculo y el `update` de más abajo.
      const agregados = await tx.pago.aggregate({
        where: { cuentaFiadoId },
        _sum: { monto: true },
      });
      const nuevoTotalPagado = round2(Number(agregados._sum.monto ?? 0));

      if (nuevoTotalPagado > total) {
        const saldoAntes = round2(total - (nuevoTotalPagado - monto));
        throw new PagoDomainError(
          `El abono máximo permitido es $${saldoAntes.toFixed(2)} (saldo pendiente).`,
          "SOBREPAGO"
        );
      }

      // Cierre automático si se completó el 100%.
      const cerrada = nuevoTotalPagado >= total;

      await tx.cuentaFiado.update({
        where: { id: cuentaFiadoId },
        data: {
          totalPagado: nuevoTotalPagado,
          ...(cerrada ? { estado: "CERRADA", cerradaAt: new Date() } : {}),
        },
      });

      return { pagoId: pago.id, cerrada };
    });

    revalidatePath(`/dashboard/t/${cuentaParaAuth.tiendaId}/cuentas/${cuentaFiadoId}`);
    revalidatePath(`/dashboard/t/${cuentaParaAuth.tiendaId}/cuentas`);
    return ok(resultado);
  } catch (error) {
    if (error instanceof PagoDomainError) {
      return fail(error.message);
    }
    console.error("registrarPago", error);
    return fail("No se pudo registrar el pago. Intenta de nuevo.");
  }
}
