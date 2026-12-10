import "server-only";
import { headers } from "next/headers";

// ponytail: contador en memoria de este proceso. Con varios servidores o reinicios frecuentes,
// moverlo a la base o a un Redis.
const intentos = new Map<string, { n: number; hasta: number }>();

/** IP del pedido (detrás de un proxy, la primera de x-forwarded-for). */
export async function ipDelPedido() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "local";
}

/** Devuelve los minutos que faltan si la clave superó `max` intentos en la ventana; si no, null. */
export function bloqueado(clave: string, max: number) {
  const r = intentos.get(clave);
  if (!r || r.hasta < Date.now()) return null;
  return r.n >= max ? Math.ceil((r.hasta - Date.now()) / 60000) : null;
}

export function sumarIntento(clave: string, ventanaMin = 15) {
  const r = intentos.get(clave);
  if (!r || r.hasta < Date.now()) intentos.set(clave, { n: 1, hasta: Date.now() + ventanaMin * 60000 });
  else r.n++;
  if (intentos.size > 10000) for (const [k, v] of intentos) if (v.hasta < Date.now()) intentos.delete(k);
}

export const limpiarIntentos = (clave: string) => intentos.delete(clave);
