import type { SQLInputValue } from "node:sqlite";
import { db, transaccion } from "./db";
import { armarWhere, type Filtros } from "./filtros";

export { leerFiltros, type Filtros } from "./filtros";

export type InmuebleResumen = {
  id: number;
  titulo: string;
  operacion: string;
  tipo: string;
  precio: number;
  moneda: string;
  expensas: number | null;
  direccion: string;
  barrio: string | null;
  localidad: string;
  provincia: string;
  lat: number | null;
  lng: number | null;
  sup_total: number | null;
  sup_cubierta: number | null;
  ambientes: number | null;
  dormitorios: number | null;
  banos: number | null;
  cocheras: number | null;
  estado: string;
  destacado: number;
  creado: string;
  portada: string | null;
  /** Solo en el listado del gestor. */
  visitas?: number;
  consultas?: number;
};

export type Inmueble = InmuebleResumen & {
  descripcion: string;
  toilettes: number | null;
  antiguedad: number | null;
  plantas: number | null;
  orientacion: string | null;
  disposicion: string | null;
  estado_conservacion: string | null;
  apto_credito: number;
  apto_profesional: number;
  mascotas: number;
  actualizado: string;
  fotos: { id: number; ruta: string; orden: number }[];
  caracteristicas: string[];
};

const RESUMEN = `i.id, i.titulo, i.operacion, i.tipo, i.precio, i.moneda, i.expensas, i.direccion, i.barrio,
  i.localidad, i.provincia, i.lat, i.lng, i.sup_total, i.sup_cubierta, i.ambientes, i.dormitorios, i.banos,
  i.cocheras, i.estado, i.destacado, i.creado,
  (SELECT ruta FROM inmueble_fotos f WHERE f.inmueble_id = i.id ORDER BY f.orden, f.id LIMIT 1) AS portada`;

const ORDENES: Record<string, string> = {
  recientes: "i.creado DESC",
  precio_asc: "i.precio ASC",
  precio_desc: "i.precio DESC",
  superficie: "i.sup_total DESC",
  // Solo en el panel del gestor (las columnas existen cuando admin = true).
  visitas: "visitas DESC",
  consultas: "consultas DESC",
};

// node:sqlite devuelve filas con prototipo nulo; React no las acepta como props de componentes cliente.
const plano = <T,>(filas: unknown[]) => filas.map((f) => ({ ...(f as object) })) as T[];

export function buscarInmuebles(f: Filtros, { admin = false } = {}): InmuebleResumen[] {
  const w = armarWhere(f, { admin });
  const extra = admin
    ? `, (SELECT COUNT(*) FROM visitas v WHERE v.inmueble_id = i.id) AS visitas,
       (SELECT COUNT(*) FROM mensajes m JOIN usuarios u ON u.id = m.autor_id AND u.rol = 'cliente' WHERE m.inmueble_id = i.id) AS consultas`
    : "";
  const orden = !admin && (f.orden === "visitas" || f.orden === "consultas") ? "recientes" : f.orden;
  const sql = `SELECT ${RESUMEN}${extra} FROM inmuebles i ${w.sql} ORDER BY ${ORDENES[orden] ?? ORDENES.recientes}, i.id DESC`;
  return plano<InmuebleResumen>(db.prepare(sql).all(...w.args));
}

export function destacados(limite = 6) {
  return db
    .prepare(`SELECT ${RESUMEN} FROM inmuebles i WHERE i.estado = 'activa' AND i.destacado = 1 ORDER BY i.creado DESC LIMIT ?`)
    .all(limite).map((f) => ({ ...f })) as InmuebleResumen[];
}

export function recientes(limite = 6) {
  return db
    .prepare(`SELECT ${RESUMEN} FROM inmuebles i WHERE i.estado = 'activa' ORDER BY i.creado DESC LIMIT ?`)
    .all(limite).map((f) => ({ ...f })) as InmuebleResumen[];
}

export function localidades() {
  return (db.prepare("SELECT DISTINCT localidad FROM inmuebles WHERE estado = 'activa' ORDER BY localidad").all() as { localidad: string }[]).map(
    (r) => r.localidad,
  );
}

export function obtenerInmueble(id: number): Inmueble | null {
  let i = db
    .prepare(
      `SELECT ${RESUMEN}, i.descripcion, i.toilettes, i.antiguedad, i.plantas, i.orientacion, i.disposicion,
        i.estado_conservacion, i.apto_credito, i.apto_profesional, i.mascotas, i.actualizado
       FROM inmuebles i WHERE i.id = ?`,
    )
    .get(id) as Inmueble | undefined;
  if (!i) return null;
  i = { ...i };
  i.fotos = plano(db.prepare("SELECT id, ruta, orden FROM inmueble_fotos WHERE inmueble_id = ? ORDER BY orden, id").all(id));
  i.caracteristicas = (db.prepare("SELECT clave FROM inmueble_caracteristicas WHERE inmueble_id = ?").all(id) as { clave: string }[]).map(
    (r) => r.clave,
  );
  return i;
}

