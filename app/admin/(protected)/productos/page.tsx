import { ProductosAdmin } from "@/components/admin/productos-admin";

export default function ProductosAdminPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">
          Catálogo de productos
        </h2>
        <p className="text-sm text-muted-foreground">
          Catálogo global de la plataforma. Cada tienda le pone su propio
          precio por separado, desde su propio dashboard.
        </p>
      </div>
      <ProductosAdmin />
    </div>
  );
}
