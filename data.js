const Datos = (() => {
  const API = "https://pvsdhiwqsighannawfln.supabase.co/functions/v1/api";
  const TOKEN_KEY = "boda_sesion";

  // Solo se guarda el token de sesion (caduca). La clave nunca queda guardada.
  let token = localStorage.getItem(TOKEN_KEY) || "";
  let sesionLista = null;

  function guardarToken(t) {
    token = t;
    localStorage.setItem(TOKEN_KEY, t);
    // La sesion ya esta lista con este token: evita que quede cacheado uno viejo
    // (pasaba al cambiar la clave, que rota el token en el servidor).
    sesionLista = Promise.resolve(t);
  }

  function olvidarToken() {
    token = "";
    localStorage.removeItem(TOKEN_KEY);
    sesionLista = null;
  }

  function inyectarEstilosGate() {
    if (document.getElementById("gate-estilos")) return;
    const style = document.createElement("style");
    style.id = "gate-estilos";
    style.textContent = `
      #gate-clave { position: fixed; inset: 0; background: #2b2320; display: flex;
        align-items: center; justify-content: center; z-index: 9999;
        font-family: system-ui, -apple-system, sans-serif;
        padding: calc(16px + env(safe-area-inset-top)) 16px calc(16px + env(safe-area-inset-bottom)); }
      #gate-clave .gate-box { background: #fff; border-radius: 16px; padding: 30px 24px;
        width: min(340px, 100%); text-align: center; box-shadow: 0 10px 40px rgba(0,0,0,.35); }
      #gate-clave h2 { margin: 0 0 4px; font-size: 21px; }
      #gate-clave p { margin: 0 0 18px; color: #666; font-size: 13.5px; line-height: 1.45; }
      #gate-clave input { width: 100%; box-sizing: border-box; padding: 13px 14px; font-size: 16px;
        border: 1.5px solid #ccc; border-radius: 10px; margin-bottom: 10px; }
      #gate-clave input:focus { outline: none; border-color: #b5564a; }
      #gate-clave button { width: 100%; padding: 13px 14px; font-size: 16px; font-weight: 600;
        border: none; border-radius: 10px; background: #b5564a; color: #fff; cursor: pointer;
        min-height: 48px; -webkit-appearance: none; }
      #gate-clave button:disabled { opacity: .6; }
      #gate-clave .gate-error { color: #c0392b; font-size: 13px; min-height: 18px; margin-top: 10px; }
    `;
    document.head.appendChild(style);
  }

  function pedirClave(mensajeError) {
    inyectarEstilosGate();
    return new Promise((resolve) => {
      let overlay = document.getElementById("gate-clave");
      if (!overlay) {
        overlay = document.createElement("div");
        overlay.id = "gate-clave";
        overlay.innerHTML = `
          <div class="gate-box">
            <h2>Cathi &amp; Mati</h2>
            <p>Ingresa la clave compartida para ver la planificación</p>
            <input type="password" id="gate-input" autocomplete="current-password"
                   autocapitalize="off" autocorrect="off" spellcheck="false">
            <button id="gate-btn" type="button">Entrar</button>
            <div class="gate-error" id="gate-error"></div>
          </div>`;
        document.body.appendChild(overlay);
      }
      overlay.style.display = "flex";
      const input = overlay.querySelector("#gate-input");
      const btn = overlay.querySelector("#gate-btn");
      const err = overlay.querySelector("#gate-error");
      err.textContent = mensajeError || "";
      btn.disabled = false;
      btn.textContent = "Entrar";
      input.value = "";
      const enviar = () => {
        const v = input.value.trim();
        if (!v) return;
        btn.disabled = true;
        btn.textContent = "Entrando…";
        resolve(v);
      };
      btn.onclick = enviar;
      input.onkeydown = (e) => { if (e.key === "Enter") enviar(); };
      setTimeout(() => input.focus(), 40);
    });
  }

  function ocultarGate() {
    const overlay = document.getElementById("gate-clave");
    if (overlay) overlay.style.display = "none";
  }

  async function login(clave) {
    let res;
    try {
      res = await fetch(`${API}?recurso=login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clave }),
      });
    } catch (err) {
      // Sin internet, o el servidor tardo en despertar: no es culpa de la clave.
      return { error: "No se pudo conectar. Revisa tu internet y probá de nuevo." };
    }
    if (res.status === 429) return { error: "Demasiados intentos fallidos. Espera unos minutos." };
    if (res.status === 401) return { error: "Clave incorrecta. Intenta de nuevo." };
    if (!res.ok) return { error: "No se pudo conectar. Revisa tu internet." };
    const data = await res.json().catch(() => ({}));
    if (!data.token) return { error: "No se pudo conectar. Revisa tu internet." };
    return { token: data.token };
  }

  // Comprueba el token guardado. Devuelve "ok", "invalido" (hay que volver a
  // entrar) o "sin-red" (el token puede seguir sirviendo, no hay que borrarlo).
  async function revisarToken() {
    let res;
    try {
      res = await fetch(`${API}?recurso=data&nombre=config`, {
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch (err) {
      return "sin-red";
    }
    if (res.ok) return "ok";
    if (res.status === 401) return "invalido";
    return "sin-red";
  }

  async function asegurarSesion() {
    if (sesionLista) return sesionLista;
    sesionLista = (async () => {
      if (token) {
        const estado = await revisarToken();
        // Solo se descarta el token si el servidor dijo que no vale.
        // Un corte de internet no tiene que obligar a tipear la clave de nuevo.
        if (estado === "ok" || estado === "sin-red") { ocultarGate(); return token; }
        olvidarToken();
      }
      let mensaje = "";
      while (true) {
        const clave = await pedirClave(mensaje);
        const r = await login(clave);
        if (r.token) {
          guardarToken(r.token);
          ocultarGate();
          return r.token;
        }
        mensaje = r.error;
      }
    })();
    // Si algo inesperado falla, la sesion no queda rota para siempre:
    // se limpia la cache y el proximo intento vuelve a empezar.
    sesionLista.catch(() => { sesionLista = null; });
    return sesionLista;
  }

  async function conSesion(url, opts = {}) {
    await asegurarSesion();
    // Se lee el token vigente en el momento de cada intento, no una copia.
    const armar = () => Object.assign({}, opts, {
      headers: Object.assign({}, opts.headers, { Authorization: `Bearer ${token}` }),
    });
    // Un reintento ante fallo de red: la primera llamada del dia despierta al
    // servidor y a veces se corta justo en ese arranque.
    let res;
    try {
      res = await fetch(url, armar());
    } catch (err) {
      await new Promise((r) => setTimeout(r, 1200));
      res = await fetch(url, armar());
    }
    if (res.status === 401) {
      olvidarToken();
      await asegurarSesion();
      res = await fetch(url, armar());
    }
    return res;
  }

  async function get(nombre) {
    const res = await conSesion(`${API}?recurso=data&nombre=${encodeURIComponent(nombre)}`);
    if (!res.ok) throw new Error(`No se pudo leer ${nombre}`);
    return res.json();
  }

  async function guardar(nombre, obj) {
    const res = await conSesion(`${API}?recurso=data&nombre=${encodeURIComponent(nombre)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(obj),
    });
    if (!res.ok) throw new Error(`No se pudo guardar ${nombre}`);
    return res.json();
  }

  async function subirArchivo(file, { tipo, carpeta }) {
    const form = new FormData();
    form.append("file", file);
    if (carpeta) form.append("carpeta", carpeta);
    const res = await conSesion(`${API}?recurso=upload&tipo=${encodeURIComponent(tipo)}`, {
      method: "POST",
      body: form,
    });
    if (!res.ok) {
      const detalle = await res.json().catch(() => ({}));
      throw new Error(detalle.error || "No se pudo subir el archivo");
    }
    return res.json();
  }

  async function borrarArchivo(ruta) {
    const res = await conSesion(`${API}?recurso=delete-file`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ruta }),
    });
    if (!res.ok) throw new Error("No se pudo borrar el archivo");
    return res.json();
  }

  // Los archivos ya no son publicos: esta URL pasa por la API, que valida el
  // token y redirige a un enlace firmado que caduca en 2 minutos.
  function rutaArchivo(ruta) {
    if (!ruta) return "";
    return `${API}?recurso=file&ruta=${encodeURIComponent(ruta)}&t=${encodeURIComponent(token)}`;
  }

  async function cambiarClave(actual, nueva) {
    const res = await conSesion(`${API}?recurso=cambiar-clave`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ actual, nueva }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { error: data.error || "No se pudo cambiar la clave" };
    if (data.token) guardarToken(data.token);
    return { ok: true };
  }

  function cerrarSesion() {
    olvidarToken();
    location.reload();
  }

  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return "id-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  }

  return { get, guardar, subirArchivo, borrarArchivo, rutaArchivo, cambiarClave, cerrarSesion, uuid };
})();
