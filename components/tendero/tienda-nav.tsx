"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function TiendaNav({
  tiendaId,
  mostrarCambiarTienda,
}: {
  tiendaId: string;
  mostrarCambiarTienda: boolean;
}) {
  const pathname = usePathname();
  const base = `/dashboard/t/${tiendaId}`;

  const links = [
    { href: `${base}/clientes`, label: "Clientes" },
    { href: `${base}/cuentas`, label: "Cuentas" },
    { href: `${base}/productos`, label: "Productos" },
  ];

  return (
    <nav className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 text-sm sm:mx-0 sm:px-0">
      {links.map((link) => {
        const active = pathname.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            className={cn(
              "shrink-0 border-b-2 border-transparent pb-2 text-muted-foreground transition-colors hover:text-foreground",
              active && "border-primary text-foreground"
            )}
          >
            {link.label}
          </Link>
        );
      })}
      {mostrarCambiarTienda && (
        <Link
          href="/dashboard"
          className="ml-auto shrink-0 border-b-2 border-transparent pb-2 text-muted-foreground transition-colors hover:text-foreground"
        >
          Cambiar de tienda
        </Link>
      )}
    </nav>
  );
}
