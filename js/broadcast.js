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
  const lo = () => B.detail() === 'low';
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
  const atCF = (u, v) => proj(CAMS.cf, u, v); // where (u, v) on the field lands in the center-field shot
  const WB = { plate: [0, 0], first: [63.6, 63.6], second: [0, 127.3], third: [-63.6, 63.6], mound: [0, 60.5] };
  const P = {}; Object.keys(WB).forEach(k => { P[k] = atCF(WB[k][0], WB[k][1]).slice(0, 2); });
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
  B.photoSave = () => new Promise(res => {
    if (!state) return res(null);
    B.photo.saving = true; draw(true); B.photo.saving = false;
    const cv = state.cv, out = document.createElement('canvas'); out.width = cv.width; out.height = portrait ? Math.round(H * DPR) : cv.height; // a phone's caption strip isn't part of the picture
    out.getContext('2d').drawImage(cv, 0, 0); draw(true);
    out.toBlob(b => res(b), 'image/png');
  });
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
    if (type === 'card') { const at = st.tape && t < st.tape.until ? st.tape.until + 150 : t; st.card = Object.assign({ t: at, until: at + 3600 }, data); } // waits for the series opener
    if (type === 'float') { st.floats.push({ text: data.text, color: data.color || '#ffd36b', t, x: 480 + (Math.random() - .5) * (portrait ? 90 : 160) }); st.floats = st.floats.slice(-4); }
    if (type === 'react') st.react = { img: img(data.svg), label: data.label || 'REACTION CAM', name: data.name || '', until: t + (data.ms || 2600), t };
    if (type === 'tape') st.cam = { kind: 'blimp', t, until: t + 4600 };
    if (type === 'dugout') st.cam = { kind: 'dugout', t, until: t + 1900, label: data.label };
    if (type === 'kdirt') st.kick = { t: t + 380, until: t + 1300 };
    if (type === 'lower') { const at = Math.max(st.wrap && t < st.wrap.until ? st.wrap.until + 150 : t, st.cam && st.cam.kind === 'high' && t < st.cam.until ? (st.camNext || st.cam).until + 200 : t, st.card && t < st.card.until ? st.card.until + 150 : t, st.tape && t < st.tape.until ? st.tape.until + 150 : t); st.lower = Object.assign({ t: at, until: at + (data.ms || 2800), img: img(data.svg) }, data); } // waits for the inning wrap
    if (type === 'wrap') {
      // the line score waits for the play on CAM 3 to finish, and the next batter's card waits for it
      const at = st.cam && st.cam.kind === 'high' && t < st.cam.until ? (st.camNext || st.cam).until + 100 : t;
      st.wrap = Object.assign({ t: at, until: at + 1700 }, data);
      if (st.lower && st.lower.until > at) { const len = st.lower.until - st.lower.t; st.lower.t = st.wrap.until + 150; st.lower.until = st.lower.t + len; }
    }
    if (type === 'tarp') st.tarp = { t, until: t + 5200 };
    if (type === 'note') st.note = { text: String(data.text || ''), t, until: t + (data.ms || 6500) }; // a coach's note, pinned in the corner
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
    const said = { note: "Coach's note: " + (data.text || ''), hr: data.ours ? 'Home run! Your hitter takes the long trot.' : 'Home run for the other side.', brawl: 'The benches clear. A brawl at the mound.', eject: 'Ejection. The umpire throws someone out.', walkoff: 'Walk-off win! Confetti.', tape: `Series opener: ${data.nameA || ''} versus ${data.nameB || ''}.`, lower: `${data.tag ? data.tag + ': ' : ''}${data.title || ''}. ${data.sub || ''}`, wrap: data.text, dugout: data.label ? data.label.replace(/^CAM 5 · /, '') : '', tarp: 'Rain delay. The grounds crew pulls the tarp.' }[type];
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

  // The ballplayer figure lives in figure.js (UW.FIG)
  const { player } = UW.FIG;
  let LIGHT = { shadows: [0], rim: false };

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
  const adsFor = g => {
    const sp = g.S.sponsors || {}, up = g.S.stadium || {};
    return g.home ? Object.keys(sp).filter(k => sp[k] && UW.SPONSORS && UW.SPONSORS[k]).map(k => UW.SPONSORS[k].name.toUpperCase()).concat(['DIRTBAG DOGS', 'PORT HOLLIS DOCKS'], up.legal ? ['LEGAL DEFENSE FUND: WE OBJECT'] : [], up.clubhouse ? ['VISITORS: NO HOT WATER'] : []) : (LOCAL[g.T.id] || ['LOCAL BUSINESS']);
  };
  // The infield, set for the hitter, breaking toward the ball on contact
  let QUEUE = null; // the center-field scene's people, drawn back to front
  function fielders(c, g, st, t, K, secs, which) {
    // the shift: against a pull hitter the infield slides toward his pull side (a righty pulls to
    // left field, screen right from center field); otherwise a little shading, batter by batter
    const bNow = st.lastBat, sh = B.shifted(bNow) ? (B.bats(bNow) === 'L' ? -1 : 1) : 0;
    const shade = sh ? sh * (which === 'middle' ? 36 : 16) : ((g.li || 0) * 37 % 5 - 2) * 6;
    const spots = (which === 'corners' ? [atCF(-56, 84), atCF(56, 84)] : [atCF(-30, 116), atCF(30, 116)]).map(q => [q[0] + shade, q[1], q[2]]);
    const live = st.hitT && t >= st.hitT && t - st.hitT < 1300, dir = st.hitKind === 'hr' ? -1 : 1;
    spots.forEach(([x, y, s], i) => {
      let px = x, pose = ['knees', 'stand', 'hip', 'knees', 'hip'][((g.li || 0) + i * 2 + (which === 'middle' ? 1 : 0)) % 5];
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
    const id = g.home ? 'us' : g.T.id, col = g.home ? '#b8241b' : (g.T.color || '#555'), INK = '#1f1b16';
    const k = Math.min(1, (t - st.mascotT) / 500), x = lerp(-40, 120, ease(isFinite(k) ? k : 1)), y = 332, live = !rm();
    const beat = live ? secs * 6 : .6, bob = live ? Math.abs(Math.sin(beat)) * 6 : 0, sway = Math.sin(beat), arm = Math.sin(live ? secs * 7 : .6) * .9;
    // a plush costume: every part is an inked shape with a soft highlight
    const fur = { us: '#7a5636', crabs: '#e2592b', gators: '#3c8a48', monks: '#d9a77e', lumberjacks: '#7d5633', pilgrims: '#8a5a36', senators: '#a07a52', mirage: '#ffc83d' }[id] || '#d9a77e';
    const E = (px, py, rx, ry, f, w) => { ellipse(c, px, py, rx + (w || 1.6), ry + (w || 1.6), INK); ellipse(c, px, py, rx, ry, f); };
    const limb = (x1, y1, x2, y2, f, w) => { line(c, x1, y1, x2, y2, INK, w + 3.2); line(c, x1, y1, x2, y2, f, w); };
    const shape = (pts, f) => { poly(c, pts, f); c.strokeStyle = INK; c.lineWidth = 1.7; c.lineJoin = 'round'; c.stroke(); };
    const glow = (px, py, rx, ry) => ellipse(c, px, py, rx, ry, 'rgba(255,255,255,.2)');
    const look = live ? Math.sin(secs * 3) * 1.4 : 1;
    const eyes = (ey, gap, r) => [-1, 1].forEach(s => { E(s * gap, ey, r, r * 1.16, '#fff', 1.2); ellipse(c, s * gap + look, ey + .6, r * .52, r * .62, INK); ellipse(c, s * gap + look - r * .18, ey - r * .26, r * .2, r * .2, '#fff'); });
    const grin = (gy, w, teeth) => { c.beginPath(); c.moveTo(-w, gy); c.quadraticCurveTo(0, gy + w * 1.3, w, gy); c.quadraticCurveTo(0, gy + w * .32, -w, gy); c.closePath(); c.fillStyle = teeth || '#5a1712'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.7; c.lineJoin = 'round'; c.stroke(); };
    c.save(); c.translate(x, y); c.scale(1.2, 1.2);
    ellipse(c, 0, 5, 27, 5.5, 'rgba(0,0,0,.28)'); c.translate(0, -bob); c.rotate(live ? sway * .035 : 0);
    // behind the body: a tail, or a turkey's fan
    if (id === 'gators') shape([[8, -12], [28, -4], [44, -13 + sway * 3], [30, -15], [22, -22], [12, -27]], fur);
    if (id === 'pilgrims') for (let i = 0; i < 7; i++) { const a = -Math.PI * (.1 + i * .8 / 6), fx = Math.cos(a) * 34, fy = -30 + Math.sin(a) * 34; limb(0, -28, fx, fy, i % 2 ? '#a8442a' : '#c98f3c', 11); ellipse(c, fx, fy, 3.4, 3.4, '#f1e3c0'); }
    // legs and big shoes
    [-1, 1].forEach(s => { const lift = Math.max(0, s * sway) * 5 * (live ? 1 : 0); limb(s * 8, -12, s * 11, -2 - lift, id === 'monks' ? '#5b4a86' : fur, 9); E(s * 14, 1 - lift, 9.5, 4.6, id === 'crabs' ? '#b83f18' : id === 'pilgrims' ? '#e3a52a' : '#2a2622'); });
    const hand = [32, -54 - arm * 9], wave = [-31, -50 + arm * 12];
    // the sign goes up before the arm that holds it
    const sign = g.home ? (g.malice >= 1 ? 'MALICE!' : 'GO DIRTBAGS') : (g.ireTotal >= 40 ? 'SHAME!' : `GO ${String(g.T.name).toUpperCase()}`);
    c.font = '800 11px "IBM Plex Sans Condensed", "IBM Plex Sans", sans-serif'; const sw = c.measureText(sign).width + 14, sy = hand[1] - 58;
    limb(hand[0], hand[1] + 6, hand[0], sy + 14, '#c9a066', 2.6);
    c.save(); c.translate(hand[0], sy); c.rotate(live ? sway * .05 : -.03); rect(c, -9.6, -1.6, sw + 3.2, 21.2, INK); rect(c, -8, 0, sw, 18, '#f7f3e6'); rect(c, -8, 15, sw, 3, 'rgba(0,0,0,.08)'); c.fillStyle = g.home ? '#b8241b' : INK; c.fillText(sign, -1, 13); c.restore();
    // the body in the home team's colors
    [[-15, wave], [15, hand]].forEach(([sx, h]) => limb(sx, -34, h[0], h[1], id === 'monks' ? '#6a57a0' : col, 9));
    E(0, -26, 18.5, 20, id === 'monks' ? '#6a57a0' : col);
    if (id === 'monks') { line(c, -17, -21, 17, -21, '#e6d9b0', 3.4); line(c, 6, -21, 9, -9, '#e6d9b0', 2.6); }
    else { ellipse(c, 0, -20, 11.5, 12.5, 'rgba(255,255,255,.9)'); c.fillStyle = col; c.font = '900 15px "Playfair Display", Georgia, serif'; c.textAlign = 'center'; c.fillText(g.home ? 'D' : String(g.T.name)[0], 0, -15); c.textAlign = 'left'; }
    glow(-9, -37, 5, 5);
    // hands: mitts, or a crab's claws
    [wave, hand].forEach((h, i) => { if (id !== 'crabs') { E(h[0], h[1], 6.2, 5.8, id === 'pilgrims' ? '#a8442a' : fur); return; } const s = i ? 1 : -1; E(h[0], h[1], 9.5, 8, fur); shape([[h[0] - s * 1, h[1] - 3], [h[0] + s * 5, h[1] - 14], [h[0] + s * 8, h[1] - 3]], '#f7f3e6'); });
    // the head: each team's critter
    c.save(); c.translate(0, -62); c.rotate(live ? Math.sin(secs * 3.1) * .07 : 0);
    if (id === 'crabs') {
      [-1, 1].forEach(s => { limb(s * 9, -12, s * 11, -25, fur, 3.6); E(s * 11, -28, 6.4, 6.8, '#fff', 1.5); ellipse(c, s * 11 + look, -27.5, 3, 3.6, INK); ellipse(c, s * 11 + look - 1, -29, 1.2, 1.2, '#fff'); });
      E(0, 0, 29, 16, fur); [[-17, -5, 3], [-8, -9, 2.2], [12, -8, 2.8], [20, -2, 2]].forEach(([dx, dy, r]) => ellipse(c, dx, dy, r, r * .8, '#b83f18')); glow(-13, -8, 9, 4); grin(3, 11);
    } else if (id === 'gators') {
      [-1, 1].forEach(s => E(s * 10, -15, 7.5, 7.5, fur)); E(0, -4, 21, 15, fur);
      E(0, 8, 24, 11, '#4a9a55'); [-1, 1].forEach(s => ellipse(c, s * 7, 1.5, 2.2, 1.6, INK)); line(c, -21, 10, 21, 10, INK, 1.8);
      for (let i = 0; i < 7; i++) shape([[-18 + i * 5.4, 10], [-13.6 + i * 5.4, 10], [-15.8 + i * 5.4, 15]], '#fff'); eyes(-16, 10, 5); glow(-12, 3, 6, 2.6);
    } else if (id === 'monks') {
      shape([[-26, 21], [-26, -4], [-18, -21], [0, -33], [18, -21], [26, -4], [26, 21], [0, 27]], '#6a57a0'); E(0, 2, 17.5, 18, '#2a2140'); ellipse(c, 0, 5, 14.5, 14.5, fur); eyes(1, 6, 4.2); grin(9, 6); glow(-15, -14, 4, 9);
    } else if (id === 'mirage') {
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + (live ? secs * .5 : 0); shape([[Math.cos(a - .17) * 20, Math.sin(a - .17) * 20], [Math.cos(a) * 33, Math.sin(a) * 33], [Math.cos(a + .17) * 20, Math.sin(a + .17) * 20]], i % 2 ? '#ff9d2e' : '#ffd75e'); }
      E(0, 0, 21, 21, fur); glow(-8, -11, 7, 5); poly(c, [[-18, -7], [18, -7], [16, 3], [4, 4], [1, -2], [-1, -2], [-4, 4], [-16, 3]], INK); line(c, -13, -3.5, -8, -4.5, 'rgba(255,255,255,.7)', 1.8); line(c, 6, -3.5, 11, -4.5, 'rgba(255,255,255,.7)', 1.8); grin(8, 9, '#fff');
    } else if (id === 'lumberjacks') {
      [-1, 1].forEach(s => { E(s * 17, -15, 7, 7, fur); ellipse(c, s * 17, -14, 3.8, 3.8, '#c99a6b'); }); E(0, 0, 23, 20, fur); glow(-10, -9, 7, 5);
      shape([[-19, -12], [-15, -25], [0, -30], [15, -25], [19, -12]], col); limb(-18, -12, 18, -12, '#f4f2ec', 4.5); E(0, -31, 4.2, 4.2, '#f4f2ec'); // a wool cap
      E(0, 8, 11.5, 8.5, '#d9b48a'); ellipse(c, 0, 4, 4.2, 3, INK); eyes(-3, 9, 4.2); grin(9.5, 5);
    } else if (id === 'pilgrims') {
      E(0, 0, 19, 20, fur); glow(-8, -8, 5, 6); eyes(-3, 8, 5.2); shape([[-6, 4], [6, 4], [0, 14]], '#f0b23a'); E(6, 14, 3.2, 6.5, '#c8322a', 1.3); // beak and wattle
      rect(c, -15, -38, 30, 22, INK); rect(c, -24, -18, 48, 5.5, INK); rect(c, -15, -24, 30, 6, '#f4f2ec'); rect(c, -5.5, -26.5, 11, 10.5, '#e3ae2a'); rect(c, -2.5, -23.5, 5, 4.5, INK);
    } else if (id === 'senators') {
      E(0, 0, 21, 21, fur); [-1, 1].forEach(s => ellipse(c, s * 8.5, 0, 10, 11, '#ead9b8')); eyes(-1, 8.5, 5.8); shape([[-4, 5], [4, 5], [0, 13]], '#e3a52a'); // an owl in a powdered wig
      [-1, 1].forEach(s => { E(s * 22, -3, 6, 5, '#f7f5ee'); E(s * 23, 7, 6, 5, '#f7f5ee'); }); [[-15, -15, 8], [15, -15, 8], [-6, -20, 8.5], [6, -20, 8.5]].forEach(([dx, dy, r]) => E(dx, dy, r, r * .8, '#f7f5ee')); ellipse(c, 0, -15, 13, 5, '#f7f5ee'); line(c, -4, -22, 3, -23, '#c9c3b4', 1.5);
    } else {
      // ours: a ball of infield dirt that learned to walk
      const clod = []; for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, r = 21.5 + Math.sin(i * 2.3) * 1.3 + (i % 3 ? 0 : 2); clod.push([Math.cos(a) * r * 1.08, Math.sin(a) * r]); }
      shape(clod, fur); [[-14, 8, 3.4, 2.4], [13, 11, 2.8, 2], [16, -2, 2.2, 1.8], [-17, -3, 2, 2], [3, 17, 3, 1.6]].forEach(([dx, dy, a, b]) => ellipse(c, dx, dy, a, b, '#5a3c22')); [[-8, 14, 1.6], [9, 4, 1.2], [-13, 1, 1.2]].forEach(([dx, dy, r]) => ellipse(c, dx, dy, r, r, '#a97f55')); glow(-11, -4, 5, 4);
      eyes(-1, 8, 5.6); line(c, -14, -8.5, -4, -5.5, INK, 2.4); line(c, 14, -8.5, 4, -5.5, INK, 2.4); grin(8, 10); rect(c, -3, 9.5, 4, 3.6, '#fff');
      shape([[-20, -10], [-18, -22], [-7, -29], [7, -29], [18, -22], [20, -10]], '#b8241b'); shape([[-4, -13], [20, -12], [32, -8], [31, -5], [4, -7.5], [-4, -8]], '#8e1a13'); c.fillStyle = '#f4f2ec'; c.font = '900 12px "Playfair Display", Georgia, serif'; c.textAlign = 'center'; c.fillText('D', -2, -15.5); c.textAlign = 'left'; ellipse(c, 0, -29, 2.4, 1.6, '#8e1a13');
    }
    c.restore(); c.restore();
  }
  // CAM 3: each park's outfield wall (color, height, ivy), then everything that never moves up here
  // (stands, crowd, wall, track, mowing, infield, side walls and dugouts), drawn once per park.
  const WALLS = { home: ['#1d4a2c', 20, false], pilgrims: ['#2f5a3a', 15, true], lumberjacks: ['#5a3a20', 14, false], senators: ['#3b4a5c', 14, false], crabs: ['#1f4f5a', 14, false], mirage: ['#7a3a52', 16, false], gators: ['#2c4a2a', 14, true], monks: ['#3a3050', 14, false] };
  const wallAt = q => { const a = 1 - q; return [a * a * -60 + 2 * a * q * 480 + q * q * 1020, a * a * 150 + 2 * a * q * 40 + q * q * 150, Math.atan2(2 * a * (40 - 150) + 2 * q * (150 - 40), 2 * a * 540 + 2 * q * 540)]; };
  const POLE = [.139, .861]; // where the foul lines meet the wall
  function wallPath(c, dy, q0, q1) { c.beginPath(); for (let i = 0; i <= 48; i++) { const p = wallAt(lerp(q0 || 0, q1 === undefined ? 1 : q1, i / 48)); i ? c.lineTo(p[0], p[1] + dy) : c.moveTo(p[0], p[1] + dy); } }
  // the front of the seats down each line, from the foul pole to beside the plate (feet from the plate)
  const SIDE = [[-248, 246], [-205, 170], [-150, 95], [-104, 30], [-74, -22], [-66, -40]];
  const HIGH = {};
  function highStadium(g, night) {
    const phase = UW.ART && UW.ART.seasonPhase ? UW.ART.seasonPhase(g.S) : 'summer', park = g.home ? 'home' : g.T.id;
    const fans = ((g.S.fans || {}).faithful || 10) + ((g.S.fans || {}).trad || 50), occ = Math.round(clamp(.5 + fans / 170, .45, .96) * 10) / 10;
    const key = [park, night ? 1 : 0, phase, occ, g.T.color, LAYER_DPR()].join('|');
    if (HIGH[key]) return HIGH[key];
    const Ld = LAYER_DPR(), cv = document.createElement('canvas'); cv.width = W * Ld; cv.height = H * Ld;
    const c = cv.getContext('2d'); c.scale(Ld, Ld);
    const [col, h, ivy] = WALLS[park] || WALLS.home, cam = CAMS.high, tint = g.home ? '#b8241b' : UW.cleanColor(g.T.color, '#25508f');
    const SHIRT = [tint, tint, '#e9dcc0', '#c9b48c', '#7c6c8f', '#f4f2ec', '#8a94a6', '#e3ae2a'], G = { spring: ['#35804a', '#2a6b3d'], september: ['#5a7440', '#475f33'], offseason: ['#3f6648', '#335540'] }[phase] || ['#30774a', '#265f39'];
    const seatDark = night ? '#1d1828' : '#4c4048', stand = night ? '#2b2436' : '#64555a';
    rect(c, 0, 0, W, H, seatDark);
    // a fan: shoulders and a head, a little dimmer at night
    const fan = (x, y, s, i) => {
      const r = (Math.imul(i + 11, 2654435761) >>> 0), empty = (r % 1000) / 1000 > occ;
      if (empty) { rect(c, x - 1.7 * s, y, 3.4 * s, 1.8 * s, night ? '#3a3148' : '#7b6a6e'); return; }
      rect(c, x - 2 * s, y, 4 * s, 2.8 * s, SHIRT[(r >>> 10) % SHIRT.length]); ellipse(c, x, y - .9 * s, 1.25 * s, 1.4 * s, SKIN[(r >>> 16) % SKIN.length]);
    };
    // outfield seats: an upper deck, its facade, then the bleachers down to the wall
    for (let r = 13; r >= 0; r--) {
      if (r === 7) { // the facade between the decks, with its ribbon board
        wallPath(c, -h / 2 - 9 - r * 6.4 + 1); c.strokeStyle = '#120e1a'; c.lineWidth = 9; c.stroke();
        wallPath(c, -h / 2 - 9 - r * 6.4); c.strokeStyle = night ? '#e3ae2a' : '#b98f2e'; c.lineWidth = 1.4; c.setLineDash([26, 9, 10, 9]); c.stroke(); c.setLineDash([]); continue;
      }
      const dy = -h / 2 - 9 - r * 6.4; wallPath(c, dy + 2.4); c.strokeStyle = r % 2 ? stand : seatDark; c.lineWidth = 6.6; c.stroke();
      for (let i = 0; i < 190; i++) { if (i % 24 === 0) continue; const p = wallAt((i + (r % 2) / 2) / 190); fan(p[0], p[1] + dy, 1, r * 331 + i); }
    }
    const hush = night ? 'rgba(20,14,32,.42)' : 'rgba(84,68,72,.34)'; // the crowd sits back so the players stand out
    rect(c, 0, 0, W, H, hush);
    // everything inside the wall: grass, the warning track, mowing in a diamond cross-hatch
    c.save(); wallPath(c, 0); c.lineTo(1020, H + 20); c.lineTo(-60, H + 20); c.closePath(); c.clip();
    const grass = c.createLinearGradient(0, 100, 0, H); grass.addColorStop(0, G[0]); grass.addColorStop(1, G[1]); rect(c, 0, 0, W, H, grass);
    for (let k = -14; k < 28; k += 2) {
      const a = k * 26, b = a + 26; // bands along each foul line, in feet
      polyW(c, cam, [[a, 0], [b, 0], [b + 420, 420], [a + 420, 420]]); c.fillStyle = 'rgba(255,255,255,.05)'; c.fill();
      polyW(c, cam, [[-a, 0], [-b, 0], [-b - 420, 420], [-a - 420, 420]]); c.fillStyle = 'rgba(0,20,8,.07)'; c.fill();
    }
    wallPath(c, h / 2 + 5); c.strokeStyle = '#a5754a'; c.lineWidth = 11; c.stroke(); wallPath(c, h / 2 + 10.5); c.strokeStyle = 'rgba(70,40,16,.35)'; c.lineWidth = 1; c.stroke();
    drawGround(c, cam, G[0], false);
    c.restore();
    // the wall itself: padding, a yellow home-run line, and either ivy or painted signs that follow the curve
    wallPath(c, 0); c.strokeStyle = '#100d14'; c.lineWidth = h + 3; c.stroke(); wallPath(c, 0); c.strokeStyle = col; c.lineWidth = h; c.stroke();
    if (ivy) for (let i = 0; i < 420; i++) { const p = wallAt(i / 420); ellipse(c, p[0], p[1] + ((i * 7) % (h - 4)) - h / 2 + 3, 3.2, 2.5, ['#3f7d3a', '#2f6a2c', '#4f8f45'][i % 3]); }
    else {
      const ads = adsFor(g); c.textAlign = 'center'; c.textBaseline = 'middle';
      [.21, .33, .44, .56, .67, .79].forEach((q, i) => {
        const txt = ads[i % ads.length], p = wallAt(q); c.font = `700 ${Math.min(9, h - 6)}px "IBM Plex Sans Condensed", "IBM Plex Sans", sans-serif`;
        const w = Math.min(108, c.measureText(txt).width + 12); c.save(); c.translate(p[0], p[1] + .5); c.rotate(p[2]);
        rect(c, -w / 2, -h / 2 + 2, w, h - 4, i % 2 ? '#e3ae2a' : '#f4f2ec'); c.fillStyle = i % 2 ? '#1f1b16' : '#9c1f17'; c.fillText(txt, 0, .5, w - 6); c.restore();
      });
      c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    }
    wallPath(c, -h / 2, POLE[0], POLE[1]); c.strokeStyle = '#f2c34e'; c.lineWidth = 1.8; c.stroke();
    // the seats down both lines, behind a low wall, with a dugout on each side
    [1, -1].forEach(sg => {
      const front = SIDE.map(([u, v]) => proj(cam, u * sg, v)), out = i => [front[i][0] - sg * 420, front[i][1]];
      c.save(); c.beginPath(); c.moveTo(front[0][0], front[0][1]); front.forEach(p => c.lineTo(p[0], p[1])); c.lineTo(out(5)[0], H + 60); c.lineTo(out(0)[0], front[0][1] - 26); c.closePath(); c.fillStyle = seatDark; c.fill(); c.clip();
      for (let r = 0; r < 34; r++) for (let i = 0; i < 74; i++) {
        const q = i / 74 * 5, k = Math.min(4, Math.floor(q)), a = front[k], b = front[k + 1], s = 1 + i / 74 * .75, off = 8 + r * 8.2 * s;
        if (i % 15 === 7) continue; const x = lerp(a[0], b[0], q - k) - sg * off, y = lerp(a[1], b[1], q - k) - off * .1 - 2; if (x > -6 && x < W + 6 && y < H + 6) fan(x, y, s, 9000 + r * 83 + i + (sg > 0 ? 0 : 4000));
      }
      rect(c, -500, 0, W + 1000, H, hush);
      c.restore();
      const trace = dx => { c.beginPath(); front.forEach((p, i) => (i ? c.lineTo(p[0] - sg * dx, p[1]) : c.moveTo(p[0] - sg * dx, p[1]))); };
      trace(1.5); c.strokeStyle = '#100d14'; c.lineWidth = 7; c.stroke(); trace(1.5); c.strokeStyle = col; c.lineWidth = 4.6; c.stroke();
      const d0 = proj(cam, -138 * sg, 78), d1 = proj(cam, -103 * sg, 28); // the dugout: a roof, and the dark bench under it
      c.beginPath(); c.moveTo(d0[0], d0[1] - 4); c.lineTo(d1[0], d1[1] - 6); c.lineTo(d1[0] - sg * 34, d1[1] - 12); c.lineTo(d0[0] - sg * 28, d0[1] - 9); c.closePath(); c.fillStyle = sg > 0 === g.home ? '#7d1a13' : '#2f3b4c'; c.fill(); c.strokeStyle = '#100d14'; c.lineWidth = 1.5; c.stroke();
      c.beginPath(); c.moveTo(d0[0], d0[1] - 4); c.lineTo(d1[0], d1[1] - 6); c.lineTo(d1[0] + sg * 4, d1[1] + 7); c.lineTo(d0[0] + sg * 3, d0[1] + 6); c.closePath(); c.fillStyle = '#0c0a10'; c.fill();
    });
    // the foul poles stand where the chalk meets the wall
    POLE.forEach((q, i) => { const p = wallAt(q); line(c, p[0], p[1] + h / 2, p[0], p[1] - 62, '#1a1508', 4.5); line(c, p[0], p[1] + h / 2, p[0], p[1] - 62, '#f2c34e', 3); c.fillStyle = 'rgba(242,195,78,.4)'; c.fillRect(i ? p[0] - 9 : p[0] + 1.5, p[1] - 60, 7.5, 42); });
    // the light: pooled on the infield at night, a low sun by day; the corners fall away
    const L = c.createRadialGradient(480, 250, 40, 480, 250, 560); L.addColorStop(0, night ? 'rgba(255,246,208,.13)' : 'rgba(255,240,200,.08)'); L.addColorStop(.45, 'rgba(0,0,0,0)'); L.addColorStop(1, night ? 'rgba(4,4,16,.5)' : 'rgba(20,12,4,.22)');
    c.fillStyle = L; c.fillRect(0, 0, W, H);
    const keys = Object.keys(HIGH); if (keys.length > 3) delete HIGH[keys[0]]; // two parks a night is plenty
    return (HIGH[key] = cv);
  }

  const SKIN = ['#f1c9a5', '#e0ac82', '#c68b5f', '#9c6b43', '#6e4a2f'];
  // CAM 1's ballpark, looking in from center field: a backstop behind the plate, and seats that wrap
  // down both lines toward the camera with a dugout on each side. The wall is laid out in feet, like
  // the field, and everything above it follows its line. Three layers, each drawn once: the seating,
  // the fans (in three groups, so they can hop and do the wave), and the wall in front of them.
  const RIM = [[-132, 62], [-122, 46], [-112, 30], [-98, 8], [-84, -13], [-70, -31], [-54, -45], [-36, -54], [-18, -58], [0, -59], [18, -58], [36, -54], [54, -45], [70, -31], [84, -13], [98, 8], [112, 30], [122, 46], [132, 62]].map(([u, v]) => atCF(u, v)).sort((a, b) => a[0] - b[0]);
  const wallY = x => { let i = 1; while (i < RIM.length - 1 && RIM[i][0] < x) i++; const a = RIM[i - 1], b = RIM[i]; return lerp(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]), 0, 1)); };
  const sizeAt = x => { let i = 1; while (i < RIM.length - 1 && RIM[i][0] < x) i++; const a = RIM[i - 1], b = RIM[i]; return lerp(a[2], b[2], clamp((x - a[0]) / (b[0] - a[0]), 0, 1)); };
  const tiltAt = x => Math.atan2(wallY(x + 6) - wallY(x - 6), 12);
  const RIMTOP = 60, WALLH = 13, ROWH = 7.6, BOWLH = 252, DECK = [6, 14]; // where the bowl ends, and the rows where a deck begins
  const rowUp = r => WALLH + 5 + r * ROWH + (r >= DECK[0] ? 9 : 0) + (r >= DECK[1] ? 9 : 0);
  const fanOut = (x, r) => 497 + (x - 497) * (1 + r * .011); // the aisles spread as they climb
  function along(c, dy, x0, x1) { c.beginPath(); for (let x = x0 === undefined ? -8 : x0, e = x1 === undefined ? W + 8 : x1; ; x = Math.min(e, x + 8)) { const y = wallY(x) - dy * sizeAt(x); x === (x0 === undefined ? -8 : x0) ? c.moveTo(x, y) : c.lineTo(x, y); if (x >= e) break; } }
  let SEATS = null;
  function seats() {
    if (SEATS) return SEATS;
    SEATS = [];
    for (let r = 22; r >= 0; r--) for (let k = 0; k < 104; k++) {
      if (k % 17 === 8) continue; // the aisles
      const x0 = -20 + (k + (r % 2) * .5) * 9.7, x = fanOut(x0, r), s = sizeAt(clamp(x, 0, W)), y = wallY(clamp(x, 0, W)) - rowUp(r) * s;
      if (x < -10 || x > W + 10 || y < RIMTOP + 7) continue;
      SEATS.push([x, y, s, (Math.imul(r * 211 + k + 5, 2654435761) >>> 0)]);
    }
    return SEATS;
  }
  const HUSH = night => (night ? 'rgba(22,15,36,.40)' : 'rgba(84,68,72,.26)'); // the crowd sits back so the players stand out
  const bowlTint = g => (g.home ? '#b8241b' : UW.cleanColor(g.T.color, '#25508f'));
  function bowlSeats(g, night) {
    const col = bowlTint(g);
    return still('bowl', [col, night ? 1 : 0].join('|'), W, BOWLH, c => {
      const bay = night ? '#251e31' : '#57484c', riser = night ? '#352b45' : '#74636a', seat = UW.FIG.shadeOf(col, night ? .42 : .62), step = night ? '#4b4059' : '#9a8a88', face = night ? '#15101f' : '#3c3036';
      c.save(); c.beginPath(); c.rect(0, RIMTOP, W, BOWLH); c.clip();
      rect(c, 0, RIMTOP, W, BOWLH, bay);
      for (let r = 23; r >= 0; r--) { along(c, rowUp(r) - 3.4); c.strokeStyle = riser; c.lineWidth = 1.3; c.stroke(); }
      seats().forEach(([x, y, s]) => rect(c, x - 2.7 * s, y - .6 * s, 5.4 * s, 3.4 * s, seat)); // every seat, for the ones nobody is in
      // stairs down each aisle, and the way out at the back of the lower deck
      for (let k = 8; k < 104; k += 17) for (let r = 0; r < 23; r++) {
        const x = fanOut(-20 + (k + .25) * 9.7, r); if (x < -8 || x > W + 8) continue;
        const s = sizeAt(clamp(x, 0, W)), y = wallY(clamp(x, 0, W)) - rowUp(r) * s;
        for (let j = 0; j < 2; j++) rect(c, x - 2.6 * s, y - 1 * s + j * 3.6 * s, 5.2 * s, 1.5 * s, step);
        if (r === DECK[0] - 1 || r === DECK[1] - 1) { rect(c, x - 5 * s, y - 5.5 * s, 10 * s, 8 * s, '#0d0a13'); rect(c, x - 5 * s, y - 6.5 * s, 10 * s, 1.4 * s, step); }
      }
      // the fronts of the decks, each with a ribbon board
      DECK.forEach(d => {
        along(c, rowUp(d) - 9.4); c.strokeStyle = face; c.lineWidth = 9; c.stroke();
        along(c, rowUp(d) - 9); c.strokeStyle = night ? '#e3ae2a' : '#c79a35'; c.lineWidth = 1.7; c.setLineDash([34, 8, 14, 8, 22, 8]); c.stroke(); c.setLineDash([]);
        along(c, rowUp(d) - 4.6); c.strokeStyle = night ? '#6d617d' : '#b9aca8'; c.lineWidth = .9; c.stroke(); // the rail
      });
      c.fillStyle = HUSH(night); c.fillRect(0, RIMTOP, W, BOWLH);
      // the roof line
      rect(c, 0, RIMTOP - 1, W, 6, face); rect(c, 0, RIMTOP + 4.5, W, 1.2, night ? '#4b4059' : '#a4949a');
      for (let x = 24; x < W; x += 48) rect(c, x, RIMTOP + 5, 2, 9, face);
      c.restore();
    });
  }
  // one of three groups of fans; `up` has their arms in the air
  function bowlFans(g, night, occ, grpNo, up) {
    const col = bowlTint(g);
    return still(`fans${grpNo}${up ? 'u' : ''}`, [col, night ? 1 : 0, Math.round(occ * 20)].join('|'), W, BOWLH, c => {
      const SHIRT = [col, col, '#e9dcc0', '#c9b48c', '#7c6c8f', '#f4f2ec', '#8a94a6', '#e3ae2a', '#5f7a68'], HAIR = ['#2a1d15', '#4a3220', '#1c1a1f', '#8a6a3c', '#9a9088'];
      const full = Math.round(occ * 20) / 20;
      seats().forEach(([x, y, s, h], n) => {
        if (n % 3 !== grpNo || (h % 1000) / 1000 > full) return;
        const shirt = SHIRT[(h >>> 10) % SHIRT.length], skin = SKIN[(h >>> 14) % SKIN.length], cap = (h >>> 17) % 3;
        if (up && (h >>> 20) % 3) { c.strokeStyle = skin; c.lineWidth = 1.1 * s; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 2.4 * s, y + 1.4 * s); c.lineTo(x - 3.3 * s, y - 4 * s); c.moveTo(x + 2.4 * s, y + 1.4 * s); c.lineTo(x + 3.3 * s, y - 4 * s); c.stroke(); }
        c.fillStyle = shirt; c.beginPath(); c.moveTo(x - 3.1 * s, y + 4.6 * s); c.quadraticCurveTo(x - 3.2 * s, y + .9 * s, x, y + .8 * s); c.quadraticCurveTo(x + 3.2 * s, y + .9 * s, x + 3.1 * s, y + 4.6 * s); c.closePath(); c.fill();
        ellipse(c, x, y - .8 * s, 1.7 * s, 2 * s, skin);
        c.fillStyle = cap === 0 ? col : cap === 1 ? '#25304a' : HAIR[(h >>> 22) % HAIR.length]; c.beginPath(); c.ellipse(x, y - 1.2 * s, 1.85 * s, 1.8 * s, 0, Math.PI, 0); c.fill();
      });
      c.globalCompositeOperation = 'source-atop'; c.fillStyle = HUSH(night); c.fillRect(0, 0, W, BOWLH);
    });
  }
  // the wall, its painted signs, the screen behind the plate, the press box and both dugouts
  function bowlFront(g, night, oursK, theirsK) {
    const ads = adsFor(g), col = (WALLS[g.home ? 'home' : g.T.id] || WALLS.home)[0];
    return still('front', [g.home ? 1 : 0, g.T.id, night ? 1 : 0, ads.join(), oursK.jersey, theirsK.jersey].join('|'), W, BOWLH, c => {
      // the press box, set into the front of the upper deck behind the plate
      const px = 497, py = wallY(px) - (rowUp(DECK[0]) - 1) * sizeAt(px);
      rect(c, px - 106, py - 5, 212, 17, '#17121f'); rect(c, px - 110, py - 7, 220, 3, night ? '#5a4f6a' : '#8f8086'); rect(c, px - 106, py + 11, 212, 1.6, '#0c0a10');
      for (let i = 0; i < 9; i++) {
        const x = px - 102 + i * 23; rect(c, x, py - 2.5, 20, 11.5, night ? '#e9c878' : '#a8c4d2'); if (night) rect(c, x, py - 2.5, 20, 3, '#f8e6b4'); else { c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.moveTo(x + 3, py + 9); c.lineTo(x + 9, py - 2.5); c.lineTo(x + 13, py - 2.5); c.lineTo(x + 7, py + 9); c.fill(); }
        if (i % 3 !== 1) { const q = x + 6 + (i * 5) % 8; ellipse(c, q, py + 3, 2.2, 2.5, '#2a2230'); c.fillStyle = '#2a2230'; c.beginPath(); c.ellipse(q, py + 9.4, 4.2, 4.2, 0, Math.PI, 0); c.fill(); rect(c, q + 4, py + 6, 4, 3, '#2a2230'); }
      }
      // the padded wall
      c.beginPath(); for (let x = -8; x <= W + 8; x += 8) { const y = wallY(x) - WALLH * sizeAt(x); x === -8 ? c.moveTo(x, y) : c.lineTo(x, y); }
      for (let x = W + 8; x >= -8; x -= 8) c.lineTo(x, wallY(x) + 1.5); c.closePath(); c.fillStyle = col; c.fill();
      along(c, WALLH + .4); c.strokeStyle = '#0f0c14'; c.lineWidth = 2.6; c.stroke(); along(c, WALLH - 1); c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 1; c.stroke();
      for (let x = 6; x < W; x += 30) { const y = wallY(x), s = sizeAt(x); line(c, x, y, x, y - (WALLH - 1.5) * s, 'rgba(0,0,0,.24)', 1); }
      along(c, .4); c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 2.2; c.stroke();
      // painted signs: three behind the plate, one beyond each dugout
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 8.6px "IBM Plex Sans Condensed", "IBM Plex Sans", sans-serif';
      [[398, 100], [506, 104], [612, 100], [54, 88], [908, 82]].forEach(([x, w], i) => {
        const txt = ads[i % ads.length], y = wallY(x) - WALLH * sizeAt(x) / 2 + .4; c.save(); c.translate(x, y); c.rotate(tiltAt(x));
        rect(c, -w / 2 - 1, -5.6, w + 2, 11.2, 'rgba(0,0,0,.35)'); rect(c, -w / 2, -4.9, w, 9.8, i % 2 ? '#dba92e' : '#efece2'); c.fillStyle = i % 2 ? '#1f1b16' : '#9c1f17'; c.fillText(txt, 0, .6, w - 8); c.restore();
      });
      c.textAlign = 'left'; c.textBaseline = 'alphabetic';
      // the dugouts, cut into the wall: a roof, the bench in the dark, and the team at the rail
      [[122, 262, theirsK, 3], [724, 842, oursK, 7]].forEach(([x0, x1, K, seed]) => {
        const edge = (dy, back) => { const o = []; for (let i = 0; i <= 10; i++) { const x = lerp(x0, x1, i / 10); o.push([x, wallY(x) - dy * sizeAt(x)]); } return back ? o.reverse() : o; };
        poly(c, edge(23).concat(edge(1, true)), '#0c0911');
        const lit = edge(20).concat(edge(12, true)); poly(c, lit, night ? '#4a3a2a' : '#33291f'); // the back wall, under the bench lights
        for (let i = 0; i < 8; i++) {
          const x = lerp(x0, x1, (i + .7 + hash2(seed, i) * .5) / 8.6), y = wallY(x), s = sizeAt(x), skin = SKIN[Math.floor(hash2(i, seed) * 5)], coat = hash2(seed + 1, i) > .72 ? '#2c3445' : K.jersey;
          c.fillStyle = coat; c.beginPath(); c.moveTo(x - 4.4 * s, y - 3 * s); c.quadraticCurveTo(x - 4.6 * s, y - 11.6 * s, x, y - 11.8 * s); c.quadraticCurveTo(x + 4.6 * s, y - 11.6 * s, x + 4.4 * s, y - 3 * s); c.fill();
          ellipse(c, x, y - 14 * s, 2.4 * s, 2.8 * s, skin); c.fillStyle = K.cap; c.beginPath(); c.ellipse(x, y - 14.6 * s, 2.6 * s, 2.5 * s, 0, Math.PI, 0); c.fill(); rect(c, x - 2.8 * s, y - 15 * s, 5.6 * s, 1.1 * s, UW.FIG.shadeOf(K.cap, .6));
        }
        poly(c, edge(20).concat(edge(2, true)), 'rgba(10,6,14,.30)');
        poly(c, edge(6.6).concat(edge(5.2, true)), '#cfc6b4'); for (let i = 0; i <= 6; i++) { const x = lerp(x0 + 2, x1 - 2, i / 6), y = wallY(x), s = sizeAt(x); line(c, x, y, x, y - 6 * s, '#b3a995', 1.2); } // the rail
        poly(c, edge(26).concat(edge(21.4, true)), UW.FIG.shadeOf(K.jersey, night ? .72 : .86)); poly(c, edge(26.4).concat(edge(25.2, true)), 'rgba(255,255,255,.3)'); poly(c, edge(21.8).concat(edge(20.6, true)), '#0c0911');
        [x0, x1].forEach(x => { const y = wallY(x), s = sizeAt(x); line(c, x, y, x, y - 23 * s, '#1a1520', 3); });
      });
      // the screen behind the plate: posts, cables, and a net you only just notice
      c.save(); c.beginPath(); for (let x = 330; x <= 664; x += 8) { const y = wallY(x) - WALLH * sizeAt(x); x === 330 ? c.moveTo(x, y) : c.lineTo(x, y); } c.lineTo(664, 86); c.lineTo(330, 86); c.closePath(); c.clip();
      c.strokeStyle = 'rgba(16,12,22,.20)'; c.lineWidth = .5; c.beginPath(); for (let i = -30; i < 160; i++) { c.moveTo(330 + i * 4, 84); c.lineTo(330 + i * 4 + 64, 148); c.moveTo(330 + i * 4 + 64, 84); c.lineTo(330 + i * 4, 148); } c.stroke(); c.restore();
      [330, 414, 580, 664].forEach(x => { const y = wallY(x) - WALLH * sizeAt(x); line(c, x, y, x, 86, '#120e18', 2); line(c, x - .5, y, x - .5, 86, 'rgba(255,255,255,.2)', .6); }); line(c, 330, 86.5, 664, 86.5, 'rgba(18,14,24,.75)', 1);
    });
  }
  // the fans, sitting, swaying, waving or on their feet
  function drawFans(c, g, night, occ, secs, mood) {
    const live = !rm(), sway = live ? Math.sin(secs * .18) * 1.6 : 0;
    for (let n = 0; n < 3; n++) {
      const L = bowlFans(g, night, occ, n, mood.standing || (mood.rally && n === 0)), k = L.width / W;
      const hop = !live ? (mood.standing ? -2 : 0) : mood.standing ? -2 - Math.abs(Math.sin(secs * 7 + n * 1.1)) * 2.4 : mood.rally && n === 0 ? -1.4 + Math.sin(secs * 8) * 1.4 : Math.sin(secs * .7 + n * 2.1) * .35;
      if (!mood.waving || !live || lo()) { c.drawImage(L, sway * (n - 1), hop, W, BOWLH); continue; }
      const w0 = Math.max(0, Math.floor((mood.waveX - 60) / 12) * 12), w1 = Math.min(W, w0 + 120); // the wave: a band of narrow strips, lifted
      if (w0 > 0) c.drawImage(L, 0, 0, w0 * k, BOWLH * k, 0, hop, w0, BOWLH);
      for (let x = w0; x < w1; x += 12) c.drawImage(L, x * k, 0, 12 * k, BOWLH * k, x, hop - 6 * Math.max(0, Math.cos((x + 6 - mood.waveX) / 60 * Math.PI / 2)), 12, BOWLH);
      if (w1 < W) c.drawImage(L, w1 * k, 0, (W - w1) * k, BOWLH * k, w1, hop, W - w1, BOWLH);
    }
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
    // the on-deck circles, and the coaches' boxes
    [1, -1].forEach(sg => { polyW(c, cam, circleW(sg * 38, -25, 4.6, 28)); c.fillStyle = '#ba8655'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1; c.stroke(); });
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.2; [1, -1].forEach(sg => { c.beginPath(); [[70, 62], [80, 52], [68, 40], [58, 50]].forEach(([u, v], i) => { const q = proj(cam, sg * u, v - 4); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); c.stroke(); });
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
    c.beginPath(); for (let x = -8; x <= W + 8; x += 8) { const y = wallY(x) + 1.5; x === -8 ? c.moveTo(x, y) : c.lineTo(x, y); } c.lineTo(W + 8, H); c.lineTo(-8, H); c.closePath(); c.clip();
    rect(c, 0, 130, W, H - 130, grass);
    drawGround(c, CAMS.cf, grass, true);
    along(c, -5); c.strokeStyle = DIRT; c.lineWidth = 9; c.stroke(); along(c, -9.6); c.strokeStyle = DIRT_EDGE; c.lineWidth = 1; c.stroke(); // the track along the wall
    const under = c.createLinearGradient(0, 140, 0, 250); under.addColorStop(0, 'rgba(0,16,8,.24)'); under.addColorStop(1, 'rgba(0,16,8,0)'); c.fillStyle = under; c.fillRect(0, 130, W, 120); // it is darker under the stands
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
    LL: [216, 200, 'LF'], RL: [744, 200, 'RF'], LCg: [360, 150, 'CF'], RCg: [600, 150, 'CF'], LW: [236, 132, 'LF'], CW: [480, 120, 'CF'], RW: [724, 132, 'RF'],
    HOLE: [326, 226, 'LF'], EYE: [640, 230, 'RF'] };
  const INFIELD = new Set(['P', 'C', 'FOUL', '1B', '2B', 'SS', '3B']);
  // Read a play-by-play line: what kind of ball in play, and where it went
  B.classify = text => {
    const s = String(text || '').replace(/<[^>]+>/g, ''), has = r => r.test(s);
    let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    let kind = null;
    if (has(/double play|fielder's choice/)) kind = 'DP';
    else if (has(/triple|slides into third/)) kind = '3B';
    else if (has(/\bdoubles?\b|for two|splits the outfielders/)) kind = '2B';
    else if (has(/singles|single\b|bloops|slaps|chops one over|flares|dunks|beats out|seeing-eye|through the hole/)) kind = '1B';
    else if (has(/grounds|grounder|chops one to|bounces out|rolls over|is thrown out/)) kind = 'GB';
    else if (has(/lines out|scorches a liner/)) kind = 'LO';
    else if (has(/flies|fly\b|pops|skies/)) kind = 'FB';
    if (!kind) return null;
    let at;
    if (kind === 'GB' || kind === 'DP') at = has(/pitcher|mound/) ? 'P' : has(/to first/) ? '1B' : has(/to second/) ? '2B' : has(/to third/) ? '3B' : 'SS';
    else if (kind === 'LO') at = has(/pitcher/) ? 'P' : has(/first/) ? '1B' : has(/second/) ? '2B' : has(/third/) ? '3B' : has(/center/) ? 'CF' : has(/left/) ? 'LF' : has(/right/) ? 'RF' : 'SS';
    else if (kind === 'FB') at = has(/foul/) ? 'FOUL' : has(/catcher/) ? 'C' : has(/to second/) ? '2B' : has(/to short/) ? 'SS' : has(/to first/) ? '1B' : has(/to third/) ? '3B' : has(/warning|the track/) ? (has(/left/) ? 'LW' : has(/right/) ? 'RW' : 'CW') : has(/shallow left/) ? 'LFs' : has(/left/) ? 'LF' : has(/right/) ? 'RF' : 'CF';
    else if (kind === '1B') at = has(/bunt|\bto short\b|\bto third\b/) ? '3B' : has(/front of the right|shallow right/) ? 'RFs' : has(/short left/) ? 'LFs' : has(/through the hole|left side/) ? 'HOLE' : has(/seeing-eye|right side/) ? 'EYE' : has(/to left|into left|left field/) ? 'LF' : has(/to right|into right/) ? 'RF' : has(/shallow center|over the mound/) ? 'CFs' : has(/down the line/) ? (h % 2 ? 'LL' : 'RL') : has(/slow roller/) ? '3B' : 'CF';
    else if (kind === '2B') at = has(/left(-field)? (corner|line)|third baseman/) ? 'LL' : has(/right(-field)? (corner|line)/) ? 'RL' : has(/left-center/) ? 'LCg' : has(/right-center/) ? 'RCg' : has(/wall in center/) ? 'CW' : has(/gap|splits/) ? (h % 2 ? 'LCg' : 'RCg') : has(/down the line|corner/) ? (h % 2 ? 'LL' : 'RL') : has(/wall/) ? (h % 2 ? 'LW' : 'RW') : 'RCg';
    else at = has(/right(-field)? corner/) ? 'RL' : has(/left-field line/) ? 'LL' : has(/left-center/) ? 'LCg' : has(/right-center/) ? 'RCg' : h % 2 ? 'RL' : 'LCg';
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
    const d = clamp(k, 0, 1) * n, sg = Math.min(from + n - 1, from + Math.floor(d)), q = d - (sg - from);
    const a = HB[Math.min(sg, 4)], b = HB[Math.min(sg + 1, 4)];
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
    c.drawImage(highStadium(g, night), 0, 0, W, H);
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
  // Shots that never change within a game are drawn once, and again only when their key does
  const STILLS = {};
  function still(name, key, w, h, paint) {
    const Ld = LAYER_DPR(), k = key + '|' + Ld;
    if (STILLS[name] && STILLS[name].key === k) return STILLS[name].cv;
    const cv = document.createElement('canvas'); cv.width = w * Ld; cv.height = h * Ld;
    const c = cv.getContext('2d'); c.scale(Ld, Ld); paint(c);
    STILLS[name] = { key: k, cv };
    return cv;
  }
  const hash2 = (a, b) => { const q = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return q - Math.floor(q); };
  function poly(c, pts, f) { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); if (f) { c.fillStyle = f; c.fill(); } }

  // The ballpark and the town around it from straight above, 1060 units square with the park in the middle
  const SKYHIGH = 530;
  function aerial(c, g, night) {
    const col = g.home ? '#b8241b' : g.T.color || '#b8241b', id = g.home ? 'home' : g.T.id, R = SKYHIGH;
    const pick = (list, h) => list[Math.floor(h * list.length) % list.length];
    c.translate(R, R);
    rect(c, -R, -R, 2 * R, 2 * R, night ? '#1d212c' : '#878a87');
    // the street grid: blocks of roofs with shadows, a green square here and there
    const ROOF = night ? ['#2c3140', '#343848', '#272b38', '#3a3a46', '#2f3646'] : ['#a99386', '#8f9ba4', '#b9ae9b', '#9b7c6c', '#7f8b90', '#c5bcab', '#a5a8a2'];
    for (let bx = -5; bx <= 5; bx++) for (let by = -6; by <= 6; by++) {
      const x0 = bx * 108 - 46, y0 = by * 84 - 34, h = hash2(bx, by);
      rect(c, x0 - 2, y0 - 2, 96, 72, night ? '#2a2e39' : '#a9aba4');
      if (h < .16) { // a park
        rect(c, x0, y0, 92, 68, night ? '#1b3226' : '#5f8a54');
        line(c, x0, y0 + 68, x0 + 92, y0, night ? '#2f3a34' : '#c9bb98', 4);
        for (let i = 0; i < 16; i++) { const tx = x0 + 6 + hash2(i, bx * 7 + by) * 80, ty = y0 + 6 + hash2(by * 5 + i, bx) * 56; ellipse(c, tx + 2, ty + 3, 6, 6, 'rgba(0,0,0,.22)'); ellipse(c, tx, ty, 6, 6, night ? '#223f2f' : i % 3 ? '#3f6b3d' : '#4d7c48'); }
        continue;
      }
      const n = 2 + Math.floor(h * 10) % 3, w = 92 / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) {
        const q = hash2(bx * 13 + i, by * 17 + j), x = x0 + i * w + 2, y = y0 + j * 34 + 2, bw = w - 4 - q * 5, bh = 30 - q * 6, tall = 2 + q * 7;
        if (!night) poly(c, [[x + bw, y], [x + bw + tall, y + tall], [x + bw + tall, y + bh + tall], [x + tall, y + bh + tall], [x, y + bh], [x + bw, y + bh]], 'rgba(20,24,34,.36)');
        rect(c, x, y, bw, bh, pick(ROOF, hash2(q * 91, i + j)));
        rect(c, x, y, bw, 1.4, night ? 'rgba(255,255,255,.08)' : 'rgba(255,255,255,.4)'); rect(c, x, y, 1.4, bh, night ? 'rgba(255,255,255,.06)' : 'rgba(255,255,255,.28)');
        rect(c, x + 4 + q * 6, y + 5 + q * 8, 6, 5, night ? 'rgba(0,0,0,.25)' : 'rgba(255,255,255,.3)'); rect(c, x + bw - 9, y + bh - 9, 4, 4, 'rgba(0,0,0,.22)');
        if (night) for (let k = 0; k < 4; k++) if (hash2(k + q * 50, i + by) > .45) rect(c, x + 2 + k * (bw - 4) / 4, y + bh, 2.4, 1.8, '#f0c96a');
      }
    }
    // traffic: cars by day, headlights and tail lights by night
    for (let bx = -5; bx <= 6; bx++) for (let i = 0; i < 26; i++) { const x = bx * 108 - 54 + (i % 2 ? 2 : -3), y = -R + hash2(i, bx + 40) * 2 * R; if (night) { rect(c, x, y, 1.6, 2.6, i % 2 ? '#fff0c0' : '#e0483a'); } else rect(c, x - 1, y, 3, 6, pick(['#f4f2ec', '#b8241b', '#2d4f7c', '#1f1b16', '#d8d2c4'], hash2(bx, i))); }
    for (let by = -6; by <= 7; by++) for (let i = 0; i < 26; i++) { const y = by * 84 - 41 + (i % 2 ? 2 : -3), x = -R + hash2(by + 60, i) * 2 * R; if (night) { rect(c, x, y, 2.6, 1.6, i % 2 ? '#fff0c0' : '#e0483a'); } else rect(c, x, y - 1, 6, 3, pick(['#f4f2ec', '#e3ae2a', '#2d4f7c', '#1f1b16', '#d8d2c4'], hash2(i, by))); }
    if (night) for (let bx = -5; bx <= 6; bx++) for (let by = -6; by <= 7; by++) { const x = bx * 108 - 54, y = by * 84 - 41; ellipse(c, x, y, 17, 17, 'rgba(255,205,120,.1)'); ellipse(c, x, y, 8, 8, 'rgba(255,215,140,.16)'); ellipse(c, x, y, 1.6, 1.6, '#ffe9b0'); }
    if (['home', 'crabs', 'gators', 'pilgrims'].includes(id)) { // the harbor
      const shore = y => 372 + Math.sin(y * .011) * 26 + Math.sin(y * .037) * 7, edge = [];
      for (let y = -R; y <= R; y += 12) edge.push([shore(y), y]);
      poly(c, edge.map(p => [p[0] - 7, p[1]]).concat([[R, R], [R, -R]]), night ? '#343a46' : '#c4b897');
      poly(c, edge.concat([[R, R], [R, -R]]), night ? '#111a2a' : id === 'gators' ? '#5b7a5c' : '#4a7f98');
      for (let i = 0; i < 70; i++) { const y = -R + hash2(i, 3) * 2 * R, x = shore(y) + 14 + hash2(4, i) * 130; rect(c, x, y, 9 + hash2(i, 9) * 12, 1.2, night ? 'rgba(160,190,230,.16)' : 'rgba(255,255,255,.3)'); }
      [-300, -150, 60, 240].forEach((y, i) => { rect(c, shore(y) - 8, y, 62, 9, night ? '#4a4038' : '#a08660'); rect(c, shore(y) + 20, y + 13, 24, 8, i % 2 ? '#f4f2ec' : '#b8241b'); rect(c, shore(y) + 25, y + 15, 9, 4, '#2d4f7c'); });
    }
    // the parking lots
    rect(c, -268, -242, 536, 484, night ? '#272b35' : '#6d716f');
    for (let row = 0; row < 27; row++) for (let i = 0; i < 64; i++) {
      const x = -262 + i * 8.3, y = -236 + row * 17.6; if (Math.hypot(x, y * 1.08) < 214) continue;
      if (row % 3 === 2) continue; // the lanes
      rect(c, x - 1, y, .6, 12, night ? 'rgba(255,255,255,.1)' : 'rgba(255,255,255,.34)');
      if (hash2(row, i) > .16) { rect(c, x + 1.4, y + 2.6, 5, 9, 'rgba(0,0,0,.28)'); rect(c, x + .6, y + 1.4, 5, 9, pick(night ? ['#3d4454', '#565a66', '#4a3434', '#2b3140'] : ['#e9e5da', '#b8241b', '#35557f', '#2a2825', '#9ea4a6', '#d8b04a', '#f4f2ec'], hash2(i, row * 3))); rect(c, x + 1.2, y + 4, 3.8, 2, 'rgba(15,22,32,.6)'); }
    }
    // ---- the park itself, laid out in feet: home plate low in the frame, center field up
    const K = .56, F = (u, v) => [u * K, 92 - v * K], rad = th => 330 + 70 * Math.cos(2 * th);
    const wall = []; for (let i = 0; i <= 60; i++) { const th = (i / 60 - .5) * Math.PI / 2; wall.push(F(Math.sin(th) * rad(th), Math.cos(th) * rad(th))); }
    const off = (d, o, s) => [s * (d + o) * .7071, (d - o) * .7071];
    const ctl = [off(330, 5, -1), off(255, 14, -1), off(170, 34, -1), off(90, 50, -1), off(20, 56, -1), [0, -62], off(20, 56, 1), off(90, 50, 1), off(170, 34, 1), off(255, 14, 1), off(330, 5, 1)];
    const bowl = []; // a smooth line through those points, with the outward direction at each step
    for (let i = 0; i < ctl.length - 1; i++) for (let s = 0; s < 14; s++) {
      const q = s / 14, a = ctl[Math.max(0, i - 1)], b = ctl[i], d = ctl[i + 1], e = ctl[Math.min(ctl.length - 1, i + 2)];
      bowl.push(F(...[0, 1].map(j => .5 * (2 * b[j] + (d[j] - a[j]) * q + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * q * q + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * q * q * q))));
    }
    bowl.push(F(...ctl[ctl.length - 1]));
    const norm = (L, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / m, -(b[0] - a[0]) / m]; };
    const out = (L, i, o, sgn) => { const n = norm(L, i); return [L[i][0] + n[0] * o * sgn, L[i][1] + n[1] * o * sgn]; };
    const ring = (L, o1, o2, f, sgn, a, b) => { const p = [], z = []; for (let i = a || 0; i <= (b === undefined ? L.length - 1 : b); i++) { p.push(out(L, i, o1, sgn)); z.push(out(L, i, o2, sgn)); } poly(c, p.concat(z.reverse()), f); };
    const SG = -1, OF = 1; // which side of each line is away from the field
    c.save(); c.translate(11, 13); ring(bowl, 0, 64, night ? 'rgba(0,0,0,.4)' : 'rgba(18,22,32,.38)', SG); ring(wall, 0, 34, night ? 'rgba(0,0,0,.4)' : 'rgba(18,22,32,.38)', OF); c.restore();
    const seat = night ? '#3b3342' : '#5d4c4a', aisle = night ? '#6d6470' : '#b3a897';
    ring(bowl, 0, 64, night ? '#524a58' : '#cfc6b4', SG); ring(bowl, 36, 60, seat, SG); ring(bowl, 31, 36, aisle, SG); ring(bowl, 3, 31, seat, SG);
    ring(wall, 0, 34, night ? '#524a58' : '#cfc6b4', OF, 2, 58); ring(wall, 5, 30, seat, OF, 3, 23); ring(wall, 5, 30, seat, OF, 37, 57);
    const SHIRT = ['#e9dcc0', col, '#e3ae2a', '#7c6c8f', '#f4f2ec', '#c98f6a', col];
    const fans = (L, o1, o2, sgn, a, b) => { for (let i = a; i < b; i++) for (let o = o1; o < o2; o += 3.6) for (let s = 0; s < 2; s++) {
      const h = hash2(i * 3 + s, o + sgn * 9); if (h < .2) continue;
      const p = out(L, i, o, sgn), q = L[Math.min(L.length - 1, i + 1)], r = L[i]; rect(c, p[0] + (q[0] - r[0]) * s / 2 - .9, p[1] + (q[1] - r[1]) * s / 2 - .9, 1.9, 1.9, pick(SHIRT, h * 5 % 1)); } };
    fans(bowl, 5, 30, SG, 0, bowl.length - 1); fans(bowl, 38, 59, SG, 0, bowl.length - 1); fans(wall, 7, 29, OF, 3, 23); fans(wall, 7, 29, OF, 37, 57);
    for (let i = 7; i < bowl.length - 4; i += 11) { const a = out(bowl, i, 3, SG), b = out(bowl, i, 60, SG); line(c, a[0], a[1], b[0], b[1], aisle, 1.5); } // the stairs
    ring(bowl, 60, 64, night ? '#77707e' : '#efe8d8', SG);
    rect(c, -44, -143 - 26, 88, 25, '#17352a'); rect(c, -38, -143 - 44, 76, 17, '#14161c'); rect(c, -34, -143 - 41, 68, 11, col); rect(c, -30, -143 - 37, 40, 3, '#ffd36b'); // batter's eye, and the board above it
    // the field
    c.save(); poly(c, wall.concat(bowl.slice().reverse())); c.clip();
    rect(c, -R, -R, 2 * R, 2 * R, night ? '#2f7a45' : '#3f8a4a');
    c.save(); c.translate(0, 92); c.rotate(-Math.PI / 4);
    for (let i = -8; i < 16; i++) { rect(c, i * 36, -420, 18, 640, 'rgba(255,255,255,.075)'); rect(c, -260, -i * 36, 680, 18, 'rgba(255,255,255,.075)'); }
    c.restore();
    c.lineJoin = 'round'; c.strokeStyle = '#b98556'; c.lineWidth = 17; poly(c, wall.concat(bowl.slice().reverse())); c.stroke();
    c.strokeStyle = night ? '#17442c' : '#1d4a2c'; c.lineWidth = 3.4; c.stroke();
    const dirt = '#bd8453', mound = F(0, 60.5), grass = night ? '#348049' : '#46904f';
    c.save(); poly(c, [F(0, -16), F(300, 284), F(-300, 284)]); c.clip(); ellipse(c, mound[0], mound[1], 95 * K, 95 * K, dirt); c.restore();
    poly(c, [F(0, 9), F(54.5, 63.6), F(0, 118), F(-54.5, 63.6)], grass);
    [[0, 0, 13], [63.6, 63.6, 10], [0, 127.3, 11], [-63.6, 63.6, 10]].forEach(([u, v, r]) => ellipse(c, ...F(u, v), r * K, r * K, dirt));
    ellipse(c, mound[0], mound[1], 9 * K, 9 * K, dirt); rect(c, mound[0] - 1.6, mound[1] - .6, 3.2, 1.2, '#f6f1e2');
    [1, -1].forEach(s => { const a = F(0, 0), b = F(s * 233, 233); line(c, a[0], a[1], b[0], b[1], '#f6f1e2', 1.3); });
    [[63.6, 63.6], [0, 127.3], [-63.6, 63.6], [0, 0]].forEach(([u, v]) => { const p = F(u, v); c.save(); c.translate(p[0], p[1]); c.rotate(Math.PI / 4); rect(c, -1.8, -1.8, 3.6, 3.6, '#fffaf0'); c.restore(); });
    [1, -1].forEach(s => { const p = F(...off(78, 47, s)); c.save(); c.translate(p[0], p[1]); c.rotate(-s * Math.PI / 4); rect(c, -19, -4, 38, 8, '#22201e'); rect(c, -19, -4, 38, 1.8, s > 0 ? col : '#d8d2c4'); c.restore(); }); // the dugouts
    // nine men and an umpire, with their shadows
    [[0, 60.5], [0, -6], [60, 84], [32, 128], [-32, 128], [-60, 84], [-155, 232], [0, 296], [155, 232]].concat([[0, -12], [3, 1]]).forEach(([u, v], i) => {
      const p = F(u, v); line(c, p[0], p[1], p[0] + (night ? 3 : 5), p[1] + (night ? 3 : 6), 'rgba(10,20,14,.4)', 2.4);
      ellipse(c, p[0], p[1], 2.5, 2.5, i === 9 ? '#22262b' : i === 10 ? '#d8d2c4' : '#f4f2ec'); ellipse(c, p[0], p[1] - .2, 1.5, 1.5, i === 9 ? '#0f1114' : i === 10 ? '#2d4f7c' : col);
    });
    c.restore();
    // light towers on the roof
    [10, 38, 66, 74, 102, 130].forEach(i => {
      const p = out(bowl, i, 67, SG), n = norm(bowl, i);
      if (!night) line(c, p[0], p[1], p[0] + 24, p[1] + 28, 'rgba(18,22,32,.34)', 3);
      c.save(); c.translate(p[0], p[1]); c.rotate(Math.atan2(n[1], n[0])); rect(c, -3.5, -10, 7, 20, '#2a2a30'); for (let j = 0; j < 4; j++) rect(c, -2, -8.6 + j * 4.6, 4, 3.4, night ? '#fff6d0' : '#cfd6da'); c.restore();
      if (night) { const gl = c.createRadialGradient(p[0], p[1], 2, p[0], p[1], 58); gl.addColorStop(0, 'rgba(255,246,208,.5)'); gl.addColorStop(1, 'rgba(255,246,208,0)'); c.fillStyle = gl; c.fillRect(p[0] - 58, p[1] - 58, 116, 116); }
    });
    if (night) { const gl = c.createRadialGradient(0, 0, 60, 0, 0, 250); gl.addColorStop(0, 'rgba(255,246,208,.16)'); gl.addColorStop(1, 'rgba(255,246,208,0)'); c.fillStyle = gl; c.fillRect(-250, -250, 500, 500); }
  }
  // the blimp: straight down on the whole ballpark, swinging slowly over it
  function drawBlimp(c, g, t) {
    const secs = t / 1000, night = g.weather !== 'sun', still0 = rm(), R = SKYHIGH;
    const L = still('blimp', [g.home ? 'home' : g.T.id, night ? 1 : 0].join('|'), 2 * R, 2 * R, k => aerial(k, g, night));
    c.save(); c.translate(W / 2, H / 2 + 4); c.rotate(still0 ? -.16 : Math.sin(secs * .16) * .3 - .1); c.drawImage(L, -R, -R, 2 * R, 2 * R); c.restore();
    // the blimp's own shadow, and wisps of cloud sliding by underneath
    const drift = still0 ? 0 : secs * 26;
    if (!night) { ellipse(c, 300 + Math.sin(secs * .16) * 60, 300, 44, 15, 'rgba(18,22,32,.24)'); poly(c, [[262 + Math.sin(secs * .16) * 60, 300], [246 + Math.sin(secs * .16) * 60, 289], [246 + Math.sin(secs * .16) * 60, 311]], 'rgba(18,22,32,.24)'); }
    for (let i = 0; i < 3; i++) { const x = (drift + i * 470) % (W + 520) - 260, y = [70, 330, 190][i]; c.save(); c.translate(x, y); c.scale(1, .36); const gl = c.createRadialGradient(0, 0, 10, 0, 0, 210); gl.addColorStop(0, `rgba(255,255,255,${night ? .07 : .3})`); gl.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gl; c.fillRect(-210, -210, 420, 420); c.restore(); }
  }

  // CAM 5: your dugout, enjoying itself. The room and the rail are drawn once; only the players move.
  const helmet = (c, x, y, s, col) => {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = '#14110e'; c.beginPath(); c.arc(0, 0, 13.4, Math.PI, 0); c.lineTo(24, 2.5); c.lineTo(23, 6); c.lineTo(9, 5); c.lineTo(8, 11); c.lineTo(-9, 11); c.lineTo(-13.4, 5); c.closePath(); c.fill();
    c.fillStyle = col; c.beginPath(); c.arc(0, 0, 11.6, Math.PI, 0); c.lineTo(21.5, 3.4); c.lineTo(7, 3.2); c.lineTo(6, 9.4); c.lineTo(-7.6, 9.4); c.lineTo(-11.6, 4); c.closePath(); c.fill();
    ellipse(c, -1, 4.6, 2.6, 2.6, 'rgba(0,0,0,.4)'); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.8; c.beginPath(); c.arc(0, 0, 8.4, Math.PI * 1.15, Math.PI * 1.5); c.stroke(); c.restore();
  };
  function dugoutRoom(c, g, K, night) {
    const team = String(g.S.teamName || 'DIRTBAGS').toUpperCase(), con = '"IBM Plex Sans Condensed", "IBM Plex Sans", sans-serif';
    // cinder block, painted in the team color to shoulder height
    rect(c, 0, 0, W, H, '#6a645b');
    for (let r = 0; r < 14; r++) { rect(c, 0, 56 + r * 17, W, 1.2, 'rgba(0,0,0,.24)'); rect(c, 0, 57.2 + r * 17, W, .8, 'rgba(255,255,255,.07)'); for (let i = 0; i < 25; i++) { rect(c, i * 40 + (r % 2) * 20, 56 + r * 17, 1.2, 17, 'rgba(0,0,0,.2)'); if (hash2(i, r) > .72) rect(c, i * 40 + (r % 2) * 20 + 1, 57 + r * 17, 39, 16, hash2(r, i) > .5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.05)'); } }
    c.globalAlpha = .84; rect(c, 0, 150, W, 140, K.cap); c.globalAlpha = 1; rect(c, 0, 146, W, 5, '#f4f2ec'); rect(c, 0, 151, W, 139, 'rgba(12,8,6,.34)');
    for (let r = 0; r < 8; r++) rect(c, 0, 158 + r * 17, W, 1.2, 'rgba(0,0,0,.22)');
    // the helmet rack
    rect(c, 236, 74, 372, 50, '#241d17'); rect(c, 232, 70, 380, 6, '#8a6a45'); rect(c, 232, 122, 380, 7, '#7a5c3b'); rect(c, 232, 129, 380, 5, 'rgba(0,0,0,.3)');
    for (let i = 0; i <= 8; i++) rect(c, 236 + i * 46, 74, 4, 50, '#7a5c3b');
    for (let i = 0; i < 8; i++) { if (i === 5) { rect(c, 474, 108, 24, 14, '#f4f2ec'); rect(c, 474, 113, 24, 1, '#999'); rect(c, 474, 117, 18, 1, '#999'); } else helmet(c, 257 + i * 46, 109, 1.05, K.cap); }
    // the bat rack
    rect(c, 48, 92, 150, 176, 'rgba(0,0,0,.28)'); rect(c, 42, 86, 150, 176, '#3a2b1e'); rect(c, 42, 86, 150, 9, '#8a6a45'); rect(c, 42, 176, 150, 9, '#8a6a45'); rect(c, 42, 250, 150, 12, '#8a6a45');
    for (let i = 0; i < 8; i++) { const x = 58 + i * 17, wood = ['#d2a266', '#1f1b16', '#c08d52', '#d9b27a', '#8a3b22', '#d2a266', '#1f1b16', '#c9985c'][i]; line(c, x, 112 + (i % 3) * 3, x, 160, wood, 3.6); line(c, x, 160, x, 246, wood, 8.6); ellipse(c, x, 110 + (i % 3) * 3, 3.6, 2.4, wood); rect(c, x - 2.6, 176, 1.6, 66, 'rgba(255,255,255,.24)'); }
    rect(c, 42, 176, 150, 9, '#8a6a45'); rect(c, 42, 184, 150, 2, 'rgba(0,0,0,.35)');
    // a safety notice nobody has needed to update
    rect(c, 640, 74, 116, 56, 'rgba(0,0,0,.3)'); rect(c, 636, 70, 116, 56, '#f4f2ec'); rect(c, 636, 70, 116, 14, '#1f6b3a');
    c.textAlign = 'center'; c.fillStyle = '#fff'; c.font = `700 10px ${con}`; c.fillText('SAFETY FIRST', 694, 80.5);
    c.textAlign = 'left'; c.fillStyle = '#1f1b16'; c.font = `700 12px ${con}`; c.fillText('DAYS SINCE', 643, 101); c.fillText('LAST BRAWL', 643, 116);
    rect(c, 716, 89, 28, 31, '#1f1b16'); c.fillStyle = '#ffd36b'; c.font = `800 24px ${con}`; c.textAlign = 'center'; c.fillText('0', 730, 113); c.textAlign = 'left';
    // the lineup card and the bullpen phone
    rect(c, 789, 100, 52, 68, 'rgba(0,0,0,.28)'); rect(c, 785, 96, 52, 68, '#f7f3e6'); rect(c, 801, 92, 20, 8, '#d9cfa6'); rect(c, 790, 103, 42, 6, K.cap); for (let i = 0; i < 9; i++) { rect(c, 790, 114 + i * 5.2, 4, 2, '#8a8578'); rect(c, 797, 114 + i * 5.2, 22 + hash2(i, 5) * 12, 2, '#4a453d'); }
    rect(c, 868, 100, 40, 60, 'rgba(0,0,0,.3)'); rect(c, 864, 96, 40, 60, '#8e1a13'); rect(c, 867, 99, 34, 54, '#b8241b'); for (let i = 0; i < 9; i++) rect(c, 876 + (i % 3) * 7, 120 + Math.floor(i / 3) * 8, 5, 5, '#f4f2ec');
    line(c, 872, 104, 896, 104, '#1f1b16', 7); ellipse(c, 871, 107, 5, 5, '#1f1b16'); ellipse(c, 897, 107, 5, 5, '#1f1b16'); c.strokeStyle = '#1f1b16'; c.lineWidth = 2; c.beginPath(); c.moveTo(866, 112); c.bezierCurveTo(846, 150, 876, 176, 858, 196); c.stroke();
    // the bench
    rect(c, 206, 202, 560, 15, '#8a6440'); rect(c, 206, 202, 560, 3, '#b58a5c'); rect(c, 206, 217, 560, 4, 'rgba(0,0,0,.35)');
    for (let i = 0; i < 6; i++) rect(c, 222 + i * 104, 214, 8, 78, '#3a332c');
    rect(c, 206, 244, 560, 13, '#a87d50'); rect(c, 206, 244, 560, 3, '#d0a573'); rect(c, 206, 257, 560, 6, '#5e4229'); rect(c, 206, 263, 560, 16, 'rgba(0,0,0,.3)');
    // the cooler, with cups
    rect(c, 792, 256, 96, 34, '#4a3b2c'); rect(c, 792, 252, 96, 7, '#8a6a45');
    c.fillStyle = '#8f4510'; c.beginPath(); c.moveTo(808, 198); c.lineTo(860, 198); c.lineTo(856, 252); c.lineTo(812, 252); c.fill(); c.fillStyle = '#e0761f'; c.beginPath(); c.moveTo(811, 201); c.lineTo(850, 201); c.lineTo(847, 250); c.lineTo(815, 250); c.fill();
    rect(c, 805, 190, 58, 10, '#f4f2ec'); rect(c, 805, 197, 58, 3, '#c9c3b4'); rect(c, 830, 238, 8, 7, '#f4f2ec'); c.fillStyle = '#fff6e6'; c.font = `800 14px ${con}`; c.textAlign = 'center'; c.fillText('SPITE', 832, 225); c.textAlign = 'left';
    [868, 868, 868].forEach((x, i) => { c.fillStyle = '#f4f2ec'; c.beginPath(); c.moveTo(x, 238 - i * 5); c.lineTo(x + 11, 238 - i * 5); c.lineTo(x + 9, 252 - i * 5); c.lineTo(x + 2, 252 - i * 5); c.fill(); rect(c, x, 238 - i * 5, 11, 1, '#b9b3a4'); });
    // the floor: rubber mat, paper cups and a season of sunflower seeds
    const fl = c.createLinearGradient(0, 288, 0, H); fl.addColorStop(0, '#3e3831'); fl.addColorStop(1, '#6b6255'); rect(c, 0, 288, W, H - 288, fl); rect(c, 0, 288, W, 4, 'rgba(0,0,0,.4)');
    for (let i = 0; i < 22; i++) line(c, 480 + (i - 10.5) * 40, 292, 480 + (i - 10.5) * 74, H, 'rgba(0,0,0,.16)', 1.4);
    for (let i = 0; i < 150; i++) ellipse(c, hash2(i, 1) * W, 298 + hash2(2, i) * 96, 1.9, 1, i % 3 ? '#c9b48c' : '#8f7c5a');
    [[302, 324], [570, 306], [716, 336]].forEach(([x, y], i) => { c.save(); c.translate(x, y); c.rotate(i ? 1.4 : -1.2); poly(c, [[-5, -6], [5, -6], [4, 6], [-4, 6]], '#efeadd'); rect(c, -5, -6, 10, 1.6, '#b9b3a4'); c.restore(); });
    // the roof: its underside, two tubes, and the team's name along the front edge
    rect(c, 0, 0, W, 58, '#2b2723'); rect(c, 0, 56, W, 4, 'rgba(0,0,0,.5)');
    [[250, 180], [560, 180]].forEach(([x, w]) => { rect(c, x - 6, 46, w + 12, 9, '#4a453f'); rect(c, x, 48, w, 5, '#fff8dc'); const gl = c.createRadialGradient(x + w / 2, 52, 10, x + w / 2, 52, 200); gl.addColorStop(0, 'rgba(255,246,208,.26)'); gl.addColorStop(1, 'rgba(255,246,208,0)'); c.fillStyle = gl; c.fillRect(x - 120, 52, w + 240, 200); });
    rect(c, 0, 0, W, 42, K.cap); rect(c, 0, 0, W, 42, 'rgba(12,8,6,.2)'); rect(c, 0, 0, W, 5, 'rgba(255,255,255,.22)'); rect(c, 0, 36, W, 6, 'rgba(0,0,0,.28)');
    c.textAlign = 'center'; let fs = 24; c.font = `900 ${fs}px "Playfair Display", Georgia, serif`; while (c.measureText(team).width > 300 && fs > 12) c.font = `900 ${--fs}px "Playfair Display", Georgia, serif`;
    c.fillStyle = 'rgba(0,0,0,.35)'; c.fillText(team, 549.5, 30.5); c.fillStyle = B.clash(K.cap, '#f4f2ec') ? '#1f1b16' : '#f4f2ec'; c.fillText(team, 548, 29); c.textAlign = 'left'; // clear of the score graphics on a wide screen and on a phone
    if (!night) poly(c, [[0, 288], [W, 288], [W, H], [0, H]], 'rgba(255,214,140,.1)');
  }
  function dugoutRail(c, K, night) {
    // shade from the roof, then the padded rail, its net and the top step
    const sh = c.createLinearGradient(0, 60, 0, 300); sh.addColorStop(0, 'rgba(14,10,8,.36)'); sh.addColorStop(1, 'rgba(14,10,8,0)'); rect(c, 0, 60, W, 240, sh);
    c.strokeStyle = 'rgba(18,16,14,.42)'; c.lineWidth = 1; c.beginPath(); for (let x = -60; x < W + 60; x += 11) { c.moveTo(x, 322); c.lineTo(x + 62, 384); c.moveTo(x + 62, 322); c.lineTo(x, 384); } c.stroke();
    for (let i = 0; i < 6; i++) { const x = 62 + i * 168; rect(c, x - 6, 312, 12, 76, '#1b1917'); rect(c, x - 4, 312, 3, 76, 'rgba(255,255,255,.2)'); }
    rect(c, 0, 331, W, 4, 'rgba(0,0,0,.3)'); rect(c, 0, 306, W, 25, '#14110e'); rect(c, 0, 308, W, 21, K.cap); rect(c, 0, 309, W, 5, 'rgba(255,255,255,.3)'); rect(c, 0, 322, W, 7, 'rgba(0,0,0,.26)');
    for (let i = 0; i < 12; i++) rect(c, 20 + i * 84, 308, 2, 21, 'rgba(0,0,0,.35)');
    rect(c, 0, 382, W, 18, night ? '#2c6b3e' : '#3f8a4a'); rect(c, 0, 380, W, 4, '#c9b48c'); for (let i = 0; i < 160; i++) rect(c, i * 6 + hash2(i, 8) * 4, 384 - hash2(9, i) * 5, 1.6, 8, i % 2 ? '#357c48' : '#2f7040');
  }
  function drawDugout(c, g, t, K) {
    const secs = t / 1000, k = K.bat, night = g.weather !== 'sun', key = [k.cap, night ? 1 : 0].join('|'), live = !rm();
    c.drawImage(still('room', key + '|' + g.S.teamName, W, H, q => dugoutRoom(q, g, k, night)), 0, 0, W, H);
    const man = (x, y, s, pose, i) => player(c, x, y - (live && pose === 'cheer' ? Math.abs(Math.sin(secs * 5.2 + i * 1.9)) * 9 : 0), s, k.jersey, pose, secs * 1.2 + i, { cap: k.cap, trim: k.trim, stripes: k.stripes, skinKey: 'bench' + i, num: k.num, shadows: [0] });
    [[318, 'stand'], [470, 'cheer'], [640, 'argue']].forEach(([x, p], i) => man(x, 304, 1.62, p, i + 5));
    [[228, 'cheer'], [394, 'argue'], [552, 'cheer'], [724, 'cheer'], [880, 'stand']].forEach(([x, p], i) => man(x, 366, 2.05, p, i));
    c.drawImage(still('rail', key, W, H, q => dugoutRail(q, k, night)), 0, 0, W, H);
  }

  // Rain delay: the crew rolls the tarp out from the first-base line to the third-base line. It is laid
  // out in feet like everything else on the field: a runs from home toward first, b from home toward third.
  function drawTarp(c, st, t, secs) {
    const k = rm() ? 1 : ease(clamp((t - st.tarp.t) / 3000, 0, 1)), left = st.tarp.until - t, FT = 12.3;
    const Q = (a, b) => { const p = atCF((a - b) * 72, (a + b) * 72 - 9); return [p[0], p[1], p[2]]; };
    const edge = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
    c.save(); if (left < 350) c.globalAlpha = Math.max(0, left / 350);
    const near = edge(18, q => { const p = Q(1, q * k); return [p[0], p[1] + Math.sin(q * 23) * 1.4]; }), far = edge(10, q => Q(0, (1 - q) * k));
    const body = [Q(0, 0)].concat(edge(8, q => Q(q, 0)), near, far);
    c.save(); c.translate(0, 4); poly(c, body, 'rgba(10,20,14,.4)'); c.restore();
    const gr = c.createLinearGradient(0, 190, 0, 400); gr.addColorStop(0, '#5f86bd'); gr.addColorStop(.45, '#335f9f'); gr.addColorStop(1, '#24477f'); poly(c, body, gr);
    c.save(); poly(c, body); c.clip();
    for (let i = 1; i < 9; i++) { const b = i / 9; if (b > k) break; const p = Q(0, b), q = Q(1, b); line(c, p[0], p[1], q[0], q[1], 'rgba(255,255,255,.26)', 1.6); line(c, p[0] + 3, p[1], q[0] + 5, q[1], 'rgba(8,18,40,.26)', 3); } // the seams between panels
    for (let i = 0; i < 9; i++) { const p = Q(.08 + hash2(i, 2) * .84, hash2(3, i)); c.save(); c.translate(p[0], p[1]); c.scale(1, .2); const w = (26 + hash2(i, i) * 34) * p[2], gl = c.createRadialGradient(0, 0, 2, 0, 0, w); gl.addColorStop(0, 'rgba(214,230,246,.5)'); gl.addColorStop(.7, 'rgba(190,212,236,.26)'); gl.addColorStop(1, 'rgba(190,212,236,0)'); c.fillStyle = gl; c.fillRect(-w, -w, 2 * w, 2 * w); c.restore(); } // standing water
    if (!rm() && !lo()) { c.strokeStyle = 'rgba(230,240,250,.6)'; c.lineWidth = 1; for (let i = 0; i < 22; i++) { const n = Math.floor(t / 260 + i * .37), q = (t / 260 + i * .37) % 1, p = Q(hash2(i, n), hash2(n, i)); c.beginPath(); c.ellipse(p[0], p[1], 2 + q * 7, .8 + q * 2, 0, 0, Math.PI * 2); c.globalAlpha = (1 - q) * Math.min(1, Math.max(0, left / 350)); c.stroke(); } }
    c.restore();
    // sandbags along the edges that are already down
    [0, .2, .4, .6, .8, 1].forEach(q => { [[q, 0], [0, q * k], [1, q * k]].forEach(([a, b]) => { const p = Q(a, b); ellipse(c, p[0], p[1] + 1, 7 * p[2], 3.4 * p[2], '#2a251f'); ellipse(c, p[0], p[1] - .6, 6 * p[2], 2.6 * p[2], '#b9a57e'); }); });
    const crew = (a, b, i, pose) => { const p = Q(a, b); player(c, p[0], p[1], p[2], '#e3ae2a', pose, secs + i * .37, Object.assign({ cap: '#c98f1c', trim: '#c98f1c', pants: '#2b3038', skinKey: 'tarp' + i }, pose === 'run' ? runFacing(1, 0) : {})); };
    const men = [.04, .2, .36, .52, .68, .84, .98];
    if (k < 1) {
      // the roll itself, thinner as it pays out, with the crew leaning into it
      const r = lerp(1.7, .8, k), a0 = Q(0, k), a1 = Q(1, k), h0 = r * 2 * FT * a0[2], h1 = r * 2 * FT * a1[2];
      men.forEach((a, i) => crew(a, k - .07, i, 'run'));
      poly(c, [[a0[0] - 6, a0[1] + 3], [a1[0] - 6, a1[1] + 5], [a1[0] + h1 * .9, a1[1] + 5], [a0[0] + h0 * .9, a0[1] + 3]], 'rgba(10,20,14,.32)');
      const band = (f0, f1, col) => poly(c, [[a0[0], a0[1] - h0 * f0], [a0[0], a0[1] - h0 * f1], [a1[0], a1[1] - h1 * f1], [a1[0], a1[1] - h1 * f0]], col); // light along the top, shade underneath
      [[0, .3, '#1c3662'], [.28, .55, '#2f5792'], [.53, .8, '#4f7cba'], [.78, .92, '#9dbbe2'], [.9, 1, '#6f97cd']].forEach(q => band(...q));
      ellipse(c, a1[0], a1[1] - h1 / 2, h1 * .5, h1 * .5, '#1a2f55'); ellipse(c, a1[0], a1[1] - h1 / 2, h1 * .42, h1 * .42, '#5f86bd'); ellipse(c, a1[0], a1[1] - h1 / 2, h1 * .26, h1 * .26, '#335f9f'); ellipse(c, a1[0], a1[1] - h1 / 2, h1 * .12, h1 * .12, '#14110e');
    } else men.forEach((a, i) => crew(a, 1.05, i, 'stand'));
    c.restore();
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

  function clouds(c, secs, night, tense) {
    const col = tense ? 'rgba(60,40,48,.55)' : night ? 'rgba(80,90,120,.25)' : 'rgba(255,255,255,.55)';
    for (let i = 0; i < 5; i++) {
      const x = ((i * 233 + (rm() ? 0 : secs * (5 + i))) % (W + 240)) - 120, y = 14 + (i * 17) % 34;
      ellipse(c, x, y, 46, 10, col); ellipse(c, x + 26, y - 6, 30, 10, col); ellipse(c, x - 24, y - 3, 24, 8, col);
    }
  }

  // The path a home-run hitter takes around the bases (scene space)
  // home → first (left) → second (near camera) → third (right) → home
  const TROT = [[4, -2], WB.first, WB.second, WB.third, [4, -2]].map(([u, v]) => atCF(u, v));
  function trotPos(k) {
    const sg = Math.min(3, Math.floor(k * 4)), q = k * 4 - sg, a = TROT[sg], b = TROT[sg + 1];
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
    UW.FIG.setPatch((g.S.season || 1) >= 2 ? { jersey: ourK.jersey, trim: ourK.trim } : null);
    // light: the sun (upper right) casts shadows down-left; two light towers cast two at night
    LIGHT = g.weather === 'sun' ? { shadows: [-1], rim: false } : g.weather === 'rain' ? { shadows: [0], rim: false } : { shadows: [-.7, .7], rim: true }; UW.FIG.setLight(LIGHT);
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
      if (B.photo.on) { photoFrame(c, g); if (B.audit) auditEnd(c); return; } // every camera leaves its graphics out of a photo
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
    // the pitch cam: ease in a little while the pitcher works, back out when the ball is put in play.
    // Smoothed toward its target, so rapid pitches hold the tighter shot instead of pumping.
    const zTarget = !rmNow && !B.photo.on && st.pitchT && t - st.pitchT < 1100 && !(st.hitT && t >= st.hitT - 60) ? 1.12 : 1;
    const dtZ = Math.min(100, t - (st.lastZoomT || t)); st.lastZoomT = t;
    st.zoomV = rmNow ? 1 : (st.zoomV || 1) + (zTarget - (st.zoomV || 1)) * (1 - Math.exp(-dtZ / 220));
    if (st.zoomV > 1.001) { const zc = [470, 232]; c.translate(zc[0], zc[1]); c.scale(st.zoomV, st.zoomV); c.translate(-zc[0], -zc[1]); }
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
    c.drawImage(bowlSeats(g, night), 0, 0, W, BOWLH);
    // fill the house from the fan base, and empty seats on a losing streak
    const res = (g.S.results || []).slice(-6); let streak = 0; for (let i = res.length - 1; i >= 0 && !res[i].win; i--) streak++;
    const fanBase = ((g.S.fans || {}).faithful || 10) + ((g.S.fans || {}).trad || 50);
    const occ = clamp(.45 + fanBase / 160 - streak * .08 + (g.S.phase === 'playoffs' ? .4 : 0), .3, 1);
    const rally = g.rally || g.tilt >= 70;
    const waveX = ((secs * 260) % (W + 300)) - 150;
    const hrNow = st.hitKind === 'hr' && st.hitT && t - st.hitT < 3500;
    const standing = (hrNow && st.trot && st.trot.ours === g.home) || (st.brawl && t < st.brawl.until);
    const waving = rally || g.score.us - g.score.them >= 3 || hrNow;
    drawFans(c, g, night, occ, secs, { waving, standing, waveX, rally: rally && !weBat });
    homePark(c, g, st, t, secs, night);
    if (g.S && g.S.phase === 'playoffs') {
      for (let x = -20; x < W; x += 52) { const y = wallY(clamp(x + 26, 0, W)) - (rowUp(DECK[0]) - 5) * sizeAt(clamp(x + 26, 0, W)); if (Math.abs(x + 26 - 497) < 128) continue; [['#b8241b', 0], ['#f4f2ec', 5], ['#25508f', 10]].forEach(([col, r]) => { c.fillStyle = col; c.beginPath(); c.ellipse(x + 26, y, 25 - r, 17 - r, tiltAt(clamp(x + 26, 8, W - 8)), 0, Math.PI); c.fill(); }); }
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
    c.drawImage(bowlFront(g, night, ourK, theirK), 0, 0, W, BOWLH);
    // outfield → infield: drawn once per season look into an offscreen layer
    c.drawImage(fieldLayer(g.S), 0, 0, W, H);
    [[WB.first, 0], [WB.second, 1], [WB.third, 2]].forEach(([w, i]) => bag(c, CAMS.cf, w[0], w[1], !!g.bases[i]));
    plateW(c, CAMS.cf);
    // everyone on the field is queued and drawn back to front, so nearer players cover farther ones
    const Q = QUEUE = [], later = (y, fn) => Q.push([y, fn]);
    // when the benches clear, the men already out there are the first ones in
    const fight = st.brawl && t < st.brawl.until ? st.brawl : null, playing = (y, fn) => { if (!fight) later(y, fn); };
    if (fight && !fight.joined) {
      fight.joined = true;
      [[-56, 84], [56, 84], [-30, 116], [30, 116], [0, 60], [4, 3]].forEach(([u, v], i) => { const q = atCF(u, v); fight.crew.push({ sx: q[0], sy: q[1], ox: [-52, 50, -26, 30, -8, 10][i], oy: [-14, -12, 16, 14, 4, -18][i], ours: (i < 5) !== weBat, ph: i * 1.7, delay: i === 5 ? 0 : i * 40 }); });
    }
    // around the plate: the on-deck batter and the base coaches (the batting side)
    const OD = atCF(38, -25), C1 = atCF(75, 55), C3 = atCF(-75, 55);
    later(OD[1], () => player(c, OD[0], OD[1], OD[2], batK.jersey, 'swing', rmNow ? .3 : (Math.sin(secs * 1.7) + 1) / 2, { cap: batK.cap, trim: batK.trim, stripes: batK.stripes }));
    const waving3 = g.bases[1] || g.bases[2];
    later(C1[1], () => player(c, C1[0], C1[1], C1[2], '#2c3445', 'hip', 0, { cap: batK.cap, pants: '#2c3445', plain: true, trim: '#2c3445', skinKey: 'coach1' + batK.jersey }));
    later(C3[1], () => player(c, C3[0], C3[1], C3[2], '#2c3445', waving3 && !rmNow ? 'throw' : 'stand', (secs * 1.4) % 1, { cap: batK.cap, pants: '#2c3445', plain: true, trim: '#2c3445', flip: true, skinKey: 'coach3' + batK.jersey }));
    // the bullpen, beyond the right-field line: a reliever gets loose when their starter is in trouble
    if (weBat && g.oppP.ire >= 50) { player(c, 884, 282, .62, fieldK.jersey, rmNow ? 'stand' : 'throw', (secs * .9) % 1, { cap: fieldK.cap, trim: fieldK.trim, glove: 'L' }); player(c, 930, 286, .58, fieldK.jersey, 'crouch', 0, { cap: fieldK.cap, trim: fieldK.trim }); }
    // the corner infielders, in the distance
    if (!fight) fielders(c, g, st, t, fieldK, secs, 'corners');
    // plate scene: umpire, catcher, batter
    const ej = st.eject && t < st.eject.until;
    later(P.plate[1] - 4, () => player(c, P.plate[0] - 8, P.plate[1] - 4, .9, '#22262b', ej ? 'thumb' : 'stand', ej ? (t - st.eject.t) / 500 : 0, { cap: '#111', trim: '#22262b', pants: '#5b5f66', plain: true, mask: true }));
    if (ej) later(P.plate[1] - 2, () => player(c, P.plate[0] + 52, P.plate[1] - 2, .92, '#2c3445', 'argue', secs, { cap: fieldK.cap, pants: '#2c3445', plain: true, trim: '#2c3445' })); // the manager comes out to argue
    playing(P.plate[1] + 5, () => player(c, P.plate[0], P.plate[1] + 5, .92, fieldK.jersey, 'crouch', 0, { cap: fieldK.cap, trim: fieldK.trim, skinKey: 'c' + fieldK.jersey }));
    const trotting = st.trot && t >= st.trot.t && t < st.trot.t + st.trot.dur;
    const hs = B.bats(st.lastBat) === 'L' ? -1 : 1; // righties on the third-base side (screen right from center field)
    const sw = st.swingT && t >= st.swingT ? Math.min(1, (t - st.swingT) / 180) : 0;
    const follow = sw >= 1 && t - st.swingT < 600;
    const kicking = st.kick && t >= st.kick.t && t < st.kick.until;
    if (kicking && !st.kick.dirt) { st.kick.dirt = true; for (let i = 0; i < 10; i++) st.dust.push({ x: P.plate[0] + 22 * hs, y: P.plate[1] + 4, vx: hs * (.8 + Math.random() * 1.6), vy: -Math.random() * 1.2, life: .7 }); }
    if (!trotting) playing(P.plate[1] + 6, () => player(c, P.plate[0] + 30 * hs, P.plate[1] + 6, .95, batK.jersey, kicking ? 'kick' : sw > 0 && sw < 1 ? 'swing' : follow ? 'follow' : 'bat', kicking ? (t - st.kick.t) / 700 : sw, { stripes: batK.stripes, cap: batK.cap, trim: batK.trim, flip: hs > 0, skinKey: st.lastBat && (st.lastBat.id || st.lastBat.name) }));
    // the bat flip
    if (st.toss && t >= st.toss.t && t < st.toss.t + 1100) {
      const q = (t - st.toss.t) / 1100, bx = lerp(P.plate[0] + 24 * hs, P.plate[0] + 120 * hs, q), by = P.plate[1] - 40 - Math.sin(q * Math.PI) * 70;
      c.save(); c.translate(bx, by); c.rotate(q * 12); line(c, -16, 0, 16, 0, '#c9a066', 4.5); c.restore();
    }
    if (sw >= 1 && t - st.swingT > 600) st.swingT = 0;
    // runners (with movement): base index → screen point
    const bW = [atCF(60, 66), atCF(-3, 125), atCF(-60, 66)], bpt = bW.map(q => [q[0], q[1]]); // standing just off each bag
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
    if (!fight) fielders(c, g, st, t, fieldK, secs, 'middle');
    // the pitcher, from behind, on the mound: windup → throw
    const P0 = g.oppP, ire = Math.min(1, (weBat ? P0.ire : 10) / 100);
    const pk = st.pitchT ? (t - st.pitchT) / 380 : 2;
    const pitcherK = weBat ? theirK : ourK;
    const pose = pk < .45 ? 'windup' : pk < 1 ? 'throw' : 'stand';
    const PS = atCF(0, 60.5)[2]; // how big he stands out there
    playing(P.mound[1], () => player(c, P.mound[0], P.mound[1], PS, pitcherK.jersey, pose, pk < .45 ? pk / .45 : Math.min(1, (pk - .45) / .55), { back: true, stripes: pitcherK.stripes, cap: pitcherK.cap, trim: pitcherK.trim, numColor: pitcherK.num, number: String((((weBat ? g.oppP.name : g.ourP.name) || 'x').length * 7) % 60 + 2), name: String((weBat ? g.oppP.name : g.ourP.name) || '').split(' ').pop(), glove: 'L', flushed: weBat ? ire * .55 : 0, skinKey: (weBat ? g.oppP.name : g.ourP.name) || 'p' }));
    QUEUE = null;
    const covered = !!(st.tarp && t < st.tarp.until); // a rain delay clears the field
    if (!covered) Q.sort((p1, p2) => p1[0] - p2[0]).forEach(q => q[1]());
    const headY = P.mound[1] - 78 * PS; // the pitcher's head
    if (!covered && weBat && P0.ire > 80) { c.strokeStyle = 'rgba(230,230,230,.7)'; c.lineWidth = 3; for (let s2 = 0; s2 < 2; s2++) { const sx = P.mound[0] + (s2 ? 8 : -8), sy = headY - 6; c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(sx + Math.sin(secs * 6 + s2) * 6, sy - 12, sx, sy - 22 - (secs * 30 % 10)); c.stroke(); } }
    if (!covered && weBat && P0.ire > 60 && !rmNow && pk > 2 && t - st.lastSpit > 4200) { st.lastSpit = t; st.spit.push({ x: P.mound[0] + 8, y: headY + 8, vx: 2.2, vy: -1.2, life: 1 }); }
    mascot(c, g, st, t, secs);
    // shadow of the stands creeps across the field through a day game
    if (g.weather === 'sun') {
      const d = clamp(20 + g.inning * 16, 20, 190);
      c.fillStyle = 'rgba(0,22,10,.20)'; c.beginPath(); for (let x = -8; x <= W + 8; x += 16) { const y = wallY(x); x === -8 ? c.moveTo(x, y) : c.lineTo(x, y); } c.lineTo(W, 186 + d * .5); c.lineTo(0, 170 + d); c.fill();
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
            for (let j = 0; j < 16; j++) { // puffs that swell, drift out and thin
              const q = rmNow ? .45 : (secs * .55 + hash2(j, 3)) % 1, side = hash2(j, 7) * 2 - 1, r = 9 + q * 20 * (.6 + hash2(j, 5) * .6), x = center[0] + side * (34 + q * 62), y = center[1] + 14 - q * 16 - hash2(j, 9) * 16;
              const pf = c.createRadialGradient(x, y - r * .2, r * .1, x, y, r); pf.addColorStop(0, `rgba(206,170,126,${.5 * (1 - q)})`); pf.addColorStop(1, 'rgba(190,150,105,0)'); c.fillStyle = pf; c.fillRect(x - r, y - r, r * 2, r * 2);
            }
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
      const pathP = q => [lerp(P.mound[0] + 8, P.plate[0] + 2, q) + brk[0] * q * q, lerp(P.mound[1] - 70 * PS, P.plate[1] - 30, q) - Math.sin(q * Math.PI) * (pt.name === 'CURVEBALL' ? 14 : 8) + brk[1] * q * q];
      const p = pathP(k);
      ellipse(c, p[0], lerp(P.mound[1], P.plate[1] + 2, k), lerp(3.4, 2.2, k), lerp(1.4, 1, k), 'rgba(0,0,0,.25)');
      if (pt.name === 'FASTBALL') for (let j = 1; j <= 3; j++) { const q = pathP(Math.max(0, k - j * .06)); line(c, q[0], q[1], p[0], p[1], `rgba(255,255,255,${.3 - j * .08})`, lerp(3.4, 2.2, k) * 1.5); }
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
      const flight = q => [lerp(P.plate[0], tx, q), lerp(P.plate[1] - 30, tyy, q) - Math.sin(q * Math.PI) * peak];
      const rr = q => lerp(2.6, isHR ? 1.2 : 5, q);
      // ground shadow runs out toward where the ball comes down
      ellipse(c, lerp(P.plate[0], tx, hk), lerp(P.plate[1] + 2, isHR ? 150 : 214, hk), rr(hk) * 1.4, rr(hk) * .5, 'rgba(0,0,0,.25)');
      for (let j = 6; j >= 1; j--) { const q = Math.max(0, hk - j * .025), p = flight(q); ellipse(c, p[0], p[1], rr(q) * (1 - j * .1), rr(q) * (1 - j * .1), `rgba(255,255,255,${.35 - j * .05})`); }
      const p = flight(hk); ellipse(c, p[0], p[1], rr(hk), rr(hk), '#ffffff');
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
    if (covered) drawTarp(c, st, t, secs);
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
    (B.photo.on ? [] : st.floats).forEach(f => { const k = rmNow ? .3 : (t - f.t) / 1600; c.save(); c.globalAlpha = Math.min(1, (1 - k) * 2.5); c.font = '900 30px "Playfair Display", Georgia, serif'; c.textAlign = 'center'; c.lineWidth = 5; c.strokeStyle = 'rgba(0,0,0,.6)'; c.strokeText(f.text, f.x, 250 - k * 90); c.fillStyle = f.color; c.fillText(f.text, f.x, 250 - k * 90); c.restore(); });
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
    if (!B.photo.on) graphics(c, g, t); else photoFrame(c, g);
    if (B.audit) auditEnd(c);
    // the white flash of contact
    if (st.stop && !rmNow && t >= st.stop.at && t < st.stop.at + st.stop.dur + 90) rect(c, 0, 0, GW, GH, `rgba(255,255,255,${.14 * (1 - (t - st.stop.at) / (st.stop.dur + 90))})`);
  }

  // ------------------------------------------------------------------ broadcast graphics package
  // Photo mode (v26): a credit in the corner, and a viewfinder you see but the saved picture doesn't
  function photoFrame(c, g) {
    const w = GW, h = portrait ? H : GH, y = h - 13;
    c.save(); c.textAlign = 'left'; c.lineJoin = 'round';
    c.font = '900 15px "Playfair Display", Georgia, serif'; c.strokeStyle = 'rgba(12,20,14,.8)'; c.lineWidth = 4; c.fillStyle = '#f6f1de';
    c.strokeText('UNWRITTEN', 16, y); c.fillText('UNWRITTEN', 16, y);
    const x2 = 16 + c.measureText('UNWRITTEN').width + 10, credit = `${String((g.S || {}).teamName || 'You')} ${g.home ? 'vs' : 'at'} ${g.T.name} · Game ${((g.S || {}).day || 0) + 1}`;
    c.font = '600 12px "IBM Plex Sans", sans-serif'; c.strokeText(credit, x2, y); c.fillText(credit, x2, y);
    if (!B.photo.saving) {
      const m = 22, L = 34; c.strokeStyle = 'rgba(255,255,255,.92)'; c.lineWidth = 3; c.lineCap = 'square';
      c.beginPath();
      [[m, m, 1, 1], [w - m, m, -1, 1], [m, h - m - 16, 1, -1], [w - m, h - m - 16, -1, -1]].forEach(([x, yy, a, b]) => { c.moveTo(x + L * a, yy); c.lineTo(x, yy); c.lineTo(x, yy + L * b); });
      const cy = (h - 16) / 2; c.moveTo(w / 2 - 9, cy); c.lineTo(w / 2 + 9, cy); c.moveTo(w / 2, cy - 9); c.lineTo(w / 2, cy + 9); c.stroke();
    }
    c.restore();
  }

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
    if (st.card && t >= (st.card.t || 0) && t < st.card.until) {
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
    // a coach's note: the game explaining itself at the moment it matters (v18)
    if (st.note && t < st.note.until) {
      grp('note');
      const N = st.note, k = rmG ? 1 : Math.min(1, (t - N.t) / MO().settle), out = rmG ? 0 : Math.max(0, (t - (N.until - MO().settle)) / MO().settle);
      const nw = Math.min(360, GW - 40); font('500', 13);
      const words = N.text.split(' '), lines = []; let cur = '';
      words.forEach(w0 => { const tst = cur ? cur + ' ' + w0 : w0; if (c.measureText(tst).width > nw - 28 && cur) { lines.push(cur); cur = w0; } else cur = tst; }); if (cur) lines.push(cur);
      const nh = 34 + lines.length * 17, nx = 20 - (1 - ease(k)) * (nw + 30) - out * (nw + 30), ny = portrait ? H + 12 : 96;
      c.save(); c.globalAlpha = Math.min(1, 1 - out + .2);
      rect(c, nx + 3, ny + 3, nw, nh, 'rgba(0,0,0,.25)'); rect(c, nx, ny, nw, nh, '#fff4b8'); rect(c, nx, ny, nw, 4, '#e3ae2a');
      font('400', 12, '"Permanent Marker", cursive'); c.fillStyle = '#b8241b'; c.fillText("COACH'S NOTE", nx + 14, ny + 22);
      font('500', 13); c.fillStyle = '#1f1b16'; lines.forEach((l, i) => c.fillText(l, nx + 14, ny + 42 + i * 17));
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
      const shadeP = hx => { const n = parseInt(String(hx).slice(1), 16); if (isNaN(n)) return hx; return `rgb(${Math.round((n >> 16) * .55)},${Math.round(((n >> 8) & 255) * .55)},${Math.round((n & 255) * .55)})`; };
      if (portrait) { // v18: on a phone, a compact band across the top, so the field stays in view
        const bandY = 64, bh = 124;
        c.translate(0, lerp(-(bandY + bh), 0, ease(k)));
        c.fillStyle = shadeP(T0.colorA || '#b8241b'); c.beginPath(); c.moveTo(0, bandY); c.lineTo(GW / 2 + 16, bandY); c.lineTo(GW / 2 - 16, bandY + bh); c.lineTo(0, bandY + bh); c.fill();
        c.fillStyle = shadeP(T0.colorB || '#25508f'); c.beginPath(); c.moveTo(GW / 2 + 16, bandY); c.lineTo(GW, bandY); c.lineTo(GW, bandY + bh); c.lineTo(GW / 2 - 16, bandY + bh); c.fill();
        const fit = (txt, maxW) => { let fs = 18; font('900', fs, '"Playfair Display", Georgia, serif'); while (fs > 10 && c.measureText(txt).width > maxW) { fs -= 1; font('900', fs, '"Playfair Display", Georgia, serif'); } };
        [[0, T0.nameA, T0.recA], [1, T0.nameB, T0.recB]].forEach(([i, nm, rec]) => {
          const left = !i, cx = left ? 14 : GW - 14 - 46, tx = left ? 68 : GW - 68, label = String(nm).toUpperCase();
          if (ready(T0.imgs[i])) c.drawImage(T0.imgs[i], cx, bandY + 14, 46, 46 * 1.15);
          c.textAlign = left ? 'left' : 'right'; fit(label, GW / 2 - 96); c.fillStyle = '#fff'; c.fillText(label, tx, bandY + 36);
          font('600', 13); c.fillStyle = 'rgba(255,255,255,.85)'; c.fillText(rec, tx, bandY + 56);
        });
        c.textAlign = 'center'; font('900', 28, '"Playfair Display", Georgia, serif'); c.fillStyle = '#e3ae2a'; c.fillText('VS', GW / 2, bandY + 52);
        const rv = clamp(T0.rivalry || 0, 0, 100), rw = GW - 120;
        font('600', 10); c.fillStyle = 'rgba(255,255,255,.8)'; c.fillText(`${(T0.title || 'SERIES OPENER').split('·')[0].trim()} · RIVALRY ${Math.round(rv)}`, GW / 2, bandY + bh - 24);
        rect(c, GW / 2 - rw / 2, bandY + bh - 16, rw, 6, 'rgba(255,255,255,.25)'); rect(c, GW / 2 - rw / 2, bandY + bh - 16, rw * rv / 100, 6, '#e3ae2a');
        c.textAlign = 'left'; c.restore();
        return;
      }
      rect(c, 0, 0, GW, GH, `rgba(8,12,10,${.42 * k})`);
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
      rect(c, GW / 2 - pw / 2 + 4, 284, pw, 56, 'rgba(0,0,0,.35)'); rect(c, GW / 2 - pw / 2, 280, pw, 56, '#f4f2ec'); rect(c, GW / 2 - pw / 2, 280, pw, 4, '#e3ae2a');
      let fs2 = 16; font('400', fs2, '"Special Elite", monospace'); while (fs2 > 10 && c.measureText(T0.title || 'SERIES OPENER').width > pw - 20) { fs2 -= 1; font('400', fs2, '"Special Elite", monospace'); }
      c.fillStyle = '#1f1b16'; c.fillText(T0.title || 'SERIES OPENER', GW / 2, 303);
      const rv = clamp(T0.rivalry || 0, 0, 100), rw = pw - 80;
      font('600', 12); c.fillStyle = '#5b5246'; c.textAlign = 'left'; c.fillText('Rivalry', GW / 2 - rw / 2, 325); c.textAlign = 'right'; c.fillText(String(Math.round(rv)), GW / 2 + rw / 2, 325);
      rect(c, GW / 2 - rw / 2 + 56, 316, rw - 88, 10, '#d8ccb0'); rect(c, GW / 2 - rw / 2 + 56, 316, (rw - 88) * rv / 100, 10, '#b8241b');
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
