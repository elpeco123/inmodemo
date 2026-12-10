import { usuarioActual } from "@/lib/auth";
import { db } from "@/lib/db";
import { filtrosDeQuery, registrarBusqueda } from "@/lib/filtros";

// POST /api/busquedas { q: "operacion=venta&car=pileta" } — lo llama /buscar desde el navegador.
// Los filtros se vuelven a leer y validar acá; la cantidad de resultados la calcula el servidor.
// ponytail: sin límite por IP; agregar uno si aparecen búsquedas infladas.
export async function POST(req: Request) {
  // Exigir JSON obliga a otros sitios a pasar por CORS (que no habilitamos): no pueden inflar las estadísticas.
  if (!req.headers.get("content-type")?.startsWith("application/json")) return Response.json({ error: "Se espera JSON" }, { status: 415 });
  const u = await usuarioActual();
  if (u?.rol === "admin") return new Response(null, { status: 204 });
  const { q } = (await req.json().catch(() => ({}))) as { q?: unknown };
  if (typeof q !== "string" || q.length > 2000) return Response.json({ error: "Búsqueda inválida" }, { status: 400 });
  registrarBusqueda(db, filtrosDeQuery(q), u?.id ?? null);
  return new Response(null, { status: 204 });
}
