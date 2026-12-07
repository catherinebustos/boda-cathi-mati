const ModDocumentos = (() => {
  let data = null;
  let rootEl = null;
  let proveedores = null;
  let presupuesto = null;
  let filtroTipo = "todos";

  const TIPOS = {
    contrato: { label: "Contrato", clase: "rose" },
    factura: { label: "Factura/Boleta", clase: "amber" },
    cotizacion: { label: "Cotización", clase: "neutral" },
    otro: { label: "Otro", clase: "neutral" },
  };

  function nombreProveedor(id) {
    return proveedores.items.find((p) => p.id === id)?.nombre || null;
  }
  function nombreGasto(id) {
    return presupuesto.gastos.find((g) => g.id === id)?.nombre || null;
  }

  function ordenados() {
    return [...data.items]
      .filter((d) => filtroTipo === "todos" || d.tipo === filtroTipo)
      .sort((a, b) => (b.fecha || "").localeCompare(a.fecha || ""));
  }

  function template() {
    const items = ordenados();
    return `
      <div class="topbar">
        <div><h2>${Icon("file")} Documentos</h2><div class="muted">${data.items.length} documentos guardados</div></div>
        <button class="btn btn-primary" data-action="nuevo">+ Nuevo documento</button>
      </div>

      <div class="card">
        <div class="filters">
          <select class="input" id="filtro-tipo">
            <option value="todos" ${filtroTipo === "todos" ? "selected" : ""}>Todos los tipos</option>
            ${Object.entries(TIPOS).map(([k, v]) => `<option value="${k}" ${filtroTipo === k ? "selected" : ""}>${v.label}</option>`).join("")}
          </select>
        </div>
        ${
          items.length === 0
            ? `<div class="empty-state"><div class="ic">${Icon("file","icon-lg")}</div>No hay documentos que coincidan.</div>`
            : items
                .map((d) => {
                  const prov = nombreProveedor(d.proveedorId);
                  const gasto = nombreGasto(d.presupuestoItemId);
                  return `
              <div class="file-row">
                <div>
                  <b>${Utils.escapeHtml(d.nombre)}</b>
                  <span class="badge ${TIPOS[d.tipo]?.clase || "neutral"}" style="margin-left:6px">${TIPOS[d.tipo]?.label || d.tipo}</span>
                  <div class="muted" style="font-size:12px;margin-top:2px">
                    ${d.fecha ? Utils.formatFechaCorta(d.fecha) : "—"}
                    ${prov ? ` · ${Icon("handshake","icon-sm")} ${Utils.escapeHtml(prov)}` : ""}
                    ${gasto ? ` · ${Icon("wallet","icon-sm")} ${Utils.escapeHtml(gasto)}` : ""}
                  </div>
                </div>
                <div style="display:flex;gap:4px;align-items:center;white-space:nowrap">
                  ${d.archivo ? `<a class="btn btn-ghost btn-sm" href="${Datos.rutaArchivo(d.archivo)}" target="_blank">Ver archivo</a>` : `<span class="muted" style="font-size:12px">Sin archivo</span>`}
                  <button class="btn btn-ghost btn-sm" data-action="editar" data-id="${d.id}">Editar</button>
                  <button class="btn btn-ghost btn-sm btn-danger" data-action="borrar" data-id="${d.id}">Borrar</button>
                </div>
              </div>`;
                })
                .join("")
        }
      </div>`;
  }

  function modalDocumento(item) {
    const editando = !!item;
    const it = item || { id: Datos.uuid(), nombre: "", tipo: "contrato", proveedorId: "", presupuestoItemId: "", archivo: "", fecha: Utils.hoyISO() };
    UI.abrirModal(`
      <div class="modal-head"><h3>${editando ? "Editar documento" : "Nuevo documento"}</h3>
        <button class="btn btn-ghost btn-sm" onclick="UI.cerrarModal()">${Icon("x","icon-sm")}</button></div>
      <form id="form-documento">
        <div class="field">
          <label class="field-label">Nombre</label>
          <input class="input" name="nombre" value="${Utils.escapeHtml(it.nombre)}" required>
        </div>
        <div class="grid cols-2">
          <div class="field">
            <label class="field-label">Tipo</label>
            <select class="input" name="tipo">
              ${Object.entries(TIPOS).map(([k, v]) => `<option value="${k}" ${it.tipo === k ? "selected" : ""}>${v.label}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label class="field-label">Fecha</label>
            <input class="input" type="date" name="fecha" value="${it.fecha || ""}">
          </div>
        </div>
        <div class="field">
          <label class="field-label">Proveedor vinculado (opcional)</label>
          <select class="input" name="proveedorId">
            <option value="">— Sin vincular —</option>
            ${proveedores.items.map((p) => `<option value="${p.id}" ${it.proveedorId === p.id ? "selected" : ""}>${Utils.escapeHtml(p.nombre)}</option>`).join("")}
          </select>
        </div>
        <div class="field">
          <label class="field-label">Gasto de presupuesto vinculado (opcional)</label>
          <select class="input" name="presupuestoItemId">
            <option value="">— Sin vincular —</option>
            ${presupuesto.gastos.map((g) => `<option value="${g.id}" ${it.presupuestoItemId === g.id ? "selected" : ""}>${Utils.escapeHtml(g.nombre)}</option>`).join("")}
          </select>
        </div>
        <button class="btn btn-primary" type="submit">${editando ? "Guardar cambios" : "Crear documento"}</button>
      </form>
      <div style="margin-top:16px">
        <label class="field-label">Archivo</label>
        ${
          it.archivo
            ? `<div class="file-row"><a href="${Datos.rutaArchivo(it.archivo)}" target="_blank">${Icon("paperclip","icon-sm")} ${Utils.escapeHtml(it.archivo.split("/").pop().replace(/^\d+-/, ""))}</a>
            <button type="button" class="btn btn-ghost btn-sm btn-danger" data-action="quitar-archivo">Quitar</button></div>`
            : `<label class="btn btn-sm" style="cursor:pointer;display:inline-block">+ Adjuntar archivo<input type="file" id="input-doc-archivo" style="display:none"></label>`
        }
      </div>
    `);
    document.getElementById("form-documento").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      it.nombre = fd.get("nombre").trim();
      it.tipo = fd.get("tipo");
      it.fecha = fd.get("fecha");
      it.proveedorId = fd.get("proveedorId") || "";
      it.presupuestoItemId = fd.get("presupuestoItemId") || "";
      if (!editando) data.items.push(it);
      await Datos.guardar("documentos", data);
      UI.cerrarModal();
      paint();
      toast(editando ? "Documento actualizado" : "Documento creado");
    });
    document.getElementById("input-doc-archivo")?.addEventListener("change", async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const { ruta } = await Datos.subirArchivo(file, { tipo: "archivos", carpeta: `documentos/${it.id}` });
      it.archivo = ruta;
      if (!editando) data.items.push(it);
      await Datos.guardar("documentos", data);
      modalDocumento(it);
      paint();
      toast("Archivo adjuntado");
    });
    document.querySelector('[data-action="quitar-archivo"]')?.addEventListener("click", async () => {
      if (!confirm("¿Quitar este archivo?")) return;
      await Datos.borrarArchivo(it.archivo);
      it.archivo = "";
      await Datos.guardar("documentos", data);
      modalDocumento(it);
      paint();
    });
  }

  function paint() {
    rootEl.innerHTML = `<div id="documentos-root">${template()}</div>`;
    const cont = document.getElementById("documentos-root");
    cont.addEventListener("click", onClick);
    cont.querySelector("#filtro-tipo")?.addEventListener("change", (e) => {
      filtroTipo = e.target.value;
      paint();
    });
  }

  async function onClick(e) {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const accion = btn.dataset.action;
    if (accion === "nuevo") modalDocumento(null);
    else if (accion === "editar") {
      const it = data.items.find((x) => x.id === btn.dataset.id);
      if (it) modalDocumento(it);
    } else if (accion === "borrar") {
      const it = data.items.find((x) => x.id === btn.dataset.id);
      if (!it) return;
      if (confirm("¿Borrar este documento?")) {
        if (it.archivo) await Datos.borrarArchivo(it.archivo);
        data.items = data.items.filter((x) => x.id !== btn.dataset.id);
        await Datos.guardar("documentos", data);
        paint();
        toast("Documento borrado");
      }
    }
  }

  async function render(root) {
    rootEl = root;
    root.innerHTML = `<div class="card">Cargando…</div>`;
    [data, proveedores, presupuesto] = await Promise.all([Datos.get("documentos"), Datos.get("proveedores"), Datos.get("presupuesto")]);
    if (!data.items) data.items = [];
    if (!proveedores.items) proveedores.items = [];
    if (!presupuesto.gastos) presupuesto.gastos = [];
    filtroTipo = "todos";
    paint();
  }

  return { render };
})();
