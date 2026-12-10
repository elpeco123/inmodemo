"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { enviarMensajeAccion } from "@/app/acciones";
import { formatPrecio } from "@/lib/catalogo";
import type { Mensaje } from "@/lib/chat";
import { Foto } from "./TarjetaInmueble";

type Opcion = { id: number; titulo: string; operacion: string; precio: number; moneda: string; localidad: string };

const CADA_MS = 4000;
const hora = (creado: string) => {
  // SQLite guarda CURRENT_TIMESTAMP en UTC sin zona.
  const d = new Date(creado.replace(" ", "T") + "Z");
  const hoy = new Date().toDateString() === d.toDateString();
  return d.toLocaleString("es-AR", hoy ? { hour: "2-digit", minute: "2-digit", hourCycle: "h23" } : { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
};

export function Chat({
  conversacionId,
  yoId,
  iniciales,
  opciones,
}: {
  conversacionId: number;
  yoId: number;
  iniciales: Mensaje[];
  /** Solo el gestor: inmuebles que puede adjuntar como recomendación. */
  opciones?: Opcion[];
}) {
  const [lista, setLista] = useState(iniciales);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const scroll = useRef<HTMLDivElement>(null);
  const ultimo = useRef(iniciales.at(-1)?.id ?? 0);
  const router = useRouter();

  const actualizar = useCallback(async () => {
    const r = await fetch(`/api/mensajes?conversacion=${conversacionId}&desde=${ultimo.current}`, { cache: "no-store" });
    if (!r.ok) return;
    const nuevos = (await r.json()) as Mensaje[];
    if (!nuevos.length) return;
    ultimo.current = nuevos.at(-1)!.id;
    setLista((l) => [...l, ...nuevos.filter((n) => !l.some((m) => m.id === n.id))]);
  }, [conversacionId]);

  // ponytail: polling cada 4 s con la pestaña visible; pasar a websockets/SSE si hay muchos usuarios simultáneos.
  useEffect(() => {
    // La primera consulta marca la conversación como leída: refrescar el contador del encabezado.
    actualizar().then(() => router.refresh());
    const t = setInterval(() => document.visibilityState === "visible" && actualizar(), CADA_MS);
    return () => clearInterval(t);
  }, [actualizar, router]);

  useEffect(() => {
    scroll.current?.scrollTo({ top: scroll.current.scrollHeight });
  }, [lista.length]);

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setEnviando(true);
    const r = await enviarMensajeAccion(new FormData(form));
    setEnviando(false);
    if (r?.error) return setError(r.error);
    setError(null);
    form.reset();
    await actualizar();
  }

  function teclas(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      e.currentTarget.form?.requestSubmit();
    }
  }

  return (
    <div className="flex flex-col h-[calc(100vh-14rem)] min-h-[420px] rounded-md border border-linea bg-white">
      <div ref={scroll} className="flex-1 overflow-y-auto p-4 space-y-4" aria-live="polite">
        {lista.length === 0 && <p className="text-sm text-gris text-center py-8">Todavía no hay mensajes.</p>}
        {lista.map((m) => {
          const mio = m.autor_id === yoId;
          return (
            <div key={m.id} className={`flex flex-col max-w-[85%] sm:max-w-[70%] ${mio ? "ml-auto items-end" : "items-start"}`}>
              <span className="text-xs text-gris mb-1">
                {mio ? "Vos" : m.es_admin ? `${m.autor}, gestor` : m.autor} — {hora(m.creado)}
              </span>
              <div className={`rounded-lg px-3.5 py-2.5 text-sm whitespace-pre-line ${mio ? "bg-marca text-white" : "bg-superficie"}`}>{m.texto}</div>
              {m.inmueble && (
                <Link href={`/inmuebles/${m.inmueble.id}`} className="mt-2 flex gap-3 rounded-md border border-linea bg-white p-2 w-72 max-w-full hover:border-marca">
                  <Foto src={m.inmueble.portada} alt="" className="h-16 w-20 rounded shrink-0" />
                  <div className="min-w-0 text-sm">
                    <p className="font-semibold num">{formatPrecio(m.inmueble.precio, m.inmueble.moneda)}</p>
                    <p className="line-clamp-1">{m.inmueble.titulo}</p>
                    <p className="text-xs text-gris">{m.inmueble.localidad}</p>
                  </div>
                </Link>
              )}
            </div>
          );
        })}
      </div>

      <form onSubmit={enviar} className="border-t border-linea p-3 space-y-2">
        <input type="hidden" name="conversacion_id" value={conversacionId} />
        {opciones && (
          <select name="inmueble_id" defaultValue="" className="campo h-9" aria-label="Recomendar un inmueble">
            <option value="">Recomendar un inmueble (opcional)</option>
            {opciones.map((o) => (
              <option key={o.id} value={o.id}>
                {o.localidad} — {o.titulo} — {formatPrecio(o.precio, o.moneda)}
              </option>
            ))}
          </select>
        )}
        <div className="flex gap-2 items-end">
          <textarea name="texto" rows={2} onKeyDown={teclas} placeholder="Escribí un mensaje" aria-label="Mensaje" className="campo resize-none" />
          <button className="btn-primario" disabled={enviando}>{enviando ? "Enviando…" : "Enviar"}</button>
        </div>
        {error && <p role="alert" className="text-sm text-error">{error}</p>}
        <p className="hidden sm:block text-xs text-gris">Enter para enviar, Shift + Enter para un salto de línea.</p>
      </form>
    </div>
  );
}
