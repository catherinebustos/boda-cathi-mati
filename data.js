const Datos = (() => {
  const API = "https://pvsdhiwqsighannawfln.supabase.co/functions/v1/api";
  const STORAGE_PUBLICA = "https://pvsdhiwqsighannawfln.supabase.co/storage/v1/object/public/archivos";
  const CLAVE_KEY = "boda_clave";

  let claveResuelta = null; // promesa que resuelve con una clave ya validada

  function inyectarEstilosGate() {
    if (document.getElementById("gate-estilos")) return;
    const style = document.createElement("style");
    style.id = "gate-estilos";
    style.textContent = `
      #gate-clave { position: fixed; inset: 0; background: #2b2320; display: flex;
        align-items: center; justify-content: center; z-index: 9999; font-family: system-ui, sans-serif; }
      #gate-clave .gate-box { background: #fff; border-radius: 14px; padding: 32px 28px; width: min(320px, 88vw);
        text-align: center; box-shadow: 0 10px 40px rgba(0,0,0,.3); }
      #gate-clave h2 { margin: 0 0 4px; font-size: 20px; }
      #gate-clave p { margin: 0 0 16px; color: #666; font-size: 13.5px; }
      #gate-clave input { width: 100%; box-sizing: border-box; padding: 10px 12px; font-size: 15px;
        border: 1.5px solid #ccc; border-radius: 8px; margin-bottom: 10px; }
      #gate-clave button { width: 100%; padding: 10px 12px; font-size: 15px; font-weight: 600;
        border: none; border-radius: 8px; background: #b5564a; color: #fff; cursor: pointer; }
      #gate-clave .gate-error { color: #c0392b; font-size: 12.5px; min-height: 16px; margin-top: 8px; }
    `;
    document.head.appendChild(style);
  }

  function mostrarPantallaClave(mensajeError) {
    inyectarEstilosGate();
    return new Promise((resolve) => {
      let overlay = document.getElementById("gate-clave");
      if (!overlay) {
        overlay = document.createElement("div");
        overlay.id = "gate-clave";
        overlay.innerHTML = `
          <div class="gate-box">
            <h2>Cathi &amp; Mati</h2>
            <p>Ingresa la clave para ver la planificación</p>
            <input type="password" id="gate-input" autocomplete="current-password" inputmode="text">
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
      input.value = "";
      const enviar = () => {
        const v = input.value.trim();
        if (!v) return;
        resolve(v);
      };
      btn.onclick = enviar;
      input.onkeydown = (e) => { if (e.key === "Enter") enviar(); };
      setTimeout(() => input.focus(), 30);
    });
  }

  function ocultarPantallaClave() {
    const overlay = document.getElementById("gate-clave");
    if (overlay) overlay.style.display = "none";
  }

  async function probarClave(clave) {
    try {
      const res = await fetch(`${API}?recurso=data&nombre=config`, { headers: { "x-app-password": clave } });
      return res.status !== 401;
    } catch (e) {
      return false;
    }
  }

  async function asegurarClave() {
    if (claveResuelta) return claveResuelta;
    claveResuelta = (async () => {
      let clave = localStorage.getItem(CLAVE_KEY) || "";
      let mensaje = "";
      while (true) {
        if (clave) {
          const ok = await probarClave(clave);
          if (ok) {
            localStorage.setItem(CLAVE_KEY, clave);
            ocultarPantallaClave();
            return clave;
          }
          mensaje = "Clave incorrecta. Intenta de nuevo.";
          localStorage.removeItem(CLAVE_KEY);
        }
        clave = await mostrarPantallaClave(mensaje);
      }
    })();
    return claveResuelta;
  }

  async function conClave(url, opts = {}) {
    let clave = await asegurarClave();
    const armar = (c) => Object.assign({}, opts, {
      headers: Object.assign({}, opts.headers, { "x-app-password": c }),
    });
    let res = await fetch(url, armar(clave));
    if (res.status === 401) {
      localStorage.removeItem(CLAVE_KEY);
      claveResuelta = null;
      clave = await asegurarClave();
      res = await fetch(url, armar(clave));
    }
    return res;
  }

  async function get(nombre) {
    const res = await conClave(`${API}?recurso=data&nombre=${encodeURIComponent(nombre)}`);
    if (!res.ok) throw new Error(`No se pudo leer ${nombre}`);
    return res.json();
  }

  async function guardar(nombre, obj) {
    const res = await conClave(`${API}?recurso=data&nombre=${encodeURIComponent(nombre)}`, {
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
    const res = await conClave(`${API}?recurso=upload&tipo=${encodeURIComponent(tipo)}`, {
      method: "POST",
      body: form,
    });
    if (!res.ok) throw new Error("No se pudo subir el archivo");
    return res.json();
  }

  async function borrarArchivo(ruta) {
    const res = await conClave(`${API}?recurso=delete-file`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ruta }),
    });
    if (!res.ok) throw new Error("No se pudo borrar el archivo");
    return res.json();
  }

  function rutaArchivo(ruta) {
    return `${STORAGE_PUBLICA}/${ruta}`;
  }

  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return "id-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  }

  return { get, guardar, subirArchivo, borrarArchivo, rutaArchivo, uuid };
})();
