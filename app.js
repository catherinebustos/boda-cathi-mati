const MODULOS = [
  { id: "inicio", label: "Inicio", icon: "home", grupo: "Resumen" },
  { id: "proveedores", label: "Proveedores", icon: "handshake", grupo: "Planificación", fase: 1 },
  { id: "calendario", label: "Calendario", icon: "calendar", grupo: "Planificación", fase: 1 },
  { id: "invitados", label: "Invitados", icon: "users", grupo: "Planificación", fase: 2 },
  { id: "mesas", label: "Mesas", icon: "table", grupo: "Planificación", fase: 2 },
  { id: "presupuesto", label: "Presupuesto", icon: "wallet", grupo: "Planificación", fase: 2 },
  { id: "tareas", label: "Tareas", icon: "check-circle", grupo: "Producción", fase: 3 },
  { id: "ideas", label: "Ideas y souvenirs", icon: "gift", grupo: "Producción", fase: 3 },
  { id: "cronograma", label: "Cronograma del día", icon: "clock", grupo: "Producción", fase: 3 },
  { id: "documentos", label: "Documentos", icon: "file", grupo: "Producción", fase: 3 },
  { id: "musica", label: "Música", icon: "music", grupo: "Producción", fase: 3 },
  { id: "config", label: "Configuración", icon: "settings", grupo: "Sistema", fase: 1 },
];

// Las 4 secciones de uso más frecuente, para la barra inferior del celular
// (como una app real) + "Más" para llegar a las demás desde el menú lateral.
const NAV_MOVIL = [
  { id: "inicio", label: "Inicio", icon: "home" },
  { id: "invitados", label: "Invitados", icon: "users" },
  { id: "mesas", label: "Mesas", icon: "table" },
  { id: "presupuesto", label: "Presupuesto", icon: "wallet" },
];

const RENDERERS = {
  config: () => ModConfig.render(document.getElementById("view-root")),
  calendario: () => ModCalendario.render(document.getElementById("view-root")),
  proveedores: () => ModProveedores.render(document.getElementById("view-root")),
  invitados: () => ModInvitados.render(document.getElementById("view-root")),
  mesas: () => ModMesas.render(document.getElementById("view-root")),
  presupuesto: () => ModPresupuesto.render(document.getElementById("view-root")),
  tareas: () => ModTareas.render(document.getElementById("view-root")),
  ideas: () => ModIdeas.render(document.getElementById("view-root")),
  cronograma: () => ModCronograma.render(document.getElementById("view-root")),
  documentos: () => ModDocumentos.render(document.getElementById("view-root")),
  musica: () => ModMusica.render(document.getElementById("view-root")),
};

let ESTADO = { config: null };

function toast(mensaje) {
  let el = document.getElementById("toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "toast";
    el.className = "toast";
    document.body.appendChild(el);
  }
  el.textContent = mensaje;
  el.classList.add("show");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove("show"), 2600);
}

function rutaActual() {
  return (location.hash || "#inicio").replace("#", "");
}

