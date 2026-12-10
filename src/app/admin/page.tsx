import Link from "next/link";
import { requerirRol } from "@/lib/auth";
import { formatNumero, labelEstado, labelTipo } from "@/lib/catalogo";
import { PERIODOS, actividad, cierresPor, consultasPor, leerPeriodo, masVistos, rendimientoPorTipo, resumen } from "@/lib/estadisticas";
import { Barras, BarrasOperacion, Cifra, Columnas, Panel, SelectorPeriodo } from "@/components/Graficos";
import { EtiquetaOperacion } from "@/components/TarjetaInmueble";

export const metadata = { title: "Estadísticas" };

const pct = (a: number, b: number) => (b ? `${((a / b) * 100).toLocaleString("es-AR", { maximumFractionDigits: 1 })}%` : "—");

export default async function Page({ searchParams }: PageProps<"/admin">) {
  await requerirRol("admin", "/admin");
  const dias = leerPeriodo((await searchParams).dias);
  const r = resumen(dias);
  const { unidad, puntos: serie } = actividad(dias);
  const porTipo = rendimientoPorTipo(dias);
  const vistos = masVistos(dias);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Estadísticas</h1>
        <div className="flex flex-wrap items-center gap-3 min-w-0 max-w-full">
          <SelectorPeriodo ruta="/admin" dias={dias} periodos={PERIODOS} />
          <Link href="/admin/inmuebles/nuevo" className="btn-primario">Publicar inmueble</Link>
        </div>
      </div>

      {r.demo && (
        <p className="text-sm text-gris -mt-3">
          Incluye historial de demostración: las visitas, consultas y cierres anteriores a la creación de la base se generaron automáticamente.
          Desde ahora se suman los reales.
        </p>
      )}

      {r.sin_leer > 0 && (
        <Link href="/admin/mensajes" className="block rounded-md border border-marca/30 bg-marca-suave px-4 py-3 text-sm hover:border-marca">
          Tenés <span className="font-semibold num">{r.sin_leer}</span> {r.sin_leer === 1 ? "mensaje sin leer" : "mensajes sin leer"} de clientes. Ir a mensajes
        </Link>
      )}

      <dl className="grid sm:grid-cols-2 lg:grid-cols-4 gap-px overflow-hidden rounded-md border border-linea bg-linea">
        <Cifra label="Visitas a fichas" valor={formatNumero(r.visitas)} actual={r.visitas} anterior={r.visitas_ant} />
        <Cifra label="Consultas desde fichas" valor={formatNumero(r.consultas)} actual={r.consultas} anterior={r.consultas_ant} />
        <Cifra label="Visitas que terminan en consulta" valor={pct(r.consultas, r.visitas)} detalle="Consultas sobre visitas" />
        <Cifra label="Chats nuevos" valor={formatNumero(r.chats_nuevos)} detalle={`${formatNumero(r.clientes_nuevos)} clientes nuevos registrados`} />
        <Cifra label="Vendidos" valor={formatNumero(r.ventas)} detalle={r.dias_venta !== null ? `${r.dias_venta} días promedio publicados` : undefined} />
        <Cifra label="Alquilados" valor={formatNumero(r.alquileres)} detalle={r.dias_alquiler !== null ? `${r.dias_alquiler} días promedio publicados` : undefined} />
        <Cifra label="Publicados ahora" valor={formatNumero(r.publicados)} />
        <Cifra label="Mensajes sin leer" valor={formatNumero(r.sin_leer)} />
      </dl>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel titulo="Visitas a fichas" detalle={`Por ${unidad}`}>
          <Columnas datos={serie.map((s) => ({ ...s, valor: s.visitas }))} nombre="visitas" />
        </Panel>
        <Panel titulo="Consultas desde fichas" detalle={`Por ${unidad}`}>
          <Columnas datos={serie.map((s) => ({ ...s, valor: s.consultas }))} nombre="consultas" />
        </Panel>

        <Panel titulo="Dónde se vende y se alquila más" detalle="Inmuebles cerrados por zona">
          <BarrasOperacion datos={cierresPor("zona", dias)} vacio="No hubo ventas ni alquileres en el período." />
        </Panel>
        <Panel titulo="Qué zonas generan más consultas">
          <Barras datos={consultasPor("zona", dias)} nombre="consultas" vacio="No hubo consultas en el período." />
        </Panel>

        <Panel titulo="Cierres por cantidad de dormitorios" detalle="Terrenos, locales y oficinas no se incluyen">
          <BarrasOperacion datos={cierresPor("dormitorios", dias)} vacio="No hubo ventas ni alquileres en el período." />
        </Panel>
        <Panel titulo="Consultas por cantidad de dormitorios">
          <Barras datos={consultasPor("dormitorios", dias)} nombre="consultas" vacio="No hubo consultas en el período." />
        </Panel>

        <Panel titulo="Cierres por tipo de inmueble">
          <BarrasOperacion datos={cierresPor("tipo", dias)} vacio="No hubo ventas ni alquileres en el período." />
        </Panel>

        <Panel titulo="Rendimiento por tipo de inmueble">
          <div className="overflow-x-auto -mx-5 px-5">
            <table className="w-full text-sm num">
              <thead className="text-left text-gris">
                <tr className="border-b border-linea">
                  <th className="font-medium py-2 pr-3">Tipo</th>
                  <th className="font-medium py-2 px-2 text-right">Publicados</th>
                  <th className="font-medium py-2 px-2 text-right">Visitas</th>
                  <th className="font-medium py-2 px-2 text-right">Consultas</th>
                  <th className="font-medium py-2 px-2 text-right">Consulta / visita</th>
                  <th className="font-medium py-2 pl-2 text-right">Cerrados</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-linea">
                {porTipo.map((t) => (
                  <tr key={t.tipo}>
                    <td className="py-2 pr-3">{labelTipo(t.tipo)}</td>
                    <td className="py-2 px-2 text-right">{t.publicados}</td>
                    <td className="py-2 px-2 text-right">{formatNumero(t.visitas)}</td>
                    <td className="py-2 px-2 text-right">{t.consultas}</td>
                    <td className="py-2 px-2 text-right">{pct(t.consultas, t.visitas)}</td>
                    <td className="py-2 pl-2 text-right" title={`${t.ventas} vendidos, ${t.alquileres} alquilados`}>{t.ventas + t.alquileres}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>

      <Panel titulo="Inmuebles más vistos" detalle="Las consultas son los mensajes que los clientes enviaron desde la ficha.">
        {vistos.length === 0 ? (
          <p className="text-sm text-gris">Todavía no hay visitas en el período.</p>
        ) : (
          <div className="overflow-x-auto -mx-5 px-5">
            <table className="w-full text-sm">
              <thead className="text-left text-gris">
                <tr className="border-b border-linea">
                  <th className="font-medium py-2 pr-3">Inmueble</th>
                  <th className="font-medium py-2 px-2">Estado</th>
                  <th className="font-medium py-2 px-2 text-right">Visitas</th>
                  <th className="font-medium py-2 px-2 text-right">Consultas</th>
                  <th className="font-medium py-2 pl-2 text-right">Consulta / visita</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-linea">
                {vistos.map((v) => (
                  <tr key={v.id}>
                    <td className="py-2 pr-3">
                      <Link href={`/admin/inmuebles/${v.id}`} className="hover:text-marca font-medium line-clamp-1">{v.titulo}</Link>
                      <span className="text-gris">{v.localidad}</span>
                    </td>
                    <td className="py-2 px-2 whitespace-nowrap">
                      <EtiquetaOperacion operacion={v.operacion} /> <span className="text-gris">{labelEstado(v.estado, v.operacion)}</span>
                    </td>
                    <td className="py-2 px-2 text-right num">{formatNumero(v.visitas)}</td>
                    <td className="py-2 px-2 text-right num">{v.consultas}</td>
                    <td className="py-2 pl-2 text-right num">{pct(v.consultas, v.visitas)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

    </div>
  );
}
