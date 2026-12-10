"use client";

import { useActionState, useRef, useState, startTransition, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { MapPin } from "lucide-react";
import { guardarInmuebleAccion } from "@/app/acciones";
import { MapaSelector } from "./mapas";
import { ubicarDireccion } from "@/lib/geo";
import { CARACTERISTICAS, CONSERVACION, DISPOSICIONES, ESTADOS, OPERACIONES, ORIENTACIONES, PROVINCIAS, TIPOS } from "@/lib/catalogo";
import type { Inmueble } from "@/lib/inmuebles";

function Seccion({ titulo, descripcion, children }: { titulo: string; descripcion?: string; children: ReactNode }) {
  return (
    <fieldset className="grid gap-6 md:grid-cols-[220px_1fr] border-t border-linea py-8 first:border-t-0 first:pt-0">
      <legend className="contents">
        <div>
          <h2 className="font-semibold">{titulo}</h2>
          {descripcion && <p className="text-sm text-gris mt-1">{descripcion}</p>}
        </div>
      </legend>
      <div className="space-y-4">{children}</div>
    </fieldset>
  );
}

function Campo({ label, nombre, children, ayuda }: { label: string; nombre: string; children?: ReactNode; ayuda?: string }) {
  return (
    <div>
      <label htmlFor={nombre} className="etiqueta">{label}</label>
      {children}
      {ayuda && <p className="ayuda">{ayuda}</p>}
    </div>
  );
}

const Numero = ({ nombre, valor, sufijo, min = 0, paso = 1 }: { nombre: string; valor?: number | null; sufijo?: string; min?: number; paso?: number }) => (
  <div className="relative">
    <input id={nombre} name={nombre} type="number" inputMode="decimal" min={min} step={paso} defaultValue={valor ?? ""} className={`campo num ${sufijo ? "pr-10" : ""}`} />
    {sufijo && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gris pointer-events-none">{sufijo}</span>}
  </div>
);

const Opciones = ({ nombre, valor, opciones, vacio = "Sin especificar" }: { nombre: string; valor?: string | null; opciones: string[]; vacio?: string }) => (
  <select id={nombre} name={nombre} defaultValue={valor ?? ""} className="campo">
    <option value="">{vacio}</option>
    {opciones.map((o) => (
      <option key={o}>{o}</option>
    ))}
  </select>
);

export function FormInmueble({ inmueble }: { inmueble?: Inmueble }) {
  const i = inmueble;
  const [estado, accion, guardando] = useActionState(guardarInmuebleAccion, undefined);
  const form = useRef<HTMLFormElement>(null);
  const [pos, setPos] = useState({ lat: i?.lat ?? null, lng: i?.lng ?? null });
  const [geo, setGeo] = useState<string | null>(null);
  const [previas, setPrevias] = useState<string[]>([]);

  // Envío manual: con <form action> React vacía el formulario al volver, y ante un error se perdería todo lo cargado.
  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    startTransition(() => accion(datos));
  }

  async function buscarDireccion() {
    const f = new FormData(form.current!);
    const q = ["direccion", "localidad", "provincia"].map((k) => String(f.get(k) ?? "").trim()).filter(Boolean).join(", ");
    if (!q) return setGeo("Escribí la dirección y la localidad para buscarla.");
    setGeo("Buscando…");
    try {
      const hit = await ubicarDireccion(q);
      if (!hit) return setGeo("No encontramos esa dirección. Marcá el punto a mano en el mapa.");
      setPos({ lat: hit.lat, lng: hit.lng });
      setGeo(`Encontrada: ${hit.nombre}. Si no es exacto, arrastrá el pin.`);
    } catch {
      setGeo("No se pudo consultar el buscador de direcciones. Marcá el punto a mano en el mapa.");
    }
  }

  return (
    <form ref={form} onSubmit={enviar} className="pb-24">
      {i && <input type="hidden" name="id" value={i.id} />}

      <Seccion titulo="Publicación" descripcion="Cómo se va a ver en el listado.">
        <Campo label="Título" nombre="titulo" ayuda="Ej.: Casa de 3 dormitorios con pileta y quincho">
          <input id="titulo" name="titulo" required maxLength={120} defaultValue={i?.titulo} className="campo" />
        </Campo>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <span className="etiqueta">Operación</span>
            <div className="flex gap-4 h-10 items-center">
              {OPERACIONES.map((o) => (
                <label key={o.valor} className="inline-flex items-center gap-2 text-sm">
                  <input type="radio" name="operacion" value={o.valor} required defaultChecked={(i?.operacion ?? "venta") === o.valor} className="accent-marca" />
                  {o.label}
                </label>
              ))}
            </div>
          </div>
          <Campo label="Tipo" nombre="tipo">
            <select id="tipo" name="tipo" required defaultValue={i?.tipo ?? "casa"} className="campo">
              {TIPOS.map((t) => (
                <option key={t.valor} value={t.valor}>{t.label}</option>
              ))}
            </select>
          </Campo>
          <Campo label="Estado" nombre="estado">
            <select id="estado" name="estado" defaultValue={i?.estado ?? "activa"} className="campo">
              {ESTADOS.map((e) => (
                <option key={e.valor} value={e.valor}>{e.label}</option>
              ))}
            </select>
          </Campo>
        </div>
        <label className="inline-flex items-center gap-2 text-sm">
          <input type="checkbox" name="destacado" defaultChecked={!!i?.destacado} className="accent-marca" />
          Mostrar en destacados de la página de inicio
        </label>
      </Seccion>

      <Seccion titulo="Precio">
        <div className="grid gap-4 sm:grid-cols-3">
          <Campo label="Precio" nombre="precio">
            <input id="precio" name="precio" type="number" inputMode="numeric" min={1} required defaultValue={i?.precio} className="campo num" />
          </Campo>
          <Campo label="Moneda" nombre="moneda">
            <select id="moneda" name="moneda" defaultValue={i?.moneda ?? "USD"} className="campo">
              <option value="USD">Dólares (USD)</option>
              <option value="ARS">Pesos (ARS)</option>
            </select>
          </Campo>
          <Campo label="Expensas mensuales" nombre="expensas" ayuda="En pesos. Dejalo vacío si no tiene.">
            <Numero nombre="expensas" valor={i?.expensas} sufijo="$" />
          </Campo>
        </div>
      </Seccion>

      <Seccion titulo="Ubicación" descripcion="El punto del mapa es el que usan las búsquedas por zona y las recomendaciones a clientes.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo label="Dirección" nombre="direccion" ayuda="Calle y altura, o lote y barrio.">
            <input id="direccion" name="direccion" required defaultValue={i?.direccion} className="campo" />
          </Campo>
          <Campo label="Barrio" nombre="barrio">
            <input id="barrio" name="barrio" defaultValue={i?.barrio ?? ""} className="campo" />
          </Campo>
          <Campo label="Localidad" nombre="localidad">
            <input id="localidad" name="localidad" required defaultValue={i?.localidad} className="campo" />
          </Campo>
          <Campo label="Provincia" nombre="provincia">
            <select id="provincia" name="provincia" required defaultValue={i?.provincia ?? "Buenos Aires"} className="campo">
              {PROVINCIAS.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </Campo>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={buscarDireccion} className="btn-secundario">
            <MapPin size={16} aria-hidden="true" /> Ubicar dirección en el mapa
          </button>
          <p className="text-sm text-gris" aria-live="polite">{geo ?? "O hacé click en el mapa para marcar el punto."}</p>
        </div>
        <div className="h-80 rounded-md border border-linea overflow-hidden">
          <MapaSelector lat={pos.lat} lng={pos.lng} onChange={(lat, lng) => setPos({ lat, lng })} />
        </div>
        <input type="hidden" name="lat" value={pos.lat ?? ""} />
        <input type="hidden" name="lng" value={pos.lng ?? ""} />
        {pos.lat != null && <p className="ayuda num">Coordenadas: {pos.lat}, {pos.lng}</p>}
      </Seccion>

      <Seccion titulo="Superficies y ambientes">
        <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
          <Campo label="Superficie total" nombre="sup_total"><Numero nombre="sup_total" valor={i?.sup_total} sufijo="m²" paso={0.01} /></Campo>
          <Campo label="Superficie cubierta" nombre="sup_cubierta"><Numero nombre="sup_cubierta" valor={i?.sup_cubierta} sufijo="m²" paso={0.01} /></Campo>
          <Campo label="Ambientes" nombre="ambientes"><Numero nombre="ambientes" valor={i?.ambientes} /></Campo>
          <Campo label="Dormitorios" nombre="dormitorios"><Numero nombre="dormitorios" valor={i?.dormitorios} /></Campo>
          <Campo label="Baños" nombre="banos"><Numero nombre="banos" valor={i?.banos} /></Campo>
          <Campo label="Toilettes" nombre="toilettes"><Numero nombre="toilettes" valor={i?.toilettes} /></Campo>
          <Campo label="Cocheras" nombre="cocheras"><Numero nombre="cocheras" valor={i?.cocheras} /></Campo>
          <Campo label="Plantas" nombre="plantas"><Numero nombre="plantas" valor={i?.plantas} /></Campo>
          <Campo label="Antigüedad" nombre="antiguedad" ayuda="0 si es a estrenar."><Numero nombre="antiguedad" valor={i?.antiguedad} sufijo="años" /></Campo>
        </div>
      </Seccion>

      <Seccion titulo="Detalles">
        <div className="grid gap-4 sm:grid-cols-3">
          <Campo label="Orientación" nombre="orientacion"><Opciones nombre="orientacion" valor={i?.orientacion} opciones={ORIENTACIONES} /></Campo>
          <Campo label="Disposición" nombre="disposicion"><Opciones nombre="disposicion" valor={i?.disposicion} opciones={DISPOSICIONES} /></Campo>
          <Campo label="Estado de conservación" nombre="estado_conservacion"><Opciones nombre="estado_conservacion" valor={i?.estado_conservacion} opciones={CONSERVACION} /></Campo>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          {[
            ["apto_credito", "Apto crédito"],
            ["apto_profesional", "Apto profesional"],
            ["mascotas", "Acepta mascotas"],
          ].map(([k, l]) => (
            <label key={k} className="inline-flex items-center gap-2 text-sm">
              <input type="checkbox" name={k} defaultChecked={!!i?.[k as "mascotas"]} className="accent-marca" />
              {l}
            </label>
          ))}
        </div>
      </Seccion>

      <Seccion titulo="Características" descripcion="Pileta, patio y el resto se usan como filtros en la búsqueda.">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-y-2 gap-x-4">
          {CARACTERISTICAS.map((c) => (
            <label key={c.clave} className="inline-flex items-center gap-2 text-sm">
              <input type="checkbox" name="car" value={c.clave} defaultChecked={i?.caracteristicas.includes(c.clave)} className="accent-marca" />
              {c.label}
            </label>
          ))}
        </div>
      </Seccion>

      <Seccion titulo="Fotos" descripcion="JPG, PNG o WEBP de hasta 8 MB. La portada es la que se ve en el listado.">
        {i && i.fotos.length > 0 && (
          <ul className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {i.fotos.map((f, n) => (
              <li key={f.id} className="space-y-1.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f.ruta} alt={`Foto ${n + 1}`} className="aspect-[4/3] w-full object-cover rounded-md" />
                <label className="flex items-center gap-2 text-xs">
                  <input type="radio" name="portada" value={f.id} defaultChecked={n === 0} className="accent-marca" /> Portada
                </label>
                <label className="flex items-center gap-2 text-xs text-error">
                  <input type="checkbox" name="quitar_foto" value={f.id} className="accent-error" /> Quitar
                </label>
              </li>
            ))}
          </ul>
        )}
        <div>
          <label htmlFor="fotos" className="etiqueta">{i?.fotos.length ? "Agregar fotos" : "Subir fotos"}</label>
          <input
            id="fotos"
            name="fotos"
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setPrevias(Array.from(e.target.files ?? []).map((f) => URL.createObjectURL(f)))}
            className="block text-sm file:mr-3 file:h-9 file:px-3 file:rounded-md file:border file:border-linea file:bg-white file:text-sm file:cursor-pointer"
          />
        </div>
        {previas.length > 0 && (
          <ul className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {previas.map((src) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={src} src={src} alt="" className="aspect-[4/3] w-full object-cover rounded" />
            ))}
          </ul>
        )}
      </Seccion>

      <Seccion titulo="Descripción">
        <textarea id="descripcion" name="descripcion" rows={7} defaultValue={i?.descripcion} className="campo" aria-label="Descripción" />
      </Seccion>

      <div className="fixed inset-x-0 bottom-0 z-[600] border-t border-linea bg-white">
        <div className="mx-auto max-w-5xl px-4 py-3 flex items-center gap-3">
          {estado?.error ? (
            <p role="alert" className="text-sm text-error mr-auto">{estado.error}</p>
          ) : (
            <span className="mr-auto" />
          )}
          <Link href="/admin/inmuebles" className="btn-secundario">Cancelar</Link>
          <button className="btn-primario" disabled={guardando}>
            {guardando ? "Guardando…" : i ? "Guardar cambios" : "Publicar inmueble"}
          </button>
        </div>
      </div>
    </form>
  );
}
