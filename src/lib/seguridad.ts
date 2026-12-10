/** Destino de "volver a" tras ingresar: solo rutas internas. "/x" sí; "//sitio", "/\sitio" o "https://sitio" no. */
export function destinoSeguro(n: string) {
  if (!n.startsWith("/") || n.includes("\\")) return null;
  try {
    const u = new URL(n, "http://inmodemo.local");
    return u.origin === "http://inmodemo.local" ? u.pathname + u.search : null;
  } catch {
    return null;
  }
}