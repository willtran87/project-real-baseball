// Screenshot every major screen at desktop and mobile sizes, in day and night, for
// visual review and regression. Needs Playwright:
//   npm i -D playwright && npx playwright install chromium
// Usage:  node tools/shoot.js            → writes shots/<screen>-<size>[-night].png
//         node tools/shoot.js --diff     → also compares against shots/baseline/ and
//                                          lists screens whose pixels changed by > 0.5%
// Make a baseline with:  node tools/shoot.js --baseline
// See also: tools/contrast.js (text contrast on the same screens), tools/motion.js (real-speed motion).
const path = require('path');
const fs = require('fs');
const { loadPlaywright, startServer, tour } = require('./screens');
const { chromium } = loadPlaywright();

const ARGS = process.argv.slice(2);
const BASE = ARGS.includes('--baseline');
const OUT = path.join(__dirname, '..', 'shots', BASE ? 'baseline' : '');
fs.mkdirSync(OUT, { recursive: true });
const PORT = 8799;
const server = startServer(PORT);
const SIZES = { desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } };

(async () => {
  await new Promise(r => setTimeout(r, 400));
  const browser = await chromium.launch();
  const written = [];
  for (const night of [false, true]) {
    for (const [size, vp] of Object.entries(SIZES)) {
      const page = await browser.newPage({ viewport: vp });
      await tour(page, PORT, { night }, async name => {
        await page.waitForTimeout(150);
        const file = path.join(OUT, `${name}-${size}${night ? '-night' : ''}.png`);
        await page.screenshot({ path: file, fullPage: true });
        written.push(file); console.log(path.relative(path.join(__dirname, '..'), file));
      });
      await page.close();
    }
  }
  await browser.close();
  server.kill();
  if (ARGS.includes('--diff')) await diff(written);
})().catch(e => { console.error(e); server.kill(); process.exit(1); });

// PNG comparison via the browser (no extra dependencies): decode both images on a
// canvas and count differing pixels.
async function diff(files) {
  const b = await chromium.launch();
  const page = await b.newPage();
  for (const f of files) {
    const base = path.join(path.dirname(f), 'baseline', path.basename(f));
    if (!fs.existsSync(base)) { console.log(`  (no baseline) ${path.basename(f)}`); continue; }
    const pct = await page.evaluate(async ([a, c]) => {
      const load = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + src; });
      const [A, C] = await Promise.all([load(a), load(c)]);
      if (A.width !== C.width || A.height !== C.height) return 100;
      const cv = document.createElement('canvas'); cv.width = A.width; cv.height = A.height; const x = cv.getContext('2d');
      x.drawImage(A, 0, 0); const da = x.getImageData(0, 0, A.width, A.height).data; x.clearRect(0, 0, A.width, A.height); x.drawImage(C, 0, 0); const dc = x.getImageData(0, 0, A.width, A.height).data;
      let n = 0; for (let i = 0; i < da.length; i += 4) if (Math.abs(da[i] - dc[i]) + Math.abs(da[i + 1] - dc[i + 1]) + Math.abs(da[i + 2] - dc[i + 2]) > 30) n++;
      return n / (da.length / 4) * 100;
    }, [fs.readFileSync(f).toString('base64'), fs.readFileSync(base).toString('base64')]);
    if (pct > 0.5) console.log(`  CHANGED ${pct.toFixed(1)}%  ${path.basename(f)}`);
  }
  await b.close();
}
