import Link from "next/link";
import { Check } from "lucide-react";
import { requerirRol } from "@/lib/auth";
import { buscarInmuebles, leerFiltros, obtenerInmueble } from "@/lib/inmuebles";
import { ESTADOS, OPERACIONES, formatNumero, formatPrecio, labelEstado, labelTipo } from "@/lib/catalogo";
import { cambiarEstadoAccion } from "@/app/acciones";
import { EtiquetaOperacion, Foto } from "@/components/TarjetaInmueble";

export const metadata = { title: "Inmuebles" };

export default async function Page({ searchParams }: PageProps<"/admin/inmuebles">) {
  await requerirRol("admin", "/admin/inmuebles");
  const sp = await searchParams;
  const f = leerFiltros(sp);
  const lista = buscarInmuebles(f, { admin: true });
  const guardado = Number(sp.guardado) ? obtenerInmueble(Number(sp.guardado)) : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Inmuebles</h1>
        <Link href="/admin/inmuebles/nuevo" className="btn-primario">Publicar inmueble</Link>
      </div>

      {guardado && (
        <p role="status" className="rounded-md border border-marca/30 bg-marca-suave px-4 py-3 text-sm">
          Guardado: <Link href={`/inmuebles/${guardado.id}`} className="underline">{guardado.titulo}</Link>
        </p>
      )}

      <form className="flex flex-wrap gap-2">
        <input name="q" defaultValue={f.q} placeholder="Buscar por título, dirección o barrio" className="campo max-w-xs" aria-label="Buscar" />
        <select name="operacion" defaultValue={f.operacion ?? ""} className="campo w-auto" aria-label="Operación">
          <option value="">Venta y alquiler</option>
          {OPERACIONES.map((o) => <option key={o.valor} value={o.valor}>{o.label}</option>)}
        </select>
        <select name="estado" defaultValue={f.estado ?? ""} className="campo w-auto" aria-label="Estado">
          <option value="">Todos los estados</option>
          {ESTADOS.map((e) => <option key={e.valor} value={e.valor}>{e.label}</option>)}
        </select>
        <select name="orden" defaultValue={f.orden} className="campo w-auto" aria-label="Ordenar">
          <option value="recientes">Más recientes</option>
          <option value="visitas">Más visitas</option>
          <option value="consultas">Más consultas</option>
          <option value="precio_desc">Mayor precio</option>
        </select>
        <button className="btn-secundario">Filtrar</button>
      </form>

      <div className="overflow-x-auto rounded-md border border-linea bg-white">
        <table className="w-full text-sm">
          <thead className="text-left text-gris border-b border-linea">
            <tr>
              <th className="font-medium px-3 py-2.5">Inmueble</th>
              <th className="font-medium px-3 py-2.5">Precio</th>
              <th className="font-medium px-3 py-2.5 text-right">Visitas</th>
              <th className="font-medium px-3 py-2.5 text-right">Consultas</th>
              <th className="font-medium px-3 py-2.5">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-linea">
            {lista.map((i) => (
              <tr key={i.id} className="align-middle">
                <td className="px-3 py-3">
                  <div className="flex items-center gap-3 min-w-60">
                    <Foto src={i.portada} alt="" className="h-12 w-16 rounded shrink-0" />
                    <div className="min-w-0">
                      <Link href={`/admin/inmuebles/${i.id}`} title="Editar" className="font-medium hover:text-marca hover:underline line-clamp-1">{i.titulo}</Link>
                      <p className="text-gris line-clamp-1">
                        {labelTipo(i.tipo)} en {i.barrio ? `${i.barrio}, ` : ""}{i.localidad}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-3 whitespace-nowrap">
                  <div className="num font-medium">{formatPrecio(i.precio, i.moneda)}</div>
                  <EtiquetaOperacion operacion={i.operacion} />
                </td>
                <td className="px-3 py-3 text-right num">{formatNumero(i.visitas ?? 0)}</td>
                <td className="px-3 py-3 text-right num">{i.consultas ?? 0}</td>
                <td className="px-3 py-3">
                  {/* key: React resetea el form tras la acción; remontarlo muestra el estado nuevo. */}
                  <form key={i.estado} action={cambiarEstadoAccion} className="flex items-center gap-1.5">
                    <input type="hidden" name="id" value={i.id} />
                    <select name="estado" defaultValue={i.estado} className="campo h-8 w-auto text-xs" aria-label={`Estado de ${i.titulo}`}>
                      {ESTADOS.map((e) => <option key={e.valor} value={e.valor}>{labelEstado(e.valor, i.operacion)}</option>)}
                    </select>
                    <button className="btn-secundario btn-chico px-2" aria-label={`Aplicar estado de ${i.titulo}`} title="Aplicar">
                      <Check size={14} aria-hidden="true" />
                    </button>
                  </form>
                  {!!i.destacado && <p className="text-xs text-gris mt-1">Destacado en inicio</p>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {lista.length === 0 && <p className="p-6 text-sm text-gris">Ningún inmueble coincide con el filtro.</p>}
      </div>
      <p className="text-sm text-gris num">{lista.length} inmuebles</p>
    </div>
  );
}
