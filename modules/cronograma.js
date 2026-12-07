const ModCronograma = (() => {
  let data = null;
  let rootEl = null;

  function ordenados() {
    return [...data.items].sort((a, b) => (a.hora || "").localeCompare(b.hora || ""));
  }

  function template() {
    const items = ordenados();
    return `
      <div class="topbar">
        <div><h2>⏱️ Cronograma del día</h2><div class="muted">Timeline hora por hora del gran día</div></div>
        <button class="btn btn-primary" data-action="nuevo">+ Nuevo momento</button>
      </div>

      <div class="card">
        ${
          items.length === 0
            ? `<div class="empty-state"><div class="ic">⏱️</div>Aún no hay momentos cargados en el cronograma.</div>`
            : `<div class="cronograma-list">
          ${items
            .map(
              (it) => `
            <div class="cron-row">
              <div class="cron-hora">${Utils.escapeHtml(it.hora) || "—"}</div>
              <div class="cron-linea"><div class="cron-dot"></div><div class="cron-bar"></div></div>
              <div class="cron-cont">
                <div style="display:flex;justify-content:space-between;align-items:start;gap:8px">
                  <b>${Utils.escapeHtml(it.titulo)}</b>
                  <div style="white-space:nowrap">
                    <button class="btn btn-ghost btn-sm" data-action="editar" data-id="${it.id}">Editar</button>
                    <button class="btn btn-ghost btn-sm btn-danger" data-action="borrar" data-id="${it.id}">Borrar</button>
                  </div>
                </div>
                ${it.descripcion ? `<div class="muted" style="font-size:13px;margin-top:2px">${Utils.escapeHtml(it.descripcion)}</div>` : ""}
                ${it.responsable ? `<div class="muted" style="font-size:12px;margin-top:4px">${Icon("user","icon-sm")} ${Utils.escapeHtml(it.responsable)}</div>` : ""}
              </div>
            </div>`
            )
            .join("")}
        </div>`
        }
      </div>`;
  }

  function modalMomento(item) {
    const editando = !!item;
    const it = item || { id: Datos.uuid(), hora: "", titulo: "", descripcion: "", responsable: "" };
    UI.abrirModal(`
      <div class="modal-head"><h3>${editando ? "Editar momento" : "Nuevo momento"}</h3>
        <button class="btn btn-ghost btn-sm" onclick="UI.cerrarModal()">${Icon("x","icon-sm")}</button></div>
      <form id="form-momento">
        <div class="grid cols-2">
          <div class="field">
            <label class="field-label">Hora</label>
            <input class="input" type="time" name="hora" value="${it.hora || ""}" required>
          </div>
          <div class="field">
            <label class="field-label">Responsable</label>
            <input class="input" name="responsable" value="${Utils.escapeHtml(it.responsable || "")}">
          </div>
        </div>
        <div class="field">
          <label class="field-label">Título</label>
          <input class="input" name="titulo" value="${Utils.escapeHtml(it.titulo)}" required>
        </div>
        <div class="field">
          <label class="field-label">Descripción</label>
          <textarea class="input" name="descripcion" rows="3">${Utils.escapeHtml(it.descripcion || "")}</textarea>
        </div>
        <button class="btn btn-primary" type="submit">${editando ? "Guardar cambios" : "Crear momento"}</button>
      </form>
    `);
    document.getElementById("form-momento").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      it.hora = fd.get("hora");
      it.titulo = fd.get("titulo").trim();
      it.descripcion = fd.get("descripcion").trim();
      it.responsable = fd.get("responsable").trim();
      if (!editando) data.items.push(it);
      await Datos.guardar("cronograma", data);
      UI.cerrarModal();
      paint();
      toast(editando ? "Momento actualizado" : "Momento creado");
    });
  }

  function paint() {
    rootEl.innerHTML = `<div id="cronograma-root">${template()}</div>`;
    document.getElementById("cronograma-root").addEventListener("click", onClick);
  }

  async function onClick(e) {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const accion = btn.dataset.action;
    if (accion === "nuevo") modalMomento(null);
    else if (accion === "editar") {
      const it = data.items.find((x) => x.id === btn.dataset.id);
      if (it) modalMomento(it);
    } else if (accion === "borrar") {
      if (confirm("¿Borrar este momento del cronograma?")) {
        data.items = data.items.filter((x) => x.id !== btn.dataset.id);
        await Datos.guardar("cronograma", data);
        paint();
        toast("Momento borrado");
      }
    }
  }

  async function render(root) {
    rootEl = root;
    root.innerHTML = `<div class="card">Cargando…</div>`;
    data = await Datos.get("cronograma");
    if (!data.items) data.items = [];
    paint();
  }

  return { render };
})();
