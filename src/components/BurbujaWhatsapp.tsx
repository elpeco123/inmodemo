"use client";

import { usePathname } from "next/navigation";
import { IconoWhatsapp } from "./IconosMarca";

/** Botón flotante de WhatsApp. En la ficha de un inmueble, el mensaje ya menciona su código. */
export function BurbujaWhatsapp({ numero }: { numero: string }) {
  const ruta = usePathname();
  // En el chat con el gestor taparía el botón Enviar, y ahí ya están hablando.
  if (ruta.startsWith("/cliente/mensajes") || ruta.startsWith("/admin")) return null;

  const id = /^\/inmuebles\/(\d+)/.exec(ruta)?.[1];
  const texto = id
    ? `Hola, quiero consultar por la propiedad con código ${id.padStart(5, "0")}.`
    : "Hola, quiero hacer una consulta.";

  return (
    <a
      href={`https://wa.me/${numero}?text=${encodeURIComponent(texto)}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escribinos por WhatsApp"
      title="Escribinos por WhatsApp"
      className="fixed right-4 bottom-4 sm:right-6 sm:bottom-6 z-[800] grid place-items-center size-14 rounded-full bg-[#25d366] text-white shadow-lg hover:bg-[#1fb957] focus-visible:outline-offset-4"
    >
      <IconoWhatsapp size={28} />
    </a>
  );
}
