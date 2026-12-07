const Utils = (() => {
  function formatCLP(n) {
    const v = Number(n) || 0;
    return new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 }).format(v);
  }

  function formatFecha(iso, opts) {
    if (!iso) return "—";
    const d = new Date(iso + "T00:00:00");
    if (isNaN(d)) return "—";
    return d.toLocaleDateString("es-CL", opts || { day: "numeric", month: "long", year: "numeric" });
  }

  function formatFechaCorta(iso) {
    if (!iso) return "—";
    const d = new Date(iso + "T00:00:00");
    if (isNaN(d)) return "—";
    return d.toLocaleDateString("es-CL", { day: "2-digit", month: "2-digit", year: "numeric" });
  }

  function hoyISO() {
    const d = new Date();
    return d.toISOString().slice(0, 10);
  }

  function diasEntre(iso) {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const d = new Date(iso + "T00:00:00");
    return Math.ceil((d - hoy) / 86400000);
  }

  function escapeHtml(s) {
    if (s === null || s === undefined) return "";
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  return { formatCLP, formatFecha, formatFechaCorta, hoyISO, diasEntre, escapeHtml };
})();
