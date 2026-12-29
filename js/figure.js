// Unwritten — the ballplayer figure, drawn on a canvas: poses, the front and back views, the side-on
// runner, uniforms, faces. Split out of broadcast.js (v17); the broadcast and its cameras use it.
var UW = globalThis.UW = globalThis.UW || {};

(function () {
  const FIG = UW.FIG = {};
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => 1 - Math.pow(1 - t, 3);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rm = () => !!(UW.FX && UW.FX.reducedMotion);
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  function rect(c, x, y, w, h, f) { c.fillStyle = f; c.fillRect(x, y, w, h); }
  function ellipse(c, x, y, rx, ry, f) { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), 0, 0, Math.PI * 2); c.fill(); }
  function line(c, x1, y1, x2, y2, s, w) { c.strokeStyle = s; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }

  // A ballplayer from behind or the front, with jointed limbs (hip→knee→ankle,
  // shoulder→elbow→hand), stirrup socks, cleats, a glove, shading on the side away from
  // the light, rim light at night, and the name and number on the back.
  // pose: stand | hip | knees | windup | throw | crouch | bat | swing | follow | run | jog | thumb | brawl | argue | kick | cheer | slide | safe
  let LIGHT = { shadows: [0], rim: false }; // set each frame by the broadcast (sun, rain, night lights)
  let PATCH = null; // from season 2: an anniversary patch on your jerseys
  const seg = (x, y, a, len) => [x + Math.sin(a) * len, y + Math.cos(a) * len];
  const INK = '#1f1b16';
  function poseAngles(pose, k) {
    const PI = Math.PI;
    switch (pose) {
      case 'crouch': return { L: [-1.25, .35], R: [1.25, -.35], la: [.5, 1.5], ra: [-.5, -1.5] };
      // side-on: the lead leg (knee up) reaches toward +x, the way the head and cap brim face
      case 'run': case 'brawl': { const q = Math.sin(k * 12); const legs = { L: [-.75 * q, -.75 * q - .9 * Math.max(0, -q)], R: [.75 * q, .75 * q - .9 * Math.max(0, q)] };
        if (pose === 'brawl') return Object.assign(legs, { la: [-1.7 + Math.sin(k * 9) * 1.1, -1.2 + Math.cos(k * 8)], ra: [1.7 + Math.cos(k * 8) * 1.1, 1.2 + Math.sin(k * 9)] });
        return Object.assign(legs, { la: [.6 * q, .6 * q + .9], ra: [-.6 * q, -.6 * q + .9] }); } // arms pump opposite the legs, elbows bent forward
      // toward or away from the camera: knees lift in turn, arms pump
      case 'jog': { const q = Math.sin(k * 12); return { L: [-.14, -.14 + .7 * Math.max(0, q)], R: [.14, .14 - .7 * Math.max(0, -q)], la: [-.2 - .3 * q, .8], ra: [.2 - .3 * q, -.8] }; }
      case 'windup': return { L: [-1.7 * k, .25 * k], R: [.1, .03], la: [PI - .35 - .25 * k, PI + .25], ra: [PI + .35 + .25 * k, PI - .25] };
      case 'throw': return { L: [-.65, -.15], R: [.55, .95], la: [-.95, -1.7], ra: [lerp(PI + .5, -.55, k), lerp(PI + .9, -.2, k)] };
      case 'thumb': { const j = Math.sin(clamp(k, 0, 1) * PI) * .6; return { L: [-.15, -.05], R: [.15, .05], la: [-.35, .95], ra: [PI + .35 + j, PI + .95 + j] }; }
      case 'argue': return { L: [-.22, -.05], R: [.22, .05], la: [-1.9 + .35 * Math.sin(k * 10), PI - .5], ra: [1.9 + .35 * Math.cos(k * 9), PI + .5 + .3 * Math.sin(k * 11)] };
      case 'kick': { const e = Math.sin(clamp(k, 0, 1) * PI); return { L: [-.12, -.04], R: [.12 + 1.15 * e, .1 + .5 * e], la: [-.25, -.1], ra: [.25, .1] }; }
      case 'cheer': return { L: [-.2, -.05], R: [.2, .05], la: [PI + .45, PI + .3], ra: [PI - .45, PI - .3] };
      case 'slide': return { L: [.05, 0], R: [.35, .25], la: [PI + .3, PI + .2], ra: [.7, 1] };
      case 'ready': return { L: [-.36, -.14], R: [.36, .14], la: [-.4, .35], ra: [.4, -.35] }; // a fielder set for the pitch
      case 'knees': return { L: [-.38, -.1], R: [.38, .1], la: [-.32, .1], ra: [.32, -.1] }; // hands on knees between pitches
      case 'hip': return { L: [-.2, -.05], R: [.08, .02], la: [-.24, -.05], ra: [1.02, -1.12] }; // a hand on the hip
      case 'safe': { const e = ease(clamp(k, 0, 1)); return { L: [-.2, -.05], R: [.2, .05], la: [lerp(-.3, -1.62, e), lerp(-.2, -1.58, e)], ra: [lerp(.3, 1.62, e), lerp(.2, 1.58, e)] }; }
      default: return { L: [-.13, -.04], R: [.13, .04], la: [-.22, -.06], ra: [.22, .06] };
    }
  }
  // The figure (v16): athletic proportions — about 6½ heads tall, a small head on a neck, shoulders
  // wider than the waist, long legs, limbs that taper from joint to joint, baseball pants to mid-shin,
  // stirrup socks and cleats. Fine outlines and soft shading instead of heavy ink.
  const TH = 17, SH = 16.5, UA = 13, FA = 12; // thigh, shin, upper arm, forearm
  function tp(c, x1, y1, x2, y2, w1, w2, col) { // a tapered segment with round ends
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    c.fillStyle = col; c.beginPath();
    c.moveTo(x1 - nx * w1 / 2, y1 - ny * w1 / 2); c.lineTo(x2 - nx * w2 / 2, y2 - ny * w2 / 2); // wound the same way as the arcs, or the overlaps cancel into holes
    c.lineTo(x2 + nx * w2 / 2, y2 + ny * w2 / 2); c.lineTo(x1 + nx * w1 / 2, y1 + ny * w1 / 2); c.closePath();
    c.moveTo(x1 + w1 / 2, y1); c.arc(x1, y1, w1 / 2, 0, Math.PI * 2); c.moveTo(x2 + w2 / 2, y2); c.arc(x2, y2, w2 / 2, 0, Math.PI * 2); c.fill(); // one fill: the body and its round ends
  }
  function tpa(c, x1, y1, x2, y2, w1, w2) {
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    c.moveTo(x1 - nx * w1 / 2, y1 - ny * w1 / 2); c.lineTo(x2 - nx * w2 / 2, y2 - ny * w2 / 2); // wound the same way as the arcs, or the overlaps cancel into holes
    c.lineTo(x2 + nx * w2 / 2, y2 + ny * w2 / 2); c.lineTo(x1 + nx * w1 / 2, y1 + ny * w1 / 2); c.closePath();
    c.moveTo(x1 + w1 / 2, y1); c.arc(x1, y1, w1 / 2, 0, Math.PI * 2); c.moveTo(x2 + w2 / 2, y2); c.arc(x2, y2, w2 / 2, 0, Math.PI * 2);
  }
  const fillWith = (c, col, add) => { c.beginPath(); add(); c.fillStyle = col; c.fill(); };
  const OUT = 1.3; // outline width around limbs
  function legW(c, hx, hipY, a, pants, sock, far) {
    const [kx, ky] = seg(hx, hipY, a[0], TH), [fx, fy] = seg(kx, ky, a[1], SH);
    const mx = lerp(kx, fx, .52), my = lerp(ky, fy, .52); // the pants end mid-shin
    tp(c, hx, hipY, kx, ky, 8.4 + OUT, 6.6 + OUT, shadeOf(pants, .55)); tp(c, kx, ky, fx, fy, 6.6 + OUT, 4.6 + OUT, INK);
    tp(c, hx, hipY, kx, ky, 8.4, 6.6, pants); tp(c, kx, ky, mx, my, 6.6, 5.6, pants);
    tp(c, mx, my, fx, fy, 5.4, 4.4, sock);
    if (far) { tp(c, hx, hipY, kx, ky, 8.4, 6.6, 'rgba(0,0,0,.2)'); tp(c, kx, ky, fx, fy, 6.6, 4.4, 'rgba(0,0,0,.2)'); }
    return [fx, fy];
  }
  function cleat(c, fx, fy, toe) { c.fillStyle = INK; c.beginPath(); c.ellipse(fx + toe * 1.6, fy + .8, 4.4, 2.3, 0, 0, Math.PI * 2); c.fill(); }
  function armW(c, sx, sy, a, color, under, skin, glove, far) {
    const [ex, ey] = seg(sx, sy, a[0], UA), [hx, hy] = seg(ex, ey, a[1], FA);
    const mx = lerp(sx, ex, .62), my = lerp(sy, ey, .62); // short sleeve, then the undershirt
    tp(c, sx, sy, ex, ey, 6 + OUT, 4.8 + OUT, shadeOf(color, .45)); tp(c, ex, ey, hx, hy, 4.8 + OUT, 3.6 + OUT, INK);
    tp(c, sx, sy, mx, my, 6.2, 5.2, color); tp(c, mx, my, ex, ey, 5, 4.6, under); tp(c, ex, ey, hx, hy, 4.6, 3.6, under);
    if (far) { tp(c, sx, sy, ex, ey, 6, 4.6, 'rgba(0,0,0,.2)'); tp(c, ex, ey, hx, hy, 4.6, 3.6, 'rgba(0,0,0,.2)'); }
    if (glove) { ellipse(c, hx, hy, 5, 5.8, INK); ellipse(c, hx, hy, 4.2, 5, '#7a4a26'); ellipse(c, hx - 1, hy - 1.2, 1.8, 2.2, 'rgba(255,220,170,.25)'); }
    else { ellipse(c, hx, hy, 2.6, 2.6, INK); ellipse(c, hx, hy, 2, 2, skin); }
    return [hx, hy];
  }
  const GRADS = new Map(); // gradients live in the figure's own coordinates, so one of each serves every player
  function shadeTorso(c, path, ty, hipY) { // light from above and one side
    const lx = (LIGHT.shadows[0] || 0) > 0 ? -1 : 1, key = `${lx}|${ty}|${hipY}`;
    let gr = GRADS.get(key);
    if (!gr || gr.ctx !== c) {
      const h = c.createLinearGradient(-11 * lx, 0, 11 * lx, 0); h.addColorStop(0, 'rgba(255,255,255,.12)'); h.addColorStop(.55, 'rgba(0,0,0,0)'); h.addColorStop(1, 'rgba(0,0,0,.24)');
      const v = c.createLinearGradient(0, ty, 0, hipY); v.addColorStop(0, 'rgba(255,255,255,.08)'); v.addColorStop(1, 'rgba(0,0,0,.1)');
      gr = { ctx: c, h, v }; GRADS.set(key, gr);
    }
    c.save(); path(); c.clip(); c.fillStyle = gr.h; c.fillRect(-14, ty - 4, 28, hipY - ty + 10); c.fillStyle = gr.v; c.fillRect(-14, ty - 4, 28, hipY - ty + 10);
    c.restore();
  }
  function headW(c, ty, opts, skin, color, profile) {
    const hy = ty - 12.5;
    rect(c, -2.4, ty - 7, 4.8, 6.5, skin); rect(c, -2.4, ty - 7, 4.8, 6.5, 'rgba(0,0,0,.12)'); // neck
    if (opts.back) { // from behind: the ears stick out, hair under the cap down to the nape, the neck below
      ellipse(c, -5.6, hy + .8, 1.6, 2.2, INK); ellipse(c, 5.6, hy + .8, 1.6, 2.2, INK); ellipse(c, -5.6, hy + .8, 1.1, 1.7, skin); ellipse(c, 5.6, hy + .8, 1.1, 1.7, skin);
      ellipse(c, 0, hy, 6.2, 7.1, INK); ellipse(c, 0, hy, 5.4, 6.3, skin);
      c.fillStyle = hairOf(skin, opts.skinKey); c.beginPath(); c.moveTo(-5.4, hy - 3); c.lineTo(-5.2, hy + 1.4); c.quadraticCurveTo(-4.2, hy + 2, -3.8, hy + 3.4); c.quadraticCurveTo(0, hy + 4.8, 3.8, hy + 3.4); c.quadraticCurveTo(4.2, hy + 2, 5.2, hy + 1.4); c.lineTo(5.4, hy - 3); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = .7; c.beginPath(); c.moveTo(-2.4, hy + 5.6); c.quadraticCurveTo(0, hy + 6.4, 2.4, hy + 5.6); c.stroke(); // where the neck meets the head
    } else { ellipse(c, profile ? 1 : 0, hy, 6.2, 7.1, INK); ellipse(c, profile ? 1 : 0, hy, 5.4, 6.3, skin); }
    if (opts.back) { /* no face */ } else if (profile) {
      ellipse(c, 6, hy + 1.2, 1.5, 1.2, skin); ellipse(c, 3.6, hy - .4, .75, .85, INK); ellipse(c, -1.4, hy + .8, 1.2, 1.8, '#c9906a');
      c.strokeStyle = 'rgba(60,30,15,.35)'; c.lineWidth = .8; c.beginPath(); c.moveTo(2.6, hy + 3.6); c.lineTo(4.6, hy + 3.4); c.stroke();
    } else {
      ellipse(c, -5.2, hy + .6, 1.1, 1.7, '#c9906a'); ellipse(c, -1.2, hy - .2, .7, .8, INK); ellipse(c, 2.4, hy - .2, .7, .8, INK);
      c.strokeStyle = 'rgba(60,30,15,.35)'; c.lineWidth = .8; c.beginPath(); c.moveTo(1.6, hy + 1); c.lineTo(2.6, hy + 2.4); c.moveTo(-.6, hy + 4); c.lineTo(2, hy + 3.8); c.stroke();
      c.fillStyle = 'rgba(0,0,0,.1)'; c.beginPath(); c.ellipse(-2, hy + 2.5, 3.6, 3, 0, 0, Math.PI); c.fill(); // jaw shadow
    }
    if (!opts.capless) {
      const cc = opts.cap || color;
      c.fillStyle = INK; c.beginPath(); c.ellipse(profile ? 1 : 0, hy - 3, 6.6, 5, 0, Math.PI, 0); c.fill();
      c.fillStyle = cc; c.beginPath(); c.ellipse(profile ? 1 : 0, hy - 3, 5.9, 4.4, 0, Math.PI, 0); c.fill();
      if (!opts.back) { c.fillStyle = INK; c.beginPath(); c.ellipse(5.2, hy - 2.6, 5.2, 1.5, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = cc; c.beginPath(); c.ellipse(5.2, hy - 2.8, 4.5, 1, 0, 0, Math.PI * 2); c.fill(); ellipse(c, profile ? 4 : 1.4, hy - 5.2, 1.3, 1.3, 'rgba(255,255,255,.85)'); }
      else ellipse(c, 0, hy - 7.2, .9, .6, 'rgba(255,255,255,.4)');
      c.fillStyle = 'rgba(255,255,255,.14)'; c.beginPath(); c.ellipse(-1.5, hy - 5.4, 2.6, 1.2, -.3, 0, Math.PI * 2); c.fill(); // sheen
    } else { c.fillStyle = '#2e231b'; c.beginPath(); c.ellipse(0, hy - 4, 5.6, 3, 0, Math.PI, 0); c.fill(); }
    if (opts.mask) { c.strokeStyle = '#111'; c.lineWidth = 1.2; c.strokeRect(-3.8, hy - 2.6, 7.6, 7); for (let i = 1; i < 3; i++) line(c, -3.8, hy - 2.6 + i * 2.3, 3.8, hy - 2.6 + i * 2.3, '#111', .9); line(c, 0, hy - 2.6, 0, hy + 4.4, '#111', .9); }
    if (opts.flushed) { c.fillStyle = `rgba(220,40,30,${opts.flushed})`; c.beginPath(); c.ellipse(0, hy, 5.4, 6.3, 0, 0, Math.PI * 2); c.fill(); }
  }
  // skin tones, fixed per player
  const SKINS = ['#f1c9a5', '#e6b48c', '#d49a6e', '#b57a50', '#8d5a3a', '#6b432a'];
  const skinOf = key => { if (key === undefined || key === null) return null; let h = 0; const t = String(key); for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0; return SKINS[h % SKINS.length]; };
  const HAIRS = ['#2b1d12', '#5a3a1e', '#8a5a2c', '#1f1712'];
  const hairOf = (skin, key) => { const i = SKINS.indexOf(skin); if (i > 2) return '#1f1712'; const t = String(key || ''); let h = 7; for (let j = 0; j < t.length; j++) h = (h * 33 + t.charCodeAt(j)) >>> 0; return HAIRS[h % HAIRS.length]; };
  // a number's outline: the trim colour, unless that is as light as the number itself and would clog it
  const EDGES = new Map();
  const edgeOf = (trim, num, color) => { const key = trim + num + color; if (!EDGES.has(key)) { const lum = x => { const m = /^#?([0-9a-f]{6})$/i.exec(x || ''); if (!m) return 128; const n = parseInt(m[1], 16); return .3 * (n >> 16) + .59 * ((n >> 8) & 255) + .11 * (n & 255); }; EDGES.set(key, Math.abs(lum(trim) - lum(num)) < 70 ? shadeOf(color, .45) : trim); } return EDGES.get(key); };
  function player(c, x, y, s, color, pose, k, opts) {
    opts = opts || {};
    const skin = opts.skin || skinOf(opts.skinKey) || '#e0ac82', pants = opts.pants || '#ece6d6', sock = opts.trim || '#1f1b16', trim = opts.trim || '#1f1b16';
    const under = opts.under || shadeOf(trim, .8);
    if (pose === 'run' && opts.jog) pose = 'jog';
    // an art pack's drawing for this pose replaces the drawn figure (see art/README.md)
    const spr = UW.ARTPACK && UW.ARTPACK.sprite && UW.ARTPACK.sprite(pose, opts.back ? 'back' : opts.profile || (pose === 'run' && !opts.jog) ? 'side' : 'front', color);
    if (spr) {
      const h = 78, w = h * (spr.width || spr.naturalWidth) / (spr.height || spr.naturalHeight);
      c.save(); c.translate(x, y); c.scale(s, s);
      const shd = opts.shadows || LIGHT.shadows; shd.forEach(dx => ellipse(c, dx * 14, 1.5, 15 + Math.abs(dx) * 10, 4, `rgba(0,0,0,${.24 / shd.length + .05})`));
      if (pose === 'run' || pose === 'jog') c.translate(0, -Math.abs(Math.sin(k * 12)) * 2.2);
      if (opts.lean) c.rotate(opts.lean);
      if (opts.flip) c.scale(-1, 1);
      if (pose === 'slide') { c.translate(0, -8); c.rotate(-1.25); }
      c.drawImage(spr, -w / 2, -h, w, h);
      c.restore(); return;
    }
    if (pose === 'run' && opts.profile) return sideRunner(c, x, y, s, color, k, Object.assign({}, opts, { skin }));
    const A = poseAngles(pose, k);
    const live = !rm(), tNow = now();
    c.save(); c.translate(x, y); c.scale(s, s);
    const sh = opts.shadows || LIGHT.shadows;
    sh.forEach(dx => ellipse(c, dx * 14, 1.5, 15 + Math.abs(dx) * 10, 4, `rgba(0,0,0,${.24 / sh.length + .05})`));
    if (pose === 'run' || pose === 'jog') c.translate(0, -Math.abs(Math.sin(k * 12)) * 2.2); // the bounce in a stride
    if (pose === 'stand' && live) c.scale(1, 1 + Math.sin(tNow / 700 + x * .05) * .012); // breathing
    if (opts.lean) c.rotate(opts.lean);
    if (opts.flip) c.scale(-1, 1);
    if (opts.profile) c.scale(.8, 1);
    if (pose === 'slide') { c.translate(0, -8); c.rotate(-1.25); }
    if (pose === 'argue') c.rotate(.12);
    const crouch = pose === 'crouch', batting = pose === 'bat' || pose === 'swing' || pose === 'follow', low = pose === 'ready' || batting;
    const ty = crouch ? -41 : pose === 'knees' ? -48 : low ? -54 : -58, hipY = crouch ? -19 : low || pose === 'knees' ? -31 : -34;
    const lx = (LIGHT.shadows[0] || 0) > 0 ? -1 : 1; // the shadow side
    const olP = shadeOf(pants, .55), olJ = shadeOf(color, .45);
    // legs (each colour one fill for both): outlines, pants with piping, socks, cleats
    const LA = batting ? { L: [-.3, -.1], R: [.3, .1] } : A; // a hitter's stance: feet wide, knees soft
    const legs = [[-3.6, LA.L], [3.6, LA.R]].map(([hx, a]) => { const [kx, ky] = seg(hx, hipY, a[0], TH), [fx, fy] = seg(kx, ky, a[1], SH); return { hx, kx, ky, fx, fy, mx: lerp(kx, fx, .52), my: lerp(ky, fy, .52), side: hx < 0 ? -1 : 1 }; });
    fillWith(c, olP, () => legs.forEach(L => { tpa(c, L.hx, hipY, L.kx, L.ky, 8.4 + OUT, 6.6 + OUT); tpa(c, L.kx, L.ky, L.mx, L.my, 6.6 + OUT, 5.6 + OUT); }));
    fillWith(c, INK, () => legs.forEach(L => tpa(c, L.mx, L.my, L.fx, L.fy, 5.4 + OUT, 4.4 + OUT)));
    fillWith(c, pants, () => legs.forEach(L => { tpa(c, L.hx, hipY, L.kx, L.ky, 8.4, 6.6); tpa(c, L.kx, L.ky, L.mx, L.my, 6.6, 5.6); }));
    fillWith(c, 'rgba(0,0,0,.13)', () => legs.forEach(L => { tpa(c, L.hx + lx * 2, hipY, L.kx + lx * 1.6, L.ky, 3.6, 2.8); tpa(c, L.kx + lx * 1.6, L.ky, L.mx + lx * 1.3, L.my, 2.8, 2.4); }));
    if (!opts.plain) fillWith(c, trim, () => legs.forEach(L => { tpa(c, L.hx + L.side * 3.6, hipY + 1, L.kx + L.side * 3, L.ky, .9, .9); tpa(c, L.kx + L.side * 3, L.ky, L.mx + L.side * 2.6, L.my, .9, .9); })); // piping
    fillWith(c, sock, () => legs.forEach(L => tpa(c, L.mx, L.my, L.fx, L.fy, 5.4, 4.4)));
    fillWith(c, '#efe9dc', () => legs.forEach(L => tpa(c, lerp(L.mx, L.fx, .72), lerp(L.my, L.fy, .72), L.fx, L.fy - 1, 2.2, 2))); // the white sanitary sock under the stirrup
    fillWith(c, INK, () => legs.forEach(L => { const tx = L.fx + L.side * 1.6; c.moveTo(tx + 4.6, L.fy + .8); c.ellipse(tx, L.fy + .8, 4.6, 2.4, 0, 0, Math.PI * 2); }));
    fillWith(c, 'rgba(255,255,255,.35)', () => legs.forEach(L => { const tx = L.fx + L.side * 1.6; c.rect(tx - 2.4, L.fy - .4, 4.2, .7); })); // laces
    c.fillStyle = olP; c.beginPath(); c.ellipse(0, hipY + 1, 8.4, 5.6, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = pants; c.beginPath(); c.ellipse(0, hipY + 1, 7.7, 4.9, 0, 0, Math.PI * 2); c.fill();
    // the jersey: shoulders wider than the waist, tucked in at the belt
    const torso = () => { c.beginPath(); c.moveTo(-7.4, hipY + 1); c.lineTo(-9.6, ty + 8); c.quadraticCurveTo(-11.6, ty + 1.5, -8, ty - 1.4); c.quadraticCurveTo(0, ty - 3.4, 8, ty - 1.4); c.quadraticCurveTo(11.6, ty + 1.5, 9.6, ty + 8); c.lineTo(7.4, hipY + 1); c.closePath(); };
    torso(); c.fillStyle = color; c.fill();
    if (opts.stripes) { c.save(); torso(); c.clip(); c.strokeStyle = 'rgba(255,255,255,.24)'; c.lineWidth = .8; c.beginPath(); for (let sx = -10; sx <= 10; sx += 3) { c.moveTo(sx, hipY + 2); c.lineTo(sx, ty - 4); } c.stroke(); c.restore(); }
    shadeTorso(c, torso, ty, hipY);
    torso(); c.strokeStyle = olJ; c.lineWidth = 1.1; c.stroke();
    if (opts.rim !== undefined ? opts.rim : LIGHT.rim) { torso(); c.strokeStyle = 'rgba(255,238,196,.5)'; c.lineWidth = 1; c.stroke(); }
    // collar, placket and the team script across the chest; or the collar from behind
    c.strokeStyle = trim; c.lineWidth = 1.3; c.beginPath();
    if (!opts.back) { c.moveTo(-3.4, ty - 2); c.lineTo(0, ty + 3); c.lineTo(3.4, ty - 2); } else { c.moveTo(-3.8, ty - 2.2); c.quadraticCurveTo(0, ty - .6, 3.8, ty - 2.2); }
    c.stroke();
    if (!opts.back && !opts.plain) {
      c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = .7; c.beginPath(); c.moveTo(0, ty + 3); c.lineTo(0, hipY); c.stroke();
      c.strokeStyle = opts.numColor || '#f6f1e2'; c.lineWidth = 1.3; c.lineCap = 'round'; c.beginPath(); // the script
      c.moveTo(-6.4, ty + 10.5); c.quadraticCurveTo(-5, ty + 6.5, -3.6, ty + 9.5); c.quadraticCurveTo(-2.2, ty + 12, -.6, ty + 9); c.quadraticCurveTo(1, ty + 6.5, 2.4, ty + 9.2); c.quadraticCurveTo(3.8, ty + 11.4, 6.6, ty + 8.4); c.stroke();
    }
    rect(c, -7.6, hipY - 1, 15.2, 2.6, trim); rect(c, -1.4, hipY - 1.2, 2.8, 3, '#cdb87e'); // belt and buckle
    if (PATCH && color === PATCH.jersey && trim === PATCH.trim && !opts.back) { ellipse(c, 5.6, ty + 5, 2.4, 2.4, '#e3ae2a'); ellipse(c, 5.6, ty + 5, 1.5, 1.5, PATCH.jersey); }
    if (PATCH && color === PATCH.jersey && trim === PATCH.trim && opts.back) { ellipse(c, -7, ty + 3, 2, 2, '#e3ae2a'); }
    if (opts.number) {
      c.textAlign = 'center'; c.lineJoin = 'round';
      if (opts.name) { c.font = 'bold 4.4px "IBM Plex Sans Condensed", "IBM Plex Sans", sans-serif'; c.fillStyle = opts.numColor || '#f8f1df'; c.fillText(String(opts.name).toUpperCase().slice(0, 10), 0, ty + 6.5, 12.4); /* squeezed to fit between the sleeves */ }
      c.font = '800 11px "IBM Plex Sans Condensed", "IBM Plex Sans", sans-serif'; c.strokeStyle = edgeOf(trim, opts.numColor || '#f8f1df', color); c.lineWidth = 1.6; c.strokeText(opts.number, 0, ty + 18); c.fillStyle = opts.numColor || '#f8f1df'; c.fillText(opts.number, 0, ty + 18); c.textAlign = 'left';
    }
    // arms (or both hands on the bat)
    if (batting) {
      const waggle = pose === 'bat' && live ? Math.sin(tNow / 260) * .12 : 0;
      const ang = pose === 'swing' ? lerp(-2.4, 1.2, k) : pose === 'follow' ? 2.6 : -2.4 + waggle;
      const hx = 5.5, hy = ty + 11;
      [[-8.6, -4], [8.6, 3]].forEach(([sx, ex]) => { const ey = (ty + 3 + hy) / 2 + 4; tp(c, sx, ty + 3, ex, ey, 6 + OUT, 4.8 + OUT, olJ); tp(c, ex, ey, hx, hy, 4.8 + OUT, 3.6 + OUT, INK); tp(c, sx, ty + 3, ex, ey, 6, 4.8, color); tp(c, ex, ey, hx, hy, 4.6, 3.6, under); });
      const bx = hx + Math.cos(ang) * 33, by = hy + Math.sin(ang) * 33;
      tp(c, hx, hy, bx, by, 2.6 + OUT, 4.6 + OUT, '#4a3318'); tp(c, hx, hy, bx, by, 2.6, 4.6, '#d4ab6e'); tp(c, lerp(hx, bx, .55), lerp(hy, by, .55), bx, by, 1.2, 1.6, 'rgba(255,255,255,.35)'); tp(c, hx, hy, lerp(hx, bx, .22), lerp(hy, by, .22), 2.8, 2.8, '#2a2016');
      ellipse(c, hx, hy, 2.9, 2.9, trim); ellipse(c, hx - .6, hy - .6, 1, 1, 'rgba(255,255,255,.3)'); // batting gloves
    } else {
      const arms = [[-8.8, A.la, opts.glove === 'L' || (crouch ? false : opts.glove === true)], [8.8, A.ra, opts.glove === 'R' || crouch]].map(([sx, a, gl]) => {
        const sy = ty + 2.6, [ex, ey] = seg(sx, sy, a[0], UA), [hx, hy] = seg(ex, ey, a[1], FA);
        return { sx, sy, ex, ey, hx, hy, mx: lerp(sx, ex, .62), my: lerp(sy, ey, .62), gl };
      });
      fillWith(c, olJ, () => arms.forEach(M => tpa(c, M.sx, M.sy, M.mx, M.my, 6.2 + OUT, 5.2 + OUT)));
      fillWith(c, INK, () => arms.forEach(M => { tpa(c, M.mx, M.my, M.ex, M.ey, 5 + OUT, 4.6 + OUT); tpa(c, M.ex, M.ey, M.hx, M.hy, 4.6 + OUT, 3.6 + OUT); }));
      fillWith(c, color, () => arms.forEach(M => tpa(c, M.sx, M.sy, M.mx, M.my, 6.2, 5.2)));
      fillWith(c, trim, () => arms.forEach(M => tpa(c, lerp(M.sx, M.ex, .52), lerp(M.sy, M.ey, .52), M.mx, M.my, 5.6, 5.2))); // sleeve trim
      fillWith(c, under, () => arms.forEach(M => { tpa(c, M.mx, M.my, M.ex, M.ey, 5, 4.6); tpa(c, M.ex, M.ey, M.hx, M.hy, 4.6, 3.6); }));
      arms.forEach(M => {
        if (M.gl) { ellipse(c, M.hx, M.hy, 5.2, 6, '#3b210f'); ellipse(c, M.hx, M.hy, 4.4, 5.2, '#8a5428'); ellipse(c, M.hx, M.hy + .6, 2.6, 3.2, '#6a3c1b'); c.strokeStyle = '#3b210f'; c.lineWidth = .6; c.beginPath(); c.moveTo(M.hx - 2.6, M.hy - 3); c.lineTo(M.hx + 2.6, M.hy - 3); c.moveTo(M.hx - 3, M.hy - 1.6); c.lineTo(M.hx + 3, M.hy - 1.6); c.stroke(); }
        else { ellipse(c, M.hx, M.hy, 2.6, 2.6, INK); ellipse(c, M.hx, M.hy, 2, 2, skin); }
      });
    }
    headW(c, ty, opts, skin, color, false);
    c.restore();
  }

  // A runner drawn side-on, facing +x: profile head (nose, eye, ear, cap brim forward), a narrow
  // torso leaning into the run, the far arm and leg behind the body in shade, a real running gait —
  // lead knee up, trailing heel kicked toward the seat — and arms pumping opposite the legs.
  function sideRunner(c, x, y, s, color, k, opts) {
    const skin = opts.skin || '#e0ac82', pants = opts.pants || '#ece6d6', sock = opts.trim || '#1f1b16', under = opts.under || shadeOf(opts.trim || '#2a2a2a');
    const q = Math.sin(k * 12);
    c.save(); c.translate(x, y); c.scale(s, s);
    const sh = opts.shadows || LIGHT.shadows;
    sh.forEach(dx => ellipse(c, dx * 14, 1.5, 14 + Math.abs(dx) * 10, 4, `rgba(0,0,0,${.24 / sh.length + .05})`));
    c.translate(0, -Math.abs(q) * 2.4);
    if (opts.lean) c.rotate(opts.lean);
    if (opts.flip) c.scale(-1, 1);
    const ty = -58, hipY = -34;
    const ang = p => { const thigh = .85 * p; return [thigh, p > 0 ? thigh - .5 * p : thigh - 1.55 * -p]; }; // forward: knee up; back: heel kicked up
    const arm = p => { const up = -.95 * p; return [up, up + 1.5]; }; // elbow bent ~90°
    armW(c, 2, ty + 3, arm(q), shadeOf(color), under, skin, false, true); // far side, behind the body
    const ff = legW(c, 1.5, hipY, ang(-q), pants, sock, true); cleat(c, ff[0], ff[1], 1);
    c.fillStyle = INK; c.beginPath(); c.ellipse(0, hipY + 1, 6.6, 5.4, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = pants; c.beginPath(); c.ellipse(0, hipY + 1, 5.9, 4.7, 0, 0, Math.PI * 2); c.fill();
    const torso = () => { c.beginPath(); c.moveTo(-5.6, hipY + 1); c.lineTo(-6.6, ty + 2); c.quadraticCurveTo(-1, ty - 3.5, 5.8, ty); c.quadraticCurveTo(8.4, ty + 10, 5.6, hipY + 1); c.closePath(); };
    torso(); c.fillStyle = color; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.1; c.stroke();
    if (opts.stripes) { c.save(); torso(); c.clip(); c.strokeStyle = 'rgba(255,255,255,.24)'; c.lineWidth = .8; for (let sx = -6; sx <= 7; sx += 3) { c.beginPath(); c.moveTo(sx, hipY + 2); c.lineTo(sx, ty - 4); c.stroke(); } c.restore(); }
    shadeTorso(c, torso, ty, hipY);
    rect(c, -5.8, hipY - 1, 11.6, 2.6, opts.trim || '#1f1b16');
    const nf = legW(c, -.5, hipY, ang(q), pants, sock, false); cleat(c, nf[0], nf[1], 1);
    armW(c, -.5, ty + 3, arm(-q), color, under, skin, false, false); // near side, over the body
    headW(c, ty, opts, skin, color, true);
    c.restore();
  }
  const SHADES = new Map();
  function shadeOf(hex, f) { // a darker version of a #rrggbb colour
    f = f || .72; const key = hex + f; if (SHADES.has(key)) return SHADES.get(key);
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return hex;
    const n = parseInt(m[1], 16), d = v => Math.round(v * f);
    const out = `rgb(${d(n >> 16)},${d((n >> 8) & 255)},${d(n & 255)})`; SHADES.set(key, out); return out;
  }


  FIG.player = player;
  FIG.shadeOf = shadeOf;
  FIG.skinOf = skinOf;
  FIG.setLight = l => { LIGHT = l; };
  FIG.setPatch = p => { PATCH = p; };
})();
