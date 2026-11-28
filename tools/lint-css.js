// Consistency check for css/style.css against docs/ART_DIRECTION.md: radii should use the
// tokens, fonts should use the type roles, motion should use the motion tokens, and
// pinned things should rotate at most 2° (stamps and deliberate props excepted).
// Usage:  node tools/lint-css.js [--all]
const fs = require('fs');
const path = require('path');
const css = fs.readFileSync(path.join(__dirname, '..', 'css', 'style.css'), 'utf8');
const ALL = process.argv.includes('--all');
const rules = [];
css.replace(/([^{}]+)\{([^{}]*)\}/g, (m, sel, body) => { rules.push({ sel: sel.trim().replace(/\s+/g, ' '), body, line: css.slice(0, css.indexOf(m)).split('\n').length }); return m; });
const LOUD = /#app::before|strike|printout::before|diamond|\.empty|stamp|slam|gavel|tm-|title-moment|calflip|splat|flash|phasecard|sticky|yb-|sig|paper-clip|tape|clip|confetti|slip|ltr|pencil|wordmark|polaroid|photo/;
const issues = { radius: [], font: [], motion: [], rotate: [] };
rules.forEach(r => {
  if (/@keyframes|^(from|to|\d+%)/.test(r.sel)) return;
  const b = r.body;
  (b.match(/border-radius:\s*([^;]+)/g) || []).forEach(d => { if (!/var\(--r\d\)|50%|^border-radius:\s*0\b|inherit/.test(d) && /\d+px/.test(d) && !/0 0|px \d/.test(d)) issues.radius.push(`${r.line}: ${r.sel} → ${d}`); });
  (b.match(/font(-family)?:[^;]*(Georgia|Courier|monospace|cursive|serif|sans-serif)[^;]*/g) || []).forEach(d => { if (!/var\(--f-/.test(d)) issues.font.push(`${r.line}: ${r.sel} → ${d.slice(0, 60)}`); });
  (b.match(/(transition|animation)[^;]*\b\d*\.?\d+m?s\b[^;]*/g) || []).forEach(d => { if (!/var\(--dur|var\(--ease|\.01ms|steps|infinite/.test(d)) issues.motion.push(`${r.line}: ${r.sel} → ${d.slice(0, 70)}`); });
  (b.match(/rotate\((-?\d+(\.\d+)?)deg\)/g) || []).forEach(d => { const v = Math.abs(parseFloat(d.slice(7))); if (v > 2 && !LOUD.test(r.sel)) issues.rotate.push(`${r.line}: ${r.sel} → ${d}`); });
});
let total = 0;
for (const [k, list] of Object.entries(issues)) {
  total += list.length;
  console.log(`${k}: ${list.length}`);
  list.slice(0, ALL ? 999 : 6).forEach(x => console.log('  ' + x));
}
console.log(`${total} off-system values (motion literals are advisory: older animations predate the tokens).`);
