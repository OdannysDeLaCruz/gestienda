import { z } from "zod";
import { montoNoNegativoSchema } from "@/lib/validation/shared";

export const crearProductoSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(2, "El nombre del producto es muy corto")
    .max(150, "El nombre del producto es muy largo"),
});

export type CrearProductoInput = z.infer<typeof crearProductoSchema>;

export const editarProductoSchema = crearProductoSchema;
export type EditarProductoInput = z.infer<typeof editarProductoSchema>;

export const ponerPrecioTiendaSchema = z.object({
  tiendaId: z.string().min(1, "Falta la tienda"),
  productoId: z.string().min(1, "Falta el producto"),
  precio: montoNoNegativoSchema,
});

export type PonerPrecioTiendaInput = z.infer<typeof ponerPrecioTiendaSchema>;
