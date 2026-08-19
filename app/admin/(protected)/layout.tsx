import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/dal";
import { AdminNav } from "@/components/admin/admin-nav";
import { AdminSignOutButton } from "@/components/admin/sign-out-button";

// `proxy.ts` ya hace un check optimista (solo lee el JWT, sin ir a la DB)
// sobre `/admin/**` exigiendo `platformRole === "SUPERADMIN"`. Este layout
// repite la validación real contra la DB (patrón DAL, mismo criterio que
// `(tendero)/layout.tsx`) porque nunca hay que confiar únicamente en el
// check optimista del proxy — defensa en profundidad.
//
// NOTA (tipos): igual que `(tendero)/layout.tsx`, se tipa `children`
// manualmente en vez de `LayoutProps<'/admin'>`. Aunque este layout SÍ
// comparte carpeta con un `page.tsx` que resuelve a la misma URL ("/admin"),
// se prefiere no depender de cómo Next.js resuelve el helper para layouts
// dentro de un route group — la firma manual es válida en cualquier caso y
// ya está probada en este mismo repo.
export default async function AdminProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user || user.platformRole !== "SUPERADMIN") {
    redirect("/admin/login");
  }

  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b">
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-3 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">Superadmin</p>
              <h1 className="truncate text-lg font-semibold tracking-tight">
                Gestienda
              </h1>
            </div>
            <AdminSignOutButton />
          </div>
          <AdminNav />
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>
    </div>
  );
}
