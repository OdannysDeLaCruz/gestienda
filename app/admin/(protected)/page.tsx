import { obtenerResumenPlataforma } from "@/lib/actions/admin-resumen";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default async function AdminOverviewPage() {
  const resultado = await obtenerResumenPlataforma();
  const resumen = resultado.ok
    ? resultado.data
    : {
        totalTiendas: 0,
        totalTenderosActivos: 0,
        cuentasAbiertas: 0,
        cuentasCerradas: 0,
      };

  const tarjetas = [
    { label: "Tiendas", valor: resumen.totalTiendas },
    { label: "Tenderos activos", valor: resumen.totalTenderosActivos },
    { label: "Cuentas abiertas", valor: resumen.cuentasAbiertas },
    { label: "Cuentas cerradas", valor: resumen.cuentasCerradas },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Overview</h2>
        <p className="text-sm text-muted-foreground">
          Resumen general de la plataforma.
        </p>
      </div>

      {!resultado.ok && (
        <p className="text-sm text-destructive">{resultado.error}</p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {tarjetas.map((tarjeta) => (
          <Card key={tarjeta.label}>
            <CardHeader>
              <CardTitle className="text-sm font-normal text-muted-foreground">
                {tarjeta.label}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-3xl font-semibold tracking-tight">
              {tarjeta.valor}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
