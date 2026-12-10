"use client";

import { useState } from "react";
import { Foto } from "./TarjetaInmueble";

export function Galeria({ fotos, titulo }: { fotos: { id: number; ruta: string }[]; titulo: string }) {
  const [actual, setActual] = useState(0);
  if (!fotos.length) return <Foto src={null} alt={titulo} className="aspect-[16/10] w-full rounded-md" />;
  return (
    <div className="space-y-2">
      <div className="relative">
        <Foto primera src={fotos[actual].ruta} alt={`${titulo}, foto ${actual + 1} de ${fotos.length}`} className="aspect-[16/10] w-full rounded-md" />
        <span className="absolute right-3 bottom-3 rounded bg-tinta/80 px-2 py-1 text-xs text-white num">
          {actual + 1} / {fotos.length}
        </span>
      </div>
      {fotos.length > 1 && (
        <ul className="flex gap-2 overflow-x-auto">
          {fotos.map((f, n) => (
            <li key={f.id}>
              <button
                onClick={() => setActual(n)}
                aria-label={`Ver foto ${n + 1}`}
                aria-current={n === actual}
                className={`block rounded overflow-hidden cursor-pointer ${n === actual ? "ring-2 ring-marca" : "opacity-80 hover:opacity-100"}`}
              >
                <Foto src={f.ruta} alt="" className="h-16 w-24" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
