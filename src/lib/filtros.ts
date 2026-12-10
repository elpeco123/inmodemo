import type { DatabaseSync, SQLInputValue } from "node:sqlite";
import { CARACTERISTICAS, formatNumero, formatPrecio, labelCaracteristica, labelTipo } from "./catalogo";

// Filtros de búsqueda: los usa /buscar, el registro de búsquedas y el seed.
// No importa ./db (el seed corre mientras la base se abre).

export type Filtros = {
  operacion?: string;
  tipo?: string;
  localidad?: string;
  dormitorios?: number;
  ambientes?: number;
  banos?: number;
  car: string[];
  moneda?: string;
  precioMin?: number;
  precioMax?: number;
  supMin?: number;
  /** Rectángulo visible del mapa: sur, oeste, norte, este. */
  zona?: [number, number, number, number];
  orden: string;
  q?: string;
  estado?: string;
};

export const ORDENES_VALIDOS = ["recientes", "precio_asc", "precio_desc", "superficie", "visitas", "consultas"];

type SP = Record<string, string | string[] | undefined>;

export function leerFiltros(sp: SP): Filtros {
  const s = (k: string) => {
    const v = sp[k];
    return (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
  };
  const n = (k: string) => {
    const x = Number(s(k));
    return Number.isFinite(x) && x > 0 ? x : undefined;
  };
  const zona = s("zona")?.split(",").map(Number);
  return {
    operacion: s("operacion"),
    tipo: s("tipo"),
    localidad: s("localidad"),
    dormitorios: n("dormitorios"),
    ambientes: n("ambientes"),
    banos: n("banos"),
    car: [sp.car ?? []].flat().filter((c) => CARACTERISTICAS.some((x) => x.clave === c)),
    moneda: s("moneda"),
    precioMin: n("precio_min"),
    precioMax: n("precio_max"),
    supMin: n("sup_min"),
    zona: zona?.length === 4 && zona.every(Number.isFinite) ? (zona as Filtros["zona"]) : undefined,
    orden: ORDENES_VALIDOS.includes(s("orden") ?? "") ? s("orden")! : "recientes",
    q: s("q"),
    estado: s("estado"),
  };
}

/** Lo mismo que leerFiltros pero desde un query string ("operacion=venta&car=pileta"). */
export function filtrosDeQuery(q: string) {
  const p = new URLSearchParams(q);
  const sp: SP = {};
  for (const k of new Set(p.keys())) sp[k] = k === "car" ? p.getAll(k) : (p.get(k) ?? undefined);
  return leerFiltros(sp);
}

/** Condiciones SQL sobre la tabla inmuebles (alias i). */
export function armarWhere(f: Filtros, { admin = false } = {}) {
  const where: string[] = [];
  const args: SQLInputValue[] = [];
  const add = (sql: string, ...v: SQLInputValue[]) => {
    where.push(sql);
    args.push(...v);
  };

  if (!admin) add("i.estado = 'activa'");
  else if (f.estado) add("i.estado = ?", f.estado);
  if (f.operacion) add("i.operacion = ?", f.operacion);
  if (f.tipo) add("i.tipo = ?", f.tipo);
  if (f.localidad) add("i.localidad = ?", f.localidad);
  if (f.dormitorios) add("i.dormitorios >= ?", f.dormitorios);
  if (f.ambientes) add("i.ambientes >= ?", f.ambientes);
  if (f.banos) add("i.banos >= ?", f.banos);
  for (const c of f.car) add("EXISTS (SELECT 1 FROM inmueble_caracteristicas c WHERE c.inmueble_id = i.id AND c.clave = ?)", c);
  // La moneda solo filtra si hay rango de precio (el formulario la envía siempre).
  if (f.precioMin || f.precioMax) add("i.moneda = ?", f.moneda ?? "USD");
  if (f.precioMin) add("i.precio >= ?", f.precioMin);
  if (f.precioMax) add("i.precio <= ?", f.precioMax);
  if (f.supMin) add("i.sup_total >= ?", f.supMin);
  if (f.zona) {
    const [s, w, n, e] = f.zona;
    add("i.lat BETWEEN ? AND ? AND i.lng BETWEEN ? AND ?", s, n, w, e);
  }
  if (f.q) {
    const like = `%${f.q}%`;
    add("(i.titulo LIKE ? OR i.direccion LIKE ? OR i.barrio LIKE ? OR i.localidad LIKE ?)", like, like, like, like);
  }
  return { sql: where.length ? `WHERE ${where.join(" AND ")}` : "", args };
}

/**
 * Forma normalizada de una búsqueda para agrupar las iguales: sin orden, y el
 * rectángulo del mapa como "zona=mapa" (cada encuadre es distinto).
 */
export function claveFiltros(f: Filtros) {
  const p = new URLSearchParams();
  const poner = (k: string, v: string | number | undefined) => v !== undefined && p.set(k, String(v));
  poner("operacion", f.operacion);
  poner("tipo", f.tipo);
  poner("localidad", f.localidad);
  if (f.zona) p.set("zona", "mapa");
  poner("dormitorios", f.dormitorios);
  poner("ambientes", f.ambientes);
  poner("banos", f.banos);
  if (f.precioMin || f.precioMax) poner("moneda", f.moneda ?? "USD");
  poner("precio_min", f.precioMin);
  poner("precio_max", f.precioMax);
  poner("sup_min", f.supMin);
  for (const c of [...f.car].sort()) p.append("car", c);
  return p.toString();
}

/** "Alquilar, Casa, Rosario, 3 o más dorm., con pileta" */
export function describirFiltros(f: Filtros, { zonaMapa = !!f.zona } = {}) {
  const precio = (n: number) => formatPrecio(n, f.moneda ?? "USD");
  const partes = [
    f.operacion === "venta" ? "Comprar" : f.operacion === "alquiler" ? "Alquilar" : null,
    f.tipo ? labelTipo(f.tipo) : null,
    f.localidad ?? (zonaMapa ? "área del mapa" : null),
    f.dormitorios ? `${f.dormitorios} o más dorm.` : null,
    f.ambientes ? `${f.ambientes} o más amb.` : null,
    f.banos ? `${f.banos} o más baños` : null,
    f.precioMin && f.precioMax ? `entre ${precio(f.precioMin)} y ${precio(f.precioMax)}` : f.precioMax ? `hasta ${precio(f.precioMax)}` : f.precioMin ? `desde ${precio(f.precioMin)}` : null,
    f.supMin ? `desde ${formatNumero(f.supMin)} m²` : null,
    f.car.length ? `con ${f.car.map((c) => labelCaracteristica(c).toLowerCase()).join(", ")}` : null,
  ].filter(Boolean);
  return partes.length ? partes.join(", ") : "Sin filtros";
}

/** Guarda una búsqueda con la cantidad de resultados que dio en ese momento. */
export function registrarBusqueda(db: DatabaseSync, f: Filtros, usuarioId: number | null, creado?: string) {
  const w = armarWhere(f);
  const resultados = (db.prepare(`SELECT COUNT(*) AS n FROM inmuebles i ${w.sql}`).get(...w.args) as { n: number }).n;
  const r = db
    .prepare(
      `INSERT INTO busquedas (usuario_id, clave, operacion, tipo, localidad, zona_mapa, dormitorios, ambientes, banos,
         moneda, precio_min, precio_max, sup_min, resultados, creado)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, COALESCE(?, CURRENT_TIMESTAMP))`,
    )
    .run(
      usuarioId,
      claveFiltros(f),
      f.operacion ?? null,
      f.tipo ?? null,
      f.localidad ?? null,
      f.zona ? 1 : 0,
      f.dormitorios ?? null,
      f.ambientes ?? null,
      f.banos ?? null,
      f.precioMin || f.precioMax ? (f.moneda ?? "USD") : null,
      f.precioMin ?? null,
      f.precioMax ?? null,
      f.supMin ?? null,
      resultados,
      creado ?? null,
    );
  const insCar = db.prepare("INSERT INTO busqueda_caracteristicas (busqueda_id, clave) VALUES (?, ?)");
  for (const c of new Set(f.car)) insCar.run(r.lastInsertRowid, c);
  return resultados;
}
