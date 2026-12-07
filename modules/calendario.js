const ModCalendario = (() => {
  let data = null;
  let rootEl = null;
  let vistaMes = new Date();
  vistaMes.setDate(1);

  const TIPOS = {
    hito: { label: "Hito", clase: "rose" },
    pago: { label: "Pago", clase: "amber" },
    reunion: { label: "Reunión", clase: "green" },
    otro: { label: "Otro", clase: "neutral" },
  };

  function badgeEstado(fechaISO) {
    const dias = Utils.diasEntre(fechaISO);
    if (dias < 0) return `<span class="badge red">Vencido</span>`;
    if (dias === 0) return `<span class="badge amber">Hoy</span>`;
    if (dias <= 14) return `<span class="badge amber">En ${dias} días</span>`;
    return `<span class="badge neutral">En ${dias} días</span>`;
  }

  function eventosDeDia(y, m, d) {
    const iso = `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    return data.items.filter((it) => it.fecha === iso);
  }

  function gridMes() {
    const y = vistaMes.getFullYear();
    const m = vistaMes.getMonth();
    const primerDia = new Date(y, m, 1);
    const ultimoDia = new Date(y, m + 1, 0);
    const inicioOffset = (primerDia.getDay() + 6) % 7;
    const totalDias = ultimoDia.getDate();
    const hoy = Utils.hoyISO();
    let celdas = "";

    for (let i = inicioOffset; i > 0; i--) {
      const diaPrev = new Date(y, m, 1 - i);
      celdas += `<div class="cal-cell out"><div class="num">${diaPrev.getDate()}</div></div>`;
    }
    for (let d = 1; d <= totalDias; d++) {
      const iso = `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const evs = eventosDeDia(y, m, d);
      const esHoy = iso === hoy;
      celdas += `<div class="cal-cell ${esHoy ? "today" : ""}">
        <div class="num">${d}</div>
        <div class="evs">${evs.slice(0, 3).map((e) => `<div class="cal-ev">${Utils.escapeHtml(e.titulo)}</div>`).join("")}
        ${evs.length > 3 ? `<div class="cal-ev">+${evs.length - 3} más</div>` : ""}</div>
      </div>`;
    }
    const totalCells = inicioOffset + totalDias;
    const trailing = (7 - (totalCells % 7)) % 7;
    for (let d = 1; d <= trailing; d++) {
      celdas += `<div class="cal-cell out"><div class="num">${d}</div></div>`;
    }
    return celdas;
  }

  function nombreMes() {
    return vistaMes.toLocaleDateString("es-CL", { month: "long", year: "numeric" });
  }

  function listaOrdenada() {
    return [...data.items].sort((a, b) => a.fecha.localeCompare(b.fecha));
  }

  function template() {
    const items = listaOrdenada();
    return `
      <div class="topbar">
        <div><h2>${Icon("calendar")} Calendario</h2><div class="muted">Hitos y vencimientos del matrimonio</div></div>
        <button class="btn btn-primary" data-action="nuevo">+ Nuevo hito</button>
      </div>

      <div class="card">
        <div class="cal-header">
          <div class="cal-nav">
            <button class="btn btn-sm" data-action="mes-prev">‹</button>
            <button class="btn btn-sm" data-action="mes-hoy">Hoy</button>
            <button class="btn btn-sm" data-action="mes-next">›</button>
          </div>
          <div class="cal-title">${nombreMes()}</div>
          <div style="width:150px"></div>
        </div>
        <div class="cal-grid">
          ${["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((d) => `<div class="cal-dow">${d}</div>`).join("")}
          ${gridMes()}
        </div>
      </div>

      <div class="card" style="margin-top:16px">
        <h3>Todos los hitos</h3>
        ${
          items.length === 0
            ? `<div class="empty-state"><div class="ic">${Icon("calendar","icon-lg")}</div>Aún no hay hitos cargados.</div>`
            : `<table class="table">
          <thead><tr><th>Fecha</th><th>Título</th><th>Tipo</th><th>Estado</th><th></th></tr></thead>
          <tbody>
            ${items
              .map(
                (it) => `
              <tr>
                <td>${Utils.formatFechaCorta(it.fecha)}</td>
                <td>${Utils.escapeHtml(it.titulo)}${it.descripcion ? `<div class="muted" style="font-size:12px">${Utils.escapeHtml(it.descripcion)}</div>` : ""}</td>
                <td><span class="badge ${TIPOS[it.tipo]?.clase || "neutral"}">${TIPOS[it.tipo]?.label || it.tipo}</span></td>
                <td>${badgeEstado(it.fecha)}</td>
                <td style="text-align:right; white-space:nowrap">
                  <button class="btn btn-ghost btn-sm" data-action="editar" data-id="${it.id}">Editar</button>
                  <button class="btn btn-ghost btn-sm btn-danger" data-action="borrar" data-id="${it.id}">Borrar</button>
                </td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>`
        }
      </div>`;
  }

  function formModal(item) {
    const editando = !!item;
    const it = item || { id: Datos.uuid(), titulo: "", fecha: Utils.hoyISO(), tipo: "hito", descripcion: "" };
    UI.abrirModal(`
      <div class="modal-head"><h3>${editando ? "Editar hito" : "Nuevo hito"}</h3>
        <button class="btn btn-ghost btn-sm" onclick="UI.cerrarModal()">${Icon("x","icon-sm")}</button></div>
      <form id="form-hito">
        <div class="field">
          <label class="field-label">Título</label>
          <input class="input" name="titulo" value="${Utils.escapeHtml(it.titulo)}" required>
        </div>
        <div class="grid cols-2">
          <div class="field">
            <label class="field-label">Fecha</label>
            <input class="input" type="date" name="fecha" value="${it.fecha}" required>
          </div>
          <div class="field">
            <label class="field-label">Tipo</label>
            <select class="input" name="tipo">
              ${Object.entries(TIPOS).map(([k, v]) => `<option value="${k}" ${it.tipo === k ? "selected" : ""}>${v.label}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="field">
          <label class="field-label">Descripción (opcional)</label>
          <textarea class="input" name="descripcion" rows="3">${Utils.escapeHtml(it.descripcion || "")}</textarea>
        </div>
        <button class="btn btn-primary" type="submit">${editando ? "Guardar cambios" : "Crear hito"}</button>
      </form>
    `);
    document.getElementById("form-hito").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      it.titulo = fd.get("titulo").trim();
      it.fecha = fd.get("fecha");
      it.tipo = fd.get("tipo");
      it.descripcion = fd.get("descripcion").trim();
      if (!editando) data.items.push(it);
      await Datos.guardar("calendario", data);
      UI.cerrarModal();
      paint();
      toast(editando ? "Hito actualizado" : "Hito creado");
    });
  }

  // El wrapper interno se recrea en cada paint(); el listener delegado
  // se ata a ese wrapper (no a rootEl, que persiste entre módulos) para
  // que no se acumulen listeners duplicados al navegar de ida y vuelta.
  function paint() {
    rootEl.innerHTML = `<div id="calendario-root">${template()}</div>`;
    document.getElementById("calendario-root").addEventListener("click", onClick);
  }

  async function onClick(e) {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const accion = btn.dataset.action;
    if (accion === "nuevo") formModal(null);
    else if (accion === "mes-prev") {
      vistaMes.setMonth(vistaMes.getMonth() - 1);
      paint();
    } else if (accion === "mes-next") {
      vistaMes.setMonth(vistaMes.getMonth() + 1);
      paint();
    } else if (accion === "mes-hoy") {
      vistaMes = new Date();
      vistaMes.setDate(1);
      paint();
    } else if (accion === "editar") {
      const it = data.items.find((x) => x.id === btn.dataset.id);
      if (it) formModal(it);
    } else if (accion === "borrar") {
      if (confirm("¿Borrar este hito?")) {
        data.items = data.items.filter((x) => x.id !== btn.dataset.id);
        await Datos.guardar("calendario", data);
        paint();
        toast("Hito borrado");
      }
    }
  }

  async function render(root) {
    rootEl = root;
    root.innerHTML = `<div class="card">Cargando…</div>`;
    data = await Datos.get("calendario");
    if (!data.items) data.items = [];
    const evento = ESTADO.config?.fechaEvento;
    if (evento) {
      const eventoDate = new Date(evento + "T00:00:00");
      vistaMes = new Date(eventoDate.getFullYear(), eventoDate.getMonth(), 1);
      const hoy = new Date();
      if (hoy < eventoDate) vistaMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
    }
    paint();
  }

  return { render };
})();
