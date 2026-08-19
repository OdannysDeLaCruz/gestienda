import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/dal";

// Requiere sesión Google (tendero). `proxy.ts` ya hace un check optimista
// sobre /dashboard y /onboarding, pero este layout repite la verificación
// real contra la DB (patrón DAL) porque /onboarding vive fuera de este route
// group y porque nunca hay que confiar solo en el check optimista.
//
// NOTA (tipos): este layout vive en el route group `(tendero)` sin un
// `page.tsx` colocado directamente en esa carpeta (las páginas están un
// nivel más abajo, en `dashboard/`). Next.js solo genera una entrada en el
// helper `LayoutProps<'/ruta'>` para layouts con una página propia en esa
// misma ruta — los grupos de rutas no cuentan como segmento de URL, así que
// no hay un `LayoutRoutes` que lo represente. Se tipa manualmente en vez de
// forzar `LayoutProps<'/dashboard'>` (que falla `tsc`/`next build`, ver
// `.next/types/routes.d.ts`).
export default async function TenderoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/");
  }

  return <>{children}</>;
}
