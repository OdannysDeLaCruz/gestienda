import Link from "next/link";
import { listarClientes } from "@/lib/actions/clientes";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { NuevoClienteDialog } from "@/components/clientes/nuevo-cliente-dialog";

export default async function ClientesPage({
  params,
}: PageProps<"/dashboard/t/[tiendaId]/clientes">) {
  const { tiendaId } = await params;

  const resultado = await listarClientes(tiendaId);
  const clientes = resultado.ok ? resultado.data : [];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-xl font-semibold tracking-tight">Clientes</h2>
        <NuevoClienteDialog tiendaId={tiendaId} />
      </div>

      {!resultado.ok ? (
        <p className="text-sm text-destructive">{resultado.error}</p>
      ) : clientes.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Todavía no tienes clientes registrados.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead>Teléfono</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {clientes.map((cliente) => (
              <TableRow key={cliente.id}>
                <TableCell>
                  <Link
                    href={`/dashboard/t/${tiendaId}/clientes/${cliente.id}`}
                    className="font-medium underline-offset-2 hover:underline"
                  >
                    {cliente.nombre}
                  </Link>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {cliente.telefono ?? "—"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
