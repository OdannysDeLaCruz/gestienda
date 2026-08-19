"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import { getCurrentUser } from "@/lib/auth/dal";
import { ok, fail, type ActionResult } from "@/lib/actions/types";
import {
  invitarTenderoSchema,
  type InvitarTenderoInput,
} from "@/lib/validation/tenderos";

const ERROR_INVITACION_DUPLICADA =
  "Ya existe una invitación (o un tendero activo) con ese correo en esta tienda.";

/**
 * Solo el superadmin invita tenderos a una tienda (no hay auto-invitación
 * entre tenderos de la misma tienda — decisión explícita del usuario al
 * eliminar el concepto de Organización/OWNER). Crea `TiendaTendero`
 * (`status: INVITED`, sin `userId` todavía); se activa sola en el próximo
 * login Google de esa persona (ver callback `signIn` en `auth.ts`).
 */
export async function invitarTendero(
  input: InvitarTenderoInput
): Promise<ActionResult<{ tiendaTenderoId: string }>> {
  const user = await getCurrentUser();
  if (!user) return fail("No autenticado.");
  if (user.platformRole !== "SUPERADMIN") return fail("No autorizado.");

  const parsed = invitarTenderoSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Datos inválidos.");
  }
  const { tiendaId, email } = parsed.data;

  const tienda = await prisma.tienda.findUnique({
    where: { id: tiendaId },
    select: { id: true },
  });
  if (!tienda) return fail("La tienda no existe.");

  const existente = await prisma.tiendaTendero.findUnique({
    where: { tiendaId_email: { tiendaId, email } },
    select: { id: true },
  });
  if (existente) return fail(ERROR_INVITACION_DUPLICADA);

  try {
    const tiendaTendero = await prisma.tiendaTendero.create({
      data: {
        tiendaId,
        email,
        status: "INVITED",
        createdById: user.id,
      },
      select: { id: true },
    });

    revalidatePath(`/admin/tiendas/${tiendaId}`);
    return ok({ tiendaTenderoId: tiendaTendero.id });
  } catch (error) {
    // Backstop por si hubo una invitación concurrente entre el chequeo de
    // arriba y este create (carrera poco probable pero posible).
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return fail(ERROR_INVITACION_DUPLICADA);
    }
    console.error("invitarTendero", error);
    return fail("No se pudo invitar al tendero. Intenta de nuevo.");
  }
}

/**
 * El superadmin puede quitarle a un tendero el acceso a una tienda (o
 * cancelar una invitación pendiente). Si el tendero ya había hecho login
 * (status ACTIVE), esto revoca su acceso de inmediato — `getTiendaAccess`
 * consulta esta tabla en cada request, así que deja de poder operar esa
 * tienda sin necesidad de invalidar su sesión.
 */
export async function eliminarTiendaTendero(
  tiendaTenderoId: string
): Promise<ActionResult<{ tiendaId: string }>> {
  const user = await getCurrentUser();
  if (!user) return fail("No autenticado.");
  if (user.platformRole !== "SUPERADMIN") return fail("No autorizado.");

  try {
    const eliminado = await prisma.tiendaTendero.delete({
      where: { id: tiendaTenderoId },
      select: { tiendaId: true },
    });

    revalidatePath(`/admin/tiendas/${eliminado.tiendaId}`);
    return ok({ tiendaId: eliminado.tiendaId });
  } catch (error) {
    console.error("eliminarTiendaTendero", error);
    return fail("No se pudo quitar al tendero.");
  }
}

/** Tenderos (invitados o activos) de una tienda — uso admin. */
export async function listarTenderos(tiendaId: string) {
  const user = await getCurrentUser();
  if (!user) return fail("No autenticado.");
  if (user.platformRole !== "SUPERADMIN") return fail("No autorizado.");

  try {
    const tenderos = await prisma.tiendaTendero.findMany({
      where: { tiendaId },
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { name: true, email: true, image: true } },
        createdBy: { select: { name: true, email: true } },
      },
    });
    return ok(tenderos);
  } catch (error) {
    console.error("listarTenderos", error);
    return fail("No se pudieron cargar los tenderos.");
  }
}
