import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, getTiendaAccess, getTiendas } from "@/lib/auth/dal";
import { TiendaNav } from "@/components/tendero/tienda-nav";
import { SignOutButton } from "@/components/tendero/sign-out-button";

export default async function TiendaLayout({
  children,
  params,
}: LayoutProps<"/dashboard/t/[tiendaId]">) {
  const { tiendaId } = await params;

  const user = await getCurrentUser();
  if (!user) redirect("/");

  const acceso = await getTiendaAccess(user.id, tiendaId);
  if (!acceso.allowed) {
    redirect("/dashboard");
  }

  // Lectura simple (no es una mutación, no hace falta pasar por una Server
  // Action de `lib/actions`) solo para mostrar el nombre de la tienda en la
  // navegación.
  const tienda = await prisma.tienda.findUnique({
    where: { id: tiendaId },
    select: { name: true },
  });
  if (!tienda) {
    redirect("/dashboard");
  }

  const tiendas = await getTiendas(user.id);

  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b">
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-3 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">Tienda</p>
              <h1 className="truncate text-lg font-semibold tracking-tight">
                {tienda.name}
              </h1>
            </div>
            <SignOutButton />
          </div>
          <TiendaNav tiendaId={tiendaId} mostrarCambiarTienda={tiendas.length > 1} />
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>
    </div>
  );
}
