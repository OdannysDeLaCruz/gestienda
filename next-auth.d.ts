import type { DefaultSession } from "next-auth";
import type { PlatformRole } from "@/generated/prisma/client";

// Módulo de aumento de tipos de Auth.js v5: agregamos `id` y `platformRole`
// a `session.user` y a los callbacks `jwt`/`session` de `auth.ts`. El rol
// dentro de una organización/tienda (OWNER/TENDERO) NO vive aquí — se
// resuelve server-side por request en `lib/auth/dal.ts`.

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      platformRole: PlatformRole | null;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    userId?: string;
    platformRole?: PlatformRole | null;
  }
}
