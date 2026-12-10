// Prueba de punta a punta contra el servidor en marcha: npm run e2e  (BASE_URL=http://localhost:3020 por defecto)
// Recorre el sitio como visitante, cliente y gestor: permisos, redirecciones, APIs y encabezados de seguridad.
// Crea sesiones de prueba en la base y al terminar borra todo lo que generó.
import { createHash, randomBytes } from "node:crypto";
import { db } from "../src/lib/db";

const BASE = process.env.BASE_URL ?? "http://localhost:3020";
const hash = (t: string) => createHash("sha256").update(t).digest("hex");
const uno = <T,>(sql: string, ...a: (string | number)[]) => db.prepare(sql).get(...a) as T;

// ---------- preparación ----------
const tokens: string[] = [];
function sesion(email: string, vence = "+1 hour") {
  const { id } = uno<{ id: number }>("SELECT id FROM usuarios WHERE email = ?", email);
  const token = randomBytes(32).toString("base64url");
  db.prepare("INSERT INTO sesiones (token, usuario_id, vence) VALUES (?, ?, datetime('now', ?))").run(hash(token), id, vence);
  tokens.push(token);
  return token;
}
const ADMIN = sesion("admin@inmodemo.test");
const CLIENTE = sesion("cliente@inmodemo.test");
const VENCIDA = sesion("admin@inmodemo.test", "-1 minute");
const martin = uno<{ id: number }>("SELECT id FROM usuarios WHERE email = 'cliente@inmodemo.test'").id;
const maxVisita = uno<{ m: number }>("SELECT COALESCE(MAX(id), 0) AS m FROM visitas").m;
const maxBusqueda = uno<{ m: number }>("SELECT COALESCE(MAX(id), 0) AS m FROM busquedas").m;
const pausable = uno<{ id: number; estado: string }>("SELECT id, estado FROM inmuebles WHERE estado = 'activa' ORDER BY id LIMIT 1");

type Opciones = { token?: string; metodo?: string; cuerpo?: string; tipo?: string; headers?: Record<string, string> };
async function pedir(ruta: string, o: Opciones = {}) {
  const r = await fetch(BASE + ruta, {
    method: o.metodo ?? "GET",
    redirect: "manual",
    body: o.cuerpo,
    headers: { ...(o.token ? { cookie: `inmodemo_sesion=${o.token}` } : {}), ...(o.tipo ? { "content-type": o.tipo } : {}), ...o.headers },
  });
  return { status: r.status, destino: r.headers.get("location") ?? "", headers: r.headers, texto: await r.text() };
}

// ---------- casos ----------
const fallas: string[] = [];
let total = 0;
async function caso(nombre: string, fn: () => Promise<void>) {
  total++;
  try {
    await fn();
    console.log(`  ok   ${nombre}`);
  } catch (e) {
    fallas.push(nombre);
    console.log(`  FALLA ${nombre}\n        ${(e as Error).message}`);
  }
}
function esperar(cond: unknown, msj: string): asserts cond {
  if (!cond) throw new Error(msj);
}
const redirigeA = (r: { status: number; destino: string }, prefijo: string) =>
  esperar([303, 307, 308].includes(r.status) && r.destino.startsWith(prefijo), `esperaba redirección a ${prefijo}, vino ${r.status} ${r.destino}`);

const PUBLICAS = ["/", "/buscar", "/buscar?operacion=venta&car=pileta", `/inmuebles/${pausable.id}`, "/contacto", "/ingresar", "/registro"];
const DEL_GESTOR = ["/admin", "/admin?dias=365", "/admin/busquedas", "/admin/busquedas?dias=30", "/admin/inmuebles", "/admin/inmuebles?orden=visitas", "/admin/inmuebles/nuevo", `/admin/inmuebles/${pausable.id}`, "/admin/mensajes", "/admin/contacto"];
const DEL_CLIENTE = ["/cliente", "/cliente/mensajes"];

