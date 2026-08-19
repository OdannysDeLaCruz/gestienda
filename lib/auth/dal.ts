import "server-only";
import { cache } from "react";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

// Data Access Layer (DAL) — patrón recomendado por la guía de autenticación
// de Next.js: centraliza las lecturas de sesión/autorización server-side y
// las deduplica por request con React.cache. `proxy.ts` solo hace checks
// optimistas (lee el JWT); la autorización real —sobre todo la de tienda,
// que depende de la DB— vive aquí. Server Actions y Server Components deben
// llamar a estas funciones en vez de confiar únicamente en el proxy.
//
// Sin concepto de "Organización": el acceso a una tienda es directo
// (TiendaTendero vincula User + Tienda, status ACTIVE). No hay distinción de
// rol dentro de una tienda — todo tendero con acceso ACTIVE puede operar esa
// tienda igual (crear clientes, cuentas, pagos, notificaciones). Solo el
// superadmin crea tiendas e invita tenderos (verificado en las Server
// Actions correspondientes, no aquí).

/** Sesión + usuario completo desde la DB, o null si no hay sesión válida. */
export const getCurrentUser = cache(async () => {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return null;

  return prisma.user.findUnique({ where: { id: userId } });
});

/** Todas las tiendas a las que `userId` tiene acceso ACTIVO. */
export const getTiendas = cache(async (userId: string) => {
  const tenderos = await prisma.tiendaTendero.findMany({
    where: { userId, status: "ACTIVE" },
    include: { tienda: true },
    orderBy: { tienda: { name: "asc" } },
  });
  return tenderos.map((t) => t.tienda);
});

export type TiendaAccess =
  | { allowed: true }
  | { allowed: false };

/** Resuelve si `userId` puede operar la tienda `tiendaId` (acceso directo, sin niveles). */
export const getTiendaAccess = cache(
  async (userId: string, tiendaId: string): Promise<TiendaAccess> => {
    const tendero = await prisma.tiendaTendero.findFirst({
      where: { userId, tiendaId, status: "ACTIVE" },
      select: { id: true },
    });
    return tendero ? { allowed: true } : { allowed: false };
  }
);
