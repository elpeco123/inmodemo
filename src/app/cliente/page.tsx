import Link from "next/link";
import { requerirRol } from "@/lib/auth";
import { buscarInmuebles, cercanos, leerFiltros } from "@/lib/inmuebles";
import { recomendadosPorGestor } from "@/lib/chat";
import { TarjetaInmueble } from "@/components/TarjetaInmueble";
import { ZonaForm } from "@/components/ZonaForm";
import { Mapa } from "@/components/mapas";

export const metadata = { title: "Mi panel" };

export default async function Page() {
  const u = await requerirRol("cliente", "/cliente");
  const tieneZona = u.zona_lat != null && u.zona_lng != null;
  const cerca = tieneZona ? cercanos(u.zona_lat!, u.zona_lng!, u.zona_radio_km) : [];
  const idsGestor = recomendadosPorGestor(u.id);
  const delGestor = idsGestor.length
    ? buscarInmuebles(leerFiltros({}), { admin: true }).filter((i) => idsGestor.includes(i.id)).sort((a, b) => idsGestor.indexOf(a.id) - idsGestor.indexOf(b.id))
    : [];
  const zona = tieneZona ? { lat: u.zona_lat!, lng: u.zona_lng!, radioKm: u.zona_radio_km } : null;
  const formZona = <ZonaForm inicial={{ nombre: u.zona_nombre, lat: u.zona_lat, lng: u.zona_lng, radio: u.zona_radio_km }} />;

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Hola, {u.nombre.split(" ")[0]}</h1>
          <p className="text-gris mt-1">
            {tieneZona
              ? `Te mostramos lo publicado a menos de ${u.zona_radio_km} km de ${u.zona_nombre ?? "tu zona"}.`
              : "Marcá tu zona y te mostramos lo que está publicado cerca."}
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/buscar" className="btn-secundario">Buscar con filtros</Link>
          <Link href="/cliente/mensajes" className="btn-primario">Hablar con el gestor</Link>
        </div>
      </div>

      {!tieneZona ? (
        <section className="rounded-md border border-linea p-5">
          <h2 className="font-semibold mb-4">Tu zona</h2>
          {formZona}
        </section>
      ) : (
        <section className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl font-semibold">Cerca de tu zona</h2>
            <span className="text-sm text-gris num">{cerca.length} propiedades a menos de {u.zona_radio_km} km</span>
          </div>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
            {cerca.length ? (
              <ul className="grid gap-x-5 gap-y-8 sm:grid-cols-2">
                {cerca.map((i, n) => <li key={i.id}><TarjetaInmueble i={i} distancia={i.distancia} primera={n < 2} /></li>)}
              </ul>
            ) : (
              <div className="rounded-md border border-dashed border-linea p-8 text-center">
                <p className="font-medium">No hay propiedades publicadas en ese radio.</p>
                <p className="text-sm text-gris mt-1">Ampliá la distancia o contale al gestor qué buscás.</p>
              </div>
            )}
            <div className="h-80 lg:h-[520px] rounded-md overflow-hidden border border-linea lg:sticky lg:top-4">
              <Mapa puntos={cerca} zona={zona} zoomRueda={false} />
            </div>
          </div>
          <details className="rounded-md border border-linea">
            <summary className="cursor-pointer px-5 py-3 text-sm font-medium">Cambiar mi zona</summary>
            <div className="px-5 pb-5">{formZona}</div>
          </details>
        </section>
      )}

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Te recomendó tu gestor</h2>
        {delGestor.length ? (
          <ul className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {delGestor.map((i) => <li key={i.id}><TarjetaInmueble i={i} /></li>)}
          </ul>
        ) : (
          <p className="text-sm text-gris">
            Todavía no te recomendó nada. <Link href="/cliente/mensajes" className="text-marca underline">Contale qué buscás</Link> y te responde por mensaje.
          </p>
        )}
      </section>
    </main>
  );
}
