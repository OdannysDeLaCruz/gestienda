// Helpers de formato compartidos por la UI del tendero. Mismo criterio de
// formato de dinero que ya usa `lib/whatsapp.ts` (es-CO, 2 decimales), para
// que los montos se vean igual en pantalla y en los mensajes de WhatsApp.

export function formatMoney(monto: number): string {
  return `$${monto.toLocaleString("es-CO", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDate(fecha: Date | string): string {
  const date = typeof fecha === "string" ? new Date(fecha) : fecha;
  return date.toLocaleDateString("es-CO", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatDateTime(fecha: Date | string): string {
  const date = typeof fecha === "string" ? new Date(fecha) : fecha;
  return date.toLocaleString("es-CO", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
