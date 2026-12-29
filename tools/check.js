// Every check, one command:  npm run check   (or: node tools/check.js [--quick])
// Runs the unit tests, the CSS consistency lint, then (with Playwright installed) the
// contrast audit, the layout check and the broadcast motion audit. Fails if any fail.
// --quick skips the browser checks (tests + lint only, a few seconds).
const { spawnSync } = require('child_process');
const path = require('path');
const QUICK = process.argv.includes('--quick');
const T = f => path.join(__dirname, f);
const steps = [
  ['Unit tests', [T('test.js')], out => /\b0 failed\b/.test(out)],
  ['CSS consistency', [T('lint-css.js')], out => /^radius: 0$/m.test(out) && /^font: 0$/m.test(out) && /^rotate: 0$/m.test(out)],
  ['Code lint (ESLint: undefined names, shadowing, fall-through, dead code)', [path.join(__dirname, '..', 'node_modules', 'eslint', 'bin', 'eslint.js'), path.join(__dirname, '..')], out => !/\d+ problems?/.test(out)]
];
let browser = true;
try { require.resolve('playwright'); } catch (e) { browser = false; }
if (!QUICK && browser) steps.push(
  ['Contrast (day, night, high contrast)', [T('contrast.js')], out => /\b0 contrast failures\b/.test(out)],
  ['Layout (390 / 768 / 1024 / 1440)', [T('layout.js')], out => /\b0 layout problems\b/.test(out)],
  ['Behavior (sound, touch, keyboard, print, screen readers, clips, backup, season 2)', [T('verify.js')], out => { const m = out.match(/(\d+)\/(\d+) passed/); return !!m && m[1] === m[2]; }],
  ['At the desk (keyboard, dialogs, replays, one career at a time)', [T('desk.js')], out => { const m = out.match(/(\d+)\/(\d+) passed/); return !!m && m[1] === m[2]; }],
  ['Broadcast motion', [T('motion.js'), '--only', 'hit,hr,brawl,eject,tape,dugout'], out => /\b0 overlay problems\b/.test(out) && !/cost of one broadcast frame: ([4-9]|\d\d)/.test(out)],
  ['Live game (runners on the base paths, every ball in play on camera)', [T('live.js')], out => /^live: ok$/m.test(out)]
);
let failed = 0;
for (const [name, args, ok] of steps) {
  const t0 = Date.now();
  const r = spawnSync(process.execPath, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const out = (r.stdout || '') + (r.stderr || '');
  const passed = r.status === 0 && ok(out);
  if (!passed) failed++;
  console.log(`${passed ? 'PASS' : 'FAIL'}  ${name}  (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
  if (!passed) {
    const lines = out.split('\n'), hits = lines.filter(l => /^\s*FAIL|✗|problem|sticks|clips its|scrolls|Error/.test(l)).slice(0, 12);
    console.log((hits.length ? hits : lines.filter(Boolean).slice(-8)).map(l => '      ' + l.trim()).join('\n'));
  }
}
if (!browser && !QUICK) console.log('(Playwright not installed: browser checks skipped. npm i -D playwright && npx playwright install chromium)');
console.log(failed ? `\n${failed} check${failed > 1 ? 's' : ''} failed.` : '\nAll checks passed.');
process.exit(failed ? 1 : 0);
