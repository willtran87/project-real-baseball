// Watch a whole season the way a player would, then report what repeats.
// Plays every game of a full season through the real UI (broadcast view), saving the
// postgame front page and the office every few games and a few broadcast frames, and
// counts how often each headline pattern, newspaper photo, paper, pundit line, crowd
// sign, briefing event and office state repeats.
// Usage:  node tools/season.js [--games 30] [--seed 7]
//   → shots/season/*.png and shots/season/report.md
const path = require('path');
const fs = require('fs');
const { loadPlaywright, startServer, click } = require('./screens');
const { chromium } = loadPlaywright();
const ARGS = process.argv.slice(2);
const N = +(ARGS[ARGS.indexOf('--games') + 1] || 0) || 30;
const OUT = path.join(__dirname, '..', 'shots', 'season');
fs.mkdirSync(OUT, { recursive: true });
const PORT = 8789;
const server = startServer(PORT);

// headline "pattern": names and numbers stripped, so templates can be counted
const pattern = h => String(h).replace(/\d+(\.\d+)?/g, '#').replace(/\b[A-Z][a-z]+(?:\s[A-Z][a-z]+)*\b/g, 'X').replace(/\s+/g, ' ').trim();
const tally = arr => { const m = {}; arr.forEach(x => { m[x] = (m[x] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); };

(async () => {
  await new Promise(r => setTimeout(r, 400));
  const browser = await chromium.launch({ channel: 'chromium' }).catch(() => chromium.launch());
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', e => console.log('pageerror', e.message));
  await page.goto(`http://localhost:${PORT}/`);
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('uw-rm', '1'); localStorage.setItem('uw-view', 'broadcast'); localStorage.setItem('uw-tips', '{"decision":1,"malice":1}'); });
  await page.reload();
  await click(page, '[data-act="new"]');
  await click(page, '[data-act="closeModal"]');
  const log = [];
  for (let gNo = 1; gNo <= N; gNo++) {
    const brief = await page.evaluate(() => {
      const types = [...document.querySelectorAll('.brief-item h3')].map(h => h.textContent.trim());
      let g = 0; while (document.querySelector('[data-act="bevent"]:not([disabled])') && g++ < 12) document.querySelector('[data-act="bevent"]:not([disabled])').click();
      const c = document.querySelector('[data-act="closeModal"]'); if (c) c.click();
      return types;
    });
    const over = await page.evaluate(() => !document.querySelector('[data-act="play"]'));
    if (over) break;
    if (gNo % 10 === 1) await page.screenshot({ path: path.join(OUT, `office-g${String(gNo).padStart(2, '0')}.png`), fullPage: true });
    await click(page, '[data-act="play"]');
    await click(page, '[data-act="coachskip"]');
    // a few games are watched partway, in the broadcast
    if (gNo % 10 === 5) {
      await page.evaluate(() => { for (let i = 0; i < 25; i++) { const d = document.querySelector('[data-act="decide"]'); if (d) { d.click(); continue; } const s = document.querySelector('[data-act="step"]'); if (s) s.click(); } });
      await page.waitForTimeout(300);
      const cv = await page.$('#bcast'); if (cv) await cv.screenshot({ path: path.join(OUT, `broadcast-g${String(gNo).padStart(2, '0')}.png`) });
    }
    await click(page, '[data-act="simend"]');
    await click(page, '[data-act="postgame"]');
    await page.waitForTimeout(150);
    const post = await page.evaluate(() => {
      const q = s => document.querySelector(s);
      const photo = (q('.broadsheet .photo svg') || {}).getAttribute ? q('.broadsheet .photo svg').getAttribute('aria-label') : '';
      return {
        paper: ((q('.paper') || {}).className || '').replace(/.*paper-(\w+).*/, '$1'),
        head: (q('.paper .big-head') || {}).textContent || '',
        photo: String(photo || '').replace('Newspaper photo: ', ''),
        pundits: [...document.querySelectorAll('.pundit .pl')].map(x => x.textContent.trim()),
        lede: [...document.querySelectorAll('.story p')].slice(1, 3).map(p => p.textContent.slice(0, 60))
      };
    });
    if (gNo % 10 === 0 || gNo === 1) await page.screenshot({ path: path.join(OUT, `postgame-g${String(gNo).padStart(2, '0')}.png`), fullPage: true });
    log.push(Object.assign({ g: gNo, brief }, post));
    await click(page, '[data-act="closeModal"]');
    await page.waitForTimeout(600);
    process.stdout.write(`${gNo} `);
  }
  // the office's clippings and the crowd's signs, read from the state at the end
  const end = await page.evaluate(() => {
    const out = { headlines: [], phase: document.body.className.match(/season-\w+/) };
    try { const S = JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => /save/.test(k) && !/hall/i.test(k)) || '') || 'null'); if (S) out.headlines = (S.headlines || []).map(h => h.text); } catch (e) { /* ignore */ }
    return out;
  });
  await page.screenshot({ path: path.join(OUT, 'end.png'), fullPage: true });
  await browser.close();
  server.kill();

  // ------------------------------------------------------------------ the report
  const all = (k, f) => log.flatMap(x => (f ? f(x[k]) : [x[k]])).filter(Boolean);
  const top = (list, n) => list.slice(0, n).map(([k, v]) => `| ${v} | ${String(k).replace(/\|/g, '/').slice(0, 90)} |`).join('\n');
  const games = log.length;
  const sections = [
    ['Front-page headline patterns', tally(all('head').map(pattern))],
    ['All headlines in the papers (office clippings)', tally(end.headlines.map(pattern))],
    ['Newspaper photos', tally(all('photo'))],
    ['Which paper', tally(all('paper'))],
    ['Pundit lines', tally(all('pundits', x => x))],
    ['Story paragraphs (2nd–3rd)', tally(all('lede', x => x))],
    ['Briefing events', tally(all('brief', x => x).map(pattern))]
  ];
  let md = `# A season, watched\n\n${games} games played through the UI. Counts are how many times each thing appeared; anything shown in more than a quarter of games is flagged.\n\n`;
  const flags = [];
  sections.forEach(([name, t]) => {
    md += `## ${name}\n\n| times | what |\n|---|---|\n${top(t, 12)}\n\n`;
    t.filter(([, v]) => v > Math.max(3, games / 4)).forEach(([k, v]) => flags.push(`${name}: "${String(k).slice(0, 70)}" ×${v}`));
  });
  md = md.replace('\n\n## ', `\n\n**Repeats too often:**\n${flags.map(f => `- ${f}`).join('\n') || '- nothing'}\n\n## `);
  fs.writeFileSync(path.join(OUT, 'report.md'), md);
  console.log(`\n${games} games. Repeats too often:\n${flags.map(f => '  ' + f).join('\n') || '  nothing'}\nshots/season/report.md`);
})().catch(e => { console.error(e); server.kill(); process.exit(1); });
