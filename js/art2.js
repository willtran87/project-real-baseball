// Unwritten — illustration library, part 2 (v9): one SVG icon set (+ emoji → icon),
// empty-state sketches, hand-drawn "sketch" filter, print-realistic newspaper photos with
// better scenes, more portrait expressions, mood faces, trophy & postseason marks, and
// PNG share cards rendered on canvas.
var UW = globalThis.UW = globalThis.UW || {};

(function () {
  const ART = UW.ART = UW.ART || {};
  const INK = '#1f1b16', PAPER = '#f4f2ec';
  let uid = 1000;
  const id = p => `${p}${++uid}`;

  // ---------------------------------------------------------------------------
  // Shared SVG filters (inserted once into the document): sketchy lines, ink tint
  // ---------------------------------------------------------------------------
  ART.installFilters = () => {
    if (typeof document === 'undefined' || !document.body || document.getElementById('uw-filters')) return;
    const d = document.createElement('div');
    d.id = 'uw-filters';
    d.setAttribute('aria-hidden', 'true');
    d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    d.innerHTML = `<svg width="0" height="0"><defs>
      <filter id="uw-sketch" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="7" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="2.2" xChannelSelector="R" yChannelSelector="G"/></filter>
      <filter id="uw-bleed"><feMorphology operator="dilate" radius=".35"/><feGaussianBlur stdDeviation=".25"/></filter>
    </defs></svg>`;
    document.body.appendChild(d);
  };

  // ---------------------------------------------------------------------------
  // One icon set, drawn in the same ink style (stroke icons, 24 grid)
  // ---------------------------------------------------------------------------
  const I = {
    coffee: '<path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M16 11h2a2.5 2.5 0 0 1 0 5h-2"/><path d="M8 3q-1 2 0 4M12 3q-1 2 0 4"/>',
    trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 21h8M9 18h6"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    soundOn: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9q2 3 0 6M19 6q4 6 0 12"/>',
    soundOff: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/>',
    gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/>',
    clipboard: '<rect x="5" y="4" width="14" height="18" rx="2"/><rect x="9" y="2" width="6" height="4" rx="1"/><path d="M8 11h8M8 15h8M8 19h5"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    book: '<path d="M3 5q4-2 9 1q5-3 9-1v14q-4-2-9 1q-5-3-9-1z"/><path d="M12 6v14"/>',
    bolt: '<path d="M13 2L5 14h6l-1 8 8-12h-6z"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M4 19h16"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.8-4.4 4.3 1 6.1L12 17l-5.4 2.8 1-6.1L3.2 9.4l6.1-.8z"/>',
    check: '<path d="M4 12l5 5L20 6"/>', box: '<rect x="4" y="4" width="16" height="16" rx="2"/>',
    cross: '<path d="M6 6l12 12M18 6L6 18"/>', camera: '<rect x="3" y="7" width="18" height="13" rx="2"/><circle cx="12" cy="13.5" r="3.5"/><path d="M8 7l2-3h4l2 3"/>',
    megaphone: '<path d="M3 10v4l11 5V5z"/><path d="M14 8a4 4 0 0 1 0 8M6 15l1 5h3"/>', phone: '<path d="M5 4h4l2 5-3 2a12 12 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    paper: '<rect x="3" y="4" width="18" height="16"/><path d="M7 8h10M7 12h4M7 16h4M13 12h4v4h-4z"/>', gavel: '<path d="M14 4l6 6M10 8l6 6M12 6l4 4-6 6-4-4zM8 16l-5 5"/>',
    warn: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>', fire: '<path d="M12 22c-4 0-7-3-7-7 0-4 4-6 4-11 3 2 4 5 4 7 1-1 2-2 2-4 3 2 4 5 4 8 0 4-3 7-7 7z"/>',
    fist: '<path d="M7 11V7a2 2 0 0 1 4 0v4M11 9V6a2 2 0 0 1 4 0v5M15 9a2 2 0 0 1 4 0v4a8 8 0 0 1-8 8H9a5 5 0 0 1-5-5v-2a2 2 0 0 1 3-2"/>', hit: '<path d="M4 20l10-10M14 4l2 4 4 2-4 2-2 4-2-4-4-2 4-2z"/>',
    skull: '<path d="M12 3a8 8 0 0 0-8 8c0 3 2 5 3 6v3h10v-3c1-1 3-3 3-6a8 8 0 0 0-8-8z"/><circle cx="9" cy="11" r="1.6"/><circle cx="15" cy="11" r="1.6"/><path d="M10 20v-2M14 20v-2"/>',
    tv: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M8 2l4 4 4-4"/>', swords: '<path d="M4 4l10 10M20 4L10 14M6 17l-2 3M18 17l2 3M3 14l4 3M21 14l-4 3"/>',
    rain: '<path d="M6 14a4 4 0 0 1 1-8 5 5 0 0 1 9 1 3.5 3.5 0 0 1 1 7z"/><path d="M8 18l-1 3M12 18l-1 3M16 18l-1 3"/>', cloud: '<path d="M6 18a4 4 0 0 1 1-8 5 5 0 0 1 9 1 3.5 3.5 0 0 1 1 7z"/>',
    ice: '<path d="M12 2v20M3 7l18 10M21 7L3 17M9 4l3 2 3-2M9 20l3-2 3 2"/>', bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c1 1 1 2 1 2.5h6c0-.5 0-1.5 1-2.5A6 6 0 0 0 12 3z"/>',
    pen: '<path d="M4 20l4-1L19 8l-3-3L5 16z"/><path d="M14 7l3 3"/>', notebook: '<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M8 3v18M11 8h5M11 12h5"/>',
    scope: '<circle cx="10" cy="10" r="6"/><path d="M14.5 14.5L21 21"/>', up: '<path d="M12 20V5M6 11l6-6 6 6"/>', loop: '<path d="M4 12a8 8 0 0 1 14-5l2 2M20 12a8 8 0 0 1-14 5l-2-2M20 4v5h-5M4 20v-5h5"/>',
    column: '<path d="M4 21h16M6 21V9M10 21V9M14 21V9M18 21V9M3 9l9-5 9 5z"/>', medal: '<circle cx="12" cy="15" r="5"/><path d="M8 3l4 7 4-7M9 15l2 2 4-4"/>', moon: '<path d="M20 15A8 8 0 1 1 9 4a7 7 0 0 0 11 11z"/>',
    ball: '<circle cx="12" cy="12" r="8"/><path d="M7 6q3 6 0 12M17 6q-3 6 0 12"/>', mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    hide: '<path d="M3 12q9-9 18 0q-9 9-18 0z"/><path d="M4 20L20 4"/>', siren: '<path d="M6 18V12a6 6 0 0 1 12 0v6M4 18h16v3H4zM12 2v2M4 6l1.5 1.5M20 6l-1.5 1.5"/>', mask: '<rect x="5" y="4" width="14" height="16" rx="5"/><path d="M5 10h14M5 15h14M10 4v16M14 4v16"/>'
  };
  ART.ui = (name, size, title) => {
    const body = I[name] || I.ball;
    return `<svg class="ico" viewBox="0 0 24 24" width="${size || 16}" height="${size || 16}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${title ? `role="img" aria-label="${title}"` : 'aria-hidden="true"'}>${body}</svg>`;
  };
  // Emoji used across the engine/UI text → the drawn icon set
  const EMOJI = {
    '☕': 'coffee', '🏆': 'trophy', '🔒': 'lock', '🔊': 'soundOn', '🔈': 'soundOff', '⚙': 'gear', '📋': 'clipboard', '📅': 'calendar', '📖': 'book', '⚡': 'bolt',
    '⭐': 'star', '★': 'star', '📓': 'notebook', '⚖️': 'gavel', '⚖': 'gavel', '🔬': 'scope', '🧊': 'ice', '🔥': 'fire', '📣': 'megaphone', '💡': 'bulb', '🥊': 'fist',
    '💢': 'hit', '☠': 'skull', '⬆': 'up', '✅': 'check', '⬜': 'box', '📢': 'megaphone', '🌙': 'moon', '✍️': 'pen', '✍': 'pen', '🏛️': 'column', '🏛': 'column',
    '🏅': 'medal', '↩': 'loop', '☁': 'cloud', '🫥': 'hide', '📺': 'tv', '⚔️': 'swords', '⚔': 'swords', '⚠️': 'warn', '⚠': 'warn', '🌧️': 'rain', '🌧': 'rain',
    '🚨': 'siren', '⚾': 'ball', '📠': 'paper', '🔍': 'scope', '🗣️': 'megaphone', '🚫': 'cross', '🎹': 'soundOn', '📞': 'phone', '📰': 'paper', '😈': 'fire', '🤬': 'warn', '🧑‍⚖️': 'mask'
  };
  const EMOJI_RE = new RegExp(Object.keys(EMOJI).sort((a, b) => b.length - a.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + '|\\uFE0F', 'g');
  const escT = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  ART.iconizeDOM = root => {
    if (!root || typeof document === 'undefined' || !document.createTreeWalker) return;
    const w = document.createTreeWalker(root, 4), hits = [];
    while (w.nextNode()) { const n = w.currentNode; EMOJI_RE.lastIndex = 0; if (EMOJI_RE.test(n.nodeValue)) hits.push(n); }
    hits.forEach(n => {
      const p = n.parentNode;
      if (!p || /^(SCRIPT|STYLE|TEXTAREA|OPTION|TITLE|text|tspan)$/.test(p.nodeName)) return;
      const span = document.createElement('span'); span.className = 'icotext';
      EMOJI_RE.lastIndex = 0; span.innerHTML = ART.iconize(escT(n.nodeValue));
      p.replaceChild(span, n);
    });
  };
  ART.iconize = str => String(str).replace(EMOJI_RE, m => (EMOJI[m] ? ART.ui(EMOJI[m], 15) : ''));

  // ---------------------------------------------------------------------------
  // Empty states: a small sketch and a handwritten note
  // ---------------------------------------------------------------------------
  const EMPTY = {
    shame: '<path d="M10 40h44M14 40V16h36v24" /><path d="M20 22h24M20 28h18M20 34h22" stroke-dasharray="2 3"/><circle cx="50" cy="12" r="3"/>',
    chart: '<path d="M10 42h44M12 42V10"/><path d="M16 36l8-6 8 3 8-10 8 4" stroke-dasharray="3 3"/>',
    feed: '<path d="M10 14h30v16H22l-6 6v-6h-6z"/><path d="M28 34h22v10h-4v4l-4-4H28z"/>',
    book: '<path d="M8 14q12-6 24 2q12-8 24-2v28q-12-6-24 2q-12-8-24-2z"/><path d="M32 16v28"/>',
    people: '<circle cx="22" cy="18" r="6"/><circle cx="42" cy="18" r="6"/><path d="M12 42q10-16 20 0M32 42q10-16 20 0"/>',
    star: '<path d="M32 8l6 12 13 2-10 9 3 13-12-7-12 7 3-13-10-9 13-2z"/>'
  };
  ART.empty = (kind, note) => `<div class="empty"><svg viewBox="0 0 64 52" width="74" height="60" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${EMPTY[kind] || EMPTY.book}</svg><div class="pen">${note}</div></div>`;

  // A frame on the wall with nobody in it yet
  ART.vacant = size => `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true"><rect width="100" height="100" fill="#d9cfb8"/><path d="M12 100 Q14 78 42 74 V68 Q30 62 29 46 Q29 24 50 24 Q71 24 71 46 Q70 62 58 68 V74 Q86 78 88 100Z" fill="#a4977d"/><text x="50" y="60" text-anchor="middle" font-family="Playfair Display, Georgia, serif" font-weight="900" font-size="34" fill="#d9cfb8">?</text></svg>`;
  // The league's fax machine, with nothing to say
  ART.fax = size => `<svg viewBox="0 0 200 130" width="${size}" height="${size * .65}" aria-hidden="true"><ellipse cx="100" cy="121" rx="88" ry="6" fill="#000" opacity=".18"/><path d="M62 52 V10 Q62 4 68 4 H140 Q134 6 134 14 V52Z" fill="#fbf8ef" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/><path d="M72 18 H124 M72 26 H116 M72 34 H124" stroke="#c9c3b4" stroke-width="2.4"/><path d="M16 62 Q18 50 32 50 H168 Q182 50 184 62 L190 108 Q190 118 180 118 H20 Q10 118 10 108Z" fill="#cfc8b8" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M12 100 L10 108 Q10 118 20 118 H180 Q190 118 190 108 L188 100Z" fill="#a9a18f"/><path d="M52 50 H146 V57 H52Z" fill="#2a2622"/>
    <path d="M22 60 H52 V106 H18Z" fill="#b5ad9b" stroke="${INK}" stroke-width="2"/><path d="M26 58 Q18 58 19 70 L20 96 Q20 106 29 106 H40 Q47 105 46 96 Q42 92 42 82 Q42 72 47 68 Q48 58 40 58Z" fill="#2f2b27" stroke="${INK}" stroke-width="2"/><path d="M26 63 Q23 65 24 74" stroke="#fff" stroke-opacity=".35" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M14 104 q-9 6 -3 11 t-2 9" stroke="#2f2b27" stroke-width="3" fill="none"/>
    <rect x="66" y="66" width="66" height="19" rx="2" fill="#26362c" stroke="${INK}" stroke-width="2"/><text x="99" y="79.5" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-weight="700" font-size="10" fill="#9fe0a8">NO NEWS</text><circle cx="72" cy="98" r="3.4" fill="#b8241b" stroke="${INK}" stroke-width="1.4"/><circle cx="84" cy="98" r="3.4" fill="#6fbf73" stroke="${INK}" stroke-width="1.4"/><rect x="96" y="94" width="36" height="8" rx="2" fill="#8d8573" stroke="${INK}" stroke-width="1.4"/>
    ${Array.from({ length: 12 }, (_, i) => `<rect x="${144 + (i % 3) * 12}" y="${66 + Math.floor(i / 3) * 10}" width="8.5" height="6.8" rx="1.5" fill="#f4f2ec" stroke="${INK}" stroke-width="1.2"/>`).join('')}</svg>`;

  // ---------------------------------------------------------------------------
  // Newspaper photos v2: proper poses, backgrounds, print misregistration & bleed
  // ---------------------------------------------------------------------------
  // One figure for every news photo, built on joints so any pose keeps its proportions. Coordinates are
  // from the feet (0,0) up; `hip` and `sh` move the body for a crouch or a seat; he faces +x (dir -1 flips him).
  // L/R: hip, knee, ankle. l/r: shoulder, elbow, hand.
  const POSE = {
    stand: { L: [[-4, -38], [-5.5, -20], [-7, -3]], R: [[4, -38], [6, -20], [8, -3]], l: [[-9, -61], [-13, -50], [-11, -39]], r: [[9, -61], [13, -50], [11, -39]] },
    hips: { L: [[-4, -38], [-8, -20], [-11, -3]], R: [[4, -38], [8, -20], [11, -3]], l: [[-9, -61], [-20, -51], [-9, -41]], r: [[9, -61], [20, -51], [9, -41]] },
    flip: { L: [[-4, -38], [-9, -21], [-15, -3]], R: [[4, -38], [10, -22], [9, -3]], l: [[-9, -61], [-19, -55], [-26, -64]], r: [[9, -61], [20, -64], [28, -75]], lean: -5 },
    point: { L: [[-4, -38], [-10, -21], [-14, -3]], R: [[4, -38], [10, -22], [12, -3]], l: [[-9, -61], [-19, -52], [-9, -42]], r: [[9, -61], [20, -60], [31, -63]], lean: 8, open: 1 },
    thumb: { L: [[-4, -38], [-9, -20], [-13, -3]], R: [[4, -38], [10, -21], [14, -3]], l: [[-9, -61], [-17, -52], [-10, -44]], r: [[9, -61], [21, -68], [17, -84]], lean: 4, open: 1 },
    fist: { L: [[-4, -38], [-13, -23], [-21, -3]], R: [[4, -38], [15, -25], [15, -3]], l: [[-9, -61], [-14, -50], [-3, -51]], r: [[9, -61], [20, -62], [31, -66]], lean: 9, open: 1 },
    bunt: { hip: -34, sh: -57, L: [[-4, -34], [-12, -20], [-11, -3]], R: [[4, -34], [13, -20], [13, -3]], l: [[-9, -57], [-2, -46], [12, -46]], r: [[9, -57], [17, -49], [22, -45]], lean: 6 },
    arms: { L: [[-4, -38], [-8, -20], [-11, -3]], R: [[4, -38], [8, -20], [11, -3]], l: [[-9, -62], [-19, -71], [-17, -87]], r: [[9, -62], [19, -71], [18, -87]], open: 1 },
    lift: { L: [[-4, -38], [-7, -20], [-9, -3]], R: [[4, -38], [7, -20], [9, -3]], l: [[-9, -62], [-17, -74], [-9, -87]], r: [[9, -62], [17, -74], [9, -87]], open: 1 },
    jump: { L: [[-4, -38], [-14, -28], [-9, -13]], R: [[4, -38], [13, -30], [19, -16]], l: [[-9, -62], [-20, -69], [-21, -85]], r: [[9, -62], [18, -72], [15, -88]], open: 1 },
    slump: { L: [[-4, -38], [-6, -20], [-7, -3]], R: [[4, -38], [7, -21], [10, -3]], l: [[-9, -60], [-13, -48], [-8, -37]], r: [[9, -60], [13, -48], [9, -37]], lean: 7, nod: 16 },
    run: { L: [[-4, -38], [-7, -22], [-23, -19]], R: [[4, -38], [17, -30], [15, -11]], l: [[-9, -61], [-19, -52], [-14, -41]], r: [[9, -61], [16, -50], [27, -55]], lean: 13 },
    tag: { hip: -34, sh: -56, L: [[-4, -34], [-13, -20], [-13, -3]], R: [[4, -34], [14, -21], [17, -3]], l: [[-9, -56], [-15, -45], [-9, -36]], r: [[9, -56], [19, -45], [25, -32]], lean: 14, glove: 'r' },
    crouch: { hip: -19, sh: -42, L: [[-4, -19], [-16, -17], [-12, -3]], R: [[4, -19], [16, -17], [12, -3]], l: [[-9, -42], [-14, -31], [-8, -23]], r: [[9, -42], [18, -33], [22, -38]], glove: 'r' },
    sit: { hip: -25, sh: -46, L: [[-5, -25], [-9, -22], [-9, -3]], R: [[5, -25], [10, -22], [11, -3]], l: [[-9, -46], [-12, -33], [-4, -26]], r: [[9, -46], [13, -33], [5, -26]], lean: 6, nod: 20 },
    lean: { L: [[-4, -38], [-6, -20], [-6, -3]], R: [[4, -38], [6, -20], [6, -3]], l: [[-9, -59], [-15, -48], [-5, -44]], r: [[9, -59], [15, -48], [5, -44]], lean: 5 },
    kick: { L: [[-4, -38], [-5, -20], [-7, -3]], R: [[4, -38], [16, -30], [26, -14]], l: [[-9, -61], [-19, -54], [-22, -43]], r: [[9, -61], [18, -52], [24, -60]], lean: -7, open: 1 },
    five: { L: [[-4, -38], [-7, -20], [-10, -3]], R: [[4, -38], [8, -21], [10, -3]], l: [[-9, -61], [-13, -50], [-9, -40]], r: [[9, -61], [17, -68], [21, -82]], lean: 4 },
    slide: { L: [[-4, -38], [8, -30], [-1, -19]], R: [[4, -38], [9, -20], [10, -3]], l: [[-9, -61], [-20, -57], [-24, -46]], r: [[9, -61], [14, -73], [9, -85]], open: 1 }
  };
  const pl = (x, y, s, o) => {
    s = s || 1; o = o || {};
    const p = POSE[o.pose || 'stand'], hip = p.hip || -38, sh = (p.sh || -62) - 1, tone = `url(#${o.fill})`, ump = o.ump;
    const kit = ump ? INK : tone, pants = ump ? tone : PAPER, d = pts => 'M' + pts.map(q => q.join(' ')).join('L');
    const st = (pts, w, col) => `<path d="${d(pts)}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const mid = (a, b, k) => [+(a[0] + (b[0] - a[0]) * k).toFixed(1), +(a[1] + (b[1] - a[1]) * k).toFixed(1)];
    const leg = q => { const m = mid(q[1], q[2], .45); return st([q[0], q[1]], 11, INK) + st([q[1], q[2]], 8.6, INK) + st([q[0], q[1]], 8.4, pants) + st([q[1], m], 6.4, pants) + `<path d="M${q[2][0] - 3.6} ${q[2][1] + 3.4} q0 -5 4 -5 q6 .4 7 5z" fill="${INK}"/>`; };
    const arm = (q, g) => { const m = mid(q[0], q[1], .8), h = q[2]; return st([q[0], q[1]], 9, INK) + st([q[1], h], 7, INK) + (ump ? st([m, h], 1, PAPER) : st([q[1], h], 4.6, PAPER) + st([q[0], m], 6.6, PAPER) + st([q[0], m], 6.6, tone)) +
      (g ? `<ellipse cx="${h[0]}" cy="${h[1]}" rx="6" ry="6.6" fill="${INK}"/><path d="M${h[0] - 3} ${h[1] - 2.5} h6 M${h[0] - 3.5} ${h[1] + .5} h7" stroke="${PAPER}" stroke-width=".9"/>` : `<circle cx="${h[0]}" cy="${h[1]}" r="3.1" fill="${PAPER}" stroke="${INK}" stroke-width="1.6"/>`); };
    const hy = sh - 12, face = o.mask
      ? `<rect x="-3" y="${hy - 4}" width="10" height="11" rx="3" fill="${PAPER}" stroke="${INK}" stroke-width="1.8"/><path d="M-3 ${hy} H7 M-3 ${hy + 3.4} H7 M2 ${hy - 4} V${hy + 7}" stroke="${INK}" stroke-width="1.2"/>`
      : `<circle cx="1.2" cy="${hy - .3}" r="1" fill="${INK}"/><circle cx="5" cy="${hy - .3}" r="1" fill="${INK}"/><path d="M3.4 ${hy + .4} l1.4 2.2 h-1.6" fill="none" stroke="${INK}" stroke-width=".9"/>${(o.open === undefined ? p.open : o.open) ? `<ellipse cx="2.8" cy="${hy + 4.6}" rx="2" ry="1.7" fill="${INK}"/>` : `<path d="M.8 ${hy + 4.7} h4" stroke="${INK}" stroke-width="1.2" stroke-linecap="round"/>`}`;
    const cap = o.bare ? `<path d="M-6.8 ${hy + 1} Q-8 ${hy - 9} 0 ${hy - 9} Q8 ${hy - 9} 6.6 ${hy - 2} Q2 ${hy - 6} -3.5 ${hy - 4} Z" fill="${INK}"/>`
      : `<path d="M-6.9 ${hy - 2} Q-7 ${hy - 10} .4 ${hy - 10} Q7 ${hy - 9.6} 7 ${hy - 2.4} L13 ${hy - 1.8} Q13.5 ${hy - .2} 11 ${hy - .3} L-6.6 ${hy - .8} Z" fill="${INK}"/><path d="M-3.5 ${hy - 7.4} q2 -1.8 4.5 -1.4" stroke="${PAPER}" stroke-width=".9" fill="none" opacity=".7"/>`;
    const head = `<g transform="rotate(${p.nod || 0} 0 ${sh})"><path d="M-3 ${sh + 2} V${sh - 7} H3.4 V${sh + 2}Z" fill="${PAPER}" stroke="${INK}" stroke-width="1.4"/><ellipse cx=".4" cy="${hy}" rx="6.8" ry="7.8" fill="${PAPER}" stroke="${INK}" stroke-width="1.8"/><path d="M-6 ${hy} q.6 5.6 5 7.3 q-1.6 -3.6 -1 -7.3z" fill="${INK}" opacity=".3"/><ellipse cx="-3.4" cy="${hy + .8}" rx="1.3" ry="2" fill="${PAPER}" stroke="${INK}" stroke-width="1"/>${face}${cap}</g>`;
    const shirt = `M-9.6 ${sh + 1.5} Q0 ${sh - 3.5} 9.6 ${sh + 1.5} Q10.6 ${sh + 9} 8 ${hip + 1} H-8 Q-10.6 ${sh + 9} -9.6 ${sh + 1.5}Z`; // halftone needs paper under it
    const torso = `<path d="${shirt}" fill="${PAPER}"/><path d="${shirt}" fill="${kit}" stroke="${INK}" stroke-width="2"/><path d="M-9 ${sh + 2} Q-9.8 ${sh + 10} -7.4 ${hip} h5 Q-5 ${sh + 12} -4.5 ${sh}Z" fill="${INK}" opacity=".22"/>
      ${ump ? `<path d="M-1 ${sh} L2 ${sh + 5} L5 ${sh}" stroke="${PAPER}" stroke-width="1.4" fill="none"/>` : `<path d="M-2 ${sh - 1} L2 ${sh + 4} L6 ${sh - 1} M2 ${sh + 4} V${hip}" stroke="${INK}" stroke-width="1.2" fill="none"/><path d="M-5.5 ${sh + 11} q2 -4 3.6 -.6 t3.6 -.6 t4.5 -1.4" stroke="${PAPER}" stroke-width="4.2" fill="none" stroke-linecap="round"/><path d="M-5.5 ${sh + 11} q2 -4 3.6 -.6 t3.6 -.6 t4.5 -1.4" stroke="${INK}" stroke-width="1.3" fill="none" stroke-linecap="round"/>`}
      <path d="M-8.2 ${hip} H8.2" stroke="${INK}" stroke-width="3.4"/>`;
    const gl = o.glove || p.glove;
    return `<g transform="translate(${x} ${y}) scale(${s * (o.dir || 1)} ${s})${o.rot ? ` rotate(${o.rot} 0 -30)` : ''}">${o.air || o.rot ? '' : `<ellipse cx="0" cy="1" rx="19" ry="3.2" fill="${INK}" opacity=".32"/>`}${leg(p.L)}${leg(p.R)}
      <g transform="rotate(${p.lean || 0} 0 ${hip})">${arm(p.l, gl === 'l')}${torso}${head}${arm(p.r, gl === 'r')}${o.held || ''}</g></g>`;
  };
  const bat = (x1, y1, x2, y2) => `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M${(x1 + x2) / 2} ${(y1 + y2) / 2} L${x2} ${y2}" stroke="${INK}" stroke-width="8.4" stroke-linecap="round"/><path d="M${x1} ${y1} L${x2} ${y2}" stroke="${PAPER}" stroke-width="2.2" stroke-linecap="round"/><path d="M${(x1 + x2) / 2} ${(y1 + y2) / 2} L${x2} ${y2}" stroke="${PAPER}" stroke-width="5.4" stroke-linecap="round"/>`;
  const ball = (x, y) => `<circle cx="${x}" cy="${y}" r="4.2" fill="${PAPER}" stroke="${INK}" stroke-width="1.8"/><path d="M${x - 2.5} ${y - 2.5} q2 2.5 0 5 M${x + 2.5} ${y - 2.5} q-2 2.5 0 5" stroke="${INK}" stroke-width=".8" fill="none"/>`;
  const bag = (x, y) => `<path d="M${x - 13} ${y} l5 -5 h18 l5 5 v3 h-28z" fill="${PAPER}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`;
  const dust = (x, y, n, w) => Array.from({ length: n }, (_, i) => `<circle cx="${x + (i * 17) % w}" cy="${y - (i * 11) % 16}" r="${(1.4 + (i * 7) % 5 * .9).toFixed(1)}" fill="${i % 3 ? PAPER : INK}" stroke="${INK}" stroke-width=".9" opacity="${i % 3 ? .95 : .6}"/>`).join('');
  // the seats, a little out of focus: heads and shoulders in rows, darker toward the back
  const seats = (bottom, rows) => `<rect width="240" height="${bottom}" fill="${INK}"/>${Array.from({ length: rows }, (_, r) => { const y = bottom - 4 - r * 12.5; return Array.from({ length: 17 }, (q, i) => { const h = (i * 7 + r * 11) % 9, x = i * 15 + (r % 2) * 7.5 - 4; return h === 4 ? '' : `<path d="M${x - 6} ${y + 6} q0 -7 6 -7 t6 7z" fill="${PAPER}" opacity="${[.95, .4, .65][h % 3]}"/><circle cx="${x}" cy="${y - 4}" r="3.5" fill="${PAPER}"/>${h % 2 ? `<path d="M${x - 3.7} ${y - 4.6} a3.7 3.7 0 0 1 7.4 0z" fill="${INK}"/>` : ''}`; }).join(''); }).join('')}<rect width="240" height="${bottom}" fill="${INK}" opacity=".34"/>`;
  const BG = {
    crowd: d => `${seats(66, 5)}<rect y="64" width="240" height="17" fill="url(#${d})" stroke="${INK}" stroke-width="2"/><path d="M0 64 H240" stroke="${PAPER}" stroke-width="1.5"/><path d="M0 81 H240" stroke="${INK}" stroke-width="2"/>`,
    wall: d => `${seats(34, 3)}<rect y="33" width="240" height="45" fill="url(#${d})"/><path d="M0 33 H240 M0 78 H240" stroke="${INK}" stroke-width="2.5"/>${[['TIRES', 10, 62], ['COLD BEER', 82, 76], ['LAWYERS', 168, 64]].map(([t, x, w]) => `<rect x="${x}" y="41" width="${w}" height="28" fill="${PAPER}" stroke="${INK}" stroke-width="1.6"/><text x="${x + w / 2}" y="60" text-anchor="middle" font-family="IBM Plex Sans Condensed, IBM Plex Sans, sans-serif" font-weight="800" font-size="13.5" fill="${INK}">${t}</text>`).join('')}`,
    dugout: (d, l) => `<rect width="240" height="116" fill="url(#${d})"/><rect y="20" width="240" height="96" fill="${INK}" opacity=".5"/><rect width="240" height="20" fill="${PAPER}" stroke="${INK}" stroke-width="2.5"/><rect y="14" width="240" height="6" fill="${INK}"/>${[14, 48, 82, 116, 150, 184, 218].map((x, i) => `<rect x="${x - 13}" y="30" width="27" height="19" fill="${INK}"/>${i % 3 === 2 ? '' : `<path d="M${x - 8} 46 q-1 -11 8 -11 t9 9 h5 v2z" fill="url(#${l})" stroke="${PAPER}" stroke-width="1"/>`}`).join('')}<path d="M0 98 H240" stroke="${PAPER}" stroke-width="5"/><path d="M0 102 H240" stroke="${INK}" stroke-width="2"/>`
  };
  const rail = `<path d="M-2 104 H242 M-2 124 H242" stroke="${INK}" stroke-width="5"/><path d="M-2 103 H242 M-2 123 H242" stroke="${PAPER}" stroke-width="1.4"/>${[24, 88, 152, 216].map(x => `<path d="M${x} 102 V152" stroke="${INK}" stroke-width="5"/>`).join('')}`;
  const cup = (x, y) => `<path d="M${x} ${y} l1.5 9 h6 l1.5 -9z" fill="${PAPER}" stroke="${INK}" stroke-width="1.4"/>`;
  // v3: an optional spot color (the team's) prints as the offset second plate instead of red
  ART.newsPhoto = (kind, spot) => {
    const d = id('pd'), l = id('pl'), t = id('pt');
    const ground = `<rect width="240" height="150" fill="${PAPER}"/><path d="M0 78 H240 V150 H0 Z" fill="url(#${l})" opacity=".75"/><path d="M0 124 Q120 110 240 124 V150 H0 Z" fill="url(#${d})" opacity=".55"/>`;
    const A = { fill: d }, Z = { fill: l }, f = (o, x) => Object.assign({}, o, x);
    const confetti = Array.from({ length: 26 }, (_, i) => `<rect x="${(i * 53) % 236}" y="${(i * 29) % 78}" width="4" height="6.5" transform="rotate(${(i * 37) % 90} ${(i * 53) % 236} ${(i * 29) % 78})" fill="${i % 3 ? PAPER : INK}" stroke="${INK}" stroke-width=".8"/>`).join('');
    const S = {
      brawl: `${BG.crowd(d)}${pl(40, 124, 1, f(Z, { pose: 'run' }))}${pl(206, 124, 1, f(A, { pose: 'run', dir: -1 }))}${pl(122, 126, 1.05, f(A, { pose: 'arms' }))}<g class="mv mv-shake">${pl(84, 144, 1.28, f(A, { pose: 'fist' }))}</g><g class="mv mv-shake2">${pl(154, 145, 1.28, f(Z, { pose: 'fist', dir: -1, bare: 1 }))}</g>
        <path d="M112 34l5-13 6 11 11-9-2 13 13-1-10 8" stroke="${INK}" stroke-width="5" fill="${PAPER}" stroke-linejoin="round"/><path d="M112 34l5-13 6 11 11-9-2 13 13-1-10 8" stroke="${PAPER}" stroke-width="1.6" fill="none"/>${dust(66, 148, 16, 104)}<path d="M176 60 q0-7 7-7t7 6l6 1q0 2-3 2z" fill="${INK}" stroke="${PAPER}" transform="rotate(24 182 58)"/>`,
      batflip: `${BG.crowd(d)}${pl(98, 146, 1.42, f(A, { pose: 'flip' }))}<path d="M150 62 q14-26 40-22" stroke="${PAPER}" stroke-width="3" fill="none" stroke-dasharray="4 4"/><g class="mv mv-spin">${bat(164, 54, 206, 24)}</g>${ball(28, 18)}<path d="M36 22 Q60 34 76 60" stroke="${PAPER}" fill="none" stroke-width="2" stroke-dasharray="3 4"/>`,
      ejection: `${BG.wall(d)}${pl(76, 146, 1.3, f(Z, { pose: 'point' }))}<g class="mv mv-jerk">${pl(166, 146, 1.34, f(A, { pose: 'thumb', dir: -1, ump: 1 }))}</g><path d="M186 22l8-9M194 34l12-4M176 16l1-11" stroke="${PAPER}" stroke-width="2.6" stroke-linecap="round"/>`,
      bunt: `${BG.crowd(d)}${pl(52, 138, 1.12, f(Z, { pose: 'crouch', mask: 1 }))}<g class="mv mv-bob">${pl(112, 144, 1.32, f(A, { pose: 'bunt' }))}${bat(116, 90, 160, 82)}</g>${ball(174, 100)}<path d="M182 106q18 16 50 18" stroke="${INK}" stroke-width="2" stroke-dasharray="3 4" fill="none"/>${bag(118, 146)}`,
      trophy: `${BG.crowd(d)}${confetti}${pl(62, 152, 1.2, f(A, { pose: 'arms' }))}${pl(180, 152, 1.2, f(A, { pose: 'arms', dir: -1 }))}${pl(120, 172, 1.42, f(A, { pose: 'lift' }))}<g transform="translate(120 48)"><path d="M-17 -42 H17 V-24 Q15 -8 4 -5 V2 H10 V9 H-10 V2 H-4 V-5 Q-15 -8 -17 -24Z" fill="${PAPER}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/><path d="M-17 -36 H-26 Q-28 -18 -12 -14 M17 -36 H26 Q28 -18 12 -14" fill="none" stroke="${INK}" stroke-width="7"/><path d="M-17 -36 H-26 Q-28 -18 -12 -14 M17 -36 H26 Q28 -18 12 -14" fill="none" stroke="${PAPER}" stroke-width="3"/><path d="M4 -42 H17 V-24 Q15 -8 4 -5Z" fill="url(#${d})"/><path d="M-10 -36 V-22" stroke="${INK}" stroke-width="1.6"/></g>`,
      gavel: `<rect width="240" height="150" fill="url(#${d})"/><rect y="104" width="240" height="46" fill="${PAPER}"/><path d="M0 104 H240" stroke="${INK}" stroke-width="3"/><path d="M0 116 H240 M0 131 H240" stroke="${INK}" stroke-width=".9" opacity=".5"/><path d="M150 112 l58 -7 10 32 -62 8z" fill="${PAPER}" stroke="${INK}" stroke-width="2"/><path d="M160 119 l42 -5 M163 126 l42 -5 M166 133 l28 -3.5" stroke="${INK}" stroke-width="1.6"/><ellipse cx="82" cy="126" rx="44" ry="11" fill="${INK}"/><ellipse cx="82" cy="120" rx="44" ry="11" fill="url(#${l})" stroke="${INK}" stroke-width="2.5"/>
        <g class="mv mv-slam"><path d="M112 70 L204 34" stroke="${INK}" stroke-width="12" stroke-linecap="round"/><path d="M114 68 L202 33" stroke="${PAPER}" stroke-width="3" stroke-linecap="round" opacity=".8"/><g transform="rotate(-21 88 78)"><rect x="66" y="42" width="44" height="72" rx="6" fill="${PAPER}" stroke="${INK}" stroke-width="3"/><rect x="88" y="43" width="21" height="70" rx="5" fill="url(#${d})"/><path d="M66 56 H110 M66 62 H110 M66 95 H110 M66 101 H110" stroke="${INK}" stroke-width="2.4"/></g></g><path d="M28 108l-16-8M30 122l-19 2M36 94l-10-13M142 98l12-9" stroke="${PAPER}" stroke-width="3.2" stroke-linecap="round"/>`,
      devil: `${BG.wall(d)}<path d="M46 150 Q50 112 96 106 H144 Q190 112 194 150Z" fill="${INK}"/><path d="M102 106 L120 138 L138 106Z" fill="${PAPER}"/><path d="M115 112 h10 l4 28 -9 8 -9 -8z" fill="url(#${d})" stroke="${INK}" stroke-width="1.6"/><path d="M106 96 V112 L120 122 L134 112 V96Z" fill="${PAPER}" stroke="${INK}" stroke-width="2"/><path d="M92 62 Q90 104 120 110 Q150 104 148 62 Q146 34 120 34 Q94 34 92 62Z" fill="${PAPER}" stroke="${INK}" stroke-width="2.6"/><path d="M93 66 Q94 102 116 108 Q104 90 106 60Z" fill="${INK}" opacity=".25"/><path d="M90 66 Q86 28 120 27 Q154 28 150 66 Q146 50 134 46 Q116 52 98 46 Q93 52 90 66Z" fill="${INK}"/><path d="M96 62 h21 v7 q-2 7 -10 7 t-10 -7z M123 62 h21 v7 q-2 7 -10 7 t-10 -7z M116 64 h8" fill="${INK}" stroke="${INK}" stroke-width="1.6"/><path d="M100 66 l6 -2" stroke="${PAPER}" stroke-width="1.6"/><path d="M104 90 Q120 102 138 86 Q134 98 120 99 Q108 98 104 90Z" fill="${PAPER}" stroke="${INK}" stroke-width="2"/><path d="M112 94 v4 M120 95 v4 M128 93 v4" stroke="${INK}" stroke-width="1"/>
        <g class="mv mv-shake" fill="none" stroke="${INK}" stroke-linecap="round" stroke-linejoin="round"><path d="M99 36 Q82 24 88 4 Q96 20 111 29 M141 36 Q158 24 152 4 Q144 20 129 29" stroke-width="4" fill="${PAPER}"/><path d="M91 12 l5 6 M90 18 l9 8 M149 12 l-5 6 M150 18 l-9 8" stroke-width="1.6"/><path d="M114 104 L121 128 L127 104" stroke-width="3.4" fill="${PAPER}"/><path d="M108 87 q-7 -7 -14 -2 M133 86 q8 -7 14 -1" stroke-width="2.8"/></g>`,
      celebrate: `${BG.crowd(d)}${confetti}${pl(58, 142, 1.2, f(A, { pose: 'arms' }))}${pl(184, 142, 1.2, f(A, { pose: 'five', dir: -1 }))}<g class="mv mv-bounce">${pl(120, 130, 1.3, f(A, { pose: 'jump', air: 1 }))}</g><ellipse cx="120" cy="145" rx="24" ry="3.6" fill="${INK}" opacity=".35"/>`,
      slump: `${BG.dugout(d, l)}<path d="M0 116 H240 V150 H0Z" fill="${PAPER}"/><path d="M0 116 H240 V150 H0Z" fill="url(#${l})"/>${pl(112, 142, 1.5, f(A, { pose: 'sit', open: 0 }))}${cup(168, 133)}<g transform="rotate(78 196 140)">${cup(190, 134)}</g><path d="M40 142 l34 -44" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M58 119 l15 -20" stroke="${PAPER}" stroke-width="1.6"/>`,
      hiddenball: `${BG.wall(d)}${pl(158, 144, 1.3, f(A, { pose: 'hips' }))}${pl(72, 145, 1.32, f(Z, { pose: 'tag' }))}${ball(110, 97)}${bag(142, 146)}<text x="188" y="34" font-family="Playfair Display, Georgia, serif" font-weight="900" font-size="40" fill="${PAPER}" stroke="${INK}" stroke-width="5" paint-order="stroke">?</text>`,
      rain: `<rect width="240" height="82" fill="url(#${d})"/><path d="M0 60 q40 -12 80 -4 t90 -4 t70 2 V82 H0Z" fill="${INK}" opacity=".55"/><path d="M22 88 H204 L240 134 V150 H0 V122Z" fill="${INK}"/><path d="M22 88 H204 L240 134 V150 H0 V122Z" fill="url(#${l})" opacity=".5"/><path d="M60 89 L30 149 M108 89 L98 149 M156 89 L168 149" stroke="${PAPER}" stroke-width="1.6" opacity=".75"/><path d="M52 122 q12 -5 24 0 q-12 5 -24 0z M126 134 q15 -5 30 0 q-15 5 -30 0z" fill="${PAPER}" opacity=".9"/>${pl(150, 118, 1, f(A, { pose: 'run', dir: -1 }))}${pl(192, 136, 1.2, f(A, { pose: 'run', dir: -1 }))}${pl(44, 132, 1.12, { fill: l, pose: 'lift', bare: 1, open: 0 })}<path d="M12 44 Q16 16 46 16 Q76 16 80 44 Q70 37 62 44 Q54 37 46 44 Q38 37 30 44 Q20 37 12 44Z" fill="${INK}" stroke="${PAPER}" stroke-width="1.6"/>${Array.from({ length: 34 }, (_, i) => `<path d="M${(i * 43) % 246} ${(i * 31) % 118}l-5 14" stroke="${i % 2 ? PAPER : INK}" stroke-width="1.7" stroke-linecap="round"/>`).join('')}`,
      scandal: `<rect width="240" height="150" fill="url(#${d})"/><g transform="rotate(-5 120 80)"><rect x="24" y="18" width="150" height="126" fill="${PAPER}" stroke="${INK}" stroke-width="2.6"/><path d="M44 18 V144" stroke="${INK}" stroke-width="1.3"/><text x="54" y="40" font-family="Special Elite, monospace" font-size="15" fill="${INK}">THE NOTEBOOK</text>${[52, 64, 76, 88, 100, 112, 124, 136].map((y, i) => `<path d="M54 ${y} H${i % 3 === 2 ? 118 : 160}" stroke="${INK}" stroke-width="3" opacity=".7"/>`).join('')}</g><path d="M178 112 L218 148" stroke="${INK}" stroke-width="15" stroke-linecap="round"/><path d="M182 114 L214 143" stroke="${PAPER}" stroke-width="2.4" stroke-linecap="round" opacity=".8"/><circle cx="146" cy="80" r="43" fill="${PAPER}" stroke="${INK}" stroke-width="8"/><circle cx="146" cy="80" r="39" fill="none" stroke="${PAPER}" stroke-width="1.4"/><text x="146" y="78" text-anchor="middle" font-family="Permanent Marker, cursive" font-size="14" fill="${INK}">MAKE HIM</text><text x="146" y="101" text-anchor="middle" font-family="Permanent Marker, cursive" font-size="23" fill="${INK}">MAD</text><path d="M118 60 q10 -14 28 -15" stroke="${INK}" stroke-width="2" fill="none" opacity=".5"/>`,
      ump: `${BG.wall(d)}<g class="mv mv-jerk">${pl(120, 160, 1.68, f(A, { pose: 'thumb', ump: 1 }))}</g><path d="M166 18l11-9M174 32l15-3M160 8l3-9" stroke="${PAPER}" stroke-width="3" stroke-linecap="round"/>`,
      // v3: scenes tied to what happened
      argue: `${BG.crowd(d)}${pl(84, 147, 1.4, f(A, { pose: 'point' }))}${pl(168, 147, 1.4, f(Z, { pose: 'hips', dir: -1, ump: 1 }))}<path d="M124 22 q10-9 20-1 M121 34 q12-8 24 0" stroke="${PAPER}" stroke-width="2.6" fill="none" stroke-linecap="round"/>${dust(100, 149, 9, 48)}`,
      mound: `${BG.crowd(d)}<path d="M20 150 Q60 122 120 121 Q180 122 220 150Z" fill="${PAPER}" stroke="${INK}" stroke-width="2"/><path d="M20 150 Q60 122 120 121 Q180 122 220 150Z" fill="url(#${d})" opacity=".6"/><rect x="106" y="125" width="28" height="4.5" fill="${PAPER}" stroke="${INK}" stroke-width="1.4"/>${pl(120, 128, 1.3, f(A, { pose: 'slump', glove: 'l' }))}<path d="M104 28q-7-6 0-12t0-13M146 28q7-6 0-12t0-13" stroke="${PAPER}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`,
      slide: `${BG.crowd(d)}${bag(146, 140)}<g class="mv mv-shake">${pl(94, 152, 1.28, f(A, { pose: 'slide', rot: -66 }))}</g>${pl(186, 144, 1.26, f(Z, { pose: 'tag', dir: -1 }))}${dust(64, 149, 22, 92)}`,
      dirtkick: `${BG.wall(d)}${pl(84, 146, 1.34, f(A, { pose: 'kick' }))}${pl(184, 146, 1.34, f(Z, { pose: 'hips', dir: -1, ump: 1 }))}${dust(122, 136, 22, 46)}`,
      handshake: `${BG.crowd(d)}${pl(46, 128, 1.02, f(A, { pose: 'five' }))}${pl(92, 128, 1.02, f(A, { pose: 'five', dir: -1 }))}${pl(200, 128, 1.02, f(A, { pose: 'stand', dir: -1 }))}<g class="mv mv-bounce">${pl(114, 149, 1.34, f(A, { pose: 'five' }))}</g>${pl(172, 149, 1.34, f(A, { pose: 'five', dir: -1 }))}<path d="M143 26v-11M133 29l-6-9M153 29l6-9" stroke="${PAPER}" stroke-width="2.8" stroke-linecap="round"/>`,
      dugout: `${BG.dugout(d, l)}${[34, 82, 134, 188].map((x, i) => pl(x, 158, 1.24, { fill: i === 2 ? l : d, pose: i % 2 ? 'slump' : 'lean', dir: i === 1 ? -1 : 1, bare: i === 2, open: 0 })).join('')}${rail}`,
      pile: `${BG.crowd(d)}${confetti}${pl(38, 134, 1.05, f(A, { pose: 'run' }))}${pl(204, 134, 1.05, f(A, { pose: 'run', dir: -1 }))}${pl(92, 156, 1.15, f(A, { pose: 'slide', rot: -84 }))}${pl(150, 156, 1.15, f(A, { pose: 'slide', rot: -84, dir: -1 }))}${pl(100, 142, 1.1, f(A, { pose: 'jump', rot: -38 }))}${pl(144, 142, 1.1, f(A, { pose: 'jump', rot: -34, dir: -1 }))}<g class="mv mv-bounce">${pl(121, 128, 1.14, f(A, { pose: 'arms', air: 1 }))}</g>`,
      boo: `${seats(150, 12)}${[[36, 218, 'arms', 1], [92, 222, 'point', 1], [150, 218, 'arms', -1], [206, 222, 'fist', -1]].map(([x, y, p, dir], i) => pl(x, y, 1.9, { fill: i % 2 ? d : l, pose: p, dir, bare: i === 1, open: 1 })).join('')}<g class="mv mv-bob"><rect x="52" y="6" width="132" height="42" fill="${PAPER}" stroke="${INK}" stroke-width="3" transform="rotate(-3 118 27)"/><text x="118" y="41" text-anchor="middle" font-family="Permanent Marker, cursive" font-size="36" fill="${INK}" transform="rotate(-3 118 27)">BOOO!</text></g>`
    };
    const scene = S[kind] || S.celebrate;
    return `<svg viewBox="0 0 240 150" role="img" aria-label="Newspaper photo: ${kind}" class="sketchy"><defs>
      <pattern id="${d}" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="2" cy="2" r="1.55" fill="${INK}"/></pattern>
      <pattern id="${l}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="2.5" cy="2.5" r="1" fill="${INK}"/></pattern>
      <filter id="${t}"><feColorMatrix values="0 0 0 0 .72 0 0 0 0 .14 0 0 0 0 .10 0 0 0 .9 0"/></filter></defs>
      ${spot ? `<filter id="${t}s"><feColorMatrix values="0 0 0 0 ${(parseInt(spot.slice(1, 3), 16) / 255).toFixed(2)} 0 0 0 0 ${(parseInt(spot.slice(3, 5), 16) / 255).toFixed(2)} 0 0 0 0 ${(parseInt(spot.slice(5, 7), 16) / 255).toFixed(2)} 0 0 0 .9 0"/></filter>` : ''}
      ${ground}<g filter="url(#${t}${spot ? 's' : ''})" opacity="${spot ? .45 : .32}" transform="translate(1.6 1.1)">${scene}</g><g style="filter:url(#uw-bleed)">${scene}</g>
      <path d="M0 0L240 150" stroke="#000" stroke-opacity=".05" stroke-width="18"/><rect width="240" height="150" fill="none" stroke="${INK}" stroke-opacity=".15"/></svg>`;
  };

  // ---------------------------------------------------------------------------
  // Rulebook plates: one drawing per rule, printed like an old field manual (ink plus one spot color).
  // Ours wear the spot color, theirs are halftone grey. 240 × 104, feet on the ground line at about y 95.
  // ---------------------------------------------------------------------------
  const SPOT = { batter: '#2f62a8', pitcher: '#2c7c4a', team: '#a3682f', office: '#83438a', call: '#b8241b' };
  const say = (x, y, w, h, tail, inner) => `<path d="M${x + 6} ${y} H${x + w - 6} q6 0 6 6 V${y + h - 6} q0 6 -6 6 H${x + (tail > 0 ? w * .72 : w * .42)} l${tail} 9 l${tail > 0 ? -12 : 2} -9 H${x + 6} q-6 0 -6 -6 V${y + 6} q0 -6 6 -6z" fill="${PAPER}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>${inner}`;
  const letters = (x, y, t, size, font, fill) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="${font || 'Permanent Marker, cursive'}" font-size="${size}" fill="${fill || INK}">${t}</text>`;
  const track = (d, w) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w || 1.8}" stroke-dasharray="2 5" stroke-linecap="round"/>`;
  const heap = (x, w) => `<path d="M${x - w} 96 Q${x - w * .5} 84 ${x} 83 Q${x + w * .5} 84 ${x + w} 96Z" fill="${PAPER}" stroke="${INK}" stroke-width="1.8"/><rect x="${x - 11}" y="85" width="22" height="3.6" fill="${PAPER}" stroke="${INK}" stroke-width="1.3"/>`;
  const board = (x, y, rows) => `<path d="M${x + 12} ${y + 34} V96 M${x + 62} ${y + 34} V96" stroke="${INK}" stroke-width="3.4"/><rect x="${x}" y="${y}" width="74" height="37" fill="${INK}"/><rect x="${x + 2.5}" y="${y + 2.5}" width="69" height="32" fill="none" stroke="${PAPER}" stroke-width=".9"/>${rows.map(([a, b], i) => `<text x="${x + 8}" y="${y + 15 + i * 14}" font-family="IBM Plex Sans Condensed, IBM Plex Sans, sans-serif" font-weight="700" font-size="11" fill="${PAPER}">${a}</text><text x="${x + 67}" y="${y + 15 + i * 14}" text-anchor="end" font-family="IBM Plex Sans Condensed, IBM Plex Sans, sans-serif" font-weight="700" font-size="12" fill="${PAPER}">${b}</text>`).join('')}`;
  const dial = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${PAPER}" stroke="${INK}" stroke-width="2.6"/>${Array.from({ length: 12 }, (_, i) => `<path d="M${x} ${y - r + 3} v${i % 3 ? 2 : 4}" stroke="${INK}" stroke-width="1.3" transform="rotate(${i * 30} ${x} ${y})"/>`).join('')}<path d="M${x} ${y} V${y - r * .62} M${x} ${y} l${r * .42} ${r * .2}" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="1.8" fill="${INK}"/>`;
  const note = (x, y, s) => `<path d="M${x} ${y} v${-14 * s} l${9 * s} ${-3 * s} v${13 * s}" fill="none" stroke="${INK}" stroke-width="${2 * s}"/><ellipse cx="${x - 3 * s}" cy="${y}" rx="${3.6 * s}" ry="${2.7 * s}" fill="${INK}"/><ellipse cx="${x + 6 * s}" cy="${y - 4 * s}" rx="${3.6 * s}" ry="${2.7 * s}" fill="${INK}"/>`;
  ART.ruleArt = (ruleId, kind) => {
    const a = id('ra'), g = id('rg'), spot = SPOT[kind] || SPOT.batter;
    const U = (x, y, s, pose, o) => pl(x, y, s, Object.assign({ fill: a, pose }, o)), T = (x, y, s, pose, o) => pl(x, y, s, Object.assign({ fill: g, pose }, o));
    const S = {
      admire: () => `${heap(40, 34)}${T(40, 87, .74, 'slump', { glove: 'l' })}${U(130, 97, 1.1, 'flip')}${track('M150 52 Q176 6 226 12')}${ball(228, 13)}<g transform="rotate(12 184 60)">${bat(168, 74, 198, 46)}</g><path d="M160 46 q6 -12 18 -14 M206 72 q-3 10 -14 14" stroke="${INK}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
      sweet: () => `${heap(42, 34)}${T(42, 87, .74, 'hips', { glove: 'l' })}${U(128, 97, 1.08, 'lean')}<g transform="rotate(8 152 70)">${bat(150, 96, 155, 58)}</g>${dial(200, 46, 27)}<path d="M200 12 v5 M194 11 h12" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`,
      bunt: () => `${board(8, 12, [['HITS', '0'], ['INNING', '9']])}${T(112, 97, .86, 'crouch', { mask: 1 })}${U(154, 98, 1.1, 'bunt', { held: bat(8, -46, 40, -52) })}${ball(212, 84)}${track('M196 56 Q210 62 211 76')}`,
      umpire: () => `${T(66, 97, 1.02, 'lean', { ump: 1, mask: 1 })}${T(112, 98, .86, 'crouch', { mask: 1 })}${U(168, 98, 1.1, 'five', { dir: -1 })}${say(84, 5, 46, 20, 10, letters(107, 20, 'hm?', 13))}<g transform="rotate(16 196 70)">${bat(190, 92, 200, 56)}</g>`,
      mound: () => `${heap(124, 86)}${T(74, 90, .92, 'hips', { glove: 'l' })}${U(136, 86, 1, 'run')}${[[196, 92], [212, 94], [228, 96], [26, 97], [12, 98]].map(([x, y], i) => `<path d="M${x} ${y} q3 -3 7 0 q-3 3 -7 0z" fill="${INK}" opacity="${i < 3 ? .75 : .3}"/>`).join('')}${say(92, 4, 28, 18, -9, letters(106, 18, '!!', 13))}`,
      inside: () => `${heap(38, 32)}${U(40, 87, .84, 'fist', { glove: 'l' })}${T(190, 94, 1.05, 'jump', { air: 1, dir: -1 })}<ellipse cx="190" cy="97" rx="20" ry="3" fill="${INK}" opacity=".3"/>${track('M74 40 Q120 30 160 48')}${ball(166, 50)}<path d="M170 88 h14 l5 5 h-24z" fill="${PAPER}" stroke="${INK}" stroke-width="1.6" transform="translate(-28 3)"/>`,
      stare: () => `${heap(48, 36)}${U(50, 88, .98, 'hips', { glove: 'l' })}${T(202, 97, .98, 'slump', { dir: -1 })}<path d="M64 20 L190 26 M64 20 L190 34" stroke="${INK}" stroke-width="1.5" stroke-dasharray="7 4"/><g transform="translate(126 46)"><path d="M-25 0 Q0 -19 25 0 Q0 17 -25 0Z" fill="${PAPER}" stroke="${INK}" stroke-width="2.4"/><circle r="8.4" fill="${spot}" stroke="${INK}" stroke-width="1.6"/><circle r="3.6" fill="${INK}"/><path d="M-26 -9 Q0 -27 26 -12" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/></g>`,
      rosin: () => `${heap(76, 56)}${U(72, 88, 1.02, 'point', { glove: 'l', open: 0 })}<path d="M100 24 q-7 -8 1 -12 h9 q8 5 1 12 q5 12 -5 13 q-11 0 -6 -13z" fill="${PAPER}" stroke="${INK}" stroke-width="1.8"/><path d="M100 24 h11" stroke="${INK}" stroke-width="2.2"/>${dust(94, 58, 14, 42)}${T(208, 97, .9, 'crouch', { dir: -1, mask: 1 })}${[0, 1, 2, 3].map(i => `<g transform="translate(${140 + i * 13} 26)"><path d="M0 0 v15" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M-5 3 l10 9 M5 3 l-10 9" stroke="${spot}" stroke-width="2.2" stroke-linecap="round"/></g>`).join('')}`,
      chorus: () => `${[[34, 'arms', 1], [84, 'five', 1], [146, 'arms', -1], [198, 'five', -1]].map(([x, p, dir], i) => U(x, 112 + (i % 2) * 3, 1.12, p, { dir, open: 1, bare: i === 2 })).join('')}<path d="M-2 88 H242" stroke="${INK}" stroke-width="6"/><path d="M-2 87 H242" stroke="${PAPER}" stroke-width="1.6"/>${[22, 92, 162, 232].map(x => `<path d="M${x} 88 V106" stroke="${INK}" stroke-width="5"/>`).join('')}${note(62, 30, .9)}${note(116, 24, 1.1)}${note(172, 32, .9)}`,
      earnDP: () => `${bag(150, 94)}${U(88, 101, 1.02, 'slide', { rot: -66 })}${T(178, 87, .9, 'jump', { dir: -1, air: 1 })}<ellipse cx="182" cy="97" rx="18" ry="3" fill="${INK}" opacity=".3"/>${dust(40, 98, 22, 92)}${track('M204 18 Q222 10 236 12')}${ball(203, 18)}`,
      runup: () => `${board(150, 10, [['US', '14'], ['THEM', '1']])}${U(68, 97, 1.1, 'run')}${bag(126, 95)}<path d="M8 50 H30 M2 64 H26 M10 78 H28" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>${dust(20, 97, 8, 30)}`,
      chirp: () => `${U(34, 114, 1.14, 'lean', { open: 1 })}${U(82, 116, 1.14, 'five', { open: 1 })}<path d="M-2 90 H122" stroke="${INK}" stroke-width="6"/><path d="M-2 89 H122" stroke="${PAPER}" stroke-width="1.6"/><path d="M118 90 V106 M58 90 V106" stroke="${INK}" stroke-width="5"/>${heap(200, 34)}${T(202, 87, .82, 'slump', { dir: -1, glove: 'l' })}${say(104, 5, 72, 22, -12, letters(140, 20, 'NICE HAIR', 11))}${say(126, 38, 44, 20, -14, letters(148, 53, 'psst!', 12))}`,
      signs: () => `${bag(44, 96)}${U(52, 95, 1.02, 'five')}${T(188, 98, 1.16, 'crouch', { dir: -1, mask: 1 })}<path d="M74 18 L164 48 M74 18 L164 60" stroke="${INK}" stroke-width="1.4" stroke-dasharray="6 4"/><g transform="translate(212 22)"><circle r="17" fill="${PAPER}" stroke="${INK}" stroke-width="2"/><path d="M-5 9 V-7 M0 9 V-10 M5 9 V2" stroke="${INK}" stroke-width="4.4" stroke-linecap="round"/><path d="M-5 8 V-6 M0 8 V-9 M5 8 V3" stroke="${PAPER}" stroke-width="1.8" stroke-linecap="round"/></g>`,
      // the moment of a decision: the same plates, for the card that stops the game (v26). Kinds are ask()'s kinds in engine.js and extras.js
      call_pressure: () => `${heap(178, 42)}${T(178, 87, .88, 'slump', { dir: -1, glove: 'l' })}<path d="M157 28 q-7 -6 0 -11 t0 -10 M199 28 q7 -6 0 -11 t0 -10" fill="none" stroke="${spot}" stroke-width="3" stroke-linecap="round"/>${U(34, 116, 1.16, 'lean', { open: 1 })}${U(84, 118, 1.16, 'arms', { open: 1 })}<path d="M-2 90 H122 M118 90 V106" stroke="${INK}" stroke-width="6"/><path d="M-2 89 H122" stroke="${PAPER}" stroke-width="1.6"/>${say(100, 8, 44, 21, -11, letters(122, 23, '#@!', 13))}`,
      call_mound: () => `${heap(150, 70)}${U(164, 87, 1.04, 'slump', { dir: -1, glove: 'l' })}${U(116, 91, 1.04, 'hips', { bare: 1 })}${U(212, 96, .96, 'stand', { dir: -1, mask: 1 })}${say(72, 4, 40, 20, 10, letters(92, 18, 'so…', 12))}${track('M8 97 Q50 96 88 92', 2.4)}`,
      call_edge: () => `${heap(58, 42)}${T(60, 87, .9, 'fist', { glove: 'l' })}<path d="M38 28 q-7 -6 0 -11 t0 -9 M84 28 q7 -6 0 -11 t0 -9" fill="none" stroke="${spot}" stroke-width="3" stroke-linecap="round"/>${track('M88 46 Q140 34 176 50')}${ball(180, 51)}${U(204, 98, 1.1, 'lean', { dir: -1 })}<g transform="rotate(-10 186 66)">${bat(186, 94, 180, 56)}</g>`,
      call_bunt: () => S.bunt(),
      call_agitator: () => `${board(150, 12, [['INNING', '8'], ['LEAD', '1']])}${U(104, 98, 1.12, 'point')}<g transform="rotate(8 92 60)">${bat(94, 92, 84, 50)}</g>${T(34, 97, .9, 'crouch', { mask: 1 })}${say(44, 8, 46, 20, 11, letters(67, 23, 'hey!', 12))}`,
      call_stall: () => `${bag(30, 95)}${T(40, 93, .96, 'lean')}${bag(208, 95)}${T(198, 93, .96, 'lean', { dir: -1 })}${heap(120, 46)}${U(120, 87, 1.04, 'slump', { glove: 'l' })}<path d="M97 26 q-7 -6 0 -11 M143 26 q7 -6 0 -11" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`,
      call_response: () => `${heap(40, 34)}${T(40, 87, .9, 'hips', { glove: 'l' })}${track('M60 46 Q96 36 126 62')}${ball(130, 66)}<path d="M137 58 l8 -7 M140 66 h11 M136 74 l8 6" stroke="${spot}" stroke-width="2.8" stroke-linecap="round"/>${U(180, 114, 1.02, 'slide', { rot: -80, open: 1 })}${U(224, 97, 1, 'hips', { dir: -1 })}`,
      call_ump: () => `${U(76, 98, 1.12, 'five', { open: 1 })}${T(166, 98, 1, 'hips', { dir: -1, ump: 1 })}<path d="M140 26 q-7 -6 0 -11 M192 26 q7 -6 0 -11" fill="none" stroke="${spot}" stroke-width="3" stroke-linecap="round"/>${say(90, 5, 50, 21, -12, letters(115, 20, 'really?', 11))}${T(214, 99, .84, 'crouch', { dir: -1, mask: 1 })}`,
      call_showdown: () => `${heap(52, 42)}${T(54, 87, .9, 'stand', { glove: 'l' })}${U(196, 98, 1.12, 'lean', { dir: -1 })}<g transform="rotate(-14 180 62)">${bat(180, 92, 172, 52)}</g><path d="M84 66 H104 M140 66 H158" stroke="${INK}" stroke-width="2.6" stroke-dasharray="7 5"/><path d="M122 34 l7 13 14 -5 -5 14 13 7 -13 7 5 14 -14 -5 -7 13 -7 -13 -14 5 5 -14 -13 -7 13 -7 -5 -14 14 5Z" fill="${spot}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><text x="122" y="70" text-anchor="middle" font-family="Playfair Display, Georgia, serif" font-weight="900" font-size="18" fill="${PAPER}">VS</text>`,
      call_homer: () => S.admire(),
      call_rally: () => `${T(36, 97, .96, 'arms')}${T(90, 98, 1, 'fist')}${T(152, 98, .98, 'arms', { dir: -1 })}${T(206, 97, .96, 'hips', { dir: -1 })}<path d="M64 22 l-5 -11 M121 18 V5 M180 22 l5 -11" stroke="${spot}" stroke-width="3" stroke-linecap="round"/>${dust(12, 98, 18, 216)}`,
      call_rain: () => `<path d="M0 30 q30 -16 66 -6 t74 -4 t100 4 V0 H0Z" fill="${INK}" opacity=".78"/><path d="${Array.from({ length: 22 }, (_, i) => `M${(i * 47) % 238} ${34 + (i * 13) % 44} l-4 12`).join(' ')}" stroke="${INK}" stroke-width="1.5" stroke-linecap="round" opacity=".6"/><path d="M96 98 L112 82 H240 V98Z" fill="${spot}" stroke="${INK}" stroke-width="2"/><path d="M140 97 L148 83 M184 97 L188 83" stroke="${INK}" stroke-width="1.2"/>${U(74, 97, 1.06, 'run', { dir: -1 })}${U(34, 98, 1.06, 'run', { dir: -1 })}<path d="M58 66 L104 88" stroke="${INK}" stroke-width="2"/>`,
      call_error: () => `${T(168, 96, .96, 'slump', { dir: -1, glove: 'l' })}${track('M96 88 Q150 78 208 94', 2.2)}${ball(214, 95)}${U(30, 116, 1.14, 'arms', { open: 1 })}${U(80, 118, 1.14, 'five', { open: 1 })}<path d="M-2 90 H114 M110 90 V106" stroke="${INK}" stroke-width="6"/><path d="M-2 89 H114" stroke="${PAPER}" stroke-width="1.6"/><path d="M146 27 l-8 -8 M168 13 V3 M190 27 l8 -8" stroke="${spot}" stroke-width="2.8" stroke-linecap="round"/>`,
      story: () => `<g transform="rotate(-4 90 54)"><rect x="34" y="10" width="112" height="88" fill="${PAPER}" stroke="${INK}" stroke-width="2.2"/><text x="90" y="25" text-anchor="middle" font-family="Playfair Display, Georgia, serif" font-weight="900" font-size="9" fill="${INK}">THE DAILY BOX SCORE</text><path d="M40 30 H140" stroke="${INK}" stroke-width="1.4"/><text x="90" y="46" text-anchor="middle" font-family="Playfair Display, Georgia, serif" font-weight="900" font-size="12.5" fill="${INK}">“SOURCES SAY”</text><rect x="42" y="53" width="40" height="36" fill="url(#${g})" stroke="${INK}" stroke-width="1.3"/><path d="M52 89 q0 -13 10 -13 t10 13z" fill="${INK}"/><circle cx="62" cy="69" r="7" fill="${PAPER}" stroke="${INK}" stroke-width="1.4"/><rect x="55" y="66" width="14" height="4.4" fill="${INK}"/>${[56, 63, 70, 77, 84].map((y, i) => `<path d="M88 ${y} H${i % 2 ? 128 : 138}" stroke="${INK}" stroke-width="2.4" opacity=".65"/>`).join('')}</g>
        <path d="M166 88 q-3 -16 14 -18 h26 q17 2 14 18z" fill="${spot}" stroke="${INK}" stroke-width="2.2"/><circle cx="193" cy="79" r="6" fill="${PAPER}" stroke="${INK}" stroke-width="1.5"/><path d="M160 44 q33 -22 66 0 l2 11 h-14 l-3 -8 q-18 -8 -36 0 l-3 8 h-14z" fill="${spot}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" transform="rotate(-10 193 44)"/><path d="M160 26 l-6 -9 M174 18 l-2 -11" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`,
      mispronounce: () => `<path d="M34 50 V97" stroke="${INK}" stroke-width="5"/><path d="M20 34 h14 l30 -19 v52 l-30 -19 h-14z" fill="${spot}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/><ellipse cx="64" cy="41" rx="6" ry="26" fill="${PAPER}" stroke="${INK}" stroke-width="2.2"/><path d="M78 28 q7 13 0 26 M87 22 q11 19 0 38" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>${letters(140, 28, 'SMURTH?', 18)}${letters(143, 48, 'SMOOTHIE?', 14)}${letters(128, 65, 'SMITT?', 12)}${T(216, 97, .9, 'slump', { dir: -1, glove: 'l' })}`,
      hiddenball: () => `${bag(156, 95)}${T(178, 93, 1.02, 'hips')}${U(86, 97, 1.06, 'tag')}${ball(116, 65)}<path d="M108 54 l-4 -8 M118 51 v-9 M127 55 l5 -7" stroke="${INK}" stroke-width="2" stroke-linecap="round"/><text x="212" y="38" font-family="Playfair Display, Georgia, serif" font-weight="900" font-size="34" fill="${spot}" stroke="${INK}" stroke-width="1.2">?</text>`,
      trot: () => `${U(116, 95, 1.08, 'stand')}${track('M6 97 H92', 3)}${bag(20, 96)}<g transform="translate(192 95)"><path d="M-24 0 q-2 -5 4 -6 h28 q5 0 8 -11 q3 -3 5 1 q0 12 -9 16z" fill="${PAPER}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><circle cx="-3" cy="-14" r="13" fill="${spot}" stroke="${INK}" stroke-width="2"/><path d="M-3 -14 q0 -5 5 -4 q6 3 2 9 q-7 6 -12 -1 q-4 -9 5 -13" fill="none" stroke="${INK}" stroke-width="1.7"/><path d="M19 -18 l3 -8 M23 -17 l6 -6" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/><circle cx="22" cy="-26.5" r="1.6" fill="${INK}"/><circle cx="29.5" cy="-23.5" r="1.6" fill="${INK}"/></g><path d="M222 78 h12 M224 88 h14" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>`,
      fakeinjury: () => `${U(74, 103, 1.02, 'slide', { rot: -72, open: 1 })}${pl(178, 97, 1.04, { fill: g, pose: 'run', dir: -1, bare: 1 })}<g transform="translate(140 62)"><path d="M-7 -11 q7 -7 14 0" fill="none" stroke="${INK}" stroke-width="2.4"/><rect x="-15" y="-11" width="30" height="21" rx="3" fill="${PAPER}" stroke="${INK}" stroke-width="2"/><path d="M0 -7 V6 M-6.5 -.5 H6.5" stroke="${spot}" stroke-width="4.4"/></g><path d="M44 40 l-5 -9 M56 34 l-1 -11 M69 35 l5 -9" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/><path d="M206 60 h20 M210 74 h18" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`,
      catcherchat: () => `${T(82, 98, 1.12, 'crouch', { mask: 1 })}${U(152, 98, 1.1, 'lean', { dir: -1, open: 1 })}<g transform="rotate(14 182 72)">${bat(178, 94, 186, 56)}</g>${say(92, 4, 50, 25, 9, `<circle cx="107" cy="14" r="3.4" fill="${INK}"/><circle cx="117" cy="14" r="3.4" fill="${INK}"/><circle cx="127" cy="17" r="2.5" fill="${INK}"/><path d="M102 25 q0 -7 5 -7 t5 7z M112 25 q0 -7 5 -7 t5 7z M123.5 25 q0 -5 3.5 -5 t3.5 5z" fill="${INK}"/>`)}${say(28, 24, 32, 19, 8, `${[37, 44, 51].map(x => `<circle cx="${x}" cy="34" r="2" fill="${INK}"/>`).join('')}`)}`
    };
    const scene = S[ruleId] ? S[ruleId]() : `${U(120, 97, 1.1, 'point')}`;
    return `<svg class="plate" viewBox="0 0 240 104" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false"><defs><linearGradient id="${a}"><stop stop-color="${spot}"/></linearGradient>
      <pattern id="${g}" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="4" fill="${PAPER}"/><circle cx="2" cy="2" r="1.25" fill="${INK}"/></pattern></defs>
      <rect width="240" height="104" fill="#f1ecdc"/><rect width="240" height="104" fill="${spot}" opacity=".13"/><path d="M0 84 H240 V104 H0Z" fill="${spot}" opacity=".24"/><path d="M0 84 H240" stroke="${INK}" stroke-width="1" opacity=".45"/>${scene}</svg>`;
  };
  // What a sealed plate looks like before the rule is found: a brown envelope with the flap still down
  ART.sealed = kind => { const spot = SPOT[kind] || '#8e2a20'; return `<svg class="plate" viewBox="0 0 240 104" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><rect width="240" height="104" fill="#cfae78"/><path d="M0 104 L92 46 M240 104 L148 46" stroke="#8a6a3a" stroke-width="1.4"/><path d="M0 0 H240 L128 64 Q120 68 112 64Z" fill="#dcbd89" stroke="#8a6a3a" stroke-width="1.6"/><path d="M0 3 L112 67 Q120 71 128 67 L240 3" fill="none" stroke="#5c4320" stroke-opacity=".25" stroke-width="3"/>
      <path d="M120 40 q9 -5 14 3 q9 2 7 11 q6 8 -3 13 q-2 9 -11 7 q-8 6 -14 -1 q-10 0 -10 -9 q-7 -6 0 -12 q-1 -9 8 -10 q4 -5 9 -2z" fill="${spot}" stroke="${INK}" stroke-width="1.8"/><circle cx="120" cy="57" r="11" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.6"/><path d="M116 54 q0 -5 4.5 -5 t4.5 4.5 q0 3 -4.5 5 v3 M120.5 66 v.4" fill="none" stroke="${PAPER}" stroke-width="2.6" stroke-linecap="round"/></svg>`; };

  // ---------------------------------------------------------------------------
  // Portraits v2: more expressions
  // ---------------------------------------------------------------------------
  const prevChar = ART.character;
  const EXPR = {
    disbelief: { mouth: '<ellipse cx="50" cy="71" rx="5" ry="6" fill="#1f1b16"/>', brows: 'M33 40 L46 38 M54 38 L67 40' },
    rage: { mouth: '<path d="M38 74 Q50 64 62 74 Z" fill="#fff" stroke="#1f1b16" stroke-width="2.5"/><path d="M42 71h16" stroke="#1f1b16"/>', brows: 'M33 40 L46 48 M54 48 L67 40' },
    despair: { mouth: '<path d="M40 75 Q50 68 60 75" stroke="#1f1b16" stroke-width="3" fill="none"/>', brows: 'M34 47 L46 41 M54 41 L66 47' },
    smirk: { mouth: '<path d="M42 71 Q54 74 62 66" stroke="#1f1b16" stroke-width="3" fill="none" stroke-linecap="round"/>', brows: 'M34 44 L46 44 M54 42 L66 45' }
  };
  ART.character = (who, expr, size) => {
    const base = prevChar(who, EXPR[expr] ? 'neutral' : expr, size);
    if (!EXPR[expr]) return base;
    return base.replace(/<path d="M40 70 H60"[^>]*\/>/, EXPR[expr].mouth).replace(/<path d="M34 44 H46 M54 44 H66"/, `<path d="${EXPR[expr].brows}"`);
  };
  ART.speakerFor = (prev => type => { const r = prev(type); if (type === 'hearing') return ['commissioner', 'rage']; if (type === 'crisis') return ['owner', 'despair']; if (type === 'deadline') return ['rival', 'smirk']; return r; })(ART.speakerFor);

  // Mood faces for pitchers: the same face system as players, expression from ire/composure
  ART.moodFace = (person, ire, comp, size, cap) => {
    const mood = ire >= 70 ? 5 : ire >= 40 ? 25 : comp < 30 ? 30 : 70;
    const face = UW.FX.playerFace(Object.assign({}, person, { mood, arch: 'none', id: person.id || person.name }), size || 64, cap ? UW.cleanColor(cap, '#3a332b') : '#3a332b');
    const extra = (comp < 40 ? '<path d="M84 52 q5 8 0 11 q-5 -3 0 -11z" fill="#5fa8e8" stroke="#2f6ea8" stroke-width="1"/>' : '') + (ire > 80 ? '<path d="M7 50q-5-4 0-8t0-8t0-8M93 50q5-4 0-8t0-8t0-8" stroke="#c9c9c9" stroke-width="4" fill="none" stroke-linecap="round" opacity=".85"/>' : '') +
      (comp < 25 ? '<path d="M66 53l4 4l-3 3l5 5" fill="none" stroke="#8e1a13" stroke-width="2" stroke-linecap="round"/>' : '') + (ire >= 60 ? `<ellipse cx="50" cy="71" rx="24" ry="17" fill="#d6301f" opacity="${Math.min(.35, (ire - 60) / 110)}"/>` : '');
    return face.replace('</svg>', `${extra}</svg>`);
  };

  // ---------------------------------------------------------------------------
  // Trophy, postseason mark
  // ---------------------------------------------------------------------------
  ART.trophy = size => { // the cup: a ball for a finial, a fluted bowl, and a base with room for more plates
    const flute = [38, 45, 52.5, 60, 67.5, 75, 82].map(x => `<path d="M${x} 52 Q${60 + (x - 60) * .72} 72 ${60 + (x - 60) * .24} 83" stroke="#7a5608" stroke-opacity=".5" stroke-width="1.3" fill="none"/>`).join('');
    return `<svg viewBox="0 0 120 150" width="${size || 160}" height="${(size || 160) * 1.25}" role="img" aria-label="Championship trophy">
    <defs><linearGradient id="tg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9a6d0e"/><stop offset=".22" stop-color="#e9bd4e"/><stop offset=".4" stop-color="#fff0b8"/><stop offset=".62" stop-color="#e0ad38"/><stop offset="1" stop-color="#8f640b"/></linearGradient><linearGradient id="tw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b4527"/><stop offset="1" stop-color="#2f1c0e"/></linearGradient></defs>
    ${[1, -1].map(s => `<g transform="translate(60 0) scale(${s} 1)" fill="none" stroke-linecap="round"><path d="M28 30 Q50 22 49 42 Q47 60 24 66" stroke="#4a3205" stroke-width="8"/><path d="M28 30 Q50 22 49 42 Q47 60 24 66" stroke="#e0ad38" stroke-width="4.6"/><path d="M30 29 Q48 23 47.5 40" stroke="#fff0b8" stroke-width="1.6"/></g>`).join('')}
    <circle cx="60" cy="9.5" r="7.5" fill="#fbf6e6" stroke="#4a3205" stroke-width="2"/><path d="M55 4.5 q3 5 0 10 M65 4.5 q-3 5 0 10" stroke="#b8241b" stroke-width="1.3" fill="none"/>
    <path d="M44 24 Q46 16.5 60 16.5 Q74 16.5 76 24Z" fill="url(#tg)" stroke="#4a3205" stroke-width="2"/>
    <path d="M30 28 H90 V48 Q90 78 64 85 H56 Q30 78 30 48Z" fill="url(#tg)" stroke="#4a3205" stroke-width="2.6"/><rect x="27" y="23" width="66" height="7" rx="3" fill="url(#tg)" stroke="#4a3205" stroke-width="2.2"/>${flute}
    <path d="M31 36 H89 V48 H31Z" fill="#8f640b" opacity=".34"/><path d="M31 36 H89 M31 48.5 H89" stroke="#7a5608" stroke-width="1.2"/><path d="M60 35 l2.3 4.8 5.2 .6 -3.9 3.5 1.1 5.2 -4.7 -2.7 -4.7 2.7 1.1 -5.2 -3.9 -3.5 5.2 -.6z" fill="#b8241b" stroke="#4a3205" stroke-width="1"/>
    <path d="M55 85 H65 Q63 92 66 97 H54 Q57 92 55 85Z" fill="url(#tg)" stroke="#4a3205" stroke-width="2"/><ellipse cx="60" cy="91" rx="7.5" ry="3.4" fill="url(#tg)" stroke="#4a3205" stroke-width="1.8"/><path d="M41 107 Q43 97 60 97 Q77 97 79 107Z" fill="url(#tg)" stroke="#4a3205" stroke-width="2.2"/>
    <path d="M36 107 H84 L87 118 H33Z" fill="url(#tw)" stroke="#1a0f07" stroke-width="2"/><path d="M27 118 H93 L97 142 H23Z" fill="url(#tw)" stroke="#1a0f07" stroke-width="2.2"/><path d="M37 109.5 H83 M29 120.5 H91" stroke="#c98f5a" stroke-opacity=".6" stroke-width="1.3"/>
    <rect x="30" y="123.5" width="60" height="14" fill="#e9bd4e" stroke="#4a3205" stroke-width="1.4"/><text x="60" y="133.8" text-anchor="middle" font-family="Playfair Display, Georgia, serif" font-weight="900" font-size="9" fill="#3a2706">CHAMPIONS</text>
    <path d="M38 33 Q38 58 47 72" stroke="#fff" stroke-opacity=".75" stroke-width="3.6" stroke-linecap="round" fill="none"/></svg>`;
  };
  ART.postseason = size => `<svg viewBox="0 0 120 60" width="${size || 120}" height="${(size || 120) / 2}" role="img" aria-label="Postseason"><rect x="2" y="2" width="116" height="56" rx="8" fill="#1f1b16" stroke="#e3ae2a" stroke-width="3"/>
    <text x="60" y="27" text-anchor="middle" font-family="Georgia" font-weight="900" font-size="15" fill="#e3ae2a">POSTSEASON</text><text x="60" y="46" text-anchor="middle" font-family="IBM Plex Sans" font-weight="700" font-size="10" letter-spacing="3" fill="#f4f2ec">UNWRITTEN</text></svg>`;

  // ---------------------------------------------------------------------------
  // PNG share cards (canvas). kind: 'season' | 'front'
  // ---------------------------------------------------------------------------
  ART.shareCard = async (S, opts) => {
    opts = opts || {};
    if (typeof document === 'undefined') return null;
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const W = 1200, H = 630, c = document.createElement('canvas');
    c.width = W; c.height = H;
    const x = c.getContext('2d');
    x.fillStyle = '#f4f2ec'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(90,70,40,${Math.random() * .05})`; x.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
    x.fillStyle = '#1f1b16'; x.font = '900 64px "Playfair Display", Georgia, serif'; x.fillText('THE DAILY BOX SCORE', 60, 100);
    x.fillRect(60, 118, W - 120, 5); x.fillRect(60, 128, W - 120, 2);
    x.font = '900 54px "Playfair Display", Georgia, serif';
    const head = opts.headline || `${S.teamName}: ${S.standings.us.w}-${S.standings.us.l}`;
    wrap(x, head, 60, 210, W - 120, 62, 3);
    x.font = '400 27px "Special Elite", monospace'; x.fillStyle = '#5b5246';
    wrap(x, opts.sub || `Season ${S.season || 1} · ${S.malice.toFixed(1)} malice runs · ${S.written.length} rules written about them`, 60, 410, W - 120, 36, 2);
    x.fillStyle = '#b8241b'; x.font = '400 34px "Permanent Marker", cursive';
    x.save(); x.translate(60, 520); x.rotate(-.02); x.fillText(opts.note || 'a sabermetrics simulator for antagonism', 0, 0); x.restore();
    x.font = '400 46px "Special Elite", monospace'; const sw = x.measureText('UNWRITTEN').width;
    x.save(); x.translate(W - 60 - sw - 36, 478); x.rotate(-.04);
    x.strokeStyle = '#b8241b'; x.lineWidth = 7; x.strokeRect(0, 0, sw + 36, 90); x.fillStyle = '#b8241b'; x.fillText('UNWRITTEN', 18, 62); x.restore();
    return new Promise(r => c.toBlob(b => r(b), 'image/png'));
  };
  function wrap(x, text, left, top, width, lh, maxLines) {
    const words = String(text).split(' '); let line = '', y = top, n = 0;
    for (const w of words) { const t = line ? line + ' ' + w : w; if (x.measureText(t).width > width && line) { x.fillText(line, left, y); line = w; y += lh; if (++n >= maxLines - 1) { line = line + '…'; break; } } else line = t; }
    x.fillText(line, left, y);
  }
  ART.saveImage = async (S, opts, filename) => {
    try {
      const blob = await ART.shareCard(S, opts);
      if (!blob) return false;
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename || 'unwritten.png'; a.click();
      return true;
    } catch (e) { return false; }
  };
})();
