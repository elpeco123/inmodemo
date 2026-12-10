import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { sembrar, sembrarBusquedas } from "./seed";

export const DATA_DIR = path.join(process.cwd(), "data");
export const UPLOADS_DIR = path.join(DATA_DIR, "uploads");

const SCHEMA = `
CREATE TABLE IF NOT EXISTS usuarios (
  id INTEGER PRIMARY KEY,
  nombre TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  telefono TEXT,
  hash TEXT NOT NULL,
  rol TEXT NOT NULL DEFAULT 'cliente' CHECK (rol IN ('admin','cliente')),
  zona_nombre TEXT,
  zona_lat REAL,
  zona_lng REAL,
  zona_radio_km REAL NOT NULL DEFAULT 10,
  creado TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS inmuebles (
  id INTEGER PRIMARY KEY,
  titulo TEXT NOT NULL,
  descripcion TEXT NOT NULL DEFAULT '',
  operacion TEXT NOT NULL CHECK (operacion IN ('venta','alquiler')),
  tipo TEXT NOT NULL,
  precio REAL NOT NULL,
  moneda TEXT NOT NULL DEFAULT 'USD' CHECK (moneda IN ('USD','ARS')),
  expensas REAL,
  direccion TEXT NOT NULL,
  barrio TEXT,
  localidad TEXT NOT NULL,
  provincia TEXT NOT NULL,
  lat REAL,
  lng REAL,
  sup_total REAL,
  sup_cubierta REAL,
  ambientes INTEGER,
  dormitorios INTEGER,
  banos INTEGER,
  toilettes INTEGER,
  cocheras INTEGER,
  antiguedad INTEGER,
  plantas INTEGER,
  orientacion TEXT,
  disposicion TEXT,
  estado_conservacion TEXT,
  apto_credito INTEGER NOT NULL DEFAULT 0,
  apto_profesional INTEGER NOT NULL DEFAULT 0,
  mascotas INTEGER NOT NULL DEFAULT 0,
  estado TEXT NOT NULL DEFAULT 'activa' CHECK (estado IN ('activa','reservada','cerrada','pausada')),
  destacado INTEGER NOT NULL DEFAULT 0,
  creado TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS inmueble_caracteristicas (
  inmueble_id INTEGER NOT NULL REFERENCES inmuebles(id) ON DELETE CASCADE,
  clave TEXT NOT NULL,
  PRIMARY KEY (inmueble_id, clave)
);
CREATE TABLE IF NOT EXISTS inmueble_fotos (
  id INTEGER PRIMARY KEY,
  inmueble_id INTEGER NOT NULL REFERENCES inmuebles(id) ON DELETE CASCADE,
  ruta TEXT NOT NULL,
  orden INTEGER NOT NULL DEFAULT 0
);
-- Un único hilo por cliente con el gestor.
CREATE TABLE IF NOT EXISTS conversaciones (
  id INTEGER PRIMARY KEY,
  cliente_id INTEGER NOT NULL UNIQUE REFERENCES usuarios(id) ON DELETE CASCADE,
  actualizado TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  no_leidos_admin INTEGER NOT NULL DEFAULT 0,
  no_leidos_cliente INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS mensajes (
  id INTEGER PRIMARY KEY,
  conversacion_id INTEGER NOT NULL REFERENCES conversaciones(id) ON DELETE CASCADE,
  autor_id INTEGER NOT NULL REFERENCES usuarios(id),
  texto TEXT NOT NULL,
  inmueble_id INTEGER REFERENCES inmuebles(id) ON DELETE SET NULL,
  creado TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
-- Cada vez que alguien (no el gestor) abre la ficha de un inmueble.
CREATE TABLE IF NOT EXISTS visitas (
  id INTEGER PRIMARY KEY,
  inmueble_id INTEGER NOT NULL REFERENCES inmuebles(id) ON DELETE CASCADE,
  usuario_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
  creado TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
-- Cada búsqueda con filtros en /buscar y cuántos resultados dio (0 = demanda sin oferta).
CREATE TABLE IF NOT EXISTS busquedas (
  id INTEGER PRIMARY KEY,
  usuario_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
  clave TEXT NOT NULL,
  operacion TEXT,
  tipo TEXT,
  localidad TEXT,
  zona_mapa INTEGER NOT NULL DEFAULT 0,
  dormitorios INTEGER,
  ambientes INTEGER,
  banos INTEGER,
  moneda TEXT,
  precio_min REAL,
  precio_max REAL,
  sup_min REAL,
  resultados INTEGER NOT NULL,
  creado TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS busqueda_caracteristicas (
  busqueda_id INTEGER NOT NULL REFERENCES busquedas(id) ON DELETE CASCADE,
  clave TEXT NOT NULL,
  PRIMARY KEY (busqueda_id, clave)
);
CREATE INDEX IF NOT EXISTS idx_busquedas ON busquedas(creado);
CREATE TABLE IF NOT EXISTS meta (clave TEXT PRIMARY KEY, valor TEXT);
-- Sesiones de ingreso: token = sha256 del valor de la cookie.
CREATE TABLE IF NOT EXISTS sesiones (
  token TEXT PRIMARY KEY,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  vence TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_visitas ON visitas(creado, inmueble_id);
CREATE INDEX IF NOT EXISTS idx_inmuebles_estado ON inmuebles(estado, operacion);
CREATE INDEX IF NOT EXISTS idx_fotos_inmueble ON inmueble_fotos(inmueble_id, orden);
CREATE INDEX IF NOT EXISTS idx_mensajes_conv ON mensajes(conversacion_id, id);
`;

