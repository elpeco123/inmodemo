import { db } from "./db";

// Datos de contacto de la inmobiliaria, guardados en la tabla meta como contacto_<campo>.
export const CAMPOS_CONTACTO = ["email", "telefono", "whatsapp", "instagram", "facebook", "direccion", "horario", "lat", "lng"] as const;
export type Contacto = Record<(typeof CAMPOS_CONTACTO)[number], string>;

export function leerContacto(): Contacto {
  const filas = db.prepare("SELECT clave, valor FROM meta WHERE clave LIKE 'contacto_%'").all() as { clave: string; valor: string | null }[];
  const c = Object.fromEntries(CAMPOS_CONTACTO.map((k) => [k, ""])) as Contacto;
  for (const f of filas) {
    const k = f.clave.slice("contacto_".length) as keyof Contacto;
    if (k in c) c[k] = f.valor ?? "";
  }
  return c;
}

export function guardarContacto(c: Contacto) {
  const up = db.prepare("INSERT INTO meta (clave, valor) VALUES (?, ?) ON CONFLICT(clave) DO UPDATE SET valor = excluded.valor");
  for (const k of CAMPOS_CONTACTO) up.run(`contacto_${k}`, c[k]);
}

/** Usuario ("@inmodemo") o enlace https al perfil → enlace; null si no es válido. */
function enlaceRed(valor: string, dominio: "instagram.com" | "facebook.com") {
  if (!valor) return "";
  const usuario = /^@?([\w.]{1,50})$/.exec(valor);
  if (usuario) return `https://www.${dominio}/${usuario[1]}`;
  try {
    const u = new URL(valor);
    return u.protocol === "https:" && (u.hostname === dominio || u.hostname.endsWith(`.${dominio}`)) ? u.toString() : null;
  } catch {
    return null;
  }
}

/** Valida y normaliza lo que carga el gestor. */
export function validarContacto(d: Partial<Record<keyof Contacto, string>>): { contacto: Contacto } | { error: string } {
  const v = (k: keyof Contacto) => (d[k] ?? "").trim();
  const email = v("email");
  if (email && !/^\S+@\S+\.\S+$/.test(email)) return { error: "El email no es válido." };
  // wa.me solo acepta dígitos con código de país (sin +, espacios ni guiones).
  const whatsapp = v("whatsapp").replace(/\D/g, "");
  if (whatsapp && (whatsapp.length < 10 || whatsapp.length > 15)) return { error: "El WhatsApp tiene que tener entre 10 y 15 dígitos, con código de país." };
  const instagram = enlaceRed(v("instagram"), "instagram.com");
  if (instagram === null) return { error: "Instagram: escribí el usuario (@inmobiliaria) o el enlace https al perfil." };
  const facebook = enlaceRed(v("facebook"), "facebook.com");
  if (facebook === null) return { error: "Facebook: escribí el usuario o el enlace https a la página." };
  const coord = (k: "lat" | "lng", lim: number) => {
    const n = Number(v(k));
    return v(k) && Number.isFinite(n) && Math.abs(n) <= lim ? String(n) : "";
  };
  return {
    contacto: {
      email,
      telefono: v("telefono").slice(0, 40),
      whatsapp,
      instagram,
      facebook,
      direccion: v("direccion").slice(0, 150),
      horario: v("horario").slice(0, 150),
      lat: coord("lat", 90),
      lng: coord("lng", 180),
    },
  };
}