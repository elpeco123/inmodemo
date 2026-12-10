// Busca una dirección en OpenStreetMap (Nominatim) desde el navegador. Lanza si no hay conexión.
export async function ubicarDireccion(q: string) {
  const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=ar&q=${encodeURIComponent(q)}`);
  const [hit] = (await r.json()) as { lat: string; lon: string; display_name: string }[];
  return hit ? { lat: +(+hit.lat).toFixed(6), lng: +(+hit.lon).toFixed(6), nombre: hit.display_name } : null;
}
