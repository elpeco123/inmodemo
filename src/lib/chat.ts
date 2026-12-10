import { db } from "./db";

export type Mensaje = {
  id: number;
  autor_id: number;
  autor: string;
  es_admin: number;
  texto: string;
  creado: string;
  inmueble: null | {
    id: number;
    titulo: string;
    operacion: string;
    precio: number;
    moneda: string;
    localidad: string;
    portada: string | null;
  };
};

type FilaMensaje = Omit<Mensaje, "inmueble"> & {
  inmueble_id: number | null;
  i_titulo: string;
  i_operacion: string;
  i_precio: number;
  i_moneda: string;
  i_localidad: string;
  i_portada: string | null;
};

export function conversacionDe(clienteId: number) {
  db.prepare("INSERT OR IGNORE INTO conversaciones (cliente_id) VALUES (?)").run(clienteId);
  return db.prepare("SELECT id, cliente_id, no_leidos_cliente FROM conversaciones WHERE cliente_id = ?").get(clienteId) as {
    id: number;
    cliente_id: number;
    no_leidos_cliente: number;
  };
}

export function obtenerConversacion(id: number) {
  return db
    .prepare("SELECT c.id, c.cliente_id, u.nombre, u.email, u.telefono, u.zona_nombre FROM conversaciones c JOIN usuarios u ON u.id = c.cliente_id WHERE c.id = ?")
    .get(id) as { id: number; cliente_id: number; nombre: string; email: string; telefono: string | null; zona_nombre: string | null } | undefined;
}

export function mensajes(conversacionId: number, desde = 0): Mensaje[] {
  const filas = db
    .prepare(
      `SELECT m.id, m.autor_id, u.nombre AS autor, (u.rol = 'admin') AS es_admin, m.texto, m.creado, m.inmueble_id,
        i.titulo AS i_titulo, i.operacion AS i_operacion, i.precio AS i_precio, i.moneda AS i_moneda, i.localidad AS i_localidad,
        (SELECT ruta FROM inmueble_fotos f WHERE f.inmueble_id = i.id ORDER BY f.orden, f.id LIMIT 1) AS i_portada
       FROM mensajes m JOIN usuarios u ON u.id = m.autor_id LEFT JOIN inmuebles i ON i.id = m.inmueble_id
       WHERE m.conversacion_id = ? AND m.id > ? ORDER BY m.id`,
    )
    .all(conversacionId, desde) as FilaMensaje[];
  return filas.map((f) => ({
    id: f.id,
    autor_id: f.autor_id,
    autor: f.autor,
    es_admin: f.es_admin,
    texto: f.texto,
    creado: f.creado,
    inmueble: f.inmueble_id
      ? { id: f.inmueble_id, titulo: f.i_titulo, operacion: f.i_operacion, precio: f.i_precio, moneda: f.i_moneda, localidad: f.i_localidad, portada: f.i_portada }
      : null,
  }));
}

export function enviarMensaje(conversacionId: number, autorId: number, esAdmin: boolean, texto: string, inmuebleId: number | null) {
  db.prepare("INSERT INTO mensajes (conversacion_id, autor_id, texto, inmueble_id) VALUES (?, ?, ?, ?)").run(conversacionId, autorId, texto, inmuebleId);
  db.prepare(
    `UPDATE conversaciones SET actualizado = CURRENT_TIMESTAMP, ${esAdmin ? "no_leidos_cliente = no_leidos_cliente + 1" : "no_leidos_admin = no_leidos_admin + 1"} WHERE id = ?`,
  ).run(conversacionId);
}

export function marcarLeido(conversacionId: number, esAdmin: boolean) {
  db.prepare(`UPDATE conversaciones SET ${esAdmin ? "no_leidos_admin" : "no_leidos_cliente"} = 0 WHERE id = ?`).run(conversacionId);
}

export function bandeja() {
  return db
    .prepare(
      `SELECT c.id, c.actualizado, c.no_leidos_admin, u.nombre,
        (SELECT texto FROM mensajes m WHERE m.conversacion_id = c.id ORDER BY m.id DESC LIMIT 1) AS ultimo
       FROM conversaciones c JOIN usuarios u ON u.id = c.cliente_id
       WHERE EXISTS (SELECT 1 FROM mensajes m WHERE m.conversacion_id = c.id)
       ORDER BY c.no_leidos_admin > 0 DESC, c.actualizado DESC`,
    )
    .all() as { id: number; actualizado: string; no_leidos_admin: number; nombre: string; ultimo: string }[];
}

/** Inmuebles que el gestor le recomendó al cliente en el chat (los más nuevos primero, sin repetir). */
export function recomendadosPorGestor(clienteId: number) {
  return db
    .prepare(
      `SELECT DISTINCT m.inmueble_id AS id FROM mensajes m
       JOIN conversaciones c ON c.id = m.conversacion_id JOIN usuarios u ON u.id = m.autor_id
       JOIN inmuebles i ON i.id = m.inmueble_id
       WHERE c.cliente_id = ? AND u.rol = 'admin' AND i.estado IN ('activa','reservada') ORDER BY m.id DESC`,
    )
    .all(clienteId)
    .map((r) => (r as { id: number }).id);
}
