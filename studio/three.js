// 這批花給客戶看：選三張，自己認出哪張是正面、整支、現場，修好排成一張。
import * as P from './pot.js';
import * as B from './batch.js';
import { $, keep, three, mode, matte, load, say, setTip, sorry, breathe, chip, fetchIt, canvas, fit, dot, sheet, state } from './app.js';

const ROLE = { flower: '正面', spike: '整支', field: '現場' };
let T = null, want = '', later = 0; const mine = () => T && state === T.S;

/* ---------- 照片進來 ---------- */
export async function add(files, role) {
  files = [...files]; if (!files.length) return; const old = role && T, me = T = { ...(old || { bud: true, dots: [] }), S: mode('three'), view: 'one', sorry: '' }; if (!old) for (const k of ['f-name', 'f-open', 'f-qty']) $(k).value = '';
  say('正在看照片…'); three.show(); const todo = []; let bad = 0; for (const f of files) try { const c = await load(f, 1800); todo.push({ photo: c, G: P.grid(c) }); } catch { bad++; } if (me !== T || !mine()) return;
  const cuts = todo.filter(o => role ? role !== 'field' : !B.isBench(o.G)); let n = 0; for (const o of todo) {
    if (!cuts.includes(o)) { T.field = o; continue; } n++; T.now = o.photo; three.paint(); let m; try { m = await matte(o.photo, cuts.length > 1 ? `正在修第 ${n} 張，共 ${cuts.length} 張…` : '正在修照片…'); } catch (e) { if (me !== T || !mine()) return; T.sorry = sorry(e); break; } if (me !== T || !mine()) return; say('快好了…'); await breathe();
    const a = B.subject(o.G, m); let k = role || (B.isBloom(o.G, a) ? 'flower' : 'spike'); if (!role && T[k] && !T[k === 'flower' ? 'spike' : 'flower']) k = k === 'flower' ? 'spike' : 'flower';
    if (k === 'flower') { const f = B.bloom(o.G, a); T.hue = B.hues(o.G, f.a); B.fadeStem(f, o.G); T.flower = { ...f, G: o.G, cut: B.brighten(P.cutout(o.G, f.a, o.photo).canvas, B.lift(o.G, f.a)) }; } else T.spike = { G: o.G, a, cut: B.brighten(P.cutout(o.G, a, o.photo).canvas, B.lift(o.G, a)) };
    if (T.spike && (k === 'spike' || !T.dots.length)) T.dots = B.count(T.spike.G, T.spike.a, T.hue || B.hues(T.spike.G, B.fattest(T.spike.G, T.spike.a)));
  }
  T.now = null; auto(); T.S.step = T.flower || T.spike || T.field ? 'idle' : 'none'; if (T.S.step === 'none') say(T.sorry ? '沒修成功' : '照片打不開，換幾張好嗎？', T.sorry); T.bad = bad; make(); three.show();
}

// 看得出來的都先填好：開幾朵從整支數，品種看花色像不像以前打過的
let filled = ''; function auto() {
  const o = T.dots.filter(d => d.open).length, F = $('f-open'); if (o && (!F.value || F.value === filled)) F.value = filled = String(o); if (T.hue && !$('f-name').value) { const n = B.sameColour(T.hue, keep.get('seen', [])); if (n) { $('f-name').value = n; T.like = n; } }
}

/* ---------- 排成一張 ---------- */
const clean = v => v.replace(/[朵株約開顆苞\s]/g, '').replace(/[〜～-]/g, '~'), nb = () => T.dots.filter(o => !o.open).length;
function words() { const name = $('f-name').value.trim(), o = clean($('f-open').value), q = clean($('f-qty').value), b = T.bud && T.spike ? nb() : 0, A = o && `開 ${o} 朵`, C = q && `約 ${q} 株`; return { name, open: o, qty: q, facts: b ? [[A, `苞 ${b} 顆`].filter(Boolean).join('　'), C] : [[A, C].filter(Boolean).join('　')] }; }
function make() {
  if (T.S.step !== 'idle') return; const { name, facts } = words(), field = T.field && ((w, h) => B.bench(T.field.photo, T.field.G, w, h).canvas), v = T.view, { flower, spike } = T, style = { sun: keep.get('sunny', false), tone: B.accent(T.hue) }; let r;
  if (v === 'flower') r = B.sheet({ flower, name, facts, ...style }, 1080, 1350); else if (v === 'spike') r = B.sheet({ spike, name, facts, ...style }, 1080, 1440); else if (v === 'field') r = { canvas: field(1080, 1440) }; else r = B.sheet({ flower, spike, field, name, facts, ...style }, 1080, flower && spike && field ? 1920 : spike || field ? 1600 : 1350); T.pic = r.canvas; T.put = r.put;
}
const again = () => { clearTimeout(later); later = setTimeout(() => { if (mine() && T.S.step === 'idle') { make(); three.paint(); } }, 220); };

