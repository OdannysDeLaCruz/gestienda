"use server";

import { AuthError } from "next-auth";
import { signIn } from "@/auth";
import { ok, fail, type ActionResult } from "@/lib/actions/types";
import {
  iniciarSesionSuperadminSchema,
  type IniciarSesionSuperadminInput,
} from "@/lib/validation/admin-auth";

/**
 * Server Action que envuelve `signIn("credentials", ...)` para el login de
 * superadmin (`/admin/login`).
 *
 * DECISIÓN DE DISEÑO (no explícita en el plan — investigación pedida por el
 * plan sobre cómo invocar `signIn` desde un Client Component):
 * `signIn`/`signOut`, tal como los exporta `auth.ts`, usan internamente
 * `next/headers` (server-only), pero `auth.ts` NO tiene la directiva
 * `"use server"` a nivel de archivo — sus exports no son Server Actions
 * "reales" para el bundler de Next. Importarlos directo en un Client
 * Component rompe el build (Next intenta incluir código server-only en el
 * bundle del cliente). Por eso se envuelven aquí, en un archivo con
 * `"use server"`, siguiendo el mismo patrón que el resto de
 * `lib/actions/*.ts`. El único signOut que sí se usa directo desde un Server
 * Component (`components/admin/sign-out-button.tsx`) es válido porque ahí
 * corre dentro de una Server Action inline (`"use server"` en la función),
 * no en un Client Component.
 *
 * Además: `signIn` con el provider "credentials" SIEMPRE lanza (throw) un
 * `AuthError` (subclase `CredentialsSignin`) cuando `authorize()` devuelve
 * null, sin importar el valor de `redirect` — `redirect: false` solo cambia
 * el comportamiento en el caso de ÉXITO (devuelve la URL de destino en vez
 * de llamar a `redirect()`, que internamente lanza `NEXT_REDIRECT`). Por eso
 * el login inválido se maneja con try/catch sobre el `throw`, no revisando
 * un valor de retorno "ok: false".
 */
export async function iniciarSesionSuperadmin(
  input: IniciarSesionSuperadminInput
): Promise<ActionResult<{ redirectTo: string }>> {
  const parsed = iniciarSesionSuperadminSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Datos inválidos.");
  }

  try {
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      redirect: false,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return fail("Credenciales inválidas.");
    }
    console.error("iniciarSesionSuperadmin", error);
    return fail("No se pudo iniciar sesión. Intenta de nuevo.");
  }

  return ok({ redirectTo: "/admin" });
}
