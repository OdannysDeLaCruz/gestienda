"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { listarTenderos, eliminarTiendaTendero } from "@/lib/actions/tenderos";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { InvitarTenderoForm } from "@/components/admin/invitar-tendero-form";

type Tendero = {
  id: string;
  email: string;
  status: "INVITED" | "ACTIVE";
  createdAt: Date;
  user: { name: string | null; email: string | null; image: string | null } | null;
  createdBy: { name: string | null; email: string | null } | null;
};

export function TenderosDeTienda({ tiendaId }: { tiendaId: string }) {
  const [tenderos, setTenderos] = useState<Tendero[]>([]);
  const [cargando, setCargando] = useState(true);

  const recargar = useCallback(async () => {
    const resultado = await listarTenderos(tiendaId);
    if (resultado.ok) setTenderos(resultado.data);
    setCargando(false);
  }, [tiendaId]);

  useEffect(() => {
    const handle = setTimeout(() => recargar(), 0);
    return () => clearTimeout(handle);
  }, [recargar]);

  return (
    <div className="flex flex-col gap-4">
      <InvitarTenderoForm tiendaId={tiendaId} onInvited={recargar} />

      {cargando ? (
        <p className="text-sm text-muted-foreground">Cargando...</p>
      ) : tenderos.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Todavía no hay tenderos invitados a esta tienda.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Correo</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="hidden sm:table-cell">
                Invitado por
              </TableHead>
              <TableHead className="hidden sm:table-cell">Fecha</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {tenderos.map((tendero) => (
              <TenderoRow
                key={tendero.id}
                tendero={tendero}
                onChanged={recargar}
              />
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}

function TenderoRow({
  tendero,
  onChanged,
}: {
  tendero: Tendero;
  onChanged: () => void;
}) {
  const [isPending, startTransition] = useTransition();

  function quitar() {
    const nombre = tendero.user?.name ?? tendero.email;
    if (!confirm(`¿Quitarle el acceso a esta tienda a ${nombre}?`)) return;

    startTransition(async () => {
      const resultado = await eliminarTiendaTendero(tendero.id);
      if (!resultado.ok) {
        toast.error(resultado.error);
        return;
      }
      toast.success("Tendero removido de la tienda.");
      onChanged();
    });
  }

  return (
    <TableRow>
      <TableCell>{tendero.user?.name ?? tendero.email}</TableCell>
      <TableCell>
        <Badge variant={tendero.status === "ACTIVE" ? "default" : "outline"}>
          {tendero.status === "ACTIVE" ? "Activo" : "Invitado"}
        </Badge>
      </TableCell>
      <TableCell className="hidden sm:table-cell">
        {tendero.createdBy?.name ?? tendero.createdBy?.email ?? "—"}
      </TableCell>
      <TableCell className="hidden sm:table-cell">
        {new Date(tendero.createdAt).toLocaleDateString("es-CO")}
      </TableCell>
      <TableCell className="text-right">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={isPending}
          onClick={quitar}
        >
          Quitar
        </Button>
      </TableCell>
    </TableRow>
  );
}
