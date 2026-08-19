import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/dal";
import { AdminLoginForm } from "@/components/admin/login-form";

// Pública (proxy.ts excluye explícitamente "/admin/login" del check de
// platformRole). Si ya hay sesión de superadmin, no tiene sentido mostrar
// el formulario de nuevo.
export default async function AdminLoginPage() {
  const user = await getCurrentUser();
  if (user?.platformRole === "SUPERADMIN") {
    redirect("/admin");
  }

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-4 py-10 sm:px-6 sm:py-16">
      <div className="flex flex-col gap-2 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">Gestienda</h1>
        <p className="text-sm text-muted-foreground">
          Panel de administración de la plataforma.
        </p>
      </div>
      <AdminLoginForm />
    </main>
  );
}
