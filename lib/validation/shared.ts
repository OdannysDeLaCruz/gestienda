import { z } from "zod";

// Los montos de dinero se persisten como Decimal(12, 2) — restringe el input
// a 2 decimales aquí también, para no dejar que un valor como `10.005` se
// cuele y produzca drift al compararlo con `round2`/Decimal más adelante.
export const montoPositivoSchema = z
  .number()
  .positive("El monto debe ser mayor a 0")
  .multipleOf(0.01, "El monto no puede tener más de 2 decimales");

export const montoNoNegativoSchema = z
  .number()
  .nonnegative("El monto no puede ser negativo")
  .multipleOf(0.01, "El monto no puede tener más de 2 decimales");
