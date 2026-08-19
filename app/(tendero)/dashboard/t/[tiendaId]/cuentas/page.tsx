import Link from "next/link";
import { listarCuentas } from "@/lib/actions/cuentas";
import { Badge } from "@/components/ui/badge";
import { formatMoney, formatDate } from "@/lib/format";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CuentasFiltro } from "@/components/cuentas/cuentas-filtro";

export default async function CuentasPage({
  params,
  searchParams,
}: PageProps<"/dashboard/t/[tiendaId]/cuentas">) {
  const { tiendaId } = await params;
  const { estado } = await searchParams;

  const filtro =
    estado === "ABIERTA" || estado === "CERRADA" ? estado : undefined;

  const resultado = await listarCuentas(tiendaId, filtro);
  const cuentas = resultado.ok ? resultado.data : [];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-xl font-semibold tracking-tight">Cuentas</h2>
        <CuentasFiltro tiendaId={tiendaId} activo={filtro} />
      </div>

      {!resultado.ok ? (
        <p className="text-sm text-destructive">{resultado.error}</p>
      ) : cuentas.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No hay cuentas {filtro ? `en estado ${filtro.toLowerCase()}` : ""}.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Cliente</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="hidden sm:table-cell">Total</TableHead>
              <TableHead className="hidden sm:table-cell">Pagado</TableHead>
              <TableHead>Saldo</TableHead>
              <TableHead className="hidden sm:table-cell">Creada</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {cuentas.map((cuenta) => (
              <TableRow key={cuenta.id}>
                <TableCell>
                  <Link
                    href={`/dashboard/t/${tiendaId}/cuentas/${cuenta.id}`}
                    className="font-medium underline-offset-2 hover:underline"
                  >
                    {cuenta.cliente.nombre}
                  </Link>
                </TableCell>
                <TableCell>
                  <Badge
                    variant={
                      cuenta.estado === "ABIERTA" ? "default" : "secondary"
                    }
                  >
                    {cuenta.estado === "ABIERTA" ? "Abierta" : "Cerrada"}
                  </Badge>
                </TableCell>
                <TableCell className="hidden sm:table-cell">
                  {formatMoney(cuenta.total)}
                </TableCell>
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
  );
}
