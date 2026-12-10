import type { SQLInputValue } from "node:sqlite";
import { db } from "./db";
import { labelCaracteristica, labelTipo } from "./catalogo";
import { describirFiltros, filtrosDeQuery } from "./filtros";

export const PERIODOS = [
  { dias: 30, label: "Últimos 30 días" },
  { dias: 90, label: "Últimos 90 días" },
  { dias: 365, label: "Último año" },
];
export const leerPeriodo = (v: unknown) => PERIODOS.find((p) => p.dias === Number(v))?.dias ?? 90;

const todas = <T,>(sql: string, ...a: SQLInputValue[]) => db.prepare(sql).all(...a).map((r) => ({ ...r })) as T[];
const desde = (dias: number) => `-${dias} days`;

// Una consulta = mensaje de un cliente enviado desde la ficha de un inmueble.
const CONSULTAS = "mensajes m JOIN usuarios u ON u.id = m.autor_id AND u.rol = 'cliente' JOIN inmuebles i ON i.id = m.inmueble_id";
const ZONAS_MAX = 8;

export function resumen(dias: number) {
  return {
    ...db
      .prepare(
        `SELECT
          (SELECT COUNT(*) FROM visitas WHERE creado >= datetime('now', ?1)) AS visitas,
          (SELECT COUNT(*) FROM visitas WHERE creado >= datetime('now', ?2) AND creado < datetime('now', ?1)) AS visitas_ant,
          (SELECT COUNT(*) FROM ${CONSULTAS} WHERE m.creado >= datetime('now', ?1)) AS consultas,
          (SELECT COUNT(*) FROM ${CONSULTAS} WHERE m.creado >= datetime('now', ?2) AND m.creado < datetime('now', ?1)) AS consultas_ant,
          (SELECT COUNT(*) FROM conversaciones c WHERE (SELECT MIN(creado) FROM mensajes WHERE conversacion_id = c.id) >= datetime('now', ?1)) AS chats_nuevos,
          (SELECT COUNT(*) FROM inmuebles WHERE cerrado_en >= datetime('now', ?1) AND operacion = 'venta') AS ventas,
          (SELECT COUNT(*) FROM inmuebles WHERE cerrado_en >= datetime('now', ?1) AND operacion = 'alquiler') AS alquileres,
          (SELECT ROUND(AVG(julianday(cerrado_en) - julianday(creado))) FROM inmuebles WHERE cerrado_en >= datetime('now', ?1) AND operacion = 'venta') AS dias_venta,
          (SELECT ROUND(AVG(julianday(cerrado_en) - julianday(creado))) FROM inmuebles WHERE cerrado_en >= datetime('now', ?1) AND operacion = 'alquiler') AS dias_alquiler,
          (SELECT COUNT(*) FROM usuarios WHERE rol = 'cliente' AND creado >= datetime('now', ?1)) AS clientes_nuevos,
          (SELECT COUNT(*) FROM inmuebles WHERE estado = 'activa') AS publicados,
          (SELECT COALESCE(SUM(no_leidos_admin), 0) FROM conversaciones) AS sin_leer,
          (SELECT valor FROM meta WHERE clave = 'historial_demo') AS demo`,
      )
      .get(desde(dias), desde(dias * 2)),
  } as {
    visitas: number;
    visitas_ant: number;
    consultas: number;
    consultas_ant: number;
    chats_nuevos: number;
    ventas: number;
    alquileres: number;
    dias_venta: number | null;
    dias_alquiler: number | null;
    clientes_nuevos: number;
    publicados: number;
    sin_leer: number;
    demo: string | null;
  };
}

