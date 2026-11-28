// Real-speed motion review for the broadcast camera. Headless Chromium's old mode
// throttles requestAnimationFrame to ~2 fps, so this uses the new headless mode
// (or a visible window with --headed), checks the frame rate it actually gets, then
// fires each big moment and samples the canvas over time into a contact sheet:
//   shots/motion/<moment>.png   (frames left→right, top→bottom, with timestamps)
//   shots/motion/video/*.webm   (a recording of the whole session)
// Usage:  node tools/motion.js [--headed] [--phone] [--only hr,brawl]
const path = require('path');
const fs = require('fs');
const { loadPlaywright, startServer, click, clearBriefings } = require('./screens');
const { chromium } = loadPlaywright();

const ARGS = process.argv.slice(2);
const HEADED = ARGS.includes('--headed');
const PHONE = ARGS.includes('--phone'); // a phone held upright: the portrait broadcast layout
const ONLY = (ARGS[ARGS.indexOf('--only') + 1] || '').split(',').filter(Boolean);
const OUT = path.join(__dirname, '..', 'shots', 'motion');
fs.mkdirSync(path.join(OUT, 'video'), { recursive: true });
const PORT = 8796;
const server = startServer(PORT);

// name, how to fire it (runs in the page), how long to watch (ms), sample every (ms)
const MOMENTS = [
  ['hit', () => UW.BCAST.event('hit', { kind: 'hit' }), 1500, 100],
  // CAM 3 plays, read from real play-by-play lines, with runners on
  ['single', () => UW.BCAST.event('play', Object.assign({ bases: [1, 0, 1] }, UW.BCAST.classify('Joe singles to left.'))), 2500, 160],
  ['double', () => UW.BCAST.event('play', Object.assign({ bases: [1, 0, 0] }, UW.BCAST.classify('Joe rips a double into the gap.'))), 3100, 200],
  ['groundout', () => UW.BCAST.event('play', Object.assign({ bases: [0, 1, 0] }, UW.BCAST.classify('Joe grounds out to short.'))), 2300, 140],
  ['dp', () => UW.BCAST.event('play', Object.assign({ bases: [1, 0, 0] }, UW.BCAST.classify('Joe grounds into a double play.'))), 6800, 400],
  ['closeplay', () => UW.BCAST.event('play', Object.assign({ bases: [0, 1, 0] }, UW.BCAST.classify('Joe singles to left.'))), 3500, 220],
  ['flyout', () => UW.BCAST.event('play', Object.assign({ bases: [0, 0, 0] }, UW.BCAST.classify('Joe lifts a lazy fly to right.'))), 2400, 150],
  ['hr', () => UW.BCAST.event('hr', { ours: true }), 8800, 460],
  ['brawl', () => { UW.BCAST.event('brawl'); UW.BCAST.event('freeze', { text: 'BENCHES CLEAR' }); }, 3600, 240],
  ['eject', () => { UW.BCAST.event('eject'); UW.BCAST.event('freeze', { text: 'EJECTED' }); }, 2600, 200],
  ['ire', () => { UW.BCAST.event('banner', { text: 'IRE SPIKE +18 — THE PITCHER' }); UW.BCAST.event('float', { text: '+18 IRE', color: '#ff6b5e' }); UW.BCAST.event('float', { text: '+0.6 MALICE' }); }, 1800, 150],
  ['tape', () => { const t = UW.TEAMS[0]; UW.BCAST.event('tape', { title: 'SERIES OPENER · TALE OF THE TAPE', nameA: 'Port Hollis Dirtbags', recA: '4-2', colorA: '#8f1d16', crestA: UW.ART.crest({ id: 'us', name: 'Dirtbags', city: 'Port Hollis', color: '#b8241b' }, 96), nameB: `${t.city} ${t.name}`, recB: '3-3', colorB: t.color, crestB: UW.ART.crest(t, 96), rivalry: 55 }); }, 5000, 400],
  ['walkoff', () => UW.BCAST.event('walkoff'), 4000, 330],
  ['dugout', () => { UW.BCAST.event('dugout', { label: 'CAM 5 · THE DIRTBAGS DUGOUT IS ENJOYING THIS' }); UW.BCAST.event('react', { svg: UW.ART.moodFace({ name: 'X' }, 80, 30, 120), label: 'REACTION CAM · THE PITCHER' }); }, 2000, 200],
  ['kick', () => UW.BCAST.event('kdirt'), 1400, 140],
  ['package', () => { UW.BCAST.event('lower', { title: 'Rusty Vance', sub: '2B · .287 · 4 HR this season', tag: 'The Pest', svg: UW.FX.playerFace({ id: 'x', name: 'Rusty Vance' }, 84) }); UW.BCAST.caption('Rusty Vance takes ball four and walks very, very slowly to first.'); setTimeout(() => UW.BCAST.event('wrap', { text: 'END OF 3 · PILGRIMS 2 — DIRTBAGS 3' }), 1500); }, 4200, 300],
  ['tarp', () => UW.BCAST.event('tarp'), 4000, 400]
].filter(m => !ONLY.length || ONLY.includes(m[0]));

