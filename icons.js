// Set de iconos de línea, coherente y sin emoji — trazo 1.6, esquinas redondeadas.
const ICONS = {
  home: '<path d="M4 11.5 12 4l8 7.5"/><path d="M6 10v9a1 1 0 0 0 1 1h3v-6h4v6h3a1 1 0 0 0 1-1v-9"/>',
  handshake: '<rect x="3.5" y="8.2" width="17" height="11" rx="2"/><path d="M8.7 8.2V6.3a2 2 0 0 1 2-2h2.6a2 2 0 0 1 2 2v1.9"/><path d="M3.5 13.2h17"/><rect x="10.5" y="12" width="3" height="2.6" rx=".5"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="16" rx="2.2"/><path d="M3.5 9.5h17"/><path d="M8 3v4"/><path d="M16 3v4"/><circle cx="8" cy="14" r="1"/><circle cx="12" cy="14" r="1"/><circle cx="16" cy="14" r="1"/>',
  users: '<circle cx="9" cy="8.5" r="3"/><path d="M3.5 20c.5-3.4 3-5.3 5.5-5.3s5 1.9 5.5 5.3"/><circle cx="17" cy="9.5" r="2.4"/><path d="M15.8 14.5c2 .2 3.7 1.9 4.1 5"/>',
  table: '<circle cx="12" cy="12" r="7.2"/><circle cx="12" cy="12" r="3"/><circle cx="12" cy="4.8" r="1"/><circle cx="12" cy="19.2" r="1"/><circle cx="4.8" cy="12" r="1"/><circle cx="19.2" cy="12" r="1"/>',
  wallet: '<path d="M3.5 7.5A2 2 0 0 1 5.5 5.5h11A2 2 0 0 1 18.5 7.5v10a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2z"/><path d="M3.5 10.5h15.8a1.7 1.7 0 0 1 1.7 1.7v3.6a1.7 1.7 0 0 1-1.7 1.7H17"/><circle cx="16.6" cy="14" r="1.1"/>',
  "check-circle": '<circle cx="12" cy="12" r="8.2"/><path d="M8.3 12.3l2.5 2.5 5-5.2"/>',
  gift: '<rect x="4" y="10" width="16" height="9.5" rx="1.6"/><path d="M4 13.5h16"/><path d="M12 10v9.5"/><path d="M12 10c-1-2.6-3-4-4.6-3.3-1.4.6-1.3 2.6.4 3.3z"/><path d="M12 10c1-2.6 3-4 4.6-3.3 1.4.6 1.3 2.6-.4 3.3z"/>',
  clock: '<circle cx="12" cy="12" r="8.2"/><path d="M12 7.5V12l3.2 2"/>',
  file: '<path d="M7 3.5h7l4 4v11.5a1.5 1.5 0 0 1-1.5 1.5h-9.5A1.5 1.5 0 0 1 5.5 19V5A1.5 1.5 0 0 1 7 3.5z"/><path d="M14 3.5V8h4"/>',
  music: '<circle cx="7.3" cy="17" r="2.3"/><circle cx="16.3" cy="15" r="2.3"/><path d="M9.6 17V5.8L18.6 4v11"/>',
  settings: '<circle cx="12" cy="12" r="2.8"/><path d="M12 4v2.2M12 17.8V20M4 12h2.2M17.8 12H20M6.3 6.3l1.6 1.6M16.1 16.1l1.6 1.6M6.3 17.7l1.6-1.6M16.1 7.9l1.6-1.6"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  print: '<path d="M6.5 8.5V4.5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v4"/><rect x="4" y="8.5" width="16" height="7.5" rx="1.4"/><path d="M6.5 14.5h11V20a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1z"/>',
  heart: '<path d="M12 20.6c-.3 0-.6-.1-.8-.3C6.9 16.9 3.2 13.2 3.2 9.2c0-3.1 2.3-5.5 5.2-5.5 1.6 0 3.1.8 3.9 2.1.8-1.3 2.3-2.1 3.9-2.1 2.9 0 5.2 2.4 5.2 5.5 0 4-3.7 7.7-8 11.1-.2.2-.5.3-.8.3z"/>',
  "heart-fill": '<path d="M12 20.6c-.3 0-.6-.1-.8-.3C6.9 16.9 3.2 13.2 3.2 9.2c0-3.1 2.3-5.5 5.2-5.5 1.6 0 3.1.8 3.9 2.1.8-1.3 2.3-2.1 3.9-2.1 2.9 0 5.2 2.4 5.2 5.5 0 4-3.7 7.7-8 11.1-.2.2-.5.3-.8.3z"/>',
  lightbulb: '<path d="M9 18h6"/><path d="M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.5.4.8 1 .8 1.6h5.4c0-.6.3-1.2.8-1.6A6 6 0 0 0 12 3z"/>',
  target: '<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
  "alert-triangle": '<path d="M12 4.2 21 19H3z"/><path d="M12 10v4"/><circle cx="12" cy="16.6" r=".2"/>',
  "alert-octagon": '<path d="M8 3.5h8L20.5 8v8L16 20.5H8L3.5 16V8z"/><path d="M12 8v5"/><circle cx="12" cy="16" r=".2"/>',
  receipt: '<path d="M6.5 3.5h11v17l-2-1.3-1.8 1.3-1.7-1.3-1.7 1.3-1.8-1.3-2 1.3z"/><path d="M9 8h6M9 11.3h6M9 14.6h4"/>',
  "piggy-bank": '<path d="M4.5 12.5c0-3.6 3.2-6.3 7.3-6.3 2.6 0 4.8 1 6 2.6h1.7c.6 0 1 .6.7 1.1l-1 1.6c.3.6.5 1.3.5 2 0 3.2-3.5 5.8-7.9 5.8s-7.3-2.6-7.3-5.8z"/><circle cx="9.5" cy="12" r=".3"/><path d="M8 6.2 6.7 4"/><path d="M9.5 18.7 9 21M14 18.7l.5 2.3"/>',
  user: '<circle cx="12" cy="8.3" r="3"/><path d="M5.5 20c.6-3.6 3.2-5.6 6.5-5.6s5.9 2 6.5 5.6"/>',
  paperclip: '<path d="M8 12.5l6.5-6.5a3 3 0 0 1 4.2 4.2L11 18a4.5 4.5 0 0 1-6.4-6.4l7-7"/>',
  sparkle: '<path d="M12 3.5l1.4 4.4 4.4 1.4-4.4 1.4L12 15.1l-1.4-4.4-4.4-1.4 4.4-1.4z"/><path d="M18.5 15l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
  camera: '<path d="M4 8.2A1.7 1.7 0 0 1 5.7 6.5h1.8l1-1.8h7l1 1.8h1.8A1.7 1.7 0 0 1 20 8.2v9.1a1.7 1.7 0 0 1-1.7 1.7H5.7A1.7 1.7 0 0 1 4 17.3z"/><circle cx="12" cy="12.5" r="3.6"/>',
  wifi: '<path d="M2.5 9.5a14 14 0 0 1 19 0"/><path d="M5.7 13a9.5 9.5 0 0 1 12.6 0"/><path d="M9 16.4a5 5 0 0 1 6 0"/><circle cx="12" cy="19.3" r=".3"/>',
  globe: '<circle cx="12" cy="12" r="8.2"/><path d="M3.8 12h16.4"/><path d="M12 3.8c2.2 2.2 3.4 5.1 3.4 8.2s-1.2 6-3.4 8.2c-2.2-2.2-3.4-5.1-3.4-8.2S9.8 6 12 3.8z"/>',
};

function Icon(name, cls) {
  const body = ICONS[name] || ICONS.sparkle;
  const filled = name === "heart-fill";
  return `<svg class="icon${cls ? " " + cls : ""}" viewBox="0 0 24 24" fill="${filled ? "currentColor" : "none"}" stroke="${filled ? "none" : "currentColor"}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}
