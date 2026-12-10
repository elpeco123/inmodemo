import fs from "node:fs/promises";
import path from "node:path";

const TIPOS: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

// Las fotos subidas viven en data/uploads (fuera de public/, que en producción solo sirve lo que existía al compilar).
export async function GET(_: Request, ctx: RouteContext<"/api/fotos/[nombre]">) {
  const { nombre } = await ctx.params;
  const m = /^[a-f0-9]{32}\.(jpg|png|webp)$/.exec(nombre);
  if (!m) return new Response("No encontrada", { status: 404 });
  try {
    const datos = await fs.readFile(path.join(process.cwd(), "data", "uploads", nombre));
    return new Response(datos, {
      headers: { "Content-Type": TIPOS[m[1]], "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
    });
  } catch {
    return new Response("No encontrada", { status: 404 });
  }
}
