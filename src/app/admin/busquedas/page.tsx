import { formatNumero, formatPrecio } from "@/lib/catalogo";
import { requerirRol } from "@/lib/auth";
import {
  PERIODOS,
  busquedasSinResultados,
  caracteristicasBuscadas,
  dormitoriosBuscados,
  leerPeriodo,
  presupuestoTipico,
  resumen,
  resumenBusquedas,
  tiposBuscados,
  zonasBuscadas,
} from "@/lib/estadisticas";
import { Barras, BarrasApiladas, Cifra, Panel, SelectorPeriodo, type Serie } from "@/components/Graficos";

export const metadata = { title: "Búsquedas" };

const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "—");
const SERIES_RESULTADO: Serie[] = [
  { clave: "con", nombre: "Encontraron inmuebles", color: "bg-dato" },
  { clave: "sin", nombre: "Sin resultados", color: "bg-dato-sin" },
];

export default async function Page({ searchParams }: PageProps<"/admin/busquedas">) {
  await requerirRol("admin", "/admin/busquedas");
  const dias = leerPeriodo((await searchParams).dias);
  const r = resumenBusquedas(dias);
  const compra = presupuestoTipico(dias, "venta");
  const alquiler = presupuestoTipico(dias, "alquiler");
  const sinResultados = busquedasSinResultados(dias);
  const fecha = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short", timeZone: "UTC" });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Qué buscan los clientes</h1>
          <p className="text-sm text-gris mt-0.5">Cada búsqueda con filtros que se hace en el portal, y si encontró algo.</p>
        </div>
        <div className="min-w-0 max-w-full">
          <SelectorPeriodo ruta="/admin/busquedas" dias={dias} periodos={PERIODOS} />
        </div>
      </div>

      {resumen(dias).demo && (
        <p className="text-sm text-gris">Incluye búsquedas de demostración generadas al crear la base. Desde ahora se suman las reales.</p>
      )}

      <dl className="grid sm:grid-cols-2 lg:grid-cols-4 gap-px overflow-hidden rounded-md border border-linea bg-linea">
        <Cifra label="Búsquedas" valor={formatNumero(r.total)} actual={r.total} anterior={r.total_ant} />
        <Cifra
          label="Sin resultados"
          valor={pct(r.sin_resultados, r.total)}
          detalle={`${formatNumero(r.sin_resultados)} búsquedas no encontraron ningún inmueble`}
        />
        <Cifra
          label="Presupuesto típico para comprar"
          valor={compra ? formatPrecio(compra.mediana, "USD") : "—"}
          detalle={compra ? `Mediana del precio máximo en ${formatNumero(compra.n)} búsquedas` : "Nadie filtró por precio"}
        />
        <Cifra
          label="Presupuesto típico para alquilar"
          valor={alquiler ? formatPrecio(alquiler.mediana, "ARS") : "—"}
          detalle={alquiler ? `Mediana del precio máximo en ${formatNumero(alquiler.n)} búsquedas` : "Nadie filtró por precio"}
        />
      </dl>
      <p className="text-sm text-gris -mt-3 num">
        {pct(r.comprar, r.total)} buscan para comprar, {pct(r.alquilar, r.total)} para alquilar y el resto no eligió operación.
      </p>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel titulo="Zonas más buscadas" detalle="En naranja, las búsquedas que no encontraron nada">
          <BarrasApiladas datos={zonasBuscadas(dias)} series={SERIES_RESULTADO} vacio="Nadie filtró por zona en el período." />
        </Panel>
        <Panel titulo="Características más pedidas" detalle="Porcentaje de búsquedas que la incluyen">
          <Barras datos={caracteristicasBuscadas(dias)} nombre="búsquedas" total={r.total} vacio="Nadie filtró por características en el período." />
        </Panel>
        <Panel titulo="Dormitorios pedidos" detalle="Mínimo que eligieron al buscar">
          <Barras datos={dormitoriosBuscados(dias)} nombre="búsquedas" vacio="Nadie filtró por dormitorios en el período." />
        </Panel>
        <Panel titulo="Tipo de inmueble buscado">
          <Barras datos={tiposBuscados(dias)} nombre="búsquedas" vacio="Nadie filtró por tipo en el período." />
        </Panel>
      </div>

      <Panel
        titulo="Búsquedas sin resultados más repetidas"
        detalle="Lo que piden y hoy no tenés publicado: sirve para salir a captar inmuebles o avisar a esos clientes cuando entre algo."
      >
        {sinResultados.length === 0 ? (
          <p className="text-sm text-gris">Todas las búsquedas del período encontraron al menos un inmueble.</p>
        ) : (
          <div className="overflow-x-auto -mx-5 px-5">
            <table className="w-full text-sm">
              <thead className="text-left text-gris">
                <tr className="border-b border-linea">
                  <th className="font-medium py-2 pr-3">Búsqueda</th>
                  <th className="font-medium py-2 px-2 text-right">Veces</th>
                  <th className="font-medium py-2 px-2 text-right">Clientes registrados</th>
                  <th className="font-medium py-2 pl-2 text-right">Última</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-linea">
                {sinResultados.map((s) => (
                  <tr key={s.clave}>
                    <td className="py-2 pr-3">{s.descripcion}</td>
                    <td className="py-2 px-2 text-right num">{s.veces}</td>
                    <td className="py-2 px-2 text-right num">{s.clientes}</td>
                    <td className="py-2 pl-2 text-right num whitespace-nowrap">{fecha.format(new Date(s.ultima.replace(" ", "T") + "Z"))}</td>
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
