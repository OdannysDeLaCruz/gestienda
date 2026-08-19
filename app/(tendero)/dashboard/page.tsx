import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser, getTiendas } from "@/lib/auth/dal";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SignOutButton } from "@/components/tendero/sign-out-button";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/");

  const tiendas = await getTiendas(user.id);

  // Si el usuario solo tiene acceso a una única tienda, no tiene sentido
  // mostrarle un selector: se manda directo a esa tienda.
  if (tiendas.length === 1) {
    redirect(`/dashboard/t/${tiendas[0].id}/clientes`);
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">
            Tus tiendas
          </h1>
          <p className="truncate text-sm text-muted-foreground">{user.email}</p>
        </div>
        <SignOutButton />
      </div>

      {tiendas.length === 0 ? (
        <Card>
          <CardContent className="py-6 text-sm text-muted-foreground">
            Tu cuenta todavía no está asociada a ninguna tienda. Pídele al
            administrador de la plataforma que te invite con este correo (
            <span className="font-medium">{user.email}</span>).
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {tiendas.map((tienda) => (
            <Link key={tienda.id} href={`/dashboard/t/${tienda.id}/clientes`}>
              <Card className="transition-colors hover:bg-muted/50">
                <CardHeader>
                  <CardTitle>{tienda.name}</CardTitle>
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
