"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { actualizarCliente } from "@/lib/actions/clientes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function EditarClienteDialog({
  clienteId,
  nombreActual,
  telefonoActual,
}: {
  clienteId: string;
  nombreActual: string;
  telefonoActual: string | null;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [nombre, setNombre] = useState(nombreActual);
  const [telefono, setTelefono] = useState(telefonoActual ?? "");

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    startTransition(async () => {
      const resultado = await actualizarCliente(clienteId, {
        nombre,
        telefono: telefono.trim() ? telefono.trim() : undefined,
      });
      if (!resultado.ok) {
        toast.error(resultado.error);
        return;
      }
      toast.success("Cliente actualizado.");
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline">Editar</Button>} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar cliente</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="nombreClienteEdit">Nombre</Label>
            <Input
              id="nombreClienteEdit"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              required
              minLength={2}
              maxLength={150}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="telefonoClienteEdit">Teléfono</Label>
            <Input
              id="telefonoClienteEdit"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              placeholder="Ej. 3001234567"
              minLength={7}
              maxLength={20}
            />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Guardando..." : "Guardar cambios"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
