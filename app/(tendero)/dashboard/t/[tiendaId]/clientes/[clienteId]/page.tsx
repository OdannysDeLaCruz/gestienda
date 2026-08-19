import Link from "next/link";
import { notFound } from "next/navigation";
import { obtenerCliente } from "@/lib/actions/clientes";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatMoney, formatDate } from "@/lib/format";
import { EditarClienteDialog } from "@/components/clientes/editar-cliente-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default async function ClienteDetallePage({
  params,
}: PageProps<"/dashboard/t/[tiendaId]/clientes/[clienteId]">) {
  const { tiendaId, clienteId } = await params;

  const resultado = await obtenerCliente(clienteId);
  if (!resultado.ok) {
    notFound();
  }
  const cliente = resultado.data;

  const tieneCuentaAbierta = cliente.cuentasFiado.some(
    (cuenta) => cuenta.estado === "ABIERTA"
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="truncate text-xl font-semibold tracking-tight">
              {cliente.nombre}
            </h2>
            <EditarClienteDialog
              clienteId={cliente.id}
              nombreActual={cliente.nombre}
              telefonoActual={cliente.telefono}
            />
          </div>
          <p className="text-sm text-muted-foreground">
            {cliente.telefono ?? "Sin teléfono registrado"}
          </p>
        </div>
        <div className="flex flex-col items-start gap-1 sm:items-end">
          {tieneCuentaAbierta ? (
            <Button
              disabled
              title="Este cliente ya tiene una cuenta de fiado abierta."
              className="w-full sm:w-auto"
            >
              Nueva cuenta
            </Button>
          ) : (
            <Button
              className="w-full sm:w-auto"
              render={
                <Link
                  href={`/dashboard/t/${tiendaId}/cuentas/nueva?clienteId=${clienteId}`}
                >
                  Nueva cuenta
                </Link>
              }
            />
          )}
          {tieneCuentaAbierta && (
            <p className="text-left text-xs text-muted-foreground sm:max-w-56 sm:text-right">
              Ya tiene una cuenta abierta. Ciérrala (abonando el 100%) antes
              de abrir una nueva.
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-medium text-muted-foreground">
          Historial de cuentas
        </h3>
        {cliente.cuentasFiado.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Este cliente todavía no tiene ninguna cuenta de fiado.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Estado</TableHead>
                <TableHead className="hidden sm:table-cell">Modo</TableHead>
                <TableHead>Total</TableHead>
                <TableHead className="hidden sm:table-cell">Pagado</TableHead>
                <TableHead>Saldo</TableHead>
                <TableHead className="hidden sm:table-cell">Abierta</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {cliente.cuentasFiado.map((cuenta) => (
                <TableRow key={cuenta.id}>
                  <TableCell>
                    <Link
                      href={`/dashboard/t/${tiendaId}/cuentas/${cuenta.id}`}
                      className="underline-offset-2 hover:underline"
                    >
                      <Badge
                        variant={
                          cuenta.estado === "ABIERTA"
                            ? "default"
                            : "secondary"
                        }
                      >
                        {cuenta.estado === "ABIERTA" ? "Abierta" : "Cerrada"}
                      </Badge>
                    </Link>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    {cuenta.modo}
                  </TableCell>
                  <TableCell>{formatMoney(cuenta.total)}</TableCell>
                  <TableCell className="hidden sm:table-cell">
                    {formatMoney(cuenta.totalPagado)}
                  </TableCell>
                  <TableCell>
                    {formatMoney(cuenta.total - cuenta.totalPagado)}
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground sm:table-cell">
                    {formatDate(cuenta.createdAt)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
