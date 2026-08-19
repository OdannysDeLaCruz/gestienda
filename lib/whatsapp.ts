// Builders de texto para los mensajes de WhatsApp (recordatorio / comprobante)
// y del enlace `wa.me` con el mensaje prellenado. Son funciones puras, sin
// `'use server'` — no tocan la DB ni requieren sesión; las Server Actions de
// `lib/actions/notificaciones.ts` las usan para armar el mensaje antes de
// registrar la `Notificacion` de trazabilidad.

export interface ClienteWhatsApp {
  nombre: string;
  telefono: string;
}

export interface CuentaWhatsApp {
  total: number;
  totalPagado: number;
  tiendaNombre: string;
}

export interface PagoWhatsApp {
  monto: number;
  fecha: Date;
}

function formatearMonto(monto: number): string {
  return monto.toLocaleString("es-CO", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatearFecha(fecha: Date): string {
  return fecha.toLocaleDateString("es-CO", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

/** Mensaje para pedirle a un cliente que abone/cancele su saldo pendiente. */
export function construirMensajeRecordatorio(
  cliente: ClienteWhatsApp,
  cuenta: CuentaWhatsApp
): string {
  const saldo = Math.max(cuenta.total - cuenta.totalPagado, 0);

  return (
    `Hola ${cliente.nombre}, te saluda ${cuenta.tiendaNombre}. ` +
    `Te recordamos que tienes un saldo pendiente de fiado por $${formatearMonto(saldo)}. ` +
    `Cuando puedas, te esperamos para abonar o cancelar. ¡Gracias!`
  );
}

/** Mensaje que confirma un abono recién registrado y el saldo restante. */
export function construirMensajeComprobante(
  cliente: ClienteWhatsApp,
  pago: PagoWhatsApp,
  cuenta: CuentaWhatsApp
): string {
  const saldo = Math.max(cuenta.total - cuenta.totalPagado, 0);
  const estado =
    saldo <= 0
      ? "Con este abono tu cuenta de fiado quedó completamente pagada. ¡Gracias por tu confianza!"
      : `Tu saldo pendiente ahora es de $${formatearMonto(saldo)}.`;

  return (
    `Hola ${cliente.nombre}, te confirmamos desde ${cuenta.tiendaNombre} que recibimos tu abono ` +
    `de $${formatearMonto(pago.monto)} el ${formatearFecha(pago.fecha)}. ${estado}`
  );
}

/**
 * Enlace `wa.me` con el mensaje prellenado. El tendero lo abre y lo envía
 * manualmente desde su propio WhatsApp (sin integración de WhatsApp
 * Business API en esta fase).
 */
export function construirEnlaceWhatsApp(
  telefono: string,
  mensaje: string
): string {
  const telefonoLimpio = telefono.replace(/\D/g, "");
  return `https://wa.me/${telefonoLimpio}?text=${encodeURIComponent(mensaje)}`;
}
