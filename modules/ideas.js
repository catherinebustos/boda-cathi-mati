const ModIdeas = (() => {
  let data = null;
  let rootEl = null;
  let filtroEstado = "todos";

  const ESTADOS = {
    idea: { label: "Idea", clase: "neutral" },
    "en-proceso": { label: "En proceso", clase: "amber" },
    realizado: { label: "Realizado", clase: "green" },
  };

  function totalItem(it) {
    return (Number(it.costoUnitario) || 0) * (Number(it.cantidad) || 0);
  }

  function totalGeneral() {
    return data.items.reduce((a, it) => a + totalItem(it), 0);
  }

  // Función pura reutilizable por otros módulos (p.ej. Presupuesto) sin
  // depender de que este módulo haya sido renderizado antes.
  function calcularTotal(dataIdeas) {
    return (dataIdeas.items || []).reduce((a, it) => a + (Number(it.costoUnitario) || 0) * (Number(it.cantidad) || 0), 0);
  }

  function filtrar() {
    let items = [...data.items];
    if (filtroEstado !== "todos") items = items.filter((it) => it.estado === filtroEstado);
    return items;
  }

  function template() {
    const items = filtrar();
    return `
      <div class="topbar">
        <div><h2>${Icon("gift")} Ideas y souvenirs</h2><div class="muted">${data.items.length} ideas · total estimado ${Utils.formatCLP(totalGeneral())}</div></div>
        <button class="btn btn-primary" data-action="nueva">+ Nueva idea</button>
      </div>

      <div class="card">
        <div class="filters">
          <select class="input" id="filtro-estado">
            <option value="todos" ${filtroEstado === "todos" ? "selected" : ""}>Todos los estados</option>
            ${Object.entries(ESTADOS).map(([k, v]) => `<option value="${k}" ${filtroEstado === k ? "selected" : ""}>${v.label}</option>`).join("")}
          </select>
        </div>
        ${
          items.length === 0
            ? `<div class="empty-state"><div class="ic">${Icon("gift","icon-lg")}</div>No hay ideas que coincidan.</div>`
            : `<div class="grid cols-3">
          ${items
            .map((it) => {
              const foto =
                it.imagenes && it.imagenes[0]
                  ? `<img src="${Datos.rutaArchivo(it.imagenes[0])}" style="width:100%;height:110px;object-fit:cover;border-radius:8px;margin-bottom:10px">`
                  : `<div style="width:100%;height:110px;border-radius:8px;margin-bottom:10px;background:var(--bg-alt);display:flex;align-items:center;justify-content:center;color:var(--muted)">${Icon("gift","icon-lg")}</div>`;
              return `
              <div class="card" style="cursor:pointer" data-action="ver" data-id="${it.id}">
                ${foto}
                <div style="display:flex;justify-content:space-between;align-items:start;gap:6px">
                  <b>${Utils.escapeHtml(it.titulo) || "(Sin título)"}</b>
                  <span class="badge ${ESTADOS[it.estado]?.clase || "neutral"}">${ESTADOS[it.estado]?.label || it.estado}</span>
                </div>
                <div class="muted" style="font-size:12px;margin-top:4px">${it.cantidad || 0} × ${Utils.formatCLP(it.costoUnitario)}</div>
                <div style="margin-top:6px;font-weight:700;color:var(--accent-dark)">${Utils.formatCLP(totalItem(it))}</div>
              </div>`;
            })
            .join("")}
        </div>`
        }
      </div>`;
  }

  function modalIdea(item) {
    const editando = !!item;
    const it = item || { id: Datos.uuid(), titulo: "", descripcion: "", costoUnitario: 0, cantidad: 1, estado: "idea", responsable: "", imagenes: [] };
    UI.abrirModal(`
      <div class="modal-head"><h3>${editando ? "Editar idea" : "Nueva idea"}</h3>
        <button class="btn btn-ghost btn-sm" onclick="UI.cerrarModal()">${Icon("x","icon-sm")}</button></div>
      <form id="form-idea">
        <div class="field">
          <label class="field-label">Título</label>
          <input class="input" name="titulo" value="${Utils.escapeHtml(it.titulo)}" required>
        </div>
        <div class="field">
          <label class="field-label">Descripción</label>
          <textarea class="input" name="descripcion" rows="2">${Utils.escapeHtml(it.descripcion || "")}</textarea>
        </div>
        <div class="grid cols-2">
          <div class="field">
            <label class="field-label">Costo unitario</label>
            <input class="input" type="number" name="costoUnitario" value="${it.costoUnitario}">
          </div>
          <div class="field">
            <label class="field-label">Cantidad</label>
            <input class="input" type="number" name="cantidad" value="${it.cantidad}">
          </div>
        </div>
        <div class="grid cols-2">
          <div class="field">
            <label class="field-label">Estado</label>
            <select class="input" name="estado">
              ${Object.entries(ESTADOS).map(([k, v]) => `<option value="${k}" ${it.estado === k ? "selected" : ""}>${v.label}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label class="field-label">Responsable</label>
            <input class="input" name="responsable" value="${Utils.escapeHtml(it.responsable || "")}">
          </div>
        </div>
        <button class="btn btn-primary" type="submit">${editando ? "Guardar cambios" : "Crear idea"}</button>
      </form>
      ${
        editando
          ? `<div style="margin-top:16px">
        <label class="field-label">Imágenes</label>
        <div class="gallery" id="idea-gallery">
          ${it.imagenes
            .map((ruta, idx) => `<div class="thumb"><img src="${Datos.rutaArchivo(ruta)}"><div class="del" data-action="del-imagen" data-idx="${idx}">${Icon("x","icon-sm")}</div></div>`)
            .join("")}
          <label class="thumb" style="display:flex;align-items:center;justify-content:center;cursor:pointer;border:1px dashed var(--line);border-radius:8px;width:74px;height:74px;color:var(--muted);font-size:22px">
            +<input type="file" id="input-idea-imagen" accept="image/*" style="display:none">
          </label>
        </div>
      </div>`
          : `<p class="muted" style="margin-top:10px">Guarda la idea primero para poder adjuntar imágenes.</p>`
      }
    `);
    document.getElementById("form-idea").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      it.titulo = fd.get("titulo").trim();
      it.descripcion = fd.get("descripcion").trim();
      it.costoUnitario = Number(fd.get("costoUnitario")) || 0;
      it.cantidad = Number(fd.get("cantidad")) || 0;
      it.estado = fd.get("estado");
      it.responsable = fd.get("responsable").trim();
      if (!editando) data.items.push(it);
      await Datos.guardar("ideas", data);
      UI.cerrarModal();
      paint();
      toast(editando ? "Idea actualizada" : "Idea creada");
    });
    document.getElementById("input-idea-imagen")?.addEventListener("change", async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const { ruta } = await Datos.subirArchivo(file, { tipo: "media", carpeta: `ideas/${it.id}` });
      it.imagenes.push(ruta);
      await Datos.guardar("ideas", data);
      modalIdea(it);
      paint();
      toast("Imagen agregada");
    });
    document.querySelectorAll('#idea-gallery [data-action="del-imagen"]').forEach((btn) => {
      btn.addEventListener("click", async () => {
        const idx = Number(btn.dataset.idx);
        const ruta = it.imagenes[idx];
        if (!confirm("¿Eliminar esta imagen?")) return;
        await Datos.borrarArchivo(ruta);
        it.imagenes.splice(idx, 1);
        await Datos.guardar("ideas", data);
        modalIdea(it);
        paint();
      });
    });
  }

  function paint() {
    rootEl.innerHTML = `<div id="ideas-root">${template()}</div>`;
    const cont = document.getElementById("ideas-root");
    cont.addEventListener("click", onClick);
    cont.querySelector("#filtro-estado")?.addEventListener("change", (e) => {
      filtroEstado = e.target.value;
      paint();
    });
  }

  async function onClick(e) {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const accion = btn.dataset.action;
    if (accion === "nueva") modalIdea(null);
    else if (accion === "ver") {
      const it = data.items.find((x) => x.id === btn.dataset.id);
      if (it) modalIdea(it);
    }
  }

  async function render(root) {
    rootEl = root;
    root.innerHTML = `<div class="card">Cargando…</div>`;
    data = await Datos.get("ideas");
    if (!data.items) data.items = [];
    filtroEstado = "todos";
    paint();
  }

  return { render, calcularTotal };
})();
