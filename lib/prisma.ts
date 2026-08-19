import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

// Prisma 7 con el generator `prisma-client` ya no lee `DATABASE_URL`
// automáticamente: el runtime requiere un driver adapter explícito. Para
// PostgreSQL usamos `@prisma/adapter-pg` (basado en `pg` / node-postgres).
// Ver el comentario en `prisma/schema.prisma` y `prisma.config.ts` para el
// resto de la migración a la config de Prisma 7.
//
// Singleton con el patrón estándar de `globalThis` para evitar crear
// múltiples instancias de PrismaClient (y por tanto múltiples pools de
// conexión) durante el hot-reload de `next dev`.

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient() {
  const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL,
  });

  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export default prisma;
