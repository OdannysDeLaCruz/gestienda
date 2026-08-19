import { NextResponse } from "next/server";
import { auth } from "@/auth";

// proxy.ts (Next.js 16, reemplaza a middleware.ts) — checks OPTIMISTAS de
// autorización: solo lee el JWT de la sesión (vía el wrapper `auth` de
// Auth.js), sin ir a la base de datos. Esto NO es la única línea de defensa:
// cada Server Action y cada lectura de datos server-side vuelve a validar
// contra la DB en `lib/auth/dal.ts` (patrón DAL recomendado por la guía de
// autenticación de Next.js).
//
// - `/admin/**` (excepto `/admin/login`) requiere `platformRole === 'SUPERADMIN'`.
// - `/dashboard/**` y `/onboarding` requieren sesión.
export default auth((req) => {
  const { pathname } = req.nextUrl;
  const session = req.auth;

  const isAdminRoute =
    pathname.startsWith("/admin") && pathname !== "/admin/login";
  const isTenderoRoute =
    pathname.startsWith("/dashboard") || pathname === "/onboarding";

  if (isAdminRoute && session?.user?.platformRole !== "SUPERADMIN") {
    return NextResponse.redirect(new URL("/admin/login", req.nextUrl));
  }

  if (isTenderoRoute && !session?.user) {
    return NextResponse.redirect(new URL("/", req.nextUrl));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
