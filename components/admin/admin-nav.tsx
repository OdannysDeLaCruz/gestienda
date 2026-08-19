"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const links = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/tiendas", label: "Tiendas" },
  { href: "/admin/productos", label: "Productos" },
];

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 text-sm sm:mx-0 sm:px-0">
      {links.map((link) => {
        // "/admin" necesita match exacto (si no, siempre quedaría activo
        // porque todas las rutas de /admin empiezan con ese prefijo).
        const active =
          link.href === "/admin"
            ? pathname === "/admin"
            : pathname.startsWith(link.href);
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
    </nav>
  );
}
