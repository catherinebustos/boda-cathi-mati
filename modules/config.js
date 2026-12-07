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

  const RECURSOS = ["config", ...Object.keys(RECURSOS_VACIOS)];

  async function onDescargarRespaldo() {
    const btn = rootEl.querySelector("#btn-respaldo");
    if (btn) { btn.disabled = true; btn.textContent = "Preparando…"; }
    try {
      const respaldo = { version: 1, fecha: new Date().toISOString(), datos: {} };
      for (const nombre of RECURSOS) respaldo.datos[nombre] = await Datos.get(nombre);
      const blob = new Blob([JSON.stringify(respaldo, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `respaldo-boda-${Utils.hoyISO()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast("Respaldo descargado");
    } catch (err) {
      alert("No se pudo generar el respaldo: " + err.message);
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = "⬇ Descargar respaldo (.json)"; }
    }
  }

  async function onRestaurar(e) {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = "";
    if (!confirm("Esto reemplaza TODOS los datos actuales por los del respaldo elegido. ¿Continuar?")) return;
    try {
      const respaldo = JSON.parse(await file.text());
      if (!respaldo || typeof respaldo.datos !== "object") throw new Error("El archivo no es un respaldo válido");
      for (const nombre of Object.keys(respaldo.datos)) {
        if (RECURSOS.includes(nombre)) await Datos.guardar(nombre, respaldo.datos[nombre]);
      }
      toast("Respaldo restaurado");
      location.reload();
    } catch (err) {
      alert("No se pudo restaurar el respaldo: " + err.message);
    }
  }

  async function onCambiarClave() {
    const actual = rootEl.querySelector("#clave-actual").value;
    const nueva = rootEl.querySelector("#clave-nueva").value;
    const repetir = rootEl.querySelector("#clave-repetir").value;
    if (!actual || !nueva) { alert("Completá la clave actual y la nueva."); return; }
    if (nueva.length < 10) { alert("La clave nueva necesita al menos 10 caracteres."); return; }
    if (nueva !== repetir) { alert("La clave nueva y su repetición no coinciden."); return; }
    if (!confirm("Al cambiar la clave, todos los que estén usando la app van a tener que volver a entrar con la clave nueva. ¿Continuar?")) return;

    const btn = rootEl.querySelector("#btn-cambiar-clave");
    btn.disabled = true;
    try {
      const r = await Datos.cambiarClave(actual, nueva);
      if (r.error) { alert(r.error); return; }
      toast("Clave actualizada");
      paint();
    } finally {
      btn.disabled = false;
    }
  }

  async function onCopiarLink() {
    const url = location.origin + location.pathname;
    try {
      await navigator.clipboard.writeText(url);
      toast("Link copiado");
    } catch (err) {
      prompt("Copiá este link:", url);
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
        <p class="muted" style="font-size:13px">Descarga una copia de toda la información (invitados, mesas, presupuesto, tareas, etc.) o restaura una copia anterior. Las fotos y archivos subidos quedan siempre guardados en la nube.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:18px">
          <button type="button" class="btn btn-primary" id="btn-respaldo">⬇ Descargar respaldo (.json)</button>
          <label class="btn" style="cursor:pointer">⬆ Restaurar desde respaldo<input type="file" id="input-restaurar" accept=".json,application/json" style="display:none"></label>
        </div>
        <p class="muted" style="font-size:13px">¿Quieres ver la app con datos de ejemplo antes de empezar a cargar los tuyos?</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn" data-action="cargar-ejemplo">Cargar datos de ejemplo</button>
          <button type="button" class="btn btn-danger" data-action="vaciar-datos">Vaciar todos los datos</button>
        </div>
      </div>

      <div class="card" style="max-width:560px;margin-top:16px">
        <h3>${Icon("globe","icon-sm")} Compartir la app</h3>
        <p class="muted" style="font-size:13px">Pasá este link y la clave a quien necesite ver o editar la planificación. Todos ven la misma información, al instante.</p>
        <p class="muted" style="font-size:12.5px">
          Funciona desde cualquier lugar: el celular en casa, con datos móviles, en otra ciudad o
          desde otro computador. <b>No hace falta estar en la misma red Wi-Fi ni configurar nada en el router</b>
          — eso era necesario con la versión vieja, que corría en el PC de casa.
        </p>
        <div class="qr-url" style="margin:10px 0;word-break:break-all">${Utils.escapeHtml(location.origin + location.pathname)}</div>
        <button type="button" class="btn btn-sm" id="btn-copiar-link">Copiar link</button>

        <div style="margin-top:20px;border-top:1px solid var(--line);padding-top:16px">
          <div class="field-label" style="margin-bottom:6px">Instalarla en el celular</div>
          <p class="muted" style="font-size:12.5px">
            <b>iPhone:</b> abrí el link en Safari → botón Compartir → "Agregar a inicio".<br>
            <b>Android:</b> abrí el link en Chrome → menú ⋮ → "Instalar aplicación".<br>
            Queda con su propio ícono, como una app normal.
          </p>
        </div>

        <div style="margin-top:20px;border-top:1px solid var(--line);padding-top:16px">
          <div class="field-label" style="margin-bottom:6px">Cambiar la clave compartida</div>
          <p class="muted" style="font-size:12.5px">Al cambiarla, todos tendrán que volver a entrar con la clave nueva. Usá al menos 10 caracteres.</p>
          <div class="field">
            <label class="field-label">Clave actual</label>
            <input class="input" type="password" id="clave-actual" autocomplete="current-password">
          </div>
          <div class="grid cols-2">
            <div class="field">
              <label class="field-label">Clave nueva</label>
              <input class="input" type="password" id="clave-nueva" autocomplete="new-password">
            </div>
            <div class="field">
              <label class="field-label">Repetir clave nueva</label>
              <input class="input" type="password" id="clave-repetir" autocomplete="new-password">
            </div>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-cambiar-clave">Cambiar clave</button>
        </div>

        <div style="margin-top:20px;border-top:1px solid var(--line);padding-top:16px">
          <div class="field-label" style="margin-bottom:6px">Esta sesión</div>
          <p class="muted" style="font-size:12.5px">Cerrá la sesión si usaste la app en un dispositivo prestado o compartido.</p>
          <button type="button" class="btn btn-sm" id="btn-cerrar-sesion">Cerrar sesión en este dispositivo</button>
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

  function paint() {
    rootEl.innerHTML = template();
    rootEl.querySelector("#form-config").addEventListener("submit", onSubmit);
    rootEl.querySelector("#btn-respaldo")?.addEventListener("click", onDescargarRespaldo);
    rootEl.querySelector("#input-restaurar")?.addEventListener("change", onRestaurar);
    rootEl.querySelector('[data-action="cargar-ejemplo"]')?.addEventListener("click", onCargarEjemplo);
    rootEl.querySelector('[data-action="vaciar-datos"]')?.addEventListener("click", onVaciarDatos);
    rootEl.querySelector("#btn-copiar-link")?.addEventListener("click", onCopiarLink);
    rootEl.querySelector("#btn-cambiar-clave")?.addEventListener("click", onCambiarClave);
    rootEl.querySelector("#btn-cerrar-sesion")?.addEventListener("click", () => {
      if (confirm("¿Cerrar sesión en este dispositivo? Vas a tener que ingresar la clave de nuevo.")) Datos.cerrarSesion();
    });
  }

  async function render(root) {
    rootEl = root;
    root.innerHTML = `<div class="card">Cargando…</div>`;
    data = ESTADO.config ? JSON.parse(JSON.stringify(ESTADO.config)) : await Datos.get("config");
    // "compartir" era de la version con servidor local: ya no se usa.
    delete data.compartir;
    if (data.fotoUrl === undefined) data.fotoUrl = null;
    paint();
  }

  return { render, aplicarTema };
})();
