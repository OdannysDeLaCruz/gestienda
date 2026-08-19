"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, getTiendaAccess } from "@/lib/auth/dal";
import { ok, fail, type ActionResult } from "@/lib/actions/types";
import {
  construirMensajeRecordatorio,
  construirMensajeComprobante,
  construirEnlaceWhatsApp,
} from "@/lib/whatsapp";
import {
  generarNotificacionSchema,
  type GenerarNotificacionInput,
} from "@/lib/validation/notificaciones";

/**
 * Arma el mensaje (recordatorio o comprobante) con `lib/whatsapp.ts`, deja
 * un registro `Notificacion` para trazabilidad, y devuelve el enlace
 * `wa.me` + el mensaje para que la UI lo abra (el envío real lo hace el
 * tendero manualmente desde su propio WhatsApp).
 */
export async function generarNotificacion(
  input: GenerarNotificacionInput
): Promise<ActionResult<{ enlaceWhatsApp: string; mensaje: string }>> {
  const user = await getCurrentUser();
  if (!user) return fail("No autenticado.");

  const parsed = generarNotificacionSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Datos inválidos.");
  }
  const { cuentaFiadoId, tipo, pagoId } = parsed.data;

  const cuenta = await prisma.cuentaFiado.findUnique({
    where: { id: cuentaFiadoId },
    include: { cliente: true, tienda: true },
  });
  if (!cuenta) return fail("La cuenta no existe.");

  const acceso = await getTiendaAccess(user.id, cuenta.tiendaId);
  if (!acceso.allowed) return fail("No tienes acceso a esta cuenta.");

  if (!cuenta.cliente.telefono) {
    return fail("Este cliente no tiene un teléfono registrado.");
  }

  const total = Number(cuenta.total);
  const totalPagado = Number(cuenta.totalPagado);
  const clienteWhatsApp = {
    nombre: cuenta.cliente.nombre,
    telefono: cuenta.cliente.telefono,
  };
  const cuentaWhatsApp = { total, totalPagado, tiendaNombre: cuenta.tienda.name };

  let mensaje: string;

  if (tipo === "RECORDATORIO") {
    mensaje = construirMensajeRecordatorio(clienteWhatsApp, cuentaWhatsApp);
  } else {
    if (!pagoId) {
      return fail("Falta indicar el pago para generar el comprobante.");
    }
    const pago = await prisma.pago.findFirst({
      where: { id: pagoId, cuentaFiadoId },
    });
    if (!pago) return fail("El pago no existe en esta cuenta.");

    mensaje = construirMensajeComprobante(
      clienteWhatsApp,
      { monto: Number(pago.monto), fecha: pago.fecha },
      cuentaWhatsApp
    );
  }

  const enlaceWhatsApp = construirEnlaceWhatsApp(
    cuenta.cliente.telefono,
    mensaje
  );

  try {
    await prisma.notificacion.create({
      data: {
        cuentaFiadoId,
        tipo,
        mensaje,
        telefono: cuenta.cliente.telefono,
        generadaById: user.id,
      },
    });

    revalidatePath(`/dashboard/t/${cuenta.tiendaId}/cuentas/${cuentaFiadoId}`);
    return ok({ enlaceWhatsApp, mensaje });
  } catch (error) {
    console.error("generarNotificacion", error);
    return fail("No se pudo registrar la notificación.");
  }
}
