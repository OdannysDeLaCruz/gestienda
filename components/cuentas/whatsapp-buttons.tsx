"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { generarNotificacion } from "@/lib/actions/notificaciones";
import { Button } from "@/components/ui/button";

export function WhatsAppButtons({
  cuentaFiadoId,
  tieneTelefono,
  ultimoPagoId,
}: {
  cuentaFiadoId: string;
  tieneTelefono: boolean;
  ultimoPagoId: string | null;
}) {
  const [isPending, startTransition] = useTransition();

  function enviar(tipo: "RECORDATORIO" | "COMPROBANTE") {
    startTransition(async () => {
      const resultado = await generarNotificacion({
        cuentaFiadoId,
        tipo,
        pagoId: tipo === "COMPROBANTE" ? (ultimoPagoId ?? undefined) : undefined,
      });

      if (!resultado.ok) {
        toast.error(resultado.error);
        return;
      }

      window.open(resultado.data.enlaceWhatsApp, "_blank");
    });
  }

  if (!tieneTelefono) {
    return (
      <p className="text-left text-xs text-muted-foreground sm:max-w-48 sm:text-right">
        Este cliente no tiene teléfono registrado; no se pueden enviar
        mensajes de WhatsApp.
      </p>
    );
  }

  return (
    <div className="flex flex-col items-stretch gap-1 sm:items-end">
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isPending}
          onClick={() => enviar("RECORDATORIO")}
        >
          Enviar recordatorio
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isPending || !ultimoPagoId}
          onClick={() => enviar("COMPROBANTE")}
          title={
            !ultimoPagoId
              ? "Todavía no hay pagos registrados para esta cuenta."
              : undefined
          }
        >
          Enviar comprobante
        </Button>
      </div>
    </div>
  );
}
