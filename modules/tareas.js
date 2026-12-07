const ModTareas = (() => {
  let data = null;
  let rootEl = null;
  let filtroEstado = "todos";
  let filtroPrioridad = "todas";

  const PRIORIDADES = {
    alta: { label: "Alta", clase: "red" },
    media: { label: "Media", clase: "amber" },
    baja: { label: "Baja", clase: "neutral" },
  };
  const ESTADOS = {
    pendiente: { label: "Pendiente", clase: "neutral" },
    "en-proceso": { label: "En proceso", clase: "amber" },
    hecho: { label: "Hecho", clase: "green" },
  };

  function estaVencida(t) {
    return t.estado !== "hecho" && t.fechaLimite && Utils.diasEntre(t.fechaLimite) < 0;
  }

  function badgeFecha(t) {
    if (!t.fechaLimite) return `<span class="muted" style="font-size:12px">—</span>`;
    if (t.estado === "hecho") return `<span class="muted" style="font-size:12px">${Utils.formatFechaCorta(t.fechaLimite)}</span>`;
    const dias = Utils.diasEntre(t.fechaLimite);
    if (dias < 0) return `<span class="badge red">Vencida · ${Utils.formatFechaCorta(t.fechaLimite)}</span>`;
    if (dias <= 7) return `<span class="badge amber">${Utils.formatFechaCorta(t.fechaLimite)}</span>`;
    return `<span class="muted" style="font-size:12px">${Utils.formatFechaCorta(t.fechaLimite)}</span>`;
  }

  function stats() {
    const items = data.items;
    return {
      total: items.length,
      pendientes: items.filter((t) => t.estado !== "hecho").length,
      hechas: items.filter((t) => t.estado === "hecho").length,
      vencidas: items.filter(estaVencida).length,
    };
  }

  function filtrar() {
    let items = [...data.items];
    if (filtroEstado !== "todos") items = items.filter((t) => t.estado === filtroEstado);
    if (filtroPrioridad !== "todas") items = items.filter((t) => t.prioridad === filtroPrioridad);
    return items.sort((a, b) => {
      if (a.estado === "hecho" && b.estado !== "hecho") return 1;
      if (b.estado === "hecho" && a.estado !== "hecho") return -1;
      return (a.fechaLimite || "9999").localeCompare(b.fechaLimite || "9999");
    });
  }

  function template() {
    const s = stats();
    const items = filtrar();
    return `
      <div class="topbar">
        <div><h2>${Icon("check-circle")} Tareas</h2><div class="muted">Checklist de planificación</div></div>
        <button class="btn btn-primary" data-action="nueva">+ Nueva tarea</button>
      </div>

      <div class="card">
        <div class="stat-inline">
          <div class="s"><span class="n">${s.total}</span><span class="l">total</span></div>
          <div class="s"><span class="n">${s.pendientes}</span><span class="l">pendientes</span></div>
          <div class="s"><span class="n">${s.hechas}</span><span class="l">hechas</span></div>
          <div class="s"><span class="n" style="${s.vencidas > 0 ? "color:var(--red)" : ""}">${s.vencidas}</span><span class="l">vencidas</span></div>
        </div>
      </div>

      <div class="card" style="margin-top:16px">
        <div class="filters">
          <select class="input" id="filtro-estado">
            <option value="todos" ${filtroEstado === "todos" ? "selected" : ""}>Todos los estados</option>
            ${Object.entries(ESTADOS).map(([k, v]) => `<option value="${k}" ${filtroEstado === k ? "selected" : ""}>${v.label}</option>`).join("")}
          </select>
          <select class="input" id="filtro-prioridad">
            <option value="todas" ${filtroPrioridad === "todas" ? "selected" : ""}>Todas las prioridades</option>
            ${Object.entries(PRIORIDADES).map(([k, v]) => `<option value="${k}" ${filtroPrioridad === k ? "selected" : ""}>${v.label}</option>`).join("")}
          </select>
        </div>
        ${
          items.length === 0
            ? `<div class="empty-state"><div class="ic">${Icon("check-circle","icon-lg")}</div>No hay tareas que coincidan.</div>`
            : `<table class="table">
          <thead><tr><th></th><th>Tarea</th><th>Responsable</th><th>Prioridad</th><th>Vence</th><th>Estado</th><th></th></tr></thead>
          <tbody>
            ${items
              .map(
                (t) => `
              <tr class="${estaVencida(t) ? "proj-row-alert" : ""}">
                <td><input type="checkbox" data-action="toggle-hecho" data-id="${t.id}" ${t.estado === "hecho" ? "checked" : ""}></td>
                <td>
                  <span style="${t.estado === "hecho" ? "text-decoration:line-through;color:var(--muted)" : ""}">${Utils.escapeHtml(t.titulo)}</span>
                  ${t.categoria ? `<div class="muted" style="font-size:12px">${Utils.escapeHtml(t.categoria)}</div>` : ""}
                </td>
                <td>${Utils.escapeHtml(t.responsable) || "—"}</td>
                <td><span class="badge ${PRIORIDADES[t.prioridad]?.clase || "neutral"}">${PRIORIDADES[t.prioridad]?.label || t.prioridad}</span></td>
                <td>${badgeFecha(t)}</td>
                <td><span class="badge ${ESTADOS[t.estado]?.clase || "neutral"}">${ESTADOS[t.estado]?.label || t.estado}</span></td>
                <td style="text-align:right; white-space:nowrap">
                  <button class="btn btn-ghost btn-sm" data-action="editar" data-id="${t.id}">Editar</button>
                  <button class="btn btn-ghost btn-sm btn-danger" data-action="borrar" data-id="${t.id}">Borrar</button>
                </td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>`
        }
      </div>`;
  }

  function modalTarea(item) {
    const editando = !!item;
    const it = item || { id: Datos.uuid(), titulo: "", responsable: "", fechaLimite: "", prioridad: "media", estado: "pendiente", categoria: "" };
    UI.abrirModal(`
      <div class="modal-head"><h3>${editando ? "Editar tarea" : "Nueva tarea"}</h3>
        <button class="btn btn-ghost btn-sm" onclick="UI.cerrarModal()">${Icon("x","icon-sm")}</button></div>
      <form id="form-tarea">
        <div class="field">
          <label class="field-label">Título</label>
          <input class="input" name="titulo" value="${Utils.escapeHtml(it.titulo)}" required>
        </div>
        <div class="grid cols-2">
          <div class="field">
            <label class="field-label">Responsable</label>
            <input class="input" name="responsable" value="${Utils.escapeHtml(it.responsable)}">
          </div>
          <div class="field">
            <label class="field-label">Categoría (opcional)</label>
            <input class="input" name="categoria" value="${Utils.escapeHtml(it.categoria || "")}">
          </div>
        </div>
        <div class="grid cols-2">
          <div class="field">
            <label class="field-label">Fecha límite</label>
            <input class="input" type="date" name="fechaLimite" value="${it.fechaLimite || ""}">
          </div>
          <div class="field">
            <label class="field-label">Prioridad</label>
            <select class="input" name="prioridad">
              ${Object.entries(PRIORIDADES).map(([k, v]) => `<option value="${k}" ${it.prioridad === k ? "selected" : ""}>${v.label}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="field">
          <label class="field-label">Estado</label>
          <select class="input" name="estado">
            ${Object.entries(ESTADOS).map(([k, v]) => `<option value="${k}" ${it.estado === k ? "selected" : ""}>${v.label}</option>`).join("")}
          </select>
        </div>
        <button class="btn btn-primary" type="submit">${editando ? "Guardar cambios" : "Crear tarea"}</button>
      </form>
    `);
    document.getElementById("form-tarea").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      it.titulo = fd.get("titulo").trim();
      it.responsable = fd.get("responsable").trim();
      it.categoria = fd.get("categoria").trim();
      it.fechaLimite = fd.get("fechaLimite");
      it.prioridad = fd.get("prioridad");
      it.estado = fd.get("estado");
      if (!editando) data.items.push(it);
      await Datos.guardar("tareas", data);
      UI.cerrarModal();
      paint();
      toast(editando ? "Tarea actualizada" : "Tarea creada");
    });
  }

  function paint() {
    rootEl.innerHTML = `<div id="tareas-root">${template()}</div>`;
    const cont = document.getElementById("tareas-root");
    cont.addEventListener("click", onClick);
    cont.querySelector("#filtro-estado")?.addEventListener("change", (e) => {
      filtroEstado = e.target.value;
      paint();
    });
    cont.querySelector("#filtro-prioridad")?.addEventListener("change", (e) => {
      filtroPrioridad = e.target.value;
      paint();
    });
  }

  async function onClick(e) {
    const chk = e.target.closest('[data-action="toggle-hecho"]');
    if (chk) {
      const it = data.items.find((x) => x.id === chk.dataset.id);
      if (it) {
        it.estado = chk.checked ? "hecho" : "pendiente";
        await Datos.guardar("tareas", data);
        paint();
      }
      return;
    }
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const accion = btn.dataset.action;
    if (accion === "nueva") modalTarea(null);
    else if (accion === "editar") {
      const it = data.items.find((x) => x.id === btn.dataset.id);
      if (it) modalTarea(it);
    } else if (accion === "borrar") {
      if (confirm("¿Borrar esta tarea?")) {
        data.items = data.items.filter((x) => x.id !== btn.dataset.id);
        await Datos.guardar("tareas", data);
        paint();
        toast("Tarea borrada");
      }
    }
  }

  async function render(root) {
    rootEl = root;
    root.innerHTML = `<div class="card">Cargando…</div>`;
    data = await Datos.get("tareas");
    if (!data.items) data.items = [];
    filtroEstado = "todos";
    filtroPrioridad = "todas";
    paint();
  }

  return { render };
})();
