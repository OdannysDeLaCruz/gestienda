"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, getTiendaAccess } from "@/lib/auth/dal";
import { ok, fail, type ActionResult } from "@/lib/actions/types";
import {
  crearProductoSchema,
  type CrearProductoInput,
  editarProductoSchema,
  type EditarProductoInput,
  ponerPrecioTiendaSchema,
  type PonerPrecioTiendaInput,
} from "@/lib/validation/productos";

/**
 * DECISIÓN DE PRODUCTO (usuario, al eliminar Organización): el catálogo
 * global de productos lo crea y cura ÚNICAMENTE el superadmin de la
 * plataforma. Los tenderos solo pueden buscar en el catálogo y ponerle su
 * propio precio a un producto existente (`ponerPrecioTienda`), nunca crear
 * productos nuevos — evita catálogos inconsistentes/duplicados entre tiendas.
 */
export async function crearProducto(
  input: CrearProductoInput
): Promise<ActionResult<{ productoId: string }>> {
  const user = await getCurrentUser();
  if (!user) return fail("No autenticado.");
  if (user.platformRole !== "SUPERADMIN") return fail("No autorizado.");

  const parsed = crearProductoSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Datos inválidos.");
  }

  try {
    const producto = await prisma.producto.create({
      data: { nombre: parsed.data.nombre, createdById: user.id },
      select: { id: true },
    });

    revalidatePath("/admin/productos");
    return ok({ productoId: producto.id });
  } catch (error) {
    console.error("crearProducto", error);
    return fail("No se pudo crear el producto.");
  }
}

/** El superadmin puede renombrar cualquier producto del catálogo global. */
export async function editarProducto(
  productoId: string,
  input: EditarProductoInput
): Promise<ActionResult<{ productoId: string }>> {
  const user = await getCurrentUser();
  if (!user) return fail("No autenticado.");
  if (user.platformRole !== "SUPERADMIN") return fail("No autorizado.");

  const parsed = editarProductoSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Datos inválidos.");
  }

  try {
    await prisma.producto.update({
      where: { id: productoId },
      data: { nombre: parsed.data.nombre },
    });

    revalidatePath("/admin/productos");
    return ok({ productoId });
  } catch (error) {
    console.error("editarProducto", error);
    return fail("No se pudo actualizar el producto.");
  }
}

/**
 * El superadmin puede eliminar un producto del catálogo global. Es seguro:
 * `CuentaFiadoItem.productoId` tiene `onDelete: SetNull`, así que los items
 * ya facturados con ese producto conservan su snapshot (nombre/precio) y
 * simplemente quedan como "item libre" retroactivamente — no se pierde
 * historial de ninguna cuenta de fiado.
 */
export async function eliminarProducto(
  productoId: string
): Promise<ActionResult<{ productoId: string }>> {
  const user = await getCurrentUser();
  if (!user) return fail("No autenticado.");
  if (user.platformRole !== "SUPERADMIN") return fail("No autorizado.");

  try {
    await prisma.producto.delete({ where: { id: productoId } });
    revalidatePath("/admin/productos");
    return ok({ productoId });
  } catch (error) {
    console.error("eliminarProducto", error);
    return fail("No se pudo eliminar el producto.");
  }
}

/**
 * Catálogo global, con búsqueda opcional por nombre (contains,
 * case-insensitive). Incluye `createdBy` (name/email) porque el único
 * consumidor hoy es la curaduría de `/admin/productos`, que necesita mostrar
 * quién creó cada producto — no hay otro llamador todavía, así que agregar
 * el `include` acá es seguro y evita duplicar esta consulta.
 */
export async function listarProductos(busqueda?: string) {
  const user = await getCurrentUser();
  if (!user) return fail("No autenticado.");

  try {
    const productos = await prisma.producto.findMany({
      where: busqueda
        ? { nombre: { contains: busqueda, mode: "insensitive" } }
        : undefined,
      orderBy: { nombre: "asc" },
      include: {
        createdBy: { select: { name: true, email: true } },
      },
    });
    return ok(productos);
  } catch (error) {
    console.error("listarProductos", error);
    return fail("No se pudieron cargar los productos.");
  }
}

/**
 * Catálogo global con el precio (si existe) que ESTA tienda le puso a cada
 * producto — es lo que necesita la pantalla de "nueva cuenta en modo ITEMS"
 * para buscar en el catálogo y mostrar el precio propio de la tienda (o
 * dejarlo en null si la tienda nunca le puso precio a ese producto).
 */
export async function listarProductosConPrecioTienda(
  tiendaId: string,
  busqueda?: string
) {
  const user = await getCurrentUser();
  if (!user) return fail("No autenticado.");

  const acceso = await getTiendaAccess(user.id, tiendaId);
  if (!acceso.allowed) return fail("No tienes acceso a esta tienda.");

  try {
    const productos = await prisma.producto.findMany({
      where: busqueda
        ? { nombre: { contains: busqueda, mode: "insensitive" } }
        : undefined,
      orderBy: { nombre: "asc" },
      include: {
        tiendaProductos: {
          where: { tiendaId },
          select: { precio: true },
        },
      },
    });

    return ok(
      productos.map((producto) => ({
        id: producto.id,
        nombre: producto.nombre,
        precioTienda:
          producto.tiendaProductos[0]?.precio !== undefined &&
          producto.tiendaProductos[0]?.precio !== null
            ? Number(producto.tiendaProductos[0].precio)
            : null,
      }))
    );
  } catch (error) {
    console.error("listarProductosConPrecioTienda", error);
    return fail("No se pudieron cargar los productos.");
  }
}

/** Upsert del precio que una tienda le pone a un producto global. */
export async function ponerPrecioTienda(
  input: PonerPrecioTiendaInput
): Promise<ActionResult<{ tiendaProductoId: string }>> {
  const user = await getCurrentUser();
  if (!user) return fail("No autenticado.");

  const parsed = ponerPrecioTiendaSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Datos inválidos.");
  }
  const { tiendaId, productoId, precio } = parsed.data;

  const acceso = await getTiendaAccess(user.id, tiendaId);
  if (!acceso.allowed) return fail("No tienes acceso a esta tienda.");

  const producto = await prisma.producto.findUnique({
    where: { id: productoId },
    select: { id: true },
  });
  if (!producto) return fail("El producto no existe.");

  try {
    const tiendaProducto = await prisma.tiendaProducto.upsert({
      where: { tiendaId_productoId: { tiendaId, productoId } },
      update: { precio },
      create: { tiendaId, productoId, precio },
      select: { id: true },
    });

    revalidatePath(`/dashboard/t/${tiendaId}/productos`);
    return ok({ tiendaProductoId: tiendaProducto.id });
  } catch (error) {
    console.error("ponerPrecioTienda", error);
    return fail("No se pudo actualizar el precio.");
  }
}
