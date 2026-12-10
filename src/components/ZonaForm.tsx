"use client";

import { useState } from "react";
import { LocateFixed } from "lucide-react";
import { guardarZona } from "@/app/acciones";
import { MapaSelector } from "./mapas";

const RADIOS = [2, 5, 10, 20, 50];

export function ZonaForm({ inicial }: { inicial: { nombre: string | null; lat: number | null; lng: number | null; radio: number } }) {
  const [pos, setPos] = useState({ lat: inicial.lat, lng: inicial.lng });
  const [radio, setRadio] = useState(inicial.radio);
  const [aviso, setAviso] = useState<string | null>(null);

  function usarUbicacion() {
    if (!navigator.geolocation) return setAviso("Este navegador no permite obtener la ubicación. Marcá tu zona en el mapa.");
    setAviso("Buscando tu ubicación…");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setPos({ lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6) });
        setAviso(null);
      },
      () => setAviso("No pudimos obtener tu ubicación. Marcá tu zona haciendo click en el mapa."),
      { enableHighAccuracy: false, timeout: 10000 },
    );
  }

  return (
    <form action={guardarZona} className="grid gap-4 md:grid-cols-[280px_1fr]">
      <div className="space-y-4">
        <div>
          <label htmlFor="zona_nombre" className="etiqueta">Nombre de la zona</label>
          <input id="zona_nombre" name="zona_nombre" defaultValue={inicial.nombre ?? ""} placeholder="Ej.: Cerca del trabajo" className="campo" />
        </div>
        <div>
          <label htmlFor="radio" className="etiqueta">Distancia máxima</label>
          <select id="radio" name="radio" value={radio} onChange={(e) => setRadio(Number(e.target.value))} className="campo">
            {RADIOS.map((r) => <option key={r} value={r}>Hasta {r} km</option>)}
          </select>
        </div>
        <button type="button" onClick={usarUbicacion} className="btn-secundario w-full">
          <LocateFixed size={16} aria-hidden="true" /> Usar mi ubicación actual
        </button>
        <p className="text-sm text-gris" aria-live="polite">{aviso ?? "O hacé click en el mapa para marcar el centro de tu zona."}</p>
        <input type="hidden" name="lat" value={pos.lat ?? ""} />
        <input type="hidden" name="lng" value={pos.lng ?? ""} />
        <button className="btn-primario w-full" disabled={pos.lat == null}>Guardar zona</button>
      </div>
      <div className="h-72 md:h-auto md:min-h-80 rounded-md border border-linea overflow-hidden">
        <MapaSelector lat={pos.lat} lng={pos.lng} radioKm={radio} onChange={(lat, lng) => setPos({ lat, lng })} />
      </div>
    </form>
  );
}