export function distanciaKm(lat1: number, lng1: number, lat2: number, lng2: number) {
  const rad = Math.PI / 180;
  const a =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lng2 - lng1) * rad) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(a));
}

// ponytail: recorre todas las publicadas en JS (O(n)); filtrar antes por bounding box en SQL si pasan de unos miles.
export function cercanos(lat: number, lng: number, radioKm: number, limite = 12) {
  return (db.prepare(`SELECT ${RESUMEN} FROM inmuebles i WHERE i.estado = 'activa' AND i.lat IS NOT NULL`).all() as InmuebleResumen[])
    .map((i) => ({ ...i, distancia: distanciaKm(lat, lng, i.lat!, i.lng!) }))
    .filter((i) => i.distancia <= radioKm)
    .sort((a, b) => a.distancia - b.distancia)
    .slice(0, limite);
}

export function estadisticas() {
  const porEstado = db.prepare("SELECT estado, operacion, COUNT(*) AS n FROM inmuebles GROUP BY estado, operacion").all() as {
    estado: string;
    operacion: string;
    n: number;
  }[];
  const clientes = (db.prepare("SELECT COUNT(*) AS n FROM usuarios WHERE rol = 'cliente'").get() as { n: number }).n;
  const sinLeer = (db.prepare("SELECT COALESCE(SUM(no_leidos_admin), 0) AS n FROM conversaciones").get() as { n: number }).n;
  return { porEstado, clientes, sinLeer };
}

export type DatosInmueble = Record<string, SQLInputValue>;

/** Crea (id = null) o actualiza un inmueble con sus características y fotos. Devuelve el id. */
export function guardarInmueble(
  id: number | null,
  campos: DatosInmueble,
  caracteristicas: string[],
  fotosNuevas: string[],
  fotosQuitar: number[],
  portadaId: number | null,
) {
  return transaccion(() => {
    const cols = Object.keys(campos);
    let inmuebleId = id;
    if (inmuebleId === null) {
      const r = db
        .prepare(`INSERT INTO inmuebles (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`)
        .run(...cols.map((c) => campos[c]));
      inmuebleId = Number(r.lastInsertRowid);
    } else {
      db.prepare(`UPDATE inmuebles SET ${cols.map((c) => `${c} = ?`).join(", ")}, actualizado = CURRENT_TIMESTAMP WHERE id = ?`).run(
        ...cols.map((c) => campos[c]),
        inmuebleId,
      );
    }

    db.prepare("DELETE FROM inmueble_caracteristicas WHERE inmueble_id = ?").run(inmuebleId);
    const insCar = db.prepare("INSERT INTO inmueble_caracteristicas (inmueble_id, clave) VALUES (?, ?)");
    for (const c of caracteristicas) insCar.run(inmuebleId, c);

    const delFoto = db.prepare("DELETE FROM inmueble_fotos WHERE id = ? AND inmueble_id = ?");
    for (const f of fotosQuitar) delFoto.run(f, inmuebleId);
    const max = (db.prepare("SELECT COALESCE(MAX(orden), -1) AS m FROM inmueble_fotos WHERE inmueble_id = ?").get(inmuebleId) as { m: number }).m;
    const insFoto = db.prepare("INSERT INTO inmueble_fotos (inmueble_id, ruta, orden) VALUES (?, ?, ?)");
    fotosNuevas.forEach((ruta, i) => insFoto.run(inmuebleId, ruta, max + 1 + i));
    // La portada es la de menor orden.
    if (portadaId)
      db.prepare(
        "UPDATE inmueble_fotos SET orden = (SELECT MIN(orden) FROM inmueble_fotos WHERE inmueble_id = ?1) - 1 WHERE id = ?2 AND inmueble_id = ?1",
      ).run(inmuebleId, portadaId);
    return inmuebleId;
  });
}

export function cambiarEstado(id: number, estado: string) {
  db.prepare("UPDATE inmuebles SET estado = ?, actualizado = CURRENT_TIMESTAMP WHERE id = ?").run(estado, id);
}

/** Lista corta para el selector "Recomendar inmueble" del chat. */
export function opcionesRecomendar() {
  return db
    .prepare("SELECT id, titulo, operacion, precio, moneda, localidad FROM inmuebles WHERE estado = 'activa' ORDER BY localidad, titulo")
    .all()
    .map((f) => ({ ...f })) as { id: number; titulo: string; operacion: string; precio: number; moneda: string; localidad: string }[];
}