/** Visitas y consultas en el tiempo: por día (30 días), por semana (90) o por mes calendario (año). */
export function actividad(dias: number) {
  const unidad = dias <= 30 ? "día" : dias <= 90 ? "semana" : "mes";
  const dia = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short", timeZone: "UTC" });
  const serie = (vis: Map<string, number>, con: Map<string, number>, grupos: { g: string; etiqueta: string; corta: string }[]) =>
    grupos.map(({ g, etiqueta, corta }) => ({ etiqueta, corta, visitas: vis.get(g) ?? 0, consultas: con.get(g) ?? 0 }));
  const contar = (sql: string, ...a: SQLInputValue[]) => new Map(todas<{ g: string; n: number }>(sql, ...a).map((r) => [String(r.g), r.n]));

  if (unidad === "mes") {
    // Los últimos 12 meses calendario, el actual incluido aunque esté en curso.
    const ventana = "date('now', 'start of month', '-11 months')";
    const vis = contar(`SELECT strftime('%Y-%m', creado) AS g, COUNT(*) AS n FROM visitas WHERE creado >= ${ventana} GROUP BY g`);
    const con = contar(`SELECT strftime('%Y-%m', m.creado) AS g, COUNT(*) AS n FROM ${CONSULTAS} WHERE m.creado >= ${ventana} GROUP BY g`);
    const mes = new Intl.DateTimeFormat("es-AR", { month: "short", year: "numeric", timeZone: "UTC" });
    const hoy = new Date();
    const grupos = Array.from({ length: 12 }, (_, k) => {
      const d = new Date(Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth() - 11 + k, 1));
      const g = d.toISOString().slice(0, 7);
      return { g, etiqueta: k === 11 ? `${mes.format(d)} (en curso)` : mes.format(d), corta: mes.format(d) };
    });
    return { unidad, puntos: serie(vis, con, grupos) };
  }

  // Días o semanas de 7 días contados hacia atrás desde hoy.
  const [cantidad, ancho] = unidad === "día" ? [30, 1] : [13, 7];
  const args = [ancho, desde(cantidad * ancho)];
  const vis = contar("SELECT CAST((julianday('now') - julianday(creado)) / ?1 AS INTEGER) AS g, COUNT(*) AS n FROM visitas WHERE creado >= datetime('now', ?2) GROUP BY g", ...args);
  const con = contar(`SELECT CAST((julianday('now') - julianday(m.creado)) / ?1 AS INTEGER) AS g, COUNT(*) AS n FROM ${CONSULTAS} WHERE m.creado >= datetime('now', ?2) GROUP BY g`, ...args);
  const grupos = Array.from({ length: cantidad }, (_, k) => {
    const g = cantidad - 1 - k; // del más viejo al actual
    const inicio = new Date(Date.now() - ((g + 1) * ancho - 1) * 864e5);
    const fin = new Date(Date.now() - g * ancho * 864e5);
    return unidad === "semana"
      ? { g: String(g), etiqueta: `Del ${dia.format(inicio)} al ${dia.format(fin)}`, corta: dia.format(inicio) }
      : { g: String(g), etiqueta: dia.format(fin), corta: dia.format(fin) };
  });
  return { unidad, puntos: serie(vis, con, grupos) };
}
export type FilaOperacion = { etiqueta: string; venta: number; alquiler: number };

const DORMITORIOS = `CASE WHEN i.dormitorios IS NULL THEN NULL WHEN i.dormitorios = 0 THEN 'Monoambiente'
  WHEN i.dormitorios >= 4 THEN '4 o más' ELSE i.dormitorios || ' dorm.' END`;
const ORDEN_DORM = ["Monoambiente", "1 dorm.", "2 dorm.", "3 dorm.", "4 o más"];

/** Más de ZONAS_MAX zonas: el resto se suma en "Otras zonas". */
function plegar<T extends { etiqueta: string }>(filas: T[], sumar: (a: T, b: T) => T) {
  if (filas.length <= ZONAS_MAX) return filas;
  const resto = filas.slice(ZONAS_MAX - 1).reduce(sumar);
  return [...filas.slice(0, ZONAS_MAX - 1), { ...resto, etiqueta: "Otras zonas" }];
}

