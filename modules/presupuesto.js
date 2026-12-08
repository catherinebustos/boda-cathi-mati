const ModPresupuesto = (() => {
  let data = null;
  let proveedores = { items: [], categorias: [] };
  let ideasTotal = 0;
  let rootEl = null;
  let vista = "resumen"; // resumen | gastos | aportes | proyeccion

  const TIPOS_APORTE = {
    mensual: "Aporte mensual",
    regalo: "Regalo",
    extra: "Extra / bono",
    otro: "Otro",
  };

  // ---------- helpers de dinero ----------
  const num = (x) => Number(x) || 0;
  const redondearMil = (x) => Math.round(x / 1000) * 1000;
  // Las cuotas se redondean hacia arriba al mil para que nunca queden cortas
  // por el redondeo (mejor sobrar $1.000 que faltar).
  const techoMil = (x) => Math.ceil(x / 1000) * 1000;

  function montoPagado(g) {
    return (g.pagos || []).reduce((a, p) => a + num(p.monto), 0);
  }
  function pendienteDe(g) {
    return Math.max(0, num(g.costoTotal) - montoPagado(g));
  }
  function estadoGasto(g) {
    const pg = montoPagado(g);
    const tot = num(g.costoTotal);
    if (tot > 0 && pg >= tot) return "pagado";
    if (pg > 0) return "abonado";
    return "pendiente";
  }
  const esExterno = (g) => g.tipoPago === "externo";

  // meses de calendario desde el mes actual hasta el mes del evento (inclusive)
  function listaMeses(fechaEventoISO) {
    const hoy = new Date();
    let y = hoy.getFullYear();
    let m = hoy.getMonth();
    const ev = new Date((fechaEventoISO || "2027-11-20") + "T00:00:00");
    const ey = ev.getFullYear();
    const em = ev.getMonth();
    const arr = [];
    let guard = 0;
    while ((y < ey || (y === ey && m <= em)) && guard < 240) {
      arr.push({ y, m, label: new Date(y, m, 1).toLocaleDateString("es-CL", { month: "short", year: "2-digit" }) });
      m++;
      if (m > 11) { m = 0; y++; }
      guard++;
    }
    if (arr.length === 0) arr.push({ y, m, label: new Date(y, m, 1).toLocaleDateString("es-CL", { month: "short", year: "2-digit" }) });
    return arr;
  }

  // Núcleo del cálculo financiero. Devuelve todo lo que el módulo (y el
  // dashboard) necesitan. Es una función pura sobre (data, fechaEvento).
  function calcular(dataPres, fechaEventoISO) {
    const gastos = dataPres.gastos || [];
    const fondo = gastos.filter((g) => !esExterno(g));
    const externo = gastos.filter((g) => esExterno(g));

    const costoFondo = fondo.reduce((a, g) => a + num(g.costoTotal), 0);
    const costoExterno = externo.reduce((a, g) => a + num(g.costoTotal), 0);
    const costoTotal = costoFondo + costoExterno;

    const pagosFondo = fondo.reduce((a, g) => a + montoPagado(g), 0);
    const pagosExterno = externo.reduce((a, g) => a + montoPagado(g), 0);
    const pagadoTotal = pagosFondo + pagosExterno;

    const aportes = (dataPres.aportes || []).reduce((a, x) => a + num(x.monto), 0);
    const saldoFondo = aportes - pagosFondo; // efectivo disponible en el fondo
    const pendienteFondo = fondo.reduce((a, g) => a + pendienteDe(g), 0);
    const faltaReunir = Math.max(0, pendienteFondo - saldoFondo);

    const meses = listaMeses(fechaEventoISO);
    const nMeses = meses.length;
    const cuotaSugerida = techoMil(faltaReunir / nMeses);

    // Reparto de pagos programados por mes. Todo pendiente con fecha cae en su
    // mes; sin fecha o vencido cae en el primer/último mes según corresponda.
    const sched = meses.map(() => 0);
    const idxDe = (fechaISO) => {
      if (!fechaISO) return nMeses - 1; // sin fecha -> se necesita para la boda
      const d = new Date(fechaISO + "T00:00:00");
      const i = meses.findIndex((x) => x.y === d.getFullYear() && x.m === d.getMonth());
      if (i >= 0) return i;
      // fecha anterior al mes actual -> ya vencido, va al primer mes
      const primer = meses[0];
      if (d < new Date(primer.y, primer.m, 1)) return 0;
      return nMeses - 1; // posterior a la boda
    };
    fondo.forEach((g) => {
      const pend = pendienteDe(g);
      if (pend > 0) sched[idxDe(g.fechaPago)] += pend;
    });

    // Cuota mínima para que el saldo nunca quede negativo dadas las fechas.
    let cuotaMinima = 0;
    let acum = 0;
    for (let i = 0; i < nMeses; i++) {
      acum += sched[i];
      const req = (acum - saldoFondo) / (i + 1);
      if (req > cuotaMinima) cuotaMinima = req;
    }
    cuotaMinima = techoMil(Math.max(0, cuotaMinima));

    const manual = dataPres.config && dataPres.config.aporteMensualManual;
    const cuotaRecomendada = Math.max(cuotaSugerida, cuotaMinima);
    // Por defecto usamos la cuota base (repartir hasta la boda). Así, si las
    // fechas programadas exigen adelantar dinero, la proyección lo muestra en
    // rojo y el aviso lo explica — en vez de subir la cuota en silencio.
    const cuotaEnUso = manual && manual > 0 ? redondearMil(manual) : cuotaSugerida;

    // Proyección mes a mes con la cuota en uso.
    let balance = saldoFondo;
    let primerQuiebre = null;
    const proyeccion = meses.map((mes, i) => {
      const aporteMes = cuotaEnUso;
      const pagosMes = sched[i];
      balance += aporteMes - pagosMes;
      const alerta = balance < 0;
      if (alerta && primerQuiebre === null) primerQuiebre = { mes: mes.label, deficit: -balance };
      return { label: mes.label, aporte: aporteMes, pagos: pagosMes, balance, alerta };
    });

    return {
      costoTotal, costoFondo, costoExterno,
      pagadoTotal, pagosFondo, pagosExterno,
      aportes, saldoFondo, pendienteFondo, faltaReunir,
      nMeses, cuotaSugerida, cuotaMinima, cuotaRecomendada, cuotaEnUso, manual,
      proyeccion, primerQuiebre,
      nGastos: gastos.length,
    };
  }

  function fechaEvento() {
    return (window.ESTADO && ESTADO.config && ESTADO.config.fechaEvento) || "2027-11-20";
  }

  // ---------- alertas legibles ----------
  function alertas(c) {
    const out = [];
    if (c.nGastos === 0) {
      out.push({ t: "warn", ic: Icon("lightbulb"), html: "Carga tus gastos estimados (salón, catering, etc.) para calcular la cuota mensual." });
      return out;
    }
    if (c.faltaReunir === 0) {
      out.push({ t: "ok", ic: Icon("heart"), html: `Ya tienes cubierto todo el pendiente. Saldo del fondo: <b>${Utils.formatCLP(c.saldoFondo)}</b>.` });
    } else {
      out.push({ t: "ok", ic: Icon("target"), html: `Meta: reunir <b>${Utils.formatCLP(c.faltaReunir)}</b> en ${c.nMeses} ${c.nMeses === 1 ? "mes" : "meses"} → cuota base <b>${Utils.formatCLP(c.cuotaSugerida)}</b>/mes.` });
    }
    if (c.cuotaMinima > c.cuotaSugerida) {
      out.push({ t: "warn", ic: Icon("alert-triangle"), html: `Por las <b>fechas de pago programadas</b> necesitas aportar al menos <b>${Utils.formatCLP(c.cuotaMinima)}</b>/mes (más que la cuota base), o algunos pagos no alcanzarán a tiempo.` });
    }
    if (c.primerQuiebre) {
      out.push({ t: "danger", ic: Icon("alert-octagon"), html: `Con la cuota actual, en <b>${c.primerQuiebre.mes}</b> faltarían <b>${Utils.formatCLP(c.primerQuiebre.deficit)}</b>. Sube el aporte o mueve una fecha de pago.` });
    } else if (c.faltaReunir > 0) {
      out.push({ t: "ok", ic: Icon("check-circle"), html: `Con <b>${Utils.formatCLP(c.cuotaEnUso)}</b>/mes cubres todas las fechas sin quedarte corto.` });
    }
    if (c.costoExterno > 0) {
      out.push({ t: "ok", ic: Icon("receipt"), html: `Pagado aparte (fuera del fondo): <b>${Utils.formatCLP(c.costoExterno)}</b>. Queda en el registro pero no afecta la cuota.` });
    }
    return out;
  }

  function alertasHtml(c) {
    return alertas(c).map((a) => `<div class="alert ${a.t}"><span class="ic">${a.ic}</span><div>${a.html}</div></div>`).join("");
  }

  // ---------- tabs ----------
  function tabs() {
    const T = [
      ["resumen", "Resumen"],
      ["gastos", "Gastos"],
      ["aportes", "Aportes y regalos"],
      ["proyeccion", "Proyección"],
    ];
    return `<div class="tabs">${T.map(([k, l]) => `<button class="tab-btn ${vista === k ? "active" : ""}" data-action="tab" data-tab="${k}">${l}</button>`).join("")}</div>`;
  }

  // ---------- vista resumen ----------
  function templateResumen(c) {
    const pctPag = c.costoTotal > 0 ? Math.round((c.pagadoTotal / c.costoTotal) * 100) : 0;
    const pctAbono = 0;
    return `
      ${tabs()}
      <div class="grid cols-4 grid-kpi">
        <div class="card kpi"><div class="value">${Utils.formatCLP(c.costoTotal)}</div><div class="label">costo total de la boda</div></div>
        <div class="card kpi"><div class="value">${Utils.formatCLP(c.saldoFondo)}</div><div class="label">disponible en el fondo</div></div>
        <div class="card kpi"><div class="value">${Utils.formatCLP(c.faltaReunir)}</div><div class="label">falta reunir</div></div>
        <div class="card kpi"><div class="value">${Utils.formatCLP(c.cuotaEnUso)}</div><div class="label">cuota mensual (${c.nMeses} meses)</div></div>
      </div>

      <div class="grid cols-2" style="margin-top:16px">
        <div class="card">
          <h3>¿Cómo vamos?</h3>
          <div class="hl-row"><span class="k">Costo total</span><span class="v">${Utils.formatCLP(c.costoTotal)}</span></div>
          <div class="hl-row"><span class="k">Pagado (todo)</span><span class="v money-pos">${Utils.formatCLP(c.pagadoTotal)}</span></div>
          <div class="hl-row"><span class="k">Aportes al fondo</span><span class="v">${Utils.formatCLP(c.aportes)}</span></div>
          <div class="hl-row"><span class="k">Saldo del fondo (ahorro disponible)</span><span class="v">${Utils.formatCLP(c.saldoFondo)}</span></div>
          <div class="hl-row"><span class="k">Pendiente del fondo</span><span class="v">${Utils.formatCLP(c.pendienteFondo)}</span></div>
          <div class="hl-row"><span class="k">Falta reunir</span><span class="v money-neg">${Utils.formatCLP(c.faltaReunir)}</span></div>
          ${
            ideasTotal > 0
              ? `<div class="hl-row"><span class="k">${Icon("gift","icon-sm")} Ideas y souvenirs (informativo, no incluido arriba)</span><span class="v">${Utils.formatCLP(ideasTotal)}</span></div>`
              : ""
          }
          <div style="margin-top:14px">
            <div class="seg-track"><div class="seg-pag" style="width:${pctPag}%"></div></div>
            <div class="seg-legend"><span><span class="dot" style="background:var(--green)"></span>Pagado ${pctPag}%</span><span><span class="dot" style="background:var(--line)"></span>Por pagar ${100 - pctPag}%</span></div>
          </div>
        </div>
        <div class="card">
          <h3>Avisos inteligentes</h3>
          ${alertasHtml(c)}
        </div>
      </div>

      <div class="card" style="margin-top:16px">
        <h3>Plan de ahorro mensual</h3>
        <div class="grid cols-3">
          <div><div class="label" style="font-size:12px;color:var(--muted)">Cuota base (repartir hasta la boda)</div><div class="num-strong">${Utils.formatCLP(c.cuotaSugerida)}</div></div>
          <div><div class="label" style="font-size:12px;color:var(--muted)">Cuota mínima según fechas</div><div class="num-strong">${Utils.formatCLP(c.cuotaMinima)}</div></div>
          <div><div class="label" style="font-size:12px;color:var(--muted)">Aporte que usaré</div><div class="num-strong">${Utils.formatCLP(c.cuotaEnUso)}</div>${c.manual && c.manual > 0 ? `<div class="muted" style="font-size:11px">fijado manualmente</div>` : `<div class="muted" style="font-size:11px">automático</div>`}</div>
        </div>
        <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn btn-primary" data-action="nuevo-aporte">+ Registrar aporte del mes</button>
          <button class="btn" data-action="fijar-cuota">Fijar aporte manual</button>
          ${c.manual && c.manual > 0 ? `<button class="btn btn-ghost" data-action="auto-cuota">Volver a automático</button>` : ""}
        </div>
      </div>`;
  }

  // ---------- vista gastos ----------
  function nombreCategoria(id) {
    const c = (proveedores.categorias || []).find((x) => x.id === id);
    return c ? c.nombre : (id || "—");
  }
  function nombreProveedor(id) {
    const p = (proveedores.items || []).find((x) => x.id === id);
    return p ? p.nombre : null;
  }

  function templateGastos() {
    const gastos = data.gastos || [];
    const filas = [...gastos].sort((a, b) => (a.fechaPago || "9999").localeCompare(b.fechaPago || "9999"));
    const badgeEstado = (g) => {
      const e = estadoGasto(g);
      if (e === "pagado") return `<span class="badge green">Pagado</span>`;
      if (e === "abonado") return `<span class="badge amber">Abonado</span>`;
      return `<span class="badge neutral">Pendiente</span>`;
    };
    return `
      ${tabs()}
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:10px">
          <h3 style="margin:0">Gastos del matrimonio</h3>
          <button class="btn btn-primary" data-action="nuevo-gasto">+ Nuevo gasto</button>
        </div>
        ${
          filas.length === 0
            ? `<div class="empty-state"><div class="ic">${Icon("wallet","icon-lg")}</div>Aún no hay gastos. Empieza cargando los estimados (salón, catering, fotografía…).</div>`
            : `<table class="table">
          <thead><tr><th>Gasto</th><th>Costo total</th><th>Pagado</th><th>Pendiente</th><th>Fecha pago</th><th>Estado</th><th></th></tr></thead>
          <tbody>
            ${filas.map((g) => {
              const prov = nombreProveedor(g.proveedorId);
              return `
              <tr>
                <td>
                  <b>${Utils.escapeHtml(g.nombre)}</b>
                  ${esExterno(g) ? `<span class="badge rose" style="margin-left:6px">Pagado aparte</span>` : ""}
                  <div class="muted" style="font-size:12px">${Utils.escapeHtml(nombreCategoria(g.categoria))}${prov ? " · " + Utils.escapeHtml(prov) : ""}</div>
                </td>
                <td>${Utils.formatCLP(g.costoTotal)}</td>
                <td class="money-pos">${Utils.formatCLP(montoPagado(g))}</td>
                <td>${Utils.formatCLP(pendienteDe(g))}</td>
                <td>${g.fechaPago ? Utils.formatFechaCorta(g.fechaPago) : "<span class='muted'>—</span>"}</td>
                <td>${badgeEstado(g)}</td>
                <td style="text-align:right;white-space:nowrap">
                  ${!esExterno(g) && pendienteDe(g) > 0 ? `<button class="btn btn-ghost btn-sm" data-action="pagar" data-id="${g.id}">Pagar</button>` : ""}
                  <button class="btn btn-ghost btn-sm" data-action="editar-gasto" data-id="${g.id}">Editar</button>
                  <button class="btn btn-ghost btn-sm btn-danger" data-action="borrar-gasto" data-id="${g.id}">${Icon("x","icon-sm")}</button>
                </td>
              </tr>`;
            }).join("")}
          </tbody>
        </table>`
        }
      </div>`;
  }

  // ---------- vista aportes ----------
  function templateAportes() {
    const aportes = [...(data.aportes || [])].sort((a, b) => (b.fecha || "").localeCompare(a.fecha || ""));
    const total = aportes.reduce((a, x) => a + num(x.monto), 0);
    return `
      ${tabs()}
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:10px">
          <div><h3 style="margin:0">Aportes y regalos</h3><div class="muted" style="font-size:12.5px">Todo el dinero que entra al fondo. Cada aporte extra baja la cuota del mes siguiente.</div></div>
          <button class="btn btn-primary" data-action="nuevo-aporte">+ Nuevo aporte</button>
        </div>
        <div class="hl-row"><span class="k">Total aportado al fondo</span><span class="v money-pos">${Utils.formatCLP(total)}</span></div>
        ${
          aportes.length === 0
            ? `<div class="empty-state"><div class="ic">${Icon("piggy-bank","icon-lg")}</div>Aún no hay aportes. Registra tu primer ahorro o un regalo.</div>`
            : `<table class="table" style="margin-top:8px">
          <thead><tr><th>Fecha</th><th>Tipo</th><th>Detalle</th><th>Monto</th><th></th></tr></thead>
          <tbody>
            ${aportes.map((a) => `
              <tr>
                <td>${Utils.formatFechaCorta(a.fecha)}</td>
                <td><span class="badge neutral">${TIPOS_APORTE[a.tipo] || a.tipo}</span></td>
                <td>${Utils.escapeHtml(a.descripcion || "—")}</td>
                <td class="money-pos">${Utils.formatCLP(a.monto)}</td>
                <td style="text-align:right"><button class="btn btn-ghost btn-sm btn-danger" data-action="borrar-aporte" data-id="${a.id}">${Icon("x","icon-sm")}</button></td>
              </tr>`).join("")}
          </tbody>
        </table>`
        }
      </div>`;
  }

  // ---------- vista proyección ----------
  function templateProyeccion(c) {
    return `
      ${tabs()}
      <div class="card">
        <h3>Proyección mes a mes</h3>
        <div class="muted" style="font-size:12.5px;margin-bottom:12px">
          Empezando con el saldo actual (${Utils.formatCLP(c.saldoFondo)}) y aportando ${Utils.formatCLP(c.cuotaEnUso)}/mes, restando los pagos programados de cada mes.
          Las filas en rojo indican meses donde el dinero no alcanzaría.
        </div>
        <div style="overflow-x:auto">
        <table class="table">
          <thead><tr><th>Mes</th><th>Aporte</th><th>Pagos programados</th><th>Saldo al cierre</th></tr></thead>
          <tbody>
            ${c.proyeccion.map((r) => `
              <tr class="${r.alerta ? "proj-row-alert" : ""}">
                <td>${r.label}</td>
                <td class="money-pos">+${Utils.formatCLP(r.aporte)}</td>
                <td>${r.pagos > 0 ? "−" + Utils.formatCLP(r.pagos) : "<span class='muted'>—</span>"}</td>
                <td class="proj-cell ${r.balance < 0 ? "neg" : "pos"}">${Utils.formatCLP(r.balance)}</td>
              </tr>`).join("")}
          </tbody>
        </table>
        </div>
        <div style="margin-top:14px">${alertasHtml(c)}</div>
      </div>`;
  }

  // ---------- modales ----------
  function modalGasto(item) {
    const editando = !!item;
    const g = item || { id: Datos.uuid(), nombre: "", categoria: (proveedores.categorias[0] || {}).id || "", proveedorId: "", costoTotal: 0, tipoPago: "fondo", fechaPago: "", pagos: [], nota: "" };
    const cats = proveedores.categorias || [];
    const provs = proveedores.items || [];
    UI.abrirModal(`
      <div class="modal-head"><h3>${editando ? "Editar gasto" : "Nuevo gasto"}</h3><button class="btn btn-ghost btn-sm" onclick="UI.cerrarModal()">${Icon("x","icon-sm")}</button></div>
      <form id="form-gasto">
        <div class="field"><label class="field-label">Nombre del gasto</label><input class="input" name="nombre" value="${Utils.escapeHtml(g.nombre)}" required placeholder="Ej: Salón, Catering, Vestido"></div>
        <div class="grid cols-2">
          <div class="field"><label class="field-label">Categoría</label>
            <select class="input" name="categoria">${cats.map((c) => `<option value="${c.id}" ${g.categoria === c.id ? "selected" : ""}>${Utils.escapeHtml(c.nombre)}</option>`).join("")}</select>
          </div>
          <div class="field"><label class="field-label">Proveedor (opcional)</label>
            <select class="input" name="proveedorId"><option value="">—</option>${provs.map((p) => `<option value="${p.id}" ${g.proveedorId === p.id ? "selected" : ""}>${Utils.escapeHtml(p.nombre)}</option>`).join("")}</select>
          </div>
        </div>
        <div class="grid cols-2">
          <div class="field"><label class="field-label">Costo total (CLP)</label><input class="input" type="number" min="0" step="1000" name="costoTotal" value="${num(g.costoTotal)}" required></div>
          <div class="field"><label class="field-label">Fecha de pago programada (opcional)</label><input class="input" type="date" name="fechaPago" value="${g.fechaPago || ""}"></div>
        </div>
        <div class="field">
          <label class="field-label">¿Cómo se paga?</label>
          <select class="input" name="tipoPago">
            <option value="fondo" ${g.tipoPago !== "externo" ? "selected" : ""}>Desde el fondo común (afecta la cuota mensual)</option>
            <option value="externo" ${g.tipoPago === "externo" ? "selected" : ""}>Pagado aparte / al contado (no afecta la cuota)</option>
          </select>
          <div class="muted" style="font-size:11.5px;margin-top:4px">Usa "pagado aparte" para gastos que cubres directamente (ej. el traje) y solo quieres registrar.</div>
        </div>
        <div class="field"><label class="field-label">Nota (opcional)</label><input class="input" name="nota" value="${Utils.escapeHtml(g.nota || "")}"></div>
        <button class="btn btn-primary" type="submit">${editando ? "Guardar cambios" : "Crear gasto"}</button>
      </form>
    `);
    document.getElementById("form-gasto").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      g.nombre = fd.get("nombre").trim();
      g.categoria = fd.get("categoria");
      g.proveedorId = fd.get("proveedorId") || "";
      g.costoTotal = num(fd.get("costoTotal"));
      g.fechaPago = fd.get("fechaPago") || "";
      g.tipoPago = fd.get("tipoPago");
      g.nota = fd.get("nota").trim();
      if (!g.pagos) g.pagos = [];
      // "pagado aparte" recién creado => registrar el pago completo automáticamente
      if (esExterno(g) && montoPagado(g) === 0 && g.costoTotal > 0) {
        g.pagos.push({ id: Datos.uuid(), fecha: Utils.hoyISO(), monto: g.costoTotal, nota: "Pago al contado" });
      }
      if (!editando) data.gastos.push(g);
      await guardar();
      UI.cerrarModal();
      toast(editando ? "Gasto actualizado" : "Gasto creado");
      paint();
    });
  }

  function modalPago(g) {
    const pend = pendienteDe(g);
    UI.abrirModal(`
      <div class="modal-head"><h3>Registrar pago</h3><button class="btn btn-ghost btn-sm" onclick="UI.cerrarModal()">${Icon("x","icon-sm")}</button></div>
      <div class="muted" style="font-size:13px;margin-bottom:12px">${Utils.escapeHtml(g.nombre)} · pendiente <b>${Utils.formatCLP(pend)}</b></div>
      <form id="form-pago">
        <div class="grid cols-2">
          <div class="field"><label class="field-label">Monto (CLP)</label><input class="input" type="number" min="0" step="1000" name="monto" value="${pend}" required></div>
          <div class="field"><label class="field-label">Fecha</label><input class="input" type="date" name="fecha" value="${Utils.hoyISO()}" required></div>
        </div>
        <div class="field"><label class="field-label">Nota (opcional)</label><input class="input" name="nota" placeholder="Ej: abono reserva"></div>
        <div class="muted" style="font-size:11.5px;margin-bottom:12px">El pago sale del fondo común y baja el pendiente. La cuota se recalcula sola.</div>
        <button class="btn btn-primary" type="submit">Registrar pago</button>
      </form>
    `);
    document.getElementById("form-pago").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const monto = num(fd.get("monto"));
      if (monto <= 0) return;
      if (!g.pagos) g.pagos = [];
      g.pagos.push({ id: Datos.uuid(), fecha: fd.get("fecha"), monto, nota: (fd.get("nota") || "").trim() });
      await guardar();
      UI.cerrarModal();
      toast("Pago registrado");
      paint();
    });
  }

  function modalAporte() {
    UI.abrirModal(`
      <div class="modal-head"><h3>Registrar aporte</h3><button class="btn btn-ghost btn-sm" onclick="UI.cerrarModal()">${Icon("x","icon-sm")}</button></div>
      <form id="form-aporte">
        <div class="grid cols-2">
          <div class="field"><label class="field-label">Monto (CLP)</label><input class="input" type="number" min="0" step="1000" name="monto" required autofocus></div>
          <div class="field"><label class="field-label">Fecha</label><input class="input" type="date" name="fecha" value="${Utils.hoyISO()}" required></div>
        </div>
        <div class="field"><label class="field-label">Tipo</label>
          <select class="input" name="tipo">${Object.entries(TIPOS_APORTE).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select>
        </div>
        <div class="field"><label class="field-label">Detalle (opcional)</label><input class="input" name="descripcion" placeholder="Ej: regalo abuela, bono trabajo"></div>
        <button class="btn btn-primary" type="submit">Registrar aporte</button>
      </form>
    `);
    document.getElementById("form-aporte").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const monto = num(fd.get("monto"));
      if (monto <= 0) return;
      if (!data.aportes) data.aportes = [];
      data.aportes.push({ id: Datos.uuid(), fecha: fd.get("fecha"), monto, tipo: fd.get("tipo"), descripcion: (fd.get("descripcion") || "").trim() });
      await guardar();
      UI.cerrarModal();
      toast("Aporte registrado");
      paint();
    });
  }

  function modalFijarCuota() {
    const actual = (data.config && data.config.aporteMensualManual) || "";
    UI.abrirModal(`
      <div class="modal-head"><h3>Fijar aporte manual</h3><button class="btn btn-ghost btn-sm" onclick="UI.cerrarModal()">${Icon("x","icon-sm")}</button></div>
      <form id="form-cuota">
        <div class="field"><label class="field-label">Aporte mensual fijo (CLP)</label><input class="input" type="number" min="0" step="1000" name="monto" value="${actual}" placeholder="Ej: 250000" required></div>
        <div class="muted" style="font-size:11.5px;margin-bottom:12px">Si prefieres ahorrar un monto fijo cada mes en vez del sugerido. La proyección usará este valor para avisarte si alcanza o no.</div>
        <button class="btn btn-primary" type="submit">Guardar</button>
      </form>
    `);
    document.getElementById("form-cuota").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      if (!data.config) data.config = {};
      data.config.aporteMensualManual = num(fd.get("monto")) || null;
      await guardar();
      UI.cerrarModal();
      toast("Aporte manual fijado");
      paint();
    });
  }

  // ---------- infra ----------
  async function guardar() {
    await Datos.guardar("presupuesto", data);
  }

  function template() {
    const c = calcular(data, fechaEvento());
    let cuerpo = "";
    if (vista === "resumen") cuerpo = templateResumen(c);
    else if (vista === "gastos") cuerpo = templateGastos();
    else if (vista === "aportes") cuerpo = templateAportes();
    else if (vista === "proyeccion") cuerpo = templateProyeccion(c);
    return `
      <div class="topbar">
        <div><h2>${Icon("wallet")} Presupuesto</h2><div class="muted">Fondo común, aportes y proyección mes a mes</div></div>
      </div>
      ${cuerpo}`;
  }

  function paint() {
    rootEl.innerHTML = `<div id="presupuesto-root">${template()}</div>`;
    document.getElementById("presupuesto-root").addEventListener("click", onClick);
  }

  async function onClick(e) {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const a = btn.dataset.action;
    const id = btn.dataset.id;
    if (a === "tab") { vista = btn.dataset.tab; paint(); }
    else if (a === "nuevo-gasto") modalGasto(null);
    else if (a === "editar-gasto") { const g = data.gastos.find((x) => x.id === id); if (g) modalGasto(g); }
    else if (a === "pagar") { const g = data.gastos.find((x) => x.id === id); if (g) modalPago(g); }
    else if (a === "borrar-gasto") {
      if (confirm("¿Borrar este gasto y sus pagos?")) {
        data.gastos = data.gastos.filter((x) => x.id !== id);
        await guardar(); toast("Gasto borrado"); paint();
      }
    } else if (a === "nuevo-aporte") modalAporte();
    else if (a === "borrar-aporte") {
      if (confirm("¿Borrar este aporte?")) {
        data.aportes = data.aportes.filter((x) => x.id !== id);
        await guardar(); toast("Aporte borrado"); paint();
      }
    } else if (a === "fijar-cuota") modalFijarCuota();
    else if (a === "auto-cuota") {
      if (!data.config) data.config = {};
      data.config.aporteMensualManual = null;
      await guardar(); toast("Cuota automática"); paint();
    }
  }

  async function render(root) {
    rootEl = root;
    root.innerHTML = `<div class="card">Cargando…</div>`;
    data = await Datos.get("presupuesto");
    if (!data.gastos) data.gastos = [];
    if (!data.aportes) data.aportes = [];
    if (!data.config) data.config = { aporteMensualManual: null };
    try {
      proveedores = await Datos.get("proveedores");
    } catch (_) {
      proveedores = { items: [], categorias: [] };
    }
    if (!proveedores.categorias) proveedores.categorias = [];
    if (!proveedores.items) proveedores.items = [];
    try {
      const ideasData = await Datos.get("ideas");
      ideasTotal = ModIdeas.calcularTotal(ideasData);
    } catch (_) {
      ideasTotal = 0;
    }
    paint();
  }

  // Expuesto para el dashboard (resumen en Inicio) sin recalcular a mano.
  return { render, calcular };
})();
