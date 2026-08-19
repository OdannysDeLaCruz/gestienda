import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";
import { hashPassword } from "../lib/auth/password";

// Crea el primer SUPERADMIN de la plataforma (login Credentials en /admin).
// Email/password vienen de variables de entorno con defaults de desarrollo.
// Ejecutar con `pnpm prisma db seed` (o automáticamente tras
// `prisma migrate dev` / `prisma migrate reset`), configurado en
// package.json → "prisma.seed".

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  const email = process.env.SEED_SUPERADMIN_EMAIL ?? "admin@gestienda.local";
  const password = process.env.SEED_SUPERADMIN_PASSWORD ?? "123";

  const passwordHash = await hashPassword(password);

  const user = await prisma.user.upsert({
    where: { email },
    update: {
      platformRole: "SUPERADMIN",
      passwordHash,
    },
    create: {
      email,
      name: "Superadmin",
      platformRole: "SUPERADMIN",
      passwordHash,
    },
  });

  console.log(`Superadmin listo: ${user.email} (id: ${user.id})`);
}

main()
  .catch((error) => {
    console.error("Error corriendo el seed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