/** Inmuebles vendidos y alquilados en el período, agrupados por zona, dormitorios o tipo. */
export function cierresPor(campo: "zona" | "dormitorios" | "tipo", dias: number): FilaOperacion[] {
  const expr = campo === "zona" ? "i.localidad" : campo === "tipo" ? "i.tipo" : DORMITORIOS;
  const filas = todas<FilaOperacion>(
    `SELECT ${expr} AS etiqueta, SUM(i.operacion = 'venta') AS venta, SUM(i.operacion = 'alquiler') AS alquiler
     FROM inmuebles i WHERE i.cerrado_en >= datetime('now', ?) AND ${expr} IS NOT NULL
     GROUP BY 1 ORDER BY venta + alquiler DESC, etiqueta`,
    desde(dias),
  );
  if (campo === "dormitorios") return ORDEN_DORM.map((e) => filas.find((f) => f.etiqueta === e) ?? { etiqueta: e, venta: 0, alquiler: 0 });
  if (campo === "tipo") return filas.map((f) => ({ ...f, etiqueta: labelTipo(f.etiqueta) }));
  return plegar(filas, (a, b) => ({ etiqueta: "", venta: a.venta + b.venta, alquiler: a.alquiler + b.alquiler }));
}

export function consultasPor(campo: "zona" | "dormitorios", dias: number) {
  const expr = campo === "zona" ? "i.localidad" : DORMITORIOS;
  const filas = todas<{ etiqueta: string; valor: number }>(
    `SELECT ${expr} AS etiqueta, COUNT(*) AS valor FROM ${CONSULTAS}
     WHERE m.creado >= datetime('now', ?) AND ${expr} IS NOT NULL GROUP BY 1 ORDER BY valor DESC, etiqueta`,
    desde(dias),
  );
  if (campo === "dormitorios") return ORDEN_DORM.map((e) => filas.find((f) => f.etiqueta === e) ?? { etiqueta: e, valor: 0 });
  return plegar(filas, (a, b) => ({ etiqueta: "", valor: a.valor + b.valor }));
}

/** Tabla por tipo: oferta actual, interés y cierres del período. */
export function rendimientoPorTipo(dias: number) {
  return todas<{ tipo: string; publicados: number; visitas: number; consultas: number; ventas: number; alquileres: number }>(
    `SELECT i.tipo,
       SUM(i.estado = 'activa') AS publicados,
       SUM((SELECT COUNT(*) FROM visitas v WHERE v.inmueble_id = i.id AND v.creado >= datetime('now', ?1))) AS visitas,
       SUM((SELECT COUNT(*) FROM mensajes m JOIN usuarios u ON u.id = m.autor_id AND u.rol = 'cliente'
            WHERE m.inmueble_id = i.id AND m.creado >= datetime('now', ?1))) AS consultas,
       SUM(i.operacion = 'venta' AND i.cerrado_en >= datetime('now', ?1)) AS ventas,
       SUM(i.operacion = 'alquiler' AND i.cerrado_en >= datetime('now', ?1)) AS alquileres
     FROM inmuebles i GROUP BY i.tipo ORDER BY visitas DESC`,
    desde(dias),
  );
}

/** Inmuebles con más visitas en el período, con las consultas que generaron. */
export function masVistos(dias: number, limite = 10) {
  return todas<{ id: number; titulo: string; localidad: string; operacion: string; estado: string; visitas: number; consultas: number }>(
    `SELECT i.id, i.titulo, i.localidad, i.operacion, i.estado,
       (SELECT COUNT(*) FROM visitas v WHERE v.inmueble_id = i.id AND v.creado >= datetime('now', ?1)) AS visitas,
       (SELECT COUNT(*) FROM mensajes m JOIN usuarios u ON u.id = m.autor_id AND u.rol = 'cliente'
        WHERE m.inmueble_id = i.id AND m.creado >= datetime('now', ?1)) AS consultas
     FROM inmuebles i ORDER BY visitas DESC, consultas DESC LIMIT ?2`,
    desde(dias),
    limite,
  ).filter((f) => f.visitas > 0);
}

// ---------- Qué buscan los clientes (tabla busquedas) ----------

const EN_PERIODO = "b.creado >= datetime('now', ?)";

export function resumenBusquedas(dias: number) {
  return {
    ...db
      .prepare(
        `SELECT COUNT(*) AS total,
           COALESCE(SUM(b.resultados = 0), 0) AS sin_resultados,
           COALESCE(SUM(b.operacion = 'venta'), 0) AS comprar,
           COALESCE(SUM(b.operacion = 'alquiler'), 0) AS alquilar,
           (SELECT COUNT(*) FROM busquedas WHERE creado >= datetime('now', ?2) AND creado < datetime('now', ?1)) AS total_ant
         FROM busquedas b WHERE b.creado >= datetime('now', ?1)`,
      )
      .get(desde(dias), desde(dias * 2)),
  } as { total: number; sin_resultados: number; comprar: number; alquilar: number; total_ant: number };
}

