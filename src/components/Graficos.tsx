import type { ReactNode } from "react";
import Link from "next/link";
import { formatNumero } from "@/lib/catalogo";

// Gráficos en HTML/CSS (sin librería). Paleta validada con el script de dataviz:
// venta #00896a, alquiler #bf6a10 (CVD ΔE 9.1), serie simple #257de0.
// Hover: tooltip nativo (title) + resaltado; cada barra lleva su número visible.

export function Panel({ titulo, detalle, children, className = "" }: { titulo: string; detalle?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-md border border-linea bg-white p-5 min-w-0 ${className}`}>
      <h2 className="font-semibold">{titulo}</h2>
      {detalle && <p className="text-sm text-gris mt-0.5">{detalle}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** Cifra con variación contra el período anterior (subir es bueno). */
export function Cifra({ label, valor, detalle, actual, anterior }: { label: string; valor: string; detalle?: string; actual?: number; anterior?: number }) {
  const delta = actual !== undefined && anterior ? Math.round(((actual - anterior) / anterior) * 100) : null;
  return (
    <div className="bg-white p-4">
      <p className="text-sm text-gris">{label}</p>
      <p className="text-2xl font-semibold num mt-1">{valor}</p>
      {delta !== null && (
        <p className={`text-xs num mt-1 ${delta >= 0 ? "text-marca" : "text-error"}`}>
          {delta >= 0 ? "▲ +" : "▼ "}
          {delta}% <span className="text-gris">vs. período anterior</span>
        </p>
      )}
      {detalle && <p className="text-xs text-gris mt-1">{detalle}</p>}
    </div>
  );
}

function tope(max: number) {
  if (max <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(max));
  const m = max / p;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p;
}

/** Columnas en el tiempo, una sola serie. */
export function Columnas({ datos, nombre, color = "bg-dato" }: { datos: { etiqueta: string; corta: string; valor: number }[]; nombre: string; color?: string }) {
  const max = tope(Math.max(...datos.map((d) => d.valor)));
  const cada = Math.ceil(datos.length / 6);
  const pico = datos.reduce((a, d, i) => (d.valor > datos[a].valor ? i : a), 0);
  return (
    <div className="grid grid-cols-[auto_1fr] gap-x-2">
      <div className="flex flex-col justify-between h-40 text-xs text-gris num text-right -my-1.5">
        <span>{formatNumero(max)}</span>
        <span>{formatNumero(max / 2)}</span>
        <span>0</span>
      </div>
      <div className="relative h-40 border-b border-linea">
        <div className="absolute inset-x-0 top-0 border-t border-linea/70" aria-hidden="true" />
        <div className="absolute inset-x-0 top-1/2 border-t border-linea/70" aria-hidden="true" />
        <ul className="relative flex h-full items-end gap-[2px]">
          {datos.map((d, i) => (
            <li key={d.etiqueta} title={`${d.etiqueta}: ${formatNumero(d.valor)} ${nombre}`} className="group flex-1 h-full flex items-end justify-center">
              <div
                className={`relative w-full max-w-6 rounded-t-[4px] ${color} group-hover:opacity-75`}
                style={{ height: `${(d.valor / max) * 100}%` }}
              >
                {(i === pico || i === datos.length - 1) && d.valor > 0 && (
                  <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 text-xs font-medium num whitespace-nowrap">{formatNumero(d.valor)}</span>
                )}
              </div>
              <span className="sr-only">{`${d.etiqueta}: ${d.valor}`}</span>
            </li>
          ))}
        </ul>
      </div>
      <span />
      <div className="flex gap-[2px] mt-1.5 text-xs text-gris" aria-hidden="true">
        {datos.map((d, i) => (
          <span key={d.etiqueta} className="flex-1 text-center whitespace-nowrap overflow-visible">
            {i % cada === 0 ? d.corta : ""}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Barras horizontales, una sola serie. Con `total`, el número muestra el porcentaje sobre ese total. */
export function Barras({ datos, nombre, vacio, total }: { datos: { etiqueta: string; valor: number }[]; nombre: string; vacio: string; total?: number }) {
  const max = Math.max(...datos.map((d) => d.valor), 0);
  if (!max) return <p className="text-sm text-gris">{vacio}</p>;
  const texto = (v: number) => (total ? `${Math.round((v / total) * 100)}%` : formatNumero(v));
  return (
    <ul className="space-y-2.5">
      {datos.map((d) => (
        <li key={d.etiqueta} title={`${d.etiqueta}: ${formatNumero(d.valor)} ${nombre}`} className="group grid grid-cols-[minmax(0,5.5rem)_1fr] sm:grid-cols-[minmax(0,9rem)_1fr] items-center gap-3 text-sm">
          <span className="truncate">{d.etiqueta}</span>
          {/* pr-10: lugar para el número al final de la barra más larga; el ancho es proporcional puro. */}
          <span className="flex items-center gap-2 pr-10">
            {d.valor > 0 && <span className="shrink-0 h-3.5 rounded-r-[4px] bg-dato group-hover:opacity-75" style={{ width: `${(d.valor / max) * 100}%` }} />}
            <span className="num text-xs font-medium">{texto(d.valor)}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

export type Serie = { clave: string; nombre: string; color: string };

export const SERIES_OPERACION: Serie[] = [
  { clave: "venta", nombre: "Vendidos", color: "bg-dato-venta" },
  { clave: "alquiler", nombre: "Alquilados", color: "bg-dato-alquiler" },
];

export function Leyenda({ series }: { series: Serie[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gris mb-3">
      {series.map((s) => (
        <li key={s.clave} className="inline-flex items-center gap-1.5">
          <span className={`size-2.5 rounded-sm ${s.color}`} aria-hidden="true" />
          {s.nombre}
        </li>
      ))}
    </ul>
  );
}

/** Barras apiladas (una parte por serie) con el total al final. */
export function BarrasApiladas({ datos, series, vacio }: { datos: ({ etiqueta: string } & Record<string, number | string>)[]; series: Serie[]; vacio: string }) {
  const valor = (d: (typeof datos)[number], k: string) => Number(d[k]) || 0;
  const totales = datos.map((d) => series.reduce((s, x) => s + valor(d, x.clave), 0));
  const max = Math.max(...totales, 0);
  if (!max) return <p className="text-sm text-gris">{vacio}</p>;
  return (
    <>
      <Leyenda series={series} />
      <ul className="space-y-2.5">
        {datos.map((d, n) => {
          const total = totales[n];
          const partes = series.filter((s) => valor(d, s.clave) > 0);
          const detalle = series.map((s) => `${s.nombre.toLowerCase()} ${formatNumero(valor(d, s.clave))}`).join(", ");
          return (
            <li key={d.etiqueta} className="grid grid-cols-[minmax(0,5.5rem)_1fr] sm:grid-cols-[minmax(0,9rem)_1fr] items-center gap-3 text-sm">
              <span className="truncate">{d.etiqueta}</span>
              <span className="flex items-center gap-2 pr-10">
                {total > 0 && (
                  <span className="shrink-0 flex gap-[2px] h-3.5" style={{ width: `${(total / max) * 100}%` }}>
                    {partes.map((s, i) => (
                      <span
                        key={s.clave}
                        title={`${d.etiqueta}: ${formatNumero(valor(d, s.clave))} ${s.nombre.toLowerCase()}`}
                        className={`${s.color} hover:opacity-75 ${i === partes.length - 1 ? "rounded-r-[4px]" : ""}`}
                        style={{ flexGrow: valor(d, s.clave), flexBasis: 0 }}
                      />
                    ))}
                  </span>
                )}
                <span className="num text-xs font-medium" title={`${d.etiqueta}: ${detalle}`}>{formatNumero(total)}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </>
  );
}

/** Barras apiladas vendidos + alquilados. */
export function BarrasOperacion({ datos, vacio }: { datos: { etiqueta: string; venta: number; alquiler: number }[]; vacio: string }) {
  return <BarrasApiladas datos={datos} series={SERIES_OPERACION} vacio={vacio} />;
}

/** Selector de período (links, sin JS). */
export function SelectorPeriodo({ ruta, dias, periodos }: { ruta: string; dias: number; periodos: { dias: number; label: string }[] }) {
  return (
    <nav aria-label="Período" className="flex max-w-full overflow-x-auto rounded-md border border-linea text-sm bg-white">
      {periodos.map((p) => (
        <Link
          key={p.dias}
          href={`${ruta}?dias=${p.dias}`}
          aria-current={p.dias === dias ? "page" : undefined}
          className={`px-3 py-2 whitespace-nowrap border-l border-linea first:border-l-0 ${p.dias === dias ? "bg-tinta text-white" : "hover:bg-superficie"}`}
        >
          {p.label}
        </Link>
      ))}
    </nav>
  );
}