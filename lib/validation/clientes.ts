import { z } from "zod";

export const crearClienteSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(2, "El nombre del cliente es muy corto")
    .max(150, "El nombre del cliente es muy largo"),
  // Opcional: si se envía, debe parecer un teléfono real. La UI debe omitir
  // el campo (no enviar cadena vacía) cuando el cliente no da su teléfono.
  telefono: z
    .string()
    .trim()
    .min(7, "El teléfono es muy corto")
    .max(20, "El teléfono es muy largo")
    .optional(),
});

export type CrearClienteInput = z.infer<typeof crearClienteSchema>;

export const actualizarClienteSchema = crearClienteSchema;
export type ActualizarClienteInput = z.infer<typeof actualizarClienteSchema>;
