const UI = (() => {
  function cerrarModal() {
    const el = document.getElementById("modal-backdrop");
    if (el) el.remove();
  }

  function abrirModal(html) {
    cerrarModal();
    const wrap = document.createElement("div");
    wrap.id = "modal-backdrop";
    wrap.className = "modal-backdrop";
    wrap.innerHTML = `<div class="modal">${html}</div>`;
    wrap.addEventListener("click", (e) => {
      if (e.target === wrap) cerrarModal();
    });
    document.body.appendChild(wrap);
    return wrap;
  }

  return { abrirModal, cerrarModal };
})();
