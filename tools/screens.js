// Shared by tools/shoot.js and tools/contrast.js: start the local server, open the game
// in Playwright, and walk every major screen, calling visit(name) on each.
const path = require('path');
const { spawn } = require('child_process');

function loadPlaywright() {
  try { return require('playwright'); } catch (e) {
    console.error('Playwright is not installed. Run:  npm i -D playwright && npx playwright install chromium');
    process.exit(1);
  }
}
function startServer(port) {
  return spawn(process.execPath, [path.join(__dirname, 'serve.js'), String(port)], { stdio: 'ignore' });
}

const click = (page, sel) => page.evaluate(s => { const el = document.querySelector(s); if (el) el.click(); return !!el; }, sel);
const resolveBriefing = page => page.evaluate(() => { let g = 0; while (document.querySelector('[data-act="bevent"]') && g++ < 12) document.querySelector('[data-act="bevent"]').click(); const c = document.querySelector('[data-act="closeModal"]'); if (c) c.click(); });
const playGames = (page, n) => page.evaluate(n => {
  const q = s => document.querySelector(s), c = s => { const e = q(s); if (e) e.click(); };
  for (let k = 0; k < n; k++) {
    let g = 0; while (q('[data-act="bevent"]') && g++ < 12) q('[data-act="bevent"]').click(); c('[data-act="closeModal"]');
    c('[data-act="tab"][data-tab="office"]'); c('[data-act="play"]'); c('[data-act="coachskip"]'); c('[data-act="simend"]'); c('[data-act="postgame"]'); c('[data-act="closeModal"]');
  }
  let g = 0; while (q('[data-act="bevent"]') && g++ < 12) q('[data-act="bevent"]').click(); c('[data-act="closeModal"]');
}, n);
// tab changes cross-fade with View Transitions; wait for them to settle before capturing
const settle = page => page.waitForTimeout(450);

async function tour(page, port, { night, hc }, visit) {
  await page.goto(`http://localhost:${port}/`);
  await page.evaluate(([n, h]) => { localStorage.clear(); localStorage.setItem('uw-rm', '1'); localStorage.setItem('uw-tips', '{"decision":1,"malice":1}'); if (n) localStorage.setItem('uw-night', '1'); if (h) localStorage.setItem('uw-hc', '1'); }, [!!night, !!hc]);
  await page.reload();
  await visit('01-title');
  await click(page, '[data-act="new"]');
  await visit('02-intro');
  await click(page, '[data-act="closeModal"]'); await settle(page);
  await visit('03-briefing');
  await resolveBriefing(page);
  await playGames(page, 6); await settle(page);
  await visit('04-office');
  for (const [tab, sub, name] of [['plan', null, '05-plan'], ['team', 'clubhouse', '06-clubhouse'], ['team', 'market', '07-market'], ['notebook', 'rules', '08-rulebook'], ['notebook', 'research', '09-research'], ['notebook', 'arms', '10-arms'], ['league', 'standings', '11-standings'], ['league', 'analytics', '12-analytics'], ['league', 'shame', '13-shame'], ['league', 'career', '14-career']]) {
    await click(page, `[data-act="tab"][data-tab="${tab}"]`); await settle(page);
    if (sub) { await click(page, `[data-act="sub"][data-id="${sub}"]`); await settle(page); }
    await visit(name);
  }
  await click(page, '[data-act="tab"][data-tab="office"]'); await settle(page);
  for (const view of ['broadcast', 'manager']) {
    await page.evaluate(v => localStorage.setItem('uw-view', v), view);
    await page.reload();
    await click(page, '[data-act="continue"]');
    await resolveBriefing(page); // "Previously, on..."
    await resolveBriefing(page); // the morning briefing
    await click(page, '[data-act="play"]');
    await click(page, '[data-act="coachskip"]');
    await click(page, '[data-act="pause"]');
    await page.evaluate(() => { for (let i = 0; i < 40; i++) { const d = document.querySelector('[data-act="decide"]'); if (d) { d.click(); continue; } document.querySelector('[data-act="step"]').click(); } });
    await visit(view === 'broadcast' ? '15-game-broadcast' : '16-game-manager');
    await click(page, '[data-act="simend"]');
    await click(page, '[data-act="postgame"]');
    if (view === 'manager') await visit('17-postgame');
    else await click(page, '[data-act="closeModal"]');
  }
  // v10 screens: the style guide (kits, papers) and the yearbook
  await page.evaluate(() => { const c = document.querySelector('[data-act="closeModal"]'); if (c) c.click(); });
  await click(page, '[data-act="tab"][data-tab="league"]'); await settle(page);
  await click(page, '[data-act="sub"][data-id="shame"]'); await settle(page);
  await click(page, '[data-act="yearbook"]');
  await visit('18-yearbook');
  await click(page, '[data-act="closeModal"]'); await settle(page);
}

// Answer every briefing item and close every modal, waiting for each fold animation (with motion on,
// a modal takes about half a second to go; clicking past it would start a game behind a briefing).
async function clearBriefings(page) {
  for (let i = 0; i < 30; i++) {
    const did = await page.evaluate(() => {
      const b = document.querySelector('[data-act="bevent"]'); if (b) { b.click(); return true; }
      const c = document.querySelector('[data-act="closeModal"]'); if (c) { c.click(); return true; }
      return false;
    });
    await page.waitForTimeout(did ? 450 : 150);
    if (!did && !(await page.evaluate(() => !!document.querySelector('.modal')))) return;
  }
}
module.exports = { loadPlaywright, startServer, tour, click, clearBriefings };
