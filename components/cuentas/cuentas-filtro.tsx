"use client";

import { useRouter } from "next/navigation";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function CuentasFiltro({
  tiendaId,
  activo,
}: {
  tiendaId: string;
  activo?: "ABIERTA" | "CERRADA";
}) {
  const router = useRouter();

  return (
    <Tabs
      value={activo ?? "TODAS"}
      onValueChange={(value) => {
        const base = `/dashboard/t/${tiendaId}/cuentas`;
        router.push(value === "TODAS" ? base : `${base}?estado=${value}`);
      }}
    >
      <TabsList>
        <TabsTrigger value="TODAS">Todas</TabsTrigger>
        <TabsTrigger value="ABIERTA">Abiertas</TabsTrigger>
        <TabsTrigger value="CERRADA">Cerradas</TabsTrigger>
      </TabsList>
    </Tabs>
  );
}
