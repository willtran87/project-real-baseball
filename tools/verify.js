// Checks the things the screenshot tools can't: printing, sound, the
// lineup card by touch and keyboard, backups, clips that survive a reload, what screen
// readers hear, and a second season's look. Each check prints PASS or FAIL.
// Usage:  node tools/verify.js     (writes shots/verify/*.pdf|png)
const path = require('path');
const fs = require('fs');
const { loadPlaywright, startServer, click } = require('./screens');
const { chromium } = loadPlaywright();
const OUT = path.join(__dirname, '..', 'shots', 'verify');
fs.mkdirSync(OUT, { recursive: true });
const PORT = 8785;
const server = startServer(PORT);
const results = [];
const check = (name, ok, note) => { results.push([name, !!ok]); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${note ? '  · ' + note : ''}`); };
const resolve = page => page.evaluate(() => { let g = 0; while (document.querySelector('[data-act="bevent"]:not([disabled])') && g++ < 12) document.querySelector('[data-act="bevent"]:not([disabled])').click(); const c = document.querySelector('[data-act="closeModal"]'); if (c) c.click(); });

(async () => {
  await new Promise(r => setTimeout(r, 400));
  const browser = await chromium.launch({ channel: 'chromium', args: ['--autoplay-policy=no-user-gesture-required'] }).catch(() => chromium.launch());
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, hasTouch: true });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  // spy on vibration and on the audio graph before the game's scripts run
  await page.addInitScript(() => {
    window.__vib = []; navigator.vibrate = p => { window.__vib.push(p); return true; };
    window.__audio = { nodes: 0, started: 0 };
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) {
      ['createOscillator', 'createGain', 'createBiquadFilter', 'createBufferSource'].forEach(m => { const f = AC.prototype[m]; AC.prototype[m] = function () { window.__audio.nodes++; const n = f.apply(this, arguments); if (n.start) { const s = n.start; n.start = function () { window.__audio.started++; return s.apply(this, arguments); }; } return n; }; });
    }
  });
  await page.goto(`http://localhost:${PORT}/`);
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('uw-rm', '0'); localStorage.setItem('uw-view', 'broadcast'); localStorage.setItem('uw-sound', '1'); localStorage.setItem('uw-tips', '{"decision":1,"malice":1}'); });
  await page.reload(); await page.waitForTimeout(500);
  await page.evaluate(() => { const s = document.querySelector('.titleseq'); if (s) s.click(); });
  await click(page, '[data-act="len"][data-id="short"]');
  await click(page, '[data-act="new"]'); await click(page, '[data-act="closeModal"]'); await resolve(page);

  // 1. Sound: every effect builds and starts an audio graph without errors
  const snd = await page.evaluate(async () => { const names = ['crack', 'roar', 'boo', 'kazoo', 'whistle', 'thud', 'chime', 'ding', 'organ', 'groan', 'stinger', 'tension', 'gavel', 'type', 'swell', 'sting', 'glove', 'slide']; const before = window.__audio.started; let err = null; for (const n of names) { try { UW.FX.play(n); } catch (e) { err = n + ': ' + e.message; } } await new Promise(r => setTimeout(r, 300)); return { started: window.__audio.started - before, err, n: names.length }; });
  check('Sound: all 18 effects start audio', snd.started >= snd.n && !snd.err, `${snd.started} sources started${snd.err ? ', error ' + snd.err : ''}`);

  // 2. Lineup card: tap one name, then another slot
  await resolve(page); await resolve(page);
  await click(page, '[data-act="tab"][data-tab="plan"]'); await page.waitForTimeout(300); await resolve(page);
  const first = await page.evaluate(() => document.querySelector('.lc-row[data-i="0"] .lc-name').textContent);
  await page.tap('.lc-row[data-i="0"]'); await page.waitForTimeout(150);
  await page.tap('.lc-row[data-i="3"]'); await page.waitForTimeout(250);
  const moved = await page.evaluate(() => document.querySelector('.lc-row[data-i="3"] .lc-name').textContent);
  check('Lineup card: tap to move', moved === first, `${first} → slot 4`);
  // and by keyboard
  await page.focus('.lc-row[data-i="3"]'); await page.keyboard.press('Enter'); await page.waitForTimeout(150);
  await page.focus('.lc-row[data-i="0"]'); await page.keyboard.press('Enter'); await page.waitForTimeout(250);
  const back = await page.evaluate(() => document.querySelector('.lc-row[data-i="0"] .lc-name').textContent);
  check('Lineup card: keyboard', back === first, `${first} back to slot 1`);
  // rule cards by keyboard alone, with what a screen reader would announce at each step
  await page.focus('.rtray .rchip'); await page.keyboard.press('Enter'); await page.waitForTimeout(200);
  const rc = await page.evaluate(() => {
    const chip = document.querySelector('.rtray .rchip.on'), slot = document.querySelector('.rslot.can:not(.full)');
    if (slot) slot.setAttribute('data-test', 'target');
    return { name: chip && chip.textContent.trim().split(' Lv')[0], pressed: chip && chip.getAttribute('aria-pressed'), before: slot && slot.getAttribute('aria-label') };
  });
  await page.focus('.rslot[data-test="target"]'); await page.keyboard.press('Enter'); await page.waitForTimeout(250);
  const placed = await page.evaluate(n => [...document.querySelectorAll('.rslot.full')].some(b => (b.getAttribute('aria-label') || '').startsWith(n + ', assigned to')), rc.name);
  check('Rule cards: keyboard and screen reader', rc.pressed === 'true' && /Activate to place/.test(rc.before || '') && placed, `${rc.name}: picked (aria-pressed ${rc.pressed}), "${(rc.before || '').slice(0, 60)}", placed ${placed}`);

  // 3. Print: the rulebook prints without the game chrome
  await click(page, '[data-act="tab"][data-tab="notebook"]'); await page.waitForTimeout(300);
  await page.emulateMedia({ media: 'print' });
  const chrome = await page.evaluate(() => ['.tabs', '.hdr .stats', 'button'].map(s => { const e = document.querySelector(s); return e ? getComputedStyle(e).display : 'none'; }));
  await page.pdf({ path: path.join(OUT, 'rulebook.pdf'), format: 'Letter', printBackground: true });
  await page.emulateMedia({ media: 'screen' });
  const pdfKb = Math.round(fs.statSync(path.join(OUT, 'rulebook.pdf')).size / 1024);
  check('Print: rulebook to PDF, chrome hidden', chrome.every(d => d === 'none') && pdfKb > 20, `${pdfKb} KB, tabs/stats/buttons hidden`);

  // 4. A game: vibration, screen-reader descriptions, clips
  await click(page, '[data-act="tab"][data-tab="office"]'); await page.waitForTimeout(300);
  await click(page, '[data-act="play"]'); await click(page, '[data-act="coachskip"]'); await click(page, '[data-act="pause"]');
  await page.waitForTimeout(5200);
  await page.evaluate(() => { const ui = document.querySelector('[data-act="photo"]'); void ui; });
  const label = await page.evaluate(() => document.getElementById('bcast').getAttribute('aria-label'));
  check('Screen readers: the broadcast describes the situation', /Broadcast\. (Top|Bottom) of the 1/.test(label), label.slice(0, 80));
  await page.evaluate(() => UW.BCAST.event('hr', { ours: true }));
  await page.waitForTimeout(400);
  const said = await page.evaluate(() => document.getElementById('bcast-say').textContent);
  check('Screen readers: big moments are announced', /Home run/.test(said), said);
  // the clip is 9 s of recording plus encoding: wait for it rather than for a fixed time
  await page.waitForFunction(() => UW.BCAST.clips.length > 0, null, { timeout: 25000 }).catch(() => {});
  await page.waitForTimeout(500);
  const clips = await page.evaluate(() => UW.BCAST.clips.length);
  await page.reload();
  await page.waitForFunction(() => UW.BCAST && UW.BCAST.clips.length > 0, null, { timeout: 8000 }).catch(() => {});
  const kept = await page.evaluate(() => UW.BCAST.clips.length);
  check('Clips survive a reload', clips > 0 && kept >= clips, `${clips} recorded, ${kept} after reload`);

  // 5. Backup: download and restore round trip
  await page.evaluate(() => { localStorage.setItem('uw-test-marker', 'yes'); });
  await click(page, '[data-act="settings"]'); await page.waitForTimeout(300);
  const [dl] = await Promise.all([page.waitForEvent('download'), click(page, '[data-act="backup"]')]);
  const file = path.join(OUT, 'backup.json'); await dl.saveAs(file);
  const b = JSON.parse(fs.readFileSync(file, 'utf8'));
  await page.evaluate(() => { localStorage.removeItem('uw-test-marker'); window.confirm = () => true; });
  await page.setInputFiles('input[data-chg="restore"]', file); await page.waitForTimeout(1500);
  const restored = await page.evaluate(() => localStorage.getItem('uw-test-marker'));
  check('Backup: download and restore', b.unwritten === 1 && restored === 'yes', `${Object.keys(b.data).length} keys`);

  // 6. Season 2: play out a short season, then look at season 2
  await page.evaluate(() => { localStorage.setItem('uw-rm', '1'); localStorage.removeItem('uw-test-marker'); }); await page.reload(); await page.waitForTimeout(500);
  await click(page, '[data-act="continue"]'); await resolve(page); await resolve(page);
  for (let k = 0; k < 45; k++) {
    const done = await page.evaluate(() => {
      const q = s => document.querySelector(s), c = s => { const e = q(s); if (e) e.click(); return !!e; };
      let g = 0; while (q('[data-act="bevent"]:not([disabled])') && g++ < 12) q('[data-act="bevent"]:not([disabled])').click(); c('[data-act="closeModal"]'); c('[data-act="trophyok"]');
      if (q('[data-act="offseason"]') || q('[data-act="nextseason"]') || q('[data-act="reset"]')) return true;
      c('[data-act="tab"][data-tab="office"]'); c('[data-act="play"]'); c('[data-act="coachskip"]'); c('[data-act="simend"]'); c('[data-act="postgame"]'); c('[data-act="closeModal"]');
      return false;
    });
    await page.waitForTimeout(700);
    if (done) break;
  }
  const outcome = await page.evaluate(() => (document.querySelector('.end h1') || {}).textContent || '');
  await page.screenshot({ path: path.join(OUT, 'season1-end.png'), fullPage: true });
  await click(page, '[data-act="offseason"]'); await page.waitForTimeout(400);
  await click(page, '[data-act="nextseason"]'); await page.waitForTimeout(500); await resolve(page); await resolve(page);
  const s2 = await page.evaluate(() => ({ hdr: (document.querySelector('.hdr small') || {}).textContent || '', patch: !!document.querySelector('.defchip'), photos: (document.querySelector('.officewall') || { innerHTML: '' }).innerHTML.includes('S1') }));
  await page.screenshot({ path: path.join(OUT, 'season2-office.png'), fullPage: true });
  check('Season 2: the office remembers season 1', /Season 2/.test(s2.hdr) && s2.photos, `${s2.hdr.slice(0, 40)} · season-1 photo on the wall${s2.patch ? ' · defending champions' : ''} · season 1 ended "${outcome.trim().slice(0, 30)}"`);
  check('No script errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await browser.close(); server.kill();
  const failed = results.filter(r => !r[1]).length;
  console.log(`\n${results.length - failed}/${results.length} passed.`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); server.kill(); process.exit(1); });
