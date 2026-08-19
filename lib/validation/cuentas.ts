import { z } from "zod";
import {
  montoNoNegativoSchema,
  montoPositivoSchema,
} from "@/lib/validation/shared";

// Item de una CuentaFiado en modo ITEMS. `productoId` ausente = item libre
// (nombre/precio escritos a mano, no viene del catálogo global).
const cuentaFiadoItemSchema = z.object({
  productoId: z.string().min(1).optional(),
  nombre: z
    .string()
    .trim()
    .min(1, "El nombre del item es obligatorio")
    .max(200, "El nombre del item es muy largo"),
  precio: montoNoNegativoSchema,
  cantidad: z.number().int().positive("La cantidad debe ser mayor a 0"),
});

export const crearCuentaFiadoSchema = z
  .object({
    clienteId: z.string().min(1, "Falta el cliente"),
    tiendaId: z.string().min(1, "Falta la tienda"),
    modo: z.enum(["ITEMS", "TOTAL"]),
    items: z.array(cuentaFiadoItemSchema).optional(),
    totalManual: montoPositivoSchema.optional(),
  })
  .superRefine((data, ctx) => {
    if (data.modo === "ITEMS" && (!data.items || data.items.length === 0)) {
      ctx.addIssue({
        code: "custom",
        message: "Agrega al menos un item para una cuenta en modo ITEMS.",
        path: ["items"],
      });
    }
    if (data.modo === "TOTAL" && data.totalManual === undefined) {
      ctx.addIssue({
        code: "custom",
        message: "Ingresa el total manual para una cuenta en modo TOTAL.",
        path: ["totalManual"],
      });
    }
  });

export type CrearCuentaFiadoInput = z.infer<typeof crearCuentaFiadoSchema>;

export const filtroCuentaEstadoSchema = z.enum(["ABIERTA", "CERRADA"]);
export type FiltroCuentaEstado = z.infer<typeof filtroCuentaEstadoSchema>;
