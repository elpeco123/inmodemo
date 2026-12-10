import type { Metadata } from "next";
import Link from "next/link";
import { Archivo } from "next/font/google";
import { Encabezado } from "@/components/Encabezado";
import { BurbujaWhatsapp } from "@/components/BurbujaWhatsapp";
import { IconoFacebook, IconoInstagram } from "@/components/IconosMarca";
import { usuarioActual } from "@/lib/auth";
import { leerContacto } from "@/lib/contacto";
import "leaflet/dist/leaflet.css";
import "./globals.css";

const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Inmodemo — Propiedades en venta y alquiler", template: "%s | Inmodemo" },
  description: "Casas, departamentos, PH y terrenos en venta y alquiler.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const c = leerContacto();
  const gestor = (await usuarioActual())?.rol === "admin";
  const oficina = [c.direccion, c.telefono, c.email].filter(Boolean).join(" — ");

  return (
    <html lang="es-AR" className={`${archivo.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <Encabezado />
        <div className="flex-1 flex flex-col">{children}</div>
        <footer className="border-t border-linea text-sm text-gris">
          <div className="mx-auto max-w-7xl px-4 py-6 flex flex-wrap items-center gap-x-6 gap-y-2 justify-between">
            <span>Inmodemo{oficina && ` — ${oficina}`}</span>
            <span className="flex flex-wrap items-center gap-x-5 gap-y-2">
              {c.horario && <span>{c.horario}</span>}
              {c.instagram && (
                <a href={c.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="hover:text-tinta">
                  <IconoInstagram size={18} />
                </a>
              )}
              {c.facebook && (
                <a href={c.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="hover:text-tinta">
                  <IconoFacebook size={18} />
                </a>
              )}
              {!gestor && <Link href="/contacto" className="text-marca hover:underline">Contacto</Link>}
            </span>
          </div>
        </footer>
        {/* Sin número cargado no hay burbuja; el gestor no la ve. */}
        {c.whatsapp && !gestor && <BurbujaWhatsapp numero={c.whatsapp} />}
      </body>
    </html>
  );
}
