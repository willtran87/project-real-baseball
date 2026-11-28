// Unwritten — the broadcast camera. A center-field TV angle drawn on canvas:
// pitcher's back in the foreground, batter/catcher/umpire at the plate, a full
// ballpark, animated windups/pitches/swings, crowd, weather, juice, and a
// network graphics package. One rAF loop while visible; static frames if reduced motion.
// On a phone held upright the canvas switches to a portrait layout: the scene is
// cropped to the middle of the diamond and the graphics move to a lower panel.
var UW = globalThis.UW = globalThis.UW || {};

(function () {
  const B = UW.BCAST = {};
  const W = 960, H = 400;          // scene space (always)
  let GW = 960, GH = 400;          // canvas / graphics space (landscape or portrait)
  let portrait = false, cropX = 0, DPR = 1;
  // detail: high (full), medium, low (for slower machines). Read from Settings.
  B.detail = () => { try { return localStorage.getItem('uw-detail') || 'high'; } catch (e) { return 'high'; } };
  const LAYER_DPR = () => (B.detail() === 'low' ? 1 : 2); // offscreen layers are drawn sharp once
  const hi = () => B.detail() === 'high', lo = () => B.detail() === 'low';
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  let state = null;
  const MO = () => UW.MOTION || { snap: 120, settle: 320, slam: 450, drift: 900 };

  // The field is laid out in real feet and projected through a camera, so the grass, dirt, chalk,
  // bases and players all agree. World: u = feet toward the first-base side, v = feet from home
  // plate toward center field. (Bases 90 ft apart, mound 60.5 ft, the infield arc 95 ft from it.)
  //   cf:   center field, 400 ft out and ~100 ft up, looking in at the plate, set a little to the
  //         left-center side so the pitcher doesn't hide the batter (first base is screen LEFT)
  //   high: high behind home plate, for balls in play (first base is screen right)
  const CAMS = {
    cf: { a: 400, f: 1586.8, K: 157664.7, y0: -198.16, toward: true, uc: 35 },
    high: { a: 455, f: 1076.3, K: 341314.9, y0: -358.16, toward: false, uc: 0 }
  };
  function proj(cam, u, v) {
    const d = cam.toward ? cam.a - v : cam.a + v;
    const x = cam.toward ? 480 + cam.f * (-u - cam.uc) / d + cam.f * cam.uc / cam.a : 480 + cam.f * u / d;
    return [x, cam.y0 + cam.K / d, .95 * cam.a / d]; // x, y, and how big a player stands there
  }
  const at = (u, v) => proj(CAMS.cf, u, v);
  const WB = { plate: [0, 0], first: [63.6, 63.6], second: [0, 127.3], third: [-63.6, 63.6], mound: [0, 60.5] };
  const P = {}; Object.keys(WB).forEach(k => { P[k] = at(WB[k][0], WB[k][1]).slice(0, 2); });
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => 1 - Math.pow(1 - t, 3);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rm = () => !!(UW.FX && UW.FX.reducedMotion);

  function wantPortrait(cv) {
    if (typeof window === 'undefined') return false;
    const w = (cv.parentElement && cv.parentElement.clientWidth) || window.innerWidth || 960;
    return w < 620 && (window.innerHeight || 0) > (window.innerWidth || 0);
  }
  function size(cv) {
    portrait = wantPortrait(cv);
    GW = portrait ? 600 : 960; GH = portrait ? 580 : 400; cropX = portrait ? 180 : 0;
    // draw at the screen's real pixel density so the broadcast is crisp on high-DPI displays
    const shown = (cv.clientWidth || GW) * (typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);
    DPR = lo() ? 1 : Math.max(1, Math.min(B.detail() === 'medium' ? 1.5 : 2, shown / GW));
    DPR = Math.round(DPR * 4) / 4;
    if (cv.width !== Math.round(GW * DPR)) cv.width = Math.round(GW * DPR);
    if (cv.height !== Math.round(GH * DPR)) cv.height = Math.round(GH * DPR);
    if (cv.classList) cv.classList.toggle('portrait', portrait);
  }

  B.attach = (cv, getG) => {
    if (!cv || !cv.getContext) return;
    if (state && state.cv === cv) return;
    B.detach();
    size(cv);
    state = { cv, ctx: cv.getContext('2d'), getG, pitchT: 0, swingT: 0, hitT: 0, hitKind: null, shakeT: 0, wipe: null, banner: null, card: null,
      dust: [], chalk: [], debris: [], caps: [], spit: [], confetti: [], rain: [], t0: now(), last: 0, runners: {}, floats: [], react: null, tape: null,
      freeze: null, hrSlow: null, trot: null, brawl: null, eject: null, stop: null, lastSpit: 0, lastBoo: 0, boo: null, sized: now(),
      ptype: null, fireworks: [], mascotT: -1e9, lastTop: null };
    for (let i = 0; i < 90; i++) state.rain.push({ x: Math.random() * W, y: Math.random() * H, v: 6 + Math.random() * 6 });
    const loop = () => {
      if (!state || state.cv !== cv) return;
      if (!cv.isConnected) { B.detach(); return; }
      if (now() - state.sized > 600) { state.sized = now(); size(cv); }
      if (!(typeof document !== 'undefined' && document.hidden)) draw();
      state.raf = requestAnimationFrame(loop);
    };
    if (rm()) { draw(); return; }
    state.raf = requestAnimationFrame(loop);
  };
  B.detach = () => { if (state && state.raf) cancelAnimationFrame(state.raf); state = null; };
  B.redraw = () => { if (state && rm()) { size(state.cv); draw(); } };
  B.isPortrait = () => portrait;
  // Each hitter bats left or right, fixed by name (about 3 in 10 lefties) unless the data says otherwise.
  // Pull hitters with real power get the shift.
  const nameHash = s => { let h = 0; s = String(s || ''); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
  B.bats = p => !p ? 'R' : p.bats ? p.bats : nameHash(p && (p.name || p.id)) % 10 < 3 ? 'L' : 'R';
  B.shifted = p => !!p && (p.power || 0) >= 62;
  function batterNow(g) { const weBat = g.home ? !g.top : g.top; return weBat ? g.lineup && g.lineup[g.li % 9] : g.theirLineup && g.theirLineup[g.tli % 9]; }
  // how long the current camera (and any replay queued after it) still needs, in ms
  B.camLeft = () => state && state.cam ? Math.max(0, (state.camNext ? state.camNext.until : state.cam.until) - now()) : 0;
  B.dpr = () => DPR;
  // how long each overlay lives (ms): reduced motion schedules one more still frame to clear it
  B.caption = text => { if (state) { state.caption = { text: String(text || ''), t: now() }; if (rm()) B.redraw(); } };
  // Photo mode: hold the frame, hide the graphics, move the camera, save a PNG
  B.photo = { on: false, zoom: 1, dx: 0, dy: 0 };
  B.photoMove = (dz, dx, dy) => { const P0 = B.photo; P0.zoom = clamp(P0.zoom + dz, 1, 2.6); P0.dx = clamp(P0.dx + dx, -300, 300); P0.dy = clamp(P0.dy + dy, -160, 160); if (state) draw(true); };
  B.photoSave = () => new Promise(res => { if (!state) return res(null); draw(true); state.cv.toBlob(b => res(b), 'image/png'); });
  const LIFE = { card: 3600, tape: 4600, freeze: 2900, banner: 1600, react: 2600, float: 1600, brawl: 3200, eject: 2700, walkoff: 4200, hr: 8400, hit: 2200, dugout: 2000, kdirt: 1400 };
  B.event = (type, data) => {
    if (!state) return;
    const t = now(), st = state;
    data = data || {};
    if (type === 'pitch') { st.pitchT = t; st.swingT = data.swing ? t + 330 : 0; st.ptype = pitchType(!data.swing); }
    // hits come with their pitch: windup, delivery, contact at ~360 ms
    if (type === 'hit' || type === 'play') {
      const play = Object.assign({ kind: '1B', at: Math.random() < .5 ? 'LF' : 'RF', bases: [0, 0, 0] }, type === 'play' ? data : {});
      const isHit = play.kind === '1B' || play.kind === '2B' || play.kind === '3B';
      st.pitchT = t; st.hitT = t + 360; st.hitKind = isHit ? 'hit' : 'out'; st.swingT = t + 330; st.stop = { at: t + 360, dur: isHit ? 60 : 30 }; st.ptype = null;
      // cut to the high home camera to show the play
      const b0 = st.lastBat;
      play.speed = b0 && b0.speed;
      play.shift = B.shifted(b0) ? (B.bats(b0) === 'L' ? 1 : -1) : 0; // in CAM 3, a righty's pull side is screen-left
      play.close = play.kind === '1B' && !!(play.bases && play.bases[1]) && !INFIELD.has(play.at); // the runner from second tries to score
      st.camNext = null;
      st.cam = { kind: 'high', t: t + CUT, until: t + B.playMs(play.kind, play.close), play };
      // in the center-field shot the ball leaves the bat toward where it's going (left field is screen right from out there)
      const sp = SPOT[play.at] || SPOT.CF, gr = play.kind === 'GB' || play.kind === 'DP' || play.at === 'HOLE' || play.at === 'EYE';
      st.hitTo = { x: 480 - (sp[0] - 480) * 1.1, y: gr ? 300 : play.kind === 'FB' ? 60 : 150, peak: gr ? 4 : play.kind === 'FB' ? 130 : play.kind === 'LO' ? 14 : 60, dur: 520 };
      // the sounds of the play, on the timeline
      (st.sfx || []).forEach(clearTimeout); st.sfx = [];
      const TL = timeline(play), sfx = (name, ms) => { if (ms >= 0) st.sfx.push(setTimeout(() => UW.FX && UW.FX.play(name), CUT + ms)); };
      if (TL.isOut || TL.ground) sfx('glove', TL.Tb);
      if (TL.ground && TL.isOut) { sfx('glove', TL.callT); if (TL.two) sfx('glove', TL.throwT + TL.throwMs); }
      if (play.close) { sfx('slide', TL.homeAt - 160); sfx('glove', TL.throwHome.at + TL.throwHome.dur); sfx('swell', TL.homeAt + 60); }
      // a double play gets a slow-motion replay of the turn at second
      if (play.kind === 'DP' && !play.fc && !lo()) {
        const at = st.cam.until + 150;
        st.wipe = { start: st.cam.until - 300, dur: 700 };
        st.camNext = { kind: 'high', t: at, until: at + 3500, play, replay: true, slow: .5, offset: 400, zoom: [520, 262, 1.6] };
        clip('Double play', 6500);
      }
      // a line score (or the next batter's card) sent just before the play waits for it to finish
      const shift = (o, gap) => { if (o && o.until > t) { const len = o.until - o.t, at = Math.max(o.t, (st.camNext || st.cam).until + gap); o.t = at; o.until = at + len; } };
      shift(st.wrap, 100); shift(st.lower, st.wrap && st.wrap.until > t ? st.wrap.until - (st.camNext || st.cam).until + 150 : 200);
    }
    if (type === 'hr') {
      // live: contact → flight → the trot; then a wipe into the slow-motion replay
      st.pitchT = t; st.hitT = t + 360; st.hitKind = 'hr'; st.swingT = t + 330; st.stop = { at: t + 360, dur: 130 }; st.ptype = null;
      const g0 = st.getG && st.getG();
      if (g0 && (!!data.ours === !!g0.home)) { st.mascotT = t + 900; if (g0.weather !== 'sun' && !lo()) for (let i = 0; i < 6; i++) st.fireworks.push({ at: t + 1200 + i * 420, x: 120 + Math.random() * 720, y: 20 + Math.random() * 40, c: ['#ffd36b', '#ff6b5e', '#8fb6f0', '#f4f2ec', '#6fcf8f'][i % 5] }); }
      clip(data.ours ? 'Home run' : 'Their home run', 9000);
      st.trot = { t: t + 1600, dur: 3800, ours: !!data.ours };
      if (data.ours) { st.wipe = { start: t + 5300, dur: 700 }; st.hrSlow = { start: t + 5700, dur: 2600 }; st.toss = { t: t + 640 }; }
    }
    if (type === 'shake') st.shakeT = t;
    if (type === 'dust') for (let i = 0; i < 26; i++) st.dust.push({ x: P.second[0] + (Math.random() - .5) * 40, y: P.second[1] - 20, vx: (Math.random() - .5) * 3, vy: -Math.random() * 2.2, life: 1 });
    if (type === 'banner') st.banner = { text: data.text, color: data.color || '#b8241b', until: t + (data.ms || 1600) };
    if (type === 'card') st.card = Object.assign({ until: t + 3600 }, data);
    if (type === 'float') { st.floats.push({ text: data.text, color: data.color || '#ffd36b', t, x: 480 + (Math.random() - .5) * (portrait ? 90 : 160) }); st.floats = st.floats.slice(-4); }
    if (type === 'react') st.react = { img: img(data.svg), label: data.label || 'REACTION CAM', name: data.name || '', until: t + (data.ms || 2600), t };
    if (type === 'tape') st.cam = { kind: 'blimp', t, until: t + 4600 };
    if (type === 'dugout') st.cam = { kind: 'dugout', t, until: t + 1900, label: data.label };
    if (type === 'kdirt') st.kick = { t: t + 380, until: t + 1300 };
    if (type === 'lower') { const at = Math.max(st.wrap && t < st.wrap.until ? st.wrap.until + 150 : t, st.cam && st.cam.kind === 'high' && t < st.cam.until ? (st.camNext || st.cam).until + 200 : t); st.lower = Object.assign({ t: at, until: at + (data.ms || 2800), img: img(data.svg) }, data); } // waits for the inning wrap
    if (type === 'wrap') {
      // the line score waits for the play on CAM 3 to finish, and the next batter's card waits for it
      const at = st.cam && st.cam.kind === 'high' && t < st.cam.until ? (st.camNext || st.cam).until + 100 : t;
      st.wrap = Object.assign({ t: at, until: at + 1700 }, data);
      if (st.lower && st.lower.until > at) { const len = st.lower.until - st.lower.t; st.lower.t = st.wrap.until + 150; st.lower.until = st.lower.t + len; }
    }
    if (type === 'tarp') st.tarp = { t, until: t + 5200 };
    if (type === 'dust') st.dustT = t;
    if (type === 'tape') st.tape = Object.assign({ t, until: t + 4600, imgs: [img(data.crestA), img(data.crestB)], gms: [img(data.gmA), img(data.gmB)] }, data);
    if (type === 'freeze') {
      // when the benches are emptying, let the scrum build before the frame freezes
      // ...and after an ejection, let the umpire's thumb land first
      const ejecting = st.eject && t - st.eject.t < 400;
      const at = st.brawl && t - st.brawl.t < 400 ? st.brawl.t + 1100 : ejecting ? st.eject.t + 900 : t;
      st.freeze = { text: data.text, t: at, until: at + 1700, y: ejecting ? 322 : 150 };
    }
    if (type === 'brawl') {
      const crew = [];
      for (let i = 0; i < 14; i++) {
        const left = i % 2 === 0;
        crew.push({ sx: left ? -30 - Math.random() * 60 : W + 30 + Math.random() * 60, sy: 240 + Math.random() * 70, ox: (Math.random() - .5) * 120, oy: (Math.random() - .5) * 40, ours: left, ph: Math.random() * 6, delay: Math.random() * 260 });
      }
      st.brawl = { t, until: t + 3200, crew, capsOut: false }; clip('Benches clear', 4200);
      st.shakeT = t;
      for (let i = 0; i < 18; i++) st.debris.push(debris(t + i * 90));
    }
    if (type === 'eject') { st.eject = { t, until: t + 2400, text: data.text || "YOU'RE OUTTA HERE!" }; clip('Ejection', 3400); }
    if (type === 'walkoff') clip('Walk-off', 4500);
    if (type === 'walkoff') for (let i = 0; i < (lo() ? 50 : 170); i++) st.confetti.push({ x: Math.random() * GW, y: -Math.random() * GH, vx: (Math.random() - .5) * 1.4, vy: 1.2 + Math.random() * 1.8, r: Math.random() * 6, vr: (Math.random() - .5) * .3, c: ['#b8241b', '#e3ae2a', '#f4f2ec', '#25508f', '#6fcf8f'][i % 5], life: 1 });
    if (rm()) { draw(); if (LIFE[type]) setTimeout(() => B.redraw(), LIFE[type] + 60); }
    // for screen readers: say what the broadcast just showed
    const said = { hr: data.ours ? 'Home run! Your hitter takes the long trot.' : 'Home run for the other side.', brawl: 'The benches clear. A brawl at the mound.', eject: 'Ejection. The umpire throws someone out.', walkoff: 'Walk-off win! Confetti.', tape: `Series opener: ${data.nameA || ''} versus ${data.nameB || ''}.`, lower: `${data.tag ? data.tag + ': ' : ''}${data.title || ''}. ${data.sub || ''}`, wrap: data.text, dugout: data.label ? data.label.replace(/^CAM 5 · /, '') : '', tarp: 'Rain delay. The grounds crew pulls the tarp.' }[type];
    if (said && B.onSay) B.onSay(said);
  };
  // Pitch types: purely visual (the engine doesn't model them)
  function pitchType(take) {
    const kinds = [['FASTBALL', 91, 97], ['FASTBALL', 90, 96], ['CURVEBALL', 76, 81], ['SLIDER', 83, 88], ['CHANGEUP', 81, 86]];
    const k = kinds[Math.floor(Math.random() * kinds.length)];
    const inZone = !take || Math.random() < .45;
    return { name: k[0], mph: k[1] + Math.floor(Math.random() * (k[2] - k[1] + 1)), zx: inZone ? (Math.random() - .5) * .8 : (Math.random() < .5 ? -1 : 1) * (.62 + Math.random() * .4), zy: inZone ? (Math.random() - .5) * .8 : (Math.random() - .5) * 1.8 };
  }
  // Clips: the big moments are recorded off the canvas (MediaRecorder) for sharing and the season reel
  B.clips = []; B.clipTag = '';
  let recording = false;
  function clip(label, ms) {
    const st = state;
    if (!st || recording || rm() || typeof MediaRecorder === 'undefined' || !st.cv.captureStream) return;
    try {
      const stream = st.cv.captureStream(30);
      const type = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find(m => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || '';
      const rec = new MediaRecorder(stream, type ? { mimeType: type, videoBitsPerSecond: 2500000 } : undefined);
      const chunks = [], tag = B.clipTag;
      rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = () => {
        recording = false; stream.getTracks().forEach(tr => tr.stop());
        if (!chunks.length) return;
        const blob = new Blob(chunks, { type: 'video/webm' });
        B.clips.push({ label, tag, url: URL.createObjectURL(blob), size: blob.size });
        keepClip({ label, tag, blob, at: Date.now() });
        while (B.clips.length > 24) { const old = B.clips.shift(); try { URL.revokeObjectURL(old.url); } catch (e) { /* ignore */ } }
        if (B.onclip) B.onclip();
      };
      recording = true; rec.start(); setTimeout(() => { try { rec.stop(); } catch (e) { recording = false; } }, ms);
    } catch (e) { recording = false; }
  }
  B.clipsFor = tag => B.clips.filter(c => c.tag === tag);
  // Clips survive closing the tab: the last 12 are kept in IndexedDB
  const DB = () => new Promise((res, rej) => { if (typeof indexedDB === 'undefined') return rej(new Error('no idb')); const r = indexedDB.open('unwritten-clips', 1); r.onupgradeneeded = () => r.result.createObjectStore('clips', { keyPath: 'at' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  function keepClip(c) {
    DB().then(db => { const tx = db.transaction('clips', 'readwrite'), os = tx.objectStore('clips'); os.put(c); const all = os.getAllKeys(); all.onsuccess = () => all.result.slice(0, Math.max(0, all.result.length - 12)).forEach(k => os.delete(k)); }).catch(() => {});
  }
  B.loadClips = () => DB().then(db => new Promise(res => { const r = db.transaction('clips').objectStore('clips').getAll(); r.onsuccess = () => { (r.result || []).forEach(c => { if (!B.clips.some(x => x.tag === c.tag && x.label === c.label && x.size === c.blob.size)) B.clips.push({ label: c.label, tag: c.tag, url: URL.createObjectURL(c.blob), size: c.blob.size }); }); res(B.clips.length); }; r.onerror = () => res(0); })).catch(() => 0);

  // Team colors that clash (for everyone, and for red-green color blindness): the away side switches to black trim
  const rgbOf = h => [1, 3, 5].map(i => parseInt(String(h).slice(i, i + 2), 16));
  const deut = ([r, g, b]) => [.367 * r + .861 * g - .228 * b, .280 * r + .673 * g + .047 * b, -.012 * r + .043 * g + .969 * b];
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  B.clash = (a, b) => { if (!/^#[0-9a-f]{6}$/i.test(a) || !/^#[0-9a-f]{6}$/i.test(b)) return false; const A = rgbOf(a), Bb = rgbOf(b); return dist(A, Bb) < 110 || dist(deut(A), deut(Bb)) < 70; };

  function debris(at) {
    const x = 60 + Math.random() * (W - 120);
    return { at, x, y: 120 + Math.random() * 24, vx: (480 - x) * (.004 + Math.random() * .004), vy: -2 - Math.random() * 2, kind: ['cup', 'program', 'cap', 'cup'][Math.floor(Math.random() * 4)], r: 0, vr: (Math.random() - .5) * .4, life: 1 };
  }

  // ------------------------------------------------------------------ uniforms
  const AWAY = '#c9c5bb';
  function kit(id, home, color) {
    const K = (UW.KITS && UW.KITS[id]) || {};
    if (id === 'us') return home ? { jersey: '#b8241b', cap: '#b8241b', trim: '#f4f2ec', num: '#f8f1df', stripes: true } : { jersey: AWAY, cap: '#b8241b', trim: '#b8241b', num: '#b8241b', stripes: false };
    let c = color || K.jersey || '#555';
    const clash = B.clash(c, '#b8241b');
    if (clash && !home) return { jersey: AWAY, cap: '#1f1b16', trim: '#1f1b16', num: '#1f1b16', stripes: false, clash: true };
    return home ? { jersey: c, cap: K.cap || c, trim: K.trim || '#f4f2ec', num: K.num || '#f8f1df', stripes: !!K.stripes } : { jersey: AWAY, cap: c, trim: c, num: c, stripes: false };
  }

  // ------------------------------------------------------------------ drawing helpers
  function rect(c, x, y, w, h, f) { c.fillStyle = f; c.fillRect(x, y, w, h); }
  function ellipse(c, x, y, rx, ry, f) { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), 0, 0, Math.PI * 2); c.fill(); }
  function line(c, x1, y1, x2, y2, s, w) { c.strokeStyle = s; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }

  // A ballplayer from behind or the front, with jointed limbs (hip→knee→ankle,
  // shoulder→elbow→hand), stirrup socks, cleats, a glove, shading on the side away from
  // the light, rim light at night, and the name and number on the back.
  // pose: stand | windup | throw | crouch | bat | swing | follow | run | jog | thumb | brawl | argue | kick | cheer | slide | safe
  let LIGHT = { shadows: [0], rim: false };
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
    c.moveTo(x1 + nx * w1 / 2, y1 + ny * w1 / 2); c.lineTo(x2 + nx * w2 / 2, y2 + ny * w2 / 2);
    c.lineTo(x2 - nx * w2 / 2, y2 - ny * w2 / 2); c.lineTo(x1 - nx * w1 / 2, y1 - ny * w1 / 2); c.closePath();
    c.moveTo(x1 + w1 / 2, y1); c.arc(x1, y1, w1 / 2, 0, Math.PI * 2); c.moveTo(x2 + w2 / 2, y2); c.arc(x2, y2, w2 / 2, 0, Math.PI * 2); c.fill(); // one fill: the body and its round ends
  }
  function tpa(c, x1, y1, x2, y2, w1, w2) {
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    c.moveTo(x1 + nx * w1 / 2, y1 + ny * w1 / 2); c.lineTo(x2 + nx * w2 / 2, y2 + ny * w2 / 2);
    c.lineTo(x2 - nx * w2 / 2, y2 - ny * w2 / 2); c.lineTo(x1 - nx * w1 / 2, y1 - ny * w1 / 2); c.closePath();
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
    if (opts.back) { // from behind: the ears stick out, short hair under the cap, the neck below
      ellipse(c, -5.6, hy + .8, 1.6, 2.2, INK); ellipse(c, 5.6, hy + .8, 1.6, 2.2, INK); ellipse(c, -5.6, hy + .8, 1.1, 1.7, '#c9906a'); ellipse(c, 5.6, hy + .8, 1.1, 1.7, '#c9906a');
      ellipse(c, 0, hy, 6.2, 7.1, INK); ellipse(c, 0, hy, 5.4, 6.3, '#4a3526');
      c.fillStyle = 'rgba(255,230,200,.12)'; c.beginPath(); c.ellipse(-1.6, hy + 1, 2, 3.2, 0, 0, Math.PI * 2); c.fill();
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
  function player(c, x, y, s, color, pose, k, opts) {
    opts = opts || {};
    const skin = opts.skin || skinOf(opts.skinKey) || '#e0ac82', pants = opts.pants || '#ece6d6', sock = opts.trim || '#1f1b16', trim = opts.trim || '#1f1b16';
    const under = opts.under || shadeOf(trim, .8);
    if (pose === 'run' && opts.jog) pose = 'jog';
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
    const ty = crouch ? -41 : low ? -54 : -58, hipY = crouch ? -19 : low ? -31 : -34;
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
      if (opts.name) { c.font = 'bold 4.4px "IBM Plex Sans Condensed", "IBM Plex Sans", sans-serif'; c.fillStyle = opts.numColor || '#f8f1df'; c.fillText(String(opts.name).toUpperCase().slice(0, 10), 0, ty + 6.5); }
      c.font = '800 11px "IBM Plex Sans Condensed", "IBM Plex Sans", sans-serif'; c.strokeStyle = trim; c.lineWidth = 1.6; c.strokeText(opts.number, 0, ty + 18); c.fillStyle = opts.numColor || '#f8f1df'; c.fillText(opts.number, 0, ty + 18); c.textAlign = 'left';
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

  // SVG → Image (cached): lets the canvas reuse the game's SVG faces and crests
  const IMGS = {};
  function img(svg) {
    if (!svg || typeof Image === 'undefined') return null;
    if (IMGS[svg]) return IMGS[svg];
    const im = new Image();
    let s = svg; if (!/xmlns=/.test(s)) s = s.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    im.onload = () => B.redraw();
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
    const keys = Object.keys(IMGS); if (keys.length > 40) delete IMGS[keys[0]];
    return (IMGS[svg] = im);
  }
  const ready = im => im && im.complete && im.naturalWidth > 0;

  // Each ballpark has its own skyline beyond the stands (drawn with parallax)
  function backdrop(c, park, off, night) {
    const ink = night ? '#2c3552' : '#5d6f7f', ink2 = night ? '#222a42' : '#7d8e9c';
    c.save(); c.translate(off, 0); c.fillStyle = ink2;
    for (let x = -40; x < W + 40; x += 70) c.fillRect(x, 40 + ((x * 7) % 17), 46, 30);
    c.fillStyle = ink;
    const tri = (x, y, w, h) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x - w / 2, y + h); c.lineTo(x + w / 2, y + h); c.fill(); };
    switch (park) {
      case 'pilgrims': [140, 520, 860].forEach(x => { c.fillRect(x - 12, 26, 24, 40); tri(x, -4, 24, 32); }); break;
      case 'lumberjacks': for (let x = -20; x < W + 20; x += 34) { tri(x, 6 + (x * 13) % 18, 34, 40); tri(x, 22 + (x * 13) % 18, 42, 44); } break;
      case 'senators': [180, 480, 780].forEach(x => { c.fillRect(x - 70, 32, 140, 6); for (let i = 0; i < 6; i++) c.fillRect(x - 62 + i * 25, 38, 9, 26); tri(x, 12, 150, 20); }); c.beginPath(); c.arc(480, 22, 22, Math.PI, 0); c.fill(); break;
      case 'crabs': c.fillRect(780, 8, 18, 58); c.fillRect(774, 2, 30, 10); c.fillStyle = night ? '#fff6c0' : '#e3ae2a'; c.fillRect(782, 4, 14, 6); c.fillStyle = ink;
        for (let x = 0; x < W; x += 120) { c.beginPath(); c.moveTo(x, 62); c.quadraticCurveTo(x + 30, 50, x + 60, 62); c.fill(); } break;
      case 'mirage': c.beginPath(); c.moveTo(0, 66); c.lineTo(90, 30); c.lineTo(250, 30); c.lineTo(320, 66); c.fill(); c.beginPath(); c.moveTo(620, 66); c.lineTo(690, 18); c.lineTo(800, 18); c.lineTo(880, 66); c.fill();
        [420, 520].forEach(x => { c.fillRect(x - 5, 20, 10, 46); c.fillRect(x - 20, 34, 15, 6); c.fillRect(x - 20, 24, 6, 14); c.fillRect(x + 5, 30, 15, 6); c.fillRect(x + 14, 20, 6, 14); }); break;
      case 'gators': [120, 330, 600, 830].forEach(x => { c.fillRect(x - 3, 16, 6, 50); for (let a = 0; a < 5; a++) { c.save(); c.translate(x, 16); c.rotate(-1.2 + a * .6); c.fillRect(0, -3, 34, 6); c.restore(); } }); break;
      case 'monks': [240, 700].forEach(x => { c.fillRect(x - 18, 14, 36, 52); tri(x, -8, 44, 24); c.fillStyle = night ? '#e3ae2a' : '#c9b48c'; c.beginPath(); c.arc(x, 34, 7, 0, Math.PI * 2); c.fill(); c.fillStyle = ink; }); break;
      default: [100, 300, 760].forEach((x, i) => { c.fillRect(x, 20, 10, 46); c.save(); c.translate(x + 5, 22); c.rotate(-.6 - i * .1); c.fillRect(0, -3, 90, 6); c.restore(); }); // home: harbor cranes
    }
    c.restore();
  }

  // The skyline is drawn once per park (softened, for depth) and slid for parallax
  const SKY = {};
  function skylineLayer(park, night) {
    const key = park + (night ? ':n' : ':d') + LAYER_DPR();
    if (SKY[key]) return SKY[key];
    const L = LAYER_DPR(), cv = document.createElement('canvas'); cv.width = (W + 40) * L; cv.height = 70 * L;
    const c = cv.getContext('2d'); c.scale(L, L);
    try { if (!lo()) c.filter = 'blur(1.1px)'; } catch (e) { /* no filter */ }
    backdrop(c, park, 20, night);
    return (SKY[key] = cv);
  }
  // The video board above the stands: the score, your face after a home run, a plea for noise
  function videoBoard(c, g, st, t, night) {
    const big = g.home && (g.S.stadium || {}).video, x = big ? 280 : 300, y = 6, w = big ? 200 : 156, h = big ? 56 : 50; // center-left, clear of the score graphics
    rect(c, x + w / 2 - 3, y + h, 6, 14, '#141019');
    rect(c, x - 4, y - 4, w + 8, h + 8, '#141019');
    rect(c, x, y, w, h, '#0b0d12');
    const hrUs = st.hitKind === 'hr' && st.hitT && t - st.hitT < 4000 && st.trot && st.trot.ours;
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    if (hrUs && UW.ART && UW.ART.manager) {
      const im = img(UW.ART.manager(UW.ART.managerLevel ? UW.ART.managerLevel(g.S) : 0, 60));
      if (ready(im)) c.drawImage(im, x + 4, y + 2, 46, 46);
      c.font = '900 15px "IBM Plex Sans Condensed", "IBM Plex Sans", sans-serif'; c.fillStyle = Math.floor(t / 250) % 2 ? '#ffd36b' : '#ff6b5e'; c.fillText('HOME RUN!', x + 54, y + 30);
    } else if (g.rally || g.tilt >= 70) {
      c.font = '900 14px "IBM Plex Sans Condensed", "IBM Plex Sans", sans-serif'; c.fillStyle = Math.floor(t / 300) % 2 ? '#ffd36b' : '#f4f2ec'; c.textAlign = 'center'; c.fillText('MAKE SOME NOISE', x + w / 2, y + 30); c.textAlign = 'left';
    } else {
      c.font = '700 11px "IBM Plex Sans Condensed", "IBM Plex Sans", sans-serif'; c.fillStyle = '#ffd36b';
      c.fillText(`${(g.T.name || 'THEM').toUpperCase().slice(0, 10)}  ${g.score.them}`, x + 8, y + 20); c.fillText(`${String(g.S.teamName || 'YOU').split(' ').pop().toUpperCase().slice(0, 10)}  ${g.score.us}`, x + 8, y + 36);
      c.fillStyle = 'rgba(255,211,107,.6)'; c.fillText(`${g.top ? 'TOP' : 'BOT'} ${g.inning}`, x + 104, y + 28);
      if (g.home && B.defending && B.defending(g.S) && Math.floor(t / 3000) % 3 === 2) { rect(c, x, y, w, h, '#0b0d12'); c.font = '900 13px "IBM Plex Sans Condensed", "IBM Plex Sans", sans-serif'; c.fillStyle = '#ffd36b'; c.textAlign = 'center'; c.fillText('DEFENDING CHAMPIONS', x + w / 2, y + 30); c.textAlign = 'left'; }
    }
    for (let i = 0; i < h; i += 2) rect(c, x, y + i, w, 1, 'rgba(0,0,0,.25)'); // scan lines
    c.restore();
    if (night) { const gl = c.createRadialGradient(x + w / 2, y + h / 2, 10, x + w / 2, y + h / 2, 110); gl.addColorStop(0, 'rgba(255,211,107,.10)'); gl.addColorStop(1, 'rgba(255,211,107,0)'); c.fillStyle = gl; c.fillRect(x - 110, y - 60, w + 220, h + 120); }
  }
  // Your park: what you've built (Settings → Stadium), the banners you've won, the numbers you've retired
  function homePark(c, g, st, t, secs, night) {
    if (!g.home) return;
    const up = g.S.stadium || {};
    if (up.pa) [[18, 66], [906, 66]].forEach(([x, y]) => { rect(c, x, y, 36, 56, '#1f1b16'); for (let i = 0; i < 3; i++) { ellipse(c, x + 18, y + 10 + i * 17, 9, 7, '#3a3a3a'); ellipse(c, x + 18, y + 10 + i * 17, 4, 3, rm() ? '#555' : `rgba(255,107,94,${.4 + .4 * Math.abs(Math.sin(secs * 9 + i))})`); } });
    if (up.deck) { rect(c, 760, 70, 140, 10, '#5a3a20'); for (let i = 0; i < 12; i++) ellipse(c, 766 + i * 12, 72 + (i % 2) * 2, 2, 2, ['#ffd36b', '#ff6b5e', '#8fb6f0'][i % 3]); for (let i = 0; i < 8; i++) { const by = rm() ? 0 : Math.abs(Math.sin(secs * 7 + i)) * 4; rect(c, 770 + i * 16, 60 - by, 6, 10, ['#b8241b', '#e3ae2a', '#f4f2ec'][i % 3]); ellipse(c, 773 + i * 16, 57 - by, 3, 3, '#e0ac82'); } }
    if (up.scouting) { player(c, 562, 136, .42, '#2c3445', 'stand', 0, { cap: '#1f1b16', pants: '#2c3445', plain: true }); rect(c, 566, 118, 8, 4, '#888'); }
    // championship banners on the facade
    const titles = Math.min(6, (g.S.career || {}).titles || 0);
    for (let i = 0; i < titles; i++) { const x = 40 + i * 34; c.fillStyle = '#b8241b'; c.beginPath(); c.moveTo(x, 60); c.lineTo(x + 26, 60); c.lineTo(x + 26, 82); c.lineTo(x + 13, 92); c.lineTo(x, 82); c.fill(); c.font = '700 7px "IBM Plex Sans Condensed", sans-serif'; c.fillStyle = '#ffd36b'; c.textAlign = 'center'; c.fillText('CHAMPS', x + 13, 72); c.fillText('S' + (i + 1), x + 13, 81); c.textAlign = 'left'; }
    // retired numbers
    (g.S.retired || []).slice(-5).forEach((r, i) => { const x = 690 - i * 30; ellipse(c, x, 64, 11, 11, '#f4f2ec'); ellipse(c, x, 64, 9, 9, '#b8241b'); c.font = '700 10px "IBM Plex Sans Condensed", sans-serif'; c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText(String(r.num || 0), x, 68); c.textAlign = 'left'; });
  }
  // A crowd sign quoting a recent headline (the shortest quotable bit of it)
  B.newsSign = S => {
    const h = (S.headlines || [])[0]; if (!h) return null;
    const q = String(h.text).match(/["“]([^"”]{4,20})["”]/);
    return q ? q[1].toUpperCase() : null; // only quotes: two words lifted from a headline read as nonsense
  };

  // Ads on the backstop wall: your sponsors at home, local businesses on the road
  const LOCAL = { pilgrims: ['GRANITE QUARRY CO.', 'PLAIN FOODS', 'TEMPERANCE HALL'], lumberjacks: ['TIMBERLINE SAWS', 'FLAPJACK HUT', 'BIG PINE LUMBER'], senators: ['CARTHAGE LAW LLP', 'THE CAPITOL CLUB', 'ORDER & SONS'], crabs: ['OLD BAY BAIT', 'DELMARVA FERRY', 'SHELL GAS'], mirage: ['OASIS CASINO', 'SUN VALLEY SPA', 'DRY HEAT HVAC'], gators: ['BAYOU AIRBOATS', 'SWAMP POP', 'GUMBO KING'], monks: ['MESA ABBEY ALE', 'QUIET TIME MATTRESS', 'VOW LAW'] };
  function adBand(c, g) {
    const sp = g.S.sponsors || {};
    const up = g.S.stadium || {};
    const ads = g.home ? Object.keys(sp).filter(k => sp[k] && UW.SPONSORS && UW.SPONSORS[k]).map(k => UW.SPONSORS[k].name.toUpperCase()).concat(['DIRTBAG DOGS', 'PORT HOLLIS DOCKS'], up.legal ? ['LEGAL DEFENSE FUND: WE OBJECT'] : [], up.clubhouse ? ['VISITORS: NO HOT WATER'] : []) : (LOCAL[g.T.id] || ['LOCAL BUSINESS']);
    rect(c, 0, 138, W, 14, '#173a26');
    c.font = '700 9px "IBM Plex Sans Condensed", "IBM Plex Sans", sans-serif';
    let x = 8, i = 0;
    while (x < W) { const txt = ads[i % ads.length], tw = c.measureText(txt).width + 18; rect(c, x, 140, tw, 10, i % 2 ? '#e3ae2a' : '#f4f2ec'); c.fillStyle = i % 2 ? '#1f1b16' : '#b8241b'; c.fillText(txt, x + 9, 148); x += tw + 6; i++; }
  }
  // The infield, set for the hitter, breaking toward the ball on contact
  let QUEUE = null; // the center-field scene's people, drawn back to front
  function fielders(c, g, st, t, K, secs, which) {
    // the shift: against a pull hitter the infield slides toward his pull side (a righty pulls to
    // left field, screen right from center field); otherwise a little shading, batter by batter
    const bNow = st.lastBat, sh = B.shifted(bNow) ? (B.bats(bNow) === 'L' ? -1 : 1) : 0;
    const shade = sh ? sh * (which === 'middle' ? 36 : 16) : ((g.li || 0) * 37 % 5 - 2) * 6;
    const spots = (which === 'corners' ? [at(-56, 84), at(56, 84)] : [at(-30, 116), at(30, 116)]).map(q => [q[0] + shade, q[1], q[2]]);
    const live = st.hitT && t >= st.hitT && t - st.hitT < 1300, dir = st.hitKind === 'hr' ? -1 : 1;
    spots.forEach(([x, y, s], i) => {
      let px = x, pose = 'stand';
      let face = {};
      if (live) { const k = Math.min(1, (t - st.hitT) / 900); px = x + dir * (i ? -1 : 1) * 40 * ease(k) * (which === 'middle' ? 1 : .5); pose = k < 1 ? 'run' : 'stand'; if (k < 1) face = runFacing(dir * (i ? -1 : 1), 0); }
      else if (st.pitchT && t - st.pitchT < 700) pose = 'crouch';
      (QUEUE ? f => QUEUE.push([y, f]) : f => f())(() => player(c, px, y, s, K.jersey, pose === 'crouch' ? 'ready' : pose, secs, Object.assign({ back: true, skinKey: which + i + (K.jersey || ''), cap: K.cap, trim: K.trim, stripes: K.stripes, glove: 'L', numColor: K.num, number: String(10 + i * 7 + (which === 'middle' ? 3 : 0)) }, face, pose === 'run' ? { back: false } : {})));
    });
  }
  // The home team's mascot does a bit between half-innings, after a home run, and in rallies
  function mascot(c, g, st, t, secs) {
    if (st.lastTop !== null && st.lastTop !== g.top && g.top && [4, 6, 8].includes(g.inning)) st.mascotT = t; // after the 3rd, 5th, 7th
    st.lastTop = g.top;
    if (g.rally && !st.wasRally) st.mascotT = t;
    st.wasRally = !!g.rally;
    const show = t - st.mascotT < 4200;
    if (!show) return;
    const id = g.home ? 'us' : g.T.id, col = g.home ? '#b8241b' : (g.T.color || '#555');
    const k = Math.min(1, (t - st.mascotT) / 500), x = lerp(-40, 120, ease(isFinite(k) ? k : 1)), y = 332, bob = rm() ? 0 : Math.abs(Math.sin(secs * 6)) * 6;
    c.save(); c.translate(x, y - bob); c.scale(1.2, 1.2);
    ellipse(c, 0, 4 + bob / 1.2, 22, 6, 'rgba(0,0,0,.25)');
    line(c, -8, -10, -12 + Math.sin(secs * 6) * 4, 4, '#1f1b16', 7); line(c, 8, -10, 12 - Math.sin(secs * 6) * 4, 4, '#1f1b16', 7);
    ellipse(c, 0, -26, 17, 20, '#1f1b16'); ellipse(c, 0, -26, 15.5, 18.5, col);
    const arm = Math.sin(secs * 7) * .9;
    line(c, -13, -32, -28, -50 + arm * 10, '#1f1b16', 7); line(c, 13, -32, 28, -50 - arm * 10, '#1f1b16', 7);
    // the head: each team's critter
    const H = { us: '#7a5636', crabs: '#e85a2a', gators: '#2c7a3a', monks: '#6a4ce2', lumberjacks: '#6b4a2e', pilgrims: '#f1c9a5', senators: '#f1c9a5', mirage: '#ffcf4a' }[id] || '#f1c9a5';
    ellipse(c, 0, -62, 21, 20, '#1f1b16'); ellipse(c, 0, -62, 19.5, 18.5, H);
    if (id === 'gators') { ellipse(c, 16, -58, 16, 7, '#1f1b16'); ellipse(c, 16, -58, 14.5, 5.6, '#2c7a3a'); }
    if (id === 'crabs') { [-1, 1].forEach(sd => { ellipse(c, sd * 34, -54 - arm * 10 * sd, 9, 7, '#1f1b16'); ellipse(c, sd * 34, -54 - arm * 10 * sd, 7.5, 5.5, '#e85a2a'); }); }
    if (id === 'monks') { c.fillStyle = '#3a2a6a'; c.beginPath(); c.ellipse(0, -66, 22, 20, 0, Math.PI, 0); c.fill(); }
    if (id === 'pilgrims') { rect(c, -12, -98, 24, 18, '#1f1b16'); rect(c, -17, -82, 34, 4, '#1f1b16'); rect(c, -4, -88, 8, 5, '#e3ae2a'); }
    if (id === 'senators') { [-14, -6, 6, 14].forEach(dx => ellipse(c, dx, -76, 6, 6, '#f4f2ec')); }
    if (id === 'mirage') { for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; line(c, Math.cos(a) * 20, -62 + Math.sin(a) * 20, Math.cos(a) * 27, -62 + Math.sin(a) * 27, '#ffcf4a', 3); } rect(c, -12, -66, 24, 6, '#1f1b16'); }
    if (id === 'lumberjacks') { ellipse(c, -13, -78, 6, 6, '#6b4a2e'); ellipse(c, 13, -78, 6, 6, '#6b4a2e'); }
    if (id === 'us') { ellipse(c, -5, -78, 13, 6, '#b8241b'); rect(c, 2, -80, 14, 3, '#b8241b'); for (let i = 0; i < 5; i++) ellipse(c, -12 + i * 6, -50 + (i % 2) * 3, 2, 2, '#5a3a20'); }
    if (id !== 'mirage') { ellipse(c, -6, -64, 4.5, 5, '#fff'); ellipse(c, 6, -64, 4.5, 5, '#fff'); ellipse(c, -5 + Math.sin(secs * 3), -63, 2, 2.2, '#1f1b16'); ellipse(c, 7 + Math.sin(secs * 3), -63, 2, 2.2, '#1f1b16'); }
    c.beginPath(); c.arc(0, -54, 7, .2, Math.PI - .2); c.strokeStyle = '#1f1b16'; c.lineWidth = 2; c.stroke();
    // the sign it holds depends on whose park this is, and how much malice is in the air
    const sign = g.home ? (g.malice >= 1 ? 'MALICE!' : 'GO DIRTBAGS') : (g.ireTotal >= 40 ? 'SHAME!' : `GO ${String(g.T.name).toUpperCase()}`);
    c.font = '700 9px "IBM Plex Sans Condensed", "IBM Plex Sans", sans-serif'; const sw = c.measureText(sign).width + 10;
    rect(c, 26, -70 - arm * 10, sw, 14, '#f4f2ec'); c.strokeStyle = '#1f1b16'; c.lineWidth = 1; c.strokeRect(26, -70 - arm * 10, sw, 14);
    c.fillStyle = g.home ? '#b8241b' : '#1f1b16'; c.fillText(sign, 31, -60 - arm * 10);
    c.restore();
  }
  // CAM 3: each park's outfield wall (height, color, ivy, ads) and its foul poles
  const WALLS = { home: ['#1d4a2c', 20, false], pilgrims: ['#2f5a3a', 12, true], lumberjacks: ['#5a3a20', 10, false], senators: ['#cfc6b2', 8, false], crabs: ['#1f4f5a', 10, false], mirage: ['#7a3a52', 16, false], gators: ['#2c4a2a', 10, true], monks: ['#3a3050', 12, false] };
  function parkWall(c, g) {
    const [col, h, ivy] = WALLS[g.home ? 'home' : g.T.id] || WALLS.home;
    c.strokeStyle = '#1f1b16'; c.lineWidth = h + 3; c.beginPath(); c.moveTo(-60, 150); c.quadraticCurveTo(480, 40, 1020, 150); c.stroke();
    c.strokeStyle = col; c.lineWidth = h; c.beginPath(); c.moveTo(-60, 150); c.quadraticCurveTo(480, 40, 1020, 150); c.stroke();
    const pt = q => { const a = 1 - q; return [a * a * -60 + 2 * a * q * 480 + q * q * 1020, a * a * 150 + 2 * a * q * 40 + q * q * 150]; };
    if (ivy) for (let i = 0; i < 160; i++) { const p = pt(i / 160); ellipse(c, p[0], p[1] + ((i * 7) % 5) - 2, 3, 2.4, i % 3 ? '#3f7d3a' : '#2f6a2c'); }
    else for (let i = 1; i < 6; i++) { const p = pt(i / 6); rect(c, p[0] - 20, p[1] - h / 2 + 1, 40, Math.max(4, h - 2), i % 2 ? '#f4f2ec' : '#e3ae2a'); }
    [[-2, 140], [962, 140]].forEach(([x, y]) => { line(c, x + 20, y, x + 20, y - 92, '#f2c34e', 3); });
  }

  // The ground for either camera: mowing stripes, the infield skin (the dirt arc behind the bases),
  // the grass infield, base paths, the dirt circles at the plate and mound, the chalk.
  const DIRT = '#b5814f', DIRT_EDGE = 'rgba(70,40,16,.28)';
  function polyW(c, cam, pts) { c.beginPath(); pts.forEach(([u, v], i) => { const q = proj(cam, u, v); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); c.closePath(); }
  const circleW = (cx, cv, r, n) => Array.from({ length: n || 40 }, (_, i) => { const a = i / (n || 40) * Math.PI * 2; return [cx + Math.cos(a) * r, cv + Math.sin(a) * r]; });
  function drawGround(c, cam, grassA, stripes) {
    const vmax = cam.toward ? cam.a - 60 : 420;
    if (stripes) { // mowing: alternate bands across the field, and a second set crossing them on the infield
      for (let i = 0; i < 40; i++) { const v0 = -60 + i * 14, v1 = v0 + 14; if (v0 > vmax) break; if (i % 2) continue; polyW(c, cam, [[-420, v0], [420, v0], [420, Math.min(v1, vmax)], [-420, Math.min(v1, vmax)]]); c.fillStyle = 'rgba(255,255,255,.045)'; c.fill(); }
    }
    // the skin: from home along the first-base line to the arc, around behind second, back along the third-base line
    const arc = []; for (let i = 0; i <= 48; i++) { const a = lerp(1.253, -1.253, i / 48); arc.push([95 * Math.sin(a), 60.5 + 95 * Math.cos(a)]); }
    polyW(c, cam, [[0, 0]].concat(arc)); c.fillStyle = DIRT; c.fill(); c.strokeStyle = DIRT_EDGE; c.lineWidth = 1.2; c.stroke();
    // the grass infield, inset from the base paths; base cutouts at first and third
    polyW(c, cam, [[0, 9], [57.6, 63.6], [0, 121.3], [-57.6, 63.6]]); c.fillStyle = grassA; c.fill(); c.strokeStyle = DIRT_EDGE; c.stroke();
    if (stripes) { c.save(); polyW(c, cam, [[0, 9], [57.6, 63.6], [0, 121.3], [-57.6, 63.6]]); c.clip(); for (let i = -6; i < 6; i++) { if (i % 2) continue; polyW(c, cam, [[i * 12, -10], [i * 12 + 12, -10], [i * 12 + 12, 140], [i * 12, 140]]); c.fillStyle = 'rgba(0,0,0,.035)'; c.fill(); } c.restore(); }
    [[63.6, 63.6], [-63.6, 63.6]].forEach(([u, v]) => { polyW(c, cam, circleW(u - Math.sign(u) * 2, v, 9)); c.fillStyle = DIRT; c.fill(); });
    // the plate circle and the mound
    polyW(c, cam, circleW(0, 0, 13)); c.fillStyle = DIRT; c.fill(); c.strokeStyle = DIRT_EDGE; c.stroke();
    polyW(c, cam, circleW(0, 59, 9)); c.fillStyle = '#ba8655'; c.fill(); c.stroke();
    polyW(c, cam, [[-1, 60.3], [1, 60.3], [1, 60.8], [-1, 60.8]]); c.fillStyle = '#f3ecd9'; c.fill(); // the rubber
    // chalk: foul lines, batter's boxes
    c.strokeStyle = 'rgba(255,255,255,.88)'; c.lineWidth = 2;
    [1, -1].forEach(sg => { const a0 = proj(cam, 0, 0), a1 = proj(cam, sg * vmax, vmax); c.beginPath(); c.moveTo(a0[0], a0[1]); c.lineTo(a1[0], a1[1]); c.stroke(); });
    c.lineWidth = 1.2; c.strokeStyle = 'rgba(255,255,255,.7)';
    [1, -1].forEach(sg => { polyW(c, cam, [[sg * 1.3, -2.6], [sg * 5.3, -2.6], [sg * 5.3, 3.4], [sg * 1.3, 3.4]]); c.stroke(); });
    // texture in the dirt
    c.save(); polyW(c, cam, [[0, 0]].concat(arc)); c.clip();
    for (let i = 0; i < 320; i++) { const u = ((i * 73) % 190) - 95, v = (i * 41) % 160; const q = proj(cam, u, v); c.fillStyle = i % 3 ? 'rgba(80,46,18,.10)' : 'rgba(255,240,215,.08)'; c.fillRect(q[0], q[1], 2, 1); }
    c.restore();
  }
  // a base bag (drawn a little larger than life so it reads), lit when a runner is on it
  function bag(c, cam, u, v, on) {
    const z = 1.9; polyW(c, cam, [[u - z, v], [u, v + z], [u + z, v], [u, v - z]]);
    c.fillStyle = on ? '#e3ae2a' : '#f6f1e2'; c.fill(); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1; c.stroke();
  }
  function plateW(c, cam) { polyW(c, cam, [[-1.1, .3], [1.1, .3], [1.1, -.8], [0, -1.8], [-1.1, -.8]]); c.fillStyle = '#f6f1e2'; c.fill(); }

  // CAM 3's infield never changes either: drawn once
  let HIGH_LAYER = null;
  function highGround() {
    const Ld = LAYER_DPR();
    if (HIGH_LAYER && HIGH_LAYER.d === Ld) return HIGH_LAYER.cv;
    const cv = document.createElement('canvas'); cv.width = W * Ld; cv.height = H * Ld;
    const c = cv.getContext('2d'); c.scale(Ld, Ld); drawGround(c, CAMS.high, '#2f7040', false);
    HIGH_LAYER = { cv, d: Ld }; return cv;
  }
  // The grass, dirt and chalk never change within a game, so they are drawn once
  // (per season look: spring is greener, September browner) and reused every frame.
  const LAYERS = {};
  function fieldLayer(S) {
    const look = (UW.ART && UW.ART.seasonPhase ? UW.ART.seasonPhase(S) : 'summer') + LAYER_DPR();
    if (LAYERS[look]) return LAYERS[look];
    const Ld = LAYER_DPR(), cv = document.createElement('canvas'); cv.width = W * Ld; cv.height = H * Ld;
    const c = cv.getContext('2d'); c.scale(Ld, Ld);
    const G = { spring: ['#35804a', '#235f36'], september: ['#4f6b37', '#3a5428'], offseason: ['#3f6648', '#2c4a35'] }[look.replace(/\d+$/, '')] || ['#2c6b3e', '#1e5530'];
    const grass = c.createLinearGradient(0, 150, 0, H); grass.addColorStop(0, G[0]); grass.addColorStop(1, G[1]);
    rect(c, 0, 152, W, H - 152, grass);
    drawGround(c, CAMS.cf, grass, true);
    return (LAYERS[look] = cv);
  }

  // ------------------------------------------------------------------ other cameras
  // CAM 3: high above home plate, for balls in play. This is the angle people know: home at the
  // bottom, first base on the right, runners going counterclockwise. It shows the actual play:
  // where the ball went (from the play-by-play), who fielded it, the throw, and every runner.
  const HB = [[480, 392], [612, 300], [480, 228], [348, 300], [480, 392]]; // home, 1st, 2nd, 3rd, home
  const HF = { P: [480, 303], '1B': [592, 276], '2B': [548, 240], SS: [412, 240], '3B': [368, 276], LF: [255, 176], CF: [480, 146], RF: [705, 176], C: [480, 404] };
  const SPOT = { P: [474, 304, 'P'], C: [458, 372, 'C'], FOUL: [650, 372, '1B'], '1B': [600, 286, '1B'], '2B': [540, 252, '2B'], SS: [418, 252, 'SS'], '3B': [362, 288, '3B'],
    LF: [262, 190, 'LF'], CF: [480, 160, 'CF'], RF: [698, 190, 'RF'], LFs: [312, 214, 'LF'], CFs: [480, 200, 'CF'], RFs: [648, 214, 'RF'],
    LL: [176, 214, 'LF'], RL: [784, 214, 'RF'], LCg: [360, 150, 'CF'], RCg: [600, 150, 'CF'], LW: [236, 132, 'LF'], CW: [480, 120, 'CF'], RW: [724, 132, 'RF'],
    HOLE: [326, 226, 'LF'], EYE: [640, 230, 'RF'] };
  const INFIELD = new Set(['P', 'C', 'FOUL', '1B', '2B', 'SS', '3B']);
  // Read a play-by-play line: what kind of ball in play, and where it went
  B.classify = text => {
    const s = String(text || '').replace(/<[^>]+>/g, ''), has = r => r.test(s);
    let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    let kind = null;
    if (has(/double play|fielder's choice/)) kind = 'DP';
    else if (has(/triple|slides into third/)) kind = '3B';
    else if (has(/doubles\b|a double\b|for two|into the gap|splits the outfielders/)) kind = '2B';
    else if (has(/singles|single\b|bloops|slaps|chops one over|flares|dunks|beats out|seeing-eye|through the hole/)) kind = '1B';
    else if (has(/grounds|grounder|chops one to|bounces out|rolls over|is thrown out/)) kind = 'GB';
    else if (has(/lines out|scorches a liner/)) kind = 'LO';
    else if (has(/flies|fly\b|pops|skies/)) kind = 'FB';
    if (!kind) return null;
    let at;
    if (kind === 'GB' || kind === 'DP') at = has(/pitcher|mound/) ? 'P' : has(/to first/) ? '1B' : has(/to second/) ? '2B' : has(/to third/) ? '3B' : 'SS';
    else if (kind === 'LO') at = has(/second/) ? '2B' : has(/third/) ? '3B' : has(/center/) ? 'CF' : 'SS';
    else if (kind === 'FB') at = has(/foul/) ? 'FOUL' : has(/catcher/) ? 'C' : has(/warning/) ? 'CW' : has(/shallow left/) ? 'LFs' : has(/left/) ? 'LF' : has(/right/) ? 'RF' : 'CF';
    else if (kind === '1B') at = has(/to left/) ? 'LF' : has(/front of the right/) ? 'RFs' : has(/to right/) ? 'RF' : has(/shallow center|over the mound/) ? 'CFs' : has(/through the hole/) ? 'HOLE' : has(/seeing-eye/) ? 'EYE' : has(/down the line/) ? (h % 2 ? 'LL' : 'RL') : has(/slow roller/) ? '3B' : 'CF';
    else if (kind === '2B') at = has(/gap|splits/) ? (h % 2 ? 'LCg' : 'RCg') : has(/third baseman/) ? 'LL' : has(/down the line|corner/) ? (h % 2 ? 'LL' : 'RL') : has(/wall/) ? (h % 2 ? 'LW' : 'RW') : 'RCg';
    else at = h % 2 ? 'RL' : 'LCg';
    return { kind, at, moveUp: has(/runners move up/), fc: has(/fielder's choice/) };
  };
  // When each thing happens in a play (ms from the cut to CAM 3). The drawing, the umpires and
  // the sounds all read this, so they agree. Runner speed comes from each player's speed rating.
  const pace = v => 880 * (1.15 - clamp(v > 1 ? v : 50, 20, 99) / 100 * .3);
  function timeline(play) {
    const kind = play.kind, hit = kind === '1B' || kind === '2B' || kind === '3B';
    const ground = kind === 'GB' || kind === 'DP' || (hit && (INFIELD.has(play.at) || play.at === 'HOLE' || play.at === 'EYE'));
    const isOut = kind === 'GB' || kind === 'DP' || kind === 'FB' || kind === 'LO';
    const Tb = kind === 'LO' ? 330 : kind === 'FB' ? (INFIELD.has(play.at) ? 950 : 1150) : ground ? (INFIELD.has(play.at) ? 560 : 760) : 820;
    const throwT = Tb + 140, throwMs = 360, two = kind === 'DP' && !play.fc;
    const callT = throwT + throwMs + (two ? throwMs + 160 : 0); // the ball reaches the bag that ends the play
    const batOut = (kind === 'GB' || two) && ground;
    const batPace = batOut ? Math.max(pace(play.speed), callT + 110 - 40) : pace(play.speed); // on a ground out he's a step late
    const homeAt = play.close ? 120 + 2 * pace(play.bases && play.bases[1]) : 0;
    const throwHome = play.close ? { at: Tb + 380, dur: Math.max(480, homeAt + 90 - (Tb + 380)) } : null;
    const infieldHit = hit && INFIELD.has(play.at);
    return { kind, hit, ground, isOut, Tb, throwT, throwMs, two, callT, batPace, homeAt, throwHome, infieldHit, firstAt: 40 + batPace };
  }
  // how long CAM 3 stays on each kind of play (ms, from the cut)
  const PLAY_MS = { '1B': 1900, '2B': 2500, '3B': 3100, GB: 1750, DP: 2050, FB: 1900, LO: 1150 };
  B.playMs = (kind, close) => (PLAY_MS[kind] || 1600) + CUT + (close ? 900 : 0);
  const CUT = 620; // contact at 360; the ball leaves the frame in the center-field shot, then the cut
  // a point along the base paths, from base `from` (0 = home) going `n` bases, k in 0..1
  function pathAt(from, n, k) {
    const d = clamp(k, 0, 1) * n, seg = Math.min(from + n - 1, from + Math.floor(d)), q = d - (seg - from);
    const a = HB[Math.min(seg, 4)], b = HB[Math.min(seg + 1, 4)];
    return n <= 0 ? HB[from].concat([0, 0]) : [lerp(a[0], b[0], q), lerp(a[1], b[1], q), b[0] - a[0], b[1] - a[1]];
  }
  const depth = y => .5 + clamp((y - 120) / 280, 0, 1) * .3;
  function drawHigh(c, g, t, cam, K) {
    if (!cam.zoom) return drawHighScene(c, g, t, cam, K);
    const [zx, zy, z] = cam.zoom, k = ease(clamp((t - cam.t) / 900, 0, 1)), zz = 1 + (z - 1) * k;
    c.save(); c.translate(lerp(480, zx, k), lerp(200, zy, k)); c.scale(zz, zz); c.translate(-lerp(480, zx, k), -lerp(200, zy, k));
    drawHighScene(c, g, t, cam, K);
    c.restore();
  }
  const SHIFTX = { SS: 30, '2B': 44, '3B': 14, '1B': 10 };
  function drawHighScene(c, g, t, cam, K) {
    const ms = (cam.offset || 0) + (t - cam.t) * (cam.slow || 1), secs = t / 1000 * (cam.slow || 1), rmH = rm();
    const night = g.weather !== 'sun';
    rect(c, -300, 0, W + 600, H + 200, '#2a6239'); // foul ground under everything (a zoomed replay sees past the fair lines)
    rect(c, 0, 0, W, 70, night ? '#141a2c' : '#86b9e0');
    c.fillStyle = night ? '#2b2433' : '#5b4c44'; c.beginPath(); c.moveTo(0, 150); c.quadraticCurveTo(480, 30, W, 150); c.lineTo(W, 60); c.quadraticCurveTo(480, -40, 0, 60); c.fill();
    for (let i = 0; i < 520; i++) { const q = i / 520, xx = q * W, yy = 60 + Math.pow((q - .5) * 2, 2) * 80 - 4 + (i % 7) * 9 - (1 - Math.pow((q - .5) * 2, 2)) * 70; c.fillStyle = ['#e9dcc0', '#b8241b', '#e3ae2a', '#7c6c8f'][i % 4]; c.fillRect(xx, yy + 30, 2.4, 2.4); }
    c.fillStyle = '#2c6b3e'; c.beginPath(); c.moveTo(480, 470); c.lineTo(-60, 150); c.quadraticCurveTo(480, 40, 1020, 150); c.closePath(); c.fill();
    parkWall(c, g);
    c.globalAlpha = .07; for (let i = 0; i < 10; i++) { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(480, 470); c.lineTo(-60 + i * 108, 150); c.lineTo(-6 + i * 108, 150); c.fill(); } c.globalAlpha = 1;
    // the infield, in true perspective from up here
    c.drawImage(highGround(), 0, 0, W, H);
    [WB.first, WB.second, WB.third].forEach(([u, v]) => bag(c, CAMS.high, u, v, false)); plateW(c, CAMS.high);
    const play = cam.play || { kind: '1B', at: 'CF', bases: [0, 0, 0] };
    const spot = SPOT[play.at] || SPOT.CF, who = spot[2], kind = play.kind;
    const TL = timeline(play), { hit, ground, Tb, isOut, throwT, throwMs } = TL;
    const kb = clamp(ms / Tb, 0, 1);
    // fielders: everyone at their spot; the one with the play goes to the ball; the shortstop or
    // second baseman covers second on a double play; the first baseman takes the throw
    const cover = kind === 'DP' ? (who === '2B' ? 'SS' : '2B') : null;
    Object.keys(HF).forEach(pos => {
      if (pos === 'C' && who !== 'C' && !play.close) return; // behind the camera unless there's a play at the plate
      const H0 = [HF[pos][0] + (SHIFTX[pos] || 0) * (play.shift || 0), HF[pos][1]];
      let [x, y] = H0, pose = 'stand', o = {};
      if (pos === who) {
        const reach = isOut ? 1 : .8, kf = ease(clamp(ms / (Tb + (hit && !INFIELD.has(play.at) ? 260 : 0)), 0, 1));
        const sx = spot[0], sy = spot[1] - 6;
        x = lerp(H0[0], lerp(H0[0], sx, reach), kf); y = lerp(H0[1], lerp(H0[1], sy, reach), kf);
        pose = kf < 1 ? 'run' : 'stand';
        if (kind === 'LO' && pos !== 'CF' && ms < Tb + 200 && ms > Tb - 120) pose = 'slide';
        if (pose === 'run') o = runFacing(sx - H0[0], sy - H0[1]);
        if (play.close && ms > TL.throwHome.at - 50 && ms < TL.throwHome.at + 180) pose = 'throw';
        if (ground && isOut && ms > throwT - 60 && ms < throwT + 200) pose = 'throw';
      } else if (pos === cover) { const kc = ease(clamp(ms / Tb, 0, 1)); x = lerp(x, HB[2][0] + 8, kc); y = lerp(y, HB[2][1] - 2, kc); pose = kc < 1 ? 'run' : 'stand'; if (kc < 1) o = runFacing(HB[2][0] - H0[0], HB[2][1] - H0[1]); }
      else if (pos === '1B' && (ground || kind === 'DP')) { const kc = ease(clamp(ms / Tb, 0, 1)); x = lerp(x, HB[1][0] - 6, kc); y = lerp(y, HB[1][1] - 6, kc); pose = kc < 1 ? 'run' : 'stand'; if (kc < 1) o = runFacing(HB[1][0] - H0[0], HB[1][1] - H0[1]); }
      else if (ms < Tb && !INFIELD.has(pos)) pose = 'stand';
      player(c, x, y, depth(y), K.field.jersey, pose, secs, Object.assign({ cap: K.field.cap, trim: K.field.trim, stripes: K.field.stripes, glove: 'L', shadows: [0], skinKey: pos + K.field.jersey }, o));
    });
    // runners. Hits: the batter takes his bases, runners ahead of him move up; ground outs: forced
    // runners move up; fly outs: everyone holds
    const adv = { '1B': 1, '2B': 2, '3B': 3 }[kind] || 0;
    const runners = [];
    (play.bases || []).forEach((on, i) => {
      if (!on) return;
      const base = i + 1;
      const n = hit ? Math.min(4 - base, kind === '1B' ? (base === 1 ? 1 : 2) : kind === '2B' ? (base === 1 ? 2 : 4 - base) : 4 - base)
        : (kind === 'DP' && base === 1) || (play.moveUp && (kind === 'GB' || kind === 'DP')) ? 1 : 0;
      runners.push({ from: base, n, out: kind === 'DP' && base === 1, pace: pace(on) });
    });
    runners.push({ from: 0, n: hit ? adv : 1, batter: true, stopAt: hit ? 1 : kind === 'GB' || kind === 'DP' ? 1 : .35, pace: TL.batPace });
    // the umpires: at first, at second, and behind the plate on a play there
    const ump = (ux, uy, pose, k0) => player(c, ux, uy, depth(uy), '#22262b', pose, k0, { cap: '#111', trim: '#22262b', pants: '#5b5f66', plain: true, shadows: [0] });
    const firstCall = ground && isOut && !play.fc ? TL.callT : TL.infieldHit ? TL.firstAt + 30 : -1;
    ump(652, 284, firstCall > 0 && ms > firstCall ? (TL.infieldHit ? 'safe' : 'thumb') : 'stand', firstCall > 0 ? (ms - firstCall) / 400 : 0);
    const secondCall = kind === 'DP' ? throwT + throwMs : -1;
    ump(528, 212, secondCall > 0 && ms > secondCall ? 'thumb' : 'stand', secondCall > 0 ? (ms - secondCall) / 400 : 0);
    if (play.close) ump(430, 400, ms > TL.homeAt + 40 ? 'safe' : 'stand', (ms - TL.homeAt - 40) / 300);
    runners.forEach(R => {
      const total = Math.max(1, R.n) * R.pace, k = clamp((ms - (R.batter ? 40 : 120)) / total, 0, R.stopAt || 1);
      const p = R.n ? pathAt(R.from, R.n, k) : HB[R.from].concat([0, 0]);
      const lead = R.n ? 0 : 14; // holding: a short lead
      const moving = R.n && k > 0 && k < (R.stopAt || 1);
      const sliding = play.close && R.from === 2 && k > .9 && k < 1;
      const x = p[0] - (R.from && !R.n ? lead * Math.sign(HB[R.from + 1][0] - HB[R.from][0] || 1) * -1 : 0), y = p[1];
      player(c, x, y - 2, depth(y) + .04, K.bat.jersey, sliding ? 'slide' : moving ? 'run' : 'stand', secs * 1.2, Object.assign({ cap: K.bat.cap, trim: K.bat.trim, stripes: K.bat.stripes, shadows: [0], skinKey: 'r' + R.from + (R.batter ? 'b' : '') }, moving ? runFacing(p[2], p[3]) : {}));
    });
    // the ball: off the bat, to the fielder, then thrown (to first, or second-to-first, or back in)
    let bx, by, lift = 0;
    const sx = spot[0], sy = spot[1];
    if (ms < Tb) {
      const peak = kind === 'FB' ? (INFIELD.has(play.at) ? 150 : 120) : kind === 'LO' ? 16 : ground ? 0 : 60;
      bx = lerp(480, sx, kb); by = lerp(386, sy, kb); lift = Math.sin(kb * Math.PI) * peak;
      if (ground && !rmH) by += Math.abs(Math.sin(kb * 9)) * -4; // bouncing
    } else {
      const toSecond = [sx, sy, HB[2][0], HB[2][1], throwT];
      const legs = ground && isOut ? (kind === 'DP' ? (play.fc ? [toSecond] : [toSecond, [HB[2][0], HB[2][1], HB[1][0], HB[1][1], throwT + throwMs + 160]]) : [[sx, sy, HB[1][0], HB[1][1], throwT]])
        : play.close ? [[sx, sy, HB[4][0] + 6, HB[4][1] - 6, TL.throwHome.at, TL.throwHome.dur]] : hit ? [[sx, sy, 480, 262, Tb + 380]] : [];
      bx = sx; by = sy - 10;
      legs.forEach(([x1, y1, x2, y2, at, dur]) => {
        if (ms >= at) { const q = clamp((ms - at) / (dur || throwMs), 0, 1); bx = lerp(x1, x2, q); by = lerp(y1, y2, q) - 10; lift = Math.sin(q * Math.PI) * 14; }
      });
    }
    ellipse(c, bx, by + (lift ? 10 : 2), 3.5, 1.6, 'rgba(0,0,0,.3)');
    ellipse(c, bx, by - lift, 3.2 + lift / 60, 3.2 + lift / 60, '#fff');
    if (!ground && !isOut && ms > Tb - 40 && ms < Tb + 500) for (let i = 0; i < 3; i++) ellipse(c, sx + Math.sin(i * 2 + secs) * 10, sy + 2, 10 - i * 2, 3, 'rgba(190,150,105,.35)');
    // the call at the plate: the runner beats the throw
    if (play.close && ms > TL.homeAt + 40 && ms < TL.homeAt + 900) {
      c.font = '800 15px "IBM Plex Sans Condensed", sans-serif'; rect(c, HB[4][0] - 96, HB[4][1] - 74, 50, 20, 'rgba(12,20,14,.8)');
      c.fillStyle = '#ffd36b'; c.fillText('SAFE!', HB[4][0] - 90, HB[4][1] - 59);
    }
    // the call: at first, or at second on a fielder's choice
    const two = TL.two, callAt = play.fc ? HB[2] : HB[1], callT = TL.callT;
    if (ground && isOut && ms > callT && ms < callT + 900) {
      c.font = '800 15px "IBM Plex Sans Condensed", sans-serif'; rect(c, callAt[0] + 18, callAt[1] - 66, two ? 62 : 40, 20, 'rgba(12,20,14,.8)');
      c.fillStyle = '#f6f1de'; c.fillText(two ? 'TWO!' : 'OUT', callAt[0] + 24, callAt[1] - 51);
    }
  }
  // the blimp: straight down on the whole ballpark, turning slowly
  function drawBlimp(c, g, t) {
    const secs = t / 1000, night = g.weather !== 'sun', rmB = rm();
    rect(c, 0, 0, W, H, night ? '#0b0f1a' : '#55714a');
    for (let i = 0; i < 160; i++) { const x = (i * 131) % W, y = (i * 71) % H; rect(c, x, y, 10 + (i % 4) * 6, 8 + (i % 3) * 5, night ? (i % 5 ? '#1c2233' : '#e9d98a') : (i % 3 ? '#7d8e9c' : '#a7b4a0')); }
    c.save(); c.translate(W / 2, H / 2); c.rotate(rmB ? .3 : secs * .06);
    ellipse(c, 0, 0, 190, 170, '#3a3236');
    for (let i = 0; i < 300; i++) { const a = i / 300 * Math.PI * 2, r = 150 + (i % 5) * 7; ellipse(c, Math.cos(a) * r, Math.sin(a) * r * .9, 2, 2, ['#e9dcc0', '#b8241b', '#e3ae2a', '#7c6c8f'][i % 4]); }
    ellipse(c, 0, 0, 140, 125, '#2c6b3e');
    c.rotate(Math.PI / 4); rect(c, -42, -42, 84, 84, '#b07a4a'); rect(c, -32, -32, 64, 64, '#2c6b3e');
    [[-42, -42], [42, -42], [42, 42], [-42, 42]].forEach(([x, y]) => rect(c, x - 3, y - 3, 6, 6, '#f3ecd9'));
    ellipse(c, 0, 0, 8, 8, '#b07a4a');
    c.restore();
    if (night) { const gl = c.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, 260); gl.addColorStop(0, 'rgba(255,246,208,.18)'); gl.addColorStop(1, 'rgba(255,246,208,0)'); c.fillStyle = gl; c.fillRect(0, 0, W, H); }
  }
  // CAM 5: your dugout, enjoying itself
  function drawDugout(c, g, t, K) {
    const secs = t / 1000;
    rect(c, 0, 0, W, H, '#3d3a36');
    for (let i = 0; i < 12; i++) rect(c, 0, i * 30, W, 1, 'rgba(0,0,0,.25)');
    for (let i = 0; i < 9; i++) { rect(c, 70 + i * 92, 60, 70, 60, '#2a2724'); ellipse(c, 105 + i * 92, 108, 20, 12, i % 3 ? K.bat.cap : '#1f1b16'); }
    rect(c, 0, 300, W, 100, '#57493c'); rect(c, 0, 292, W, 12, '#6e5a46');
    ['cheer', 'argue', 'cheer', 'stand', 'cheer', 'argue'].forEach((p, i) => player(c, 130 + i * 140, 300, 1.35, K.bat.jersey, p, secs * 1.2 + i, { cap: K.bat.cap, trim: K.bat.trim, stripes: K.bat.stripes, shadows: [0] }));
    rect(c, 0, 330, W, 70, '#2a2420');
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.moveTo(0, 0); c.lineTo(W, 0); c.lineTo(W, 40); c.lineTo(0, 70); c.fill();
  }

  // Each park has its own color grade; day games warm toward golden hour
  const GRADE = { mirage: 'rgba(255,160,80,.10)', pilgrims: 'rgba(110,140,190,.12)', gators: 'rgba(90,140,50,.12)', crabs: 'rgba(70,160,170,.08)', lumberjacks: 'rgba(170,110,60,.08)', senators: 'rgba(235,225,190,.08)', monks: 'rgba(140,110,200,.09)' };
  function grade(c, g, tense, night) {
    const park = g.home ? null : g.T.id;
    if (park && GRADE[park]) rect(c, 0, 0, W, H, GRADE[park]);
    if (!night && !tense) { const dusk = clamp((g.inning - 4) / 6, 0, 1); if (dusk > 0) rect(c, 0, 0, W, H, `rgba(255,170,80,${.12 * dusk})`); }
    if (park === 'mirage' && !night && !rm()) { c.globalAlpha = .06; for (let i = 0; i < 6; i++) rect(c, 0, 140 + i * 6 + Math.sin(now() / 300 + i) * 2, W, 2, '#fff'); c.globalAlpha = 1; } // heat haze
  }

  // ------------------------------------------------------------------ the overlay audit (tools/motion.js)
  // With UW.BCAST.audit on, every text draw is recorded with its overlay group; text
  // that leaves the canvas or overlaps another overlay's text is logged in UW.BCAST.issues.
  B.audit = false; B.issues = {};
  let BOXES = null, GRP = 'scene', rawFill = null, rawStroke = null;
  const grp = name => { GRP = name; };
  function auditBegin(c) {
    BOXES = []; rawFill = c.fillText; rawStroke = c.strokeText;
    const rec = (text, x, y) => {
      const m = c.getTransform(), w = c.measureText(text).width, px = parseFloat((c.font.match(/(\d+(?:\.\d+)?)px/) || [0, 12])[1]);
      const al = c.textAlign === 'center' ? -w / 2 : c.textAlign === 'right' || c.textAlign === 'end' ? -w : 0;
      const p1 = m.transformPoint(new DOMPoint(x + al, y - px * .8)), p2 = m.transformPoint(new DOMPoint(x + al + w, y + px * .2));
      BOXES.push({ g: GRP, text: String(text), x1: Math.min(p1.x, p2.x) / DPR, y1: Math.min(p1.y, p2.y) / DPR, x2: Math.max(p1.x, p2.x) / DPR, y2: Math.max(p1.y, p2.y) / DPR });
    };
    c.fillText = function (t, x, y) { rec(t, x, y); return rawFill.apply(this, arguments); };
    c.strokeText = function (t, x, y) { return rawStroke.apply(this, arguments); };
  }
  const SOLO = new Set(['tape', 'freeze', 'wipe', 'scene', 'anim']); // full-frame takeovers and the scene itself are allowed to cover things
  function auditEnd(c) {
    c.fillText = rawFill; c.strokeText = rawStroke;
    const note = (k, v) => { if (!B.issues[k]) B.issues[k] = v; };
    BOXES.forEach(b => { if (b.g !== 'scene' && b.g !== 'anim' && (b.x1 < -1 || b.x2 > GW + 1 || b.y1 < -1 || b.y2 > GH + 1)) note(`out:${b.g}:${b.text}`, `"${b.text}" (${b.g}) runs off the canvas`); });
    for (let i = 0; i < BOXES.length; i++) for (let j = i + 1; j < BOXES.length; j++) {
      const a = BOXES[i], b2 = BOXES[j];
      if (a.g === b2.g || SOLO.has(a.g) || SOLO.has(b2.g)) continue;
      if (a.x1 < b2.x2 && b2.x1 < a.x2 && a.y1 < b2.y2 && b2.y1 < a.y2) note(`ov:${[a.g, b2.g].sort().join('×')}`, `${a.g} "${a.text}" overlaps ${b2.g} "${b2.text}"`);
    }
    BOXES = null;
  }

  // The crowd: ten rows of seats, fans with heads and shoulders, caps, empty seats
  const SKIN = ['#f1c9a5', '#e0ac82', '#c68b5f', '#9c6b43', '#6e4a2f'];
  function crowd(c, occ, SHIRT, night, teamColor, sway, dyOf, standing) {
    for (let r = 0; r < 10; r++) {
      const y = 70 + r * 8, sc = .8 + r * .045, step = 10.5 * sc;
      rect(c, 0, y + 5 * sc, W, 1.5, night ? 'rgba(0,0,0,.35)' : 'rgba(0,0,0,.18)');
      for (let x = (r % 2) * step / 2; x < W; x += step) {
        const i = r * 200 + Math.round(x / step), h = (i * 2654435761) >>> 0;
        const fx = (x + sway + W) % W;
        if ((h % 1000) / 1000 > occ) { rect(c, fx - 2 * sc, y + 1 * sc, 4 * sc, 3 * sc, night ? '#3b3046' : '#6b5a50'); continue; }
        const dy = dyOf ? dyOf(x, i) : 0, shirt = SHIRT[h % SHIRT.length];
        rect(c, fx - 2.8 * sc, y + dy + 1.5 * sc, 5.6 * sc, 3.6 * sc, shirt);
        ellipse(c, fx, y + dy, 1.9 * sc, 2.1 * sc, SKIN[(h >>> 8) % SKIN.length]);
        if ((h >>> 12) % 4 === 0) { c.fillStyle = (h >>> 14) % 2 ? '#b8241b' : (teamColor || '#25508f'); c.fillRect(fx - 2 * sc, y + dy - 2.2 * sc, 4 * sc, 1.4 * sc); }
        if (standing && h % 2 === 0) { c.fillStyle = shirt; c.fillRect(fx - 3.4 * sc, y + dy - 3 * sc, 1, 4 * sc); c.fillRect(fx + 2.6 * sc, y + dy - 3 * sc, 1, 4 * sc); }
      }
    }
  }
  const CROWDS = {};
  function crowdLayer(occ, SHIRT, night, teamColor) {
    const key = `${Math.round(occ * 20)}|${night ? 1 : 0}|${teamColor}|${LAYER_DPR()}`;
    if (CROWDS[key]) return CROWDS[key];
    const Lc = LAYER_DPR(), cv = document.createElement('canvas'); cv.width = W * Lc; cv.height = 160 * Lc;
    const cx = cv.getContext('2d'); cx.scale(Lc, Lc);
    crowd(cx, Math.round(occ * 20) / 20, SHIRT, night, teamColor, 0, null, false);
    const keys = Object.keys(CROWDS); if (keys.length > 8) delete CROWDS[keys[0]];
    return (CROWDS[key] = cv);
  }

  function clouds(c, secs, night, tense) {
    const col = tense ? 'rgba(60,40,48,.55)' : night ? 'rgba(80,90,120,.25)' : 'rgba(255,255,255,.55)';
    for (let i = 0; i < 5; i++) {
      const x = ((i * 233 + (rm() ? 0 : secs * (5 + i))) % (W + 240)) - 120, y = 14 + (i * 17) % 34;
      ellipse(c, x, y, 46, 10, col); ellipse(c, x + 26, y - 6, 30, 10, col); ellipse(c, x - 24, y - 3, 24, 8, col);
    }
  }

  // The path a home-run hitter takes around the bases (scene space)
  // home → first (left) → second (near camera) → third (right) → home
  const TROT = [[4, -2], WB.first, WB.second, WB.third, [4, -2]].map(([u, v]) => at(u, v));
  function trotPos(k) {
    const seg = Math.min(3, Math.floor(k * 4)), q = k * 4 - seg, a = TROT[seg], b = TROT[seg + 1];
    return [lerp(a[0], b[0], q), lerp(a[1], b[1], q), lerp(a[2], b[2], q), b[0] - a[0], b[1] - a[1]];
  }
  // A runner faces where he's going: his back going away from the camera, his front coming
  // toward it, and side-on with a forward lean running across the screen.
  function runFacing(dx, dy) {
    const away = dy < -25 && Math.abs(dy) > Math.abs(dx) * .9, toward = dy > 25 && Math.abs(dy) > Math.abs(dx) * .9;
    return { back: away, flip: dx < 0, profile: !away && !toward, jog: away || toward, lean: Math.sign(dx || 1) * (away || toward ? .06 : .2) };
  }
  const hrPath = q => [lerp(P.plate[0], 140, q), lerp(P.plate[1] - 30, -30, q) - Math.sin(q * Math.PI) * 120];

  // ------------------------------------------------------------------ the frame
  function draw(force) {
    const st = state; if (!st) return;
    if (B.photo.on && !force) return; // the frame is held
    const g = st.getG && st.getG();
    if (!g) return;
    const c = st.ctx, t = now(), secs = (t - st.t0) / 1000, rmNow = rm();
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    // hit-stop: hold the contact frame for a beat
    if (st.stop && !rmNow && t >= st.stop.at && t < st.stop.at + st.stop.dur) { if (st.stop.drawn) return; st.stop.drawn = true; }
    const weBat = g.home ? !g.top : g.top;
    const night = g.weather !== 'sun';
    const tense = g.S && g.S.phase === 'playoffs' && g.inning >= 7 && Math.abs(g.score.us - g.score.them) <= 2;
    const ourK = kit('us', g.home), theirK = kit(g.T.id, !g.home, g.T.color);
    const batK = weBat ? ourK : theirK, fieldK = weBat ? theirK : ourK;
    PATCH = (g.S.season || 1) >= 2 ? { jersey: ourK.jersey, trim: ourK.trim } : null;
    // light: the sun (upper right) casts shadows down-left; two light towers cast two at night
    LIGHT = g.weather === 'sun' ? { shadows: [-1], rim: false } : g.weather === 'rain' ? { shadows: [0], rim: false } : { shadows: [-.7, .7], rim: true };
    if (B.audit) auditBegin(c);
    c.save();
    c.translate(-cropX, 0);
    if (B.photo.on) { const Z = B.photo; c.translate(W / 2 + Z.dx, H / 2 + Z.dy); c.scale(Z.zoom, Z.zoom); c.translate(-W / 2, -H / 2); }
    if (st.cam && t >= st.cam.until && st.camNext) { st.cam = st.camNext; st.camNext = null; }
    if (!st.cam || st.cam.kind !== 'high') st.lastBat = batterNow(g);
    // another camera has the shot
    if (st.cam && t >= st.cam.t && t < st.cam.until) {
      const cam = st.cam;
      grp('scene');
      if (cam.kind === 'high') drawHigh(c, g, t, cam, { field: fieldK, bat: batK });
      else if (cam.kind === 'blimp') drawBlimp(c, g, t);
      else if (cam.kind === 'dugout') drawDugout(c, g, t, { bat: ourK });
      grade(c, g, tense, night);
      c.restore();
      if (portrait) { rect(c, 0, H, GW, GH - H, '#0c1410'); rect(c, 0, H, GW, 3, '#b8241b'); }
      grp('cam');
      const label = cam.replay ? 'REPLAY · THE TURN AT SECOND' : { high: 'CAM 3 · HIGH HOME', blimp: 'THE BLIMP', dugout: cam.label || 'CAM 5 · DUGOUT' }[cam.kind];
      c.font = '700 11px "IBM Plex Sans", sans-serif'; const lw = c.measureText(label).width;
      const ly = portrait ? H - 30 : st.card && t < st.card.until ? 174 : 70; // below the ace card when it's up
      rect(c, GW - lw - 30, ly, lw + 16, 20, 'rgba(12,20,14,.85)'); c.fillStyle = '#f6f1de'; c.fillText(label, GW - lw - 22, ly + 14);
      graphics(c, g, t);
      if (B.audit) auditEnd(c);
      return;
    }
    if (st.cam && t >= st.cam.until) st.cam = null;
    grp('scene');
    // camera shake
    if (t - st.shakeT < 700 && !rmNow) { const k = 1 - (t - st.shakeT) / 700; c.translate((Math.random() - .5) * 14 * k, (Math.random() - .5) * 10 * k); }
    // camera push-in on a home run swing
    if (st.hitKind === 'hr' && st.stop && !rmNow) {
      const k = (t - (st.stop.at - 140)) / 760;
      if (k > 0 && k < 1) { const z = 1 + .1 * Math.sin(k * Math.PI); c.translate(P.plate[0], P.plate[1] - 20); c.scale(z, z); c.translate(-P.plate[0], -(P.plate[1] - 20)); }
    }
    // sky
    const sky = c.createLinearGradient(0, 0, 0, 120);
    if (g.weather === 'rain') { sky.addColorStop(0, '#3f474f'); sky.addColorStop(1, '#6c757d'); }
    else if (tense) { sky.addColorStop(0, '#1a0f1c'); sky.addColorStop(.6, '#4a1f2a'); sky.addColorStop(1, '#a8452c'); }
    else if (night) { sky.addColorStop(0, '#0d1220'); sky.addColorStop(1, '#2a2340'); }
    else {
      const dusk = clamp((g.inning - 4) / 6, 0, 1);
      const mix = (a, b) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const A = p(a), Bc = p(b); return `rgb(${A.map((v, i) => Math.round(v + (Bc[i] - v) * dusk)).join(',')})`; };
      sky.addColorStop(0, mix('#6fb2e6', '#4f6fa8')); sky.addColorStop(1, mix('#cde7f6', '#f6c48a'));
    }
    rect(c, -20, -20, W + 40, 140, sky);
    clouds(c, secs, night, tense);
    if (tense && !rmNow && g.weather === 'rain' && Math.sin(secs * 1.7) > .995) rect(c, 0, 0, W, 120, 'rgba(255,255,255,.5)');
    // fireworks behind the skyline after a home run for the home side
    st.fireworks = st.fireworks.filter(f => t < f.at + 1400);
    st.fireworks.forEach(f => {
      if (t < f.at) return;
      const k = (t - f.at) / 1400;
      for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, r = 46 * ease(Math.min(1, k * 1.6)); ellipse(c, f.x + Math.cos(a) * r, f.y + Math.sin(a) * r + k * k * 18, 2.2 * (1 - k) + .4, 2.2 * (1 - k) + .4, f.c); }
      if (k < .15) ellipse(c, f.x, f.y, 26, 26, 'rgba(255,246,208,.25)');
    });
    // the skyline is drawn once per park, softened, with haze toward the horizon
    c.drawImage(skylineLayer(g.home ? 'home' : (g.T.id || 'home'), night || g.weather === 'rain'), (rmNow ? 0 : Math.sin(secs * .18) * 7) - 20, 0, W + 40, 70);
    const haze = c.createLinearGradient(0, 20, 0, 70); haze.addColorStop(0, 'rgba(255,255,255,0)'); haze.addColorStop(1, night ? 'rgba(90,90,130,.18)' : 'rgba(230,238,245,.28)');
    c.fillStyle = haze; c.fillRect(0, 20, W, 50);
    videoBoard(c, g, st, t, night);
    // light towers
    if (night) [[120, 18], [840, 18]].forEach(([x, y], ti) => {
      rect(c, x - 2, y + 10, 4, 100, '#141019');
      rect(c, x - 26, y, 52, 16, '#141019');
      for (let i = 0; i < 8; i++) {
        const flick = !rmNow && ti === 1 && i === 5 && Math.sin(secs * 23) > .7 ? .35 : 1; // one tired bulb
        ellipse(c, x - 20 + (i % 4) * 13, y + 4 + Math.floor(i / 4) * 8, 3.2, 3.2, `rgba(255,246,208,${flick})`);
      }
      const gl = c.createRadialGradient(x, y + 8, 4, x, y + 8, 120); gl.addColorStop(0, 'rgba(255,246,208,.35)'); gl.addColorStop(1, 'rgba(255,246,208,0)');
      c.fillStyle = gl; c.fillRect(x - 120, y - 112, 240, 240);
      // light beams down onto the field
      c.fillStyle = 'rgba(255,246,208,.05)'; c.beginPath(); c.moveTo(x - 20, y + 10); c.lineTo(x + 20, y + 10); c.lineTo(480 + (x < 480 ? -60 : 60), 300); c.lineTo(480 + (x < 480 ? -260 : 260), 300); c.fill();
      for (let m = 0; m < 6; m++) ellipse(c, x + Math.sin(secs * 3 + m * 2) * 18, y + 8 + Math.cos(secs * 4 + m) * 10, 1.2, 1.2, 'rgba(255,255,230,.8)');
    });
    // stands + crowd
    rect(c, 0, 60, W, 92, night ? '#2b2433' : '#5b4c44');
    rect(c, 0, 146, W, 8, '#1d4a2c');
    // fill the house from the fan base, and empty seats on a losing streak
    const res = (g.S.results || []).slice(-6); let streak = 0; for (let i = res.length - 1; i >= 0 && !res[i].win; i--) streak++;
    const fanBase = ((g.S.fans || {}).faithful || 10) + ((g.S.fans || {}).trad || 50);
    const occ = clamp(.45 + fanBase / 160 - streak * .08 + (g.S.phase === 'playoffs' ? .4 : 0), .3, 1);
    const rally = g.rally || g.tilt >= 70;
    const waveX = ((secs * 260) % (W + 300)) - 150;
    const hrNow = st.hitKind === 'hr' && st.hitT && t - st.hitT < 3500;
    const standing = (hrNow && st.trot && st.trot.ours === g.home) || (st.brawl && t < st.brawl.until);
    const waving = rally || g.score.us - g.score.them >= 3 || hrNow;
    const SHIRT = ['#e9dcc0', '#b8241b', '#e3ae2a', '#7c6c8f', '#c9b48c', g.T.color || '#25508f', '#f4f2ec'];
    const sway = rmNow ? 0 : Math.sin(secs * .18) * 3;
    if ((!waving && !standing && !rally) || lo()) {
      // a still crowd is drawn once into a layer and slid with the sway
      const L = crowdLayer(occ, SHIRT, night, g.T.color);
      c.drawImage(L, sway, 0, W, 160); c.drawImage(L, sway - W, 0, W, 160); c.drawImage(L, sway + W, 0, W, 160);
    } else crowd(c, occ, SHIRT, night, g.T.color, sway, (x, i) => {
      let dy = 0;
      if (waving && Math.abs(x - waveX) < 50) dy = -5 * Math.cos((x - waveX) / 50 * Math.PI / 2);
      if (rally && !weBat && i % 3 === 0) dy -= 2 + Math.sin(secs * 9 + i) * 1.5;
      if (standing) dy -= 3 + (rmNow ? 0 : Math.abs(Math.sin(secs * 8 + i)) * 2);
      return dy;
    }, standing);
    adBand(c, g);
    homePark(c, g, st, t, secs, night);
    if (g.S && g.S.phase === 'playoffs') {
      for (let x = 0; x < W; x += 64) { [['#b8241b', 0], ['#f4f2ec', 6], ['#25508f', 12]].forEach(([col, r]) => { c.fillStyle = col; c.beginPath(); c.arc(x + 32, 60, 30 - r, 0, Math.PI); c.fill(); }); }
    }
    // wind flags on the roof
    const wind = ((g.S.day || 0) % 3) - 1 || .6;
    [70, 890].forEach((x, i) => {
      line(c, x, 60, x, 30, '#d8d2c4', 2);
      c.fillStyle = i ? '#b8241b' : (g.T.color || '#25508f'); c.beginPath(); c.moveTo(x, 31);
      for (let j = 0; j <= 6; j++) { const fx = x + wind * j * 4, fy = 31 + (rmNow ? 0 : Math.sin(secs * 7 + j) * 1.6); c.lineTo(fx, fy); }
      for (let j = 6; j >= 0; j--) { const fx = x + wind * j * 4, fy = 41 + (rmNow ? 0 : Math.sin(secs * 7 + j) * 1.6) - j * .6; c.lineTo(fx, fy); }
      c.fill();
    });
    // signs: some of them are about you
    const ourShort = String(g.S.teamName || 'YOU').split(' ').pop().toUpperCase().slice(0, 10);
    const opp = g.S.opps && g.S.opps[g.oppId];
    const signs = [[150, 98, 'K'], [860, 104, 'K'], [690, 92, '#UNWRITTEN']];
    const quote = B.newsSign(g.S); if (quote) signs.push([440, 110, quote]);
    if (g.ireTotal >= 30) signs.push([380, 84, 'BOO']);
    if (!g.home && opp && opp.rivalry >= 40) signs.push([520, 100, `${ourShort} CHEAT`]);
    if (!g.home && (g.S.heat || 0) >= 60) signs.push([250, 108, 'BAN THEM']);
    if (g.home && g.malice >= 2) signs.push([520, 100, 'MALICE!']);
    signs.forEach(([x, y, txt], i) => {
      c.save(); c.translate(x, y + (rmNow ? 0 : Math.sin(secs * 2 + i) * 1.5)); c.rotate(Math.sin(i) * .08);
      c.font = 'bold 12px "IBM Plex Sans", sans-serif'; const tw = c.measureText(txt).width;
      rect(c, -2, -2, tw + 8, 18, '#f4f2ec'); c.fillStyle = txt === 'K' || /CHEAT|BAN/.test(txt) ? '#b8241b' : '#1f1b16';
      c.fillText(txt, 2, 11); c.restore();
    });
    // the boo-birds: a speech bubble when your malice is mounting on the road
    if (!g.home && g.ireTotal >= 50 && !rmNow) {
      if (!st.boo || t > st.boo.until) { if (t - st.lastBoo > 2600) { st.lastBoo = t; st.boo = { x: 100 + Math.random() * (W - 200), until: t + 1400, text: ['BOOOO', 'CHEATER!', 'BUSH LEAGUE', 'SHAME!'][Math.floor(Math.random() * 4)] }; } }
      if (st.boo && t < st.boo.until) {
        const k = 1 - (st.boo.until - t) / 1400;
        c.save(); c.globalAlpha = Math.min(1, (1 - k) * 3); c.font = '15px "Permanent Marker", cursive'; const tw = c.measureText(st.boo.text).width;
        rect(c, st.boo.x - 6, 72 - k * 8, tw + 12, 22, '#fff'); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(st.boo.x + 8, 94 - k * 8); c.lineTo(st.boo.x + 16, 102 - k * 8); c.lineTo(st.boo.x + 20, 94 - k * 8); c.fill();
        c.fillStyle = '#b8241b'; c.fillText(st.boo.text, st.boo.x, 88 - k * 8); c.restore();
      }
    }
    // outfield → infield: drawn once per season look into an offscreen layer
    c.drawImage(fieldLayer(g.S), 0, 0, W, H);
    [[WB.first, 0], [WB.second, 1], [WB.third, 2]].forEach(([w, i]) => bag(c, CAMS.cf, w[0], w[1], !!g.bases[i]));
    plateW(c, CAMS.cf);
    // everyone on the field is queued and drawn back to front, so nearer players cover farther ones
    const Q = QUEUE = [], later = (y, fn) => Q.push([y, fn]);
    // around the plate: the on-deck batter and the base coaches (the batting side)
    const OD = at(38, -25), C1 = at(75, 55), C3 = at(-75, 55);
    ellipse(c, OD[0], OD[1], 14 * OD[2], 4 * OD[2], 'rgba(255,255,255,.3)');
    later(OD[1], () => player(c, OD[0], OD[1], OD[2], batK.jersey, 'swing', rmNow ? .3 : (Math.sin(secs * 1.7) + 1) / 2, { cap: batK.cap, trim: batK.trim, stripes: batK.stripes }));
    const waving3 = g.bases[1] || g.bases[2];
    later(C1[1], () => player(c, C1[0], C1[1], C1[2], '#2c3445', 'stand', 0, { cap: batK.cap, pants: '#2c3445', plain: true, trim: '#2c3445', skinKey: 'coach1' + batK.jersey }));
    later(C3[1], () => player(c, C3[0], C3[1], C3[2], '#2c3445', waving3 && !rmNow ? 'throw' : 'stand', (secs * 1.4) % 1, { cap: batK.cap, pants: '#2c3445', plain: true, trim: '#2c3445', flip: true, skinKey: 'coach3' + batK.jersey }));
    // the bullpen, beyond the right-field line: a reliever gets loose when their starter is in trouble
    if (weBat && g.oppP.ire >= 50) { player(c, 884, 282, .62, fieldK.jersey, rmNow ? 'stand' : 'throw', (secs * .9) % 1, { cap: fieldK.cap, trim: fieldK.trim, glove: 'L' }); player(c, 930, 286, .58, fieldK.jersey, 'crouch', 0, { cap: fieldK.cap, trim: fieldK.trim }); }
    // the corner infielders, in the distance
    fielders(c, g, st, t, fieldK, secs, 'corners');
    // plate scene: umpire, catcher, batter
    const ej = st.eject && t < st.eject.until;
    later(P.plate[1] - 4, () => player(c, P.plate[0] - 8, P.plate[1] - 4, .9, '#22262b', ej ? 'thumb' : 'stand', ej ? (t - st.eject.t) / 500 : 0, { cap: '#111', trim: '#22262b', pants: '#5b5f66', plain: true, mask: true }));
    if (ej) later(P.plate[1] - 2, () => player(c, P.plate[0] + 52, P.plate[1] - 2, .92, '#2c3445', 'argue', secs, { cap: fieldK.cap, pants: '#2c3445', plain: true, trim: '#2c3445' })); // the manager comes out to argue
    later(P.plate[1] + 5, () => player(c, P.plate[0], P.plate[1] + 5, .92, fieldK.jersey, 'crouch', 0, { cap: fieldK.cap, trim: fieldK.trim, skinKey: 'c' + fieldK.jersey }));
    const trotting = st.trot && t >= st.trot.t && t < st.trot.t + st.trot.dur;
    const hs = B.bats(st.lastBat) === 'L' ? -1 : 1; // righties on the third-base side (screen right from center field)
    const sw = st.swingT && t >= st.swingT ? Math.min(1, (t - st.swingT) / 180) : 0;
    const follow = sw >= 1 && t - st.swingT < 600;
    const kicking = st.kick && t >= st.kick.t && t < st.kick.until;
    if (kicking && !st.kick.dirt) { st.kick.dirt = true; for (let i = 0; i < 10; i++) st.dust.push({ x: P.plate[0] + 22 * hs, y: P.plate[1] + 4, vx: hs * (.8 + Math.random() * 1.6), vy: -Math.random() * 1.2, life: .7 }); }
    if (!trotting) later(P.plate[1] + 6, () => player(c, P.plate[0] + 30 * hs, P.plate[1] + 6, .95, batK.jersey, kicking ? 'kick' : sw > 0 && sw < 1 ? 'swing' : follow ? 'follow' : 'bat', kicking ? (t - st.kick.t) / 700 : sw, { stripes: batK.stripes, cap: batK.cap, trim: batK.trim, flip: hs > 0, skinKey: st.lastBat && (st.lastBat.id || st.lastBat.name) }));
    // the bat flip
    if (st.toss && t >= st.toss.t && t < st.toss.t + 1100) {
      const q = (t - st.toss.t) / 1100, bx = lerp(P.plate[0] + 24 * hs, P.plate[0] + 120 * hs, q), by = P.plate[1] - 40 - Math.sin(q * Math.PI) * 70;
      c.save(); c.translate(bx, by); c.rotate(q * 12); line(c, -16, 0, 16, 0, '#c9a066', 4.5); c.restore();
    }
    if (sw >= 1 && t - st.swingT > 600) st.swingT = 0;
    // runners (with movement): base index → screen point
    const bW = [at(60, 66), at(-3, 125), at(-60, 66)], bpt = bW.map(q => [q[0], q[1]]); // standing just off each bag
    [0, 1, 2].forEach(i => {
      const r = g.bases[i];
      if (!r) return;
      const key = r.id || r.name;
      const prev = st.runners[key];
      if (prev && prev.base !== i) { prev.from = prev.at; prev.base = i; prev.t = t; }
      if (!prev) st.runners[key] = { base: i, at: bpt[i], from: P.plate, t };
      const R = st.runners[key];
      const k = rmNow ? 1 : Math.min(1, (t - R.t) / 600);
      const pos = [lerp(R.from[0], bpt[i][0], ease(k)), lerp(R.from[1], bpt[i][1], ease(k))];
      R.at = pos;
      const sliding = k > .6 && k < 1 && st.dustT && t - st.dustT < 900;
      const face = k < 1 ? runFacing(bpt[i][0] - R.from[0], bpt[i][1] - R.from[1]) : { back: false };
      later(pos[1], () => player(c, pos[0], pos[1], lerp(R.from === P.plate ? .95 : R.s || bW[i][2], bW[i][2], ease(k)), batK.jersey, sliding ? 'slide' : k < 1 ? 'run' : 'stand', secs, Object.assign({ cap: batK.cap, trim: batK.trim, stripes: batK.stripes, skinKey: key }, k < 1 ? face : {})));
      if (k >= 1) R.s = bW[i][2];
    });
    Object.keys(st.runners).forEach(k => { if (![0, 1, 2].some(i => g.bases[i] && (g.bases[i].id || g.bases[i].name) === k)) delete st.runners[k]; });
    // home run trot
    if (st.trot) {
      if (t >= st.trot.t + st.trot.dur) st.trot = null;
      else if (t >= st.trot.t) {
        const k = rmNow ? 1 : (t - st.trot.t) / st.trot.dur, p = trotPos(Math.min(.999, k));
        const K2 = st.trot.ours ? ourK : theirK;
        later(p[1], () => player(c, p[0], p[1], p[2], K2.jersey, k > .97 ? 'stand' : 'run', secs * .7, Object.assign({ cap: K2.cap, trim: K2.trim, stripes: K2.stripes }, k > .97 ? {} : runFacing(p[3], p[4]))));
      }
    }
    // the middle infielders, nearer the camera
    fielders(c, g, st, t, fieldK, secs, 'middle');
    // the pitcher, from behind, on the mound: windup → throw
    const P0 = g.oppP, ire = Math.min(1, (weBat ? P0.ire : 10) / 100);
    const pk = st.pitchT ? (t - st.pitchT) / 380 : 2;
    const pitcherK = weBat ? theirK : ourK;
    const pose = pk < .45 ? 'windup' : pk < 1 ? 'throw' : 'stand';
    const PS = at(0, 60.5)[2]; // how big he stands out there
    later(P.mound[1], () => player(c, P.mound[0], P.mound[1], PS, pitcherK.jersey, pose, pk < .45 ? pk / .45 : Math.min(1, (pk - .45) / .55), { back: true, stripes: pitcherK.stripes, cap: pitcherK.cap, trim: pitcherK.trim, numColor: pitcherK.num, number: String((((weBat ? g.oppP.name : g.ourP.name) || 'x').length * 7) % 60 + 2), name: String((weBat ? g.oppP.name : g.ourP.name) || '').split(' ').pop(), glove: 'L', flushed: weBat ? ire * .55 : 0, skinKey: (weBat ? g.oppP.name : g.ourP.name) || 'p' }));
    QUEUE = null;
    Q.sort((p1, p2) => p1[0] - p2[0]).forEach(q => q[1]());
    const headY = P.mound[1] - 78 * PS; // the pitcher's head
    if (weBat && P0.ire > 80) { c.strokeStyle = 'rgba(230,230,230,.7)'; c.lineWidth = 3; for (let s2 = 0; s2 < 2; s2++) { const sx = P.mound[0] + (s2 ? 8 : -8), sy = headY - 6; c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(sx + Math.sin(secs * 6 + s2) * 6, sy - 12, sx, sy - 22 - (secs * 30 % 10)); c.stroke(); } }
    if (weBat && P0.ire > 60 && !rmNow && pk > 2 && t - st.lastSpit > 4200) { st.lastSpit = t; st.spit.push({ x: P.mound[0] + 8, y: headY + 8, vx: 2.2, vy: -1.2, life: 1 }); }
    mascot(c, g, st, t, secs);
    // shadow of the stands creeps across the field through a day game
    if (g.weather === 'sun') {
      const d = clamp(20 + g.inning * 16, 20, 190);
      c.fillStyle = 'rgba(0,22,10,.20)'; c.beginPath(); c.moveTo(0, 152); c.lineTo(W, 152); c.lineTo(W, 152 + d * .55); c.lineTo(0, 152 + d); c.fill();
    }
    // the bench-clearing brawl
    if (st.brawl) {
      const Bw = st.brawl;
      if (t > Bw.until) st.brawl = null;
      else {
        const center = [P.mound[0], P.mound[1] + 8];
        const k0 = rmNow ? 1 : (t - Bw.t) / 900;
        for (let pass = 0; pass < 2; pass++) {
          if (pass === 1) { // dust cloud over the pile
            const pulse = rmNow ? .5 : .5 + Math.sin(secs * 9) * .15;
            for (let j = 0; j < 7; j++) ellipse(c, center[0] + Math.sin(secs * 3 + j) * 60, center[1] - 10 + Math.cos(secs * 4 + j * 2) * 14, 44 * pulse + 16, 18 * pulse + 8, 'rgba(190,150,105,.32)');
          }
          Bw.crew.forEach((m, i) => {
            if ((m.sy + m.oy > center[1]) !== (pass === 1)) return;
            const k = clamp((k0 * 900 - m.delay) / 900, 0, 1), e2 = ease(k);
            const x = lerp(m.sx, center[0] + m.ox + (rmNow ? 0 : Math.sin(secs * 5 + m.ph) * 10), e2), y = lerp(m.sy, center[1] + m.oy, e2);
            const K2 = m.ours ? ourK : theirK;
            player(c, x, y, .8 + (y - 220) / 400, K2.jersey, k < 1 ? 'run' : 'brawl', secs + m.ph, Object.assign({ cap: K2.cap, trim: K2.trim, capless: k >= 1 && i % 3 === 0 }, k < 1 ? runFacing(center[0] - m.sx, center[1] - m.sy) : {}));
          });
        }
        if (k0 >= 1 && !Bw.capsOut) { Bw.capsOut = true; for (let i = 0; i < 6; i++) st.caps.push({ x: center[0] + (Math.random() - .5) * 100, y: center[1] - 40, vx: (Math.random() - .5) * 4, vy: -4 - Math.random() * 3, r: 0, vr: (Math.random() - .5) * .5, c: i % 2 ? ourK.cap : theirK.cap, life: 1 }); }
      }
    }
    // the ball: mound → plate (with its shadow), then off the bat (with a trail)
    if (pk >= .45 && pk < 1) {
      const k = (pk - .45) / .55, pt = st.ptype || { name: 'FASTBALL' };
      const brk = pt.name === 'CURVEBALL' ? [0, 16] : pt.name === 'SLIDER' ? [16, 6] : pt.name === 'CHANGEUP' ? [0, 8] : [0, 0];
      const at = q => [lerp(P.mound[0] + 8, P.plate[0] + 2, q) + brk[0] * q * q, lerp(P.mound[1] - 70 * PS, P.plate[1] - 30, q) - Math.sin(q * Math.PI) * (pt.name === 'CURVEBALL' ? 14 : 8) + brk[1] * q * q];
      const p = at(k);
      ellipse(c, p[0], lerp(P.mound[1], P.plate[1] + 2, k), lerp(3.4, 2.2, k), lerp(1.4, 1, k), 'rgba(0,0,0,.25)');
      if (pt.name === 'FASTBALL') for (let j = 1; j <= 3; j++) { const q = at(Math.max(0, k - j * .06)); line(c, q[0], q[1], p[0], p[1], `rgba(255,255,255,${.3 - j * .08})`, lerp(3.4, 2.2, k) * 1.5); }
      ellipse(c, p[0], p[1], lerp(3.4, 2.2, k), lerp(3.4, 2.2, k), '#ffffff');
    }
    // the strike-zone box with where the pitch crossed, for a moment after each pitch
    if (st.ptype && st.pitchT && t - st.pitchT > 380 && t - st.pitchT < 1500 && !st.hitT) {
      const zx = 468, zy = 150, zw = 24, zh = 26, pt = st.ptype;
      c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1; c.strokeRect(zx, zy, zw, zh);
      for (let i = 1; i < 3; i++) { line(c, zx + zw * i / 3, zy, zx + zw * i / 3, zy + zh, 'rgba(255,255,255,.18)', 1); line(c, zx, zy + zh * i / 3, zx + zw, zy + zh * i / 3, 'rgba(255,255,255,.18)', 1); }
      const inZ = Math.abs(pt.zx) <= .5 && Math.abs(pt.zy) <= .5;
      ellipse(c, zx + zw / 2 + pt.zx * zw, zy + zh / 2 + pt.zy * zh, 3, 3, inZ ? '#ffd36b' : 'rgba(255,255,255,.75)');
      grp('zone'); c.font = '700 9px "IBM Plex Sans Condensed", "IBM Plex Sans", sans-serif'; c.fillStyle = '#f6f1de'; c.fillText(`${pt.name} · ${pt.mph}`, zx + zw + 6, zy + 9); grp('scene');
    }
    if (st.hitT && t >= st.hitT) {
      const isHR = st.hitKind === 'hr', dur = isHR ? 1400 : st.hitTo ? st.hitTo.dur : 800;
      const hk = Math.min(1, (t - st.hitT) / dur);
      const to = !isHR && st.hitTo || null;
      const tx = isHR ? 140 : to ? to.x : 680, tyy = isHR ? -30 : to ? to.y : 210, peak = isHR ? 120 : to ? to.peak : 50;
      const at = q => [lerp(P.plate[0], tx, q), lerp(P.plate[1] - 30, tyy, q) - Math.sin(q * Math.PI) * peak];
      const rr = q => lerp(2.6, isHR ? 1.2 : 5, q);
      // ground shadow runs out toward where the ball comes down
      ellipse(c, lerp(P.plate[0], tx, hk), lerp(P.plate[1] + 2, isHR ? 150 : 214, hk), rr(hk) * 1.4, rr(hk) * .5, 'rgba(0,0,0,.25)');
      for (let j = 6; j >= 1; j--) { const q = Math.max(0, hk - j * .025), p = at(q); ellipse(c, p[0], p[1], rr(q) * (1 - j * .1), rr(q) * (1 - j * .1), `rgba(255,255,255,${.35 - j * .05})`); }
      const p = at(hk); ellipse(c, p[0], p[1], rr(hk), rr(hk), '#ffffff');
      if (hk >= 1) { st.hitTo = null; if (!isHR) for (let i = 0; i < 14; i++) st.chalk.push({ x: tx, y: Math.max(160, tyy), vx: (Math.random() - .5) * 2.4, vy: -Math.random() * 1.6, life: 1 }); st.hitT = 0; }
    }
    // particles
    const part = (arr, fn) => arr.filter(p => { fn(p); return p.life > 0; });
    st.dust = part(st.dust, p => { p.x += p.vx; p.y += p.vy; p.vy += .05; p.life -= .02; ellipse(c, p.x, p.y, 10 * (1.4 - p.life), 10 * (1.4 - p.life), `rgba(190,150,105,${p.life * .7})`); });
    st.chalk = part(st.chalk, p => { p.x += p.vx; p.y += p.vy; p.vy += .04; p.life -= .03; ellipse(c, p.x, p.y, 4 * (1.5 - p.life), 3 * (1.5 - p.life), `rgba(236,224,200,${p.life * .8})`); });
    st.spit = part(st.spit, p => { p.x += p.vx; p.y += p.vy; p.vy += .18; p.life -= .03; ellipse(c, p.x, p.y, 1.6, 1.6, `rgba(220,230,240,${p.life})`); });
    st.debris = part(st.debris, p => {
      if (t < p.at) return; p.x += p.vx; p.y += p.vy; p.vy += .12; p.r += p.vr; if (p.y > 300) { p.vy = 0; p.vx *= .8; p.vr = 0; p.life -= .01; }
      c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.globalAlpha = Math.min(1, p.life * 2);
      if (p.kind === 'cup') { c.fillStyle = '#f4f2ec'; c.beginPath(); c.moveTo(-3, -4); c.lineTo(3, -4); c.lineTo(2, 4); c.lineTo(-2, 4); c.fill(); rect(c, -3, -1, 6, 2, '#b8241b'); }
      else if (p.kind === 'program') rect(c, -4, -5, 8, 10, '#e3ae2a');
      else { c.fillStyle = '#25508f'; c.beginPath(); c.ellipse(0, 0, 5, 3, 0, Math.PI, 0); c.fill(); }
      c.restore();
    });
    st.caps = part(st.caps, p => { p.x += p.vx; p.y += p.vy; p.vy += .2; p.r += p.vr; if (p.y > 290) p.life -= .05; c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.fillStyle = p.c; c.beginPath(); c.ellipse(0, 0, 6, 4, 0, Math.PI, 0); c.fill(); rect(c, 0, -1, 8, 2, p.c); c.restore(); });
    // weather
    if (g.weather === 'rain') { c.strokeStyle = 'rgba(200,215,230,.55)'; c.lineWidth = 1.4; st.rain.forEach(r => { if (!rmNow) { r.y += r.v; r.x -= r.v * .25; } if (r.y > H) { r.y = -10; r.x = Math.random() * W; } c.beginPath(); c.moveTo(r.x, r.y); c.lineTo(r.x - 3, r.y + 12); c.stroke(); }); }
    // the tarp crew pulls the tarp over the infield
    if (st.tarp && t < st.tarp.until) {
      const k = rmNow ? 1 : Math.min(1, (t - st.tarp.t) / 2600), tx = lerp(-200, P.second[0] + 260, ease(k));
      c.fillStyle = '#2a4a8a'; c.beginPath(); c.moveTo(P.plate[0] - 200, P.plate[1] + 10); c.lineTo(Math.min(tx, P.plate[0] + 260), P.plate[1] + 10); c.lineTo(Math.min(tx, P.plate[0] + 280) + 40, H); c.lineTo(P.plate[0] - 300, H); c.closePath(); c.fill();
      for (let i = 0; i < 6; i++) player(c, Math.min(tx, P.plate[0] + 270) + 10 - i * 8, P.plate[1] + 40 + i * 30, .7, '#e3ae2a', k < 1 ? 'run' : 'stand', secs + i, { cap: '#1f1b16', pants: '#1f1b16' });
    }
    if (g.weather === 'sun') {
      // the sun drops toward the stands as the innings pass
      const sk = clamp((g.inning - 1) / 9, 0, 1), sx = lerp(820, 880, sk), sy = lerp(40, 88, sk);
      ellipse(c, sx, sy, 14, 14, `rgba(255,${Math.round(lerp(250, 190, sk))},${Math.round(lerp(210, 120, sk))},.85)`);
    }
    if (g.weather === 'sun') { const gl = c.createRadialGradient(820, 40, 10, 820, 40, 260); gl.addColorStop(0, 'rgba(255,250,210,.55)'); gl.addColorStop(1, 'rgba(255,250,210,0)'); c.fillStyle = gl; c.fillRect(0, 0, W, H); }
    if (g.weather === 'cold' && UW.ART && UW.ART.seasonPhase && UW.ART.seasonPhase(g.S) === 'spring') { // April snow
      for (let i = 0; i < (lo() ? 40 : 110); i++) { const x = (i * 97 + (rmNow ? 0 : secs * (14 + i % 5) * 4)) % W, y = (i * 53 + (rmNow ? 0 : secs * (20 + i % 7) * 3)) % H; ellipse(c, x, y, 1.6 + i % 2, 1.6 + i % 2, 'rgba(255,255,255,.85)'); }
    } else if (g.weather === 'cold') { // fog rolling in off the water
      for (let i = 0; i < 4; i++) { const fx = ((rmNow ? i * 300 : secs * 14 + i * 300) % (W + 400)) - 200; const fg = c.createRadialGradient(fx, 150 + i * 30, 10, fx, 150 + i * 30, 260); fg.addColorStop(0, 'rgba(225,230,236,.22)'); fg.addColorStop(1, 'rgba(225,230,236,0)'); c.fillStyle = fg; c.fillRect(fx - 260, 0, 520, H); }
    }
    // slow-motion home run replay: letterboxed, half speed, with a tracer
    if (st.hrSlow && t >= st.hrSlow.start && t < st.hrSlow.start + st.hrSlow.dur) {
      const k = rmNow ? 1 : (t - st.hrSlow.start) / st.hrSlow.dur;
      c.strokeStyle = 'rgba(255,211,107,.9)'; c.lineWidth = 3; c.setLineDash([2, 6]); c.beginPath();
      for (let j = 0; j <= 30 * k; j++) { const p = hrPath(j / 30); j ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }
      c.stroke(); c.setLineDash([]);
      const p = hrPath(k); ellipse(c, p[0], p[1], 4, 4, '#fff');
    }
    grp('float'); st.floats = st.floats.filter(f => t - f.t < 1600);
    st.floats.forEach(f => { const k = rmNow ? .3 : (t - f.t) / 1600; c.save(); c.globalAlpha = Math.min(1, (1 - k) * 2.5); c.font = '900 30px "Playfair Display", Georgia, serif'; c.textAlign = 'center'; c.lineWidth = 5; c.strokeStyle = 'rgba(0,0,0,.6)'; c.strokeText(f.text, f.x, 250 - k * 90); c.fillStyle = f.color; c.fillText(f.text, f.x, 250 - k * 90); c.restore(); });
    // the ejection call, in the umpire's own handwriting
    if (ej) {
      grp('eject'); const k = rmNow ? 1 : Math.min(1, (t - st.eject.t) / (MO().slam));
      c.save(); c.translate(P.plate[0] + 40, P.plate[1] - 96); c.rotate(-.08); c.scale(lerp(1.8, 1, ease(k)), lerp(1.8, 1, ease(k))); c.globalAlpha = k;
      c.font = '26px "Permanent Marker", cursive'; c.textAlign = 'center'; c.lineWidth = 6; c.strokeStyle = '#1f1b16'; c.strokeText(st.eject.text, 0, 0); c.fillStyle = '#ffd36b'; c.fillText(st.eject.text, 0, 0); c.restore();
    }
    grade(c, g, tense, night);
    const vg = c.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, W * .7); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, tense ? 'rgba(40,0,0,.45)' : 'rgba(0,0,0,.35)'); c.fillStyle = vg; c.fillRect(0, 0, W, H);
    c.restore();
    // portrait: a lower panel for the graphics
    if (portrait) { rect(c, 0, H, GW, GH - H, '#0c1410'); rect(c, 0, H, GW, 3, '#b8241b'); }
    // confetti (screen space)
    st.confetti = st.confetti.filter(p => p.life > 0);
    st.confetti.forEach(p => { if (!rmNow) { p.x += p.vx + Math.sin(p.y / 30); p.y += p.vy; p.r += p.vr; } if (p.y > GH) p.life = 0; c.save(); c.translate(p.x, p.y); c.rotate(p.r); rect(c, -4, -2, 8, 4, p.c); c.restore(); });
    if (rmNow) st.confetti = [];
    // brawl freeze-frame: desaturate the frame and stamp a headline across it
    if (st.freeze && t >= st.freeze.t && t < st.freeze.until) {
      grp('freeze'); const k = rmNow ? 1 : Math.min(1, (t - st.freeze.t) / 160);
      c.save(); try { c.setTransform(1, 0, 0, 1, 0, 0); c.filter = 'grayscale(1) contrast(1.25)'; c.drawImage(st.cv, 0, 0); c.setTransform(DPR, 0, 0, DPR, 0, 0); } catch (e) { /* no filter support */ } c.filter = 'none';
      c.fillStyle = 'rgba(244,242,236,.10)'; c.fillRect(0, 0, GW, GH);
      c.translate(GW / 2, st.freeze.y || 150); c.rotate(-.06); c.scale(2 - k, 2 - k); c.globalAlpha = k;
      let fs = 38; c.font = `900 ${fs}px "Playfair Display", Georgia, serif`;
      while (fs > 18 && c.measureText(st.freeze.text).width > GW - 90) { fs -= 2; c.font = `900 ${fs}px "Playfair Display", Georgia, serif`; }
      const tw = c.measureText(st.freeze.text).width;
      c.fillStyle = 'rgba(244,242,236,.95)'; c.fillRect(-tw / 2 - 22, -fs, tw + 44, fs * 1.55); c.strokeStyle = '#b8241b'; c.lineWidth = 6; c.strokeRect(-tw / 2 - 22, -fs, tw + 44, fs * 1.55);
      c.fillStyle = '#b8241b'; c.textAlign = 'center'; c.fillText(st.freeze.text, 0, fs * .1); c.restore();
    }
    if (!B.photo.on) graphics(c, g, t);
    else { c.font = '600 11px "IBM Plex Sans", sans-serif'; c.fillStyle = 'rgba(255,255,255,.75)'; c.fillText('UNWRITTEN · PHOTO MODE', 14, GH - 12); }
    if (B.audit) auditEnd(c);
    // the white flash of contact
    if (st.stop && !rmNow && t >= st.stop.at && t < st.stop.at + st.stop.dur + 90) rect(c, 0, 0, GW, GH, `rgba(255,255,255,${.14 * (1 - (t - st.stop.at) / (st.stop.dur + 90))})`);
  }

  // ------------------------------------------------------------------ broadcast graphics package
  function graphics(c, g, t) {
    const st = state;
    const rmG = rm();
    const font = (w, s, f) => { c.font = `${w} ${s}px ${f || '"IBM Plex Sans", sans-serif'}`; };
    const K = (!g.home && UW.KITS && UW.KITS[g.T.id] && UW.KITS[g.T.id].board) || null; // their scoreboard skin at their park
    const bugBg = K ? K.bg : 'rgba(12,20,14,.9)', bugAcc = K ? K.ink : '#e3ae2a';
    grp('bug');
    rect(c, 14, GH - 54, 330, 40, bugBg);
    rect(c, 14, GH - 54, 6, 40, '#b8241b');
    font('700', 15); c.fillStyle = '#f6f1de';
    c.fillText(`${(g.T.name || '').toUpperCase().slice(0, 11)}  ${g.score.them}`, 28, GH - 37);
    c.fillText(`YOU  ${g.score.us}`, 28, GH - 19);
    font('600', 13); c.fillStyle = bugAcc;
    c.fillText(`${g.done ? 'FINAL' : (g.top ? '▲ ' : '▼ ') + g.inning}`, 182, GH - 28);
    [0, 1, 2].forEach(i => { c.fillStyle = i < g.outs ? '#ff6b5e' : 'rgba(255,255,255,.25)'; c.beginPath(); c.arc(246 + i * 14, GH - 33, 5, 0, Math.PI * 2); c.fill(); });
    c.save(); c.translate(312, GH - 34); [[12, 0, 0], [0, -12, 1], [-12, 0, 2]].forEach(([dx, dy, i]) => { c.save(); c.translate(dx, dy); c.rotate(Math.PI / 4); rect(c, -5, -5, 10, 10, g.bases[i] ? '#e3ae2a' : 'rgba(255,255,255,.3)'); c.restore(); }); c.restore();
    const inReplay = st.hrSlow && t >= st.hrSlow.start && t < st.hrSlow.start + st.hrSlow.dur || !!(st.cam && st.cam.replay && t >= st.cam.t && t < st.cam.until); // replays run clean, like on TV
    grp('malice');
    if (!inReplay) rect(c, 14, 14, 186, 34, 'rgba(184,36,27,.92)');
    font('900', 13, '"Playfair Display", Georgia, serif'); c.fillStyle = '#fff';
    if (!inReplay) { c.fillText('MALICE RUNS', 24, 36); font('900', 20, '"Playfair Display", Georgia, serif'); c.fillText(g.malice.toFixed(1), 150, 38); }
    // pitcher bug with the ire thermometer: whoever is on the mound
    const usPitching = !(g.home ? !g.top : g.top);
    const P0 = usPitching ? Object.assign({ ire: 0 }, g.ourP) : g.oppP;
    const bx = portrait ? 14 : GW - 250, by = portrait ? H + 14 : 14, bw = portrait ? GW - 28 : 236;
    grp('thermo'); if (!inReplay || portrait) thermo(c, bx, by, bw, P0, usPitching, t, rmG, font, bugBg);
    // ace intro card
    if (st.card && t < st.card.until) {
      const set = MO().settle;
      const k = rmG ? 1 : Math.min(1, (t - (st.card.until - 3600)) / set), out = rmG ? 0 : Math.max(0, (t - (st.card.until - set)) / set);
      grp(k < 1 || out > 0 ? 'anim' : 'card');
      const cw = Math.min(340, GW - 40), x = lerp(GW, GW - cw - 20, ease(k)) + out * (cw + 20);
      rect(c, x, 76, cw, 92, 'rgba(244,242,236,.97)'); rect(c, x, 76, 8, 92, '#e3ae2a');
      font('900', 20, '"Playfair Display", Georgia, serif'); c.fillStyle = '#1f1b16'; c.fillText(st.card.title, x + 20, 104);
      font('400', 15, '"Permanent Marker", cursive'); c.fillStyle = '#b8241b'; c.fillText(st.card.sub || '', x + 20, 126);
      font('400', 12); c.fillStyle = '#5b5246'; wrap(c, st.card.body || '', x + 20, 146, cw - 30, 15);
    }
    const slow = st.hrSlow && t >= st.hrSlow.start && t < st.hrSlow.start + st.hrSlow.dur || st.cam && st.cam.replay && t >= st.cam.t && t < st.cam.until;
    if (!st.cam && !slow && B.shifted(st.lastBat) && !g.done && !(st.eject && t < st.eject.until) && !(st.card && t < st.card.until) && !(st.brawl && t < st.brawl.until)) {
      grp('shift'); const label = `THE SHIFT IS ON · ${B.bats(st.lastBat) === 'L' ? 'LEFTY' : 'RIGHTY'} PULL HITTER`;
      font('700', 11); const lw = c.measureText(label).width, lx = portrait ? 14 : GW - lw - 30, ly = portrait ? H - 30 : 70;
      rect(c, lx, ly, lw + 16, 20, 'rgba(12,20,14,.85)'); rect(c, lx, ly, 3, 20, '#e3ae2a'); c.fillStyle = '#f6f1de'; c.fillText(label, lx + 9, ly + 14);
    }
    if (slow) {
      grp('replay'); rect(c, 0, 0, GW, 34, '#000'); rect(c, 0, H - 34, GW, 34, '#000');
      font('900', 18, '"Playfair Display", Georgia, serif'); c.fillStyle = '#e3ae2a'; c.fillText('REPLAY', 20, 23);
      font('600', 13); c.fillStyle = '#f6f1de'; c.fillText('½× SPEED · SUPER SLO-MO', 110, 22);
      if (Math.floor(t / 500) % 2) { c.fillStyle = '#ff4a3d'; c.beginPath(); c.arc(GW - 26, 17, 6, 0, Math.PI * 2); c.fill(); }
    }
    const replaying = st.wipe && t >= st.wipe.start && t < st.wipe.start + st.wipe.dur;
    if (replaying) {
      grp('wipe'); const k = (t - st.wipe.start) / st.wipe.dur;
      c.save(); c.globalAlpha = Math.min(1, k * 4, (1 - k) * 4);
      c.fillStyle = 'rgba(227,174,42,.95)'; c.beginPath(); c.moveTo(GW * k * 2 - 300, 0); c.lineTo(GW * k * 2, 0); c.lineTo(GW * k * 2 - 160, H); c.lineTo(GW * k * 2 - 460, H); c.fill();
      font('900', 34, '"Playfair Display", Georgia, serif'); c.fillStyle = '#1f1b16'; c.textAlign = 'center'; c.fillText('REPLAY', GW / 2, 120); c.textAlign = 'left';
      c.restore();
    }
    // the batter's introduction: a lower third above the score bug
    if (st.lower && t >= st.lower.t && t < st.lower.until) {
      const L = st.lower, k = rmG ? 1 : Math.min(1, (t - L.t) / MO().settle), out = rmG ? 0 : Math.max(0, (t - (L.until - MO().settle)) / MO().settle);
      grp(k < 1 || out > 0 ? 'anim' : 'lower');
      const x = lerp(-380, 14, ease(k)) - out * 400, y = portrait ? H - 60 : GH - 112, w = Math.min(380, GW - 28);
      rect(c, x, y, w, 50, 'rgba(244,242,236,.97)'); rect(c, x, y, 6, 50, L.color || '#b8241b');
      if (ready(L.img)) c.drawImage(L.img, x + 12, y + 4, 42, 42);
      font('700', 17, '"IBM Plex Sans Condensed", "IBM Plex Sans", sans-serif'); c.fillStyle = '#1f1b16'; c.fillText(String(L.title || '').toUpperCase(), x + 62, y + 21);
      font('600', 12, '"IBM Plex Sans Condensed", "IBM Plex Sans", sans-serif'); c.fillStyle = '#5b5246'; c.fillText(L.sub || '', x + 62, y + 39);
      if (L.tag) { font('400', 13, '"Permanent Marker", cursive'); c.fillStyle = '#b8241b'; c.textAlign = 'right'; c.fillText(L.tag, x + w - 10, y + 21); c.textAlign = 'left'; }
    }
    // between half-innings: the line score wraps across the frame
    if (st.wrap && t >= st.wrap.t && t < st.wrap.until) {
      const k = rmG ? 1 : Math.min(1, (t - st.wrap.t) / MO().settle), out = rmG ? 0 : Math.max(0, (t - (st.wrap.until - MO().settle)) / MO().settle);
      grp(k < 1 || out > 0 ? 'anim' : 'wrap');
      const h = 46, y = 170;
      c.save(); c.globalAlpha = 1 - out;
      rect(c, 0, y, GW * ease(k), h, 'rgba(12,20,14,.94)'); rect(c, 0, y, GW * ease(k), 3, '#e3ae2a');
      font('700', 20, '"IBM Plex Sans Condensed", "IBM Plex Sans", sans-serif'); c.fillStyle = '#f6f1de'; c.textAlign = 'center';
      if (k > .6) c.fillText(st.wrap.text, GW / 2, y + 30);
      c.textAlign = 'left'; c.restore();
    }
    // captions: the play-by-play, under the action
    if (st.caption && st.caption.text && B.captions() && t - st.caption.t < 4200) {
      grp('caption');
      const x0 = portrait ? 14 : 356, w = GW - x0 - 14, y = portrait ? GH - 106 : GH - 50;
      let fs = 14; font('600', fs); let txt = st.caption.text;
      while (fs > 10 && c.measureText(txt).width > w - 20) { fs -= 1; font('600', fs); }
      while (txt.length > 8 && c.measureText(txt).width > w - 20) txt = txt.slice(0, -2).replace(/\s+\S*$/, '') + '…';
      rect(c, x0, y, w, 26, 'rgba(0,0,0,.72)'); c.fillStyle = '#fff'; c.fillText(txt, x0 + 10, y + 18);
    }
    if (st.banner && t < st.banner.until) {
      grp('banner'); const k = rmG ? 1 : Math.min(1, (t - (st.banner.until - 1600)) / 200);
      rect(c, 0, 262, GW * ease(k), 38, st.banner.color);
      let fs = 22; font('400', fs, '"Special Elite", monospace'); while (fs > 12 && c.measureText(st.banner.text).width > GW - 30) { fs -= 1; font('400', fs, '"Special Elite", monospace'); }
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText(st.banner.text, GW / 2, 288); c.textAlign = 'left';
    }
    if (st.react && t < st.react.until) {
      grp('react'); const k = rmG ? 1 : Math.min(1, (t - st.react.t) / (MO().snap * 2)), x = 18, y = 62, w = 172, h = 150;
      c.save(); c.globalAlpha = k;
      rect(c, x - 4, y - 4, w + 8, h + 8, '#f4f2ec'); rect(c, x, y, w, h, '#2a3a2e');
      if (ready(st.react.img)) c.drawImage(st.react.img, x + 26, y + 6, 120, 120);
      rect(c, x, y + h - 24, w, 24, 'rgba(12,20,14,.92)');
      let fs = 11; font('700', fs); while (fs > 7 && c.measureText(st.react.label).width > w - 28) { fs -= .5; font('700', fs); }
      c.fillStyle = '#f6f1de'; c.fillText(st.react.label, x + 22, y + h - 8);
      if (Math.floor(t / 400) % 2) { c.fillStyle = '#ff4a3d'; c.beginPath(); c.arc(x + 11, y + h - 12, 4.5, 0, Math.PI * 2); c.fill(); }
      c.restore();
    }
    if (st.tape && t < st.tape.until) {
      const T0 = st.tape, set = MO().settle, k = rmG ? 1 : Math.min(1, (t - T0.t) / set), out = rmG ? 0 : Math.max(0, (t - (T0.until - set)) / set);
      grp(k < 1 || out > 0 ? 'anim' : 'tape');
      c.save(); c.globalAlpha = 1 - out;
      rect(c, 0, 0, GW, GH, `rgba(8,12,10,${.72 * k})`);
      const half = (side, col) => { c.fillStyle = col; c.beginPath(); const sx = side ? lerp(GW, GW / 2 - 30, ease(k)) : lerp(-GW / 2, 0, ease(k)); c.moveTo(sx, 70); c.lineTo(sx + GW / 2 + 30, 70); c.lineTo(sx + GW / 2, 300); c.lineTo(sx - 30 * (side ? 1 : 0), 300); c.fill(); return sx; };
      const shade = hx => { const n = parseInt(String(hx).slice(1), 16); if (isNaN(n)) return hx; const f = .55; return `rgb(${Math.round((n >> 16) * f)},${Math.round(((n >> 8) & 255) * f)},${Math.round((n & 255) * f)})`; };
      const a = half(0, shade(T0.colorA || '#b8241b')), b = half(1, shade(T0.colorB || '#25508f'));
      const crest = portrait ? 64 : 96, nameW = portrait ? GW / 2 - 60 : 250;
      [[a + (portrait ? 20 : 40), 0, T0.nameA, T0.recA], [b + (portrait ? 50 : 70), 1, T0.nameB, T0.recB]].forEach(([x, i, nm, rec]) => {
        if (ready(T0.imgs[i])) c.drawImage(T0.imgs[i], x, portrait ? 84 : 100, crest, crest * 1.15);
        const tx = portrait ? x : x + 110, ty = portrait ? 190 : 150;
        let fs = 26; const label = String(nm).toUpperCase(); font('900', fs, '"Playfair Display", Georgia, serif');
        while (fs > 10 && c.measureText(label).width > nameW) { fs -= 1; font('900', fs, '"Playfair Display", Georgia, serif'); }
        c.fillStyle = '#fff'; c.fillText(label, tx, ty);
        font('600', 16); c.fillStyle = 'rgba(255,255,255,.85)'; c.fillText(rec, tx, ty + 26);
        const gm = T0.gms && T0.gms[i];
        if (ready(gm) && !portrait) { c.drawImage(gm, tx, ty + 38, 44, 51); font('600', 11); c.fillStyle = 'rgba(255,255,255,.8)'; c.fillText(i ? (T0.gmNameB || '') : (T0.gmNameA || ''), tx + 52, ty + 66); }
      });
      font('900', 46, '"Playfair Display", Georgia, serif'); c.fillStyle = '#e3ae2a'; c.textAlign = 'center'; c.fillText('VS', GW / 2, portrait ? 160 : 200);
      const pw = Math.min(440, GW - 40);
      rect(c, GW / 2 - pw / 2, 316, pw, 54, '#f4f2ec');
      let fs2 = 16; font('400', fs2, '"Special Elite", monospace'); while (fs2 > 10 && c.measureText(T0.title || 'SERIES OPENER').width > pw - 20) { fs2 -= 1; font('400', fs2, '"Special Elite", monospace'); }
      c.fillStyle = '#1f1b16'; c.fillText(T0.title || 'SERIES OPENER', GW / 2, 338);
      const rv = clamp(T0.rivalry || 0, 0, 100), rw = pw - 80;
      rect(c, GW / 2 - rw / 2, 348, rw, 10, '#d8ccb0'); rect(c, GW / 2 - rw / 2, 348, rw * rv / 100, 10, '#b8241b');
      font('600', 11); c.fillStyle = '#5b5246'; c.fillText(`RIVALRY ${Math.round(rv)}`, GW / 2, 368);
      c.textAlign = 'left'; c.restore();
    }
  }

  B.captions = () => { try { return localStorage.getItem('uw-captions') !== '0'; } catch (e) { return true; } };
  // last season ended in a title
  B.defending = S => { const ss = ((S.career || {}).seasons || []); return (S.season || 1) > 1 && ss.length && ss[ss.length - 1].outcome === 'champion'; };
  // The ire thermometer: a TV-style temperature gauge that pulses near boiling.
  function thermo(c, x, y, w, P0, usPitching, t, rmG, font, bg) {
    const ire = clamp(P0.ire || 0, 0, 100), h = 50;
    rect(c, x, y, w, h, bg);
    font('600', 12); c.fillStyle = '#f6f1de';
    c.fillText(`${(P0.name || '').toUpperCase().slice(0, 18)}  ·  BF ${P0.bf || 0}`, x + 10, y + 16);
    const tx = x + 30, tw = w - 108, ty = y + 30;
    const boiling = !usPitching && ire >= 85;
    const pulse = boiling && !rmG ? .5 + .5 * Math.sin(t / 140) : 0;
    if (boiling) { c.save(); c.shadowColor = '#ff4a3d'; c.shadowBlur = 8 + pulse * 14; rect(c, tx - 2, ty - 2, tw + 4, 12, 'rgba(255,74,61,.35)'); c.restore(); }
    rect(c, tx, ty, tw, 8, 'rgba(255,255,255,.16)');
    const gr = c.createLinearGradient(tx, 0, tx + tw, 0); gr.addColorStop(0, '#7fb6e6'); gr.addColorStop(.45, '#e3ae2a'); gr.addColorStop(1, '#ff4a3d');
    rect(c, tx, ty, usPitching ? 0 : tw * ire / 100, 8, gr);
    for (let i = 1; i < 4; i++) rect(c, tx + tw * i / 4, ty - 3, 1, 3, 'rgba(255,255,255,.45)');
    ellipse(c, x + 18, ty + 4, 9 + pulse * 2, 9 + pulse * 2, usPitching ? 'rgba(255,255,255,.2)' : ire >= 85 ? '#ff4a3d' : ire >= 50 ? '#e3ae2a' : '#7fb6e6');
    const label = usPitching ? 'YOUR ARM' : ire >= 85 ? 'BOILING' : ire >= 60 ? 'HOT' : ire >= 30 ? 'WARM' : 'COOL';
    font('700', 11); c.fillStyle = boiling ? '#ffb3ab' : '#e3ae2a'; c.fillText(label, tx + tw + 10, ty + 4);
    font('600', 10); c.fillStyle = 'rgba(246,241,222,.75)'; if (!usPitching) c.fillText(`IRE ${Math.round(ire)}`, tx + tw + 10, ty + 16);
  }

  function wrap(c, text, x, y, w, lh) {
    const words = String(text).split(' ');
    let lineS = '', yy = y;
    for (const word of words) { const test = lineS ? lineS + ' ' + word : word; if (c.measureText(test).width > w && lineS) { c.fillText(lineS, x, yy); lineS = word; yy += lh; if (yy > y + lh * 1.5) return; } else lineS = test; }
    c.fillText(lineS, x, yy);
  }
})();
