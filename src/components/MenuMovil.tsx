"use client";

import { useRef } from "react";
import Link from "next/link";
import { Menu } from "lucide-react";

const ENLACES = [
  ["/buscar?operacion=venta", "Comprar"],
  ["/buscar?operacion=alquiler", "Alquilar"],
  ["/buscar", "Ver en el mapa"],
  ["/contacto", "Contacto"],
];

/** Menú del portal en pantallas chicas (en escritorio se ve la barra). Se cierra al elegir una opción. */
export function MenuMovil() {
  const menu = useRef<HTMLDetailsElement>(null);
  return (
    <details ref={menu} className="sm:hidden relative group">
      <summary className="list-none cursor-pointer grid place-items-center size-9 -ml-1 rounded-md hover:bg-superficie" aria-label="Menú">
        <Menu size={20} aria-hidden="true" />
      </summary>
      <nav
        onClick={(e) => (e.target as HTMLElement).closest("a") && menu.current?.removeAttribute("open")}
        className="absolute left-0 top-11 z-[900] w-52 rounded-md border border-linea bg-white py-1 shadow-lg"
      >
        {ENLACES.map(([href, label]) => (
          <Link key={href} href={href} className="block px-4 py-2.5 text-sm hover:bg-superficie">
            {label}
          </Link>
        ))}
      </nav>
    </details>
  );
}
