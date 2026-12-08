const ModMesas = (() => {
  let data = null;         // { items: [ {id, nombre, capacidad, forma, nota} ] }
  let invitados = { items: [] };
  let rootEl = null;
  let soloConfirmados = true;
  let seleccionado = null; // invitado elegido con un toque, para sentarlo sin arrastrar

  const num = (x) => Number(x) || 0;
  const personas = (it) => 1 + num(it.acompanantes);
  const initials = (nombre) => (nombre || "").trim().split(/\s+/).slice(0, 2).map((w) => w[0] || "").join("").toUpperCase();

  const FORMAS = { redonda: "Redonda", rectangular: "Rectangular", cuadrada: "Cuadrada" };

  function invitadosAsignables() {
    let items = invitados.items || [];
    items = items.filter((i) => i.confirmacion !== "no");
    if (soloConfirmados) items = items.filter((i) => i.confirmacion === "si");
    return items;
  }

  function sinAsignar() {
    return invitadosAsignables().filter((i) => !i.mesaId);
  }
  function deMesa(mesaId) {
    return (invitados.items || []).filter((i) => i.mesaId === mesaId);
  }
  function ocupacion(mesaId) {
    return deMesa(mesaId).reduce((a, i) => a + personas(i), 0);
  }
  function nombreDe(invId) {
    const it = (invitados.items || []).find((x) => x.id === invId);
    return it ? it.nombre : "";
  }

  function chip(it, enMesa) {
    const sel = seleccionado === it.id ? " seleccionado" : "";
    return `<div class="chip${sel}" draggable="true" data-inv="${it.id}" data-action="seleccionar" role="button" tabindex="0">
      <span>${Utils.escapeHtml(it.nombre)}</span>
      ${num(it.acompanantes) > 0 ? `<span class="meta">+${num(it.acompanantes)}</span>` : ""}
      ${it.confirmacion !== "si" ? `<span class="meta" title="sin confirmar">?</span>` : ""}
      ${enMesa ? `<span class="x" data-action="quitar" data-inv="${it.id}">${Icon("x","icon-sm")}</span>` : ""}
    </div>`;
  }

  function template() {
    const mesas = data.items || [];
    const pool = sinAsignar();
    const totalAsignados = invitadosAsignables().length - pool.length;
    const cfg = (typeof ESTADO !== "undefined" && ESTADO && ESTADO.config) || null;
    const novia = cfg ? Utils.escapeHtml(cfg.pareja.novia) : "";
    const novio = cfg ? Utils.escapeHtml(cfg.pareja.novio) : "";
    const fechaFmt = cfg ? Utils.formatFecha(cfg.fechaEvento) : "";

    return `
      <div class="print-header">
        <h2 style="margin-bottom:2px">${novia} &amp; ${novio} — Plano de mesas</h2>
        <div class="muted">${fechaFmt} · ${mesas.length} mesa${mesas.length === 1 ? "" : "s"} · ${totalAsignados} personas sentadas${pool.length ? ` · ${pool.length} sin asignar` : ""}</div>
      </div>

      <div class="topbar">
        <div><h2>${Icon("table")} Mesas</h2><div class="muted">Toca una mesa para ver quién se sienta ahí. Para asignar: toca un invitado y luego la mesa (o arrástralo, en el computador)</div></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn no-print" data-action="imprimir">${Icon("print","icon-sm")} Vista imprimible</button>
          <button class="btn btn-primary no-print" data-action="nueva-mesa">+ Nueva mesa</button>
        </div>
      </div>

      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:10px">
          <div><h3 style="margin:0">Sin asignar</h3><div class="muted" style="font-size:12px">${pool.length} invitaciones · ${totalAsignados} ya sentados</div></div>
          <label class="muted no-print" style="font-size:12.5px;display:flex;align-items:center;gap:6px;cursor:pointer">
            <input type="checkbox" data-action="toggle-conf" ${soloConfirmados ? "checked" : ""}> Solo confirmados
          </label>
        </div>
        <div class="pool" data-mesa="">
          ${pool.length === 0 ? `<span class="muted" style="font-size:12.5px">Todos los invitados están asignados ${Icon("heart","icon-sm")}</span>` : pool.map((it) => chip(it, false)).join("")}
        </div>
      </div>

      ${seleccionado ? `<div class="barra-seleccion no-print">
        <span>Elegido: <b>${Utils.escapeHtml(nombreDe(seleccionado))}</b> — ahora toca la mesa donde va</span>
        <button class="btn btn-sm" data-action="cancelar-seleccion">Cancelar</button>
      </div>` : ""}

      ${
        mesas.length === 0
          ? `<div class="card" style="margin-top:16px"><div class="empty-state"><div class="ic">${Icon("table","icon-lg")}</div>Aún no hay mesas. Crea la primera y empieza a sentar a tus invitados.</div></div>`
          : `<div class="grid cols-3" style="margin-top:16px">
        ${mesas.map((m, mi) => {
          const ocup = ocupacion(m.id);
          const cap = num(m.capacidad);
          const over = cap > 0 && ocup > cap;
          const gente = deMesa(m.id);
          const asientos = Math.max(cap || 0, gente.length, 6);
          const overflow = gente.slice(asientos);
          const seats = Array.from({ length: asientos }, (_, i) => gente[i] || null);
          return `
          <div class="mesa-card ${over ? "over" : ""}" data-mesa="${m.id}" style="--stagger:${mi}">
            <div class="mesa-head">
              <div>
                <b>${Utils.escapeHtml(m.nombre)}</b>
                <div class="muted" style="font-size:11.5px">${FORMAS[m.forma] || m.forma || ""}</div>
              </div>
              <div style="display:flex;gap:4px;align-items:center">
                <button class="btn btn-ghost btn-sm no-print" data-action="editar-mesa" data-id="${m.id}">Editar</button>
                <button class="btn btn-ghost btn-sm btn-danger no-print" data-action="borrar-mesa" data-id="${m.id}">${Icon("x", "icon-sm")}</button>
              </div>
            </div>
            <div class="mesa-plan" style="--n:${asientos}">
              <div class="mesa-shape shape-${m.forma || "redonda"} ${over ? "full" : ""}"><span>${ocup}/${cap || "∞"}</span></div>
              <div class="mesa-ring">
                ${seats
                  .map((it, i) =>
                    it
                      ? `<div class="seat filled" style="--i:${i}" title="${Utils.escapeHtml(it.nombre)}">
                        <span class="seat-init">${initials(it.nombre)}</span>
                        <button class="seat-x no-print" data-action="quitar" data-inv="${it.id}" aria-label="Quitar de la mesa">${Icon("x", "icon-sm")}</button>
                      </div>`
                      : `<div class="seat empty" style="--i:${i}" aria-hidden="true"></div>`
                  )
                  .join("")}
              </div>
            </div>
            ${gente.length ? `<ol class="mesa-names print-only">${gente.map((it) => `<li>${Utils.escapeHtml(it.nombre)}${num(it.acompanantes) > 0 ? ` <span class="muted">(+${num(it.acompanantes)})</span>` : ""}</li>`).join("")}</ol>` : ""}
            ${overflow.length ? `<div class="mesa-overflow">${Icon("alert-triangle", "icon-sm")} sin silla: ${overflow.map((o) => Utils.escapeHtml(o.nombre)).join(", ")}</div>` : ""}
            ${m.nota ? `<div class="muted" style="font-size:11.5px;text-align:center">${Utils.escapeHtml(m.nota)}</div>` : ""}
          </div>`;
        }).join("")}
      </div>`
      }`;
  }

  function modalMesa(item) {
    const editando = !!item;
    const m = item || { id: Datos.uuid(), nombre: `Mesa ${(data.items || []).length + 1}`, capacidad: 8, forma: "redonda", nota: "" };
    UI.abrirModal(`
      <div class="modal-head"><h3>${editando ? "Editar mesa" : "Nueva mesa"}</h3><button class="btn btn-ghost btn-sm" onclick="UI.cerrarModal()">${Icon("x","icon-sm")}</button></div>
      <form id="form-mesa">
        <div class="field"><label class="field-label">Nombre</label><input class="input" name="nombre" value="${Utils.escapeHtml(m.nombre)}" required></div>
        <div class="grid cols-2">
          <div class="field"><label class="field-label">Capacidad (personas)</label><input class="input" type="number" min="1" step="1" name="capacidad" value="${num(m.capacidad)}"></div>
          <div class="field"><label class="field-label">Forma</label>
            <select class="input" name="forma">${Object.entries(FORMAS).map(([k, v]) => `<option value="${k}" ${m.forma === k ? "selected" : ""}>${v}</option>`).join("")}</select>
          </div>
        </div>
        <div class="field"><label class="field-label">Nota (opcional)</label><input class="input" name="nota" value="${Utils.escapeHtml(m.nota || "")}" placeholder="Ej: mesa de honor, cerca del escenario"></div>
        <button class="btn btn-primary" type="submit">${editando ? "Guardar cambios" : "Crear mesa"}</button>
      </form>
    `);
    document.getElementById("form-mesa").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      m.nombre = fd.get("nombre").trim();
      m.capacidad = Math.max(1, num(fd.get("capacidad")));
      m.forma = fd.get("forma");
      m.nota = fd.get("nota").trim();
      if (!editando) data.items.push(m);
      await Datos.guardar("mesas", data);
      UI.cerrarModal();
      toast(editando ? "Mesa actualizada" : "Mesa creada");
      paint();
    });
  }

  // Detalle de una mesa: quién está sentado ahí. Se abre al tocar la mesa
  // (cuando no hay nadie elegido para sentar — ver onClick).
  function mostrarDetalleMesa(mesaId) {
    const m = (data.items || []).find((x) => x.id === mesaId);
    if (!m) return;
    const gente = deMesa(mesaId);
    const ocup = ocupacion(mesaId);
    const cap = num(m.capacidad);
    UI.abrirModal(`
      <div class="modal-head">
        <div>
          <h3 style="margin-bottom:2px">${Utils.escapeHtml(m.nombre)}</h3>
          <div class="muted" style="font-size:12.5px">${FORMAS[m.forma] || m.forma || ""} · ${ocup}/${cap || "∞"} personas</div>
        </div>
        <button class="btn btn-ghost btn-sm" onclick="UI.cerrarModal()">${Icon("x","icon-sm")}</button>
      </div>
      ${
        gente.length === 0
          ? `<div class="empty-state" style="padding:30px 10px"><div class="ic">${Icon("users","icon-lg")}</div>Todavía no hay invitados en esta mesa.</div>`
          : `<div>${gente.map((it) => `
              <div class="file-row">
                <div>
                  <div>${Utils.escapeHtml(it.nombre)}</div>
                  ${num(it.acompanantes) > 0 ? `<div class="muted" style="font-size:12px">+${num(it.acompanantes)} acompañante${num(it.acompanantes) > 1 ? "s" : ""}</div>` : ""}
                </div>
                <button class="btn btn-ghost btn-sm btn-danger" data-action="quitar-desde-modal" data-inv="${it.id}">${Icon("x","icon-sm")}</button>
              </div>`).join("")}</div>`
      }
      <div style="display:flex;gap:8px;margin-top:16px">
        <button class="btn" type="button" id="btn-editar-desde-modal">Editar mesa</button>
      </div>
    `);
    document.getElementById("modal-backdrop").addEventListener("click", async (e) => {
      const b = e.target.closest("[data-action='quitar-desde-modal']");
      if (!b) return;
      await asignar(b.dataset.inv, null);
      toast("Invitado sin asignar");
      UI.cerrarModal();
    });
    document.getElementById("btn-editar-desde-modal").addEventListener("click", () => modalMesa(m));
  }

  async function asignar(invId, mesaId) {
    const it = (invitados.items || []).find((x) => x.id === invId);
    if (!it) return;
    it.mesaId = mesaId || null;
    await Datos.guardar("invitados", invitados);
    paint();
  }

  // --- Drag & drop nativo. El chip lleva data-inv; las zonas (pool y mesas)
  // llevan data-mesa. Soltar reasigna el invitado a esa mesa (o al pool). ---
  function wireDnD(cont) {
    let arrastrando = null;
    cont.addEventListener("dragstart", (e) => {
      const c = e.target.closest(".chip[data-inv]");
      if (!c) return;
      arrastrando = c.dataset.inv;
      c.classList.add("dragging");
      e.dataTransfer.effectAllowed = "move";
      try { e.dataTransfer.setData("text/plain", arrastrando); } catch (_) {}
    });
    cont.addEventListener("dragend", (e) => {
      const c = e.target.closest(".chip");
      if (c) c.classList.remove("dragging");
      cont.querySelectorAll(".dragover").forEach((z) => z.classList.remove("dragover"));
    });
    cont.addEventListener("dragover", (e) => {
      const zona = e.target.closest("[data-mesa]");
      if (!zona) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      cont.querySelectorAll(".dragover").forEach((z) => z.classList.remove("dragover"));
      if (zona.classList.contains("mesa-card")) zona.classList.add("dragover");
    });
    cont.addEventListener("drop", async (e) => {
      const zona = e.target.closest("[data-mesa]");
      if (!zona) return;
      e.preventDefault();
      const invId = arrastrando || e.dataTransfer.getData("text/plain");
      arrastrando = null;
      if (invId) await asignar(invId, zona.dataset.mesa);
    });
  }

  function paint() {
    rootEl.innerHTML = `<div id="mesas-root">${template()}</div>`;
    const cont = document.getElementById("mesas-root");
    cont.addEventListener("click", onClick);
    cont.addEventListener("click", onToqueZona);
    cont.addEventListener("change", onChange);
    wireDnD(cont);
  }

  function onChange(e) {
    if (e.target.closest("[data-action='toggle-conf']")) {
      soloConfirmados = e.target.checked;
      paint();
    }
  }

  async function onClick(e) {
    // Tocar la mesa (fuera de sus botones) muestra quién está sentado ahí,
    // salvo que haya un invitado elegido para sentar: ahí el toque lo sienta
    // (eso lo maneja onToqueZona, que corre después de este listener).
    const card = e.target.closest(".mesa-card");
    if (card && !seleccionado && !e.target.closest("[data-action]")) {
      mostrarDetalleMesa(card.dataset.mesa);
      return;
    }
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const a = btn.dataset.action;
    if (a === "imprimir") window.print();
    else if (a === "nueva-mesa") modalMesa(null);
    else if (a === "editar-mesa") { const m = data.items.find((x) => x.id === btn.dataset.id); if (m) modalMesa(m); }
    else if (a === "borrar-mesa") {
      if (confirm("¿Borrar esta mesa? Los invitados volverán a 'sin asignar'.")) {
        const mid = btn.dataset.id;
        data.items = data.items.filter((x) => x.id !== mid);
        (invitados.items || []).forEach((it) => { if (it.mesaId === mid) it.mesaId = null; });
        await Datos.guardar("mesas", data);
        await Datos.guardar("invitados", invitados);
        toast("Mesa borrada");
        paint();
      }
    } else if (a === "quitar") {
      seleccionado = null;
      await asignar(btn.dataset.inv, null);
    } else if (a === "cancelar-seleccion") {
      seleccionado = null;
      paint();
    } else if (a === "seleccionar") {
      // Un toque elige al invitado; el siguiente toque en una mesa lo sienta ahí.
      seleccionado = seleccionado === btn.dataset.inv ? null : btn.dataset.inv;
      paint();
    }
  }

  // Tocar una mesa (o el área "Sin asignar") mueve al invitado elegido.
  async function onToqueZona(e) {
    if (!seleccionado) return;
    if (e.target.closest("[data-action]")) return; // botones propios de la mesa
    const zona = e.target.closest("[data-mesa]");
    if (!zona) return;
    const invId = seleccionado;
    seleccionado = null;
    await asignar(invId, zona.dataset.mesa || null);
    toast(zona.dataset.mesa ? "Invitado sentado" : "Invitado sin asignar");
  }

  async function render(root) {
    rootEl = root;
    root.innerHTML = `<div class="card">Cargando…</div>`;
    data = await Datos.get("mesas");
    if (!data.items) data.items = [];
    try {
      invitados = await Datos.get("invitados");
    } catch (_) {
      invitados = { items: [] };
    }
    if (!invitados.items) invitados.items = [];
    paint();
  }

  return { render };
})();
