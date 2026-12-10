import Link from "next/link";
import { requerirRol } from "@/lib/auth";
import { notFound } from "next/navigation";
import { FormInmueble } from "@/components/FormInmueble";
import { obtenerInmueble } from "@/lib/inmuebles";

export const metadata = { title: "Editar inmueble" };

export default async function Page({ params }: PageProps<"/admin/inmuebles/[id]">) {
  await requerirRol("admin", "/admin/inmuebles");
  const i = obtenerInmueble(Number((await params).id));
  if (!i) notFound();
  return (
    <div className="rounded-md border border-linea bg-white p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-8">
        <h1 className="text-2xl font-semibold">Editar inmueble</h1>
        <Link href={`/inmuebles/${i.id}`} className="text-sm text-marca">Ver ficha publicada</Link>
      </div>
      <FormInmueble inmueble={i} />
    </div>
  );
}
