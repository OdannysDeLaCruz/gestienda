// Configuración de Prisma CLI (Prisma 7): `prisma generate`, `prisma validate`,
// `prisma migrate ...`, `prisma db ...` leen este archivo para saber dónde
// está el schema y cómo conectarse a la base de datos. Ya no se usa
// `datasource.url` dentro de schema.prisma (ver comentario en
// prisma/schema.prisma).
//
// El runtime de la app (lib/prisma.ts) NO usa este archivo: usa su propio
// driver adapter (@prisma/adapter-pg) apuntando a `process.env.DATABASE_URL`,
// cargado por Next.js.
import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env.DATABASE_URL
  },
});
