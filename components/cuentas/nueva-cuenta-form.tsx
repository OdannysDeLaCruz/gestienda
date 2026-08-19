"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { crearCuentaFiado } from "@/lib/actions/cuentas";
import {
  listarProductosConPrecioTienda,
  ponerPrecioTienda,
} from "@/lib/actions/productos";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Command, CommandInput, CommandList, CommandItem, CommandEmpty } from "@/components/ui/command";
import { formatMoney } from "@/lib/format";

type ItemForm = {
  key: string;
  productoId?: string;
  nombre: string;
  precio: number;
  cantidad: number;
};

type ProductoResultado = {
  id: string;
  nombre: string;
  precioTienda: number | null;
};

// Producto elegido (o buscado sin match) que todavía necesita un precio
// antes de poder agregarse a la cuenta. `productoId` presente = producto
// del catálogo sin precio en esta tienda; ausente = item libre nuevo.
type ItemPendiente = {
  productoId?: string;
  nombre: string;
};

export function NuevaCuentaForm({
  tiendaId,
  clienteId,
}: {
  tiendaId: string;
  clienteId: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isSavingPrecio, startSavingPrecio] = useTransition();
  const [modo, setModo] = useState<"ITEMS" | "TOTAL">("ITEMS");

  // Modo ITEMS
  const [items, setItems] = useState<ItemForm[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [resultados, setResultados] = useState<ProductoResultado[]>([]);
  const [pendiente, setPendiente] = useState<ItemPendiente | null>(null);
  const [precioPendiente, setPrecioPendiente] = useState("");

  // Modo TOTAL
  const [totalManual, setTotalManual] = useState("");

  useEffect(() => {
    if (modo !== "ITEMS" || pendiente || !busqueda.trim()) return;
    const handle = setTimeout(async () => {
      const resultado = await listarProductosConPrecioTienda(
        tiendaId,
        busqueda.trim()
      );
      if (resultado.ok) setResultados(resultado.data);
    }, 250);
    return () => clearTimeout(handle);
  }, [busqueda, modo, tiendaId, pendiente]);

  function agregarProducto(producto: ProductoResultado) {
    setItems((prev) => [
      ...prev,
      {
        key: crypto.randomUUID(),
        productoId: producto.id,
        nombre: producto.nombre,
        precio: producto.precioTienda ?? 0,
        cantidad: 1,
      },
    ]);
    setBusqueda("");
    setResultados([]);
  }

  function confirmarPendiente() {
    if (!pendiente) return;
    const precio = Number(precioPendiente);
    if (!Number.isFinite(precio) || precio < 0) {
      toast.error("Ingresa un precio válido.");
      return;
    }

    if (pendiente.productoId) {
      // Producto del catálogo sin precio en esta tienda: se guarda el
      // precio para la tienda (queda disponible para próximas cuentas) y
      // recién ahí se agrega el item.
      startSavingPrecio(async () => {
        const resultado = await ponerPrecioTienda({
          tiendaId,
          productoId: pendiente.productoId!,
          precio,
        });
        if (!resultado.ok) {
          toast.error(resultado.error);
          return;
        }
        agregarItemPendiente(precio);
      });
      return;
    }

    agregarItemPendiente(precio);
  }

  function agregarItemPendiente(precio: number) {
    if (!pendiente) return;
    setItems((prev) => [
      ...prev,
      {
        key: crypto.randomUUID(),
        productoId: pendiente.productoId,
        nombre: pendiente.nombre,
        precio,
        cantidad: 1,
      },
    ]);
    cancelarPendiente();
  }

  function cancelarPendiente() {
    setPendiente(null);
    setPrecioPendiente("");
    setBusqueda("");
    setResultados([]);
  }

  function actualizarCantidad(key: string, cantidad: number) {
    setItems((prev) =>
      prev.map((item) => (item.key === key ? { ...item, cantidad } : item))
    );
  }

  function quitarItem(key: string) {
    setItems((prev) => prev.filter((item) => item.key !== key));
  }

  const totalItems = items.reduce(
    (acc, item) => acc + item.precio * item.cantidad,
    0
  );

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (modo === "ITEMS" && items.length === 0) {
      toast.error("Agrega al menos un item.");
      return;
    }
    if (modo === "TOTAL" && !(Number(totalManual) > 0)) {
      toast.error("Ingresa un total válido.");
      return;
    }

    startTransition(async () => {
      const resultado = await crearCuentaFiado({
        clienteId,
        tiendaId,
        modo,
        items:
          modo === "ITEMS"
            ? items.map((item) => ({
                productoId: item.productoId,
                nombre: item.nombre,
                precio: item.precio,
                cantidad: item.cantidad,
              }))
            : undefined,
        totalManual: modo === "TOTAL" ? Number(totalManual) : undefined,
      });

      if (!resultado.ok) {
        toast.error(resultado.error);
        return;
      }

      toast.success("Cuenta creada.");
      router.push(`/dashboard/t/${tiendaId}/cuentas/${resultado.data.cuentaId}`);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <Tabs value={modo} onValueChange={(v) => setModo(v as "ITEMS" | "TOTAL")}>
        <TabsList>
          <TabsTrigger value="ITEMS">Por items</TabsTrigger>
          <TabsTrigger value="TOTAL">Monto total</TabsTrigger>
        </TabsList>
      </Tabs>

      {modo === "ITEMS" ? (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            {items.map((item) => (
              <div
                key={item.key}
                className="flex flex-col gap-2 rounded-lg border p-3 text-sm sm:flex-row sm:items-center sm:gap-3 sm:p-2"
              >
                <div className="flex items-center justify-between gap-2 sm:flex-1">
                  <span className="font-medium sm:font-normal">
                    {item.nombre}
                  </span>
                  <span className="text-muted-foreground sm:hidden">
                    {formatMoney(item.precio)} c/u
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 sm:justify-end sm:gap-3">
                  <span className="hidden text-muted-foreground sm:inline">
                    {formatMoney(item.precio)} c/u
                  </span>
                  <Input
                    type="number"
                    min="1"
                    step="1"
                    value={item.cantidad}
                    onChange={(e) =>
                      actualizarCantidad(
                        item.key,
                        Math.max(1, Number(e.target.value) || 1)
                      )
                    }
                    className="w-16 shrink-0"
                  />
                  <span className="w-20 shrink-0 text-right font-medium sm:w-24">
                    {formatMoney(item.precio * item.cantidad)}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => quitarItem(item.key)}
                    className="shrink-0"
                  >
                    Quitar
                  </Button>
                </div>
              </div>
            ))}

            {pendiente ? (
              <div className="flex flex-col gap-3 rounded-lg border border-dashed p-3 sm:flex-row sm:items-end">
                <div className="flex-1">
                  <p className="text-sm font-medium">{pendiente.nombre}</p>
                  <p className="text-xs text-muted-foreground">
                    {pendiente.productoId
                      ? "Este producto no tiene precio en tu tienda todavía. Ponle uno para agregarlo."
                      : "No está en el catálogo. Se agregará solo a esta cuenta."}
                  </p>
                </div>
                <div className="flex flex-col gap-1.5 sm:w-32">
                  <Label htmlFor="precioPendiente">Precio</Label>
                  <Input
                    id="precioPendiente"
                    type="number"
                    min="0"
                    step="0.01"
                    autoFocus
                    value={precioPendiente}
                    onChange={(e) => setPrecioPendiente(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        confirmarPendiente();
                      }
                    }}
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={cancelarPendiente}
                    className="flex-1 sm:flex-none"
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="button"
                    onClick={confirmarPendiente}
                    disabled={isSavingPrecio}
                    className="flex-1 sm:flex-none"
                  >
                    Agregar
                  </Button>
                </div>
              </div>
            ) : (
              <Command shouldFilter={false} className="rounded-lg border">
                <CommandInput
                  autoFocus
                  value={busqueda}
                  onValueChange={setBusqueda}
                  placeholder="Buscar producto para agregar..."
                />
                {busqueda.trim() ? (
                  <CommandList>
                    {resultados.length === 0 ? (
                      <CommandEmpty className="flex flex-col items-center gap-2 py-4">
                        <span>Sin resultados para &quot;{busqueda.trim()}&quot;.</span>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setPendiente({ nombre: busqueda.trim() })
                          }
                        >
                          Agregar &quot;{busqueda.trim()}&quot; como producto nuevo
                        </Button>
                      </CommandEmpty>
                    ) : (
                      resultados.map((producto) => (
                        <CommandItem
                          key={producto.id}
                          value={producto.id}
                          onSelect={() => {
                            if (producto.precioTienda !== null) {
                              agregarProducto(producto);
                            } else {
                              setPendiente({
                                productoId: producto.id,
                                nombre: producto.nombre,
                              });
                            }
                          }}
                        >
                          <span className="flex-1">{producto.nombre}</span>
                          <span className="text-muted-foreground">
                            {producto.precioTienda !== null
                              ? formatMoney(producto.precioTienda)
                              : "Sin precio · clic para asignar"}
                          </span>
                        </CommandItem>
                      ))
                    )}
                  </CommandList>
                ) : null}
              </Command>
            )}
          </div>

          <p className="text-right text-lg font-semibold">
            Total: {formatMoney(totalItems)}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="totalManual">Monto total del fiado</Label>
          <Input
            id="totalManual"
            type="number"
            min="0.01"
            step="0.01"
            value={totalManual}
            onChange={(e) => setTotalManual(e.target.value)}
            required
          />
        </div>
      )}

      <Button type="submit" disabled={isPending} className="w-fit">
        {isPending ? "Creando cuenta..." : "Abrir cuenta de fiado"}
      </Button>
    </form>
  );
}
