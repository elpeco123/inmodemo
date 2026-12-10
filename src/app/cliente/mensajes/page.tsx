import { requerirRol } from "@/lib/auth";
import { conversacionDe, marcarLeido, mensajes } from "@/lib/chat";
import { OPERACIONES, TIPOS } from "@/lib/catalogo";
import { pedidoBusqueda } from "@/app/acciones";
import { Chat } from "@/components/Chat";

export const metadata = { title: "Mensajes" };

function PedidoBusqueda() {
  return (
    <form action={pedidoBusqueda} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="p-op" className="etiqueta">Operación</label>
          <select id="p-op" name="operacion" className="campo" defaultValue="">
            <option value="">Indistinto</option>
            {OPERACIONES.map((o) => <option key={o.valor} value={o.valor}>{o.label === "Venta" ? "Comprar" : "Alquilar"}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="p-tipo" className="etiqueta">Tipo</label>
          <select id="p-tipo" name="tipo" className="campo" defaultValue="">
            <option value="">Indistinto</option>
            {TIPOS.map((t) => <option key={t.valor} value={t.valor}>{t.label}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="p-zona" className="etiqueta">Zona o barrio</label>
          <input id="p-zona" name="zona" placeholder="Ej.: Palermo o Belgrano" className="campo" />
        </div>
        <div>
          <label htmlFor="p-dorm" className="etiqueta">Dormitorios</label>
          <select id="p-dorm" name="dormitorios" className="campo" defaultValue="">
            <option value="">Indistinto</option>
            {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n} o más</option>)}
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="p-pres" className="etiqueta">Presupuesto</label>
        <input id="p-pres" name="presupuesto" placeholder="Ej.: hasta USD 150.000 o $ 600.000 por mes" className="campo" />
      </div>
      <div>
        <label htmlFor="p-det" className="etiqueta">Algo más que tengamos que saber</label>
        <textarea id="p-det" name="detalle" rows={3} placeholder="Patio para el perro, cerca de escuelas, planta baja…" className="campo" />
      </div>
      <button className="btn-primario">Enviar al gestor</button>
    </form>
  );
}

export default async function Page() {
  const u = await requerirRol("cliente", "/cliente/mensajes");
  const conv = conversacionDe(u.id);
  const lista = mensajes(conv.id);
  marcarLeido(conv.id, false);

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-semibold">Mensajes con tu gestor</h1>
      <p className="text-gris mt-1 mb-6">Si no encontraste lo que buscabas, contale qué necesitás y te recomienda propiedades.</p>

      {lista.length === 0 ? (
        <section className="rounded-md border border-linea p-5 sm:p-6 max-w-2xl">
          <h2 className="font-semibold mb-4">¿Qué estás buscando?</h2>
          <PedidoBusqueda />
        </section>
      ) : (
        <div className="space-y-4">
          <Chat conversacionId={conv.id} yoId={u.id} iniciales={lista} />
          <details className="rounded-md border border-linea max-w-2xl">
            <summary className="cursor-pointer px-5 py-3 text-sm font-medium">Enviar un nuevo pedido de búsqueda</summary>
            <div className="px-5 pb-5"><PedidoBusqueda /></div>
          </details>
        </div>
      )}
    </main>
  );
}
