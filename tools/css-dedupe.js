// Finds CSS declarations that can never apply: the same selector (exactly) sets the same
// property again later in the same context (top level, or the same @media block), without
// !important on the earlier one. The later declaration always wins, so the earlier one is
// dead. Removing it cannot change the page.
// Usage:  node tools/css-dedupe.js          → report
//         node tools/css-dedupe.js --write  → remove them (and any rule left empty)
const fs = require('fs');
const path = require('path');
const FILE = path.join(__dirname, '..', 'css', 'style.css');
const WRITE = process.argv.includes('--write');
const css = fs.readFileSync(FILE, 'utf8');

// tokenize into rules with their context; comments are kept as-is
const rules = []; // { start, end, ctx, sel, bodyStart, bodyEnd }
let i = 0, ctx = [], depth = 0;
const stack = [];
while (i < css.length) {
  if (css.startsWith('/*', i)) { i = css.indexOf('*/', i) + 2; continue; }
  const ch = css[i];
  if (ch === '{') {
    // find the selector/prelude text before this brace
    let j = i - 1; while (j >= 0 && css[j] !== '}' && css[j] !== '{' && css[j] !== ';') j--;
    let pre = css.slice(j + 1, i);
    pre = pre.replace(/\/\*[\s\S]*?\*\//g, '').trim();
    if (pre.startsWith('@')) { stack.push({ type: 'at', pre }); ctx.push(pre); }
    else stack.push({ type: 'rule', sel: pre.replace(/\s+/g, ' '), bodyStart: i + 1, ctx: ctx.join(' | ') });
    i++; continue;
  }
  if (ch === '}') {
    const top = stack.pop();
    if (top && top.type === 'at') ctx.pop();
    else if (top) rules.push({ sel: top.sel, ctx: top.ctx, bodyStart: top.bodyStart, bodyEnd: i });
    i++; continue;
  }
  i++;
}
const skipCtx = c => /@keyframes|@font-face|@page/.test(c);
// declarations per rule
const decls = []; // { rule, prop, important, start, end }
rules.forEach((r, ri) => {
  if (skipCtx(r.ctx)) return;
  const body = css.slice(r.bodyStart, r.bodyEnd);
  let k = 0, segStart = 0, paren = 0, inStr = null;
  const push = end => {
    const text = body.slice(segStart, end);
    const m = text.match(/^\s*(--[\w-]+|[a-z-]+)\s*:/i);
    if (m) decls.push({ ri, prop: m[1].toLowerCase(), important: /!important/.test(text), start: r.bodyStart + segStart, end: r.bodyStart + end + (body[end] === ';' ? 1 : 0) });
    segStart = end + 1;
  };
  for (; k < body.length; k++) {
    const c = body[k];
    if (inStr) { if (c === inStr && body[k - 1] !== '\\') inStr = null; continue; }
    if (c === '"' || c === "'") { inStr = c; continue; }
    if (body.startsWith('/*', k)) { const e = body.indexOf('*/', k); k = e + 1; continue; }
    if (c === '(') paren++; else if (c === ')') paren--;
    else if (c === ';' && paren === 0) push(k);
  }
  if (body.slice(segStart).trim()) push(body.length);
});
// later wins: walk backwards, remember (ctx, sel, prop) already set later
// (a property repeated inside one rule is usually a fallback for older browsers: kept)
const seen = new Map(), dead = [];
for (let d = decls.length - 1; d >= 0; d--) {
  const x = decls[d], r = rules[x.ri], key = `${r.ctx}§${r.sel}§${x.prop}`;
  if (seen.has(key)) { if (!x.important && seen.get(key) !== x.ri) dead.push(x); }
  else seen.set(key, x.ri);
}
console.log(`${dead.length} dead declaration${dead.length === 1 ? '' : 's'} (same selector and property set again later)`);
dead.slice().reverse().slice(0, 12).forEach(x => console.log(`  ${rules[x.ri].sel.slice(0, 60)} { ${x.prop} }  line ${css.slice(0, x.start).split('\n').length}`));
if (WRITE && dead.length) {
  let out = css;
  dead.sort((a, b) => b.start - a.start).forEach(x => { out = out.slice(0, x.start) + out.slice(x.end); });
  // drop rules left with an empty body (only whitespace)
  out = out.replace(/(^|\n)([^{}\n@][^{}]*?)\{\s*\}/g, '$1');
  fs.writeFileSync(FILE, out);
  console.log(`removed. ${css.length - out.length} bytes smaller.`);
}
