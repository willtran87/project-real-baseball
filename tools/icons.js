// Render the app icons (PNG) and the link-preview image from the game's own art.
// Needs Playwright (see tools/shoot.js).  Usage: node tools/icons.js
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const PORT = 8798;
const server = spawn(process.execPath, [path.join(__dirname, 'serve.js'), String(PORT)], { stdio: 'ignore' });

(async () => {
  await new Promise(r => setTimeout(r, 400));
  const browser = await chromium.launch();
  const svg = fs.readFileSync(path.join(ROOT, 'icons', 'icon.svg'), 'utf8');
  for (const size of [192, 512]) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    await page.setContent(`<html><body style="margin:0">${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`);
    await page.screenshot({ path: path.join(ROOT, 'icons', `icon-${size}.png`), omitBackground: true });
    console.log(`icons/icon-${size}.png`);
    await page.close();
  }
  // link preview: the game's own share card
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto(`http://localhost:${PORT}/`);
  const b64 = await page.evaluate(async () => {
    const fake = { teamName: 'Port Hollis Dirtbags', standings: { us: { w: 0, l: 0 } }, season: 1, malice: 0, written: [] };
    const blob = await UW.ART.shareCard(fake, { headline: 'Baseball\'s unwritten rules aren\'t etiquette. They\'re exploitable mechanics.', sub: 'You are the GM of a bad baseball team. Make everyone else lose their minds.' });
    const buf = new Uint8Array(await blob.arrayBuffer());
    let s = ''; buf.forEach(b => (s += String.fromCharCode(b)));
    return btoa(s);
  });
  fs.writeFileSync(path.join(ROOT, 'icons', 'share.png'), Buffer.from(b64, 'base64'));
  console.log('icons/share.png');
  await browser.close();
  server.kill();
})().catch(e => { console.error(e); server.kill(); process.exit(1); });
