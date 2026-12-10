import type { DatabaseSync, SQLInputValue } from "node:sqlite";
import { hashear } from "./password";
import { armarWhere, registrarBusqueda, type Filtros } from "./filtros";

// Datos de demostración: se cargan solos la primera vez que se abre una base vacía.
// Usuarios demo (dominio .test, solo para desarrollo):
//   admin@inmodemo.test   / admin123
//   cliente@inmodemo.test / cliente123

const U = (id: string) => `https://images.unsplash.com/photo-${id}?w=1200&q=70&auto=format&fit=crop`;

const EXT = [
  "1600596542815-ffad4c1539a9", "1600585154340-be6161a56a0c", "1568605114967-8130f3a36994",
  "1570129477492-45c003edd2be", "1512917774080-9991f1c4c750", "1580587771525-78b9dba3b914",
  "1564013799919-ab600027ffc6", "1494526585095-c41746248156", "1605276374104-dee2a0ed3cd6",
  "1613490493576-7fde63acd811", "1600047509807-ba8f99d2cdde", "1583608205776-bfd35f0d9f83",
  "1572120360610-d971b9d7767c", "1598228723793-52759bba239c",
];
const INT = [
  "1502672260266-1c1ef2d93688", "1522708323590-d24dbb6b0267", "1560448204-e02f11c3d0e2",
  "1600607687939-ce8a6c25118c", "1600566753190-17f0baa2a6c3", "1493809842364-78817add7ffb",
  "1484154218962-a197022b5858", "1556912173-3bb406ef7e77", "1586023492125-27b2c045efd7",
  "1505691938895-1758d7feb511", "1554995207-c18c203602cb", "1513694203232-719a280e022f",
  "1600210492486-724fe5c67fb0",
];
const EDIFICIO = "1545324418-cc1a3fa10c00";

type Semilla = { car: string[]; fotos: string[]; dormitorios?: number; banos?: number; [campo: string]: SQLInputValue | string[] | undefined };

// casa: foto de frente + 2 interiores; depto: edificio/interior + interiores.
const fotosCasa = (i: number) => [EXT[i % EXT.length], INT[i % INT.length], INT[(i + 4) % INT.length]];
const fotosDepto = (i: number) => [INT[i % INT.length], INT[(i + 3) % INT.length], EDIFICIO];

