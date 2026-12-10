import { usuarioActual } from "@/lib/auth";
import { db } from "@/lib/db";

// POST /api/visitas { id } — lo llama la ficha del inmueble al abrirse en el navegador
// (no en el servidor, así no cuentan los prefetch de links ni los bots que no ejecutan JS).
// ponytail: sin límite por IP; agregar uno si aparecen visitas infladas.
export async function POST(req: Request) {
  // Exigir JSON obliga a otros sitios a pasar por CORS (que no habilitamos): no pueden inflar las estadísticas.
  if (!req.headers.get("content-type")?.startsWith("application/json")) return Response.json({ error: "Se espera JSON" }, { status: 415 });
  const u = await usuarioActual();
  if (u?.rol === "admin") return new Response(null, { status: 204 });
  const { id } = (await req.json().catch(() => ({}))) as { id?: unknown };
  if (!Number.isInteger(id)) return Response.json({ error: "Falta el inmueble" }, { status: 400 });
  db.prepare("INSERT INTO visitas (inmueble_id, usuario_id) SELECT id, ? FROM inmuebles WHERE id = ? AND estado <> 'pausada'").run(u?.id ?? null, id as number);
  return new Response(null, { status: 204 });
}
