// Isometric drawings shared by the homepage and the architecture explorer.
const diamond = (y, c = "currentColor") =>
  `<path d="M12 ${y}l48 -23 48 23 -48 23Z" stroke="${c}" fill="${c}" fill-opacity=".1"/>`;
const pin = (x, y, c) =>
  `<path d="M${x} ${y}v25" stroke="${c}"/><circle cx="${x}" cy="${y}" r="4" fill="${c}" stroke="#062435"/>`;
const cube = (x, y) =>
  `<g transform="translate(${x} ${y})"><path d="M0 0l14 -7 14 7v16l-14 7 -14 -7Z" fill="#104455"/><path d="M0 0l14 7 14 -7M14 7v16"/><path d="M14 7l14 -7v16l-14 7" fill="currentColor" opacity=".4"/></g>`;
const gold = "#ffc475",
  blue = "#83bfff";
const db = `<path d="M30 30v46a30 11 0 0 0 60 0V30" fill="#104052"/><ellipse cx="60" cy="30" rx="30" ry="11" fill="currentColor" fill-opacity=".28"/>${[43, 60].map((y) => `<path d="M30 ${y}a30 11 0 0 0 60 0"/><circle cx="78" cy="${y + 16}" r="2" fill="${gold}" stroke="none"/>`).join("")}`;
const art = {
  water:
    diamond(76) +
    diamond(60) +
    diamond(44) +
    pin(45, 21, gold) +
    pin(73, 32, blue) +
    pin(57, 39, gold),
  db,
  analysis: `<path d="M18 20v60h85M18 40h85M18 60h85" opacity=".35"/><path d="M18 75Q42 25 57 43T104 17" stroke-width="3"/><path d="M20 81L104 24" stroke="${gold}" stroke-dasharray="4 5"/>${[
    [25, 59],
    [39, 42],
    [57, 50],
    [72, 41],
    [85, 48],
    [99, 21],
  ]
    .map(
      ([x, y]) =>
        `<circle cx="${x}" cy="${y}" r="3" fill="#fff" stroke="#14374a"/>`,
    )
    .join("")}`,
  map:
    diamond(75) +
    diamond(48) +
    `<path d="M12 48v27m48-4v27m48-50v27" stroke-dasharray="3 4"/><path d="M29 54q18-20 37-13t25-2" stroke="${blue}" stroke-width="4"/>` +
    pin(48, 29, gold) +
    pin(75, 25, gold),
  file: `<path d="M24 28l52-13v65L24 94Z" fill="#17475a"/><path d="M38 21L94 8v65L38 87Z" fill="#082535"/><path d="M48 34l34-8M48 46l34-8M48 58l22-5"/><path stroke="${gold}" d="M48 72l9-9 8 3 17-18" stroke-width="3"/>`,
  fabric:
    diamond(77, blue) +
    diamond(61) +
    diamond(45) +
    `<path d="M37 40a12 12 0 0 1 5-23 16 16 0 0 1 31-1 12 12 0 0 1 5 24Z" fill="#114658"/><path d="M58 27v33m-7-7 7 7 7-7" stroke="#fff"/>`,
  gold:
    diamond(76, blue) +
    diamond(55) +
    diamond(34, gold) +
    `<path stroke="${gold}" d="M36 23l48 22M36 45l48-22"/>`,
  model:
    `<path d="M60 35v20L28 71m32-16 32 16" stroke-dasharray="4 3" stroke="${gold}"/>` +
    cube(46, 16) +
    cube(14, 65) +
    cube(78, 65),
  app:
    cube(46, 16) +
    cube(18, 31) +
    cube(74, 31) +
    cube(46, 46) +
    `<path d="M18 63l42 22 42-22" stroke="${gold}" stroke-width="3"/>`,
};
export function glyph(key) {
  return `<svg viewBox="0 0 120 112" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${art[key]}</svg>`;
}
