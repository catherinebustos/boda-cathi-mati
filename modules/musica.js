const ModMusica = (() => {
  let data = null;
  let rootEl = null;
  let playlistActiva = null;

  const ESTADOS = {
    "por-confirmar": { label: "Por confirmar", clase: "neutral" },
    confirmada: { label: "Confirmada", clase: "green" },
    descartada: { label: "Descartada", clase: "red" },
  };

  function playlist(id) {
    return data.playlists.find((p) => p.id === id);
  }

  function tabsHtml() {
    return `<div class="tabs">
      ${data.playlists
        .map(
          (p) =>
            `<button type="button" class="tab-btn ${p.id === playlistActiva ? "active" : ""}" data-action="tab" data-id="${p.id}">${Utils.escapeHtml(p.nombre)} <span class="muted">(${p.canciones.length})</span></button>`
        )
        .join("")}
    </div>`;
  }

  function template() {
    if (!playlistActiva || !playlist(playlistActiva)) playlistActiva = data.playlists[0]?.id || null;
    const pl = playlistActiva ? playlist(playlistActiva) : null;

    return `
      <div class="topbar">
        <div><h2>${Icon("music")} Música</h2><div class="muted">Playlists por momento del evento</div></div>
        <button class="btn" data-action="nueva-playlist">+ Nueva playlist</button>
      </div>
      ${tabsHtml()}
      ${
        !pl
          ? `<div class="card empty-state"><div class="ic">${Icon("music","icon-lg")}</div>Crea tu primera playlist.</div>`
          : `<div class="card">
        <div class="topbar" style="margin-bottom:14px">
          <h3 style="margin:0">${Utils.escapeHtml(pl.nombre)}</h3>
          <div style="display:flex;gap:8px">
            <button class="btn btn-sm" data-action="agregar-cancion">+ Agregar canción</button>
            <button class="btn btn-sm btn-danger" data-action="borrar-playlist">Borrar playlist</button>
          </div>
        </div>
        ${
          pl.canciones.length === 0
            ? `<div class="empty-state"><div class="ic">${Icon("music","icon-lg")}</div>Sin canciones todavía.</div>`
            : `<table class="table">
          <thead><tr><th>Título</th><th>Artista</th><th>Estado</th><th></th></tr></thead>
          <tbody>
            ${pl.canciones
              .map(
                (c) => `
              <tr>
                <td>${c.link ? `<a href="${Utils.escapeHtml(c.link)}" target="_blank">${Utils.escapeHtml(c.titulo)}</a>` : Utils.escapeHtml(c.titulo)}
                  ${c.notas ? `<div class="muted" style="font-size:12px">${Utils.escapeHtml(c.notas)}</div>` : ""}
                </td>
                <td>${Utils.escapeHtml(c.artista) || "—"}</td>
                <td>
                  <select class="input" style="width:auto" data-action="cambiar-estado" data-id="${c.id}">
                    ${Object.entries(ESTADOS).map(([k, v]) => `<option value="${k}" ${c.estado === k ? "selected" : ""}>${v.label}</option>`).join("")}
                  </select>
                </td>
                <td style="text-align:right">
                  <button class="btn btn-ghost btn-sm btn-danger" data-action="borrar-cancion" data-id="${c.id}">Borrar</button>
                </td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>`
        }
      </div>`
      }`;
  }

  function modalPlaylist() {
    UI.abrirModal(`
      <div class="modal-head"><h3>Nueva playlist</h3><button class="btn btn-ghost btn-sm" onclick="UI.cerrarModal()">${Icon("x","icon-sm")}</button></div>
      <form id="form-playlist">
        <div class="field">
          <label class="field-label">Nombre</label>
          <input class="input" name="nombre" placeholder="Ej: Entrada de novios" required>
        </div>
        <div class="field">
          <label class="field-label">Momento (opcional, texto libre)</label>
          <input class="input" name="momento" placeholder="Ej: ceremonia">
        </div>
        <button class="btn btn-primary" type="submit">Crear playlist</button>
      </form>
    `);
    document.getElementById("form-playlist").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const nombre = fd.get("nombre").trim();
      if (!nombre) return;
      const nueva = { id: "pl-" + Datos.uuid().slice(0, 8), nombre, momento: fd.get("momento").trim(), canciones: [] };
      data.playlists.push(nueva);
      await Datos.guardar("musica", data);
      playlistActiva = nueva.id;
      UI.cerrarModal();
      paint();
      toast("Playlist creada");
    });
  }

  function modalCancion() {
    const pl = playlist(playlistActiva);
    if (!pl) return;
    UI.abrirModal(`
      <div class="modal-head"><h3>Agregar canción</h3><button class="btn btn-ghost btn-sm" onclick="UI.cerrarModal()">${Icon("x","icon-sm")}</button></div>
      <form id="form-cancion">
        <div class="field">
          <label class="field-label">Título</label>
          <input class="input" name="titulo" required>
        </div>
        <div class="field">
          <label class="field-label">Artista</label>
          <input class="input" name="artista">
        </div>
        <div class="field">
          <label class="field-label">Link (opcional)</label>
          <input class="input" name="link" placeholder="Spotify, YouTube...">
        </div>
        <div class="field">
          <label class="field-label">Notas</label>
          <input class="input" name="notas">
        </div>
        <button class="btn btn-primary" type="submit">Agregar</button>
      </form>
    `);
    document.getElementById("form-cancion").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const titulo = fd.get("titulo").trim();
      if (!titulo) return;
      pl.canciones.push({
        id: Datos.uuid(),
        titulo,
        artista: fd.get("artista").trim(),
        link: fd.get("link").trim(),
        notas: fd.get("notas").trim(),
        estado: "por-confirmar",
      });
      await Datos.guardar("musica", data);
      UI.cerrarModal();
      paint();
      toast("Canción agregada");
    });
  }

  function paint() {
    rootEl.innerHTML = `<div id="musica-root">${template()}</div>`;
    const cont = document.getElementById("musica-root");
    cont.addEventListener("click", onClick);
    cont.addEventListener("change", onChange);
  }

  async function onChange(e) {
    const sel = e.target.closest('[data-action="cambiar-estado"]');
    if (!sel) return;
    const pl = playlist(playlistActiva);
    const c = pl.canciones.find((x) => x.id === sel.dataset.id);
    if (c) {
      c.estado = sel.value;
      await Datos.guardar("musica", data);
    }
  }

  async function onClick(e) {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const accion = btn.dataset.action;
    if (accion === "tab") {
      playlistActiva = btn.dataset.id;
      paint();
    } else if (accion === "nueva-playlist") {
      modalPlaylist();
    } else if (accion === "agregar-cancion") {
      modalCancion();
    } else if (accion === "borrar-cancion") {
      const pl = playlist(playlistActiva);
      if (confirm("¿Borrar esta canción?")) {
        pl.canciones = pl.canciones.filter((x) => x.id !== btn.dataset.id);
        await Datos.guardar("musica", data);
        paint();
      }
    } else if (accion === "borrar-playlist") {
      if (confirm("¿Borrar esta playlist completa?")) {
        data.playlists = data.playlists.filter((x) => x.id !== playlistActiva);
        playlistActiva = null;
        await Datos.guardar("musica", data);
        paint();
        toast("Playlist borrada");
      }
    }
  }

  async function render(root) {
    rootEl = root;
    root.innerHTML = `<div class="card">Cargando…</div>`;
    data = await Datos.get("musica");
    if (!data.playlists) data.playlists = [];
    playlistActiva = data.playlists[0]?.id || null;
    paint();
  }

  return { render };
})();
