"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  listarProductos,
  crearProducto,
  editarProducto,
  eliminarProducto,
} from "@/lib/actions/productos";
import { formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type Producto = {
  id: string;
  nombre: string;
  createdAt: Date | string;
  createdBy: { name: string | null; email: string | null } | null;
};

// Curaduría del catálogo global desde /admin: mismo patrón que
// `components/productos/productos-catalogo.tsx` (búsqueda con debounce +
// dialog de creación), pero sin scope de tienda ni precio — acá solo
// interesa el catálogo en sí (nombre, quién lo creó, cuándo).
export function ProductosAdmin() {
  const [busqueda, setBusqueda] = useState("");
  const [productos, setProductos] = useState<Producto[]>([]);
  const [cargando, setCargando] = useState(true);

  const recargar = useCallback(async (query: string) => {
    const resultado = await listarProductos(query || undefined);
    if (resultado.ok) setProductos(resultado.data);
    setCargando(false);
  }, []);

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
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Input
          value={busqueda}
          onChange={(e) => handleBusquedaChange(e.target.value)}
          placeholder="Buscar producto..."
          className="sm:max-w-sm"
        />
        <NuevoProductoDialog onCreated={() => recargar(busqueda)} />
      </div>

      {cargando ? (
        <p className="text-sm text-muted-foreground">Cargando...</p>
      ) : productos.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Sin resultados. Puedes crear el producto desde el botón de arriba.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Producto</TableHead>
              <TableHead className="hidden sm:table-cell">
                Creado por
              </TableHead>
              <TableHead className="hidden sm:table-cell">Fecha</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {productos.map((producto) => (
              <ProductoRow
                key={producto.id}
                producto={producto}
                onChanged={() => recargar(busqueda)}
              />
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}

function ProductoRow({
  producto,
  onChanged,
}: {
  producto: Producto;
  onChanged: () => void;
}) {
  const [isPending, startTransition] = useTransition();

  function eliminar() {
    if (!confirm(`¿Eliminar "${producto.nombre}" del catálogo global?`)) {
      return;
    }
    startTransition(async () => {
      const resultado = await eliminarProducto(producto.id);
      if (!resultado.ok) {
        toast.error(resultado.error);
        return;
      }
      toast.success("Producto eliminado.");
      onChanged();
    });
  }

  return (
    <TableRow>
      <TableCell>{producto.nombre}</TableCell>
      <TableCell className="hidden text-muted-foreground sm:table-cell">
        {producto.createdBy?.name ?? producto.createdBy?.email ?? "—"}
      </TableCell>
      <TableCell className="hidden text-muted-foreground sm:table-cell">
        {formatDate(producto.createdAt)}
      </TableCell>
      <TableCell className="flex justify-end gap-2">
        <EditarProductoDialog producto={producto} onChanged={onChanged} />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={isPending}
          onClick={eliminar}
        >
          Eliminar
        </Button>
      </TableCell>
    </TableRow>
  );
}

function EditarProductoDialog({
  producto,
  onChanged,
}: {
  producto: Producto;
  onChanged: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [nombre, setNombre] = useState(producto.nombre);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    startTransition(async () => {
      const resultado = await editarProducto(producto.id, { nombre });
      if (!resultado.ok) {
        toast.error(resultado.error);
        return;
      }
      toast.success("Producto actualizado.");
      setOpen(false);
      onChanged();
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="ghost" size="sm">Editar</Button>} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar producto</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="nombreProductoEdit">Nombre</Label>
            <Input
              id="nombreProductoEdit"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              required
              minLength={2}
              maxLength={150}
            />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Guardando..." : "Guardar cambios"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function NuevoProductoDialog({ onCreated }: { onCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [nombre, setNombre] = useState("");

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    startTransition(async () => {
      const resultado = await crearProducto({ nombre });
      if (!resultado.ok) {
        toast.error(resultado.error);
        return;
      }
      toast.success("Producto creado en el catálogo global.");
      setNombre("");
      setOpen(false);
      onCreated();
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={<Button variant="outline">Nuevo producto</Button>}
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nuevo producto en el catálogo</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="nombreProducto">Nombre</Label>
            <Input
              id="nombreProducto"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              required
              minLength={2}
              maxLength={150}
            />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Creando..." : "Crear producto"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
