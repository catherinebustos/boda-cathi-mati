const ModInvitados = (() => {
  let data = null;
  let rootEl = null;
  let filtroGrupo = "";
  let filtroEstado = "";
  let busqueda = "";

  const CONF = {
    pendiente: { label: "Pendiente", clase: "neutral" },
    si: { label: "Confirmado", clase: "green" },
    no: { label: "No asiste", clase: "red" },
  };

  const num = (x) => Number(x) || 0;
  const personas = (it) => 1 + num(it.acompanantes);

  function stats() {
    const items = data.items || [];
    let totPersonas = 0, confPersonas = 0, pendGrupos = 0, noPersonas = 0;
    items.forEach((it) => {
      const p = personas(it);
      if (it.confirmacion === "si") confPersonas += p;
      else if (it.confirmacion === "no") noPersonas += p;
      else pendGrupos += 1;
      if (it.confirmacion !== "no") totPersonas += p;
    });
    return { grupos: items.length, totPersonas, confPersonas, pendGrupos, noPersonas };
  }

  function filtrar() {
    let items = [...(data.items || [])];
    if (filtroGrupo) items = items.filter((i) => i.grupo === filtroGrupo);
    if (filtroEstado) items = items.filter((i) => (i.confirmacion || "pendiente") === filtroEstado);
    if (busqueda) {
      const q = busqueda.toLowerCase();
      items = items.filter((i) => (i.nombre || "").toLowerCase().includes(q));
    }
    return items.sort((a, b) => (a.grupo || "").localeCompare(b.grupo || "") || (a.nombre || "").localeCompare(b.nombre || ""));
  }

  function avisoCupo(s) {
    const max = num((window.ESTADO && ESTADO.config && ESTADO.config.maxInvitados) || 70);
    const objetivo = 60;
    if (s.totPersonas > max) return `<div class="alert danger"><span class="ic">${Icon("alert-octagon")}</span><div>Vas en <b>${s.totPersonas}</b> personas, por sobre el máximo de <b>${max}</b>. Habría que recortar la lista.</div></div>`;
    if (s.totPersonas > objetivo) return `<div class="alert warn"><span class="ic">${Icon("alert-triangle")}</span><div>Vas en <b>${s.totPersonas}</b> personas. Estás sobre el objetivo de ${objetivo} y te acercas al máximo de ${max}.</div></div>`;
    return "";
  }

  function template() {
    const s = stats();
    const items = filtrar();
    const grupos = data.grupos || [];
    const opt = (v, txt, sel) => `<option value="${Utils.escapeHtml(v)}" ${sel === v ? "selected" : ""}>${Utils.escapeHtml(txt)}</option>`;
    return `
      <div class="topbar">
        <div><h2>${Icon("users")} Invitados</h2><div class="muted">Lista, confirmaciones y acompañantes</div></div>
        <button class="btn btn-primary" data-action="nuevo">+ Nuevo invitado</button>
      </div>

      <div class="card">
        <div class="stat-inline">
          <div class="s"><span class="n">${s.confPersonas}</span><span class="l">personas confirmadas</span></div>
          <div class="s"><span class="n">${s.totPersonas}</span><span class="l">total estimado (sin los "no")</span></div>
          <div class="s"><span class="n">${s.pendGrupos}</span><span class="l">invitaciones sin responder</span></div>
          <div class="s"><span class="n">${s.grupos}</span><span class="l">invitaciones</span></div>
        </div>
        <div style="margin-top:14px">${avisoCupo(s)}</div>
      </div>

      <div class="card" style="margin-top:16px">
        <div class="filters">
          <input class="input" id="inv-busqueda" placeholder="Buscar por nombre…" value="${Utils.escapeHtml(busqueda)}" style="min-width:200px">
          <select class="input" data-filtro="grupo"><option value="">Todos los grupos</option>${grupos.map((g) => opt(g, g, filtroGrupo)).join("")}</select>
          <select class="input" data-filtro="estado">
            <option value="">Todos los estados</option>
            ${Object.entries(CONF).map(([k, v]) => opt(k, v.label, filtroEstado)).join("")}
          </select>
          <button class="btn btn-sm" data-action="gestionar-grupos">Grupos</button>
          <button class="btn btn-sm" data-action="exportar">Exportar CSV</button>
          <label class="btn btn-sm" style="cursor:pointer">Importar CSV<input type="file" id="input-importar-csv" accept=".csv" style="display:none"></label>
        </div>
        <div class="muted" style="font-size:11.5px;margin-top:6px">El CSV puede venir de Excel (Guardar como → CSV): usa columnas Nombre, Grupo, Acompanantes, Confirmacion, Restricciones, Contacto, Nota (no todas son obligatorias).</div>
        ${
          items.length === 0
            ? `<div class="empty-state"><div class="ic">${Icon("users","icon-lg")}</div>${(data.items || []).length === 0 ? "Aún no hay invitados. Agrega el primero o impórtalos." : "Ningún invitado coincide con el filtro."}</div>`
            : `<table class="table">
          <thead><tr><th>Invitado</th><th>Grupo</th><th>Personas</th><th>Confirmación</th><th>Restricciones</th><th>Contacto</th><th></th></tr></thead>
          <tbody>
            ${items.map((it) => `
              <tr>
                <td><b>${Utils.escapeHtml(it.nombre)}</b>${it.nota ? `<div class="muted" style="font-size:12px">${Utils.escapeHtml(it.nota)}</div>` : ""}</td>
                <td>${Utils.escapeHtml(it.grupo || "—")}</td>
                <td>${personas(it)}${num(it.acompanantes) > 0 ? `<span class="muted" style="font-size:11px"> (+${num(it.acompanantes)})</span>` : ""}</td>
                <td><span class="badge ${CONF[it.confirmacion || "pendiente"].clase}">${CONF[it.confirmacion || "pendiente"].label}</span></td>
                <td>${it.restricciones ? Utils.escapeHtml(it.restricciones) : "<span class='muted'>—</span>"}</td>
                <td>${it.contacto ? Utils.escapeHtml(it.contacto) : "<span class='muted'>—</span>"}</td>
                <td style="text-align:right;white-space:nowrap">
                  <button class="btn btn-ghost btn-sm" data-action="editar" data-id="${it.id}">Editar</button>
                  <button class="btn btn-ghost btn-sm btn-danger" data-action="borrar" data-id="${it.id}">${Icon("x","icon-sm")}</button>
                </td>
              </tr>`).join("")}
          </tbody>
        </table>`
        }
      </div>`;
  }

  function modalInvitado(item) {
    const editando = !!item;
    const grupos = data.grupos || [];
    const it = item || { id: Datos.uuid(), nombre: "", grupo: grupos[0] || "", acompanantes: 0, confirmacion: "pendiente", restricciones: "", contacto: "", mesaId: null, nota: "" };
    UI.abrirModal(`
      <div class="modal-head"><h3>${editando ? "Editar invitado" : "Nuevo invitado"}</h3><button class="btn btn-ghost btn-sm" onclick="UI.cerrarModal()">${Icon("x","icon-sm")}</button></div>
      <form id="form-inv">
        <div class="field"><label class="field-label">Nombre (persona o familia)</label><input class="input" name="nombre" value="${Utils.escapeHtml(it.nombre)}" required placeholder="Ej: Familia Pérez / Juan Soto"></div>
        <div class="grid cols-2">
          <div class="field"><label class="field-label">Grupo</label>
            <select class="input" name="grupo">${grupos.map((g) => `<option value="${Utils.escapeHtml(g)}" ${it.grupo === g ? "selected" : ""}>${Utils.escapeHtml(g)}</option>`).join("")}</select>
          </div>
          <div class="field"><label class="field-label">Acompañantes (además del titular)</label><input class="input" type="number" min="0" step="1" name="acompanantes" value="${num(it.acompanantes)}"></div>
        </div>
        <div class="field"><label class="field-label">Confirmación</label>
          <select class="input" name="confirmacion">${Object.entries(CONF).map(([k, v]) => `<option value="${k}" ${(it.confirmacion || "pendiente") === k ? "selected" : ""}>${v.label}</option>`).join("")}</select>
        </div>
        <div class="field"><label class="field-label">Restricciones alimentarias (opcional)</label><input class="input" name="restricciones" value="${Utils.escapeHtml(it.restricciones || "")}" placeholder="Ej: vegetariano, sin gluten"></div>
        <div class="field"><label class="field-label">Contacto (opcional)</label><input class="input" name="contacto" value="${Utils.escapeHtml(it.contacto || "")}" placeholder="Teléfono o email"></div>
        <div class="field"><label class="field-label">Nota (opcional)</label><input class="input" name="nota" value="${Utils.escapeHtml(it.nota || "")}"></div>
        <button class="btn btn-primary" type="submit">${editando ? "Guardar cambios" : "Agregar invitado"}</button>
      </form>
    `);
    document.getElementById("form-inv").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      it.nombre = fd.get("nombre").trim();
      it.grupo = fd.get("grupo");
      it.acompanantes = Math.max(0, num(fd.get("acompanantes")));
      it.confirmacion = fd.get("confirmacion");
      it.restricciones = fd.get("restricciones").trim();
      it.contacto = fd.get("contacto").trim();
      it.nota = fd.get("nota").trim();
      if (!editando) data.items.push(it);
      await Datos.guardar("invitados", data);
      UI.cerrarModal();
      toast(editando ? "Invitado actualizado" : "Invitado agregado");
      paint();
    });
  }

  function modalGrupos() {
    const grupos = data.grupos || [];
    UI.abrirModal(`
      <div class="modal-head"><h3>Grupos de invitados</h3><button class="btn btn-ghost btn-sm" onclick="UI.cerrarModal()">${Icon("x","icon-sm")}</button></div>
      <div id="grupos-lista">
        ${grupos.map((g, i) => `
          <div class="file-row">
            <span>${Utils.escapeHtml(g)}</span>
            <button class="btn btn-ghost btn-sm btn-danger" data-gaccion="del" data-i="${i}">${Icon("x","icon-sm")}</button>
          </div>`).join("")}
      </div>
      <form id="form-grupo" style="margin-top:12px;display:flex;gap:8px">
        <input class="input" name="nombre" placeholder="Nuevo grupo" required>
        <button class="btn btn-primary" type="submit">Añadir</button>
      </form>
    `);
    const cont = document.getElementById("modal-backdrop");
    cont.addEventListener("click", async (e) => {
      const b = e.target.closest("[data-gaccion]");
      if (!b) return;
      const i = Number(b.dataset.i);
      data.grupos.splice(i, 1);
      await Datos.guardar("invitados", data);
      modalGrupos();
      paint();
    });
    document.getElementById("form-grupo").addEventListener("submit", async (e) => {
      e.preventDefault();
      const nombre = new FormData(e.target).get("nombre").trim();
      if (!nombre) return;
      if (!data.grupos) data.grupos = [];
      if (!data.grupos.includes(nombre)) data.grupos.push(nombre);
      await Datos.guardar("invitados", data);
      modalGrupos();
      paint();
    });
  }

  function exportarCSV() {
    const items = data.items || [];
    const cab = ["Nombre", "Grupo", "Acompanantes", "Personas", "Confirmacion", "Restricciones", "Contacto", "Nota"];
    const filas = items.map((it) => [it.nombre, it.grupo, num(it.acompanantes), personas(it), CONF[it.confirmacion || "pendiente"].label, it.restricciones || "", it.contacto || "", it.nota || ""]);
    const esc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`;
    const csv = "﻿" + [cab, ...filas].map((r) => r.map(esc).join(",")).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "invitados.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast("CSV descargado");
  }

  // Parser CSV mínimo: soporta comillas, comas dentro de comillas y comillas escapadas (""),
  // y separadores \r\n o \n. Suficiente para archivos exportados por Excel/Sheets.
  function parseCSV(texto) {
    const filas = [];
    let fila = [], campo = "", enComillas = false;
    const s = texto.replace(/^﻿/, "");
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (enComillas) {
        if (c === '"') {
          if (s[i + 1] === '"') { campo += '"'; i++; }
          else enComillas = false;
        } else campo += c;
      } else if (c === '"') enComillas = true;
      else if (c === ",") { fila.push(campo); campo = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && s[i + 1] === "\n") i++;
        fila.push(campo);
        filas.push(fila);
        fila = [];
        campo = "";
      } else campo += c;
    }
    if (campo !== "" || fila.length > 0) { fila.push(campo); filas.push(fila); }
    return filas.filter((f) => f.some((v) => v.trim() !== ""));
  }

  const CONF_DESDE_TEXTO = { si: "si", sí: "si", confirmado: "si", yes: "si", no: "no", "no asiste": "no", pendiente: "pendiente" };

  async function importarCSV(file) {
    const texto = await file.text();
    const filas = parseCSV(texto);
    if (filas.length < 2) { toast("El CSV está vacío"); return; }
    const cab = filas[0].map((h) => h.trim().toLowerCase());
    const idx = (nombres) => nombres.map((n) => cab.indexOf(n)).find((i) => i >= 0);
    const iNombre = idx(["nombre"]);
    const iGrupo = idx(["grupo"]);
    const iAcomp = idx(["acompanantes", "acompañantes"]);
    const iConf = idx(["confirmacion", "confirmación"]);
    const iRestr = idx(["restricciones"]);
    const iContacto = idx(["contacto"]);
    const iNota = idx(["nota"]);

    if (iNombre === undefined) {
      toast('El CSV necesita al menos una columna "Nombre"');
      return;
    }

    let agregados = 0;
    for (let r = 1; r < filas.length; r++) {
      const fila = filas[r];
      const nombre = (fila[iNombre] || "").trim();
      if (!nombre) continue;
      const grupo = iGrupo !== undefined ? (fila[iGrupo] || "").trim() : "";
      if (grupo && !data.grupos.includes(grupo)) data.grupos.push(grupo);
      const confTexto = iConf !== undefined ? (fila[iConf] || "").trim().toLowerCase() : "";
      data.items.push({
        id: Datos.uuid(),
        nombre,
        grupo: grupo || data.grupos[0] || "",
        acompanantes: iAcomp !== undefined ? Math.max(0, num(fila[iAcomp])) : 0,
        confirmacion: CONF_DESDE_TEXTO[confTexto] || "pendiente",
        restricciones: iRestr !== undefined ? (fila[iRestr] || "").trim() : "",
        contacto: iContacto !== undefined ? (fila[iContacto] || "").trim() : "",
        mesaId: null,
        nota: iNota !== undefined ? (fila[iNota] || "").trim() : "",
      });
      agregados++;
    }
    if (agregados === 0) { toast("No se encontraron filas válidas para importar"); return; }
    await Datos.guardar("invitados", data);
    paint();
    toast(`${agregados} invitado(s) importado(s)`);
  }

  function paint() {
    rootEl.innerHTML = `<div id="invitados-root">${template()}</div>`;
    const cont = document.getElementById("invitados-root");
    cont.addEventListener("click", onClick);
    cont.addEventListener("change", onChange);
    const bq = document.getElementById("inv-busqueda");
    if (bq) bq.addEventListener("input", (e) => {
      busqueda = e.target.value;
      // repintar sin perder foco: filtramos solo la tabla
      const cursor = e.target.selectionStart;
      paint();
      const nb = document.getElementById("inv-busqueda");
      if (nb) { nb.focus(); nb.setSelectionRange(cursor, cursor); }
    });
    document.getElementById("input-importar-csv")?.addEventListener("change", async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      await importarCSV(file);
      e.target.value = "";
    });
  }

  function onChange(e) {
    const sel = e.target.closest("[data-filtro]");
    if (!sel) return;
    if (sel.dataset.filtro === "grupo") filtroGrupo = sel.value;
    else if (sel.dataset.filtro === "estado") filtroEstado = sel.value;
    paint();
  }

  async function onClick(e) {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const a = btn.dataset.action;
    const id = btn.dataset.id;
    if (a === "nuevo") modalInvitado(null);
    else if (a === "editar") { const it = data.items.find((x) => x.id === id); if (it) modalInvitado(it); }
    else if (a === "borrar") {
      if (confirm("¿Borrar este invitado?")) {
        data.items = data.items.filter((x) => x.id !== id);
        await Datos.guardar("invitados", data);
        toast("Invitado borrado");
        paint();
      }
    } else if (a === "gestionar-grupos") modalGrupos();
    else if (a === "exportar") exportarCSV();
  }

  async function render(root) {
    rootEl = root;
    root.innerHTML = `<div class="card">Cargando…</div>`;
    data = await Datos.get("invitados");
    if (!data.items) data.items = [];
    if (!data.grupos) data.grupos = [];
    paint();
  }

  return { render };
})();