async function main() {
  console.log(`Probando ${BASE}\n\nVisitante`);
  for (const r of PUBLICAS) await caso(`${r} responde 200`, async () => esperar((await pedir(r)).status === 200, "no respondió 200"));
  for (const r of [...DEL_GESTOR, ...DEL_CLIENTE])
    await caso(`${r} pide ingresar`, async () => redirigeA(await pedir(r), "/ingresar?next="));

  await caso("una página del panel pedida sin su layout (RSC) no filtra datos", async () => {
    const arbol = encodeURIComponent(JSON.stringify(["", { children: ["admin", { children: ["busquedas", { children: ["__PAGE__", {}] }] }] }, null, null, true]));
    const r = await pedir("/admin/busquedas", { headers: { RSC: "1", "Next-Router-State-Tree": arbol } });
    esperar(!r.texto.includes("Presupuesto típico") && !r.texto.includes("Búsquedas sin resultados"), "el payload trae datos del panel");
  });
  await caso("/inmuebles inexistente da 404", async () => esperar((await pedir("/inmuebles/999999")).status === 404, "no dio 404"));
  await caso("ruta desconocida da 404 en español", async () => {
    const r = await pedir("/no-existe");
    esperar(r.status === 404 && r.texto.includes("No encontramos"), `status ${r.status}`);
  });
  await caso("inmueble pausado no se ve", async () => {
    db.prepare("UPDATE inmuebles SET estado = 'pausada' WHERE id = ?").run(pausable.id);
    try {
      esperar((await pedir(`/inmuebles/${pausable.id}`)).status === 404, "el visitante lo ve");
      esperar((await pedir(`/inmuebles/${pausable.id}`, { token: ADMIN })).status === 200, "el gestor no lo ve");
    } finally {
      db.prepare("UPDATE inmuebles SET estado = ? WHERE id = ?").run(pausable.estado, pausable.id);
    }
  });
  await caso("cookie inventada no da acceso", async () => redirigeA(await pedir("/admin", { token: "x".repeat(43) }), "/ingresar"));
  await caso("cookie con formato viejo no da acceso", async () => redirigeA(await pedir("/admin", { token: "1.abc" }), "/ingresar"));
  await caso("sesión vencida no da acceso", async () => redirigeA(await pedir("/admin", { token: VENCIDA }), "/ingresar"));
  await caso("la base guarda el hash del token, no el token", async () => {
    esperar(!uno("SELECT 1 FROM sesiones WHERE token = ?", ADMIN), "token en texto plano");
    esperar(uno("SELECT 1 FROM sesiones WHERE token = ?", hash(ADMIN)), "falta el hash");
  });

  await caso("API mensajes sin sesión da 401", async () => esperar((await pedir("/api/mensajes")).status === 401, "no dio 401"));
  await caso("API visitas rechaza envíos que no son JSON (otro sitio)", async () =>
    esperar((await pedir("/api/visitas", { metodo: "POST", cuerpo: '{"id":1}', tipo: "text/plain" })).status === 415, "no dio 415"));
  await caso("API visitas valida el id", async () =>
    esperar((await pedir("/api/visitas", { metodo: "POST", cuerpo: '{"id":"1 OR 1=1"}', tipo: "application/json" })).status === 400, "no dio 400"));
  await caso("API visitas registra una visita anónima", async () => {
    const antes = uno<{ n: number }>("SELECT COUNT(*) AS n FROM visitas").n;
    esperar((await pedir("/api/visitas", { metodo: "POST", cuerpo: JSON.stringify({ id: pausable.id }), tipo: "application/json" })).status === 204, "no dio 204");
    esperar(uno<{ n: number }>("SELECT COUNT(*) AS n FROM visitas").n === antes + 1, "no sumó la visita");
  });
  await caso("API búsquedas valida y calcula resultados en el servidor", async () => {
    esperar((await pedir("/api/busquedas", { metodo: "POST", cuerpo: '{"q":5}', tipo: "application/json" })).status === 400, "aceptó q numérico");
    esperar((await pedir("/api/busquedas", { metodo: "POST", cuerpo: '{"q":"operacion=venta"}', tipo: "text/plain" })).status === 415, "aceptó text/plain");
    const r = await pedir("/api/busquedas", { metodo: "POST", cuerpo: JSON.stringify({ q: "operacion=venta&orden=;DROP TABLE x" }), tipo: "application/json" });
    esperar(r.status === 204, `status ${r.status}`);
    const b = uno<{ resultados: number; clave: string }>("SELECT resultados, clave FROM busquedas ORDER BY id DESC LIMIT 1");
    const real = uno<{ n: number }>("SELECT COUNT(*) AS n FROM inmuebles WHERE estado = 'activa' AND operacion = 'venta'").n;
    esperar(b.resultados === real && b.clave === "operacion=venta", `guardó ${JSON.stringify(b)}, esperaba ${real}`);
  });
  await caso("fotos: no se puede salir de la carpeta", async () => {
    for (const r of ["/api/fotos/..%2F..%2Fdata%2Finmodemo.db", "/api/fotos/..%5Cinmodemo.db", "/api/fotos/abc.jpg"])
      esperar((await pedir(r)).status === 404, `${r} no dio 404`);
  });
  await caso("encabezados de seguridad", async () => {
    const r = await pedir("/");
    esperar(r.headers.get("x-frame-options") === "DENY", "falta X-Frame-Options");
    esperar(r.headers.get("x-content-type-options") === "nosniff", "falta nosniff");
    esperar(r.headers.get("content-security-policy")?.includes("frame-ancestors 'none'"), "falta frame-ancestors");
    esperar(!r.headers.get("x-powered-by"), "expone X-Powered-By");
  });

  console.log("\nCliente");
  for (const r of DEL_CLIENTE) await caso(`${r} responde 200`, async () => esperar((await pedir(r, { token: CLIENTE })).status === 200, "no respondió 200"));
  await caso("panel muestra su nombre", async () => esperar((await pedir("/cliente", { token: CLIENTE })).texto.includes("Martín"), "no saluda"));
  for (const r of ["/admin", "/admin/busquedas", "/admin/contacto"])
    await caso(`${r} lo manda a su panel`, async () => redirigeA(await pedir(r, { token: CLIENTE }), "/cliente"));
  await caso("solo lee su propia conversación aunque pida otra", async () => {
    const ajena = uno<{ id: number } | undefined>("SELECT id FROM conversaciones WHERE cliente_id <> ? LIMIT 1", martin);
    esperar(ajena, "no hay otra conversación para probar");
    const r = await pedir(`/api/mensajes?conversacion=${ajena.id}`, { token: CLIENTE });
    const ids = (JSON.parse(r.texto) as { id: number }[]).map((m) => m.id);
    const propios = new Set(
      (db.prepare("SELECT m.id FROM mensajes m JOIN conversaciones c ON c.id = m.conversacion_id WHERE c.cliente_id = ?").all(martin) as { id: number }[]).map((m) => m.id),
    );
    esperar(ids.length > 0 && ids.every((id) => propios.has(id)), "vio mensajes ajenos");
  });
  await caso("su visita queda asociada a su cuenta", async () => {
    await pedir("/api/visitas", { token: CLIENTE, metodo: "POST", cuerpo: JSON.stringify({ id: pausable.id }), tipo: "application/json" });
    esperar(uno<{ usuario_id: number }>("SELECT usuario_id FROM visitas ORDER BY id DESC LIMIT 1").usuario_id === martin, "sin usuario");
  });

  console.log("\nGestor");
  for (const r of ["/", "/buscar", "/cliente", "/ingresar", "/registro"])
    await caso(`${r} lo manda al panel`, async () => redirigeA(await pedir(r, { token: ADMIN }), "/admin"));
  for (const r of DEL_GESTOR) await caso(`${r} responde 200`, async () => esperar((await pedir(r, { token: ADMIN })).status === 200, "no respondió 200"));
  await caso("ve la ficha como vista previa", async () => esperar((await pedir(`/inmuebles/${pausable.id}`, { token: ADMIN })).texto.includes("Vista previa"), "sin aviso"));
  await caso("sus visitas no se cuentan", async () => {
    const antes = uno<{ n: number }>("SELECT COUNT(*) AS n FROM visitas").n;
    await pedir("/api/visitas", { token: ADMIN, metodo: "POST", cuerpo: JSON.stringify({ id: pausable.id }), tipo: "application/json" });
    esperar(uno<{ n: number }>("SELECT COUNT(*) AS n FROM visitas").n === antes, "sumó la visita del gestor");
  });
  await caso("lee cualquier conversación", async () => {
    const c = uno<{ id: number }>("SELECT id FROM conversaciones LIMIT 1");
    const r = await pedir(`/api/mensajes?conversacion=${c.id}`, { token: ADMIN });
    esperar(r.status === 200 && Array.isArray(JSON.parse(r.texto)), `status ${r.status}`);
  });
  await caso("no ve la burbuja de WhatsApp", async () => esperar(!(await pedir("/admin", { token: ADMIN })).texto.includes("Escribinos por WhatsApp"), "la ve"));
}

main()
  .finally(() => {
    for (const t of tokens) db.prepare("DELETE FROM sesiones WHERE token = ?").run(hash(t));
    db.prepare("DELETE FROM visitas WHERE id > ?").run(maxVisita);
    db.prepare("DELETE FROM busquedas WHERE id > ?").run(maxBusqueda);
    console.log(`\n${total - fallas.length} de ${total} pruebas pasaron.`);
    if (fallas.length) process.exitCode = 1;
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
