import Link from "next/link";
import { requerirRol } from "@/lib/auth";
import { estadisticas } from "@/lib/inmuebles";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const u = await requerirRol("admin", "/admin");
  const { sinLeer } = estadisticas();
  const links = [
    { href: "/admin", label: "Estadísticas" },
    { href: "/admin/busquedas", label: "Búsquedas" },
    { href: "/admin/inmuebles", label: "Inmuebles" },
    { href: "/admin/inmuebles/nuevo", label: "Publicar inmueble" },
    { href: "/admin/mensajes", label: "Mensajes", badge: sinLeer },
    { href: "/admin/contacto", label: "Datos de contacto" },
  ];
  return (
    <div className="flex-1 bg-superficie">
      <div className="mx-auto max-w-7xl px-4 py-6 grid grid-cols-1 gap-6 lg:grid-cols-[200px_minmax(0,1fr)]">
        <aside className="min-w-0">
          <p className="text-sm text-gris mb-3">Gestor: {u.nombre}</p>
          <nav className="flex lg:flex-col gap-1 overflow-x-auto text-sm">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="flex items-center justify-between gap-2 rounded-md px-3 py-2 hover:bg-white whitespace-nowrap">
                {l.label}
                {!!l.badge && <span className="rounded-full bg-marca text-white text-[11px] leading-none px-1.5 py-1 num">{l.badge}</span>}
              </Link>
            ))}
          </nav>
        </aside>
        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}
