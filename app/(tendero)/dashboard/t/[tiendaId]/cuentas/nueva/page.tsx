import Link from "next/link";
import { obtenerCliente } from "@/lib/actions/clientes";
import { NuevaCuentaForm } from "@/components/cuentas/nueva-cuenta-form";

export default async function NuevaCuentaPage({
  params,
  searchParams,
}: PageProps<"/dashboard/t/[tiendaId]/cuentas/nueva">) {
  const { tiendaId } = await params;
  const { clienteId } = await searchParams;

  const id = typeof clienteId === "string" ? clienteId : undefined;
  const clienteResult = id ? await obtenerCliente(id) : null;

  if (!id || !clienteResult?.ok) {
    return (
      <div className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold tracking-tight">Nueva cuenta</h2>
        <p className="text-sm text-muted-foreground">
          Para abrir una cuenta de fiado primero elige el cliente desde su
          página de detalle.
        </p>
        <Link
          href={`/dashboard/t/${tiendaId}/clientes`}
          className="text-sm underline-offset-2 hover:underline"
        >
          Ir a clientes
        </Link>
      </div>
    );
  }

  const cliente = clienteResult.data;
  const tieneCuentaAbierta = cliente.cuentasFiado.some(
    (cuenta) => cuenta.estado === "ABIERTA"
  );

  if (tieneCuentaAbierta) {
    return (
      <div className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold tracking-tight">Nueva cuenta</h2>
        <p className="text-sm text-destructive">
          {cliente.nombre} ya tiene una cuenta de fiado abierta. Ciérrala
          antes de abrir una nueva.
        </p>
        <Link
          href={`/dashboard/t/${tiendaId}/clientes/${id}`}
          className="text-sm underline-offset-2 hover:underline"
        >
          Volver al cliente
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Nueva cuenta</h2>
        <p className="text-sm text-muted-foreground">
          Cliente: {cliente.nombre}
        </p>
      </div>
      <NuevaCuentaForm tiendaId={tiendaId} clienteId={id} />
    </div>
  );
}
