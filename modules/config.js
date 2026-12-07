const ModConfig = (() => {
  let data = null;
  let rootEl = null;

  function aplicarTema(tema) {
    document.documentElement.setAttribute("data-theme", tema === "oscuro" ? "dark" : "light");
  }

  // Nombres de todos los recursos que vive en Datos/<nombre>.json, usados por
  // "vaciar todos los datos" y por "cargar datos de ejemplo".
  const RECURSOS_VACIOS = {
    proveedores: () => ({
      categorias: [
        { id: "cat-local", nombre: "Local / Salón" },
        { id: "cat-catering", nombre: "Catering" },
        { id: "cat-foto", nombre: "Fotografía" },
        { id: "cat-video", nombre: "Video" },
        { id: "cat-musica", nombre: "DJ / Música" },
        { id: "cat-decoracion", nombre: "Decoración / Flores" },
        { id: "cat-torta", nombre: "Torta / Repostería" },
        { id: "cat-vestido", nombre: "Vestido" },
        { id: "cat-traje", nombre: "Traje" },
        { id: "cat-belleza", nombre: "Maquillaje / Peinado" },
        { id: "cat-papeleria", nombre: "Invitaciones / Papelería" },
        { id: "cat-transporte", nombre: "Transporte" },
        { id: "cat-ceremonia", nombre: "Ceremonia / Oficiante" },
        { id: "cat-barra", nombre: "Barra / Bebidas" },
        { id: "cat-iluminacion", nombre: "Iluminación / Sonido" },
        { id: "cat-alojamiento", nombre: "Alojamiento" },
        { id: "cat-otros", nombre: "Otros" },
      ],
      items: [],
    }),
    invitados: () => ({ grupos: ["Familia novia", "Familia novio", "Amigos novia", "Amigos novio", "Trabajo", "Otros"], items: [] }),
    mesas: () => ({ items: [] }),
    presupuesto: () => ({ config: { aporteMensualManual: null }, gastos: [], aportes: [] }),
    calendario: () => ({ items: [] }),
    tareas: () => ({ items: [] }),
    ideas: () => ({ items: [] }),
    cronograma: () => ({ items: [] }),
    documentos: () => ({ items: [] }),
    musica: () => ({
      playlists: [
        { id: "pl-ceremonia", nombre: "Ceremonia", momento: "ceremonia", canciones: [] },
        { id: "pl-coctel", nombre: "Cóctel", momento: "coctel", canciones: [] },
        { id: "pl-cena", nombre: "Cena", momento: "cena", canciones: [] },
        { id: "pl-vals", nombre: "Vals", momento: "vals", canciones: [] },
        { id: "pl-fiesta", nombre: "Fiesta", momento: "fiesta", canciones: [] },
        { id: "pl-no-tocar", nombre: "No tocar", momento: "no-tocar", canciones: [] },
      ],
    }),
  };

  function datosEjemplo() {
    const uid = (p) => p + "-" + Math.random().toString(36).slice(2, 9);
    const proveedores = RECURSOS_VACIOS.proveedores();
    const pSalon = uid("prov"), pCatering = uid("prov"), pFoto = uid("prov");
    proveedores.items.push(
      { id: pSalon, categoriaId: "cat-local", nombre: "Salón Los Robles", contacto: { telefono: "+56 9 1234 5678", email: "contacto@losrobles.cl", web: "", instagram: "@losroblesevents" }, estado: "negociacion", calificacion: 4, servicios: [{ nombre: "Arriendo salón + mobiliario", costo: 1800000, incluido: true }], costoTotal: 1800000, notas: "Visitado el 15/07. Buena luz natural.", imagenes: [], archivos: [], creadoEn: Utils.hoyISO() },
      { id: pCatering, categoriaId: "cat-catering", nombre: "Catering Buena Mesa", contacto: { telefono: "+56 9 8765 4321", email: "", web: "", instagram: "" }, estado: "contratado", calificacion: 5, servicios: [{ nombre: "Menú 3 tiempos (70 personas)", costo: 1200000, incluido: true }], costoTotal: 1200000, notas: "", imagenes: [], archivos: [], creadoEn: Utils.hoyISO() },
      { id: pFoto, categoriaId: "cat-foto", nombre: "Estudio Luz de Luna", contacto: { telefono: "", email: "hola@luzdeluna.cl", web: "", instagram: "@luzdeluna.foto" }, estado: "candidato", calificacion: 3, servicios: [{ nombre: "Cobertura día completo", costo: 650000, incluido: true }], costoTotal: 650000, notas: "Esperando cotización final.", imagenes: [], archivos: [], creadoEn: Utils.hoyISO() }
    );

    const invitados = RECURSOS_VACIOS.invitados();
    invitados.items.push(
      { id: uid("inv"), nombre: "Familia Pérez", grupo: "Familia novia", acompanantes: 3, confirmacion: "si", restricciones: "Una vegetariana", contacto: "+56 9 1111 1111", mesaId: null, nota: "" },
      { id: uid("inv"), nombre: "Juan Soto", grupo: "Amigos novio", acompanantes: 1, confirmacion: "pendiente", restricciones: "", contacto: "", mesaId: null, nota: "" },
      { id: uid("inv"), nombre: "María Rojas", grupo: "Trabajo", acompanantes: 0, confirmacion: "no", restricciones: "", contacto: "", mesaId: null, nota: "No puede asistir por viaje" }
    );

    const mesas = RECURSOS_VACIOS.mesas();
    mesas.items.push({ id: uid("mesa"), nombre: "Mesa 1", capacidad: 8, forma: "redonda", nota: "" }, { id: uid("mesa"), nombre: "Mesa 2", capacidad: 8, forma: "redonda", nota: "" });

    const presupuesto = RECURSOS_VACIOS.presupuesto();
    presupuesto.gastos.push(
      { id: uid("gasto"), nombre: "Salón Los Robles", categoria: "cat-local", proveedorId: pSalon, costoTotal: 1800000, tipoPago: "fondo", fechaPago: "", pagos: [], nota: "" },
      { id: uid("gasto"), nombre: "Catering Buena Mesa", categoria: "cat-catering", proveedorId: pCatering, costoTotal: 1200000, tipoPago: "fondo", fechaPago: "", pagos: [{ id: uid("pago"), fecha: Utils.hoyISO(), monto: 400000, nota: "Pie" }], nota: "" },
      { id: uid("gasto"), nombre: "Vestido de novia", categoria: "cat-vestido", proveedorId: "", costoTotal: 500000, tipoPago: "externo", fechaPago: "", pagos: [{ id: uid("pago"), fecha: Utils.hoyISO(), monto: 500000, nota: "Pagado al contado" }], nota: "Pagado aparte, no afecta la cuota" }
    );
    presupuesto.aportes.push({ id: uid("aporte"), fecha: Utils.hoyISO(), monto: 300000, tipo: "mensual", descripcion: "Ahorro del mes" });

    const tareas = RECURSOS_VACIOS.tareas();
    tareas.items.push(
      { id: uid("t"), titulo: "Reservar el salón", responsable: "Cathi", fechaLimite: "2026-09-01", prioridad: "alta", estado: "en-proceso", categoria: "Logística" },
      { id: uid("t"), titulo: "Probar el menú del catering", responsable: "Mati", fechaLimite: "2026-10-15", prioridad: "media", estado: "pendiente", categoria: "" }
    );

    const ideas = RECURSOS_VACIOS.ideas();
    ideas.items.push({ id: uid("idea"), titulo: "Frascos de miel como souvenir", descripcion: "Uno por invitado", costoUnitario: 1500, cantidad: 70, estado: "idea", responsable: "Cathi", imagenes: [] });

    const cronograma = RECURSOS_VACIOS.cronograma();
    cronograma.items.push(
      { id: uid("c"), hora: "17:00", titulo: "Ceremonia civil", descripcion: "Jardín principal", responsable: "Oficiante" },
      { id: uid("c"), hora: "19:00", titulo: "Cóctel de bienvenida", descripcion: "", responsable: "" },
      { id: uid("c"), hora: "21:00", titulo: "Cena", descripcion: "", responsable: "" }
    );

    const calendario = { items: [{ id: uid("cal"), titulo: "Firmar contrato del salón", fecha: "2026-09-01", tipo: "pago", descripcion: "" }] };
    const documentos = RECURSOS_VACIOS.documentos();
    const musica = RECURSOS_VACIOS.musica();
    musica.playlists[0].canciones.push({ id: uid("cancion"), titulo: "Canon en Re", artista: "Pachelbel", link: "", notas: "", estado: "confirmada" });

    return { proveedores, invitados, mesas, presupuesto, calendario, tareas, ideas, cronograma, documentos, musica };
  }

  async function onCargarEjemplo() {
    if (!confirm("Esto agrega datos de ejemplo a los que ya tengas cargados (proveedores, invitados, presupuesto, etc.). ¿Continuar?")) return;
    const ejemplo = datosEjemplo();
    for (const nombre of Object.keys(ejemplo)) {
      await Datos.guardar(nombre, ejemplo[nombre]);
    }
    toast("Datos de ejemplo cargados");
    location.reload();
  }

  async function onVaciarDatos() {
    if (!confirm("Esto borra TODOS los datos de la app (proveedores, invitados, presupuesto, tareas, etc.). Los archivos e imágenes subidos no se eliminan del disco. ¿Estás segura/o? Esta acción no se puede deshacer.")) return;
    if (!confirm("Confirma una vez más: se vaciarán todos los módulos. ¿Continuar?")) return;
    for (const nombre of Object.keys(RECURSOS_VACIOS)) {
      await Datos.guardar(nombre, RECURSOS_VACIOS[nombre]());
    }
    toast("Datos vaciados");
    location.reload();
  }

  async function onRestaurar(e) {
    const file = e.target.files[0];
    if (!file) return;
    if (!confirm("Esto reemplaza TODOS los datos actuales por los del respaldo elegido. ¿Continuar?")) {
      e.target.value = "";
      return;
    }
    const form = new FormData();
    form.append("file", file);
    try {
      const res = await fetch("/api/backup/import", { method: "POST", body: form });
      if (!res.ok) throw new Error("Respuesta no válida del servidor");
      toast("Respaldo restaurado");
      location.reload();
    } catch (err) {
      alert("No se pudo restaurar el respaldo: " + err.message);
    }
  }

  function template() {
    return `
      <div class="topbar"><div><h2>${Icon("settings")} Configuración</h2><div class="muted">Datos generales de la boda</div></div></div>
      <div class="card" style="max-width:560px">
        <form id="form-config">
          <div class="grid cols-2">
            <div class="field">
              <label class="field-label">Nombre de la novia</label>
              <input class="input" name="novia" value="${Utils.escapeHtml(data.pareja.novia)}" required>
            </div>
            <div class="field">
              <label class="field-label">Nombre del novio</label>
              <input class="input" name="novio" value="${Utils.escapeHtml(data.pareja.novio)}" required>
            </div>
          </div>
          <div class="field">
            <label class="field-label">Fecha del evento</label>
            <input class="input" type="date" name="fechaEvento" value="${data.fechaEvento}" required>
          </div>
          <div class="grid cols-2">
            <div class="field">
              <label class="field-label">Invitados máximos</label>
              <input class="input" type="number" min="1" name="maxInvitados" value="${data.maxInvitados}" required>
            </div>
            <div class="field">
              <label class="field-label">Presupuesto total (CLP)</label>
              <input class="input" type="number" min="0" step="1000" name="presupuestoTotal" value="${data.presupuestoTotal}">
            </div>
          </div>
          <div class="field">
            <label class="field-label">Moneda</label>
            <input class="input" value="Peso chileno (CLP)" disabled>
          </div>
          <div class="field">
            <label class="field-label">Tema visual</label>
            <select class="input" name="tema">
              <option value="claro" ${data.tema !== "oscuro" ? "selected" : ""}>Claro</option>
              <option value="oscuro" ${data.tema === "oscuro" ? "selected" : ""}>Oscuro</option>
            </select>
          </div>
          <button class="btn btn-primary" type="submit">Guardar cambios</button>
        </form>
      </div>

      <div class="card" style="max-width:560px;margin-top:16px">
        <h3>Respaldo y datos</h3>
        <p class="muted" style="font-size:13px">Descarga una copia de seguridad de toda tu información (todos los módulos, imágenes y archivos) o restaura una copia anterior.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:18px">
          <a class="btn btn-primary" href="/api/backup/export" download>⬇ Descargar respaldo (.zip)</a>
          <label class="btn" style="cursor:pointer">⬆ Restaurar desde respaldo<input type="file" id="input-restaurar" accept=".zip" style="display:none"></label>
        </div>
        <p class="muted" style="font-size:13px">¿Quieres ver la app con datos de ejemplo antes de empezar a cargar los tuyos?</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn" data-action="cargar-ejemplo">Cargar datos de ejemplo</button>
          <button type="button" class="btn btn-danger" data-action="vaciar-datos">Vaciar todos los datos</button>
        </div>
      </div>

      <div class="card" style="max-width:560px;margin-top:16px">
        <h3>${Icon("wifi","icon-sm")} Compartir la app</h3>
        <p class="muted" style="font-size:13px">Accedan a esta misma app desde el celular escaneando un código QR.</p>

        <div style="margin-top:14px">
          <div class="field-label" style="margin-bottom:6px">En tu red WiFi (recomendado)</div>
          <div id="qr-lan" class="qr-box"><span class="muted" style="font-size:13px">Buscando la dirección en tu red…</span></div>
        </div>

        <div style="margin-top:20px;border-top:1px solid var(--line);padding-top:16px">
          <div class="field-label" style="margin-bottom:6px">Protección con contraseña</div>
          <p class="muted" style="font-size:12.5px">Recomendado antes de compartir fuera de tu WiFi: pide usuario y contraseña para entrar a la app. Es HTTP simple (sin cifrado) — protege de miradas casuales, no de alguien espiando la red.</p>
          <div class="grid cols-2" style="margin-top:8px">
            <div class="field">
              <label class="field-label">Usuario</label>
              <input class="input" id="compartir-usuario" value="${Utils.escapeHtml(data.compartir.usuario || "")}">
            </div>
            <div class="field">
              <label class="field-label">Contraseña ${data.compartir.claveHash ? "(dejar vacío para no cambiarla)" : ""}</label>
              <input class="input" type="password" id="compartir-clave" autocomplete="new-password">
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;margin:8px 0">
            <input type="checkbox" id="compartir-protegido" ${data.compartir.protegido ? "checked" : ""}>
            <label for="compartir-protegido" style="font-size:13px">Exigir usuario y contraseña para entrar a la app</label>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-guardar-proteccion">Guardar protección</button>
        </div>

        <div style="margin-top:20px;border-top:1px solid var(--line);padding-top:16px">
          <div class="field-label" style="margin-bottom:6px">${Icon("globe","icon-sm")} Desde fuera de tu WiFi (internet)</div>
          <p class="muted" style="font-size:12.5px">Requiere configurar tu router: reenviar (port forwarding) el puerto local de arriba hacia la IP de este PC en tu red. El paso exacto varía según el modelo de router — buscá "port forwarding" + la marca del tuyo. Sin ese paso, este QR no va a funcionar.</p>
          <div class="field">
            <label class="field-label">Puerto externo (el que abriste en el router)</label>
            <input class="input" type="number" id="compartir-puerto-externo" value="${data.compartir.puertoExterno || ""}" placeholder="Igual al puerto local si no cambiaste nada">
          </div>
          <button type="button" class="btn btn-sm" id="btn-detectar-ip">Detectar mi IP pública y generar QR</button>
          <div id="qr-internet" class="qr-box" style="margin-top:12px"></div>
        </div>
      </div>`;
  }

  async function onSubmit(e) {
    e.preventDefault();
    const fd = new FormData(e.target);
    data.pareja.novia = fd.get("novia").trim();
    data.pareja.novio = fd.get("novio").trim();
    data.fechaEvento = fd.get("fechaEvento");
    data.maxInvitados = Number(fd.get("maxInvitados")) || 0;
    data.presupuestoTotal = Number(fd.get("presupuestoTotal")) || 0;
    data.tema = fd.get("tema");
    await Datos.guardar("config", data);
    aplicarTema(data.tema);
    if (window.actualizarConfigGlobal) window.actualizarConfigGlobal(data);
    toast("Configuración guardada");
  }

  function qrBoxHtml(url, nota) {
    return `
      <img src="https://api.qrserver.com/v1/create-qr-code/?size=170x170&data=${encodeURIComponent(url)}" alt="Código QR" width="170" height="170">
      <div class="qr-url">${Utils.escapeHtml(url)}</div>
      <p class="muted" style="font-size:11.5px">${nota}</p>`;
  }

  async function cargarInfoRed() {
    const el = rootEl.querySelector("#qr-lan");
    if (!el) return;
    try {
      const res = await fetch("/api/network-info");
      if (!res.ok) throw new Error();
      const info = await res.json();
      const url = `http://${info.lanIp}:${info.puerto}/`;
      el.innerHTML = qrBoxHtml(url, "El celular tiene que estar conectado al mismo WiFi que este PC.");
      const puertoInput = rootEl.querySelector("#compartir-puerto-externo");
      if (puertoInput) puertoInput.placeholder = `Igual al puerto local (${info.puerto}) si no cambiaste nada`;
    } catch (err) {
      el.innerHTML = `<span class="muted" style="font-size:13px">No se pudo detectar la dirección en tu red.</span>`;
    }
  }

  async function sha256Hex(texto) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  function saltAleatorio() {
    const arr = new Uint8Array(16);
    crypto.getRandomValues(arr);
    return Array.from(arr).map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  async function onGuardarProteccion() {
    const usuario = rootEl.querySelector("#compartir-usuario").value.trim();
    const clave = rootEl.querySelector("#compartir-clave").value;
    const protegido = rootEl.querySelector("#compartir-protegido").checked;

    if (protegido) {
      if (!usuario) { alert("Ingresá un usuario."); return; }
      if (!clave && !data.compartir.claveHash) { alert("Ingresá una contraseña."); return; }
    }
    data.compartir.usuario = usuario;
    if (clave) {
      data.compartir.salt = saltAleatorio();
      data.compartir.claveHash = await sha256Hex(data.compartir.salt + clave);
    }
    data.compartir.protegido = protegido;
    await Datos.guardar("config", data);
    toast("Protección guardada");
    paint();
  }

  async function onDetectarIpPublica() {
    const el = rootEl.querySelector("#qr-internet");
    const puertoExternoInput = rootEl.querySelector("#compartir-puerto-externo");
    if (!data.compartir.protegido) {
      if (!confirm("No activaste la protección con contraseña. Cualquiera con el link va a poder ver y editar los datos de la boda. ¿Igual querés continuar?")) return;
    }
    let puertoExterno = Number(puertoExternoInput.value);
    if (!puertoExterno) {
      try {
        const info = await (await fetch("/api/network-info")).json();
        puertoExterno = info.puerto;
      } catch (err) { /* sin dato de respaldo */ }
    }
    if (!puertoExterno) { alert("Indicá el puerto externo que configuraste en el router."); return; }

    el.innerHTML = `<span class="muted" style="font-size:13px">Detectando IP pública…</span>`;
    try {
      const res = await fetch("https://api.ipify.org?format=json");
      if (!res.ok) throw new Error();
      const { ip } = await res.json();
      const url = `http://${ip}:${puertoExterno}/`;
      el.innerHTML = qrBoxHtml(url, "Funciona solo si configuraste el reenvío de puertos en tu router. Es HTTP simple, sin cifrado.");
      data.compartir.puertoExterno = puertoExterno;
      await Datos.guardar("config", data);
    } catch (err) {
      el.innerHTML = `<span class="muted" style="font-size:13px">No se pudo detectar la IP pública (¿hay conexión a internet?).</span>`;
    }
  }

  function paint() {
    rootEl.innerHTML = template();
    rootEl.querySelector("#form-config").addEventListener("submit", onSubmit);
    rootEl.querySelector("#input-restaurar")?.addEventListener("change", onRestaurar);
    rootEl.querySelector('[data-action="cargar-ejemplo"]')?.addEventListener("click", onCargarEjemplo);
    rootEl.querySelector('[data-action="vaciar-datos"]')?.addEventListener("click", onVaciarDatos);
    rootEl.querySelector("#btn-guardar-proteccion")?.addEventListener("click", onGuardarProteccion);
    rootEl.querySelector("#btn-detectar-ip")?.addEventListener("click", onDetectarIpPublica);
    cargarInfoRed();
  }

  async function render(root) {
    rootEl = root;
    root.innerHTML = `<div class="card">Cargando…</div>`;
    data = ESTADO.config ? JSON.parse(JSON.stringify(ESTADO.config)) : await Datos.get("config");
    if (!data.compartir) data.compartir = { protegido: false, usuario: "", salt: "", claveHash: "", puertoExterno: null };
    if (data.fotoUrl === undefined) data.fotoUrl = null;
    paint();
  }

  return { render, aplicarTema };
})();