/** Mediana del precio máximo que ponen al buscar (comprar en USD, alquilar en pesos). */
export function presupuestoTipico(dias: number, operacion: "venta" | "alquiler") {
  const valores = todas<{ p: number }>(
    `SELECT b.precio_max AS p FROM busquedas b WHERE ${EN_PERIODO} AND b.operacion = ? AND b.moneda = ? AND b.precio_max IS NOT NULL ORDER BY p`,
    desde(dias),
    operacion,
    operacion === "venta" ? "USD" : "ARS",
  ).map((r) => r.p);
  if (!valores.length) return null;
  const m = Math.floor(valores.length / 2);
  return { mediana: valores.length % 2 ? valores[m] : (valores[m - 1] + valores[m]) / 2, n: valores.length };
}

/** Características pedidas en el período (cantidad de búsquedas que las incluyen). */
export function caracteristicasBuscadas(dias: number, limite = 8) {
  return todas<{ clave: string; valor: number }>(
    `SELECT bc.clave, COUNT(*) AS valor FROM busqueda_caracteristicas bc JOIN busquedas b ON b.id = bc.busqueda_id
     WHERE ${EN_PERIODO} GROUP BY bc.clave ORDER BY valor DESC LIMIT ?`,
    desde(dias),
    limite,
  ).map((r) => ({ etiqueta: labelCaracteristica(r.clave), valor: r.valor }));
}

/** Zonas buscadas, separando las búsquedas que encontraron algo de las que no. */
export function zonasBuscadas(dias: number) {
  const filas = todas<{ etiqueta: string; con: number; sin: number }>(
    `SELECT CASE WHEN b.zona_mapa = 1 THEN 'Área del mapa' ELSE b.localidad END AS etiqueta,
       SUM(b.resultados > 0) AS con, SUM(b.resultados = 0) AS sin
     FROM busquedas b WHERE ${EN_PERIODO} AND (b.localidad IS NOT NULL OR b.zona_mapa = 1)
     GROUP BY 1 ORDER BY con + sin DESC, etiqueta`,
    desde(dias),
  );
  return plegar(filas, (a, b) => ({ etiqueta: "", con: a.con + b.con, sin: a.sin + b.sin }));
}

export function dormitoriosBuscados(dias: number) {
  const filas = todas<{ d: number; valor: number }>(
    `SELECT MIN(b.dormitorios, 4) AS d, COUNT(*) AS valor FROM busquedas b WHERE ${EN_PERIODO} AND b.dormitorios IS NOT NULL GROUP BY 1`,
    desde(dias),
  );
  return [1, 2, 3, 4].map((d) => ({ etiqueta: `${d} o más`, valor: filas.find((f) => f.d === d)?.valor ?? 0 }));
}

export function tiposBuscados(dias: number) {
  return todas<{ tipo: string; valor: number }>(
    `SELECT b.tipo, COUNT(*) AS valor FROM busquedas b WHERE ${EN_PERIODO} AND b.tipo IS NOT NULL GROUP BY 1 ORDER BY valor DESC`,
    desde(dias),
  ).map((r) => ({ etiqueta: labelTipo(r.tipo), valor: r.valor }));
}

/** Las búsquedas que no encontraron nada, agrupadas: demanda que hoy no se cubre. */
export function busquedasSinResultados(dias: number, limite = 12) {
  return todas<{ clave: string; veces: number; ultima: string; clientes: number }>(
    `SELECT b.clave, COUNT(*) AS veces, MAX(b.creado) AS ultima, COUNT(DISTINCT b.usuario_id) AS clientes
     FROM busquedas b WHERE ${EN_PERIODO} AND b.resultados = 0
     GROUP BY b.clave ORDER BY veces DESC, ultima DESC LIMIT ?`,
    desde(dias),
    limite,
  ).map((r) => ({ ...r, descripcion: describirFiltros(filtrosDeQuery(r.clave), { zonaMapa: r.clave.includes("zona=mapa") }) }));
}