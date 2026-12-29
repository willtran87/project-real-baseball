// Checks what only shows up when somebody really uses the page: the keyboard stays where it
// was, dialogs take it and give it back, replays can be watched and left, and one career's
// desk never turns up in another. Each check prints PASS or FAIL.
// Usage:  node tools/desk.js
const { loadPlaywright, startServer, click, clearBriefings } = require('./screens');
const { chromium } = loadPlaywright();
const PORT = 8791;
const server = startServer(PORT);
const results = [];
const check = (name, ok, note) => { results.push([name, !!ok]); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${note ? '  · ' + note : ''}`); };

(async () => {
  await new Promise(r => setTimeout(r, 400));
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  await ctx.addInitScript(() => {
    // keep hold of the live game, so a check can wait for a decision
    const t = setInterval(() => { if (!window.UW || !UW.Game || !UW.Game.create || window.__h) return; window.__h = 1; clearInterval(t); const o = UW.Game.create; UW.Game.create = function () { return (window.__G = o.apply(this, arguments)); }; }, 5);
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  page.on('dialog', d => d.accept());
  const fire = d => page.evaluate(d => { const x = document.createElement('button'); Object.assign(x.dataset, d); document.querySelector('#app').appendChild(x); x.click(); x.remove(); }, d);
  const at = () => page.evaluate(() => { const a = document.activeElement; return { act: a.dataset ? a.dataset.act || '' : '', id: (a.dataset || {}).id || (a.dataset || {}).i || '', d: (a.dataset || {}).d || '', modal: !!a.closest('.modal'), body: a === document.body }; });
  const focus = sel => page.evaluate(s => { const el = document.querySelector(s); if (el) el.focus(); return !!el; }, sel);
  const fresh = async () => { await page.evaluate(() => { localStorage.clear(); localStorage.setItem('uw-rm', '1'); localStorage.setItem('uw-tips', '{"decision":1,"malice":1,"plan":1}'); }); await page.reload(); await page.waitForTimeout(300); };
  const open = async edit => { await page.evaluate(edit); await page.reload(); await page.waitForTimeout(300); await click(page, '[data-act="continue"]'); await page.waitForTimeout(150); await clearBriefings(page); };
  const start = async () => { for (let i = 0; i < 4 && !await page.$('#sb'); i++) { await fire({ act: 'play' }); await page.waitForTimeout(150); await clearBriefings(page); } };
  const plain = () => { const S = UW.load(1); S.events = []; S.tutorial = false; Object.keys(S.features || {}).forEach(k => { S.features[k] = true; }); UW.save(S); };
  const toEnd = async () => { await fire({ act: 'simend' }); await page.waitForTimeout(150); if (await page.$('[data-act="postgame"]')) await fire({ act: 'postgame' }); await page.waitForTimeout(150); };

  await page.goto(`http://localhost:${PORT}/`);
  await fresh();
  await click(page, '[data-act="len"][data-id="short"]'); await click(page, '[data-act="new"]'); await clearBriefings(page);
  await open(plain);

  // 1. Dialogs take the keyboard, keep it, and give it back
  await focus('[data-act="settings"]'); await page.keyboard.press('Enter'); await page.waitForTimeout(150);
  const inDlg = await at(), name = await page.evaluate(() => { const m = document.querySelector('.modal'); return m && m.getAttribute('aria-label'); });
  check('A dialog takes the keyboard and has a name', inDlg.modal && /\w/.test(name || ''), name);
  let left = 0; for (let i = 0; i < 40; i++) { await page.keyboard.press('Tab'); const a = await at(); if (!a.modal && !a.body) left++; }
  check('Tab stays out of the page behind it', left === 0, `${left} of 40 presses landed behind the dialog`);
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  check('Closing it puts you back on the button you used', (await at()).act === 'settings' && !await page.evaluate(() => document.getElementById('app').inert), JSON.stringify(await at()));

  // 2. A redraw keeps the control you were on
  await click(page, '[data-act="tab"][data-tab="plan"]'); await page.waitForTimeout(200);
  const moved = await focus('[data-act="move"][data-i="3"][data-d="1"]'); await page.keyboard.press('Enter'); await page.waitForTimeout(150);
  const m1 = await at();
  await page.keyboard.press('Enter'); await page.waitForTimeout(100); const m2 = await at();
  check('The lineup arrows stay with the man being moved', moved && m1.act === 'move' && m1.id === '4' && m2.id === '5' && m2.d === '1', `slot 4 to ${+m1.id + 1} to ${+m2.id + 1}`);

  // 3. The things on the desk work from the keyboard: they are drawings, not buttons
  await click(page, '[data-act="tab"][data-tab="office"]'); await page.waitForTimeout(200);
  const hot = await page.evaluate(() => [...document.querySelectorAll('g.hot[role="button"]')].map(g => g.dataset.act + ':' + (g.dataset.tab || g.dataset.id || ''))); let worked = 0;
  for (let i = 0; i < hot.length; i++) {
    await click(page, '[data-act="tab"][data-tab="office"]'); await page.waitForTimeout(60);
    const before = await page.evaluate(() => { document.getElementById('toast').textContent = ''; return document.getElementById('tab').innerHTML.length; });
    await page.evaluate(i => document.querySelectorAll('g.hot[role="button"]')[i].focus(), i); await page.keyboard.press('Enter'); await page.waitForTimeout(120);
    if (await page.evaluate(b => !!document.querySelector('.modal') || document.getElementById('toast').textContent !== '' || document.getElementById('tab').innerHTML.length !== b, before)) worked++;
    await page.keyboard.press('Escape'); await page.waitForTimeout(60);
  }
  check('Every object in the office answers to Enter', hot.length > 2 && worked === hot.length, `${worked} of ${hot.length}`);

  // 4. A game by keyboard: browser shortcuts don't answer decisions, and the controls stay put
  await start(); await page.evaluate(() => { const b = [...document.querySelectorAll('[data-act="pause"]')][0]; if (b && /Pause/.test(b.textContent)) b.click(); });
  const steps = await focus('[data-act="step"]'); await page.evaluate(() => { window.__step = document.activeElement; });
  for (let i = 0; i < 5; i++) { await page.keyboard.press('Enter'); await page.waitForTimeout(20); }
  check('Step keeps the keyboard while the game moves', steps && await page.evaluate(() => document.activeElement === window.__step && window.__G.stepN >= 1));
  let asked = false;
  for (let g = 0; g < 6 && !asked; g++) {
    for (let i = 0; i < 400 && !asked; i++) { asked = await page.evaluate(() => { const g = window.__G; if (g.pending) return true; if (!g.done) document.querySelector('[data-act="step"]').click(); return !!g.pending; }); if (await page.evaluate(() => window.__G.done)) break; }
    if (!asked) { await toEnd(); await clearBriefings(page); await start(); await fire({ act: 'step' }); }
  }
  await page.waitForTimeout(100);
  await page.keyboard.press('Control+2'); const still = await page.evaluate(() => !!window.__G.pending);
  await page.keyboard.press('2'); const done = await page.evaluate(() => !window.__G.pending);
  check('Ctrl+2 leaves a decision alone, 2 answers it', asked && still && done, `asked ${asked}, after Ctrl+2 ${still ? 'still open' : 'answered'}, after 2 ${done ? 'answered' : 'still open'}`);
  await fire({ act: 'view', id: 'broadcast' }); await page.waitForTimeout(150);
  if (await page.$('[data-act="photo"]')) { await fire({ act: 'photo' }); const on = await page.evaluate(() => UW.BCAST.photo.on); await page.keyboard.press('Escape'); check('Escape leaves photo mode', on && !await page.evaluate(() => UW.BCAST.photo.on)); }

  // 5. Replays: can be stepped, can't be answered, can be left, and end on the real score
  while (!await page.evaluate(() => window.__G.done && !window.__G.pending)) await page.evaluate(() => { const g = window.__G; if (g.pending) document.querySelector('.decision [data-act="decide"]').click(); else document.querySelector('[data-act="step"]').click(); });
  const real = await page.evaluate(() => [window.__G.score.us, window.__G.score.them, window.__G.log.length].join('-')), rec = await page.evaluate(() => window.__G.rec.filter(r => r.type === 'decide').length);
  await fire({ act: 'postgame' }); await page.waitForTimeout(150); await fire({ act: 'replay' }); await page.waitForTimeout(250);
  const canLeave = await page.evaluate(() => !!document.querySelector('[data-act="closereplay"]') && !window.__G.done);
  for (let i = 0; i < 40; i++) await fire({ act: 'step' });
  await page.keyboard.press('1'); await page.keyboard.press('2');
  await fire({ act: 'simend' }); await page.waitForTimeout(150);
  const again = await page.evaluate(() => [window.__G.score.us, window.__G.score.them, window.__G.log.length].join('-'));
  check('A replay simmed to the end finishes like the game did', canLeave && real === again, `${real} and ${again}, ${rec} decisions`);
  await fire({ act: 'closereplay' }); await page.waitForTimeout(150);
  check('Leaving it returns to the report', await page.evaluate(() => !!document.querySelector('.m-post')));
  await clearBriefings(page);

  // 6. One career's desk never turns up in another
  await page.evaluate(() => { UW.RULES.custom9 = Object.assign({}, UW.RULES.chorus, { name: 'Test Rule', custom: true }); });
  await fire({ act: 'tab', tab: 'plan' }); await fire({ act: 'rpick', id: 'custom9' }); await fire({ act: 'quit' });
  await page.evaluate(() => { delete UW.RULES.custom9; }); await fire({ act: 'new', n: '2' }); await clearBriefings(page);
  const e0 = errors.length; await fire({ act: 'tab', tab: 'plan' }); await page.waitForTimeout(100);
  check('A new career opens its plan after another one was left mid-choice', errors.length === e0 && await page.evaluate(() => document.querySelectorAll('.rslot').length > 5));
  await fire({ act: 'quit' });

  // 7. Ironman: leaving mid-game counts the game once, and an old autosave opens cleanly
  await fresh(); await page.evaluate(() => { const c = document.querySelector('[data-act="opt"][data-id="ironman"]'); if (c && !c.checked) c.click(); });
  await click(page, '[data-act="new"]'); await clearBriefings(page); await open(plain); await page.evaluate(() => { window.__was = JSON.stringify(Object.entries(UW.load(1).rules).map(([k, r]) => [k, r.total])); });
  const was = await page.evaluate(() => window.__was); await start(); for (let i = 0; i < 30; i++) await fire({ act: 'step' });
  const mid = await page.evaluate(() => { const S = UW.load(1); return { iron: S.ironman, seed: !!S.gameInProgress, uses: JSON.stringify(Object.entries(S.rules).map(([k, r]) => [k, r.total])), day: S.day }; });
  await page.reload(); await page.waitForTimeout(250); await click(page, '[data-act="continue"]'); await page.waitForTimeout(200);
  const back = await page.evaluate(() => ({ post: /left mid-game/.test((document.querySelector('.modal') || {}).textContent || ''), day: UW.load(1).day }));
  check('Leaving an Ironman game: the save is from before the first pitch, and the coach finishes it once', mid.iron && mid.seed && mid.uses === was && back.post && back.day === mid.day + 1, JSON.stringify([mid.iron, mid.seed, mid.uses === was, back]));
  await clearBriefings(page); for (let i = 0; i < 2; i++) { await start(); await toEnd(); await clearBriefings(page); }
  await page.evaluate(() => { const key = UW.saveKey() + '-bk', ring = JSON.parse(localStorage.getItem(key)); ring.forEach(b => { const o = JSON.parse(b.data); ['career', 'legacy', 'umps', 'fans', 'sponsors', 'streaks', 'stadium'].forEach(k => delete o[k]); b.data = JSON.stringify(o); }); localStorage.setItem(key, JSON.stringify(ring)); });
  const e1 = errors.length; await fire({ act: 'autosave', i: '0' }); await page.waitForTimeout(200); await clearBriefings(page); await fire({ act: 'tab', tab: 'league' }); await page.waitForTimeout(100);
  check('An autosave from an older version opens', errors.length === e1 && await page.evaluate(() => !!document.querySelector('#tab')), errors.slice(e1, e1 + 1).join());

  // 8. The same career in two tabs says so
  await page.evaluate(() => { const t = document.getElementById('toast'); if (t) t.textContent = ''; }); const two = await ctx.newPage(); await two.goto(`http://localhost:${PORT}/`); await two.evaluate(() => { const S = UW.load(1); S.money += 1; UW.save(S); }); await page.waitForTimeout(250);
  check('A save from another tab is announced', await page.evaluate(() => /another tab/.test((document.getElementById('toast') || {}).textContent || '')));

  check('No script errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await browser.close(); server.kill();
  const failed = results.filter(r => !r[1]).length;
  console.log(`\n${results.length - failed}/${results.length} passed.`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); server.kill(); process.exit(1); });
