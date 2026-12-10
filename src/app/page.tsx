import Link from "next/link";
import { gestorAlPanel } from "@/lib/auth";
import { buscarInmuebles, destacados, leerFiltros, localidades, recientes } from "@/lib/inmuebles";
import { OPERACIONES, TIPOS } from "@/lib/catalogo";
import { TarjetaInmueble } from "@/components/TarjetaInmueble";
import { Mapa } from "@/components/mapas";

export default async function Home() {
  await gestorAlPanel();
  const todos = buscarInmuebles(leerFiltros({}));
  const listaDestacados = destacados(3);
  const ultimos = recientes(6);

  return (
    <main>
      <section className="border-b border-linea">
        <div className="mx-auto max-w-7xl px-4 pt-8 pb-6">
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight max-w-2xl">Casas, departamentos y terrenos en venta y alquiler</h1>
          <p className="text-gris mt-2">{todos.length} propiedades publicadas en {localidades().length} localidades.</p>

          <form action="/buscar" className="mt-6 grid gap-2 sm:grid-cols-[auto_1fr_1fr_auto] items-end">
            <fieldset className="flex rounded-md border border-linea overflow-hidden text-sm h-10">
              <legend className="sr-only">Operación</legend>
              {OPERACIONES.map((o, n) => (
                <label key={o.valor} className="px-4 grid place-items-center cursor-pointer border-l border-linea first:border-l-0 has-checked:bg-tinta has-checked:text-white">
                  <input type="radio" name="operacion" value={o.valor} defaultChecked={n === 0} className="sr-only" />
                  {o.label === "Venta" ? "Comprar" : "Alquilar"}
                </label>
              ))}
            </fieldset>
            <select name="tipo" className="campo" aria-label="Tipo de inmueble" defaultValue="">
              <option value="">Todos los tipos</option>
              {TIPOS.map((t) => <option key={t.valor} value={t.valor}>{t.label}</option>)}
            </select>
            <select name="localidad" className="campo" aria-label="Zona" defaultValue="">
              <option value="">Todas las zonas</option>
              {localidades().map((l) => <option key={l}>{l}</option>)}
            </select>
            <button className="btn-primario px-6">Buscar</button>
          </form>
        </div>

        <div className="h-[420px] border-t border-linea">
          <Mapa puntos={todos} zoomRueda={false} />
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10 space-y-12">
        {listaDestacados.length > 0 && (
          <section>
            <h2 className="text-xl font-semibold mb-5">Destacados</h2>
            <ul className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {listaDestacados.map((i, n) => <li key={i.id}><TarjetaInmueble i={i} primera={n < 3} /></li>)}
            </ul>
          </section>
        )}

        <section>
          <div className="flex items-baseline justify-between mb-5">
            <h2 className="text-xl font-semibold">Recién publicados</h2>
            <Link href="/buscar" className="text-sm text-marca">Ver todos</Link>
          </div>
          <ul className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {ultimos.map((i) => <li key={i.id}><TarjetaInmueble i={i} /></li>)}
          </ul>
        </section>

        <section className="rounded-md bg-superficie p-6 sm:p-8 grid gap-4 sm:grid-cols-[1fr_auto] items-center">
          <div>
            <h2 className="text-xl font-semibold">¿No encontrás lo que buscás?</h2>
            <p className="text-gris mt-1 max-w-xl">
              Contale al gestor qué necesitás: zona, cantidad de dormitorios, presupuesto. Te responde con propiedades que todavía no
              están publicadas o que se ajustan a lo que pediste.
            </p>
          </div>
          <Link href="/cliente/mensajes" className="btn-primario">Escribirle al gestor</Link>
        </section>
      </div>
    </main>
  );
}