function renderSidebar() {
  const activa = rutaActual();
  const grupos = {};
  MODULOS.forEach((m) => {
    grupos[m.grupo] = grupos[m.grupo] || [];
    grupos[m.grupo].push(m);
  });

  const config = ESTADO.config;
  const novia = config ? Utils.escapeHtml(config.pareja.novia) : "Cathi";
  const novio = config ? Utils.escapeHtml(config.pareja.novio) : "Mati";
  const fechaCorta = config ? Utils.formatFecha(config.fechaEvento, { day: "numeric", month: "short", year: "numeric" }) : "";

  let html = `<div class="brand">
    <div class="brand-mark">${Icon("heart-fill")}</div>
    <div class="eyebrow">Planificación de boda</div>
    <h1>${novia} <em>&amp;</em> ${novio}</h1>
    <div class="fecha">${fechaCorta}</div>
    <div class="brand-photo ${config && config.fotoUrl ? "has-photo" : ""}" role="button" tabindex="0" aria-label="Cambiar foto de portada" title="Cambiar foto" onclick="abrirFotoPortada()" onkeydown="if(event.key==='Enter')abrirFotoPortada()">
      ${config && config.fotoUrl
        ? `<img src="${Datos.rutaArchivo(config.fotoUrl)}" alt="">`
        : `${Icon("camera","icon-sm")}<span>Vuestra foto</span>`}
    </div>
  </div>`;

  Object.keys(grupos).forEach((grupo) => {
    html += `<div class="nav-group-label">${grupo}</div>`;
    grupos[grupo].forEach((m) => {
      html += `<div class="nav-link ${m.id === activa ? "active" : ""}" role="link" tabindex="0" onclick="location.hash='${m.id}';cerrarSidebarMobile()" onkeydown="if(event.key==='Enter'){location.hash='${m.id}';cerrarSidebarMobile()}">
        <span class="ic">${Icon(m.icon)}</span><span>${m.label}</span>
      </div>`;
    });
  });

  document.getElementById("sidebar").innerHTML = html;
}

function cerrarSidebarMobile() {
  document.getElementById("sidebar")?.classList.remove("open");
  document.getElementById("sidebarOverlay")?.classList.remove("show");
}
function abrirSidebarMobile() {
  document.getElementById("sidebar")?.classList.add("open");
  document.getElementById("sidebarOverlay")?.classList.add("show");
}
function wireSidebarMobile() {
  document.getElementById("sidebarOverlay")?.addEventListener("click", cerrarSidebarMobile);
}

// Barra inferior del celular: 4 accesos directos + "Más" (abre el menú
// lateral completo con las demás secciones). Reemplaza al botón ☰ flotante.
function renderBottomNav() {
  const el = document.getElementById("bottomNav");
  if (!el) return;
  const activa = rutaActual();
  const esMas = !NAV_MOVIL.some((m) => m.id === activa);
  el.innerHTML = NAV_MOVIL.map((m) => `
      <div class="bottom-nav-item ${m.id === activa ? "active" : ""}" role="link" tabindex="0"
           onclick="location.hash='${m.id}'" onkeydown="if(event.key==='Enter')location.hash='${m.id}'">
        ${Icon(m.icon)}<span>${m.label}</span>
      </div>`).join("") + `
      <div class="bottom-nav-item ${esMas ? "active" : ""}" role="button" tabindex="0" id="bottomNavMas"
           onkeydown="if(event.key==='Enter')abrirSidebarMobile()">
        ${Icon("menu")}<span>Más</span>
      </div>`;
  document.getElementById("bottomNavMas")?.addEventListener("click", abrirSidebarMobile);
}