const INMUEBLES: Semilla[] = [
  { titulo: "Departamento de 3 ambientes con balcón al frente", operacion: "venta", tipo: "departamento", precio: 185000, moneda: "USD", expensas: 95000, direccion: "Gorriti 4800", barrio: "Palermo", localidad: "CABA", provincia: "Buenos Aires", lat: -34.5875, lng: -58.43, sup_total: 78, sup_cubierta: 72, ambientes: 3, dormitorios: 2, banos: 1, cocheras: 0, antiguedad: 15, disposicion: "Frente", orientacion: "Norte", estado_conservacion: "Muy bueno", apto_credito: 1, destacado: 1, car: ["balcon", "lavadero", "calefaccion", "ascensor"], fotos: fotosDepto(0) },
  { titulo: "Monoambiente a estrenar cerca del subte", operacion: "alquiler", tipo: "departamento", precio: 480000, moneda: "ARS", expensas: 60000, direccion: "Av. Cabildo 2100", barrio: "Belgrano", localidad: "CABA", provincia: "Buenos Aires", lat: -34.5627, lng: -58.4565, sup_total: 34, sup_cubierta: 32, ambientes: 1, dormitorios: 0, banos: 1, cocheras: 0, antiguedad: 0, disposicion: "Contrafrente", estado_conservacion: "A estrenar", car: ["sum", "ascensor", "gimnasio", "aire"], fotos: fotosDepto(1) },
  { titulo: "PH de 4 ambientes con patio y terraza propia", operacion: "venta", tipo: "ph", precio: 210000, moneda: "USD", direccion: "Rosario 700", barrio: "Caballito", localidad: "CABA", provincia: "Buenos Aires", lat: -34.6186, lng: -58.441, sup_total: 140, sup_cubierta: 98, ambientes: 4, dormitorios: 3, banos: 2, cocheras: 0, antiguedad: 60, plantas: 2, estado_conservacion: "Bueno", mascotas: 1, car: ["patio", "terraza", "parrilla", "lavadero"], fotos: fotosDepto(2) },
  { titulo: "Piso de categoría sobre avenida, 2 cocheras", operacion: "venta", tipo: "departamento", precio: 540000, moneda: "USD", expensas: 320000, direccion: "Av. Alvear 1600", barrio: "Recoleta", localidad: "CABA", provincia: "Buenos Aires", lat: -34.5883, lng: -58.3869, sup_total: 210, sup_cubierta: 195, ambientes: 5, dormitorios: 3, banos: 3, toilettes: 1, cocheras: 2, antiguedad: 40, disposicion: "Frente", estado_conservacion: "Excelente", destacado: 1, car: ["seguridad", "ascensor", "calefaccion", "aire", "cochera_cubierta"], fotos: fotosDepto(3) },
  { titulo: "Departamento de 2 ambientes luminoso", operacion: "alquiler", tipo: "departamento", precio: 620000, moneda: "ARS", expensas: 80000, direccion: "Av. Triunvirato 4500", barrio: "Villa Urquiza", localidad: "CABA", provincia: "Buenos Aires", lat: -34.573, lng: -58.487, sup_total: 52, sup_cubierta: 46, ambientes: 2, dormitorios: 1, banos: 1, cocheras: 0, antiguedad: 8, disposicion: "Frente", estado_conservacion: "Muy bueno", mascotas: 1, car: ["balcon", "sum", "parrilla", "ascensor"], fotos: fotosDepto(4) },
  { titulo: "Departamento reciclado de 3 ambientes", operacion: "venta", tipo: "departamento", precio: 128000, moneda: "USD", expensas: 70000, direccion: "Billinghurst 600", barrio: "Almagro", localidad: "CABA", provincia: "Buenos Aires", lat: -34.61, lng: -58.42, sup_total: 65, sup_cubierta: 65, ambientes: 3, dormitorios: 2, banos: 1, cocheras: 0, antiguedad: 50, disposicion: "Interno", estado_conservacion: "Excelente", apto_credito: 1, car: ["lavadero", "calefaccion"], fotos: fotosDepto(5) },
  { titulo: "Semipiso con amenities y vista al río", operacion: "venta", tipo: "departamento", precio: 365000, moneda: "USD", expensas: 210000, direccion: "Av. del Libertador 7800", barrio: "Núñez", localidad: "CABA", provincia: "Buenos Aires", lat: -34.545, lng: -58.463, sup_total: 120, sup_cubierta: 104, ambientes: 4, dormitorios: 3, banos: 2, cocheras: 1, antiguedad: 5, orientacion: "Noreste", estado_conservacion: "Excelente", car: ["pileta", "gimnasio", "sum", "seguridad", "balcon", "ascensor", "cochera_cubierta"], fotos: fotosDepto(6) },
  { titulo: "Local comercial a la calle en zona turística", operacion: "alquiler", tipo: "local", precio: 1400000, moneda: "ARS", direccion: "Defensa 900", barrio: "San Telmo", localidad: "CABA", provincia: "Buenos Aires", lat: -34.6215, lng: -58.3731, sup_total: 85, sup_cubierta: 85, banos: 1, antiguedad: 90, estado_conservacion: "Bueno", apto_profesional: 1, car: ["aire"], fotos: [INT[10], INT[12]] },
  { titulo: "Casa en Olivos con jardín y pileta", operacion: "venta", tipo: "casa", precio: 395000, moneda: "USD", direccion: "Corrientes 1900", barrio: "Olivos", localidad: "Vicente López", provincia: "Buenos Aires", lat: -34.509, lng: -58.489, sup_total: 400, sup_cubierta: 230, ambientes: 5, dormitorios: 4, banos: 3, cocheras: 2, antiguedad: 25, plantas: 2, estado_conservacion: "Muy bueno", destacado: 1, mascotas: 1, car: ["pileta", "jardin", "parrilla", "quincho", "lavadero", "calefaccion"], fotos: fotosCasa(0) },
  { titulo: "Casa estilo colonial en el casco histórico", operacion: "venta", tipo: "casa", precio: 520000, moneda: "USD", direccion: "Chacabuco 400", barrio: "Casco histórico", localidad: "San Isidro", provincia: "Buenos Aires", lat: -34.472, lng: -58.513, sup_total: 600, sup_cubierta: 320, ambientes: 6, dormitorios: 4, banos: 4, cocheras: 2, antiguedad: 70, plantas: 2, estado_conservacion: "Bueno", car: ["pileta", "jardin", "patio", "parrilla", "lavadero"], fotos: fotosCasa(1) },
  { titulo: "Casa en barrio cerrado con salida a la laguna", operacion: "venta", tipo: "casa", precio: 690000, moneda: "USD", expensas: 250000, direccion: "Barrio Los Lagos, lote 210", barrio: "Nordelta", localidad: "Tigre", provincia: "Buenos Aires", lat: -34.403, lng: -58.644, sup_total: 850, sup_cubierta: 340, ambientes: 6, dormitorios: 4, banos: 4, toilettes: 1, cocheras: 2, antiguedad: 6, plantas: 2, estado_conservacion: "Excelente", destacado: 1, car: ["pileta", "jardin", "seguridad", "parrilla", "quincho", "aire", "calefaccion"], fotos: fotosCasa(4) },
  { titulo: "Casa quinta para alquiler anual", operacion: "alquiler", tipo: "casa", precio: 1800000, moneda: "ARS", direccion: "Los Jacarandaes 300", barrio: "Pilar centro", localidad: "Pilar", provincia: "Buenos Aires", lat: -34.4587, lng: -58.914, sup_total: 1500, sup_cubierta: 180, ambientes: 4, dormitorios: 3, banos: 2, cocheras: 2, antiguedad: 20, estado_conservacion: "Muy bueno", mascotas: 1, car: ["pileta", "jardin", "parrilla", "quincho"], fotos: fotosCasa(5) },
  { titulo: "Casa de 3 dormitorios con patio", operacion: "venta", tipo: "casa", precio: 165000, moneda: "USD", direccion: "Belgrano 300", barrio: "Ramos Mejía", localidad: "La Matanza", provincia: "Buenos Aires", lat: -34.64, lng: -58.565, sup_total: 250, sup_cubierta: 150, ambientes: 4, dormitorios: 3, banos: 2, cocheras: 1, antiguedad: 35, estado_conservacion: "Bueno", apto_credito: 1, car: ["patio", "parrilla", "lavadero"], fotos: fotosCasa(2) },
  { titulo: "Chalet con parque arbolado", operacion: "venta", tipo: "casa", precio: 240000, moneda: "USD", direccion: "Somellera 1200", barrio: "Adrogué", localidad: "Almirante Brown", provincia: "Buenos Aires", lat: -34.8, lng: -58.39, sup_total: 700, sup_cubierta: 210, ambientes: 5, dormitorios: 3, banos: 2, cocheras: 2, antiguedad: 45, plantas: 2, estado_conservacion: "Muy bueno", car: ["jardin", "pileta", "parrilla"], fotos: fotosCasa(3) },
  { titulo: "Departamento de 2 dormitorios cerca de Plaza Moreno", operacion: "alquiler", tipo: "departamento", precio: 520000, moneda: "ARS", expensas: 55000, direccion: "Calle 12 nº 800", barrio: "Centro", localidad: "La Plata", provincia: "Buenos Aires", lat: -34.9214, lng: -57.9545, sup_total: 70, sup_cubierta: 66, ambientes: 3, dormitorios: 2, banos: 1, antiguedad: 20, estado_conservacion: "Bueno", car: ["balcon", "lavadero", "ascensor"], fotos: fotosDepto(7) },
  { titulo: "Departamento frente al río con cochera", operacion: "venta", tipo: "departamento", precio: 175000, moneda: "USD", expensas: 85000, direccion: "Av. Belgrano 600", barrio: "Centro", localidad: "Rosario", provincia: "Santa Fe", lat: -32.9468, lng: -60.6393, sup_total: 82, sup_cubierta: 75, ambientes: 3, dormitorios: 2, banos: 2, cocheras: 1, antiguedad: 10, orientacion: "Este", estado_conservacion: "Excelente", car: ["balcon", "pileta", "sum", "ascensor", "cochera_cubierta"], fotos: fotosDepto(8) },
  { titulo: "Casa en Fisherton con quincho", operacion: "venta", tipo: "casa", precio: 280000, moneda: "USD", direccion: "Wilde 700", barrio: "Fisherton", localidad: "Rosario", provincia: "Santa Fe", lat: -32.927, lng: -60.728, sup_total: 520, sup_cubierta: 240, ambientes: 5, dormitorios: 3, banos: 3, cocheras: 2, antiguedad: 18, plantas: 2, estado_conservacion: "Muy bueno", mascotas: 1, car: ["pileta", "jardin", "quincho", "parrilla", "aire"], fotos: fotosCasa(6) },
  { titulo: "Departamento de 1 dormitorio para estudiantes", operacion: "alquiler", tipo: "departamento", precio: 390000, moneda: "ARS", expensas: 45000, direccion: "Obispo Trejo 900", barrio: "Nueva Córdoba", localidad: "Córdoba", provincia: "Córdoba", lat: -31.425, lng: -64.188, sup_total: 42, sup_cubierta: 38, ambientes: 2, dormitorios: 1, banos: 1, antiguedad: 12, estado_conservacion: "Bueno", car: ["balcon", "sum", "ascensor", "lavadero"], fotos: fotosDepto(9) },
  { titulo: "Casa con vista a las sierras", operacion: "venta", tipo: "casa", precio: 310000, moneda: "USD", direccion: "Av. Rafael Núñez 5600", barrio: "Cerro de las Rosas", localidad: "Córdoba", provincia: "Córdoba", lat: -31.372, lng: -64.238, sup_total: 480, sup_cubierta: 260, ambientes: 5, dormitorios: 4, banos: 3, cocheras: 2, antiguedad: 22, plantas: 2, estado_conservacion: "Muy bueno", car: ["pileta", "jardin", "parrilla", "calefaccion", "terraza"], fotos: fotosCasa(7) },
  { titulo: "Cabaña cerca del lago San Roque", operacion: "alquiler", tipo: "casa", precio: 850000, moneda: "ARS", direccion: "Los Talas 150", barrio: "Playas de Oro", localidad: "Villa Carlos Paz", provincia: "Córdoba", lat: -31.4241, lng: -64.4978, sup_total: 600, sup_cubierta: 110, ambientes: 3, dormitorios: 2, banos: 1, cocheras: 1, antiguedad: 15, estado_conservacion: "Bueno", mascotas: 1, car: ["pileta", "jardin", "parrilla", "amoblado"], fotos: fotosCasa(8) },
  { titulo: "Casa a una cuadra de la costanera", operacion: "venta", tipo: "casa", precio: 135000, moneda: "USD", direccion: "Laprida 400", barrio: "Parque Urquiza", localidad: "Paraná", provincia: "Entre Ríos", lat: -31.7413, lng: -60.5115, sup_total: 300, sup_cubierta: 160, ambientes: 4, dormitorios: 3, banos: 2, cocheras: 1, antiguedad: 30, estado_conservacion: "Bueno", apto_credito: 1, car: ["patio", "parrilla", "lavadero"], fotos: fotosCasa(9) },
  { titulo: "Terreno de 600 m² en zona residencial", operacion: "venta", tipo: "terreno", precio: 38000, moneda: "USD", direccion: "Ruta 14 km 132, loteo Los Álamos", barrio: "Los Álamos", localidad: "Concepción del Uruguay", provincia: "Entre Ríos", lat: -32.4846, lng: -58.237, sup_total: 600, car: [], fotos: [EXT[13]] },
  { titulo: "Casa con pileta cerca del corsódromo", operacion: "alquiler", tipo: "casa", precio: 950000, moneda: "ARS", direccion: "Urquiza 1500", barrio: "Centro", localidad: "Gualeguaychú", provincia: "Entre Ríos", lat: -33.0094, lng: -58.5172, sup_total: 350, sup_cubierta: 140, ambientes: 4, dormitorios: 3, banos: 2, cocheras: 1, antiguedad: 12, estado_conservacion: "Muy bueno", car: ["pileta", "patio", "parrilla", "aire"], fotos: fotosCasa(10) },
  { titulo: "Departamento a metros de la playa", operacion: "venta", tipo: "departamento", precio: 98000, moneda: "USD", expensas: 50000, direccion: "Güemes 2600", barrio: "Los Troncos", localidad: "Mar del Plata", provincia: "Buenos Aires", lat: -38.0055, lng: -57.5426, sup_total: 55, sup_cubierta: 50, ambientes: 2, dormitorios: 1, banos: 1, antiguedad: 25, disposicion: "Frente", estado_conservacion: "Bueno", apto_credito: 1, car: ["balcon", "calefaccion", "ascensor"], fotos: fotosDepto(10) },
  { titulo: "Oficina en planta libre con 2 cocheras", operacion: "alquiler", tipo: "oficina", precio: 2200000, moneda: "ARS", expensas: 180000, direccion: "Av. Corrientes 800", barrio: "San Nicolás", localidad: "CABA", provincia: "Buenos Aires", lat: -34.6037, lng: -58.3786, sup_total: 140, sup_cubierta: 140, ambientes: 1, banos: 2, cocheras: 2, antiguedad: 30, apto_profesional: 1, car: ["aire", "seguridad", "ascensor", "cochera_cubierta"], fotos: [INT[11], INT[3]], estado: "reservada" },
];

