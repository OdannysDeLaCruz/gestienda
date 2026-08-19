"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { invitarTendero } from "@/lib/actions/tenderos";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/**
 * Solo el superadmin invita tenderos a una tienda (no hay auto-invitación
 * entre tenderos). Se activa sola en el primer login Google con ese correo.
 */
export function InvitarTenderoForm({
  tiendaId,
  onInvited,
}: {
  tiendaId: string;
  onInvited: () => void;
}) {
  const [isPending, startTransition] = useTransition();
  const [email, setEmail] = useState("");

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    startTransition(async () => {
      const resultado = await invitarTendero({ tiendaId, email });

      if (!resultado.ok) {
        toast.error(resultado.error);
        return;
      }

      toast.success(
        "Invitación creada. Se activará cuando entre con Google usando ese correo."
      );
      setEmail("");
      onInvited();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-end gap-2">
      <div className="flex flex-1 flex-col gap-1.5">
        <Label htmlFor="emailTendero">Correo del tendero</Label>
        <Input
          id="emailTendero"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="tendero@correo.com"
          required
        />
      </div>
      <Button type="submit" disabled={isPending}>
        {isPending ? "Invitando..." : "Invitar"}
      </Button>
    </form>
  );
}
