"use server";

import { randomBytes } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { hashear, verificar } from "@/lib/password";
import { cerrarSesion, iniciarSesion, requerirRol, usuarioActual } from "@/lib/auth";
import { destinoSeguro } from "@/lib/seguridad";
import { bloqueado, ipDelPedido, limpiarIntentos, sumarIntento } from "@/lib/limite";
import { CARACTERISTICAS, ESTADOS, OPERACIONES, TIPOS, labelOperacion, labelTipo } from "@/lib/catalogo";
import { cambiarEstado, guardarInmueble, type DatosInmueble } from "@/lib/inmuebles";
import { conversacionDe, enviarMensaje } from "@/lib/chat";
import { CAMPOS_CONTACTO, guardarContacto, validarContacto } from "@/lib/contacto";

export type Resultado = { error?: string } | undefined;

const txt = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const num = (fd: FormData, k: string) => {
  const v = txt(fd, k).replace(",", ".");
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
const existe = (sql: string, ...a: number[]) => !!db.prepare(sql).get(...a);
// Hash fijo para comparar cuando el email no existe: el tiempo de respuesta no revela qué cuentas hay.
const HASH_FALSO = hashear("contraseña-inexistente");

// ---------- Sesión ----------

export async function ingresar(_: Resultado, fd: FormData): Promise<Resultado> {
  const email = txt(fd, "email").toLowerCase().slice(0, 200);
  const password = txt(fd, "password").slice(0, 200);
  // Fuerza bruta: 5 intentos fallidos por cuenta y 30 por IP cada 15 minutos.
  const ip = `login-ip:${await ipDelPedido()}`;
  const cuenta = `login:${email}`;
  const espera = bloqueado(cuenta, 5) ?? bloqueado(ip, 30);
  if (espera) return { error: `Demasiados intentos. Probá de nuevo en ${espera} ${espera === 1 ? "minuto" : "minutos"}.` };
  const u = db.prepare("SELECT id, hash, rol FROM usuarios WHERE email = ?").get(email) as
    | { id: number; hash: string; rol: string }
    | undefined;
  const ok = verificar(password, u?.hash ?? HASH_FALSO);
  if (!u || !ok) {
    sumarIntento(cuenta);
    sumarIntento(ip);
    return { error: "El email o la contraseña no coinciden." };
  }
  limpiarIntentos(cuenta);
  await iniciarSesion(u.id);
  redirect(destinoSeguro(txt(fd, "next")) ?? (u.rol === "admin" ? "/admin" : "/cliente"));
}

export async function registrar(_: Resultado, fd: FormData): Promise<Resultado> {
  const ip = `registro:${await ipDelPedido()}`;
  if (bloqueado(ip, 10)) return { error: "Se crearon muchas cuentas desde esta conexión. Probá más tarde." };
  const nombre = txt(fd, "nombre").slice(0, 100);
  const email = txt(fd, "email").toLowerCase();
  const password = txt(fd, "password");
  if (!nombre) return { error: "Ingresá tu nombre." };
  if (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Ingresá un email válido." };
  if (password.length < 6) return { error: "La contraseña necesita al menos 6 caracteres." };
  if (password.length > 200) return { error: "La contraseña puede tener hasta 200 caracteres." };
  if (db.prepare("SELECT 1 FROM usuarios WHERE email = ?").get(email)) return { error: "Ya hay una cuenta con ese email. Ingresá con tu contraseña." };
  const r = db
    .prepare("INSERT INTO usuarios (nombre, email, telefono, hash, rol) VALUES (?, ?, ?, ?, 'cliente')")
    .run(nombre, email, txt(fd, "telefono").slice(0, 40) || null, hashear(password));
  sumarIntento(ip, 60);
  await iniciarSesion(Number(r.lastInsertRowid));
  redirect(destinoSeguro(txt(fd, "next")) ?? "/cliente");
}

export async function salir() {
  await cerrarSesion();
  redirect("/");
}

// ---------- Inmuebles (admin) ----------

const TIPOS_FOTO: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX_FOTO = 8 * 1024 * 1024;
const MAX_FOTOS_POR_ENVIO = 20;

/** El tipo que declara el navegador no alcanza: se revisan los primeros bytes del archivo. */
function esImagen(b: Buffer, tipo: string) {
  if (tipo === "image/jpeg") return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (tipo === "image/png") return b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (tipo === "image/webp") return b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP";
  return false;
}

const NUMEROS_INMUEBLE = ["expensas", "sup_total", "sup_cubierta", "ambientes", "dormitorios", "banos", "toilettes", "cocheras", "antiguedad", "plantas"];

export async function guardarInmuebleAccion(_: Resultado, fd: FormData): Promise<Resultado> {
  await requerirRol("admin", "/admin/inmuebles");
  const id = num(fd, "id");

  const campos: DatosInmueble = {
    titulo: txt(fd, "titulo").slice(0, 120),
    descripcion: txt(fd, "descripcion").slice(0, 5000),
    operacion: txt(fd, "operacion"),
    tipo: txt(fd, "tipo"),
    precio: num(fd, "precio"),
    moneda: txt(fd, "moneda") === "ARS" ? "ARS" : "USD",
    expensas: num(fd, "expensas"),
    direccion: txt(fd, "direccion").slice(0, 150),
    barrio: txt(fd, "barrio").slice(0, 80) || null,
    localidad: txt(fd, "localidad").slice(0, 80),
    provincia: txt(fd, "provincia").slice(0, 60),
    lat: num(fd, "lat"),
    lng: num(fd, "lng"),
    sup_total: num(fd, "sup_total"),
    sup_cubierta: num(fd, "sup_cubierta"),
    ambientes: num(fd, "ambientes"),
    dormitorios: num(fd, "dormitorios"),
    banos: num(fd, "banos"),
    toilettes: num(fd, "toilettes"),
    cocheras: num(fd, "cocheras"),
    antiguedad: num(fd, "antiguedad"),
    plantas: num(fd, "plantas"),
    orientacion: txt(fd, "orientacion").slice(0, 30) || null,
    disposicion: txt(fd, "disposicion").slice(0, 30) || null,
    estado_conservacion: txt(fd, "estado_conservacion").slice(0, 30) || null,
    apto_credito: fd.get("apto_credito") ? 1 : 0,
    apto_profesional: fd.get("apto_profesional") ? 1 : 0,
    mascotas: fd.get("mascotas") ? 1 : 0,
    destacado: fd.get("destacado") ? 1 : 0,
    estado: ESTADOS.some((e) => e.valor === txt(fd, "estado")) ? txt(fd, "estado") : "activa",
  };

  if (!campos.titulo) return { error: "Falta el título de la publicación." };
  if (!OPERACIONES.some((o) => o.valor === campos.operacion)) return { error: "Elegí si es venta o alquiler." };
  if (!TIPOS.some((t) => t.valor === campos.tipo)) return { error: "Elegí el tipo de inmueble." };
  if (!campos.precio || (campos.precio as number) <= 0) return { error: "Ingresá un precio mayor a cero." };
  if ((campos.precio as number) > 1e12) return { error: "El precio es demasiado alto." };
  if (!campos.direccion || !campos.localidad || !campos.provincia) return { error: "Completá dirección, localidad y provincia." };
  if (campos.lat === null || campos.lng === null) return { error: "Marcá la ubicación en el mapa para que aparezca en las búsquedas por zona." };
  if (Math.abs(campos.lat as number) > 90 || Math.abs(campos.lng as number) > 180) return { error: "La ubicación del mapa no es válida. Volvé a marcarla." };
  for (const k of NUMEROS_INMUEBLE) {
    const v = campos[k] as number | null;
    if (v !== null && (v < 0 || v > 1e7)) return { error: "Superficies, ambientes, baños, cocheras, antigüedad y expensas no pueden ser negativos." };
  }
  if (campos.sup_total && campos.sup_cubierta && (campos.sup_cubierta as number) > (campos.sup_total as number))
    return { error: "La superficie cubierta no puede superar a la total." };
  if (id !== null && !existe("SELECT 1 FROM inmuebles WHERE id = ?", id)) return { error: "Ese inmueble ya no existe." };

  const archivos = fd.getAll("fotos").filter((f): f is File => f instanceof File && f.size > 0);
  if (archivos.length > MAX_FOTOS_POR_ENVIO) return { error: `Subí hasta ${MAX_FOTOS_POR_ENVIO} fotos por vez.` };
  const fotos: { nombre: string; datos: Buffer }[] = [];
  for (const f of archivos) {
    if (f.size > MAX_FOTO) return { error: `"${f.name}" pesa más de 8 MB.` };
    const datos = Buffer.from(await f.arrayBuffer());
    if (!TIPOS_FOTO[f.type] || !esImagen(datos, f.type)) return { error: `"${f.name}" no es una imagen JPG, PNG o WEBP.` };
    fotos.push({ nombre: `${randomBytes(16).toString("hex")}.${TIPOS_FOTO[f.type]}`, datos });
  }
  const rutas: string[] = [];
  for (const { nombre, datos } of fotos) {
    await fs.writeFile(path.join(process.cwd(), "data", "uploads", nombre), datos);
    rutas.push(`/api/fotos/${nombre}`);
  }

  const caracteristicas = fd.getAll("car").map(String).filter((c) => CARACTERISTICAS.some((x) => x.clave === c));
  const quitar = fd.getAll("quitar_foto").map(Number).filter(Number.isInteger);
  const nuevoId = guardarInmueble(id, campos, caracteristicas, rutas, quitar, num(fd, "portada"));

  revalidatePath("/", "layout");
  redirect(`/admin/inmuebles?guardado=${nuevoId}`);
}

export async function cambiarEstadoAccion(fd: FormData) {
  await requerirRol("admin", "/admin/inmuebles");
  const estado = txt(fd, "estado");
  const id = num(fd, "id");
  if (id && ESTADOS.some((e) => e.valor === estado)) cambiarEstado(id, estado);
  revalidatePath("/", "layout");
}

// ---------- Cliente ----------

export async function guardarZona(fd: FormData) {
  const u = await requerirRol("cliente", "/cliente");
  const lat = num(fd, "lat");
  const lng = num(fd, "lng");
  const radio = Math.min(Math.max(num(fd, "radio") ?? 10, 1), 200);
  if (lat === null || lng === null || Math.abs(lat) > 90 || Math.abs(lng) > 180) return;
  db.prepare("UPDATE usuarios SET zona_nombre = ?, zona_lat = ?, zona_lng = ?, zona_radio_km = ? WHERE id = ?").run(
    txt(fd, "zona_nombre").slice(0, 60) || "Mi zona",
    lat,
    lng,
    radio,
    u.id,
  );
  revalidatePath("/cliente");
}

export async function consultarInmueble(fd: FormData) {
  const pedido = num(fd, "inmueble_id");
  const u = await requerirRol("cliente", pedido ? `/inmuebles/${pedido}` : "/cliente");
  // Solo se adjunta si el inmueble existe y está visible para clientes.
  const id = pedido && existe("SELECT 1 FROM inmuebles WHERE id = ? AND estado <> 'pausada'", pedido) ? pedido : null;
  const texto = txt(fd, "texto").slice(0, 2000) || "Hola, me interesa esta propiedad. ¿Sigue disponible?";
  enviarMensaje(conversacionDe(u.id).id, u.id, false, texto, id);
  redirect("/cliente/mensajes");
}

export async function pedidoBusqueda(fd: FormData) {
  const u = await requerirRol("cliente", "/cliente/mensajes");
  const dormitorios = num(fd, "dormitorios");
  const partes = [
    txt(fd, "operacion") && `Operación: ${labelOperacion(txt(fd, "operacion").slice(0, 20))}`,
    txt(fd, "tipo") && `Tipo: ${labelTipo(txt(fd, "tipo").slice(0, 20))}`,
    txt(fd, "zona") && `Zona: ${txt(fd, "zona").slice(0, 100)}`,
    dormitorios && dormitorios > 0 && `Dormitorios: ${Math.min(Math.round(dormitorios), 10)} o más`,
    txt(fd, "presupuesto") && `Presupuesto: ${txt(fd, "presupuesto").slice(0, 100)}`,
  ].filter(Boolean);
  const detalle = txt(fd, "detalle").slice(0, 1500);
  if (!partes.length && !detalle) return;
  const texto = ["Estoy buscando:", ...partes.map((p) => `• ${p}`), detalle && `\n${detalle}`].filter(Boolean).join("\n");
  enviarMensaje(conversacionDe(u.id).id, u.id, false, texto, null);
  revalidatePath("/cliente/mensajes");
}

// ---------- Chat (cliente y gestor) ----------

export async function enviarMensajeAccion(fd: FormData): Promise<Resultado> {
  const u = await usuarioActual();
  if (!u) return { error: "Tu sesión expiró. Volvé a ingresar." };
  const texto = txt(fd, "texto").slice(0, 2000);
  const esAdmin = u.rol === "admin";
  const pedido = esAdmin ? num(fd, "inmueble_id") : null;
  const inmuebleId = pedido && existe("SELECT 1 FROM inmuebles WHERE id = ?", pedido) ? pedido : null;
  if (!texto && !inmuebleId) return { error: "Escribí un mensaje." };
  const convId = esAdmin ? num(fd, "conversacion_id") : conversacionDe(u.id).id;
  if (!convId || !existe("SELECT 1 FROM conversaciones WHERE id = ?", convId)) return { error: "La conversación no existe." };
  enviarMensaje(convId, u.id, esAdmin, texto || "Te recomiendo esta propiedad:", inmuebleId);
}

// ---------- Datos de contacto (gestor) ----------

export async function guardarContactoAccion(_: Resultado | { ok: true }, fd: FormData): Promise<Resultado | { ok: true }> {
  await requerirRol("admin", "/admin/contacto");
  const r = validarContacto(Object.fromEntries(CAMPOS_CONTACTO.map((k) => [k, txt(fd, k)])));
  if ("error" in r) return { error: r.error };
  guardarContacto(r.contacto);
  revalidatePath("/", "layout");
  return { ok: true };
}