(async () => {
  await new Promise(r => setTimeout(r, 400));
  const browser = await chromium.launch(HEADED ? { headless: false } : { channel: 'chromium' }).catch(() => chromium.launch({ headless: !HEADED }));
  const vp = PHONE ? { width: 390, height: 844 } : { width: 1280, height: 860 };
  const ctx = await browser.newContext({ viewport: vp, isMobile: PHONE, hasTouch: PHONE, recordVideo: { dir: path.join(OUT, 'video'), size: vp } });
  const page = await ctx.newPage();
  await page.goto(`http://localhost:${PORT}/`);
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('uw-rm', '0'); localStorage.setItem('uw-view', 'broadcast'); localStorage.setItem('uw-tips', '{"decision":1,"malice":1}'); });
  await page.reload();
  await click(page, '[data-act="new"]'); await clearBriefings(page);
  await click(page, '[data-act="play"]');
  await click(page, '[data-act="coachskip"]');
  await click(page, '[data-act="pause"]');
  await page.waitForTimeout(5200); // let the series-opener card finish
  // without a broadcast on screen every moment below would "pass" with nothing drawn
  if (!(await page.evaluate(() => !!document.getElementById('bcast')))) {
    console.log('! the game never started (no broadcast on screen); nothing was measured');
    await browser.close(); server.kill(); process.exit(1);
  }
  const fps = await page.evaluate(() => new Promise(r => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else r(n / ((performance.now() - t0) / 1000)); }; requestAnimationFrame(f); }));
  console.log(`requestAnimationFrame: ${fps.toFixed(1)} fps${fps < 20 ? '  (throttled: try --headed)' : ''}`);
  // the middle of three runs of 30: a single run varies by about a millisecond
  const ms = await page.evaluate(() => { UW.FX.reducedMotion = true; UW.BCAST.audit = false; UW.BCAST.redraw(); const runs = []; for (let r = 0; r < 3; r++) { const t1 = performance.now(); for (let i = 0; i < 30; i++) UW.BCAST.redraw(); runs.push((performance.now() - t1) / 30); } UW.FX.reducedMotion = false; return runs.sort((a, b) => a - b)[1]; });
  console.log(`cost of one broadcast frame: ${ms.toFixed(2)} ms (budget ~4 ms)`);
  // every text draw is checked: off the canvas, or one overlay's text over another's
  await page.evaluate(() => { UW.BCAST.audit = true; });
  let problems = 0;
  for (const [name, fire, dur, step] of MOMENTS) {
    await page.evaluate(() => { UW.BCAST.issues = {}; });
    const sheet = await page.evaluate(async ([src, dur, step, name]) => {
      const cv = document.getElementById('bcast');
      if (!cv) return null;
      const frames = [];
      (0, eval)('(' + src + ')')();
      const t0 = performance.now();
      while (performance.now() - t0 < dur) {
        await new Promise(r => requestAnimationFrame(() => r()));
        const t = performance.now() - t0;
        if (!frames.length || t - frames[frames.length - 1].t >= step) {
          const c = document.createElement('canvas'); c.width = cv.width / 2; c.height = cv.height / 2;
          c.getContext('2d').drawImage(cv, 0, 0, c.width, c.height); frames.push({ t, c });
        }
      }
      const cols = 4, fw = frames[0].c.width, fh = frames[0].c.height, pad = 6;
      const rows = Math.ceil(frames.length / cols);
      const S = document.createElement('canvas'); S.width = cols * (fw + pad) + pad; S.height = rows * (fh + pad + 16) + pad + 26;
      const x = S.getContext('2d'); x.fillStyle = '#1b1b1b'; x.fillRect(0, 0, S.width, S.height);
      x.fillStyle = '#fff'; x.font = 'bold 16px sans-serif'; x.fillText(`${name} — ${frames.length} frames over ${dur} ms`, pad, 19);
      frames.forEach((f, i) => { const cx = pad + (i % cols) * (fw + pad), cy = 26 + pad + Math.floor(i / cols) * (fh + pad + 16); x.drawImage(f.c, cx, cy); x.fillStyle = '#ddd'; x.font = '12px sans-serif'; x.fillText(`${Math.round(f.t)} ms`, cx, cy + fh + 13); });
      return S.toDataURL('image/png');
    }, [fire.toString(), dur, step, name]);
    if (!sheet) { console.log(`${name}: no broadcast canvas`); continue; }
    const file = path.join(OUT, `${name}${PHONE ? '-phone' : ''}.png`);
    fs.writeFileSync(file, Buffer.from(sheet.split(',')[1], 'base64'));
    console.log(path.relative(path.join(__dirname, '..'), file));
    const issues = await page.evaluate(() => Object.values(UW.BCAST.issues));
    issues.forEach(i => console.log(`  ! ${i}`)); problems += issues.length;
    await page.waitForTimeout(600);
  }
  await ctx.close();
  await browser.close();
  server.kill();
  console.log(`video: shots/motion/video/
${problems} overlay problem${problems === 1 ? '' : 's'} found.`);
})().catch(e => { console.error(e); server.kill(); process.exit(1); });