function abrirFotoPortada() {
  const wrap = UI.abrirModal(`
    <div class="modal-head"><h3>${Icon("camera","icon-sm")} Foto de portada</h3><button class="btn btn-ghost btn-sm" onclick="UI.cerrarModal()">${Icon("x","icon-sm")}</button></div>
    <div class="cropper">
      <div class="cropper-empty" id="cropper-empty">
        <p class="muted" style="font-size:13px">Elegí una foto para la barra lateral. Vas a poder recortarla en cuadrado antes de guardar.</p>
        <label class="btn btn-primary" style="cursor:pointer">${Icon("camera","icon-sm")} Elegir foto<input type="file" accept="image/*" id="input-foto-portada" style="display:none"></label>
      </div>
      <div class="cropper-editor" id="cropper-editor" style="display:none">
        <div class="cropper-viewport" id="cropper-viewport">
          <img id="cropper-img" alt="" draggable="false">
        </div>
        <div class="field" style="margin-top:14px">
          <label class="field-label">Zoom</label>
          <input type="range" id="cropper-zoom" min="1" max="3" step="0.01" value="1" style="width:100%">
        </div>
        <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:6px">
          <button type="button" class="btn" id="cropper-cambiar">Elegir otra foto</button>
          <button type="button" class="btn btn-primary" id="cropper-guardar">Guardar foto</button>
        </div>
      </div>
    </div>`);

  const state = { natW: 0, natH: 0, baseScale: 1, zoom: 1, tx: 0, ty: 0, size: 260, dragging: false, lastX: 0, lastY: 0 };
  const inputFile = wrap.querySelector("#input-foto-portada");
  const editor = wrap.querySelector("#cropper-editor");
  const empty = wrap.querySelector("#cropper-empty");
  const viewport = wrap.querySelector("#cropper-viewport");
  const imgEl = wrap.querySelector("#cropper-img");
  const zoomInput = wrap.querySelector("#cropper-zoom");

  function aplicarTransform() {
    imgEl.style.width = (state.natW * state.baseScale * state.zoom) + "px";
    imgEl.style.height = (state.natH * state.baseScale * state.zoom) + "px";
    imgEl.style.transform = `translate(${state.tx}px, ${state.ty}px)`;
  }

  function limitar() {
    const dispW = state.natW * state.baseScale * state.zoom;
    const dispH = state.natH * state.baseScale * state.zoom;
    state.tx = Math.min(0, Math.max(state.size - dispW, state.tx));
    state.ty = Math.min(0, Math.max(state.size - dispH, state.ty));
  }

  function cargarImagen(file) {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      state.natW = img.naturalWidth;
      state.natH = img.naturalHeight;
      state.baseScale = state.size / Math.min(state.natW, state.natH);
      state.zoom = 1;
      state.tx = (state.size - state.natW * state.baseScale) / 2;
      state.ty = (state.size - state.natH * state.baseScale) / 2;
      imgEl.src = url;
      empty.style.display = "none";
      editor.style.display = "block";
      zoomInput.value = 1;
      limitar();
      aplicarTransform();
    };
    img.src = url;
  }

  inputFile.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) cargarImagen(file);
  });
  wrap.querySelector("#cropper-cambiar")?.addEventListener("click", () => inputFile.click());
  zoomInput.addEventListener("input", () => {
    state.zoom = Number(zoomInput.value);
    limitar();
    aplicarTransform();
  });

  function onDragStart(x, y) { state.dragging = true; state.lastX = x; state.lastY = y; }
  function onDragMove(x, y) {
    if (!state.dragging) return;
    state.tx += x - state.lastX;
    state.ty += y - state.lastY;
    state.lastX = x; state.lastY = y;
    limitar();
    aplicarTransform();
  }
  function onDragEnd() { state.dragging = false; }
  const onWindowMouseMove = (e) => onDragMove(e.clientX, e.clientY);
  const onWindowTouchMove = (e) => { const t = e.touches[0]; if (t) { onDragMove(t.clientX, t.clientY); e.preventDefault(); } };

  viewport.addEventListener("mousedown", (e) => { onDragStart(e.clientX, e.clientY); e.preventDefault(); });
  window.addEventListener("mousemove", onWindowMouseMove);
  window.addEventListener("mouseup", onDragEnd);
  viewport.addEventListener("touchstart", (e) => { const t = e.touches[0]; onDragStart(t.clientX, t.clientY); }, { passive: true });
  viewport.addEventListener("touchmove", onWindowTouchMove, { passive: false });
  viewport.addEventListener("touchend", onDragEnd);

  const observer = new MutationObserver(() => {
    if (!document.body.contains(wrap)) {
      window.removeEventListener("mousemove", onWindowMouseMove);
      window.removeEventListener("mouseup", onDragEnd);
      observer.disconnect();
    }
  });
  observer.observe(document.body, { childList: true });

  wrap.querySelector("#cropper-guardar").addEventListener("click", async () => {
    const btn = wrap.querySelector("#cropper-guardar");
    btn.disabled = true;
    btn.textContent = "Guardando…";
    try {
      const effScale = state.baseScale * state.zoom;
      const cropX = -state.tx / effScale;
      const cropY = -state.ty / effScale;
      const cropSize = state.size / effScale;
      const OUT = 600;
      const canvas = document.createElement("canvas");
      canvas.width = OUT; canvas.height = OUT;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(imgEl, cropX, cropY, cropSize, cropSize, 0, 0, OUT, OUT);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
      const file = new File([blob], "portada.jpg", { type: "image/jpeg" });
      const { ruta } = await Datos.subirArchivo(file, { tipo: "media", carpeta: "portada" });
      const configActual = await Datos.get("config");
      const previa = configActual.fotoUrl;
      configActual.fotoUrl = ruta;
      await Datos.guardar("config", configActual);
      if (previa) { try { await Datos.borrarArchivo(previa); } catch (e) {} }
      window.actualizarConfigGlobal(configActual);
      toast("Foto de portada actualizada");
      UI.cerrarModal();
    } catch (err) {
      alert("No se pudo guardar la foto: " + err.message);
      btn.disabled = false;
      btn.textContent = "Guardar foto";
    }
  });
}

