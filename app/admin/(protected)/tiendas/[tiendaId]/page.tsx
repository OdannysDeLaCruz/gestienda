import { notFound } from "next/navigation";
import { obtenerTienda } from "@/lib/actions/tiendas";
import { TenderosDeTienda } from "@/components/admin/tenderos-de-tienda";
import { EditarTiendaForm } from "@/components/admin/editar-tienda-form";

export default async function TiendaDetallePage({
  params,
}: PageProps<"/admin/tiendas/[tiendaId]">) {
  const { tiendaId } = await params;

  const resultado = await obtenerTienda(tiendaId);
  if (!resultado.ok) notFound();

  const tienda = resultado.data;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <EditarTiendaForm tiendaId={tienda.id} nombreActual={tienda.name} />
        <p className="text-sm text-muted-foreground">
          Creada por {tienda.createdBy?.name ?? tienda.createdBy?.email ?? "—"}{" "}
          el {new Date(tienda.createdAt).toLocaleDateString("es-CO")}
        </p>
      </div>

      <div>
        <h3 className="mb-3 text-sm font-medium text-muted-foreground">
          Tenderos
        </h3>
        <TenderosDeTienda tiendaId={tienda.id} />
      </div>
    </div>
  );
}
