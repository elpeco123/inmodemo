import { FormIngreso } from "@/components/FormsSesion";
import { gestorAlPanel } from "@/lib/auth";

export const metadata = { title: "Ingresar" };

export default async function Page({ searchParams }: PageProps<"/ingresar">) {
  await gestorAlPanel();
  const { next } = await searchParams;
  return (
    <main className="mx-auto w-full max-w-sm px-4 py-12">
      <h1 className="text-2xl font-semibold mb-1">Ingresar</h1>
      <p className="text-sm text-gris mb-6">Para guardar tu zona y hablar con tu gestor.</p>
      <FormIngreso next={typeof next === "string" ? next : undefined} />
    </main>
  );
}
