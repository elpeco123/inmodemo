"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";

type Props = {
  lat: number | null;
  lng: number | null;
  /** Sin onChange el mapa es de solo lectura: muestra el punto y no se puede mover. */
  onChange?: (lat: number, lng: number) => void;
  radioKm?: number;
  etiqueta?: string;
};

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Mapa para marcar un punto: click en el mapa o arrastrar el pin. */
export default function MapaSelector({ lat, lng, onChange, radioKm, etiqueta = "Ubicación" }: Props) {
  const editable = !!onChange;
  const div = useRef<HTMLDivElement>(null);
  const mapa = useRef<L.Map | null>(null);
  const pin = useRef<L.Marker | null>(null);
  const circulo = useRef<L.Circle | null>(null);
  const cambio = useRef(onChange);

  useEffect(() => {
    cambio.current = onChange;
  });

  useEffect(() => {
    const m = L.map(div.current!).setView([-34.6, -58.45], 5);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "&copy; OpenStreetMap", maxZoom: 19 }).addTo(m);
    m.on("click", (e: L.LeafletMouseEvent) => cambio.current?.(+e.latlng.lat.toFixed(6), +e.latlng.lng.toFixed(6)));
    mapa.current = m;
    // Si el mapa nació oculto (p. ej. dentro de un <details> cerrado), reencuadrar al aparecer.
    const ro = new ResizeObserver(() => {
      m.invalidateSize();
      if (circulo.current) m.fitBounds(circulo.current.getBounds(), { padding: [20, 20], animate: false });
      else if (pin.current) m.setView(pin.current.getLatLng(), m.getZoom(), { animate: false });
    });
    ro.observe(div.current!);
    return () => {
      ro.disconnect();
      m.remove();
      mapa.current = pin.current = circulo.current = null;
    };
  }, []);

  useEffect(() => {
    const m = mapa.current!;
    if (lat == null || lng == null) return;
    if (!pin.current) {
      const icono = L.divIcon({ className: "pin zona", html: `<span>${esc(etiqueta)}</span>`, iconSize: [0, 0] });
      pin.current = L.marker([lat, lng], { icon: icono, draggable: editable, autoPan: true, keyboard: editable })
        .on("dragend", () => {
          const p = pin.current!.getLatLng();
          cambio.current?.(+p.lat.toFixed(6), +p.lng.toFixed(6));
        })
        .addTo(m);
      m.setView([lat, lng], 15, { animate: false });
    } else {
      pin.current.setLatLng([lat, lng]);
      if (!m.getBounds().contains([lat, lng])) m.setView([lat, lng], Math.max(m.getZoom(), 13));
    }
    if (radioKm) {
      if (!circulo.current) circulo.current = L.circle([lat, lng], { radius: radioKm * 1000, color: "#1d5a4a", weight: 1.5, fillOpacity: 0.06 }).addTo(m);
      circulo.current.setLatLng([lat, lng]).setRadius(radioKm * 1000);
      m.fitBounds(circulo.current.getBounds(), { padding: [20, 20], animate: false });
    }
    // etiqueta/editable no cambian durante la vida del mapa.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lat, lng, radioKm]);

  return <div ref={div} className="h-full w-full bg-superficie rounded-md" />;
}
