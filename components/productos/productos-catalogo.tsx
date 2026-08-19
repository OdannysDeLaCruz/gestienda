"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  listarProductosConPrecioTienda,
  ponerPrecioTienda,
} from "@/lib/actions/productos";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";

type Producto = {
  id: string;
  nombre: string;
  precioTienda: number | null;
};

export function ProductosCatalogo({ tiendaId }: { tiendaId: string }) {
  const [busqueda, setBusqueda] = useState("");
  const [productos, setProductos] = useState<Producto[]>([]);
  const [cargando, setCargando] = useState(true);

  const recargar = useCallback(
    async (query: string) => {
      const resultado = await listarProductosConPrecioTienda(
        tiendaId,
        query || undefined
      );
      if (resultado.ok) setProductos(resultado.data);
      setCargando(false);
    },
    [tiendaId]
  );

  useEffect(() => {
    const handle = setTimeout(() => recargar(busqueda), 250);
    return () => clearTimeout(handle);
  }, [busqueda, recargar]);

  function handleBusquedaChange(value: string) {
    setCargando(true);
    setBusqueda(value);
  }

  return (
    <div className="flex flex-col gap-4">
      <Input
        value={busqueda}
        onChange={(e) => handleBusquedaChange(e.target.value)}
        placeholder="Buscar producto..."
        className="max-w-sm"
      />

      {cargando ? (
        <p className="text-sm text-muted-foreground">Cargando...</p>
      ) : productos.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Sin resultados. El catálogo de productos lo administra el
          superadmin de la plataforma.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Producto</TableHead>
              <TableHead>Precio en esta tienda</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {productos.map((producto) => (
              <ProductoRow
                key={producto.id}
                tiendaId={tiendaId}
                producto={producto}
              />
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}

function ProductoRow({
  tiendaId,
  producto,
}: {
  tiendaId: string;
  producto: Producto;
}) {
  const [isPending, startTransition] = useTransition();
  const [precio, setPrecio] = useState(
    producto.precioTienda !== null ? String(producto.precioTienda) : ""
  );

  function guardar() {
    const precioNumero = Number(precio);
    if (!Number.isFinite(precioNumero) || precioNumero < 0) {
      toast.error("Ingresa un precio válido.");
      return;
    }

    startTransition(async () => {
      const resultado = await ponerPrecioTienda({
        tiendaId,
        productoId: producto.id,
        precio: precioNumero,
      });
      if (!resultado.ok) {
        toast.error(resultado.error);
        return;
      }
      toast.success("Precio actualizado.");
    });
  }

  return (
    <TableRow>
      <TableCell>{producto.nombre}</TableCell>
      <TableCell>
        <div className="flex items-center gap-2">
          <Input
            type="number"
            min="0"
            step="0.01"
            value={precio}
            onChange={(e) => setPrecio(e.target.value)}
            placeholder="Sin precio"
            className="w-24 sm:w-32"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isPending}
            onClick={guardar}
          >
            Guardar
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}
