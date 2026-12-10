import Link from "next/link";
import { requerirRol } from "@/lib/auth";
import { leerContacto } from "@/lib/contacto";
import { FormContacto } from "@/components/FormContacto";

export const metadata = { title: "Datos de contacto" };

export default async function Page() {
  await requerirRol("admin", "/admin/contacto");
  return (
    <div className="rounded-md border border-linea bg-white p-6 space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold">Datos de contacto</h1>
          <p className="text-sm text-gris mt-0.5">Se muestran en la página de contacto, al pie del portal y en la burbuja de WhatsApp.</p>
        </div>
        <Link href="/contacto" className="text-sm text-marca">Ver página de contacto</Link>
      </div>
      <FormContacto c={leerContacto()} />
    </div>
  );
}
