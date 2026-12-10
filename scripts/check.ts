// Chequeo rápido de la lógica de búsqueda contra la base de demo: npm run check
import assert from "node:assert/strict";
import { buscarInmuebles, cercanos, distanciaKm, leerFiltros, obtenerInmueble } from "../src/lib/inmuebles";
import { validarContacto } from "../src/lib/contacto";
import { destinoSeguro } from "../src/lib/seguridad";

const conPileta = buscarInmuebles(leerFiltros({ car: "pileta", operacion: "venta" }));
assert.ok(conPileta.length > 0, "hay casas en venta con pileta en el seed");
for (const i of conPileta) {
  assert.equal(i.operacion, "venta");
  assert.ok(obtenerInmueble(i.id)!.caracteristicas.includes("pileta"));
}

const patioYPileta = buscarInmuebles(leerFiltros({ car: ["patio", "pileta"] }));
for (const i of patioYPileta) {
  const c = obtenerInmueble(i.id)!.caracteristicas;
  assert.ok(c.includes("patio") && c.includes("pileta"), "las características se combinan con Y");
}

for (const i of buscarInmuebles(leerFiltros({ dormitorios: "3" }))) assert.ok(i.dormitorios! >= 3);
for (const i of buscarInmuebles(leerFiltros({ precio_max: "200000", moneda: "USD" }))) assert.ok(i.moneda === "USD" && i.precio <= 200000);
assert.ok(buscarInmuebles(leerFiltros({})).every((i) => i.estado === "activa"), "el público solo ve publicadas");

// Filtro por rectángulo del mapa (CABA aprox.): todo cae adentro.
const caba = buscarInmuebles(leerFiltros({ zona: "-34.71,-58.54,-34.52,-58.33" }));
assert.ok(caba.length > 0 && caba.every((i) => i.lat! > -34.71 && i.lat! < -34.52 && i.lng! > -58.54 && i.lng! < -58.33));

// Cercanos: dentro del radio y ordenados por distancia.
const cerca = cercanos(-34.5875, -58.43, 12);
assert.ok(cerca.length > 0);
assert.ok(cerca.every((i, n) => i.distancia <= 12 && (n === 0 || cerca[n - 1].distancia <= i.distancia)));
assert.ok(Math.abs(distanciaKm(-34.6037, -58.3816, -31.4201, -64.1888) - 646) < 10, "Buenos Aires–Córdoba ≈ 646 km");
assert.ok(buscarInmuebles(leerFiltros({ operacion: "alquiler", moneda: "USD" })).length > 0, "la moneda sola no filtra");

// Datos de contacto: WhatsApp a dígitos, redes a enlace, nada de javascript: ni dominios ajenos.
const ok = validarContacto({ whatsapp: "+54 9 11 5555-0101", instagram: "@inmo.demo", facebook: "https://www.facebook.com/inmodemo" });
assert.ok("contacto" in ok);
assert.equal(ok.contacto.whatsapp, "5491155550101");
assert.equal(ok.contacto.instagram, "https://www.instagram.com/inmo.demo");
assert.ok("error" in validarContacto({ whatsapp: "123" }));
assert.ok("error" in validarContacto({ instagram: "javascript:alert(1)" }));
assert.ok("error" in validarContacto({ facebook: "https://evil.com/facebook.com" }));
assert.ok("error" in validarContacto({ email: "no-es-mail" }));

// "Volver a" después de ingresar: solo rutas internas.
assert.equal(destinoSeguro("/inmuebles/9"), "/inmuebles/9");
assert.equal(destinoSeguro("/buscar?operacion=venta"), "/buscar?operacion=venta");
for (const malo of ["//evil.com", "/\\evil.com", "https://evil.com", "javascript:alert(1)", "evil.com", "/%5Cevil.com\\x"])
  assert.equal(destinoSeguro(malo), null, malo);

console.log("ok: búsqueda, filtros, cercanía, contacto y redirecciones");
