import NextAuth, { type NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import type { JWT } from "next-auth/jwt";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/auth/password";

// Auth.js v5, dos providers + sesión JWT:
// - Google: login de tenderos (solo si el superadmin los invitó a una tienda).
// - Credentials: solo superadmins de la plataforma (`/admin`).
//
// `PrismaAdapter(prisma)` persiste User/Account del flujo Google aunque la
// sesión use estrategia JWT (el adapter igual necesita escribir esas tablas
// al vincular la cuenta de Google).
//
// NOTA (Prisma 7): @auth/prisma-adapter tipa su parámetro contra el
// `PrismaClient` "clásico" de `@prisma/client` (node_modules/.prisma/client).
// Nuestro cliente se genera en `generated/prisma` (ver prisma/schema.prisma),
// así que es estructuralmente compatible pero no nominalmente idéntico —
// de ahí el cast explícito al pasarlo al adapter.
//
// NOTA (tipos): se anota `authConfig` explícitamente como `NextAuthConfig`
// antes de pasarlo a `NextAuth(...)`. Pasar el objeto inline directamente
// hace que TypeScript infiera los callbacks contra la firma en unión de
// `NextAuth` (`NextAuthConfig | (req) => Awaitable<NextAuthConfig>`) y
// pierda la extensión de tipos de `next-auth.d.ts` (`token.userId` /
// `token.platformRole` terminan viéndose como `unknown`). Con la anotación
// explícita, los callbacks reciben los tipos aumentados correctamente.
const authConfig: NextAuthConfig = {
  adapter: PrismaAdapter(
    prisma as unknown as Parameters<typeof PrismaAdapter>[0]
  ),
  session: { strategy: "jwt" },
  providers: [
    Google,
    Credentials({
      credentials: {
        email: { label: "Correo", type: "email" },
        password: { label: "Contraseña", type: "password" },
      },
      authorize: async (credentials) => {
        const email =
          typeof credentials?.email === "string" ? credentials.email : null;
        const password =
          typeof credentials?.password === "string"
            ? credentials.password
            : null;

        if (!email || !password) return null;

        const user = await prisma.user.findUnique({ where: { email } });

        // Solo superadmins pueden entrar por Credentials. Los tenderos no
        // tienen passwordHash (solo Google), así que esto también los bloquea.
        if (
          !user ||
          user.platformRole !== "SUPERADMIN" ||
          !user.passwordHash
        ) {
          return null;
        }

        const isValid = await verifyPassword(password, user.passwordHash);
        if (!isValid) return null;

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
        };
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      // Solo aplica al flujo Google (activación de invitaciones de tendero).
      // Credentials (superadmin) no pasa por aquí con una invitación pendiente.
      if (account?.provider === "google" && user.email) {
        // Un mismo correo puede tener invitaciones pendientes en más de una
        // tienda (TiendaTendero solo es único por [tiendaId, email]), así
        // que se activan TODAS, no solo la primera que aparezca. Si no hay
        // ninguna invitación (nadie lo agregó a una tienda todavía), el
        // login igual se permite — simplemente no verá ninguna tienda en su
        // dashboard hasta que el superadmin lo invite.
        await prisma.tiendaTendero.updateMany({
          where: { email: user.email, status: "INVITED" },
          data: { userId: user.id, status: "ACTIVE" },
        });
      }

      return true;
    },
    async jwt({ token, user }) {
      // Solo se ejecuta con `user` presente en el login inicial (o al crear
      // la cuenta); en requests siguientes `user` es undefined y el token ya
      // trae userId/platformRole de la vez anterior.
      if (user?.id) {
        token.userId = user.id;

        const dbUser = await prisma.user.findUnique({
          where: { id: user.id },
          select: { platformRole: true },
        });

        token.platformRole = dbUser?.platformRole ?? null;
      }

      return token;
    },
    async session({ session, token }) {
      // `token` se anota explícitamente como `JWT` (importado de
      // "next-auth/jwt", donde vive la extensión de tipos de
      // next-auth.d.ts). Ver la nota más arriba sobre por qué la
      // contextual typing del objeto inline no basta aquí.
      const jwtToken = token as JWT;

      if (jwtToken.userId) {
        session.user.id = jwtToken.userId;
      }
      session.user.platformRole = jwtToken.platformRole ?? null;

      return session;
    },
  },
};

export const { handlers, auth, signIn, signOut } = NextAuth(authConfig);
