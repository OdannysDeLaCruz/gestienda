"use server";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/dal";
import { ok, fail, type ActionResult } from "@/lib/actions/types";

/**
 * DECISIÓN DE DISEÑO (no explícita en el plan): el plan deja a criterio si
 * el overview de `/admin` usa Prisma directo en el Server Component o una
 * Server Action de conteo. Se optó por una Server Action
 * (`obtenerResumenPlataforma`) por consistencia con el resto de `/admin`
 * (ninguna page.tsx de esta fase llama a `prisma` directo, todas pasan por
 * `lib/actions/*`).
 */
export async function obtenerResumenPlataforma(): Promise<
  ActionResult<{
    totalTiendas: number;
    totalTenderosActivos: number;
    cuentasAbiertas: number;
    cuentasCerradas: number;
  }>
> {
  const user = await getCurrentUser();
  if (!user || user.platformRole !== "SUPERADMIN") {
    return fail("No autorizado.");
  }

  try {
    const [
      totalTiendas,
      totalTenderosActivos,
      cuentasAbiertas,
      cuentasCerradas,
    ] = await prisma.$transaction([
      prisma.tienda.count(),
      prisma.tiendaTendero.count({ where: { status: "ACTIVE" } }),
      prisma.cuentaFiado.count({ where: { estado: "ABIERTA" } }),
      prisma.cuentaFiado.count({ where: { estado: "CERRADA" } }),
    ]);

    return ok({
      totalTiendas,
      totalTenderosActivos,
      cuentasAbiertas,
      cuentasCerradas,
    });
  } catch (error) {
    console.error("obtenerResumenPlataforma", error);
    return fail("No se pudo cargar el resumen.");
  }
}
