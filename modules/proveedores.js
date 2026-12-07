const ModProveedores = (() => {
  let data = null;
  let documentos = { items: [] };
  let rootEl = null;

  let vista = "lista"; // lista | comparar | detalle
  let detalleId = null;
  let draft = null;
  let filtroCategoria = "todas";
  let filtroEstado = "todos";
  let categoriaComparar = null;

  const ESTADOS = {
    candidato: { label: "Candidato", clase: "neutral" },
    negociacion: { label: "En negociación", clase: "amber" },
    contratado: { label: "Contratado", clase: "green" },
    descartado: { label: "Descartado", clase: "red" },
  };

  function badgeEstado(estado) {
    const e = ESTADOS[estado] || ESTADOS.candidato;
    return `<span class="badge ${e.clase}">${e.label}</span>`;
  }

  function estrellas(n) {
    n = Math.max(0, Math.min(5, Number(n) || 0));
    return "★".repeat(n) + "☆".repeat(5 - n);
  }

  function totalServicios(p) {
    return (p.servicios || []).filter((s) => s.incluido).reduce((a, s) => a + (Number(s.costo) || 0), 0);
  }

  function it_actual() {
    return detalleId === null ? draft : data.items.find((x) => x.id === detalleId);
  }

  function crearProveedorVacio() {
    return {
      id: Datos.uuid(),
      categoriaId: data.categorias[0]?.id || "",
      nombre: "",
      contacto: { telefono: "", email: "", web: "", instagram: "" },
      estado: "candidato",
      calificacion: 0,
      servicios: [],
      costoTotal: 0,
      notas: "",
      imagenes: [],
      archivos: [],
      creadoEn: Utils.hoyISO(),
    };
  }

  function tabsHtml(activo) {
    return `<div class="tabs">
      <button type="button" class="tab-btn ${activo === "lista" ? "active" : ""}" data-action="tab-lista">Lista</button>
      <button type="button" class="tab-btn ${activo === "comparar" ? "active" : ""}" data-action="tab-comparar">Comparar</button>
    </div>`;
  }

  function templateLista() {
    const cats = data.categorias;
    let items = data.items;
    if (filtroCategoria !== "todas") items = items.filter((p) => p.categoriaId === filtroCategoria);
    if (filtroEstado !== "todos") items = items.filter((p) => p.estado === filtroEstado);

    return `
      <div class="topbar">
        <div><h2>${Icon("handshake")} Proveedores</h2><div class="muted">${data.items.length} proveedores cargados</div></div>
        <div style="display:flex;gap:8px">
          <button class="btn" data-action="gestionar-categorias">Categorías</button>
          <button class="btn btn-primary" data-action="nuevo-proveedor">+ Nuevo proveedor</button>
        </div>
      </div>
      ${tabsHtml("lista")}
      <div class="card" style="margin-bottom:16px">
        <div class="grid cols-2">
          <div class="field">
            <label class="field-label">Categoría</label>
            <select class="input" id="filtro-categoria">
              <option value="todas">Todas</option>
              ${cats.map((c) => `<option value="${c.id}" ${filtroCategoria === c.id ? "selected" : ""}>${Utils.escapeHtml(c.nombre)}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label class="field-label">Estado</label>
            <select class="input" id="filtro-estado">
              <option value="todos">Todos</option>
              ${Object.entries(ESTADOS).map(([k, v]) => `<option value="${k}" ${filtroEstado === k ? "selected" : ""}>${v.label}</option>`).join("")}
            </select>
          </div>
        </div>
      </div>
      ${
        items.length === 0
          ? `<div class="card empty-state"><div class="ic">${Icon("handshake","icon-lg")}</div>No hay proveedores que coincidan con el filtro.</div>`
          : `<div class="grid cols-3">
        ${items
          .map((p) => {
            const cat = cats.find((c) => c.id === p.categoriaId);
            const foto =
              p.imagenes && p.imagenes[0]
                ? `<img src="${Datos.rutaArchivo(p.imagenes[0])}" style="width:100%;height:110px;object-fit:cover;border-radius:8px;margin-bottom:10px">`
                : `<div style="width:100%;height:110px;border-radius:8px;margin-bottom:10px;background:var(--bg-alt);display:flex;align-items:center;justify-content:center;color:var(--muted)">${Icon("handshake","icon-lg")}</div>`;
            return `
            <div class="card provider-card" style="cursor:pointer" data-action="ver" data-id="${p.id}">
              ${foto}
              <div style="display:flex;justify-content:space-between;align-items:start;gap:6px">
                <div>
                  <b>${Utils.escapeHtml(p.nombre) || "(Sin nombre)"}</b>
                  <div class="muted" style="font-size:12px">${cat ? Utils.escapeHtml(cat.nombre) : "Sin categoría"}</div>
                </div>
                ${badgeEstado(p.estado)}
              </div>
              <div class="stars" style="margin-top:6px">${estrellas(p.calificacion)}</div>
              <div style="margin-top:6px;font-weight:700;color:var(--accent-dark)">${Utils.formatCLP(totalServicios(p))}</div>
            </div>`;
          })
          .join("")}
      </div>`
      }`;
  }

  function templateComparar() {
    const cats = data.categorias;
    if ((!categoriaComparar || !cats.find((c) => c.id === categoriaComparar)) && cats.length) categoriaComparar = cats[0].id;
    const provs = data.items.filter((p) => p.categoriaId === categoriaComparar);

    return `
      <div class="topbar"><div><h2>${Icon("handshake")} Proveedores</h2></div></div>
      ${tabsHtml("comparar")}
      <div class="card">
        <div class="field" style="max-width:320px">
          <label class="field-label">Categoría a comparar</label>
          <select class="input" id="select-comparar-categoria">
            ${cats.map((c) => `<option value="${c.id}" ${c.id === categoriaComparar ? "selected" : ""}>${Utils.escapeHtml(c.nombre)}</option>`).join("")}
          </select>
        </div>
        ${
          provs.length === 0
            ? `<div class="empty-state"><div class="ic">${Icon("handshake","icon-lg")}</div>No hay proveedores en esta categoría todavía.</div>`
            : `<div style="overflow-x:auto"><table class="table">
          <thead><tr><th>Proveedor</th><th>Estado</th><th>Calificación</th><th>Servicios incluidos</th><th>Costo total</th></tr></thead>
          <tbody>
            ${provs
              .map(
                (p) => `
              <tr>
                <td><b>${Utils.escapeHtml(p.nombre)}</b></td>
                <td>${badgeEstado(p.estado)}</td>
                <td class="stars">${estrellas(p.calificacion)}</td>
                <td>${(p.servicios || []).filter((s) => s.incluido).map((s) => Utils.escapeHtml(s.nombre)).join(", ") || "—"}</td>
                <td>${Utils.formatCLP(totalServicios(p))}</td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table></div>`
        }
      </div>`;
  }

  function templateDetalle() {
    const it = it_actual();
    const esNuevo = detalleId === null;
    const cats = data.categorias;
    const total = totalServicios(it);

    return `
      <div class="topbar">
        <div>
          <button type="button" class="btn btn-ghost btn-sm" data-action="volver">← Volver</button>
          <h2 style="margin-top:6px">${esNuevo ? "Nuevo proveedor" : Utils.escapeHtml(it.nombre) || "Proveedor"}</h2>
        </div>
        ${!esNuevo ? `<button type="button" class="btn btn-danger" data-action="eliminar-proveedor-detalle">Eliminar proveedor</button>` : ""}
      </div>

      <form id="form-proveedor">
        <div class="card">
          <div class="grid cols-2">
            <div class="field">
              <label class="field-label">Nombre del proveedor</label>
              <input class="input" name="nombre" value="${Utils.escapeHtml(it.nombre)}" required>
            </div>
            <div class="field">
              <label class="field-label">Categoría</label>
              <select class="input" name="categoriaId">
                ${cats.map((c) => `<option value="${c.id}" ${it.categoriaId === c.id ? "selected" : ""}>${Utils.escapeHtml(c.nombre)}</option>`).join("")}
              </select>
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
              <label class="field-label">Calificación</label>
              <div class="stars" style="font-size:20px">
                ${[1, 2, 3, 4, 5].map((n) => `<span style="cursor:pointer" data-action="calificar" data-val="${n}">${n <= it.calificacion ? "★" : "☆"}</span>`).join("")}
              </div>
            </div>
          </div>

          <h3 style="margin-top:6px">Contacto</h3>
          <div class="grid cols-2">
            <div class="field"><label class="field-label">Teléfono</label><input class="input" name="telefono" value="${Utils.escapeHtml(it.contacto.telefono)}"></div>
            <div class="field"><label class="field-label">Email</label><input class="input" name="email" value="${Utils.escapeHtml(it.contacto.email)}"></div>
            <div class="field"><label class="field-label">Web</label><input class="input" name="web" value="${Utils.escapeHtml(it.contacto.web)}"></div>
            <div class="field"><label class="field-label">Instagram</label><input class="input" name="instagram" value="${Utils.escapeHtml(it.contacto.instagram)}"></div>
          </div>

          <h3 style="margin-top:6px">Servicios y costos</h3>
          <div class="muted" style="font-size:12.5px;margin-bottom:8px">Marca "incluido" para elegir servicios totales o parciales de este proveedor.</div>
          <div id="servicios-rows">
            ${it.servicios
              .map(
                (s, idx) => `
              <div class="serv-row" style="display:flex;gap:8px;align-items:center;margin-bottom:8px">
                <input class="input" name="serv-nombre" placeholder="Servicio" value="${Utils.escapeHtml(s.nombre)}" style="flex:2">
                <input class="input" type="number" name="serv-costo" placeholder="Costo" value="${s.costo}" style="flex:1">
                <label style="display:flex;align-items:center;gap:4px;font-size:12.5px;white-space:nowrap">
                  <input type="checkbox" name="serv-incluido" ${s.incluido ? "checked" : ""}> Incluido
                </label>
                <button type="button" class="btn btn-ghost btn-sm btn-danger" data-action="serv-del" data-idx="${idx}">${Icon("x","icon-sm")}</button>
              </div>`
              )
              .join("")}
          </div>
          <button type="button" class="btn btn-sm" data-action="serv-add">+ Agregar servicio</button>
          <div style="margin-top:12px;font-weight:700">Costo total (servicios incluidos): <span style="color:var(--accent-dark)">${Utils.formatCLP(total)}</span></div>

          <div class="field" style="margin-top:16px">
            <label class="field-label">Notas</label>
            <textarea class="input" name="notas" rows="3">${Utils.escapeHtml(it.notas)}</textarea>
          </div>

          <button class="btn btn-primary" type="submit" style="margin-top:6px">${esNuevo ? "Crear proveedor" : "Guardar cambios"}</button>
        </div>
      </form>

      ${
        esNuevo
          ? `<div class="card" style="margin-top:16px"><p class="muted">Guarda el proveedor primero para poder adjuntar imágenes y archivos.</p></div>`
          : `<div class="grid cols-2" style="margin-top:16px">
        <div class="card">
          <label class="field-label">Imágenes</label>
          <div class="gallery">
            ${it.imagenes
              .map(
                (ruta, idx) => `
              <div class="thumb"><img src="${Datos.rutaArchivo(ruta)}"><div class="del" data-action="del-imagen" data-idx="${idx}">${Icon("x","icon-sm")}</div></div>`
              )
              .join("")}
            <label class="thumb" style="display:flex;align-items:center;justify-content:center;cursor:pointer;border:1px dashed var(--line);border-radius:8px;width:74px;height:74px;color:var(--muted);font-size:22px">
              +<input type="file" id="input-imagen" accept="image/*" style="display:none">
            </label>
          </div>
        </div>
        <div class="card">
          <label class="field-label">Archivos y contratos</label>
          ${
            it.archivos.length === 0
              ? `<div class="muted" style="font-size:13px">Sin archivos aún.</div>`
              : it.archivos
                  .map(
                    (ruta, idx) => `
              <div class="file-row">
                <a href="${Datos.rutaArchivo(ruta)}" target="_blank">${Icon("paperclip","icon-sm")} ${Utils.escapeHtml(ruta.split("/").pop().replace(/^\d+-/, ""))}</a>
                <button type="button" class="btn btn-ghost btn-sm btn-danger" data-action="del-archivo" data-idx="${idx}">Borrar</button>
              </div>`
                  )
                  .join("")
          }
          <label class="btn btn-sm" style="margin-top:10px;cursor:pointer;display:inline-block">+ Agregar archivo<input type="file" id="input-archivo" style="display:none"></label>
        </div>
      </div>
      ${templateDocumentosVinculados(it)}`
      }`;
  }

  function templateDocumentosVinculados(it) {
    const docs = (documentos.items || []).filter((d) => d.proveedorId === it.id);
    if (docs.length === 0) return "";
    return `
      <div class="card" style="margin-top:16px">
        <h3>${Icon("file","icon-sm")} Documentos vinculados</h3>
        ${docs
          .map(
            (d) => `
          <div class="file-row">
            <span>${Utils.escapeHtml(d.nombre)}${d.fecha ? ` <span class="muted" style="font-size:12px">· ${Utils.formatFechaCorta(d.fecha)}</span>` : ""}</span>
            ${d.archivo ? `<a href="${Datos.rutaArchivo(d.archivo)}" target="_blank">Ver archivo</a>` : `<span class="muted" style="font-size:12px">Sin archivo</span>`}
          </div>`
          )
          .join("")}
      </div>`;
  }

  function modalCategorias() {
    UI.abrirModal(`
      <div class="modal-head"><h3>Categorías de proveedores</h3><button class="btn btn-ghost btn-sm" onclick="UI.cerrarModal()">${Icon("x","icon-sm")}</button></div>
      <div id="lista-categorias">
        ${data.categorias
          .map(
            (c) => `
          <div class="file-row">
            <input class="input" style="max-width:70%" data-cat-id="${c.id}" value="${Utils.escapeHtml(c.nombre)}">
            <button class="btn btn-ghost btn-sm btn-danger" data-action="borrar-categoria" data-id="${c.id}">Borrar</button>
          </div>`
          )
          .join("")}
      </div>
      <div class="field" style="margin-top:14px">
        <label class="field-label">Nueva categoría</label>
        <div style="display:flex;gap:8px">
          <input class="input" id="nueva-categoria-nombre" placeholder="Ej: Animación">
          <button class="btn btn-primary btn-sm" id="btn-agregar-categoria" type="button">Agregar</button>
        </div>
      </div>
    `);

    document.getElementById("btn-agregar-categoria").addEventListener("click", async () => {
      const input = document.getElementById("nueva-categoria-nombre");
      const nombre = input.value.trim();
      if (!nombre) return;
      data.categorias.push({ id: "cat-" + Datos.uuid().slice(0, 8), nombre });
      await Datos.guardar("proveedores", data);
      modalCategorias();
      paint();
    });

    document.querySelectorAll("#lista-categorias input[data-cat-id]").forEach((inp) => {
      inp.addEventListener("change", async () => {
        const cat = data.categorias.find((c) => c.id === inp.dataset.catId);
        if (cat) {
          cat.nombre = inp.value.trim();
          await Datos.guardar("proveedores", data);
          paint();
        }
      });
    });

    document.querySelectorAll('#lista-categorias [data-action="borrar-categoria"]').forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!confirm("¿Borrar esta categoría? Los proveedores que la usaban quedarán sin categoría.")) return;
        data.categorias = data.categorias.filter((c) => c.id !== btn.dataset.id);
        await Datos.guardar("proveedores", data);
        modalCategorias();
        paint();
      });
    });
  }

  function sincronizarDesdeDOM(it) {
    const form = document.getElementById("form-proveedor");
    if (!form || !it) return;
    const fd = new FormData(form);
    it.nombre = (fd.get("nombre") || "").trim();
    it.categoriaId = fd.get("categoriaId") || it.categoriaId;
    it.estado = fd.get("estado") || it.estado;
    it.contacto.telefono = (fd.get("telefono") || "").trim();
    it.contacto.email = (fd.get("email") || "").trim();
    it.contacto.web = (fd.get("web") || "").trim();
    it.contacto.instagram = (fd.get("instagram") || "").trim();
    it.notas = (fd.get("notas") || "").trim();

    const filas = form.querySelectorAll(".serv-row");
    it.servicios = Array.from(filas).map((fila) => ({
      nombre: fila.querySelector('[name="serv-nombre"]').value.trim(),
      costo: Number(fila.querySelector('[name="serv-costo"]').value) || 0,
      incluido: fila.querySelector('[name="serv-incluido"]').checked,
    }));
    it.costoTotal = totalServicios(it);
  }

  async function onSubmitProveedor(e) {
    e.preventDefault();
    const it = it_actual();
    sincronizarDesdeDOM(it);
    if (!it.nombre) {
      toast("Ponle un nombre al proveedor");
      return;
    }
    const esNuevo = detalleId === null;
    if (esNuevo) {
      data.items.push(it);
      detalleId = it.id;
      draft = null;
    }
    await Datos.guardar("proveedores", data);
    paint();
    toast(esNuevo ? "Proveedor creado" : "Cambios guardados");
  }

  async function onImagenChange(e) {
    const file = e.target.files[0];
    if (!file) return;
    const it = it_actual();
    const { ruta } = await Datos.subirArchivo(file, { tipo: "media", carpeta: `proveedores/${it.id}` });
    it.imagenes.push(ruta);
    await Datos.guardar("proveedores", data);
    paint();
    toast("Imagen agregada");
  }

  async function onArchivoChange(e) {
    const file = e.target.files[0];
    if (!file) return;
    const it = it_actual();
    const { ruta } = await Datos.subirArchivo(file, { tipo: "archivos", carpeta: `proveedores/${it.id}` });
    it.archivos.push(ruta);
    await Datos.guardar("proveedores", data);
    paint();
    toast("Archivo agregado");
  }

  async function onClick(e) {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const accion = btn.dataset.action;

    if (accion === "tab-lista") {
      vista = "lista";
      paint();
    } else if (accion === "tab-comparar") {
      vista = "comparar";
      paint();
    } else if (accion === "nuevo-proveedor") {
      draft = crearProveedorVacio();
      detalleId = null;
      vista = "detalle";
      paint();
    } else if (accion === "ver") {
      detalleId = btn.dataset.id;
      draft = null;
      vista = "detalle";
      paint();
    } else if (accion === "volver") {
      vista = "lista";
      detalleId = null;
      draft = null;
      paint();
    } else if (accion === "gestionar-categorias") {
      modalCategorias();
    } else if (accion === "eliminar-proveedor-detalle") {
      if (confirm("¿Eliminar este proveedor? Esta acción no se puede deshacer.")) {
        data.items = data.items.filter((x) => x.id !== detalleId);
        await Datos.guardar("proveedores", data);
        vista = "lista";
        detalleId = null;
        paint();
        toast("Proveedor eliminado");
      }
    } else if (accion === "serv-add") {
      const it = it_actual();
      sincronizarDesdeDOM(it);
      it.servicios.push({ nombre: "", costo: 0, incluido: true });
      paint();
    } else if (accion === "serv-del") {
      const it = it_actual();
      sincronizarDesdeDOM(it);
      it.servicios.splice(Number(btn.dataset.idx), 1);
      paint();
    } else if (accion === "calificar") {
      const it = it_actual();
      sincronizarDesdeDOM(it);
      it.calificacion = Number(btn.dataset.val);
      paint();
    } else if (accion === "del-imagen") {
      const it = it_actual();
      const idx = Number(btn.dataset.idx);
      const ruta = it.imagenes[idx];
      if (confirm("¿Eliminar esta imagen?")) {
        await Datos.borrarArchivo(ruta);
        it.imagenes.splice(idx, 1);
        await Datos.guardar("proveedores", data);
        paint();
      }
    } else if (accion === "del-archivo") {
      const it = it_actual();
      const idx = Number(btn.dataset.idx);
      const ruta = it.archivos[idx];
      if (confirm("¿Eliminar este archivo?")) {
        await Datos.borrarArchivo(ruta);
        it.archivos.splice(idx, 1);
        await Datos.guardar("proveedores", data);
        paint();
      }
    }
  }

  // El wrapper interno se recrea en cada paint(); el listener delegado
  // se ata a ese wrapper (no a rootEl, que persiste entre módulos) para
  // que no se acumulen listeners duplicados al navegar de ida y vuelta.
  function paint() {
    let html;
    if (vista === "lista") html = templateLista();
    else if (vista === "comparar") html = templateComparar();
    else html = templateDetalle();

    rootEl.innerHTML = `<div id="proveedores-root">${html}</div>`;
    document.getElementById("proveedores-root").addEventListener("click", onClick);

    if (vista === "lista") {
      document.getElementById("filtro-categoria")?.addEventListener("change", (e) => {
        filtroCategoria = e.target.value;
        paint();
      });
      document.getElementById("filtro-estado")?.addEventListener("change", (e) => {
        filtroEstado = e.target.value;
        paint();
      });
    } else if (vista === "comparar") {
      document.getElementById("select-comparar-categoria")?.addEventListener("change", (e) => {
        categoriaComparar = e.target.value;
        paint();
      });
    } else if (vista === "detalle") {
      document.getElementById("form-proveedor")?.addEventListener("submit", onSubmitProveedor);
      document.getElementById("input-imagen")?.addEventListener("change", onImagenChange);
      document.getElementById("input-archivo")?.addEventListener("change", onArchivoChange);
    }
  }

  async function render(root) {
    rootEl = root;
    root.innerHTML = `<div class="card">Cargando…</div>`;
    data = await Datos.get("proveedores");
    if (!data.categorias) data.categorias = [];
    if (!data.items) data.items = [];
    try {
      documentos = await Datos.get("documentos");
    } catch (_) {
      documentos = { items: [] };
    }
    if (!documentos.items) documentos.items = [];
    vista = "lista";
    detalleId = null;
    draft = null;
    filtroCategoria = "todas";
    filtroEstado = "todos";
    paint();
  }

  return { render };
})();
