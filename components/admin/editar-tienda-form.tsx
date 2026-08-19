"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { editarTienda } from "@/lib/actions/tiendas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function EditarTiendaForm({
  tiendaId,
  nombreActual,
}: {
  tiendaId: string;
  nombreActual: string;
}) {
  const [isPending, startTransition] = useTransition();
  const [nombre, setNombre] = useState(nombreActual);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    startTransition(async () => {
      const resultado = await editarTienda(tiendaId, { nombre });
      if (!resultado.ok) {
        toast.error(resultado.error);
        return;
      }
      toast.success("Tienda actualizada.");
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-end gap-2">
      <Input
        value={nombre}
        onChange={(e) => setNombre(e.target.value)}
        minLength={2}
        maxLength={120}
        className="max-w-sm"
      />
      <Button type="submit" variant="outline" disabled={isPending}>
        {isPending ? "Guardando..." : "Guardar"}
      </Button>
    </form>
  );
}
