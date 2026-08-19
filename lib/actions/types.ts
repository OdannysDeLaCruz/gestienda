// Tipo de resultado compartido por todas las Server Actions de dominio
// (Fase 2). Los errores de validación/negocio esperados (input inválido,
// falta de autorización, reglas de negocio como "cliente ya tiene cuenta
// abierta") se devuelven como `{ ok: false, error }` en vez de lanzar
// excepciones — las excepciones se reservan para bugs reales (errores no
// controlados de Prisma, etc.), que sí deben propagar y aparecer como error
// genérico en el cliente / logs del servidor.
export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export function ok<T>(data: T): ActionResult<T> {
  return { ok: true, data };
}

export function fail(error: string): ActionResult<never> {
  return { ok: false, error };
}

// Prisma usa `Decimal` (decimal.js) para columnas `Decimal(12, 2)`. Esas
// instancias no son serializables tal cual a través del límite Server
// Action / RSC (React Flight no sabe serializar clases arbitrarias), así
// que toda Server Action que lee dinero desde la DB debe convertir a
// `number` con `Number(valorDecimal)` antes de devolverlo en el
// `ActionResult`. `round2` se usa además para evitar drift de punto
// flotante al sumar montos en JS (ej. total de items, recálculo de
// totalPagado) antes de persistir o comparar esos números.
export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
