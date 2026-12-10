import Link from "next/link";
import { CARACTERISTICAS, OPERACIONES, TIPOS } from "@/lib/catalogo";
import type { Filtros as F } from "@/lib/inmuebles";

function Segmentado({ nombre, valor, opciones }: { nombre: string; valor?: number | string; opciones: [string, string][] }) {
  return (
    <div className="flex rounded-md border border-linea overflow-hidden text-sm">
      {opciones.map(([v, l]) => (
        <label
          key={v}
          className="flex-1 text-center py-2 cursor-pointer border-l border-linea first:border-l-0 hover:bg-superficie has-checked:bg-tinta has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-marca"
        >
          <input type="radio" name={nombre} value={v} defaultChecked={String(valor ?? "") === v} className="sr-only" />
          {l}
        </label>
      ))}
    </div>
  );
}

const PRINCIPALES = ["pileta", "patio", "jardin", "parrilla", "cochera_cubierta", "balcon"];

/** Formulario GET: los filtros quedan en la URL y se pueden compartir. */
export function Filtros({ f, localidades }: { f: F; localidades: string[] }) {
  const resto = CARACTERISTICAS.filter((c) => !PRINCIPALES.includes(c.clave));
  const activos =
    [f.operacion, f.tipo, f.localidad, f.dormitorios, f.ambientes, f.banos, f.precioMin, f.precioMax, f.supMin, f.zona].filter(Boolean).length + f.car.length;
  return (
    <>
      {/* En mobile el formulario se despliega con un checkbox (sin JS); en escritorio siempre visible. */}
      <input type="checkbox" id="ver-filtros" className="peer sr-only" />
      <label htmlFor="ver-filtros" className="lg:hidden btn-secundario w-full mb-3 peer-checked:mb-5 peer-focus-visible:outline-2 peer-focus-visible:outline-marca">
        Filtros{activos > 0 && <span className="num text-gris">({activos})</span>}
      </label>
      <form id="filtros" action="/buscar" className="hidden peer-checked:block lg:block space-y-5">
        {f.zona && <input type="hidden" name="zona" value={f.zona.join(",")} />}
        <input type="hidden" name="orden" value={f.orden} />

        <div>
          <span className="etiqueta">Operación</span>
          <Segmentado nombre="operacion" valor={f.operacion} opciones={[["", "Todas"], ...OPERACIONES.map((o) => [o.valor, o.label] as [string, string])]} />
        </div>

        <div>
          <label htmlFor="f-tipo" className="etiqueta">Tipo de inmueble</label>
          <select id="f-tipo" name="tipo" defaultValue={f.tipo ?? ""} className="campo">
            <option value="">Todos</option>
            {TIPOS.map((t) => <option key={t.valor} value={t.valor}>{t.label}</option>)}
          </select>
        </div>

        <div>
          <label htmlFor="f-localidad" className="etiqueta">Zona</label>
          <select id="f-localidad" name="localidad" defaultValue={f.localidad ?? ""} className="campo">
            <option value="">Todas las zonas</option>
            {localidades.map((l) => <option key={l}>{l}</option>)}
          </select>
          {f.zona && (
            <p className="ayuda">
              Filtrando por el área del mapa.{" "}
              <Link href={`/buscar?${new URLSearchParams({ ...(f.operacion && { operacion: f.operacion }) })}`} className="text-marca underline">Quitar</Link>
            </p>
          )}
        </div>

        <div>
          <span className="etiqueta">Dormitorios</span>
          <Segmentado nombre="dormitorios" valor={f.dormitorios} opciones={[["", "Todos"], ["1", "1+"], ["2", "2+"], ["3", "3+"], ["4", "4+"]]} />
        </div>
        <div>
          <span className="etiqueta">Ambientes</span>
          <Segmentado nombre="ambientes" valor={f.ambientes} opciones={[["", "Todos"], ["1", "1+"], ["2", "2+"], ["3", "3+"], ["4", "4+"]]} />
        </div>
        <div>
          <span className="etiqueta">Baños</span>
          <Segmentado nombre="banos" valor={f.banos} opciones={[["", "Todos"], ["1", "1+"], ["2", "2+"], ["3", "3+"]]} />
        </div>

        <div>
          <span className="etiqueta">Precio</span>
          <div className="grid grid-cols-[80px_1fr_1fr] gap-2">
            <select name="moneda" defaultValue={f.moneda ?? (f.operacion === "alquiler" ? "ARS" : "USD")} className="campo px-2" aria-label="Moneda">
              <option value="USD">USD</option>
              <option value="ARS">$</option>
            </select>
            <input name="precio_min" type="number" min={0} defaultValue={f.precioMin} placeholder="Mín." className="campo num" aria-label="Precio desde" />
            <input name="precio_max" type="number" min={0} defaultValue={f.precioMax} placeholder="Máx." className="campo num" aria-label="Precio hasta" />
          </div>
          <p className="ayuda">Los alquileres suelen publicarse en pesos.</p>
        </div>

        <div>
          <label htmlFor="f-sup" className="etiqueta">Superficie total mínima</label>
          <input id="f-sup" name="sup_min" type="number" min={0} defaultValue={f.supMin} placeholder="m²" className="campo num" />
        </div>

        <fieldset>
          <legend className="etiqueta">Características</legend>
          <div className="grid grid-cols-2 gap-y-1.5 gap-x-2 text-sm">
            {PRINCIPALES.map((k) => (
              <label key={k} className="inline-flex items-center gap-2">
                <input type="checkbox" name="car" value={k} defaultChecked={f.car.includes(k)} className="accent-marca" />
                {CARACTERISTICAS.find((c) => c.clave === k)!.label}
              </label>
            ))}
          </div>
          <details className="mt-2" open={resto.some((c) => f.car.includes(c.clave))}>
            <summary className="text-sm text-marca cursor-pointer">Más características</summary>
            <div className="grid grid-cols-2 gap-y-1.5 gap-x-2 text-sm mt-2">
              {resto.map((c) => (
                <label key={c.clave} className="inline-flex items-center gap-2">
                  <input type="checkbox" name="car" value={c.clave} defaultChecked={f.car.includes(c.clave)} className="accent-marca" />
                  {c.label}
                </label>
              ))}
            </div>
          </details>
        </fieldset>

        <div className="flex gap-2 pt-1">
          <button className="btn-primario flex-1">Aplicar filtros</button>
          <Link href="/buscar" className="btn-secundario">Limpiar</Link>
        </div>
      </form>
    </>
  );
}
