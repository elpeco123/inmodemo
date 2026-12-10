import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export function hashear(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

export function verificar(password: string, guardado: string) {
  const [salt, hash] = guardado.split(":");
  if (!salt || !hash) return false;
  const a = Buffer.from(hash, "hex");
  const b = scryptSync(password, salt, 64);
  return a.length === b.length && timingSafeEqual(a, b);
}
