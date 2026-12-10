import { FormInmueble } from "@/components/FormInmueble";
import { requerirRol } from "@/lib/auth";

export const metadata = { title: "Publicar inmueble" };

export default async function Page() {
  await requerirRol("admin", "/admin/inmuebles/nuevo");
  return (
    <div className="rounded-md border border-linea bg-white p-6">
      <h1 className="text-2xl font-semibold mb-8">Publicar inmueble</h1>
      <FormInmueble />
    </div>
  );
}
