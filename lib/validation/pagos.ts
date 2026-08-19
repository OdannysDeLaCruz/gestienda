import { z } from "zod";
import { montoPositivoSchema } from "@/lib/validation/shared";

export const registrarPagoSchema = z.object({
  cuentaFiadoId: z.string().min(1, "Falta la cuenta"),
  monto: montoPositivoSchema,
  metodo: z.enum(["EFECTIVO", "NEQUI", "TRANSFERENCIA", "OTRO"]),
});

export type RegistrarPagoInput = z.infer<typeof registrarPagoSchema>;
