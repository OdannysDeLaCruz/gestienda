import { z } from "zod";

export const generarNotificacionSchema = z.object({
  cuentaFiadoId: z.string().min(1, "Falta la cuenta"),
  tipo: z.enum(["RECORDATORIO", "COMPROBANTE"]),
  // Requerido cuando tipo === "COMPROBANTE" (validado en la Server Action,
  // donde ya se tiene la cuenta cargada para verificar que el pago le
  // pertenezca).
  pagoId: z.string().min(1).optional(),
});

export type GenerarNotificacionInput = z.infer<
  typeof generarNotificacionSchema
>;
