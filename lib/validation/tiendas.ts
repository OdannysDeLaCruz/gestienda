import { z } from "zod";

export const crearTiendaSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(2, "El nombre de la tienda es muy corto")
    .max(120, "El nombre de la tienda es muy largo"),
});

export type CrearTiendaInput = z.infer<typeof crearTiendaSchema>;
