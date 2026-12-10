import Link from "next/link";
import { usuarioActual } from "@/lib/auth";
import { db } from "@/lib/db";
import { salir } from "@/app/acciones";
import { MenuMovil } from "./MenuMovil";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 font-semibold text-lg tracking-tight">
      <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
        {/* Cartel de inmobiliaria colgado de su poste */}
        <path d="M3 2v19" stroke="currentColor" strokeWidth="2" />
        <path d="M3 4h16" stroke="currentColor" strokeWidth="2" />
        <rect x="7" y="7" width="12" height="9" rx="1" fill="var(--color-marca)" />
      </svg>
      Inmodemo
    </Link>
  );
}

export async function Encabezado() {
  const u = await usuarioActual();
  const sinLeer =
    u?.rol === "cliente"
      ? ((db.prepare("SELECT no_leidos_cliente AS n FROM conversaciones WHERE cliente_id = ?").get(u.id) as { n: number } | undefined)?.n ?? 0)
      : 0;

  return (
    <header className="border-b border-linea bg-white">
      <div className="mx-auto max-w-7xl px-4 h-14 flex items-center gap-3 sm:gap-6">
        {/* El gestor solo trabaja en el panel: sin navegación del portal público. */}
        {u?.rol !== "admin" && <MenuMovil />}
        <Logo href={u?.rol === "admin" ? "/admin" : "/"} />
        {u?.rol !== "admin" && (
          <nav className="hidden sm:flex items-center gap-5 text-sm">
            <Link href="/buscar?operacion=venta" className="hover:text-marca">Comprar</Link>
            <Link href="/buscar?operacion=alquiler" className="hover:text-marca">Alquilar</Link>
            <Link href="/buscar" className="hover:text-marca">Ver en el mapa</Link>
            <Link href="/contacto" className="hover:text-marca">Contacto</Link>
          </nav>
        )}
        <div className="ml-auto flex items-center gap-3 text-sm">
          {!u && (
            <>
              <Link href="/ingresar" className="hover:text-marca">Ingresar</Link>
              <Link href="/registro" className="btn-primario btn-chico">Crear cuenta</Link>
            </>
          )}
          {u?.rol === "cliente" && (
            <>
              <Link href="/cliente" className="hover:text-marca">Mi panel</Link>
              <Link href="/cliente/mensajes" className="hover:text-marca inline-flex items-center gap-1.5">
                Mensajes
                {sinLeer > 0 && (
                  <span className="rounded-full bg-marca text-white text-[11px] leading-none px-1.5 py-1 num" aria-label={`${sinLeer} sin leer`}>
                    {sinLeer}
                  </span>
                )}
              </Link>
            </>
          )}
          {u?.rol === "admin" && <span className="hidden sm:inline text-gris">Panel de gestión — {u.nombre}</span>}
          {u && (
            <form action={salir}>
              <button className="text-gris hover:text-tinta cursor-pointer">Salir</button>
            </form>
          )}
        </div>
      </div>
    </header>
  );
}
