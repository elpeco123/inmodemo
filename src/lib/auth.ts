import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";

export type Usuario = {
  id: number;
  nombre: string;
  email: string;
  telefono: string | null;
  rol: "admin" | "cliente";
  zona_nombre: string | null;
  zona_lat: number | null;
  zona_lng: number | null;
  zona_radio_km: number;
};

const COOKIE = "inmodemo_sesion";
const DIAS = 30;

// Sesiones en la base: la cookie lleva un token al azar y la base guarda solo su hash.
// Así "Salir" la invalida de verdad y una cookie robada vence a los 30 días.
const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");

export async function iniciarSesion(usuarioId: number) {
  const token = randomBytes(32).toString("base64url");
  db.prepare("DELETE FROM sesiones WHERE vence < CURRENT_TIMESTAMP").run();
  db.prepare(`INSERT INTO sesiones (token, usuario_id, vence) VALUES (?, ?, datetime('now', '+${DIAS} days'))`).run(hashToken(token), usuarioId);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * DIAS,
  });
}

export async function cerrarSesion() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) db.prepare("DELETE FROM sesiones WHERE token = ?").run(hashToken(token));
  jar.delete(COOKIE);
}

export const usuarioActual = cache(async (): Promise<Usuario | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const u = db
    .prepare(
      `SELECT u.id, u.nombre, u.email, u.telefono, u.rol, u.zona_nombre, u.zona_lat, u.zona_lng, u.zona_radio_km
       FROM sesiones s JOIN usuarios u ON u.id = s.usuario_id WHERE s.token = ? AND s.vence > CURRENT_TIMESTAMP`,
    )
    .get(hashToken(token)) as Usuario | undefined;
  return u ? { ...u } : null;
});

/** Páginas del portal público: el gestor no navega el portal, trabaja en su panel. */
export async function gestorAlPanel() {
  if ((await usuarioActual())?.rol === "admin") redirect("/admin");
}

/**
 * Exige sesión con ese rol o redirige. Va en CADA página y acción protegida:
 * el chequeo del layout no alcanza (Next puede renderizar una página sin re-ejecutar su layout).
 */
export async function requerirRol(rol: Usuario["rol"], volverA = "/") {
  const u = await usuarioActual();
  if (!u) redirect(`/ingresar?next=${encodeURIComponent(volverA)}`);
  if (u.rol !== rol) redirect(u.rol === "admin" ? "/admin" : "/cliente");
  return u;
}
