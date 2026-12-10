"use client";

import { useActionState, useState, startTransition, type FormEvent, type ReactNode } from "react";
import { MapPin } from "lucide-react";
import { guardarContactoAccion } from "@/app/acciones";
import { ubicarDireccion } from "@/lib/geo";
import type { Contacto } from "@/lib/contacto";
import { MapaSelector } from "./mapas";

function Campo({ id, label, ayuda, children }: { id: string; label: string; ayuda?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="etiqueta">{label}</label>
      {children}
      {ayuda && <p className="ayuda">{ayuda}</p>}
    </div>
  );
}

export function FormContacto({ c }: { c: Contacto }) {
  const [estado, accion, guardando] = useActionState(guardarContactoAccion, undefined);
  const [pos, setPos] = useState({ lat: c.lat ? Number(c.lat) : null, lng: c.lng ? Number(c.lng) : null });
  const [geo, setGeo] = useState<string | null>(null);

  // Envío manual: con <form action> React vacía el formulario al volver.
  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    startTransition(() => accion(datos));
  }

  async function ubicar(direccion: string) {
    if (!direccion.trim()) return setGeo("Escribí la dirección para buscarla.");
    setGeo("Buscando…");
    try {
      const hit = await ubicarDireccion(direccion);
      if (!hit) return setGeo("No encontramos esa dirección. Marcá el punto a mano en el mapa.");
      setPos({ lat: hit.lat, lng: hit.lng });
      setGeo(`Encontrada: ${hit.nombre}. Si no es exacto, arrastrá el pin.`);
    } catch {
      setGeo("No se pudo consultar el buscador de direcciones. Marcá el punto a mano en el mapa.");
    }
  }

  return (
    <form onSubmit={enviar} className="space-y-8">
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="font-semibold mb-3">Cómo contactarlos</legend>
        <Campo
          id="whatsapp"
          label="WhatsApp"
          ayuda="Con código de país, sin 0 ni 15. Ej.: 54 9 11 5555 0101. Si lo dejás vacío no aparece la burbuja de WhatsApp."
        >
          <input id="whatsapp" name="whatsapp" type="tel" inputMode="tel" defaultValue={c.whatsapp} placeholder="54 9 11 5555 0101" className="campo num" />
        </Campo>
        <Campo id="telefono" label="Teléfono fijo" ayuda="Como querés que se vea, ej.: (011) 4555-0100.">
          <input id="telefono" name="telefono" type="tel" defaultValue={c.telefono} className="campo num" />
        </Campo>
        <Campo id="email" label="Email">
          <input id="email" name="email" type="email" defaultValue={c.email} className="campo" />
        </Campo>
        <div />
        <Campo id="instagram" label="Instagram" ayuda="Usuario (@inmobiliaria) o enlace al perfil.">
          <input id="instagram" name="instagram" defaultValue={c.instagram} placeholder="@inmobiliaria" className="campo" />
        </Campo>
        <Campo id="facebook" label="Facebook" ayuda="Usuario o enlace a la página.">
          <input id="facebook" name="facebook" defaultValue={c.facebook} placeholder="inmobiliaria" className="campo" />
        </Campo>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="font-semibold mb-3">Oficina</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo id="direccion" label="Dirección">
            <input id="direccion" name="direccion" defaultValue={c.direccion} placeholder="Av. Santa Fe 1234, CABA" className="campo" />
          </Campo>
          <Campo id="horario" label="Horario de atención">
            <input id="horario" name="horario" defaultValue={c.horario} placeholder="Lunes a viernes de 9 a 18 h" className="campo" />
          </Campo>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={(e) => ubicar((e.currentTarget.form?.elements.namedItem("direccion") as HTMLInputElement).value)}
            className="btn-secundario"
          >
            <MapPin size={16} aria-hidden="true" /> Ubicar dirección en el mapa
          </button>
          <p className="text-sm text-gris" aria-live="polite">{geo ?? "O hacé click en el mapa para marcar la oficina."}</p>
        </div>
        <div className="h-72 rounded-md border border-linea overflow-hidden">
          <MapaSelector lat={pos.lat} lng={pos.lng} etiqueta="Oficina" onChange={(lat, lng) => setPos({ lat, lng })} />
        </div>
        <input type="hidden" name="lat" value={pos.lat ?? ""} />
        <input type="hidden" name="lng" value={pos.lng ?? ""} />
      </fieldset>

      <div className="flex flex-wrap items-center gap-3">
        <button className="btn-primario" disabled={guardando}>{guardando ? "Guardando…" : "Guardar datos de contacto"}</button>
        {estado && "error" in estado && estado.error && <p role="alert" className="text-sm text-error">{estado.error}</p>}
        {estado && "ok" in estado && <p role="status" className="text-sm text-marca">Datos guardados. Ya se ven en el portal.</p>}
      </div>
    </form>
  );
}
