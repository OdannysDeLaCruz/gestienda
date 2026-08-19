import Link from "next/link";
import { notFound } from "next/navigation";
import { obtenerCuenta } from "@/lib/actions/cuentas";
import { Badge } from "@/components/ui/badge";
import { formatMoney, formatDateTime } from "@/lib/format";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RegistrarPagoForm } from "@/components/cuentas/registrar-pago-form";
import { WhatsAppButtons } from "@/components/cuentas/whatsapp-buttons";

export default async function CuentaDetallePage({
  params,
}: PageProps<"/dashboard/t/[tiendaId]/cuentas/[cuentaId]">) {
  const { tiendaId, cuentaId } = await params;

  const resultado = await obtenerCuenta(cuentaId);
  if (!resultado.ok) {
    notFound();
  }
  const cuenta = resultado.data;
  const saldo = cuenta.total - cuenta.totalPagado;
  const cerrada = cuenta.estado === "CERRADA";
  const ultimoPago = cuenta.pagos[0] ?? null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="truncate text-xl font-semibold tracking-tight">
              <Link
                href={`/dashboard/t/${tiendaId}/clientes/${cuenta.clienteId}`}
                className="underline-offset-2 hover:underline"
              >
                {cuenta.cliente.nombre}
              </Link>
            </h2>
            <Badge variant={cerrada ? "secondary" : "default"}>
              {cerrada ? "Cerrada" : "Abierta"}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {cuenta.cliente.telefono ?? "Sin teléfono registrado"} · Modo{" "}
            {cuenta.modo}
          </p>
        </div>
        <WhatsAppButtons
          cuentaFiadoId={cuenta.id}
          tieneTelefono={Boolean(cuenta.cliente.telefono)}
          ultimoPagoId={ultimoPago?.id ?? null}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">
              Total
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-semibold">
            {formatMoney(cuenta.total)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">
              Pagado
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-semibold">
            {formatMoney(cuenta.totalPagado)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">
              Saldo pendiente
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-semibold">
            {formatMoney(saldo)}
          </CardContent>
        </Card>
      </div>

      {cuenta.modo === "ITEMS" && cuenta.items.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-medium text-muted-foreground">Items</h3>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead className="hidden sm:table-cell">Precio</TableHead>
                <TableHead>Cantidad</TableHead>
                <TableHead>Subtotal</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {cuenta.items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{item.nombre}</TableCell>
                  <TableCell className="hidden sm:table-cell">
                    {formatMoney(item.precio)}
                  </TableCell>
                  <TableCell>{item.cantidad}</TableCell>
                  <TableCell>
                    {formatMoney(item.precio * item.cantidad)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-medium text-muted-foreground">
            Registrar abono
          </h3>
          {cerrada ? (
            <p className="text-sm text-muted-foreground">
              Esta cuenta ya está cerrada; no se pueden registrar más pagos.
            </p>
          ) : (
            <RegistrarPagoForm cuentaFiadoId={cuenta.id} saldo={saldo} />
          )}
        </div>

        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-medium text-muted-foreground">
            Historial de pagos
          </h3>
          {cuenta.pagos.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Todavía no hay pagos registrados.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Monto</TableHead>
                  <TableHead>Método</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {cuenta.pagos.map((pago) => (
                  <TableRow key={pago.id}>
                    <TableCell>{formatDateTime(pago.fecha)}</TableCell>
                    <TableCell>{formatMoney(pago.monto)}</TableCell>
                    <TableCell>{pago.metodo}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      </div>
    </div>
  );
}
