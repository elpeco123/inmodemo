"use client";

import dynamic from "next/dynamic";

// Leaflet usa window al importarse: los mapas se cargan solo en el navegador.
export const Mapa = dynamic(() => import("./Mapa"), { ssr: false, loading: () => <div className="h-full w-full bg-superficie" /> });
export const MapaSelector = dynamic(() => import("./MapaSelector"), {
  ssr: false,
  loading: () => <div className="h-full w-full bg-superficie rounded-md" />,
});
