"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { Prisma, type CuentaEstado } from "@/generated/prisma/client";
import { getCurrentUser, getTiendaAccess } from "@/lib/auth/dal";
import { ok, fail, round2, type ActionResult } from "@/lib/actions/types";
import {
  crearCuentaFiadoSchema,
  type CrearCuentaFiadoInput,
} from "@/lib/validation/cuentas";

// Mensaje de negocio único para "el cliente ya tiene una cuenta abierta" —
// se usa tanto en el chequeo aplicativo (findFirst dentro de la tx) como al
// capturar la violación del índice único parcial en la base de datos
// (backstop, ver comentario en prisma/schema.prisma).
const ERROR_CUENTA_ABIERTA_EXISTENTE =
  "Este cliente ya tiene una cuenta de fiado abierta. Ciérrala antes de abrir una nueva.";

/** Señal de control para abortar la transacción cuando ya hay una cuenta ABIERTA. */
class CuentaAbiertaExistenteError extends Error {}

export async function crearCuentaFiado(
  input: CrearCuentaFiadoInput
): Promise<ActionResult<{ cuentaId: string }>> {
  const user = await getCurrentUser();
  if (!user) return fail("No autenticado.");

  const parsed = crearCuentaFiadoSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Datos inválidos.");
  }
  const { clienteId, tiendaId, modo, items, totalManual } = parsed.data;

  const acceso = await getTiendaAccess(user.id, tiendaId);
  if (!acceso.allowed) return fail("No tienes acceso a esta tienda.");

  // El cliente debe pertenecer a esta tienda (evita cruzar IDs entre tiendas).
  const cliente = await prisma.cliente.findFirst({
    where: { id: clienteId, tiendaId },
    select: { id: true },
  });
  if (!cliente) return fail("El cliente no existe en esta tienda.");

  try {
    const cuentaId = await prisma.$transaction(async (tx) => {
      // (b) Capa aplicativa de la regla "no se puede abrir una cuenta nueva
      // si el cliente ya tiene una abierta" (backstop en DB: índice único
      // parcial `CuentaFiado_clienteId_abierta_unique`).
      const abierta = await tx.cuentaFiado.findFirst({
        where: { clienteId, estado: "ABIERTA" },
        select: { id: true },
      });
      if (abierta) {
        throw new CuentaAbiertaExistenteError();
      }

      // (c) Cálculo del total según el modo.
      const total =
        modo === "ITEMS"
          ? round2(
              (items ?? []).reduce(
                (acc, item) => acc + item.precio * item.cantidad,
                0
              )
            )
          : (totalManual as number);

      // (d) Crea la CuentaFiado (+ items anidados si modo === ITEMS).
      const cuenta = await tx.cuentaFiado.create({
        data: {
          clienteId,
          tiendaId,
          modo,
          total,
          createdById: user.id,
          items:
            modo === "ITEMS"
              ? {
                  create: (items ?? []).map((item) => ({
                    productoId: item.productoId ?? null,
                    nombre: item.nombre,
                    precio: item.precio,
                    cantidad: item.cantidad,
                  })),
                }
              : undefined,
        },
        select: { id: true },
      });

      return cuenta.id;
    });

    revalidatePath(`/dashboard/t/${tiendaId}/clientes/${clienteId}`);
    revalidatePath(`/dashboard/t/${tiendaId}/cuentas`);
    return ok({ cuentaId });
  } catch (error) {
    if (error instanceof CuentaAbiertaExistenteError) {
      return fail(ERROR_CUENTA_ABIERTA_EXISTENTE);
    }

    // Backstop: violación del índice único parcial creado a mano en la DB
    // (no existe en el DSL de Prisma, ver prisma/schema.prisma). Según el
    // motor/versión, Prisma puede mapear esto a P2002 (constraint
    // conocida) o dejarlo pasar como P2010 (fallo al ejecutar el statement
    // raw) con el nombre del índice en `meta`/`message`. Cubrimos ambos
    // por robustez, buscando el nombre del índice en el error.
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      const detalle = `${JSON.stringify(error.meta ?? {})} ${error.message}`;
      const esViolacionIndiceParcial =
        (error.code === "P2002" || error.code === "P2010") &&
        detalle.includes("CuentaFiado_clienteId_abierta_unique");
      if (esViolacionIndiceParcial) {
        return fail(ERROR_CUENTA_ABIERTA_EXISTENTE);
      }
    }

    console.error("crearCuentaFiado", error);
    return fail("No se pudo crear la cuenta de fiado. Intenta de nuevo.");
  }
}

export async function listarCuentas(
  tiendaId: string,
  filtro?: CuentaEstado
) {
  const user = await getCurrentUser();
  if (!user) return fail("No autenticado.");

  const acceso = await getTiendaAccess(user.id, tiendaId);
  if (!acceso.allowed) return fail("No tienes acceso a esta tienda.");

  try {
    const cuentas = await prisma.cuentaFiado.findMany({
      where: { tiendaId, ...(filtro ? { estado: filtro } : {}) },
      orderBy: { createdAt: "desc" },
      include: {
        cliente: { select: { id: true, nombre: true, telefono: true } },
      },
    });

    return ok(
      cuentas.map((cuenta) => ({
        ...cuenta,
        total: Number(cuenta.total),
        totalPagado: Number(cuenta.totalPagado),
      }))
    );
  } catch (error) {
    console.error("listarCuentas", error);
    return fail("No se pudieron cargar las cuentas.");
  }
}

/** Cuenta con items, pagos, cliente y tienda, para la vista de detalle. */
export async function obtenerCuenta(cuentaId: string) {
  const user = await getCurrentUser();
  if (!user) return fail("No autenticado.");

  const cuenta = await prisma.cuentaFiado.findUnique({
    where: { id: cuentaId },
    include: {
      cliente: true,
      tienda: true,
      items: { orderBy: { createdAt: "asc" } },
      pagos: { orderBy: { fecha: "desc" } },
    },
  });
  if (!cuenta) return fail("La cuenta no existe.");

  const acceso = await getTiendaAccess(user.id, cuenta.tiendaId);
  if (!acceso.allowed) return fail("No tienes acceso a esta cuenta.");

  return ok({
    ...cuenta,
    total: Number(cuenta.total),
    totalPagado: Number(cuenta.totalPagado),
    items: cuenta.items.map((item) => ({
      ...item,
      precio: Number(item.precio),
    })),
    pagos: cuenta.pagos.map((pago) => ({
      ...pago,
      monto: Number(pago.monto),
    })),
  });
}
