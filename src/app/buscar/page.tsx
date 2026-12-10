import { Filtros } from "@/components/Filtros";
import { gestorAlPanel } from "@/lib/auth";
import { Resultados } from "@/components/Resultados";
import { buscarInmuebles, leerFiltros, localidades } from "@/lib/inmuebles";
import { labelTipo } from "@/lib/catalogo";

export const metadata = { title: "Buscar propiedades" };

export default async function Page({ searchParams }: PageProps<"/buscar">) {
  await gestorAlPanel();
  const f = leerFiltros(await searchParams);
  const items = buscarInmuebles(f);

  const uno = items.length === 1;
  const singular = f.tipo === "ph" ? "PH" : f.tipo ? labelTipo(f.tipo).toLowerCase() : "inmueble";
  const que = uno || f.tipo === "ph" ? singular : f.tipo === "local" ? "locales" : `${singular}s`;
  const op = f.operacion === "venta" ? " en venta" : f.operacion === "alquiler" ? " en alquiler" : "";
  const donde = f.localidad ? ` en ${f.localidad}` : f.zona ? " en el área del mapa" : "";
  const titulo = `${items.length} ${que}${op}${donde}`;

  return (
    <main className="mx-auto w-full max-w-[1600px] px-4 py-6 grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
      <aside className="lg:sticky lg:top-4 lg:self-start lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto lg:pr-1">
        <Filtros f={f} localidades={localidades()} />
      </aside>
      <Resultados items={items} titulo={titulo} />
    </main>
  );
}
