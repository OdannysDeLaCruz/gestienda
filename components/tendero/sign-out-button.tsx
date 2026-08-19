import { signOut } from "@/auth";
import { Button } from "@/components/ui/button";

// Server Component: no necesita interactividad de cliente, el `<form>` con
// una Server Action inline basta (mismo patrón que el botón de login en
// app/page.tsx).
export function SignOutButton() {
  async function handleSignOut() {
    "use server";
    await signOut({ redirectTo: "/" });
  }

  return (
    <form action={handleSignOut}>
      <Button type="submit" variant="ghost" size="sm">
        Cerrar sesión
      </Button>
    </form>
  );
}
