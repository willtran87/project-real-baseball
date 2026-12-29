// Layout check: walks every screen (tools/screens.js) at phone, tablet and desktop widths
// (and a tablet held sideways) and reports what breaks the page: horizontal overflow, elements poking past the
// viewport, clipped text, and empty cards.
// Usage:  node tools/layout.js          (exits 1 on problems)
// Needs Playwright (see tools/shoot.js).
const { loadPlaywright, startServer, tour } = require('./screens');
const { chromium } = loadPlaywright();
const PORT = 8794;
const server = startServer(PORT);
const WIDTHS = [390, 768, 1024, 1440]; // 1024: a tablet held sideways

function check() {
  const out = [], vw = document.documentElement.clientWidth;
  const label = el => { const p = []; for (let e = el; e && e !== document.body && p.length < 3; e = e.parentElement) p.unshift(e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.classList.length ? '.' + [...e.classList].slice(0, 2).join('.') : '')); return p.join(' > '); };
  if (document.scrollingElement.scrollWidth > vw + 1) out.push(`page scrolls sideways (${document.scrollingElement.scrollWidth}px in ${vw}px)`);
  const scrollers = el => el.closest('.card, .log, .feed, .report, textarea, .modal, .scoreboard, [style*="overflow"]');
  document.querySelectorAll('#app *, .modal *').forEach(el => {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const cs = getComputedStyle(el);
    if (cs.position === 'fixed' || el.closest('svg, canvas, .titleseq, .phasecard, .charttip, .flash, .sr-only')) return; // fixed overlays that slam in scaled are measured mid-animation
    if (r.right > vw + 2 && !scrollers(el.parentElement || el)) out.push(`${label(el)} sticks out ${Math.round(r.right - vw)}px`);
    if ((cs.overflow === 'hidden' || cs.textOverflow === 'ellipsis') && el.scrollWidth > el.clientWidth + 2 && el.children.length === 0 && el.textContent.trim()) out.push(`${label(el)} clips its text "${el.textContent.trim().slice(0, 30)}"`);
  });
  // controls hidden in a sideways-scrolling box: the box "fits", but you'd never find the button
  // (how the phone Game Plan's rule slots went unnoticed before v18)
  if (vw <= 600) document.querySelectorAll('#app button, #app select, #app input:not([type=hidden])').forEach(el => {
    const r = el.getBoundingClientRect();
    if (!r.width || el.closest('[hidden], .sr-only, details:not([open])')) return;
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const ox = getComputedStyle(p).overflowX;
      if ((ox === 'auto' || ox === 'scroll' || ox === 'hidden') && p.scrollWidth > p.clientWidth + 2) {
        const pr = p.getBoundingClientRect();
        if (r.left >= pr.right - 4) { out.push(`${label(el)} is out of sight in a sideways-scrolling ${label(p)}`); break; }
      }
    }
  });
  document.querySelectorAll('.card, .printout, .tile').forEach(el => {
    if (!el.textContent.trim() && !el.querySelector('svg, canvas, img, input, select, button')) out.push(`${label(el)} is empty`);
  });
  return [...new Set(out)];
}

(async () => {
  await new Promise(r => setTimeout(r, 400));
  const browser = await chromium.launch();
  let problems = 0;
  // the four widths run side by side, each in its own context; each prints its own block when it finishes
  await Promise.all(WIDTHS.map(async w => {
    const lines = [], say = t => lines.push(t);
    const page = await browser.newPage({ viewport: { width: w, height: 900 } });
    await tour(page, PORT, { night: false }, async name => {
      await page.waitForTimeout(100);
      const found = await page.evaluate(check);
      problems += found.length;
      if (found.length) { say(`\n${name} @ ${w}px: ${found.length}`); found.slice(0, 8).forEach(f => say('  ' + f)); }
      else say(`${name} @ ${w}px: ok`);
    });
    await page.close(); console.log(lines.join('\n'));
  }));
  await browser.close();
  server.kill();
  console.log(`\n${problems} layout problem${problems === 1 ? '' : 's'}.`);
  process.exit(problems ? 1 : 0);
})().catch(e => { console.error(e); server.kill(); process.exit(1); });
