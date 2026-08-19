import { NuevaTiendaForm } from "@/components/admin/nueva-tienda-form";

export default function NuevaTiendaPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Nueva tienda</h2>
        <p className="text-sm text-muted-foreground">
          Crea la tienda y luego invita a su primer tendero desde el detalle.
        </p>
      </div>

      <NuevaTiendaForm />
    </div>
  );
}
