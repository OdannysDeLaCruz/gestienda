import { signIn } from "@/auth";
import { getCurrentUser } from "@/lib/auth/dal";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";

// Landing pública. Si ya hay sesión, no tiene sentido mostrar el botón de
// login de nuevo: se manda directo a /dashboard (que a su vez decide si
// tiene acceso a alguna tienda o no).
export default async function Home() {
  const user = await getCurrentUser();
  if (user) {
    redirect("/dashboard");
  }

  async function handleSignIn() {
    "use server";
    await signIn("google", { redirectTo: "/dashboard" });
  }

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 px-6 text-center">
      <div className="flex flex-col gap-3">
        <h1 className="text-4xl font-semibold tracking-tight">Gestienda</h1>
        <p className="max-w-md text-balance text-muted-foreground">
          Lleva el fiado de tu tienda sin cuaderno: cuentas por cliente,
          abonos, saldo al día y recordatorios por WhatsApp.
        </p>
      </div>
      <form action={handleSignIn}>
        <Button type="submit" size="lg">
          Iniciar sesión con Google
        </Button>
      </form>
    </main>
  );
}