function vistaPlaceholder(modulo) {
  return `
    <div class="topbar">
      <div><h2>${Icon(modulo.icon)} ${modulo.label}</h2></div>
    </div>
    <div class="card placeholder-view">
      <div class="ic">${Icon(modulo.icon,"icon-lg")}</div>
      <h3>Próximamente</h3>
      <p>Este módulo se construye en la Fase ${modulo.fase} del plan.<br>
      Revisa <code>INDICE.html</code> para ver el progreso.</p>
    </div>`;
}

async function vistaInicio() {
  const root = document.getElementById("view-root");
  root.innerHTML = `<div class="topbar"><h2>${Icon("home")} Inicio</h2></div><div class="card">Cargando…</div>`;

  try {
    const config = ESTADO.config;
    const [presupuesto, invitados, tareas, calendario] = await Promise.all([
      Datos.get("presupuesto"),
      Datos.get("invitados"),
      Datos.get("tareas"),
      Datos.get("calendario"),
    ]);

    const dias = Utils.diasEntre(config.fechaEvento);
    const fechaFmt = Utils.formatFecha(config.fechaEvento);

    // Resumen financiero con el modelo de fondo dinámico (mismo cálculo que el módulo).
    const pres = ModPresupuesto.calcular(presupuesto, config.fechaEvento);
    const pctPagado = pres.costoTotal > 0 ? Math.min(100, Math.round((pres.pagadoTotal / pres.costoTotal) * 100)) : 0;

    const personas = (i) => 1 + (Number(i.acompanantes) || 0);
    const totalInvitados = (invitados.items || []).filter((i) => i.confirmacion !== "no").reduce((a, i) => a + personas(i), 0);
    const confirmados = (invitados.items || []).filter((i) => i.confirmacion === "si").reduce((a, i) => a + personas(i), 0);

    const vencCalendario = (calendario.items || []).map((e) => ({ titulo: e.titulo, fecha: e.fecha }));
    const vencPresupuesto = (presupuesto.gastos || [])
      .filter((g) => g.fechaPago && g.tipoPago !== "externo" && (Number(g.costoTotal) || 0) > (g.pagos || []).reduce((s, p) => s + (Number(p.monto) || 0), 0))
      .map((g) => ({ titulo: `Pago: ${g.nombre}`, fecha: g.fechaPago }));
    const proximos = [...vencCalendario, ...vencPresupuesto]
      .filter((e) => e.fecha)
      .sort((a, b) => a.fecha.localeCompare(b.fecha))
      .slice(0, 5);

    const tareasPendientes = (tareas.items || [])
      .filter((t) => t.estado !== "hecho")
      .sort((a, b) => (a.fechaLimite || "").localeCompare(b.fechaLimite || ""))
      .slice(0, 5);

    root.innerHTML = `
      <div class="topbar">
        <div>
          <h2>Hola ${Utils.escapeHtml(config.pareja.novia)} &amp; ${Utils.escapeHtml(config.pareja.novio)}</h2>
          <div class="muted">${fechaFmt}</div>
        </div>
      </div>

      <div class="grid cols-4 grid-kpi">
        <div class="card kpi">
          <div class="value">${dias >= 0 ? dias : 0}</div>
          <div class="label">días para el gran día</div>
        </div>
        <div class="card kpi">
          <div class="value">${Utils.formatCLP(pres.cuotaEnUso)}</div>
          <div class="label">cuota mensual · falta ${Utils.formatCLP(pres.faltaReunir)}</div>
        </div>
        <div class="card kpi">
          <div class="value">${confirmados}/${totalInvitados}</div>
          <div class="label">personas confirmadas</div>
        </div>
        <div class="card kpi">
          <div class="value">${tareasPendientes.length}</div>
          <div class="label">tareas pendientes</div>
        </div>
      </div>

      <div class="card" style="margin-top:16px">
        <div style="display:flex;justify-content:space-between;margin-bottom:8px">
          <b>Presupuesto pagado</b><span class="muted">${pctPagado}%</span>
        </div>
        <div class="bar-track"><div class="bar-fill" style="width:${pctPagado}%"></div></div>
      </div>

      <div class="grid cols-2" style="margin-top:16px">
        <div class="card">
          <h3>Próximos vencimientos</h3>
          ${
            proximos.length === 0
              ? `<div class="muted" style="font-size:13px">Sin vencimientos cargados todavía.</div>`
              : proximos
                  .map(
                    (e) => `
              <div class="file-row">
                <span>${Utils.escapeHtml(e.titulo)}</span>
                <span class="muted" style="font-size:12px">${Utils.formatFechaCorta(e.fecha)}</span>
              </div>`
                  )
                  .join("")
          }
        </div>
        <div class="card">
          <h3>Tareas pendientes</h3>
          ${
            tareasPendientes.length === 0
              ? `<div class="muted" style="font-size:13px">Sin tareas pendientes cargadas todavía.</div>`
              : tareasPendientes
                  .map(
                    (t) => `
              <div class="file-row">
                <span>${Utils.escapeHtml(t.titulo)}</span>
                <span class="muted" style="font-size:12px">${t.fechaLimite ? Utils.formatFechaCorta(t.fechaLimite) : "—"}</span>
              </div>`
                  )
                  .join("")
          }
        </div>
      </div>

      <div class="card" style="margin-top:16px">
        <h3>Accesos rápidos</h3>
        <div class="grid cols-4">
          ${MODULOS.filter((m) => m.id !== "inicio")
            .map((m) => `<div class="btn" style="justify-content:flex-start" onclick="location.hash='${m.id}'">${Icon(m.icon,"icon-sm")} ${m.label}</div>`)
            .join("")}
        </div>
      </div>`;
  } catch (err) {
    root.innerHTML = `<div class="card"><b>No se pudo conectar con el servidor local.</b><br>
      <span class="muted">${err.message}</span></div>`;
  }
}

function render() {
  renderSidebar();
  renderBottomNav();
  const id = rutaActual();
  const modulo = MODULOS.find((m) => m.id === id) || MODULOS[0];

  if (modulo.id === "inicio") {
    vistaInicio();
  } else if (RENDERERS[modulo.id]) {
    RENDERERS[modulo.id]();
  } else {
    document.getElementById("view-root").innerHTML = vistaPlaceholder(modulo);
  }
}

window.actualizarConfigGlobal = function (config) {
  ESTADO.config = config;
  renderSidebar();
  if (rutaActual() === "inicio") vistaInicio();
};

async function bootstrap() {
  try {
    ESTADO.config = await Datos.get("config");
  } catch (err) {
    ESTADO.config = {
      pareja: { novia: "Cathi", novio: "Mati" },
      fechaEvento: "2027-11-20",
      moneda: "CLP",
      tema: "claro",
      maxInvitados: 70,
      presupuestoTotal: 0,
    };
  }
  document.documentElement.setAttribute("data-theme", ESTADO.config.tema === "oscuro" ? "dark" : "light");
  wireSidebarMobile();
  render();
}

window.addEventListener("hashchange", () => { cerrarSidebarMobile(); render(); });
window.addEventListener("DOMContentLoaded", bootstrap);
