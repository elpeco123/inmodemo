"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { formatPrecio, formatPrecioCorto } from "@/lib/catalogo";

export type PuntoMapa = {
  id: number;
  lat: number | null;
  lng: number | null;
  precio: number;
  moneda: string;
  titulo: string;
  portada: string | null;
  operacion: string;
};

type Props = {
  puntos: PuntoMapa[];
  activoId?: number | null;
  onActivo?: (id: number | null) => void;
  /** Si se pasa, aparece "Buscar en esta zona" cuando el usuario mueve el mapa. */
  onBuscarZona?: (zona: [number, number, number, number]) => void;
  /** Encuadrar el mapa a los puntos cada vez que cambian. */
  ajustar?: boolean;
  /** Círculo de la zona del cliente. */
  zona?: { lat: number; lng: number; radioKm: number } | null;
  zoomRueda?: boolean;
};

const OSM = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const icono = (p: PuntoMapa, activo: boolean) =>
  L.divIcon({ className: `pin${activo ? " activo" : ""}`, html: `<span>${esc(formatPrecioCorto(p.precio, p.moneda))}</span>`, iconSize: [0, 0] });

const popup = (p: PuntoMapa) => `
  <a href="/inmuebles/${p.id}" style="display:block;color:inherit;text-decoration:none">
    ${p.portada ? `<img src="${esc(p.portada)}" alt="" style="width:100%;height:120px;object-fit:cover;display:block">` : ""}
    <div style="padding:8px 10px 10px">
      <div style="font-weight:600;font-size:15px;font-variant-numeric:tabular-nums">${esc(formatPrecio(p.precio, p.moneda))}</div>
      <div style="font-size:13px;margin-top:2px">${esc(p.titulo)}</div>
      <div style="font-size:12px;color:var(--color-marca);margin-top:6px">Ver ficha</div>
    </div>
  </a>`;

export default function Mapa({ puntos, activoId = null, onActivo, onBuscarZona, ajustar = true, zona, zoomRueda = true }: Props) {
  const div = useRef<HTMLDivElement>(null);
  const mapa = useRef<L.Map | null>(null);
  const capa = useRef<L.LayerGroup | null>(null);
  const marcadores = useRef(new Map<number, { m: L.Marker; p: PuntoMapa }>());
  // Movimientos hechos por código (encuadre, cambio de tamaño): no cuentan como "el usuario movió el mapa".
  // Leaflet emite moveend de forma síncrona en ambos casos.
  const silencio = useRef(false);
  const encuadrePendiente = useRef<L.LatLngBounds | null>(null);
  const callbacks = useRef({ onActivo, onBuscarZona });
  // "Buscar en esta zona" aparece si el usuario movió el mapa después de cargar estos puntos.
  const puntosActuales = useRef(puntos);
  const [movidoCon, setMovidoCon] = useState<PuntoMapa[] | null>(null);
  const movido = movidoCon === puntos;

  useEffect(() => {
    callbacks.current = { onActivo, onBuscarZona };
    puntosActuales.current = puntos;
  });

  // Crear el mapa una sola vez (Leaflet falla si se inicializa dos veces el mismo div).
  useEffect(() => {
    const m = L.map(div.current!, { scrollWheelZoom: zoomRueda }).setView([-34.6, -58.45], 5);
    L.tileLayer(OSM, { attribution: "&copy; OpenStreetMap", maxZoom: 19 }).addTo(m);
    capa.current = L.layerGroup().addTo(m);
    // De lejos los precios se pisan: se muestran como puntos hasta acercarse.
    const lejos = () => div.current?.classList.toggle("lejos", m.getZoom() < 12);
    m.on("zoomend", lejos);
    lejos();
    m.on("moveend", () => {
      if (!silencio.current) setMovidoCon(puntosActuales.current);
    });
    mapa.current = m;
    // El contenedor puede tomar su tamaño después (p. ej. vista de mapa oculta en mobile): reencuadrar al aparecer.
    const ro = new ResizeObserver(() => {
      silencio.current = true;
      m.invalidateSize();
      if (encuadrePendiente.current && div.current!.clientWidth) {
        m.fitBounds(encuadrePendiente.current, { padding: [40, 40], maxZoom: 15, animate: false });
        encuadrePendiente.current = null;
      }
      silencio.current = false;
    });
    ro.observe(div.current!);
    return () => {
      ro.disconnect();
      m.remove();
      mapa.current = null;
    };
  }, [zoomRueda]);

  useEffect(() => {
    const m = mapa.current!;
    capa.current!.clearLayers();
    marcadores.current.clear();
    const conGeo = puntos.filter((p) => p.lat != null && p.lng != null);
    for (const p of conGeo) {
      const marcador = L.marker([p.lat!, p.lng!], { icon: icono(p, false), keyboard: true, title: p.titulo })
        .bindPopup(popup(p), { closeButton: false, offset: [0, -28] })
        .on("mouseover", () => callbacks.current.onActivo?.(p.id))
        .on("mouseout", () => callbacks.current.onActivo?.(null))
        .addTo(capa.current!);
      marcadores.current.set(p.id, { m: marcador, p });
    }
    if (zona) {
      L.circle([zona.lat, zona.lng], { radius: zona.radioKm * 1000, color: "#1d5a4a", weight: 1.5, fillOpacity: 0.06 }).addTo(capa.current!);
    }
    if (ajustar) {
      const bounds = L.latLngBounds(conGeo.map((p) => [p.lat!, p.lng!] as [number, number]));
      if (zona) bounds.extend(L.latLng(zona.lat, zona.lng).toBounds(zona.radioKm * 2000));
      if (bounds.isValid() && !div.current!.clientWidth) encuadrePendiente.current = bounds;
      else if (bounds.isValid()) {
        silencio.current = true;
        m.fitBounds(bounds, { padding: [40, 40], maxZoom: 15, animate: false });
        silencio.current = false;
      }
    }
  }, [puntos, ajustar, zona]);

  useEffect(() => {
    for (const [id, { m, p }] of marcadores.current) {
      const activo = id === activoId;
      m.setIcon(icono(p, activo));
      m.setZIndexOffset(activo ? 1000 : 0);
    }
  }, [activoId, puntos]);

  function buscarAca() {
    const b = mapa.current!.getBounds();
    callbacks.current.onBuscarZona?.([b.getSouth(), b.getWest(), b.getNorth(), b.getEast()].map((n) => +n.toFixed(5)) as [number, number, number, number]);
    setMovidoCon(null);
  }

  return (
    <div className="relative h-full w-full">
      <div ref={div} className="h-full w-full bg-superficie" />
      {onBuscarZona && movido && (
        <button onClick={buscarAca} className="btn-primario btn-chico absolute left-1/2 top-3 -translate-x-1/2 z-[500] shadow">
          Buscar en esta zona
        </button>
      )}
    </div>
  );
}
