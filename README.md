# Inmodemo

App web para inmobiliarias: el gestor publica casas, departamentos, PH, terrenos, locales y oficinas en venta o alquiler; el cliente busca con filtros y mapa, ve lo que hay cerca de su zona y chatea con el gestor.

## Arranque

```
npm install
npm run dev
```

Abre en http://localhost:3000. La primera vez se crea `data/inmodemo.db` con 24 inmuebles de demostración.

Usuarios de prueba (definidos en `src/lib/seed.ts`):

| Rol     | Email                   | Contraseña  |
| ------- | ----------------------- | ----------- |
| Gestor  | admin@inmodemo.test     | admin123    |
| Cliente | cliente@inmodemo.test   | cliente123  |

La base de demo incluye un año de historial generado (visitas, consultas, búsquedas, ventas y alquileres) para que las estadísticas tengan datos; el panel lo avisa. Para volver a los datos de demo, borrar la carpeta `data/` y reiniciar.

## Qué hace

- **Público**: inicio con mapa de todas las publicaciones, búsqueda `/buscar` con filtros en la URL (operación, tipo, zona, dormitorios, ambientes, baños, precio, superficie, pileta, patio y demás características), lista y mapa sincronizados, “Buscar en esta zona” al mover el mapa, ficha técnica completa.
- **Cliente** (`/cliente`): marca su zona (mapa o ubicación actual) y radio; ve lo publicado cerca ordenado por distancia y lo que le recomendó el gestor. Chat en `/cliente/mensajes` con formulario guiado “¿Qué estás buscando?”.
- **Contacto** (`/contacto`): WhatsApp, teléfono, email, Instagram, Facebook, dirección con mapa y horario; solo se muestra lo que esté cargado. Burbuja flotante de WhatsApp en todo el portal (en la ficha de un inmueble el mensaje ya menciona su código); aparece cuando el gestor carga el número.
- **Gestor** (`/admin`): solo ve el panel de gestión (el portal público lo redirige ahí). Estadísticas por período (30 días, 90 días, último año): visitas a fichas, consultas, conversión, chats nuevos, vendidos y alquilados con días promedio publicados, y gráficos de cierres y consultas por zona, por dormitorios y por tipo, más el ranking de inmuebles más vistos. En “Búsquedas”: qué buscan los clientes (zonas, características, dormitorios, tipo, presupuesto típico para comprar y alquilar) y las búsquedas que no encontraron nada, para saber qué falta captar. Tabla de inmuebles con visitas y consultas con cambio de estado (publicada, reservada, vendida/alquilada, pausada), alta y edición por secciones con fotos y pin en el mapa (búsqueda de dirección con Nominatim), bandeja de mensajes con “Recomendar inmueble” adjunto, y “Datos de contacto” para editar lo que se muestra en el portal.

## Stack

Next.js 16 (App Router, Server Actions) · SQLite con `node:sqlite` (Node 24, sin dependencias nativas) · Leaflet + OpenStreetMap · Tailwind 4.

- Base y esquema: `src/lib/db.ts` · consultas: `src/lib/inmuebles.ts`, `src/lib/chat.ts` · sesión: `src/lib/auth.ts`
- Acciones del servidor: `src/app/acciones.ts`
- Fotos subidas: `data/uploads`, servidas por `/api/fotos/[nombre]`
- Chat: polling cada 4 s a `/api/mensajes`
- Visitas: la ficha llama a `/api/visitas` desde el navegador (una por inmueble y pestaña; las del gestor no cuentan). La fecha de venta/alquiler (`cerrado_en`) la pone un trigger de SQLite.
- Búsquedas: `/buscar` envía los filtros a `/api/busquedas` (sin el orden; repetir la misma en la pestaña no suma). El servidor los valida y guarda cuántos resultados dio. Filtros compartidos en `src/lib/filtros.ts`.
- Estadísticas: `src/lib/estadisticas.ts`; gráficos en HTML/CSS sin librerías (`src/components/Graficos.tsx`)

## Seguridad

- **Sesiones** guardadas en la base (`sesiones`): la cookie es un token al azar (`httpOnly`, `SameSite=Lax`, `Secure` en producción) y la base guarda solo su hash SHA-256. Vencen a los 30 días y “Salir” las borra.
- **Permisos**: cada página y cada acción del servidor verifica el rol por su cuenta (`requerirRol`); no se confía solo en el layout. El gestor no navega el portal público; el cliente solo lee su propia conversación.
- **Ingreso**: contraseñas con scrypt y sal; bloqueo tras 5 intentos fallidos por cuenta o 30 por IP en 15 minutos (`src/lib/limite.ts`, en memoria); el tiempo de respuesta no revela si un email existe. El “volver a” después de ingresar solo acepta rutas internas (`src/lib/seguridad.ts`).
- **Datos**: consultas SQL siempre con parámetros; orden y filtros contra listas fijas; largos y rangos validados en el servidor (precios, superficies, coordenadas, textos).
- **Fotos**: solo JPG, PNG o WEBP revisando los primeros bytes del archivo (no el tipo que declara el navegador), hasta 8 MB y 20 por envío; nombres al azar y servidas con `nosniff`.
- **APIs** de visitas y búsquedas: solo aceptan JSON, así otro sitio no puede inflar las estadísticas.
- **Encabezados**: sin iframes de otros sitios (`X-Frame-Options`, `frame-ancestors`), `nosniff`, `Referrer-Policy` y `Permissions-Policy`.

Pendiente para producción: el límite de intentos vive en memoria (con varios servidores, pasarlo a la base o a Redis) y no hay política de contenido (CSP) para scripts.

## Chequeos

```
npm run check   # lógica: filtros, mapa, cercanía, validación de contacto y redirecciones
npm run e2e     # con el servidor en marcha: permisos, APIs y encabezados (BASE_URL, por defecto http://localhost:3020)
npm run build
```