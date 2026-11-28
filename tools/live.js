// Live-game checks: things only a real game in motion shows (staged events can't).
//  1. Manager view: every runner dot stays on the base paths (home → 1st → 2nd → 3rd → home),
//     never cutting across the diamond (the v15.6 bug).
//  2. Broadcast view: every ball in play the play-by-play describes gets the play camera, and
//     the play reader understands every line (the v15.2 "random direction" class of bug).
//  3. No page errors in either view.
// Prints "live: ok" when everything holds.   node tools/live.js
const path = require('path');
const { loadPlaywright, startServer, click } = require(path.join(__dirname, 'screens.js'));
const { chromium } = loadPlaywright();
const PORT = 8797;
const server = startServer(PORT);

async function startGame(page, view) {
  await page.goto(`http://localhost:${PORT}/`);
  await page.evaluate(v => { localStorage.clear(); localStorage.setItem('uw-rm', '0'); localStorage.setItem('uw-view', v); localStorage.setItem('uw-focus', '0'); localStorage.setItem('uw-tips', '{"decision":1,"malice":1,"ire":1}'); }, view);
  await page.reload(); await page.waitForTimeout(400);
  await page.evaluate(() => { const s = document.querySelector('.titleseq'); if (s) s.click(); });
  await click(page, '[data-act="new"]'); await click(page, '[data-act="closeModal"]');
  await page.evaluate(() => { let g = 0; while (document.querySelector('[data-act="bevent"]') && g++ < 12) document.querySelector('[data-act="bevent"]').click(); const c = document.querySelector('[data-act="closeModal"]'); if (c) c.click(); });
  await click(page, '[data-act="play"]'); await click(page, '[data-act="coachskip"]');
  await page.evaluate(() => { const s = document.querySelector('[data-act="speed"][data-s="normal"]'); if (s) s.click(); setInterval(() => { const d = document.querySelector('[data-act="decide"]'); if (d) d.click(); }, 300); });
}

(async () => {
  await new Promise(r => setTimeout(r, 400));
  const browser = await chromium.launch({ channel: 'chromium' }).catch(() => chromium.launch());
  const problems = [];
  // ---- 1. the Manager view's runners
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
    page.on('pageerror', e => problems.push('manager view page error: ' + e.message));
    await startGame(page, 'manager');
    const r = await page.evaluate(async () => {
      const H = [120, 172], B1 = [175, 120], B2 = [120, 65], B3 = [65, 120], segs = [[H, B1], [B1, B2], [B2, B3], [B3, H]];
      const dseg = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
      let moving = 0, off = 0, worst = 0;
      const t0 = performance.now();
      // 40 s, or longer (up to 80 s) on a quiet stretch until there's enough movement to judge
      while (performance.now() - t0 < 40000 || (moving < 60 && performance.now() - t0 < 80000)) {
        await new Promise(res => setTimeout(res, 50));
        document.querySelectorAll('#fieldsvg .runner').forEach(c => {
          if (!c.getAnimations || !c.getAnimations().length) return;
          const m = new DOMMatrix(getComputedStyle(c).transform), d = Math.min(...segs.map(([a, b]) => dseg([m.e, m.f], a, b)));
          moving++; worst = Math.max(worst, d); if (d > 3) off++;
        });
      }
      return { moving, off, worst };
    });
    console.log(`manager view: ${r.moving} samples of runners moving, ${r.off} off the base paths (worst ${r.worst.toFixed(1)})`);
    if (r.moving < 20) problems.push('manager view: too few runner movements sampled to judge');
    if (r.off) problems.push(`manager view: runners left the base paths ${r.off} times`);
    await page.close();
  }
  // ---- 2. the broadcast's play camera
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
    page.on('pageerror', e => problems.push('broadcast page error: ' + e.message));
    await startGame(page, 'broadcast');
    const r = await page.evaluate(async () => {
      const sent = [];
      const orig = UW.BCAST.event;
      UW.BCAST.event = (type, data) => { if (type === 'play') sent.push(data && data.kind); return orig(type, data); };
      const seen = new Set(); let lines = 0, unread = [];
      const outcome = /singles|doubles|triple|grounds|grounder|chops|bounces out|rolls over|flies|fly\b|pops|skies|lines out|liner|bloops|slaps|flares|dunks|beats out|seeing-eye|for two|into the gap|thrown out/;
      const t0 = performance.now();
      while (performance.now() - t0 < 40000 || (lines < 8 && performance.now() - t0 < 80000)) {
        await new Promise(res => setTimeout(res, 100));
        document.querySelectorAll('#log > div').forEach(d => {
          if (seen.has(d)) return; seen.add(d);
          const txt = d.textContent || '';
          if (!outcome.test(txt) || /home run|CRUSHES|launches|sneaks one over|parking lot|second deck|foul pole|moonshot|bullpen with room/i.test(txt)) return;
          lines++;
          if (!UW.BCAST.classify(txt)) unread.push(txt.slice(0, 80));
        });
      }
      UW.BCAST.event = orig;
      return { lines, plays: sent.length, unread };
    });
    console.log(`broadcast: ${r.lines} balls in play in the log, ${r.plays} sent to the play camera, ${r.unread.length} lines the play reader didn't understand`);
    r.unread.slice(0, 5).forEach(u => console.log('  unread: ' + u));
    if (r.lines < 5) problems.push('broadcast: too few balls in play to judge');
    if (r.unread.length) problems.push(`broadcast: ${r.unread.length} play-by-play lines not understood`);
    if (r.plays < r.lines * .85) problems.push(`broadcast: only ${r.plays} of ${r.lines} balls in play reached the camera`);
    await page.close();
  }
  await browser.close(); server.kill();
  problems.forEach(p => console.log('! ' + p));
  console.log(problems.length ? `live: ${problems.length} problem${problems.length > 1 ? 's' : ''}` : 'live: ok');
  process.exitCode = problems.length ? 1 : 0;
})().catch(e => { console.error(e); server.kill(); process.exitCode = 1; });
