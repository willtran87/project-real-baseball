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

  // ---------------------------------------------------------------------------
  // Newspaper photos v2: proper poses, backgrounds, print misregistration & bleed
  // ---------------------------------------------------------------------------
  const pl = (x, y, s, o) => {
    // o: { pose, fill, cap, face } poses: stand | flip | point | thumb | swing | fist | bunt | arms | slump | run | tag
    s = s || 1; o = o || {};
    const T = (dx, dy) => `${x + dx * s} ${y + dy * s}`;
    const limb = (a, b, w) => `<path d="M${T(...a)} L${T(...b)}" stroke="${INK}" stroke-width="${(w || 5.5) * s}" stroke-linecap="round"/>`;
    const p = o.pose || 'stand';
    const legs = p === 'run' ? [[-3, -26], [-14, -2], [3, -26], [12, -8]] : p === 'slump' ? [[-3, -24], [-10, 0], [3, -24], [10, 0]] : [[-3, -26], [-9, 0], [3, -26], [9, 0]];
    const arms = {
      stand: [[[-8, -48], [-11, -30]], [[8, -48], [11, -30]]], flip: [[[-8, -48], [-26, -58]], [[8, -48], [26, -60]]], point: [[[-8, -48], [-10, -30]], [[8, -48], [30, -56]]],
      thumb: [[[-8, -48], [-10, -30]], [[8, -48], [14, -74]]], swing: [[[-8, -48], [14, -46]], [[8, -48], [16, -44]]], fist: [[[-8, -48], [-18, -62]], [[8, -48], [20, -64]]],
      bunt: [[[-8, -48], [12, -42]], [[8, -48], [22, -40]]], arms: [[[-8, -48], [-22, -66]], [[8, -48], [22, -66]]], slump: [[[-8, -44], [-6, -24]], [[8, -44], [6, -24]]],
      run: [[[-8, -48], [-18, -40]], [[8, -48], [16, -56]]], tag: [[[-8, -48], [-26, -40]], [[8, -48], [-22, -36]]]
    }[p];
    const lean = p === 'slump' ? 4 : 0;
    return `<g>${limb(legs[0], legs[1], 6.5)}${limb(legs[2], legs[3], 6.5)}
      <path d="M${T(-10, -26)} L${T(-11, -50 + lean)} Q${T(0, -56 + lean)} ${T(11, -50 + lean)} L${T(10, -26)} Z" fill="url(#${o.fill})" stroke="${INK}" stroke-width="${2 * s}"/>
      <path d="M${T(-10, -30)} H${T(10, -30).split(' ')[0]}" stroke="${INK}" stroke-width="${2 * s}"/>
      ${limb(arms[0][0], arms[0][1])}${limb(arms[1][0], arms[1][1])}
      <circle cx="${x}" cy="${y - (62 - lean) * s}" r="${8 * s}" fill="url(#${o.fill})" stroke="${INK}" stroke-width="${2 * s}"/>
      <path d="M${T(-9, -64 + lean)} Q${T(0, -75 + lean)} ${T(9, -64 + lean)} Z M${T(6, -65 + lean)} h${7 * s}" fill="${INK}" stroke="${INK}" stroke-width="${2 * s}"/></g>`;
  };
  const bat = (x1, y1, x2, y2) => `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`;
  const ball = (x, y) => `<circle cx="${x}" cy="${y}" r="4.5" fill="${PAPER}" stroke="${INK}" stroke-width="2"/>`;
  const BG = {
    wall: d => `<rect y="34" width="240" height="40" fill="url(#${d})" opacity=".55"/><path d="M0 34h240M0 74h240" stroke="${INK}" stroke-width="2"/>${[18, 78, 140, 196].map(x => `<rect x="${x}" y="42" width="36" height="22" fill="${PAPER}" stroke="${INK}" stroke-width="1.5"/>`).join('')}`,
    crowd: l => `<rect y="0" width="240" height="58" fill="url(#${l})" opacity=".8"/>${Array.from({ length: 40 }, (_, i) => `<circle cx="${(i * 31) % 240}" cy="${10 + (i * 13) % 44}" r="4" fill="${INK}" opacity=".35"/>`).join('')}`,
    dugout: d => `<rect y="20" width="240" height="56" fill="url(#${d})" opacity=".5"/><path d="M0 70h240M0 58h240" stroke="${INK}" stroke-width="3"/>${[20, 70, 120, 170, 220].map(x => `<path d="M${x} 58v12" stroke="${INK}" stroke-width="3"/>`).join('')}`
  };
  // v3: an optional spot color (the team's) prints as the offset second plate instead of red
  ART.newsPhoto = (kind, spot) => {
    const d = id('pd'), l = id('pl'), t = id('pt');
    const ground = `<rect width="240" height="150" fill="${PAPER}"/><path d="M0 116 Q120 100 240 116 V150 H0 Z" fill="url(#${d})" opacity=".5"/>`;
    const S = {
      brawl: `${BG.dugout(d)}<g class="mv mv-shake">${pl(62, 128, 1, { pose: 'fist', fill: d })}</g>${pl(108, 130, 1.08, { pose: 'arms', fill: l })}<g class="mv mv-shake2">${pl(156, 128, 1, { pose: 'fist', fill: d })}</g>${pl(198, 126, .9, { pose: 'run', fill: l })}
        <path d="M96 40l8-10 4 12 10-8-2 12 10-4" stroke="${INK}" stroke-width="2.5" fill="none"/>`,
      batflip: `${BG.crowd(l)}${pl(104, 130, 1.12, { pose: 'flip', fill: d })}<g class="mv mv-spin">${bat(152, 34, 186, 18)}</g><path d="M150 46q16-16 34-10M156 56q16-14 32-8" stroke="${INK}" stroke-width="1.5" fill="none" stroke-dasharray="3 3"/>${ball(36, 22)}<path d="M41 20 Q100 -4 214 8" stroke="${INK}" stroke-dasharray="2 4" fill="none"/>`,
      ejection: `${BG.wall(d)}${pl(78, 130, 1, { pose: 'point', fill: l })}<g class="mv mv-jerk">${pl(160, 130, 1.08, { pose: 'thumb', fill: d })}</g><rect x="150" y="62" width="20" height="16" rx="5" fill="none" stroke="${INK}" stroke-width="1.5"/>`,
      bunt: `${BG.crowd(l)}<g class="mv mv-bob">${pl(96, 130, 1.05, { pose: 'bunt', fill: d })}</g>${bat(104, 88, 148, 82)}${ball(156, 90)}<path d="M164 98q22 8 46 4" stroke="${INK}" stroke-dasharray="2 4" fill="none"/>`,
      trophy: `<path d="M90 30H150V58Q150 92 120 96Q90 92 90 58Z" fill="url(#${d})" stroke="${INK}" stroke-width="3"/><path d="M90 40H74Q72 66 94 70M150 40H166Q168 66 146 70" fill="none" stroke="${INK}" stroke-width="4"/><rect x="108" y="96" width="24" height="14" fill="${INK}"/><rect x="96" y="110" width="48" height="12" fill="url(#${l})" stroke="${INK}" stroke-width="2"/>${Array.from({ length: 14 }, (_, i) => `<rect x="${(i * 41) % 230}" y="${(i * 23) % 60}" width="5" height="8" fill="${INK}" transform="rotate(${i * 37} ${(i * 41) % 230} ${(i * 23) % 60})"/>`).join('')}`,
      gavel: `<g class="mv mv-slam"><rect x="70" y="40" width="80" height="34" rx="4" transform="rotate(-25 110 57)" fill="url(#${d})" stroke="${INK}" stroke-width="3"/><path d="M120 70L170 120" stroke="${INK}" stroke-width="9" stroke-linecap="round"/></g><rect x="60" y="116" width="120" height="14" fill="url(#${l})" stroke="${INK}" stroke-width="2"/><path d="M40 96l-10-6M44 84l-14-2M200 96l10-6" stroke="${INK}" stroke-width="2.5"/>`,
      devil: `<circle cx="120" cy="74" r="40" fill="url(#${d})" stroke="${INK}" stroke-width="3"/><path d="M90 44l-8-26 20 18M150 44l8-26-20 18" fill="${INK}"/><path d="M100 66l12 6M140 66l-12 6" stroke="${PAPER}" stroke-width="5" stroke-linecap="round"/><path d="M98 92Q120 108 142 92" stroke="${PAPER}" stroke-width="5" fill="none" stroke-linecap="round"/>`,
      celebrate: `${BG.crowd(l)}${pl(66, 130, .95, { pose: 'arms', fill: d })}<g class="mv mv-bounce">${pl(120, 128, 1.06, { pose: 'arms', fill: l })}</g>${pl(174, 130, .95, { pose: 'fist', fill: d })}`,
      slump: `${BG.dugout(d)}${pl(120, 132, 1.08, { pose: 'slump', fill: d })}<path d="M60 136H180" stroke="${INK}" stroke-width="3"/>`,
      hiddenball: `${BG.wall(d)}${pl(82, 130, 1, { pose: 'tag', fill: l })}${pl(156, 130, 1, { pose: 'stand', fill: d })}${ball(60, 92)}<text x="180" y="54" font-family="Georgia" font-weight="900" font-size="30" fill="${INK}">?</text>`,
      rain: `<path d="M50 74H190L180 112H60Z" fill="url(#${l})" stroke="${INK}" stroke-width="3"/>${pl(200, 128, .8, { pose: 'slump', fill: d })}${Array.from({ length: 30 }, (_, i) => `<path d="M${(i * 37) % 240} ${(i * 23) % 70}l-6 14" stroke="${INK}" stroke-width="2"/>`).join('')}`,
      scandal: `${BG.wall(d)}<circle cx="96" cy="78" r="34" fill="none" stroke="${INK}" stroke-width="8"/><path d="M120 102L160 142" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>${pl(98, 108, .5, { pose: 'point', fill: d })}`,
      ump: `${BG.wall(d)}${pl(120, 130, 1.12, { pose: 'thumb', fill: d })}<rect x="110" y="58" width="20" height="16" rx="5" fill="none" stroke="${PAPER}" stroke-width="2"/>`,
      // v3: scenes tied to what happened
      argue: `${BG.crowd(l)}${pl(92, 130, 1.06, { pose: 'point', fill: d })}${pl(150, 130, 1.1, { pose: 'fist', fill: l, flip: true })}<path d="M112 46q8-10 18-2M118 38q6-8 14-2" stroke="${INK}" stroke-width="2" fill="none"/><path d="M60 22l6 10M70 18l2 12" stroke="${INK}" stroke-width="2"/>`,
      mound: `${BG.wall(d)}<path d="M40 136Q120 104 200 136Z" fill="url(#${l})" stroke="${INK}" stroke-width="2"/>${pl(120, 118, 1.08, { pose: 'slump', fill: d })}<path d="M106 34q-6-8 0-14t0-14M134 34q6-8 0-14t0-14" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
      slide: `${BG.crowd(l)}<g transform="rotate(-62 118 122)">${pl(118, 132, 1.04, { pose: 'run', fill: d })}</g>${pl(176, 130, 1, { pose: 'tag', fill: l })}<rect x="140" y="124" width="22" height="8" fill="${PAPER}" stroke="${INK}" stroke-width="2"/>${Array.from({ length: 14 }, (_, i) => `<circle cx="${70 + (i * 13) % 90}" cy="${112 + (i * 7) % 22}" r="${1.5 + i % 3}" fill="${INK}" opacity=".55"/>`).join('')}`,
      dirtkick: `${BG.wall(d)}${pl(110, 130, 1.08, { pose: 'stand', fill: d })}<path d="M128 128l26-14" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>${Array.from({ length: 16 }, (_, i) => `<circle cx="${150 + (i * 11) % 50}" cy="${96 + (i * 9) % 30}" r="${1.2 + i % 3}" fill="${INK}" opacity=".6"/>`).join('')}`,
      handshake: `${BG.crowd(l)}${[40, 80, 120, 160, 200].map((x, i) => pl(x, 132, .86, { pose: i % 2 ? 'point' : 'arms', fill: i % 2 ? l : d })).join('')}<path d="M58 66h12M98 64h12M138 66h12M178 64h12" stroke="${INK}" stroke-width="2"/>`,
      dugout: `${BG.dugout(d)}<rect x="20" y="112" width="200" height="8" fill="${INK}"/>${[50, 95, 140, 185].map((x, i) => pl(x, 116, .82, { pose: 'slump', fill: i % 2 ? d : l })).join('')}`,
      pile: `${BG.crowd(l)}${pl(80, 134, .9, { pose: 'arms', fill: d })}${pl(160, 134, .9, { pose: 'arms', fill: l })}<g class="mv mv-bounce">${pl(120, 120, 1.05, { pose: 'arms', fill: d })}</g>${pl(104, 136, .8, { pose: 'run', fill: l })}${pl(140, 136, .8, { pose: 'fist', fill: d })}`,
      boo: `${BG.crowd(d)}${[40, 80, 120, 160, 200].map((x, i) => pl(x, 136, .8 + (i % 2) * .1, { pose: 'fist', fill: i % 2 ? d : l })).join('')}<text x="120" y="40" text-anchor="middle" font-family="Georgia" font-weight="900" font-size="30" fill="${INK}">BOOO</text>`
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
  ART.moodFace = (person, ire, comp, size) => {
    const mood = ire >= 70 ? 5 : ire >= 40 ? 25 : comp < 30 ? 30 : 70;
    const face = UW.FX.playerFace(Object.assign({}, person, { mood, arch: 'none', id: person.id || person.name }), size || 64, '#3a332b');
    const extra = (comp < 40 ? '<path d="M80 40 q4 7 0 10 q-4 -3 0 -10z" fill="#5fa8e8"/>' : '') + (ire > 80 ? '<path d="M30 22q-5-4 0-8t0-8t0-8M70 22q5-4 0-8t0-8t0-8" stroke="#c9c9c9" stroke-width="4" fill="none" stroke-linecap="round" opacity=".85"/>' : '') +
      (comp < 25 ? '<path d="M50 30L46 42L54 50L47 62" fill="none" stroke="#1f1b16" stroke-width="2"/>' : '') + (ire >= 60 ? `<ellipse cx="50" cy="57" rx="27" ry="27" fill="#d6301f" opacity="${Math.min(.35, (ire - 60) / 110)}"/>` : '');
    return face.replace('</svg>', `${extra}</svg>`);
  };

  // ---------------------------------------------------------------------------
  // Trophy, postseason mark
  // ---------------------------------------------------------------------------
  ART.trophy = size => `<svg viewBox="0 0 120 150" width="${size || 160}" height="${(size || 160) * 1.25}" role="img" aria-label="Championship trophy">
    <defs><linearGradient id="tg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a87a12"/><stop offset=".45" stop-color="#ffe08a"/><stop offset="1" stop-color="#b8861a"/></linearGradient></defs>
    <path d="M30 14h60v34q0 36-30 40-30-4-30-40z" fill="url(#tg)" stroke="#5a3d06" stroke-width="3"/><path d="M30 24H14q-2 28 20 32M90 24h16q2 28-20 32" fill="none" stroke="#b8861a" stroke-width="6"/>
    <rect x="52" y="88" width="16" height="22" fill="url(#tg)" stroke="#5a3d06" stroke-width="2"/><rect x="34" y="110" width="52" height="12" fill="#3b2a1f"/><rect x="26" y="122" width="68" height="16" fill="#2a1d15"/>
    <text x="60" y="134" text-anchor="middle" font-family="Georgia" font-weight="900" font-size="9" fill="#e3ae2a">CHAMPIONS</text><path d="M44 26q6 30 16 44" stroke="#fff" stroke-opacity=".55" stroke-width="4" fill="none"/></svg>`;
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