const DESCRIPCION = (s: Semilla) =>
  `${s.titulo}. Ubicado en ${s.barrio ?? s.localidad}, ${s.localidad}.` +
  (s.dormitorios ? ` Cuenta con ${s.dormitorios} dormitorio${s.dormitorios === 1 ? "" : "s"} y ${s.banos} baño${s.banos === 1 ? "" : "s"}.` : "") +
  (s.car.length ? " Ideal para quienes buscan comodidad y buena ubicación." : "") +
  "\n\nConsultá por visitas de lunes a sábados. Documentación al día.";

const fecha = (diasAtras: number) => new Date(Date.now() - diasAtras * 864e5).toISOString().replace("T", " ").slice(0, 19);

// Generador pseudoaleatorio con semilla (mulberry32): el historial demo sale igual cada vez.
function azar(semilla: number) {
  return () => {
    semilla = (semilla + 0x6d2b79f5) | 0;
    let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CLIENTES_DEMO = [
  "Sofía Romero", "Lucas Fernández", "Valentina López", "Mateo Díaz", "Camila Torres", "Joaquín Álvarez", "Martina Ruiz",
  "Tomás Benítez", "Florencia Castro", "Nicolás Herrera", "Julieta Medina", "Santiago Rojas", "Agustina Molina", "Facundo Sosa",
];
const CONSULTAS_DEMO = [
  (t: string) => `Hola, me interesa "${t}". ¿Sigue disponible?`,
  (t: string) => `Buenas, ¿se puede visitar "${t}" esta semana?`,
  (t: string) => `Hola, consulto por "${t}". ¿Aceptan mascotas?`,
  (t: string) => `¿El precio de "${t}" es negociable?`,
];
const RESPUESTAS_DEMO = [
  "Hola, sí, sigue disponible. ¿Qué día te queda cómodo para verla?",
  "Hola, te paso los horarios de visita: martes y jueves de 10 a 13.",
  "Gracias por escribir. Te llamo hoy para coordinar.",
];

export function sembrar(db: DatabaseSync) {
  const insUsuario = db.prepare(
    "INSERT INTO usuarios (nombre, email, telefono, hash, rol, zona_nombre, zona_lat, zona_lng, zona_radio_km, creado) VALUES (?,?,?,?,?,?,?,?,?,?)",
  );
  const admin = insUsuario.run("Laura Méndez", "admin@inmodemo.test", "11 5555-0101", hashear("admin123"), "admin", null, null, null, 10, fecha(400));
  const cliente = insUsuario.run("Martín Gómez", "cliente@inmodemo.test", "11 5555-0202", hashear("cliente123"), "cliente", "Palermo, CABA", -34.5875, -58.43, 12, fecha(20));
  const adminId = Number(admin.lastInsertRowid);

  const insFoto = db.prepare("INSERT INTO inmueble_fotos (inmueble_id, ruta, orden) VALUES (?,?,?)");
  const insCar = db.prepare("INSERT INTO inmueble_caracteristicas (inmueble_id, clave) VALUES (?,?)");
  type Sembrado = { id: number; s: Semilla; desde: number; hasta: number };
  const sembrados: Sembrado[] = [];
  function insertar(s: Semilla, creadoDias: number, cierreDias: number | null) {
    const { car, fotos, ...resto } = s;
    const campos = { ...(resto as Record<string, SQLInputValue>), descripcion: DESCRIPCION(s), creado: fecha(creadoDias) };
    if (cierreDias !== null) Object.assign(campos, { estado: "cerrada", destacado: 0, cerrado_en: fecha(cierreDias) });
    const cols = Object.keys(campos);
    const r = db
      .prepare(`INSERT INTO inmuebles (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`)
      .run(...cols.map((c) => campos[c as keyof typeof campos]));
    const id = Number(r.lastInsertRowid);
    fotos.forEach((f, i) => insFoto.run(id, U(f), i));
    car.forEach((c) => insCar.run(id, c));
    sembrados.push({ id, s, desde: creadoDias, hasta: cierreDias ?? 0 });
    return id;
  }

  // Publicados hoy: escalonados en los últimos meses para que "recientes" tenga sentido.
  const ids = INMUEBLES.map((s, n) => insertar(s, 2 + n * 5, null));

  const r = azar(42);
  const entre = (a: number, b: number) => a + Math.floor(r() * (b - a + 1));
  const elegir = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)];

  // Historial: inmuebles ya vendidos o alquilados en el último año. Más cierres donde hay más demanda.
  const pesos = INMUEBLES.flatMap((s, i) =>
    s.localidad === "CABA" ? [i, i, i] : ["Vicente López", "Rosario", "Córdoba", "San Isidro", "Tigre"].includes(s.localidad as string) ? [i, i] : [i],
  );
  for (let k = 0; k < 36; k++) {
    const base = INMUEBLES[elegir(pesos)];
    const cierre = entre(2, 360);
    const duracion = base.operacion === "alquiler" ? entre(7, 60) : entre(30, 210);
    insertar(
      {
        ...base,
        direccion: (base.direccion as string).replace(/\d+/, (m) => String(Number(m) + entre(1, 40) * 10)),
        precio: Math.round(((base.precio as number) * (0.85 + r() * 0.3)) / 1000) * 1000,
        lat: (base.lat as number) + (r() - 0.5) * 0.02,
        lng: (base.lng as number) + (r() - 0.5) * 0.02,
      },
      cierre + duracion,
      cierre,
    );
  }

  // Clientes demo (no pueden ingresar: contraseña desconocida).
  const hashDemo = hashear(String(r()));
  const clientes = CLIENTES_DEMO.map((nombre) => {
    const email = nombre.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(" ", ".") + "@demo.test";
    return Number(insUsuario.run(nombre, email, null, hashDemo, "cliente", null, null, null, 10, fecha(entre(30, 380))).lastInsertRowid);
  });

  // Visitas a las fichas y consultas que generaron.
  const insVisita = db.prepare("INSERT INTO visitas (inmueble_id, creado) VALUES (?, ?)");
  type Evento = { dias: number; cliente: number; texto: string; inmueble: number | null; gestor: boolean };
  const eventos: Evento[] = [];
  for (const { id, s, desde, hasta } of sembrados) {
    const factorTipo = ({ departamento: 1.3, casa: 1, ph: 1.1, terreno: 0.4, local: 0.5, oficina: 0.5 } as Record<string, number>)[s.tipo as string] ?? 1;
    const porDia = (s.operacion === "alquiler" ? 2.2 : 1.4) * factorTipo * (s.localidad === "CABA" ? 1.4 : 1) * (0.5 + r());
    for (let d = Math.min(desde, 365); d > hasta; d--) {
      const n = Math.floor(porDia + r());
      for (let v = 0; v < n; v++) {
        const dias = d - r();
        insVisita.run(id, fecha(dias));
        if (r() < (s.operacion === "alquiler" ? 0.05 : 0.035)) {
          const c = elegir(clientes);
          eventos.push({ dias, cliente: c, texto: elegir(CONSULTAS_DEMO)(s.titulo as string), inmueble: id, gestor: false });
          if (r() < 0.75) eventos.push({ dias: dias - r() * 0.2, cliente: c, texto: elegir(RESPUESTAS_DEMO), inmueble: null, gestor: true });
        }
      }
    }
  }

  // Mensajes en orden cronológico (el chat ordena por id).
  const insConv = db.prepare("INSERT INTO conversaciones (cliente_id) VALUES (?)");
  const insMsgFecha = db.prepare("INSERT INTO mensajes (conversacion_id, autor_id, texto, inmueble_id, creado) VALUES (?,?,?,?,?)");
  const convs = new Map<number, { id: number; ultimo: Evento }>();
  for (const e of eventos.filter((e) => e.dias > 0).sort((a, b) => b.dias - a.dias)) {
    let conv = convs.get(e.cliente);
    if (!conv) convs.set(e.cliente, (conv = { id: Number(insConv.run(e.cliente).lastInsertRowid), ultimo: e }));
    insMsgFecha.run(conv.id, e.gestor ? adminId : e.cliente, e.texto, e.inmueble, fecha(e.dias));
    conv.ultimo = e;
  }
  const actConv = db.prepare("UPDATE conversaciones SET actualizado = ?, no_leidos_admin = ? WHERE id = ?");
  for (const { id, ultimo } of convs.values()) actConv.run(fecha(ultimo.dias), ultimo.gestor ? 0 : 1, id);

  const conv = db.prepare("INSERT INTO conversaciones (cliente_id, no_leidos_admin, no_leidos_cliente) VALUES (?, 0, 1)").run(cliente.lastInsertRowid);
  const insMsg = db.prepare("INSERT INTO mensajes (conversacion_id, autor_id, texto, inmueble_id) VALUES (?,?,?,?)");
  insMsg.run(conv.lastInsertRowid, cliente.lastInsertRowid, "Hola, busco algo para comprar en Palermo o alrededores, 3 ambientes, que acepte crédito. Presupuesto hasta USD 200.000.", null);
  insMsg.run(conv.lastInsertRowid, adminId, "Hola Martín, te paso uno que encaja: 3 ambientes, apto crédito y con balcón. Si querés coordinamos una visita.", ids[0]);

  // Las estadísticas avisan que el historial es de demostración.
  db.prepare("INSERT INTO meta (clave, valor) VALUES ('historial_demo', '1')").run();
}

