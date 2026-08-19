import { z } from "zod";

// Login Credentials de superadmin (`/admin/login`). Solo valida forma, no
// existencia/contraseña — eso lo hace `authorize()` en `auth.ts`.
export const iniciarSesionSuperadminSchema = z.object({
  email: z.email("Correo inválido"),
  password: z.string().min(1, "La contraseña es obligatoria"),
});

export type IniciarSesionSuperadminInput = z.infer<
  typeof iniciarSesionSuperadminSchema
>;