/* ---------- 畫面 ---------- */
three.show = () => {
  if (!mine()) return; const r = T.S.step === 'idle', one = T.view === 'one', V = $('views'); $('facts').hidden = $('views').hidden = $('save').hidden = !r; $('again').hidden = T.S.step === 'busy'; $('again').htmlFor = 'three'; $('again').textContent = r ? '下一批' : '選照片';
  if (r) { const o = T.dots.filter(d => d.open).length; say(T.view === 'spike' ? `數到開 ${o} 朵、苞 ${nb()} 顆` : '', '漏掉的苞點一下加上去，多的再點一下拿掉'); $('facts').hidden = T.view === 'field' || T.view === 'spike'; $('buds').hidden = !T.spike || !nb(); $('buds').textContent = `苞 ${nb()} 顆`; $('buds').setAttribute('aria-pressed', !!T.bud); $('sunny').setAttribute('aria-pressed', keep.get('sunny', false));
    V.replaceChildren(); chip(V, 'one', '排成一張', () => look('one')).setAttribute('aria-pressed', one); for (const k in ROLE) chip(V, k, T[k] ? ROLE[k] : '＋' + ROLE[k], () => T[k] ? look(k) : pick(k)).setAttribute('aria-pressed', T.view === k); if (!one) chip(V, 'swap', '換一張', () => pick(T.view));
    const miss = Object.keys(ROLE).filter(k => !T[k]); setTip(T.sorry || [T.bad && `有 ${T.bad} 張打不開，先跳過了。`, one && T.like && T.like === $('f-name').value && `花色很像「${T.like}」，先填上了，不是的話改掉。`, one && miss.length && `還少${miss.map(k => ROLE[k]).join('和')}，按「＋」補上。`].filter(Boolean).join('')); }
  three.paint();
};
function look(k) { T.view = k; make(); three.show(); }
function pick(k) { want = k; $('swap').value = ''; $('swap').click(); }
three.paint = () => {
  const c = canvas(); if (!c) return; const [g, W, H] = c; g.fillStyle = '#0b2a21'; g.fillRect(0, 0, W + 1, H + 1); if (!mine()) return; if (T.now) { const v = fit([0, 0, T.now.width, T.now.height]); g.globalAlpha = .55; g.drawImage(T.now, v.x, v.y, T.now.width * v.s, T.now.height * v.s); g.globalAlpha = 1; return; } if (!T.pic || T.S.step !== 'idle') return; const v = fit([0, 0, T.pic.width, T.pic.height], [0, 0, 0, 0]); g.imageSmoothingQuality = 'high'; g.drawImage(T.pic, v.x, v.y, T.pic.width * v.s, T.pic.height * v.s);
  if (T.view === 'spike') for (const o of T.dots) { const p = spot(o, v); g.lineWidth = 3; g.strokeStyle = o.open ? '#ffe14d' : '#7fe0ff'; g.beginPath(); g.arc(p[0], p[1], Math.max(9, o.r * T.spike.G.k * T.put.s * v.s), 0, 7); g.stroke(); }
};
const spot = (o, v) => [(o.x * T.spike.G.k * T.put.s + T.put.x) * v.s + v.x, (o.y * T.spike.G.k * T.put.s + T.put.y) * v.s + v.y];
three.down = ev => {                                             // 整支：點一下加苞、減苞；其他：點圖放大
  if (!mine() || T.S.step !== 'idle') return; const r = $('view').getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top; if (T.view !== 'spike') { sheet([{ name: three.picture().name, canvas: T.pic, url: T.pic.toDataURL('image/jpeg', .93) }]); return; }
  const v = fit([0, 0, T.pic.width, T.pic.height], [0, 0, 0, 0]), near = T.dots.map((o, i) => { const p = spot(o, v); return [i, Math.hypot(p[0] - x, p[1] - y) / Math.max(16, o.r * T.spike.G.k * T.put.s * v.s)]; }).filter(q => q[1] < 1).sort((a, b) => a[1] - b[1])[0];
  if (near) T.dots.splice(near[0], 1); else { const k = T.spike.G.k * T.put.s; T.dots.push({ x: ((x - v.x) / v.s - T.put.x) / k, y: ((y - v.y) / v.s - T.put.y) / k, r: 9 / v.s / k, open: false }); } auto(); make(); three.show();
};
three.picture = () => { const w = words(), { name, open, qty } = w; if (name && T.hue) keep.set('seen', [{ n: name, h: T.hue.map(c => c.map(Math.round)) }, ...keep.get('seen', []).filter(s => s.n !== name)].slice(0, 60)); if (name) { const L = [name, ...keep.get('names', []).filter(n => n !== name)].slice(0, 30); keep.set('names', L); names(L); } return { canvas: T.pic, name: `${[name || '看貨圖', open && `開${open}朵`, qty && `約${qty}株`, T.view === 'one' ? '' : ROLE[T.view]].filter(Boolean).join('_')}.jpg` }; };
const names = L => $('names').replaceChildren(...L.map(n => { const o = document.createElement('option'); o.value = n; return o; })); names(keep.get('names', []));

/* ---------- 按鈕 ---------- */
const b = document.createElement('button'); b.id = 'buds'; b.type = 'button'; b.onclick = () => { T.bud = !T.bud; make(); three.show(); }; $('facts').append(b);
$('sunny').onclick = () => { keep.set('sunny', !keep.get('sunny', false)); make(); three.show(); };
for (const k of ['f-name', 'f-open', 'f-qty']) $(k).oninput = again;
$('three').onclick = fetchIt; $('three').onchange = ev => { const f = [...ev.target.files]; ev.target.value = ''; add(f); }; $('swap').onchange = ev => { const f = [...ev.target.files]; if (f.length) add(f, want); };
export { T as batch };                                           // 給測試用
