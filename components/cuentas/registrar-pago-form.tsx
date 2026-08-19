"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { registrarPago } from "@/lib/actions/pagos";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const METODOS = [
  { value: "EFECTIVO", label: "Efectivo" },
  { value: "NEQUI", label: "Nequi" },
  { value: "TRANSFERENCIA", label: "Transferencia" },
  { value: "OTRO", label: "Otro" },
] as const;

export function RegistrarPagoForm({
  cuentaFiadoId,
  saldo,
}: {
  cuentaFiadoId: string;
  saldo: number;
}) {
  const [isPending, startTransition] = useTransition();
  const [monto, setMonto] = useState("");
  const [metodo, setMetodo] =
    useState<(typeof METODOS)[number]["value"]>("EFECTIVO");

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const montoNumero = Number(monto);
    if (!(montoNumero > 0)) {
      toast.error("Ingresa un monto válido.");
      return;
    }

    startTransition(async () => {
      const resultado = await registrarPago({
        cuentaFiadoId,
        monto: montoNumero,
        metodo,
      });

      if (!resultado.ok) {
        toast.error(resultado.error);
        return;
      }

      toast.success(
        resultado.data.cerrada
          ? "Abono registrado. La cuenta quedó cerrada."
          : "Abono registrado."
      );
      setMonto("");
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="montoPago">Monto (saldo: {saldo.toFixed(2)})</Label>
        <Input
          id="montoPago"
          type="number"
          min="0.01"
          max={saldo}
          step="0.01"
          value={monto}
          onChange={(e) => setMonto(e.target.value)}
          required
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="metodoPago">Método</Label>
        <Select
          value={metodo}
          onValueChange={(v) => setMetodo(v as (typeof METODOS)[number]["value"])}
        >
          <SelectTrigger id="metodoPago" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {METODOS.map((m) => (
              <SelectItem key={m.value} value={m.value}>
                {m.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <Button type="submit" disabled={isPending} className="w-fit">
        {isPending ? "Registrando..." : "Registrar abono"}
      </Button>
    </form>
  );
}
