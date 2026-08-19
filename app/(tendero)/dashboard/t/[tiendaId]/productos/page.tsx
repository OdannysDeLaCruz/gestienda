import { ProductosCatalogo } from "@/components/productos/productos-catalogo";

export default async function ProductosPage({
  params,
}: PageProps<"/dashboard/t/[tiendaId]/productos">) {
  const { tiendaId } = await params;

  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-xl font-semibold tracking-tight">
        Catálogo de productos
      </h2>
      <p className="text-sm text-muted-foreground">
        El catálogo es global a toda la plataforma. Ponle el precio que
        maneja tu tienda a cada producto, o crea uno nuevo si no aparece.
      </p>
      <ProductosCatalogo tiendaId={tiendaId} />
    </div>
  );
}
