// The review sheet: every screenshot (tools/shoot.js) and motion contact sheet
// (tools/motion.js) side by side on one page, each with the art-direction checklist,
// so the weakest screens get the attention. Scores are kept in the browser.
// Usage:  node tools/review.js   → writes shots/review.html
//         then open http://localhost:8765/shots/review.html (node tools/serve.js)
const fs = require('fs');
const path = require('path');
const SHOTS = path.join(__dirname, '..', 'shots');
const RUBRIC = [
  'One focal point; the eye knows where to go',
  'Type roles: serif speaks, typewriter labels, sans explains',
  'Props are seasoning (one per region)',
  'Rotation ≤ 2° on anything read at length',
  'Only stamps are loud',
  'Night: paper stays paper, nothing illegible',
  'Phone: nothing clipped, nothing sideways',
  'Would it make a good screenshot?'
];
const files = fs.existsSync(SHOTS) ? fs.readdirSync(SHOTS).filter(f => f.endsWith('.png')).sort() : [];
const screens = {};
files.forEach(f => { const m = f.match(/^(\d\d-[a-z-]+?)-(desktop|mobile)(-night)?\.png$/); if (m) (screens[m[1]] = screens[m[1]] || []).push(f); });
const motion = fs.existsSync(path.join(SHOTS, 'motion')) ? fs.readdirSync(path.join(SHOTS, 'motion')).filter(f => f.endsWith('.png')).sort() : [];
const item = (id, title, imgs) => `<section class="item" data-id="${id}"><h2>${title} <span class="score" data-id="${id}"></span></h2>
  <div class="imgs">${imgs.map(src => `<a href="${src}" target="_blank"><img loading="lazy" src="${src}" alt="${src}"></a>`).join('')}</div>
  <ul>${RUBRIC.map((r, i) => `<li><label><input type="checkbox" data-id="${id}" data-i="${i}"> ${r}</label></li>`).join('')}</ul>
  <textarea data-id="${id}" placeholder="Notes"></textarea></section>`;
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Unwritten · review sheet</title>
<style>body{margin:0;font:14px/1.4 system-ui,sans-serif;background:#1b1b1b;color:#eee}header{padding:16px 24px;background:#111;position:sticky;top:0;z-index:2;display:flex;gap:20px;align-items:center}
h1{margin:0;font-size:20px}.item{background:#262626;margin:16px 24px;padding:12px 16px;border-radius:6px}.item h2{margin:0 0 8px;font-size:16px}.imgs{display:flex;gap:8px;overflow-x:auto}
.imgs img{height:260px;border:1px solid #444;background:#000}ul{columns:2;margin:10px 0;padding-left:18px}textarea{width:100%;min-height:40px;background:#1b1b1b;color:#eee;border:1px solid #444}
.score{font-weight:400;color:#e3ae2a}.low{outline:2px solid #ff6b5e}</style></head><body>
<header><h1>Review sheet</h1><span>${Object.keys(screens).length} screens · ${motion.length} motion sheets · weakest first after you score</span><button id="sort">Sort weakest first</button></header>
<main id="m">${Object.entries(screens).map(([k, v]) => item(k, k.replace(/^\d\d-/, ''), v)).join('')}${motion.map(f => item('motion-' + f, 'motion · ' + f.replace('.png', ''), ['motion/' + f])).join('')}</main>
<script>
const K='uw-review', st=JSON.parse(localStorage.getItem(K)||'{}'), N=${RUBRIC.length};
const save=()=>localStorage.setItem(K,JSON.stringify(st));
const score=id=>Object.values(st[id]||{}).filter(v=>v===true).length;
function paint(){document.querySelectorAll('.score').forEach(s=>{const n=score(s.dataset.id);s.textContent=n+'/'+N;s.closest('.item').classList.toggle('low',n<N/2&&!!st[s.dataset.id])});}
document.querySelectorAll('input[type=checkbox]').forEach(c=>{c.checked=!!(st[c.dataset.id]||{})[c.dataset.i];c.onchange=()=>{(st[c.dataset.id]=st[c.dataset.id]||{})[c.dataset.i]=c.checked;save();paint();};});
document.querySelectorAll('textarea').forEach(t=>{t.value=(st[t.dataset.id]||{}).note||'';t.oninput=()=>{(st[t.dataset.id]=st[t.dataset.id]||{}).note=t.value;save();};});
document.getElementById('sort').onclick=()=>{const m=document.getElementById('m');[...m.children].sort((a,b)=>score(a.dataset.id)-score(b.dataset.id)).forEach(x=>m.appendChild(x));};
paint();
</script></body></html>`;
fs.writeFileSync(path.join(SHOTS, 'review.html'), html);
console.log(`shots/review.html: ${Object.keys(screens).length} screens, ${motion.length} motion sheets`);
