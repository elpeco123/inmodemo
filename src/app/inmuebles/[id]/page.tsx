import Link from "next/link";
import { notFound } from "next/navigation";
import { Check } from "lucide-react";
import { usuarioActual } from "@/lib/auth";
import { distanciaKm, obtenerInmueble } from "@/lib/inmuebles";
import { formatNumero, formatPrecio, labelCaracteristica, labelEstado, labelOperacion, labelTipo } from "@/lib/catalogo";
import { consultarInmueble } from "@/app/acciones";
import { Galeria } from "@/components/Galeria";
import { DatosClave, EtiquetaOperacion } from "@/components/TarjetaInmueble";
import { Mapa } from "@/components/mapas";
import { RegistrarVisita } from "@/components/RegistrarVisita";

export async function generateMetadata({ params }: PageProps<"/inmuebles/[id]">) {
  const i = obtenerInmueble(Number((await params).id));
  return { title: i && i.estado !== "pausada" ? i.titulo : "Página no encontrada" };
}

export default async function Page({ params }: PageProps<"/inmuebles/[id]">) {
  const [i, u] = [obtenerInmueble(Number((await params).id)), await usuarioActual()];
  if (!i || (i.estado === "pausada" && u?.rol !== "admin")) notFound();

  const siNo = (v: number) => (v ? "Sí" : "No");
  const ficha: [string, string | number | null | undefined][] = [
    ["Tipo", labelTipo(i.tipo)],
    ["Operación", labelOperacion(i.operacion)],
    ["Superficie total", i.sup_total && `${formatNumero(i.sup_total)} m²`],
    ["Superficie cubierta", i.sup_cubierta && `${formatNumero(i.sup_cubierta)} m²`],
    ["Superficie descubierta", i.sup_total && i.sup_cubierta && i.sup_total > i.sup_cubierta ? `${formatNumero(i.sup_total - i.sup_cubierta)} m²` : null],
    ["Ambientes", i.ambientes],
    ["Dormitorios", i.dormitorios],
    ["Baños", i.banos],
    ["Toilettes", i.toilettes],
    ["Cocheras", i.cocheras],
    ["Plantas", i.plantas],
    ["Antigüedad", i.antiguedad === 0 ? "A estrenar" : i.antiguedad && `${i.antiguedad} años`],
    ["Orientación", i.orientacion],
    ["Disposición", i.disposicion],
    ["Estado", i.estado_conservacion],
    ["Expensas", i.expensas && formatPrecio(i.expensas, "ARS")],
    ["Apto crédito", siNo(i.apto_credito)],
    ["Apto profesional", siNo(i.apto_profesional)],
    ["Acepta mascotas", siNo(i.mascotas)],
  ];
  const distancia = u?.zona_lat != null && i.lat != null ? distanciaKm(u.zona_lat, u.zona_lng!, i.lat, i.lng!) : null;

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6">
      {u?.rol !== "admin" && <RegistrarVisita id={i.id} />}
      {u?.rol === "admin" && (
        <p className="mb-4 rounded-md bg-marca-suave px-4 py-2.5 text-sm flex flex-wrap gap-x-4 justify-between">
          Vista previa de la ficha tal como la ven los clientes. Tus visitas no se cuentan en las estadísticas.
          <Link href="/admin/inmuebles" className="text-marca underline">Volver al panel</Link>
        </p>
      )}
      <nav aria-label="Ruta" className="text-sm text-gris mb-4 flex flex-wrap gap-1.5">
        <Link href={`/buscar?operacion=${i.operacion}`} className="hover:text-marca">{labelOperacion(i.operacion)}</Link>
        <span aria-hidden="true">/</span>
        <Link href={`/buscar?operacion=${i.operacion}&tipo=${i.tipo}`} className="hover:text-marca">{labelTipo(i.tipo)}</Link>
        <span aria-hidden="true">/</span>
        <Link href={`/buscar?operacion=${i.operacion}&localidad=${encodeURIComponent(i.localidad)}`} className="hover:text-marca">{i.localidad}</Link>
      </nav>

      {i.estado !== "activa" && (
        <p className="mb-4 rounded-md bg-tinta text-white px-4 py-2.5 text-sm">
          Esta propiedad está {labelEstado(i.estado, i.operacion).toLowerCase()}. Escribinos y te mostramos opciones parecidas.
        </p>
      )}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-8">
          <Galeria fotos={i.fotos} titulo={i.titulo} />

          <header className="space-y-3">
            <div className="lg:hidden flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <EtiquetaOperacion operacion={i.operacion} />
              <p className="text-2xl font-semibold num">
                {formatPrecio(i.precio, i.moneda)}
                {i.operacion === "alquiler" && <span className="text-base font-normal text-gris"> por mes</span>}
              </p>
              {i.expensas ? <p className="text-sm text-gris num">+ {formatPrecio(i.expensas, "ARS")} de expensas</p> : null}
              <a href="#consultar" className="text-sm text-marca underline">Consultar</a>
            </div>
            <h1 className="text-2xl font-semibold leading-tight">{i.titulo}</h1>
            <p className="text-gris">
              {i.direccion}, {i.barrio ? `${i.barrio}, ` : ""}{i.localidad}, {i.provincia}
            </p>
            <DatosClave i={i} grande />
          </header>

          {i.descripcion && (
            <section>
              <h2 className="font-semibold mb-2">Descripción</h2>
              <p className="whitespace-pre-line leading-relaxed max-w-prose">{i.descripcion}</p>
            </section>
          )}

          <section>
            <h2 className="font-semibold mb-3">Ficha técnica</h2>
            <dl className="grid sm:grid-cols-2 gap-x-8 border-t border-linea">
              {ficha
                .filter(([, v]) => v !== null && v !== undefined && v !== "" && v !== 0)
                .map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 py-2.5 border-b border-linea text-sm">
                    <dt className="text-gris">{k}</dt>
                    <dd className="font-medium num text-right">{v}</dd>
                  </div>
                ))}
            </dl>
          </section>

          {i.caracteristicas.length > 0 && (
            <section>
              <h2 className="font-semibold mb-3">Características</h2>
              <ul className="grid grid-cols-2 sm:grid-cols-3 gap-y-2 gap-x-4 text-sm">
                {i.caracteristicas.map((c) => (
                  <li key={c} className="inline-flex items-center gap-2">
                    <Check size={16} className="text-marca" aria-hidden="true" />
                    {labelCaracteristica(c)}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {i.lat != null && (
            <section>
              <h2 className="font-semibold mb-3">Ubicación</h2>
              <div className="h-80 rounded-md overflow-hidden border border-linea">
                <Mapa puntos={[i]} zoomRueda={false} />
              </div>
            </section>
          )}
        </div>

        <aside id="consultar" className="scroll-mt-4 lg:sticky lg:top-4 lg:self-start rounded-md border border-linea p-5 space-y-4">
          <div>
            <EtiquetaOperacion operacion={i.operacion} />
            <p className="text-3xl font-semibold num mt-2">
              {formatPrecio(i.precio, i.moneda)}
              {i.operacion === "alquiler" && <span className="text-base font-normal text-gris"> por mes</span>}
            </p>
            {i.expensas ? <p className="text-sm text-gris num">+ {formatPrecio(i.expensas, "ARS")} de expensas</p> : null}
            {distancia !== null && <p className="text-sm text-gris mt-1 num">A {distancia < 1 ? "menos de 1" : Math.round(distancia)} km de tu zona</p>}
          </div>

          {u?.rol === "admin" ? (
            <Link href={`/admin/inmuebles/${i.id}`} className="btn-primario w-full">Editar publicación</Link>
          ) : u ? (
            <form action={consultarInmueble} className="space-y-3">
              <input type="hidden" name="inmueble_id" value={i.id} />
              <label htmlFor="texto" className="etiqueta">Consultar al gestor</label>
              <textarea
                id="texto"
                name="texto"
                rows={4}
                className="campo"
                defaultValue={`Hola, me interesa "${i.titulo}". ¿Sigue disponible? Me gustaría coordinar una visita.`}
              />
              <button className="btn-primario w-full">Enviar consulta</button>
              <p className="ayuda">La respuesta te llega a Mensajes, en tu panel.</p>
            </form>
          ) : (
            <div className="space-y-2">
              <p className="text-sm">Ingresá para consultar por esta propiedad y coordinar una visita.</p>
              <Link href={`/ingresar?next=/inmuebles/${i.id}`} className="btn-primario w-full">Ingresar para consultar</Link>
              <Link href={`/registro?next=/inmuebles/${i.id}`} className="btn-secundario w-full">Crear cuenta</Link>
            </div>
          )}
          <p className="text-xs text-gris border-t border-linea pt-3">Código de propiedad: <span className="num">{String(i.id).padStart(5, "0")}</span></p>
        </aside>
      </div>
    </main>
  );
}
