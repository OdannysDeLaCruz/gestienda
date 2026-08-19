"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/dal";
import { ok, fail, type ActionResult } from "@/lib/actions/types";
import {
  crearTiendaSchema,
  type CrearTiendaInput,
} from "@/lib/validation/tiendas";

/** Solo el superadmin de la plataforma puede crear tiendas. */
export async function crearTienda(
  input: CrearTiendaInput
): Promise<ActionResult<{ tiendaId: string }>> {
  const user = await getCurrentUser();
  if (!user) return fail("No autenticado.");
  if (user.platformRole !== "SUPERADMIN") return fail("No autorizado.");

  const parsed = crearTiendaSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Datos inválidos.");
  }

  try {
    const tienda = await prisma.tienda.create({
      data: { name: parsed.data.nombre, createdById: user.id },
      select: { id: true },
    });

    revalidatePath("/admin/tiendas");
    return ok({ tiendaId: tienda.id });
  } catch (error) {
    console.error("crearTienda", error);
    return fail("No se pudo crear la tienda.");
  }
}

/** El superadmin puede renombrar cualquier tienda. */
export async function editarTienda(
  tiendaId: string,
  input: CrearTiendaInput
): Promise<ActionResult<{ tiendaId: string }>> {
  const user = await getCurrentUser();
  if (!user) return fail("No autenticado.");
  if (user.platformRole !== "SUPERADMIN") return fail("No autorizado.");

  const parsed = crearTiendaSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Datos inválidos.");
  }

  try {
    await prisma.tienda.update({
      where: { id: tiendaId },
      data: { name: parsed.data.nombre },
    });

    revalidatePath(`/admin/tiendas/${tiendaId}`);
    revalidatePath("/admin/tiendas");
    return ok({ tiendaId });
  } catch (error) {
    console.error("editarTienda", error);
    return fail("No se pudo actualizar la tienda.");
  }
}

/** Listado completo de tiendas de la plataforma — uso admin. */
export async function listarTiendas() {
  const user = await getCurrentUser();
  if (!user) return fail("No autenticado.");
  if (user.platformRole !== "SUPERADMIN") return fail("No autorizado.");

  try {
    const tiendas = await prisma.tienda.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { tenderos: true } } },
    });
    return ok(tiendas);
  } catch (error) {
    console.error("listarTiendas", error);
    return fail("No se pudieron cargar las tiendas.");
  }
}

/** Detalle de una tienda (con sus tenderos) — uso admin. */
export async function obtenerTienda(tiendaId: string) {
  const user = await getCurrentUser();
  if (!user) return fail("No autenticado.");
  if (user.platformRole !== "SUPERADMIN") return fail("No autorizado.");

  try {
    const tienda = await prisma.tienda.findUnique({
      where: { id: tiendaId },
      include: {
        createdBy: { select: { name: true, email: true } },
        tenderos: {
          orderBy: { createdAt: "desc" },
          include: {
            user: { select: { name: true, email: true, image: true } },
            createdBy: { select: { name: true, email: true } },
          },
        },
      },
    });
    if (!tienda) return fail("La tienda no existe.");
    return ok(tienda);
  } catch (error) {
    console.error("obtenerTienda", error);
    return fail("No se pudo cargar la tienda.");
  }
}
