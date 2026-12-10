import Link from "next/link";
import { Bath, BedDouble, Car, DoorOpen, Ruler } from "lucide-react";
import { formatNumero, formatPrecio, labelEstado, labelTipo } from "@/lib/catalogo";
import type { InmuebleResumen } from "@/lib/inmuebles";

export function EtiquetaOperacion({ operacion }: { operacion: string }) {
  return (
    <span
      className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${
        operacion === "venta" ? "bg-marca-suave text-marca" : "bg-alquiler-suave text-alquiler"
      }`}
    >
      {operacion === "venta" ? "Venta" : "Alquiler"}
    </span>
  );
}

export function DatosClave({ i, grande = false }: { i: Pick<InmuebleResumen, "sup_total" | "ambientes" | "dormitorios" | "banos" | "cocheras">; grande?: boolean }) {
  const items = [
    i.sup_total && { icono: Ruler, texto: `${formatNumero(i.sup_total)} m²`, titulo: "Superficie total" },
    i.ambientes && { icono: DoorOpen, texto: `${i.ambientes} amb.`, titulo: "Ambientes" },
    i.dormitorios && { icono: BedDouble, texto: `${i.dormitorios} dorm.`, titulo: "Dormitorios" },
    i.banos && { icono: Bath, texto: `${i.banos} ${i.banos === 1 ? "baño" : "baños"}`, titulo: "Baños" },
    i.cocheras && { icono: Car, texto: `${i.cocheras} coch.`, titulo: "Cocheras" },
  ].filter(Boolean) as { icono: typeof Ruler; texto: string; titulo: string }[];
  if (!items.length) return null;
  return (
    <ul className={`flex flex-wrap gap-x-4 gap-y-1 ${grande ? "text-base" : "text-sm"} text-tinta`}>
      {items.map(({ icono: Icono, texto, titulo }) => (
        <li key={titulo} className="inline-flex items-center gap-1.5 num" title={titulo}>
          <Icono size={grande ? 18 : 15} className="text-gris" aria-hidden="true" />
          {texto}
        </li>
      ))}
    </ul>
  );
}

/** primera: la foto se ve al abrir la página, se carga enseguida en vez de esperar al scroll. */
export function Foto({ src, alt, className = "", primera = false }: { src: string | null; alt: string; className?: string; primera?: boolean }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} loading={primera ? "eager" : "lazy"} fetchPriority={primera ? "high" : undefined} className={`object-cover bg-superficie ${className}`} />
  ) : (
    <div className={`bg-superficie grid place-items-center text-xs text-gris ${className}`}>Sin fotos</div>
  );
}

export function TarjetaInmueble({ i, distancia, primera }: { i: InmuebleResumen; distancia?: number; primera?: boolean }) {
  return (
    <Link href={`/inmuebles/${i.id}`} className="group block">
      <div className="relative">
        <Foto src={i.portada} alt={i.titulo} primera={primera} className="aspect-[4/3] w-full rounded-md" />
        <div className="absolute left-2 top-2 flex gap-1">
          <EtiquetaOperacion operacion={i.operacion} />
          {i.estado !== "activa" && <span className="rounded bg-tinta px-2 py-0.5 text-xs text-white">{labelEstado(i.estado, i.operacion)}</span>}
        </div>
      </div>
      <div className="pt-3 space-y-1.5">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-xl font-semibold num">
            {formatPrecio(i.precio, i.moneda)}
            {i.operacion === "alquiler" && <span className="text-sm font-normal text-gris"> por mes</span>}
          </p>
          {distancia !== undefined && <span className="text-xs text-gris num">a {distancia < 1 ? "menos de 1" : Math.round(distancia)} km</span>}
        </div>
        {i.expensas ? <p className="text-xs text-gris num -mt-1">+ {formatPrecio(i.expensas, "ARS")} expensas</p> : null}
        <DatosClave i={i} />
        <p className="text-sm font-medium group-hover:text-marca line-clamp-1">{i.titulo}</p>
        <p className="text-sm text-gris line-clamp-1">
          {labelTipo(i.tipo)} en {i.direccion}, {i.barrio ? `${i.barrio}, ` : ""}
          {i.localidad}
        </p>
      </div>
    </Link>
  );
}
