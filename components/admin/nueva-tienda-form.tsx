"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { crearTienda } from "@/lib/actions/tiendas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

/** Solo el superadmin crea tiendas. Al éxito, redirige al detalle para invitar al primer tendero. */
export function NuevaTiendaForm() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [nombre, setNombre] = useState("");

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    startTransition(async () => {
      const resultado = await crearTienda({ nombre });

      if (!resultado.ok) {
        toast.error(resultado.error);
        return;
      }

      toast.success("Tienda creada. Ahora invita a su primer tendero.");
      router.push(`/admin/tiendas/${resultado.data.tiendaId}`);
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Datos de la tienda</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="nombreTienda">Nombre de la tienda</Label>
            <Input
              id="nombreTienda"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. Tienda Don José"
              required
              minLength={2}
              maxLength={120}
            />
          </div>

          <Button type="submit" disabled={isPending} className="mt-2">
            {isPending ? "Creando..." : "Crear tienda"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
