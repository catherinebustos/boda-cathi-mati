// Service worker: guarda la app (no los datos) para que abra rapido y sin internet.
// Al cambiar cualquier archivo hay que subir VERSION para que todos reciban la nueva.
const VERSION = "v8";
const CACHE = `boda-${VERSION}`;

const ARCHIVOS = [
  "./",
  "./index.html",
  "./styles.css",
  "./data.js",
  "./icons.js",
  "./utils.js",
  "./ui.js",
  "./app.js",
  "./modules/config.js",
  "./modules/calendario.js",
  "./modules/proveedores.js",
  "./modules/invitados.js",
  "./modules/mesas.js",
  "./modules/presupuesto.js",
  "./modules/tareas.js",
  "./modules/ideas.js",
  "./modules/cronograma.js",
  "./modules/documentos.js",
  "./modules/musica.js",
  "./manifest.webmanifest",
  "./iconos/icono-192.png",
  "./iconos/icono-512.png",
  "./iconos/icono-maskable-512.png",
  "./iconos/apple-touch-icon.png",
  "./iconos/favicon.png",
];

self.addEventListener("install", (e) => {
  // cache: "reload" obliga a bajar cada archivo de la red, salteando la cache
  // del navegador. Sin esto se guardaba la copia VIEJA de los archivos y la app
  // seguia corriendo codigo viejo aunque el sitio ya estuviera actualizado.
  // Se guarda archivo por archivo con fetch + put: si uno falla, la instalacion
  // sigue igual (con addAll, un solo archivo caido dejaba la app sin service
  // worker). Se usa fetch en vez de cache.add porque anda en todos los Safari.
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all(ARCHIVOS.map((u) =>
        fetch(new Request(u, { cache: "reload" }))
          .then((res) => (res.ok ? c.put(u, res) : null))
          .catch(() => null)
      )))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((claves) => Promise.all(claves.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  // Los datos y archivos viven en Supabase: nunca se guardan en cache,
  // asi todos ven siempre la misma informacion actualizada.
  if (url.origin !== self.location.origin) return;

  // La pagina: primero red (para recibir cambios), con cache de respaldo si no hay internet.
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copia = res.clone();
          caches.open(CACHE).then((c) => c.put("./index.html", copia));
          return res;
        })
        .catch(() => caches.match("./index.html"))
    );
    return;
  }

  // Resto de archivos de la app: cache primero (rapido), y si no esta, red.
  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) {
        const copia = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copia));
      }
      return res;
    }))
  );
});
