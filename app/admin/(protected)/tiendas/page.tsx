import Link from "next/link";
import { listarTiendas } from "@/lib/actions/tiendas";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default async function TiendasPage() {
  const resultado = await listarTiendas();
  const tiendas = resultado.ok ? resultado.data : [];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Tiendas</h2>
          <p className="text-sm text-muted-foreground">
            Todas las tiendas de la plataforma.
          </p>
        </div>
        <Button
          className="w-full sm:w-auto"
          render={<Link href="/admin/tiendas/nueva">Nueva tienda</Link>}
        />
      </div>

      {!resultado.ok && (
        <p className="text-sm text-destructive">{resultado.error}</p>
      )}

      {tiendas.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Todavía no hay tiendas creadas.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead>Tenderos</TableHead>
              <TableHead className="hidden sm:table-cell">Creada</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {tiendas.map((tienda) => (
              <TableRow key={tienda.id}>
                <TableCell>
                  <Link
                    href={`/admin/tiendas/${tienda.id}`}
                    className="font-medium underline-offset-4 hover:underline"
                  >
                    {tienda.name}
                  </Link>
                </TableCell>
                <TableCell>{tienda._count.tenderos}</TableCell>
                <TableCell className="hidden sm:table-cell">
                  {new Date(tienda.createdAt).toLocaleDateString("es-CO")}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
