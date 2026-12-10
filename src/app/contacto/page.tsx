import Link from "next/link";
import type { ReactNode } from "react";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { leerContacto } from "@/lib/contacto";
import { IconoFacebook, IconoInstagram, IconoWhatsapp } from "@/components/IconosMarca";
import { MapaSelector } from "@/components/mapas";

export const metadata = { title: "Contacto" };

/** "https://www.instagram.com/inmodemo/" → "@inmodemo" */
const usuarioDe = (url: string) => "@" + new URL(url).pathname.replace(/^\/|\/$/g, "");
/** "5491155550101" → "+54 9 1155550101" (sin agrupar el resto: el largo del código de área varía). */
const verWhatsapp = (n: string) => (n.startsWith("549") ? `+54 9 ${n.slice(3)}` : n.startsWith("54") ? `+54 ${n.slice(2)}` : `+${n}`);

function Fila({ icono, titulo, children }: { icono: ReactNode; titulo: string; children: ReactNode }) {
  return (
    <li className="flex gap-4 py-4 border-b border-linea last:border-b-0">
      <span className="mt-0.5 text-marca shrink-0">{icono}</span>
      <div className="min-w-0">
        <p className="text-sm text-gris">{titulo}</p>
        <div className="font-medium break-words">{children}</div>
      </div>
    </li>
  );
}

export default function Page() {
  const c = leerContacto();
  const tel = c.telefono.replace(/[^\d+]/g, "");
  const ubicada = c.lat && c.lng;

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-semibold">Contacto</h1>
      <p className="text-gris mt-2 max-w-xl">Escribinos por el medio que te quede más cómodo o acercate a la oficina.</p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="space-y-6">
          {c.whatsapp && (
            <a
              href={`https://wa.me/${c.whatsapp}?text=${encodeURIComponent("Hola, quiero hacer una consulta.")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn h-12 w-full sm:w-auto bg-[#25d366] text-[#0b3d22] hover:bg-[#1fb957]"
            >
              <IconoWhatsapp size={20} /> Escribinos por WhatsApp
            </a>
          )}

          <ul className="rounded-md border border-linea px-5">
            {c.whatsapp && (
              <Fila icono={<IconoWhatsapp size={20} />} titulo="WhatsApp">
                <a href={`https://wa.me/${c.whatsapp}`} target="_blank" rel="noopener noreferrer" className="hover:text-marca num">{verWhatsapp(c.whatsapp)}</a>
              </Fila>
            )}
            {c.telefono && (
              <Fila icono={<Phone size={20} aria-hidden="true" />} titulo="Teléfono">
                <a href={`tel:${tel}`} className="hover:text-marca num">{c.telefono}</a>
              </Fila>
            )}
            {c.email && (
              <Fila icono={<Mail size={20} aria-hidden="true" />} titulo="Email">
                <a href={`mailto:${c.email}`} className="hover:text-marca">{c.email}</a>
              </Fila>
            )}
            {c.instagram && (
              <Fila icono={<IconoInstagram size={20} />} titulo="Instagram">
                <a href={c.instagram} target="_blank" rel="noopener noreferrer" className="hover:text-marca">{usuarioDe(c.instagram)}</a>
              </Fila>
            )}
            {c.facebook && (
              <Fila icono={<IconoFacebook size={20} />} titulo="Facebook">
                <a href={c.facebook} target="_blank" rel="noopener noreferrer" className="hover:text-marca">{usuarioDe(c.facebook)}</a>
              </Fila>
            )}
            {c.direccion && (
              <Fila icono={<MapPin size={20} aria-hidden="true" />} titulo="Oficina">
                {c.direccion}
                {ubicada && (
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${c.lat},${c.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-sm font-normal text-marca mt-1"
                  >
                    Cómo llegar
                  </a>
                )}
              </Fila>
            )}
            {c.horario && (
              <Fila icono={<Clock size={20} aria-hidden="true" />} titulo="Horario de atención">
                {c.horario}
              </Fila>
            )}
          </ul>

          <div className="rounded-md bg-superficie p-5">
            <p className="font-medium">¿Buscás algo y no lo encontrás publicado?</p>
            <p className="text-sm text-gris mt-1">Contale al gestor qué necesitás desde tu cuenta y te responde con opciones.</p>
            <Link href="/cliente/mensajes" className="btn-secundario mt-3">Escribirle al gestor</Link>
          </div>
        </div>

        {ubicada && (
          <div className="h-80 lg:h-auto lg:min-h-[480px] rounded-md border border-linea overflow-hidden">
            <MapaSelector lat={Number(c.lat)} lng={Number(c.lng)} etiqueta="Oficina" />
          </div>
        )}
      </div>
    </main>
  );
}
