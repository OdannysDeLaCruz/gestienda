import { signOut } from "@/auth";
import { Button } from "@/components/ui/button";

// Mismo patrón que `components/tendero/sign-out-button.tsx` (Server
// Component con una Server Action inline, sin necesidad de interactividad
// de cliente), pero el redirect tras cerrar sesión debe volver a
// `/admin/login` — la landing "/" es para tenderos, no tiene sentido
// mandar ahí a un superadmin.
export function AdminSignOutButton() {
  async function handleSignOut() {
    "use server";
    await signOut({ redirectTo: "/admin/login" });
  }

  return (
    <form action={handleSignOut}>
      <Button type="submit" variant="ghost" size="sm">
        Cerrar sesión
      </Button>
    </form>
  );
}