// Cambios sobre bases creadas con un esquema anterior.
function migrar(db: DatabaseSync) {
  const cols = (db.prepare("PRAGMA table_info(inmuebles)").all() as { name: string }[]).map((c) => c.name);
  if (!cols.includes("cerrado_en")) db.exec("ALTER TABLE inmuebles ADD COLUMN cerrado_en TEXT");
  // La fecha de venta/alquiler la pone la base al pasar a "cerrada", venga de donde venga el cambio.
  db.exec(`
    CREATE TRIGGER IF NOT EXISTS tr_cierre AFTER UPDATE OF estado ON inmuebles
    WHEN NEW.estado <> OLD.estado
    BEGIN
      UPDATE inmuebles SET cerrado_en = CASE WHEN NEW.estado = 'cerrada' THEN CURRENT_TIMESTAMP END WHERE id = NEW.id;
    END;
    CREATE INDEX IF NOT EXISTS idx_cierres ON inmuebles(cerrado_en);
  `);
  // Datos de contacto iniciales (los edita el gestor en /admin/contacto). WhatsApp y redes quedan vacíos.
  const ins = db.prepare("INSERT OR IGNORE INTO meta (clave, valor) VALUES (?, ?)");
  for (const [k, v] of [
    ["contacto_email", "contacto@inmodemo.test"],
    ["contacto_telefono", "(011) 4555-0100"],
    ["contacto_direccion", "Av. Santa Fe 1234, CABA"],
    ["contacto_horario", "Lunes a viernes de 9 a 18 h, sábados de 10 a 13 h"],
    ["contacto_lat", "-34.5958"],
    ["contacto_lng", "-58.3846"],
  ])
    ins.run(k, v);
}

function abrir() {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  const db = new DatabaseSync(path.join(DATA_DIR, "inmodemo.db"));
  // busy_timeout: next build abre la base desde varios workers a la vez.
  db.exec("PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
  db.exec(SCHEMA);
  db.exec("BEGIN IMMEDIATE");
  try {
    migrar(db);
    if (!db.prepare("SELECT 1 FROM usuarios LIMIT 1").get()) sembrar(db);
    const demo = db.prepare("SELECT 1 FROM meta WHERE clave = 'historial_demo'").get();
    if (demo && !db.prepare("SELECT 1 FROM busquedas LIMIT 1").get()) sembrarBusquedas(db);
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
  return db;
}

// Una sola conexión por proceso (sobrevive al hot reload de next dev).
const g = globalThis as unknown as { __inmodemoDb?: DatabaseSync };
export const db = (g.__inmodemoDb ??= abrir());

export function transaccion<T>(fn: () => T): T {
  db.exec("BEGIN");
  try {
    const r = fn();
    db.exec("COMMIT");
    return r;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
