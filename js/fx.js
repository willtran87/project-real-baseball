// Unwritten — animated field, pitcher face, and synthesized sound (WebAudio, no files)
var UW = globalThis.UW = globalThis.UW || {};

(function () {
  const FX = UW.FX = {};
  let ctx = null;
  FX.soundOn = false;
  try { FX.soundOn = localStorage.getItem('uw-sound') === '1'; } catch (e) { /* ignore */ }

  FX.toggleSound = () => {
    FX.soundOn = !FX.soundOn;
    try { localStorage.setItem('uw-sound', FX.soundOn ? '1' : '0'); } catch (e) { /* ignore */ }
    if (FX.soundOn) { ensure(); FX.play('chime'); }
    return FX.soundOn;
  };

  function ensure() {
    if (!ctx && typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function noise(dur) {
    const b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = ctx.createBufferSource(); s.buffer = b; return s;
  }
  function env(g, t, a, peak, hold, rel) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.setValueAtTime(peak, t + a + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + rel);
  }
  function tone(type, freq, t, dur, peak, dest) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    env(g, t, 0.01, peak, dur * 0.6, dur * 0.4);
    o.connect(g); g.connect(dest || ctx.destination);
    o.start(t); o.stop(t + dur + 0.05);
    return o;
  }

  const SOUNDS = {
    crack() {
      const t = ctx.currentTime, n = noise(0.08), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'highpass'; f.frequency.value = 1800; env(g, t, 0.002, 0.6, 0.01, 0.06);
      n.connect(f); f.connect(g); g.connect(ctx.destination); n.start(t);
    },
    roar() {
      const t = ctx.currentTime, n = noise(1.8), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.6; env(g, t, 0.35, 0.35, 0.6, 0.8);
      n.connect(f); f.connect(g); g.connect(ctx.destination); n.start(t);
    },
    boo() {
      const t = ctx.currentTime, f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'lowpass'; f.frequency.value = 500; env(g, t, 0.15, 0.12, 0.5, 0.4);
      f.connect(g); g.connect(ctx.destination);
      [110, 116, 98].forEach(fr => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(fr, t); o.frequency.linearRampToValueAtTime(fr * 0.85, t + 1); o.connect(f); o.start(t); o.stop(t + 1.1); });
    },
    kazoo() {
      const t = ctx.currentTime, f = ctx.createBiquadFilter();
      f.type = 'bandpass'; f.frequency.value = 1200; f.Q.value = 2; f.connect(ctx.destination);
      [523, 659, 784, 1047].forEach((fr, i) => {
        const o = tone('square', fr, t + i * 0.12, 0.11, 0.18, f);
        const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 18; lg.gain.value = 12;
        lfo.connect(lg); lg.connect(o.frequency); lfo.start(t + i * 0.12); lfo.stop(t + i * 0.12 + 0.15);
      });
    },
    whistle() {
      const t = ctx.currentTime, o = tone('sine', 2900, t, 0.5, 0.15);
      const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 30; lg.gain.value = 120;
      lfo.connect(lg); lg.connect(o.frequency); lfo.start(t); lfo.stop(t + 0.55);
    },
    thud() { const t = ctx.currentTime; const o = tone('sine', 90, t, 0.18, 0.5); o.frequency.exponentialRampToValueAtTime(40, t + 0.18); },
    chime() { const t = ctx.currentTime; [784, 988, 1175, 1568].forEach((f, i) => tone('triangle', f, t + i * 0.08, 0.3, 0.12)); },
    ding() { const t = ctx.currentTime; tone('triangle', 1319, t, 0.25, 0.12); tone('triangle', 1760, t + 0.09, 0.3, 0.1); },
    organ() { const t = ctx.currentTime; [392, 523, 659, 784, 659, 784].forEach((f, i) => tone('square', f, t + i * 0.13, 0.12, 0.07)); },
    // a ball into a glove: a short, dull pop
    glove() {
      const t = ctx.currentTime, n = noise(0.05), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'lowpass'; f.frequency.value = 1400; env(g, t, 0.001, 0.5, 0.005, 0.04);
      n.connect(f); f.connect(g); g.connect(ctx.destination); n.start(t);
      const o = tone('sine', 170, t, 0.07, 0.35); o.frequency.exponentialRampToValueAtTime(90, t + 0.07);
    },
    // a runner sliding into a base: a dirt hiss that falls away
    slide() {
      const t = ctx.currentTime, n = noise(0.45), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'bandpass'; f.frequency.setValueAtTime(2400, t); f.frequency.exponentialRampToValueAtTime(700, t + 0.4); f.Q.value = 0.8; env(g, t, 0.02, 0.22, 0.12, 0.3);
      n.connect(f); f.connect(g); g.connect(ctx.destination); n.start(t);
    },
    groan() { const t = ctx.currentTime; const o = tone('sawtooth', 220, t, 0.7, 0.06); o.frequency.linearRampToValueAtTime(140, t + 0.7); }
  };
  // Audio packs (v17): put recordings in audio/ and list them in audio/pack.json. A listed sound
  // replaces the synthesized one (several files = alternate takes, picked at random); "crowd" is a
  // loop that replaces the noise bed under the game. Anything not listed stays synthesized.
  const PACK = { raw: {}, buf: {}, vol: {} };
  FX.audioPack = PACK;
  FX.loadAudioPack = async () => {
    if (typeof fetch !== 'function' || typeof location === 'undefined' || !/^https?:$/.test(location.protocol)) return 0;
    try {
      const r = await fetch('audio/pack.json', { cache: 'no-cache' });
      if (!r.ok) return 0;
      const pk = await r.json(); let n = 0;
      for (const [name, v] of Object.entries(pk.sounds || {})) {
        const files = (Array.isArray(v) ? v : [v]).filter(f => typeof f === 'string');
        const bufs = await Promise.all(files.map(f => fetch('audio/' + f).then(x => (x.ok ? x.arrayBuffer() : null)).catch(() => null)));
        PACK.raw[name] = bufs.filter(Boolean); n += PACK.raw[name].length;
      }
      Object.assign(PACK.vol, pk.volume || {});
      return n;
    } catch (e) { return 0; }
  };
  // recordings are decoded once the audio context exists (it needs a click or key first)
  function decoded(name) {
    if (PACK.buf[name]) return PACK.buf[name].length ? PACK.buf[name] : null;
    const raw = PACK.raw[name];
    if (!raw || !raw.length || !ctx) return null;
    PACK.buf[name] = [];
    raw.forEach(ab => { try { ctx.decodeAudioData(ab.slice(0), b => PACK.buf[name].push(b), () => {}); } catch (e) { /* skip a bad file */ } });
    return null; // ready from the next time it plays
  }
  function playBuffer(name, loop) {
    const bufs = decoded(name);
    if (!bufs) return null;
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = bufs[Math.floor(Math.random() * bufs.length)]; src.loop = !!loop;
    g.gain.value = PACK.vol[name] !== undefined ? PACK.vol[name] : 1;
    src.connect(g); g.connect(ctx.destination); src.start();
    return { src, gain: g };
  }
  FX.play = name => {
    if (!FX.soundOn) return;
    try {
      if (!ensure()) return;
      if (PACK.raw[name] && playBuffer(name)) return; // a recording, when the pack has one
      if (SOUNDS[name]) SOUNDS[name]();
    } catch (e) { /* audio is optional */ }
  };

  // ---------------------------------------------------------------------------
  // The PA announcer speaks (browser speech synthesis), sparingly
  // ---------------------------------------------------------------------------
  FX.voiceOn = false;
  try { FX.voiceOn = localStorage.getItem('uw-voice') === '1'; } catch (e) { /* ignore */ }
  FX.toggleVoice = () => {
    FX.voiceOn = !FX.voiceOn;
    try { localStorage.setItem('uw-voice', FX.voiceOn ? '1' : '0'); } catch (e) { /* ignore */ }
    if (FX.voiceOn) FX.say('Testing. Testing. This is your P.A. announcer.');
    return FX.voiceOn;
  };
  FX.voiceName = () => { try { return localStorage.getItem('uw-voice-name') || ''; } catch (e) { return ''; } };
  FX.setVoiceName = n => { try { localStorage.setItem('uw-voice-name', n || ''); } catch (e) { /* ignore */ } };
  FX.voices = () => (typeof speechSynthesis !== 'undefined' && speechSynthesis.getVoices ? speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)).map(v => v.name) : []);
  FX.say = text => {
    if (!FX.voiceOn || typeof speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined') return;
    try {
      if (speechSynthesis.pending || speechSynthesis.speaking) speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(String(text).replace(/<[^>]+>/g, ''));
      const vn = FX.voiceName();
      if (vn) { const v = speechSynthesis.getVoices().find(x => x.name === vn); if (v) u.voice = v; }
      u.rate = 0.95; u.pitch = 0.85; u.volume = 0.9;
      speechSynthesis.speak(u);
    } catch (e) { /* speech is optional */ }
  };
  function announce(e) {
    const t = e.text.replace(/<[^>]+>/g, '');
    const pa = /PA announcer: "([^"]+)"/.exec(t);
    if (pa) return FX.say(pa[1]);
    if (e.t === 'hr') { const who = t.split(' ').slice(0, 2).join(' '); return FX.say(`${who}. Gone!`); }
    if (e.t === 'big' && /EJECTED/.test(t)) return FX.say('And he has been ejected.');
    if (e.t === 'big' && /BENCHES CLEAR/.test(t)) return FX.say('Ladies and gentlemen, please remain in your seats.');
    if (e.t === 'big' && /WALK-OFF/.test(t)) return FX.say('Walk off! Walk off!');
  }

  // Map a new log entry to a sound and a field animation
  FX.onLog = (e, el) => {
    const t = e.text;
    announce(e);
    if (e.t === 'hr') { FX.play('crack'); setTimeout(() => FX.play('roar'), 120); fly(el, 'hr'); FX.swing(el); setTimeout(() => FX.trot(el, true), 700); return; }
    if (e.t === 'hrthem') { FX.play('crack'); setTimeout(() => FX.play('groan'), 150); fly(el, 'hr'); setTimeout(() => FX.trot(el, false), 700); return; }
    if (e.t === 'combo') { FX.play('chime'); return; }
    if (e.t === 'big') {
      if (/EJECTED|tosses|HAD it/i.test(t)) FX.play('whistle');
      else if (/drills|plants one|CHARGES/i.test(t)) FX.play('thud');
      else if (/Rally mode|FURIOUS/i.test(t)) FX.play('organ');
      else if (/HIDDEN BALL|BUNT/i.test(t)) FX.play('roar');
      return;
    }
    if (e.t === 'rule' || e.t === 'combo') {
      const m = /\+(\d+) ire/.exec(t);
      if (m) FX.floatText(el, `+${m[1]} ire`, 'ire');
    }
    if (e.t === 'rule') {
      if (/dugout|kazoo|YIKES|unison/i.test(t)) FX.play('kazoo');
      else if (Math.random() < 0.35) FX.play('boo');
      return;
    }
    if (e.t === 'pbp') {
      const play = UW.BCAST && UW.BCAST.classify ? UW.BCAST.classify(t) : null;
      if (play && /^[123]B$/.test(play.kind)) { FX.play('crack'); fly(el, 'hit', play); FX.swing(el); }
      else if (play) { fly(el, 'hit', play); FX.swing(el); }
      else if (/strikes out swinging|whiffs|swings through|chases/i.test(t)) FX.swing(el);
    }
  };

  // where each kind of ball goes on the clipboard field (left field is up and to the left)
  const AIM = { P: [0, -50], C: [-4, -14], FOUL: [50, -16], '1B': [52, -54], '2B': [26, -80], SS: [-26, -80], '3B': [-52, -54],
    LF: [-90, -122], CF: [0, -138], RF: [90, -122], LFs: [-68, -100], CFs: [0, -110], RFs: [68, -100], LL: [-112, -100], RL: [112, -100],
    LCg: [-50, -140], RCg: [50, -140], LW: [-100, -150], CW: [0, -160], RW: [100, -150], HOLE: [-70, -84], EYE: [70, -84] };
  function fly(el, kind, play) {
    if (!el || FX.reducedMotion) return;
    const b = el.querySelector('.ball');
    if (!b) return;
    b.classList.remove('fly-hit', 'fly-hr');
    void b.getBBox; // reflow hint for SVG
    const aim = play && AIM[play.at];
    b.style.setProperty('--dx', (aim ? aim[0] : Math.random() * 140 - 70).toFixed(0) + 'px');
    b.style.setProperty('--dy', (aim ? aim[1] : -70) + 'px');
    requestAnimationFrame(() => b.classList.add(kind === 'hr' ? 'fly-hr' : 'fly-hit'));
  }

  // ---------------------------------------------------------------------------
  // Pitcher face: brows, mouth, color, sweat and steam react to ire/composure
  // ---------------------------------------------------------------------------
  FX.face = (ire, comp, size) => {
    size = size || 74;
    const a = Math.min(1, ire / 100), c = Math.max(0, Math.min(1, comp / 100));
    const red = Math.round(232 + 23 * a), grn = Math.round(196 - 110 * a), blu = Math.round(160 - 90 * a);
    const brow = 4 + a * 10;            // inward brow tilt
    const mouth = 8 - a * 16;           // smile -> scowl
    const sweat = c < 0.45;
    const steam = a > 0.8;
    return `<svg class="face" viewBox="0 0 100 100" width="${size}" height="${size}" aria-label="pitcher mood">
      ${steam ? `<g class="steam"><path d="M30 18 q-6 -8 0 -16" /><path d="M70 18 q6 -8 0 -16" /></g>` : ''}
      <circle cx="50" cy="55" r="34" fill="rgb(${red},${grn},${blu})" stroke="#23201b" stroke-width="3"/>
      <path d="M22 35 Q50 20 78 35 L78 30 Q50 12 22 30 Z" fill="#23201b"/>
      <line x1="30" y1="${44 - brow / 3}" x2="44" y2="${44 + brow / 2}" stroke="#23201b" stroke-width="4" stroke-linecap="round"/>
      <line x1="70" y1="${44 - brow / 3}" x2="56" y2="${44 + brow / 2}" stroke="#23201b" stroke-width="4" stroke-linecap="round"/>
      <circle cx="38" cy="54" r="4" fill="#23201b"/><circle cx="62" cy="54" r="4" fill="#23201b"/>
      <path d="M36 ${74 - mouth / 2} Q50 ${74 + mouth} 64 ${74 - mouth / 2}" fill="none" stroke="#23201b" stroke-width="4" stroke-linecap="round"/>
      ${sweat ? `<path class="sweat" d="M80 44 q4 7 0 10 q-4 -3 0 -10z" fill="#5fa8e8"/><path class="sweat s2" d="M20 50 q3 6 0 8 q-3 -2 0 -8z" fill="#5fa8e8"/>` : ''}
      ${c < 0.25 ? `<path class="crack" d="M50 21 L46 34 L54 42 L47 55 L52 63" fill="none" stroke="#23201b" stroke-width="2.2" stroke-linejoin="round"/><path class="crack" d="M54 42 L63 46" fill="none" stroke="#23201b" stroke-width="1.6"/>` : ''}
    </svg>`;
  };

  // ---------------------------------------------------------------------------
  // The field: persistent SVG. Runners are tracked by identity and travel the
  // basepaths (home -> 1st -> 2nd -> 3rd -> home). Ball flies on hits.
  // ---------------------------------------------------------------------------
  const POS = { home: [120, 172], 0: [175, 120], 1: [120, 65], 2: [65, 120] };
  const NS = 'http://www.w3.org/2000/svg';
  FX.reducedMotion = false;
  try { FX.reducedMotion = localStorage.getItem('uw-rm') === '1' || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { /* ignore */ }

  const place = (c, xy) => { if (c.style) c.style.transform = `translate(${xy[0]}px, ${xy[1]}px)`; };
  // base index: -1 = home (batting), 0..2 = first..third, 3 = home (scoring)
  const at = b => b < 0 || b > 2 ? POS.home : POS[b];
  function run(c, from, to, perBase) {
    const pts = []; for (let b = from; b <= to; b++) pts.push(at(b));
    if (pts.length < 2 || FX.reducedMotion || typeof c.animate !== 'function') { place(c, at(to)); return 0; }
    const ms = (perBase || 420) * (pts.length - 1);
    const frames = pts.map((p, i) => ({ transform: `translate(${p[0]}px, ${p[1]}px)`, offset: i / (pts.length - 1) }));
    place(c, at(to));
    c.animate(frames, { duration: ms, easing: 'linear' });
    return ms;
  }
  // a home run: the hitter's dot trots all the way around
  FX.trot = (el, ours) => {
    const svg = el && el.querySelector && el.querySelector('svg.field'), layer = svg && svg.querySelector('.runners');
    if (!layer || !document.createElementNS || FX.reducedMotion) return;
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('r', '6'); c.setAttribute('cx', '0'); c.setAttribute('cy', '0'); c.setAttribute('class', 'runner on' + (ours ? ' ours' : ''));
    layer.appendChild(c); place(c, POS.home);
    const ms = run(c, -1, 3, 650);
    setTimeout(() => c.classList && c.classList.add('gone'), ms);
    setTimeout(() => c.parentNode && c.parentNode.removeChild(c), ms + 500);
  };
  FX.field = (el, g) => {
    if (!el) return;
    if (!el.querySelector('svg.field')) {
      // v14: drawn in the broadcast's hand: ink outlines, a mowed outfield, the stands, the wall,
      // dot-screen dirt, and all nine fielders in their team's color
      el.innerHTML = `<svg class="field" viewBox="0 0 240 200" aria-label="Baseball field showing runners on base">
        <defs><pattern id="fd-dots" width="3" height="3" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r=".55" fill="#6b4a2e" opacity=".55"/></pattern>
          <clipPath id="fd-out"><path d="M120 190 L10 80 A155 155 0 0 1 230 80 Z"/></clipPath></defs>
        <path d="M120 196 L0 76 A170 170 0 0 1 240 76 Z" fill="#3a3236"/>
        ${Array.from({ length: 60 }, (_, i) => { const a = Math.PI * (1.17 + i / 60 * .66), r = 162 + (i % 3) * 5; return `<circle cx="${(120 + Math.cos(a) * r).toFixed(1)}" cy="${(196 + Math.sin(a) * r).toFixed(1)}" r="1.6" fill="${['#e9dcc0', '#c2281d', '#e3ae2a', '#7c6c8f'][i % 4]}"/>`; }).join('')}
        <path d="M120 190 L10 80 A155 155 0 0 1 230 80 Z" fill="#2f6b3c" stroke="#1f1b16" stroke-width="2"/>
        <g clip-path="url(#fd-out)" opacity=".12">${Array.from({ length: 9 }, (_, i) => `<path d="M120 190 L${-40 + i * 40} 0 L${-20 + i * 40} 0 Z" fill="#fff"/>`).join('')}</g>
        <path d="M10 80 A155 155 0 0 1 230 80" fill="none" stroke="#1d4a2c" stroke-width="5"/>
        <path d="M120 175 L65 120 L120 65 L175 120 Z" fill="#b7895a" stroke="#1f1b16" stroke-width="1.5"/>
        <path d="M120 175 L65 120 L120 65 L175 120 Z" fill="url(#fd-dots)"/>
        <path d="M120 160 L80 120 L120 80 L160 120 Z" fill="#3d7e4a" stroke="#1f1b16" stroke-width="1"/>
        <path d="M120 178 L14 72 M120 178 L226 72" stroke="#fff" stroke-width="1.2" opacity=".85"/>
        <circle cx="120" cy="122" r="9" fill="#b7895a" stroke="#1f1b16" stroke-width="1.2"/>
        <g class="fielders">${[[150, 108], [96, 100], [62, 112], [178, 112], [60, 52], [120, 34], [180, 52]].map(([x, y]) => `<circle class="fielder" cx="${x}" cy="${y}" r="4.2"/>`).join('')}</g>
        <rect class="base b1" x="169" y="114" width="12" height="12" transform="rotate(45 175 120)"/>
        <rect class="base b2" x="114" y="59" width="12" height="12" transform="rotate(45 120 65)"/>
        <rect class="base b3" x="59" y="114" width="12" height="12" transform="rotate(45 65 120)"/>
        <path d="M114 172 h12 l-6 7z" fill="#fff"/>
        <g class="runners"></g>
        <circle class="pitcher" cx="120" cy="118" r="5"/>
        <g class="batter"><circle cx="108" cy="172" r="5"/><line class="bat" x1="108" y1="172" x2="100" y2="160" stroke="#d9b98a" stroke-width="2.5" stroke-linecap="round"/></g>
        <circle class="ball" cx="120" cy="170" r="3.2"/>
      </svg>`;
      el._runners = new Map();
    }
    const svg = el.querySelector('svg.field');
    if (!svg || !svg.querySelector) return;
    const layer = svg.querySelector('.runners');
    const weBat = g.home ? !g.top : g.top;
    const seen = new Set();
    const map = el._runners || (el._runners = new Map());
    // Runners travel the base paths, never across the diamond: a double goes home → 1st → 2nd,
    // first-to-third goes by way of second, a run scores by carrying on to home. A runner put out
    // fades where he stands; he doesn't walk back to the plate.
    const half = `${g.inning}${g.top ? 't' : 'b'}`;
    if (el._half !== undefined && el._half !== half) { map.forEach(R => { if (R.c.parentNode) R.c.parentNode.removeChild(R.c); }); map.clear(); }
    const runsNow = weBat ? g.score.us : g.score.them;
    let scored = el._half === half && el._runs !== undefined ? Math.max(0, runsNow - el._runs) : 0;
    el._half = half; el._runs = runsNow;
    [0, 1, 2].forEach(i => {
      const r = g.bases[i];
      const b = svg.querySelector('.b' + (i + 1));
      if (b && b.classList) b.classList.toggle('occ', !!r);
      if (!r || !layer || !document.createElementNS) return;
      const id = r.id || r.name;
      seen.add(id);
      let R = map.get(id);
      if (!R) {
        const c = document.createElementNS(NS, 'circle');
        c.setAttribute('r', '6'); c.setAttribute('cx', '0'); c.setAttribute('cy', '0');
        c.setAttribute('class', 'runner on' + (weBat ? ' ours' : ''));
        layer.appendChild(c);
        R = { c, base: -1 }; map.set(id, R);
        place(c, POS.home);
      }
      if (R.base !== i) { run(R.c, R.base, i); R.base = i; }
    });
    // runners who left the bases: the lead runners score (as many as the runs that just came in),
    // the rest were put out
    [...map.entries()].filter(([id]) => !seen.has(id)).sort((a, b) => b[1].base - a[1].base).forEach(([id, R]) => {
      map.delete(id);
      const c = R.c;
      if (scored > 0) { scored--; const ms = run(c, R.base, 3); setTimeout(() => c.classList && c.classList.add('gone'), ms); setTimeout(() => c.parentNode && c.parentNode.removeChild(c), ms + 500); }
      else { if (c.classList) c.classList.add('gone', 'out'); setTimeout(() => { if (c.parentNode) c.parentNode.removeChild(c); }, 700); }
    });
    g._lastHalf = g.top;
    const bt = svg.querySelector('.batter');
    if (bt && bt.classList) bt.classList.toggle('ours', weBat);
    const pc = svg.querySelector('.pitcher');
    if (pc && pc.classList) pc.classList.toggle('ours', !weBat);
    // the fielding side wears its color; the batting side wears its own
    if (svg.style && svg.style.setProperty && g.T) { svg.style.setProperty('--fieldc', weBat ? (g.T.color || '#555') : '#b8241b'); svg.style.setProperty('--batc', weBat ? '#b8241b' : (g.T.color || '#555')); }
  };
  FX.floatText = (el, text, cls) => {
    if (!el || FX.reducedMotion || !document.createElementNS) return;
    const svg = el.querySelector && el.querySelector('svg.field');
    if (!svg || !svg.appendChild) return;
    const t = document.createElementNS(NS, 'text');
    t.setAttribute('x', String(120 + Math.round(Math.random() * 30 - 15)));
    t.setAttribute('y', '108');
    t.setAttribute('class', 'floater ' + (cls || ''));
    t.textContent = text;
    svg.appendChild(t);
    setTimeout(() => { if (t.parentNode) t.parentNode.removeChild(t); }, 1400);
  };
  FX.swing = el => {
    if (!el || FX.reducedMotion) return;
    const b = el.querySelector && el.querySelector('.batter');
    if (!b || !b.classList) return;
    b.classList.remove('swing');
    requestAnimationFrame(() => b.classList.add('swing'));
  };

  // ---------------------------------------------------------------------------
  // Crowd ambience: a filtered-noise bed whose volume follows the tension
  // ---------------------------------------------------------------------------
  let amb = null;
  FX.ambience = level => {
    if (!FX.soundOn || level === null) {
      if (amb) { try { amb.src.stop(); } catch (e) { /* ignore */ } amb = null; }
      return;
    }
    if (!ensure()) return;
    if (!amb && PACK.raw.crowd) { const p = playBuffer('crowd', true); if (p) { p.gain.gain.value = 0.0001; amb = { src: p.src, gain: p.gain, last: 0, rec: true }; } }
    if (!amb) {
      const n = noise(4); n.loop = true;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 650; f.Q.value = 0.4;
      const gn = ctx.createGain(); gn.gain.value = 0.0001;
      n.connect(f); f.connect(gn); gn.connect(ctx.destination); n.start();
      amb = { src: n, gain: gn, last: 0 };
    }
    const target = amb.rec ? (PACK.vol.crowd !== undefined ? PACK.vol.crowd : 1) * (0.25 + Math.min(1, level / 100) * 0.75) : 0.015 + Math.min(1, level / 100) * 0.06;
    amb.gain.gain.linearRampToValueAtTime(target, ctx.currentTime + 0.8);
    if (level >= 70 && amb.last < 70) FX.play('organ');
    amb.last = level;
  };
  // ---------------------------------------------------------------------------
  // Generated faces for every player, and team logos
  // ---------------------------------------------------------------------------
  const hash = str => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const SKIN = ['#f1c9a5', '#e0ac82', '#c68b5f', '#9c6b43', '#6e4a2f'];
  const HAIR = ['#2b1d12', '#5a3a1e', '#a0662e', '#d8b26a', '#1a1a1a', '#7a7a7a'];
  FX.playerFace = (p, size, cap) => {
    size = size || 30;
    const h = hash(p.id || p.name || 'x');
    const skin = SKIN[h % SKIN.length], hair = HAIR[(h >>> 3) % HAIR.length];
    const mood = p.mood === undefined ? 60 : p.mood;
    const mouth = mood >= 65 ? 'M38 70 Q50 80 62 70' : mood >= 35 ? 'M40 72 L60 72' : 'M38 76 Q50 66 62 76';
    const brow = mood < 35 ? 'M32 44 L44 48 M68 44 L56 48' : 'M32 46 L44 45 M56 45 L68 46';
    const a = p.arch;
    const jaw = [30, 28, 32, 27][(h >>> 5) % 4], nose = (h >>> 7) % 3, facial = (h >>> 9) % 5, eyeblack = (h >>> 11) % 4 === 0;
    const variety =
      (nose === 0 ? '<path d="M50 56 q-3 7 2 9" stroke="#23201b" stroke-width="2" fill="none"/>' : nose === 1 ? '<path d="M48 58 h5" stroke="#23201b" stroke-width="2"/>' : '<circle cx="50" cy="61" r="2.5" fill="none" stroke="#23201b" stroke-width="1.6"/>') +
      (facial === 1 ? `<path d="M30 66 Q50 92 70 66" stroke="${hair}" stroke-width="5" fill="none" stroke-dasharray="1.5 2.5"/>` : facial === 2 ? `<path d="M44 82 q6 5 12 0" stroke="${hair}" stroke-width="5" fill="none"/>` : '') +
      (eyeblack ? '<rect x="34" y="59" width="11" height="3" fill="#23201b"/><rect x="55" y="59" width="11" height="3" fill="#23201b"/>' : '');
    const extras = variety +
      (a === 'showboat' || a === 'diva' ? '<rect x="30" y="49" width="40" height="9" rx="4" fill="#111"/>' : '') +
      (a === 'villain' ? '<path d="M36 66 Q50 60 64 66 Q58 70 50 67 Q42 70 36 66Z" fill="' + hair + '"/>' : '') +
      (a === 'veteran' ? '<path d="M34 64 Q50 92 66 64 Q62 80 50 82 Q38 80 34 64Z" fill="#9a9a9a" opacity=".85"/>' : '') +
      (a === 'hothead' ? '<path d="M24 36 l4 -6 M76 36 l-4 -6" stroke="#c2281d" stroke-width="3"/>' : '') +
      (a === 'iceman' ? '<circle cx="80" cy="30" r="4" fill="#9ad0f5"/><circle cx="22" cy="40" r="3" fill="#9ad0f5"/>' : '');
    return `<svg class="pface" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">
      <ellipse cx="50" cy="57" rx="${jaw}" ry="30" fill="${skin}" stroke="#23201b" stroke-width="2.5"/>
      <path d="M20 44 Q50 8 80 44 L80 38 Q50 14 20 38Z" fill="${cap || '#c2281d'}" stroke="#23201b" stroke-width="2"/>
      <path d="M18 44 h30" stroke="${cap || '#c2281d'}" stroke-width="5" stroke-linecap="round"/>
      <path d="M22 46 q2 10 6 14 M78 46 q-2 10 -6 14" stroke="${hair}" stroke-width="5" fill="none"/>
      <path d="${brow}" stroke="#23201b" stroke-width="3" stroke-linecap="round"/>
      ${a === 'showboat' || a === 'diva' ? '' : '<circle cx="40" cy="54" r="3.2" fill="#23201b"/><circle cx="60" cy="54" r="3.2" fill="#23201b"/>'}
      <path d="${mouth}" stroke="#23201b" stroke-width="3" fill="none" stroke-linecap="round"/>
      ${extras}
    </svg>`;
  };
  FX.logo = (t, size) => {
    size = size || 34;
    const init = UW.escHtml((t.name || '?').slice(0, 2).toUpperCase());
    const col = UW.cleanColor(t.color, '#555555');
    return `<svg class="logo" viewBox="0 0 100 100" width="${size}" height="${size}" aria-label="${UW.escHtml(t.city)} ${UW.escHtml(t.name)} logo">
      <circle cx="50" cy="50" r="46" fill="${col}" stroke="#23201b" stroke-width="4"/>
      <circle cx="50" cy="50" r="38" fill="none" stroke="#f3ecd9" stroke-width="2" stroke-dasharray="4 4"/>
      <text x="50" y="62" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="34" fill="#f3ecd9">${init}</text>
    </svg>`;
  };

  // ---------------------------------------------------------------------------
  // Broadcast view: a canvas-drawn field with a pitch animation, crowd and banners
  // ---------------------------------------------------------------------------
  // (the broadcast camera lives in broadcast.js)
  // ---------------------------------------------------------------------------
  // Music: a generative organ bed that follows the tension
  // ---------------------------------------------------------------------------
  let musicTimer = null, musicLevel = 0, chordI = 0;
  const MAJOR = [[262, 330, 392], [349, 440, 523], [392, 494, 587], [262, 330, 392]];
  const MINOR = [[220, 262, 330], [175, 220, 262], [196, 247, 294], [165, 196, 247]];
  FX.music = level => {
    if (level === null || !FX.soundOn || !FX.musicOn) {
      if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
      return;
    }
    musicLevel = level;
    if (musicTimer || !ensure()) return;
    musicTimer = setInterval(() => {
      if (!ctx || !FX.soundOn) return;
      const tense = musicLevel >= 60;
      const ch = (tense ? MINOR : MAJOR)[chordI++ % 4];
      const t = ctx.currentTime;
      ch.forEach(f => tone('triangle', f / 2, t, tense ? 1.2 : 1.9, 0.025));
      if (tense) tone('square', ch[0], t + 0.6, 0.15, 0.02);
    }, 2000);
  };
  FX.musicOn = (() => { try { return localStorage.getItem('uw-music') === '1'; } catch (e) { return false; } })();
  FX.toggleMusic = () => { FX.musicOn = !FX.musicOn; try { localStorage.setItem('uw-music', FX.musicOn ? '1' : '0'); } catch (e) { /* ignore */ } if (!FX.musicOn) FX.music(null); return FX.musicOn; };
  SOUNDS.stinger = () => { const t = ctx.currentTime; [392, 494, 587, 784, 988].forEach((f, i) => tone('square', f, t + i * 0.06, 0.09, 0.06)); };

  SOUNDS.tension = () => {
    const t = ctx.currentTime;
    [0, 0.5].forEach(d => { const o = tone('sine', 55, t + d, 0.4, 0.25); o.frequency.exponentialRampToValueAtTime(48, t + d + 0.4); });
  };
  // v10: sounds tied to the visuals
  SOUNDS.gavel = () => { // a wooden thunk with a short knock
    const t = ctx.currentTime; const o = tone('sine', 160, t, 0.16, 0.6); o.frequency.exponentialRampToValueAtTime(60, t + 0.16);
    const n = noise(0.05), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 1.5; env(g, t, 0.001, 0.4, 0.01, 0.05); n.connect(f); f.connect(g); g.connect(ctx.destination); n.start(t);
  };
  SOUNDS.type = () => { // a few typewriter clacks and the bell
    const t = ctx.currentTime;
    for (let i = 0; i < 6; i++) { const n = noise(0.02), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'highpass'; f.frequency.value = 2500; env(g, t + i * 0.07, 0.001, 0.25, 0.005, 0.02); n.connect(f); f.connect(g); g.connect(ctx.destination); n.start(t + i * 0.07); }
    tone('triangle', 2093, t + 0.48, 0.25, 0.05);
  };
  SOUNDS.swell = () => { // the crowd rising under the replay
    const t = ctx.currentTime, n = noise(2.4), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = 'bandpass'; f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(1100, t + 1.6); f.Q.value = 0.5;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.32, t + 1.4); g.gain.linearRampToValueAtTime(0, t + 2.4);
    n.connect(f); f.connect(g); g.connect(ctx.destination); n.start(t);
  };
  SOUNDS.sting = () => { const t = ctx.currentTime; [[262, 330, 392], [294, 370, 440], [330, 415, 494]].forEach((ch, i) => ch.forEach(f => tone('square', f, t + i * 0.22, 0.2, 0.04))); }; // tale-of-the-tape organ sting
})();
