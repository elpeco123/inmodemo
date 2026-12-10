"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Mapa } from "./mapas";
import { TarjetaInmueble } from "./TarjetaInmueble";
import type { InmuebleResumen } from "@/lib/inmuebles";

const ORDENES = [
  ["recientes", "Más recientes"],
  ["precio_asc", "Menor precio"],
  ["precio_desc", "Mayor precio"],
  ["superficie", "Mayor superficie"],
];

/** Lista + mapa sincronizados: pasar por una tarjeta resalta su pin y viceversa. */
export function Resultados({ items, titulo }: { items: InmuebleResumen[]; titulo: string }) {
  const [activo, setActivo] = useState<number | null>(null);
  const [vista, setVista] = useState<"lista" | "mapa">("lista");
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();

  // Registrar la búsqueda (para las estadísticas del gestor). Cambiar el orden no es una búsqueda nueva,
  // y repetir la misma en la pestaña no suma.
  const consulta = [...sp.entries()]
    .filter(([k, v]) => k !== "orden" && v !== "")
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .sort()
    .join("&");
  useEffect(() => {
    const clave = `busqueda:${consulta}`;
    if (sessionStorage.getItem(clave)) return;
    sessionStorage.setItem(clave, "1");
    fetch("/api/busquedas", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ q: consulta }), keepalive: true });
  }, [consulta]);

  const ir = (cambios: Record<string, string>) => {
    const p = new URLSearchParams(sp);
    for (const [k, v] of Object.entries(cambios)) p.set(k, v);
    router.push(`${pathname}?${p}`, { scroll: false });
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] min-w-0">
      <section className={`${vista === "mapa" ? "hidden xl:block" : ""} min-w-0`}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h1 className="text-lg font-semibold num">{titulo}</h1>
          <label className="flex items-center gap-2 text-sm">
            <span className="text-gris">Ordenar por</span>
            <select value={sp.get("orden") ?? "recientes"} onChange={(e) => ir({ orden: e.target.value })} className="campo w-auto h-9">
              {ORDENES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
        </div>
        {items.length === 0 ? (
          <div className="rounded-md border border-dashed border-linea p-8 text-center">
            <p className="font-medium">No hay inmuebles con estos filtros.</p>
            <p className="text-sm text-gris mt-1">Probá con menos filtros o contanos qué buscás y el gestor te recomienda opciones.</p>
            <a href="/cliente/mensajes" className="btn-primario mt-4">Escribirle al gestor</a>
          </div>
        ) : (
          <ul className="grid gap-x-5 gap-y-8 sm:grid-cols-2">
            {items.map((i, n) => (
              <li
                key={i.id}
                onMouseEnter={() => setActivo(i.id)}
                onMouseLeave={() => setActivo(null)}
                className={`rounded-md transition-shadow ${activo === i.id ? "ring-2 ring-marca ring-offset-4" : ""}`}
              >
                <TarjetaInmueble i={i} primera={n < 2} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={`${vista === "lista" ? "hidden xl:block" : ""} xl:sticky xl:top-4 h-[calc(100vh-9rem)] xl:h-[calc(100vh-6rem)] rounded-md overflow-hidden border border-linea`}>
        <Mapa
          puntos={items}
          activoId={activo}
          onActivo={setActivo}
          onBuscarZona={(z) => ir({ zona: z.join(",") })}
          ajustar={!sp.get("zona")}
        />
      </section>

      <div className="xl:hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-[700]">
        <button onClick={() => setVista(vista === "lista" ? "mapa" : "lista")} className="btn-primario shadow-lg">
          {vista === "lista" ? "Ver en el mapa" : "Ver listado"}
        </button>
      </div>
    </div>
  );
}
