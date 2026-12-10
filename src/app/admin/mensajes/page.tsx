import Link from "next/link";
import { requerirRol } from "@/lib/auth";
import { bandeja, marcarLeido, mensajes, obtenerConversacion } from "@/lib/chat";
import { opcionesRecomendar } from "@/lib/inmuebles";
import { Chat } from "@/components/Chat";

export const metadata = { title: "Mensajes" };

export default async function Page({ searchParams }: PageProps<"/admin/mensajes">) {
  const u = await requerirRol("admin", "/admin/mensajes");
  const convs = bandeja();
  const elegida = Number((await searchParams).c) || convs[0]?.id;
  const conv = elegida ? obtenerConversacion(elegida) : undefined;
  const lista = conv ? mensajes(conv.id) : [];
  if (conv) marcarLeido(conv.id, true);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Mensajes</h1>
      {convs.length === 0 ? (
        <p className="rounded-md border border-linea bg-white p-6 text-sm text-gris">
          Todavía no hay consultas. Los clientes escriben desde la ficha de un inmueble o desde su panel.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-[260px_minmax(0,1fr)]">
          <ul className="rounded-md border border-linea bg-white divide-y divide-linea self-start overflow-hidden">
            {convs.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/admin/mensajes?c=${c.id}`}
                  aria-current={c.id === conv?.id ? "page" : undefined}
                  className={`block px-4 py-3 hover:bg-superficie ${c.id === conv?.id ? "bg-marca-suave" : ""}`}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className={`text-sm ${c.no_leidos_admin && c.id !== conv?.id ? "font-semibold" : ""}`}>{c.nombre}</span>
                    {c.no_leidos_admin > 0 && c.id !== conv?.id && (
                      <span className="rounded-full bg-marca text-white text-[11px] leading-none px-1.5 py-1 num">{c.no_leidos_admin}</span>
                    )}
                  </span>
                  <span className="block text-xs text-gris truncate mt-0.5">{c.ultimo}</span>
                </Link>
              </li>
            ))}
          </ul>

          {conv && (
            <section className="space-y-3 min-w-0">
              <div className="rounded-md border border-linea bg-white px-4 py-3 text-sm flex flex-wrap gap-x-6 gap-y-1">
                <span className="font-semibold">{conv.nombre}</span>
                <a href={`mailto:${conv.email}`} className="text-marca">{conv.email}</a>
                {conv.telefono && <span>Tel. {conv.telefono}</span>}
                {conv.zona_nombre && <span className="text-gris">Zona: {conv.zona_nombre}</span>}
              </div>
              <Chat key={conv.id} conversacionId={conv.id} yoId={u.id} iniciales={lista} opciones={opcionesRecomendar()} />
            </section>
          )}
        </div>
      )}
    </div>
  );
}
