"use client";

import { useEffect } from "react";

/** Cuenta una visita por inmueble y pestaña (recargar la ficha no suma). */
export function RegistrarVisita({ id }: { id: number }) {
  useEffect(() => {
    const clave = `visita-${id}`;
    if (sessionStorage.getItem(clave)) return;
    sessionStorage.setItem(clave, "1");
    fetch("/api/visitas", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }), keepalive: true });
  }, [id]);
  return null;
}