/**
 * Búsquedas de demostración del último año. Corre una vez en bases de demo sin búsquedas
 * (también en bases sembradas antes de que existiera el registro de búsquedas).
 * Incluye zonas sin oferta para que aparezcan búsquedas sin resultados.
 */
export function sembrarBusquedas(db: DatabaseSync) {
  const r = azar(7);
  const pesado = <T,>(opciones: [T, number][]) => {
    let x = r() * opciones.reduce((s, [, p]) => s + p, 0);
    for (const [v, p] of opciones) if ((x -= p) < 0) return v;
    return opciones[0][0];
  };
  const clientes = (db.prepare("SELECT id FROM usuarios WHERE rol = 'cliente'").all() as { id: number }[]).map((u) => u.id);
  const ZONAS: [string | null, number][] = [
    [null, 30], ["CABA", 28], ["Vicente López", 6], ["San Isidro", 5], ["Tigre", 5], ["Rosario", 8], ["Córdoba", 7],
    ["La Plata", 5], ["Mar del Plata", 5], ["Pilar", 3], ["Paraná", 2], ["Villa Carlos Paz", 3],
    // Sin inmuebles publicados: demanda que hoy no se cubre.
    ["Mendoza", 4], ["Bahía Blanca", 2], ["Neuquén", 2], ["Salta", 1],
  ];
  const CABA: Filtros["zona"] = [-34.71, -58.54, -34.52, -58.33];
  const publicados = (db.prepare("SELECT id, operacion, tipo, localidad, dormitorios FROM inmuebles WHERE estado = 'activa'").all() as {
    id: number; operacion: string; tipo: string; localidad: string; dormitorios: number | null;
  }[]).map((i) => ({ ...i, car: (db.prepare("SELECT clave FROM inmueble_caracteristicas WHERE inmueble_id = ?").all(i.id) as { clave: string }[]).map((c) => c.clave) }));

  for (let k = 0; k < 1800; k++) {
    const operacion = pesado<string | undefined>([["venta", 45], ["alquiler", 45], [undefined, 10]]);
    const tipo = pesado<string | undefined>([["departamento", 40], ["casa", 30], ["ph", 6], ["terreno", 2], ["local", 1], ["oficina", 1], [undefined, 35]]);
    const zonaMapa = r() < 0.1;
    const car = (
      [
        ["pileta", tipo === "casa" ? 0.4 : 0.12], ["patio", 0.18], ["cochera_cubierta", 0.15], ["parrilla", 0.12], ["balcon", tipo === "departamento" ? 0.2 : 0.05],
        ["jardin", 0.08], ["aire", 0.06], ["seguridad", 0.05], ["amoblado", operacion === "alquiler" ? 0.08 : 0.01], ["terraza", 0.05], ["sum", 0.03],
      ] as [string, number][]
    ).flatMap(([c, p]) => (r() < p * 0.6 ? [c] : []));
    const conPrecio = r() < 0.25;
    // La mayoría busca algo parecido a lo que hay publicado; el resto, cualquier combinación.
    const base = r() < 0.6 && publicados.length ? publicados[Math.floor(r() * publicados.length)] : null;
    const f: Filtros = base
      ? {
          operacion: base.operacion,
          tipo: r() < 0.7 ? base.tipo : undefined,
          localidad: r() < 0.7 ? base.localidad : undefined,
          dormitorios: base.dormitorios && r() < 0.5 ? Math.max(1, base.dormitorios - Math.floor(r() * 2)) : undefined,
          car: base.car.filter(() => r() < 0.25),
          orden: "recientes",
        }
      : {
      operacion,
      tipo,
      localidad: zonaMapa ? undefined : (pesado(ZONAS) ?? undefined),
      zona: zonaMapa ? CABA : undefined,
      dormitorios: tipo === "terreno" || tipo === "local" || tipo === "oficina" ? undefined : pesado<number | undefined>([[undefined, 50], [1, 12], [2, 20], [3, 15], [4, 3]]),
      car,
      moneda: operacion === "alquiler" ? "ARS" : "USD",
      precioMax: !conPrecio ? undefined : operacion === "alquiler" ? (6 + Math.floor(r() * 25)) * 50000 : (8 + Math.floor(r() * 33)) * 10000,
      orden: "recientes",
    };
    // Como una persona real: si no encontró nada, casi siempre afloja filtros y vuelve a buscar (se registran las dos).
    const contar = () => {
      const w = armarWhere(f);
      return (db.prepare(`SELECT COUNT(*) AS n FROM inmuebles i ${w.sql}`).get(...w.args) as { n: number }).n;
    };
    // Más búsquedas en los meses recientes.
    const dias = 365 * r() ** 1.3;
    const usuario = r() < 0.3 && clientes.length ? clientes[Math.floor(r() * clientes.length)] : null;
    registrarBusqueda(db, f, usuario, fecha(dias));
    if (!contar() && r() < 0.8) {
      Object.assign(f, { car: [], dormitorios: undefined, precioMax: undefined });
      if (!contar()) f.tipo = undefined;
      registrarBusqueda(db, f, usuario, fecha(dias - 0.002));
    }
  }
}