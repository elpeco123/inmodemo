import { usuarioActual } from "@/lib/auth";
import { conversacionDe, marcarLeido, mensajes } from "@/lib/chat";

// Polling del chat: GET /api/mensajes?conversacion=ID&desde=ULTIMO_ID
export async function GET(req: Request) {
  const u = await usuarioActual();
  if (!u) return Response.json({ error: "Sin sesión" }, { status: 401 });
  const q = new URL(req.url).searchParams;
  const esAdmin = u.rol === "admin";
  // El cliente solo puede leer su propia conversación.
  const convId = esAdmin ? Number(q.get("conversacion")) : conversacionDe(u.id).id;
  if (!convId) return Response.json({ error: "Falta la conversación" }, { status: 400 });
  const lista = mensajes(convId, Number(q.get("desde")) || 0);
  marcarLeido(convId, esAdmin);
  return Response.json(lista);
}
