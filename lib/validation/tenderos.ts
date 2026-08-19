import { z } from "zod";

export const invitarTenderoSchema = z.object({
  tiendaId: z.string().min(1, "Falta la tienda"),
  email: z.email("Correo inválido"),
});

export type InvitarTenderoInput = z.infer<typeof invitarTenderoSchema>;
