// Text-contrast audit: walks the same screens as tools/shoot.js in day, night and high contrast, and
// measures every visible piece of text against the surface actually behind it
// (WCAG 2 ratio: 4.5:1 for body text, 3:1 for large text).
// Usage:  node tools/contrast.js            → report failures, exit 1 if any
//         node tools/contrast.js --all      → also list near-misses (ratio < 5.5)
// Needs Playwright (see tools/shoot.js).
const { loadPlaywright, startServer, tour } = require('./screens');
const { chromium } = loadPlaywright();

const ALL = process.argv.includes('--all');
const PORT = 8797;
const server = startServer(PORT);

// Runs inside the page. Returns [{ sel, text, ratio, need, fg, bg }].
function audit() {
  const parse = s => {
    const cm = String(s).match(/color\(srgb ([^)]+)\)/); // color-mix() computes to color(srgb r g b / a)
    if (cm) { const p = cm[1].split(/[ /]+/).filter(Boolean).map(Number); return { r: p[0] * 255, g: p[1] * 255, b: p[2] * 255, a: p.length > 3 ? p[3] : 1 }; }
    const m = String(s).match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lin = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
  const lum = c => .2126 * lin(c.r) + .7152 * lin(c.g) + .0722 * lin(c.b);
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const over = (top, base) => ({ r: top.r * top.a + base.r * (1 - top.a), g: top.g * top.a + base.g * (1 - top.a), b: top.b * top.a + base.b * (1 - top.a), a: 1 });
  const hex = c => '#' + [c.r, c.g, c.b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  // Surfaces painted with gradients/images: use the color they read as
  const PAPERLIKE = el => {
    if (el.id === 'app') return parse(getComputedStyle(el).getPropertyValue('--paper').trim().replace(/^#(..)(..)(..)$/, (m, r, g, b) => `rgb(${parseInt(r, 16)},${parseInt(g, 16)},${parseInt(b, 16)})`));
    if (el.matches('.printout')) return { r: 255, g: 255, b: 255, a: 1 };
    if (el.matches('.modal.news')) return { r: 244, g: 242, b: 236, a: 1 };
    return null;
  };
  const bgOf = el => {
    const stack = [];
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
      const cs = getComputedStyle(e);
      const pl = PAPERLIKE(e);
      if (pl) { stack.push(pl); break; }
      // a gradient surface reads as the average of its color stops
      if (/gradient/.test(cs.backgroundImage) && !/url\(/.test(cs.backgroundImage)) {
        const stops = (cs.backgroundImage.match(/rgba?\([^)]+\)/g) || []).map(parse).filter(x => x && x.a > .5);
        if (stops.length) { const avg = k => stops.reduce((a, x) => a + x[k], 0) / stops.length; stack.push({ r: avg('r'), g: avg('g'), b: avg('b'), a: 1 }); break; }
      }
      const c = parse(cs.backgroundColor);
      if (c && c.a > 0) { stack.push(c); if (c.a >= .98) break; }
    }
    let base = parse(getComputedStyle(document.body).backgroundColor) || { r: 42, g: 37, b: 32, a: 1 };
    if (!stack.length || stack[stack.length - 1].a < .98) stack.push(base);
    return stack.reverse().reduce((acc, c) => (acc ? over(c, acc) : Object.assign({}, c, { a: 1 })), null);
  };
  const out = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement;
    if (!el || seen.has(el) || !n.nodeValue.trim()) continue;
    seen.add(el);
    if (el.closest('svg, canvas, script, style, [aria-hidden="true"], .locked, .cover, .sr-only, .charttip, option, .redacted')) continue;
    if (el.closest('button:disabled, [aria-disabled="true"]')) continue; // disabled controls are exempt (WCAG 1.4.3)
    const dimmed = !!el.closest('.game.tense .card:not(.fieldcard):not(.bcastcard), .game.tense .log'); // focus mode during a decision
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none') continue;
    let op = 1; for (let e = el; e; e = e.parentElement) op *= +getComputedStyle(e).opacity;
    if (op < .35) continue;
    if (el.closest('.flash')) op = 1; // the stamp slams in and fades out: judge it as it looks once landed, not mid-fade
    const fg0 = parse(cs.color); if (!fg0 || fg0.a === 0) continue;
    if (/color-mix|gradient/.test(cs.backgroundImage) && !el.matches('.printout, .modal.news')) { /* decorative surface: still measured against what is behind */ }
    const bg = bgOf(el), fg = over(Object.assign({}, fg0, { a: fg0.a * op }), bg);
    const px = parseFloat(cs.fontSize), bold = +cs.fontWeight >= 700;
    const need = px >= 24 || (px >= 18.66 && bold) ? 3 : 4.5;
    const k = ratio(fg, bg);
    const path = []; for (let e = el; e && e !== document.body && path.length < 4; e = e.parentElement) path.unshift(e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.classList.length ? '.' + [...e.classList].slice(0, 2).join('.') : ''));
    out.push({ sel: path.join(' > '), text: n.nodeValue.trim().slice(0, 40), ratio: +k.toFixed(2), need, fg: hex(fg), bg: hex(bg), dimmed });
  }
  return out;
}

(async () => {
  await new Promise(r => setTimeout(r, 400));
  const browser = await chromium.launch();
  let fails = 0;
  // the three modes run side by side, each in its own context; each prints its own block when it finishes
  await Promise.all([[false, false], [true, false], [false, true]].map(async ([night, hc]) => {
    const lines = [], say = t => lines.push(t);
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await tour(page, PORT, { night, hc }, async name => {
      await page.waitForTimeout(120);
      // a page still fading in is not what anyone reads: wait for whatever ends (on a busy computer that takes longer)
      await page.evaluate(() => Promise.race([new Promise(r => setTimeout(r, 4000)), Promise.all(document.getAnimations().filter(a => a.effect && Number.isFinite(a.effect.getComputedTiming().endTime)).map(a => a.finished.catch(() => {})))]));
      const rows = await page.evaluate(audit);
      const dim = rows.filter(r => r.dimmed && r.ratio < r.need).length;
      const bad = rows.filter(r => !r.dimmed && r.ratio < r.need), near = rows.filter(r => r.ratio >= r.need && r.ratio < 5.5);
      fails += bad.length;
      const label = `${name}${night ? ' (night)' : hc ? ' (high contrast)' : ''}`;
      if (bad.length || (ALL && near.length)) say(`\n${label}: ${bad.length} fail${bad.length === 1 ? '' : 's'}${ALL ? `, ${near.length} near` : ''} of ${rows.length}`);
      else say(`${label}: ok (${rows.length} text runs)`);
      if (dim) say(`  (${dim} low-contrast runs are in cards dimmed on purpose while a decision is open)`);
      bad.slice(0, 12).forEach(r => say(`  FAIL ${r.ratio}:1 (needs ${r.need})  ${r.fg} on ${r.bg}  "${r.text}"  ${r.sel}`));
      if (ALL) near.slice(0, 6).forEach(r => say(`  near ${r.ratio}:1  ${r.fg} on ${r.bg}  "${r.text}"  ${r.sel}`));
    });
    await page.close(); console.log(lines.join('\n'));
  }));
  await browser.close();
  server.kill();
  console.log(`\n${fails} contrast failure${fails === 1 ? '' : 's'}.`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); server.kill(); process.exit(1); });
