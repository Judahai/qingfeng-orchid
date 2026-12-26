// 量花相機的畫面。計算在 pot.js，去背在 cut-worker.js；「這批花給客戶看」在 three.js。
// 照片只在這支手機裡處理，不會傳出去。
import * as P from './pot.js';
import * as F from './shape.js';
import * as N from './sun.js';
import * as B from './batch.js';

export const $ = id => document.getElementById(id); const view = $('view'), stage = $('stage');
export const keep = { get: (k, d) => { try { const v = localStorage.getItem('pot.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('pot.' + k, JSON.stringify(v)); } catch {} } };
const SHOTS = [['photo', '原始'], ['black', '黑鑽'], ['fine', '精品'], ['macro', '特寫'], ['sun', '陽光']], SIDES = ['top', 'bottom', 'left', 'right'];
// mode：start 選哪一種／pot 送出去的盆花／three 這批花。step：idle 看結果／busy 處理中／none 打不開
let S = { mode: 'start' }, look = keep.get('look4', 'black'), light = keep.get('light', 0) % N.LIGHT.length, rim = keep.get('rim', 0) % 2, marks = keep.get('marks3', false), card = { sun: keep.get('card-sun', true), studio: keep.get('card-studio', false) }, level = false, rub = false, drag = null, at = { s: 1, x: 0, y: 0 };
export const three = {};                                         // three.js 會把自己的 show、paint、down、save 放進來

/* ---------- 去背（背景執行） ---------- */
let worker = null, got = 0, turn = 0, job = null; const wait = new Map();
function wake() {
  if (worker) return; worker = new Worker('cut-worker.js', { type: 'module' });
  worker.onmessage = ({ data: d }) => { if (d.got) { got = d.got; bar(); } if (d.ready) { got = 2; bar(); } if (d.error) fail(d.error, d.net); else if (d.id) { wait.get(d.id)?.[0](new Float32Array(d.matte)); wait.delete(d.id); } };
  worker.onerror = e => fail(e.message || '去背程式打不開');
}
function fail(m, net) { console.warn(m); worker?.terminate(); worker = null; got = 0; for (const w of wait.values()) w[1]({ net }); wait.clear(); }      // 下一張照片會重新來過
export const fetchIt = () => { wake(); worker.postMessage({ go: true }); };
export async function matte(photo, what = '正在把旁邊的東西去掉…') {
  wake(); const c = document.createElement('canvas'); c.width = c.height = 768; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(photo, 0, 0, 768, 768); const d = g.getImageData(0, 0, 768, 768).data, t = Date.now(), warm = got > 1; job = { what, began: 0 }; keep.set('busy', 1); bar();
  try { const m = await new Promise((ok, no) => { wait.set(++turn, [ok, no]); worker.postMessage({ id: turn, rgba: d.buffer }, [d.buffer]); }); if (warm) keep.set('pace', Math.min(40000, Date.now() - t)); return m; } finally { job = null; bar(); keep.set('busy', 0); }
}
let tick = 0;
function bar() { const pot = S.mode === 'pot'; $('bar').hidden = !job || pot && !!rub; clearTimeout(tick); if (!job) return; const say = pot && rub ? () => {} : tell; const i = $('bar').firstElementChild; if (got < 1) { i.style.width = got * 100 + '%'; say(pot ? '正在準備…' : '正在準備…', got ? `${pot ? '照片可以先存。' : ''}要先下載 80 MB，用 Wi-Fi 比較快（${Math.round(got * 100)}%）` : ''); return; } if (!job.began) { job.began = Date.now(); say(job.what, pot ? '大概十五秒，照片可以先傳' : '大概十秒'); } const s = (Date.now() - job.began) / keep.get('pace', 10000); i.style.width = 96 * (1 - Math.exp(-2.2 * s)) + '%'; tick = setTimeout(bar, 300); }
export const sorry = e => e?.net ? '可能是網路斷了，連上後再選一次照片' : '先把手機上其他 App 關掉，再選一次照片';
export const breathe = () => new Promise(ok => requestAnimationFrame(() => setTimeout(ok, 30)));
export async function load(file, max = 2200) { const url = URL.createObjectURL(file), im = new Image(); im.src = url; try { await im.decode(); } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); } const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height); c.full = im; return c; }

/* ---------- 下面那一塊：一次只問一句 ---------- */
const tell = (a, b) => say(a, b);
export function say(text, sub) { const a = $('ask'); a.hidden = !text; a.textContent = text || ''; if (sub) { const s = document.createElement('small'); s.textContent = sub; a.append(s); } }
export const setTip = t => { $('tip').hidden = !t; $('tip').textContent = t || ''; };
export function mode(m) { S = { mode: m, step: 'busy' }; rub = false; const go = m !== 'start'; $('start').hidden = go; for (const e of [document.querySelector('main'), document.querySelector('footer'), $('home')]) e.hidden = !go; for (const id of ['size', 'shots', 'tools', 'ways', 'facts', 'views', 'tip', 'undo', 'save', 'all', 'done', 'again', 'loupe']) $(id).hidden = true; say(''); return S; }
export function show() {
  if (S.mode === 'three') return three.show(); if (S.mode !== 'pot') return;
  const r = S.step === 'idle', photo = flat(), known = r && !rub && S.size; $('size').hidden = !known; $('shots').hidden = $('tools').hidden = !r || !!rub; $('undo').hidden = !(r && rub); $('undo').disabled = !(photo ? S.wall : S.undo)?.length;
  $('done').hidden = !(r && rub); $('save').hidden = !r || !!rub; $('all').hidden = !r || !!rub || !S.cut || !canShare(); $('again').hidden = !!rub || S.step === 'busy'; $('again').htmlFor = 'one'; $('again').textContent = r ? '再拍一張' : '選照片'; $('ways').hidden = !(r && rub && !photo);
  if (r && !(S.work && !rub)) say(!rub ? S.sorry || '' : photo ? '哪裡不要？' : rub === 'back' ? '哪裡不見了？' : '哪裡是多餘的？', !rub ? S.why : photo ? '用手指劃過去就不見，牆會自己補起來' : rub === 'back' ? '用手指塗過去，就會回來' : '點一下就不見；沒清乾淨的，用手指塗掉'); if (known) numbers();
  const on = { marks, card: card[look === 'sun' ? 'sun' : 'studio'], level }, hide = { marks: !S.size || look === 'macro', card: photo || !S.card || look === 'macro', level: !photo || !S.bent || look !== 'photo', light: photo || look !== 'sun' && look !== 'black' || look === 'sun' && S.kind !== 'pot', next: photo || look !== 'macro' || !(S.rank?.length > 1) }; for (const b of document.querySelectorAll('#shots [data-k],#tools [data-k],#ways [data-k]')) { const k = b.dataset.k; if (k in on || k === look || k === rub || b.parentNode.id !== 'tools') b.setAttribute('aria-pressed', k in on ? !!on[k] : k === look || k === rub); if (k in hide) b.hidden = hide[k]; if (b.parentNode.id === 'shots') b.hidden = S.kind === 'field' && k !== 'photo'; if (k === 'rub') b.textContent = photo ? '塗掉不要的' : '擦掉／補回'; if (k === 'light') b.textContent = look === 'black' ? (rim ? '柔和側光' : '輪廓光') : '換個光線'; if (k === 'macro' && b.parentNode.id === 'shots') b.hidden = !!S.cut && !S.rank?.length; }
const c = known && S.edge; setTip(r && !rub && !photo && look === 'macro' && S.rank?.length && S.rank[S.pick].wide * S.G.k * S.zoom < 230 ? '花在照片裡太小，特寫會有點糊。靠近花再拍一張會更清楚。' : !c ? '' : c.left || c.right ? `左右碰到照片的邊了。如果那是別的東西，${photo ? '換成黑鑽' : ''}按「擦掉／補回」。` : c.bottom ? '盆底被切到了，退後一步再拍會更準。' : ''); paint();
}
const cm = v => String(Math.round(v));
function numbers() { $('size').replaceChildren(...[['高約', S.size.h], ['寬約', S.size.w]].map(([n, v]) => { const d = document.createElement('div'), b = document.createElement('b'); b.textContent = cm(v); d.append(n, b, '公分'); return d; })); }
export const chip = (box, k, text, run) => { const b = document.createElement('button'); b.textContent = text; b.dataset.k = k; b.onclick = run; box.append(b); return b; };
for (const [k, n] of SHOTS) { const b = chip($('shots'), k, '', async () => { look = k; keep.set('look4', k); S.sorry = S.why = ''; show(); if (k !== 'photo' && !await cut()) return; if (k !== 'photo' && !S.scenes[k]) await lamp(); focus(); show(); }), c = document.createElement('canvas'), t = document.createElement('span'); c.width = 132; c.height = 165; t.textContent = n; b.append(c, t); }
const lamp = () => { say('正在打光…'); return breathe(); }, flat = () => look === 'photo' || !S.cut;
function thumb(k) { const c = document.querySelector(`#shots [data-k=${k}] canvas`), g = c.getContext('2d'); g.fillStyle = '#0b2a21'; g.fillRect(0, 0, 132, 165); const s = k === 'photo' ? S.shot : S.scenes?.[k]?.canvas; if (!s) return; const q = Math.max(132 / s.width, 165 / s.height); g.imageSmoothingQuality = 'high'; g.drawImage(s, (132 - s.width * q) / 2, (165 - s.height * q) / 2, s.width * q, s.height * q); }
// 其他幾張在後面一張一張做好
async function rest() { const me = S, run = me.run = (me.run || 0) + 1; for (const [k] of SHOTS) { if (k === 'photo') { thumb(k); continue; } await breathe(); if (me !== S || run !== S.run || rub) return; if (k === 'macro' && !S.rank.length) continue; scene(k); thumb(k); } }
chip($('tools'), 'level', '擺正', () => { level = !level; square(); focus(); show(); });
chip($('tools'), 'light', '換個光線', async () => { if (look === 'sun') { light = (light + 1) % N.LIGHT.length; keep.set('light', light); } else { rim = 1 - rim; keep.set('rim', rim); } delete S.scenes[look]; await lamp(); focus(); show(); thumb(look); });
chip($('tools'), 'next', '換一朵', async () => { S.pick = (S.pick + 1) % Math.min(8, S.rank.length); delete S.scenes.macro; await lamp(); focus(); show(); thumb('macro'); });
chip($('tools'), 'marks', '尺寸線', () => { marks = !marks; keep.set('marks3', marks); focus(); show(); });
chip($('tools'), 'card', '賀卡', async () => { const k = look === 'sun' ? 'sun' : 'studio'; card[k] = !card[k]; keep.set('card-' + k, card[k]); for (const n of k === 'sun' ? ['sun'] : ['black', 'fine']) delete S.scenes[n]; await lamp(); focus(); show(); rest(); });
chip($('tools'), 'rub', '塗掉不要的', () => { rub = 'cut'; S.undo = []; S.wall ||= []; if (S.alpha) S.kept ||= new Uint8Array(S.alpha.length); focus(); show(); });
for (const [k, n] of [['cut', '擦掉'], ['back', '補回來']]) chip($('ways'), k, n, () => { rub = k; focus(); show(); });

/* ---------- 一張盆花照片進來：先擺正就能存；高和寬在後面自己算，算好就出現 ---------- */
export async function open(file) {
  if (!file) return; const me = mode('pot'); level = false; at = { s: 1, x: 0, y: 0 }; say('正在看照片…'); show();
  try { S.photo = await load(file); S.zoom = S.photo.full.naturalWidth / S.photo.width; } catch { if (me !== S) return; S.step = 'none'; S.photo = null; say('這張照片打不開，換一張好嗎？'); show(); return; }
  if (me !== S) return; const { width: W, height: H } = S.photo; S.shot = document.createElement('canvas'); S.shot.width = W; S.shot.height = H; S.shot.getContext('2d', { willReadFrequently: true }).drawImage(S.photo, 0, 0); fit(whole()); paint(); await breathe(); S.f35 = await P.focal35(file); S.lines = P.gravity(S.photo, S.f35 / 43.267 * Math.hypot(W, H)); S.G = P.grid(S.photo); if (me !== S) return; square(); S.step = 'idle';
  for (const [k] of SHOTS) thumb(k); focus(); show(); await breathe(); cut();
}
// 擺正、把花移到中間
function square() {
  const { width: W, height: H } = S.photo, g = S.lines, t = g && g.lines > 2 && g.reach > .5 && Math.abs(g.roll) > .4 && Math.abs(g.roll) < 7 ? -g.roll * Math.PI / 180 : 0, C = Math.abs(Math.cos(t)), Z = Math.abs(Math.sin(t)), r = W / H, w = Math.min(W / (C + Z / r), H / (Z + C / r)), h = w / r; let x = (W - w) / 2, u = w; const v = P.vivid(S.G);
  if (v) { const c = (v[0] + v[1]) / 2, half = Math.min(c - x, x + w - c); if (half * 2 > w * .72 && half * 2 < w * .985 && half > (v[1] - v[0]) / 2 + w * .035) { x = c - half; u = half * 2; } } S.tilt = t; S.crop = level ? [x, (H - h) / 2, u, h] : whole(); S.bent = t !== 0 || u < w;
}
const cut = () => S.alpha ? Promise.resolve(true) : S.work ||= work(S).finally(() => {});      // 同一張只算一次
async function work(me) {
  const { width: W, height: H } = S.photo; let m;
  try { m = await matte(S.photo, '正在把旁邊的東西去掉…'); } catch (e) { if (me !== S) return false; me.work = null; look = 'photo'; me.sorry = '這張沒修成功'; me.why = sorry(e); focus(); show(); return false; } if (me !== S) return false;
  await breathe(); me.alpha = P.tidy(me.G, m); const list = F.flowers(me.G, me.alpha), many = list.filter(o => o.s > 3.5).length > 11, one = many && F.oneFlower(list); let cards = P.findCards(S.photo); if (!cards.length && one) cards = P.anyCard(S.photo, me.G, me.alpha, one.wide);
  const raw = cards[0] && P.cardPose(cards[0], W, H, S.f35), g = raw ? P.gravity(S.photo, S.f35 / 43.267 * Math.hypot(W, H), raw.lean) : S.lines, sure = g && g.reach > .5 && g.lines > 2; me.card = raw && cards; me.tag = raw && P.tag(me.G, me.alpha, cards); me.kind = raw || many ? 'pot' : 'spike';
  if (!raw && B.looks(me.G) < .48 && P.vague(me.alpha) > .42) {    // 沒有一個明確的主角：是溫室現場
    me.alpha = me.work = null; me.kind = 'field'; look = 'photo'; me.sorry = '這張是溫室現場'; me.why = '現場照留原始就好。要給客戶看貨，用「三張排成一張」'; focus(); show(); return false;
  }
  if (me.kind === 'pot') {                                       // 一盆：算離多遠
    const box = q => P.extent(me.G, me.alpha, null, q, 1);
    // 有賀卡就拿賀卡當尺。卡片插斜了會量太大：算出來手機離盆底比人還高，就照人拿手機的高度縮回來
    if (raw) { me.pose = P.upright(raw, sure && g.down); const up = F.eye(me.pose, box(me.pose)); if (up > 168) { const k = 160 / up; me.pose = { ...me.pose, O: me.pose.O.map(v => v * k), away: me.pose.away * k };  } } else { const o = one || F.oneFlower(list); me.guess = !!o; me.pose = o && F.poseByFlower(o, me.G, W, H, me.f35, sure && g.down, box); if (!o) {  } }
    me.rank = F.ranked(list, me.G, me.alpha).filter(o => o.wide * me.G.k * me.zoom > 120);      // 一朵花不到 120 點寬，放大只會糊，就不做特寫
  } else {                                                       // 單朵或一支：不用公分，移到中間
    if (B.looks(me.G) >= .48) me.alpha = B.subject(me.G, m); if (B.isBloom(me.G, me.alpha)) { me.kind = 'bloom'; const o = B.bloom(me.G, me.alpha); B.fadeStem(o, me.G); me.alpha = o.a; me.lean = o.turn; me.rank = [{ x: o.x / me.G.k, y: (o.y + o.down * .1) / me.G.k, wide: o.half * 2 / me.G.k }]; } else { const o = B.front(me.G, me.alpha); me.rank = o ? [o] : []; }
  } me.pick = 0; me.gain = B.lift(me.G, me.alpha);
  me.work = null; if (rub && !me.kept) me.kept = new Uint8Array(me.alpha.length); measure(); layer(); if (look !== 'photo') await lamp(); if (me !== S) return false; focus(); show(); rest(); return true;
}
function measure() {
  if (S.kind !== 'pot') { S.size = null; return; }
  const e = P.extent(S.G, S.alpha, null, S.pose, S.photo.height / 160); if (!e) { S.size = null; return; }
  S.box = { ...e, ...S.moved }; S.size = null;      // 2026/12/25 哲宇：不用算公分（量不準，不顯示）
  S.edge = e.cut;
}
$('done').onclick = async () => { const f = flat(); rub = false; if (!f) await lamp(); focus(); show(); if (f) thumb('photo'); else rest(); };
/* ---------- 一張照片，做成幾種成品 ---------- */
function layer() { S.G.rim = null; S.cuts = {}; S.scenes = {}; const c = snip(card[look === 'sun' ? 'sun' : 'studio']); S.cut = c.canvas; S.area = c.area; }
const snip = withCard => S.cuts[!!withCard] ||= P.cutout(S.G, S.alpha, S.photo, withCard && S.tag);
function scene(k = look) {
  if (S.scenes[k]) return S.scenes[k]; const { width: W, height: H } = S.photo, pot = S.kind === 'pot';
  if (k === 'macro') { const o = S.rank[Math.min(S.pick, S.rank.length - 1)]; if (!o) return scene('black'); const w = o.wide * S.G.k * { pot: 2, bloom: .86, spike: 1.15 }[S.kind], h = w * 1.25, x = Math.max(0, Math.min(W - w, o.x * S.G.k - w / 2)), y = Math.max(0, Math.min(H - h, o.y * S.G.k - h / 2)), see = [x, y, w, h], cut = P.crop(S.photo.full, S.zoom, S.G, S.alpha, see, 1080); return S.scenes[k] = { see: [0, 0, 1080, 1350], own: true, canvas: N.studio({ cut, see: [0, 0, 1080, 1350], flat: true, gain: S.gain, width: 1080 }) }; }
  const c = snip(card[k === 'sun' ? 'sun' : 'studio']), [x, y, w, h] = c.area, edge = { left: x < 8, right: x + w > W - 8, bottom: y + h > H - 8 && S.kind !== 'bloom' }; let pose = null, base = null; if (pot) { pose = S.pose || F.poseByFlower({ wide: F.FLOWER * h / 130 / S.G.k, x: (x + w / 2) / S.G.k, y: (y + h / 2) / S.G.k }, S.G, W, H, S.f35, null, q => P.extent(S.G, S.alpha, null, q, 1)); const e = P.extent(S.G, S.alpha, null, pose, 1); base = { px: e ? e.bottom : [x + w / 2, y + h], r: e ? e.base : 14 }; if (e) Object.assign(edge, e.cut); }
  const turn = tilt(k), see = N.around(turned(c.area, turn), edge, W, H, !pot ? .1 : k === 'sun' ? .3 : .18), width = Math.min(1500, Math.max(1080, see[2])); if (k === 'sun') return S.scenes[k] = { see, canvas: pot ? N.sunny({ cut: c.canvas, pose, base, see, turn, light, width }) : B.pinned(c.canvas, see, turn, width) }; return S.scenes[k] = { see, canvas: N.studio({ cut: c.canvas, pose, base, see, turn, look: k, light: k === 'black' ? rim : 0, flat: !pot, gain: S.gain, width }) };
}
const tilt = (k = look) => k === 'photo' ? (level ? S.tilt || 0 : 0) : !S.cut && !S.cuts ? 0 : S.kind === 'bloom' ? S.lean : S.tilt || 0;

/* ---------- 畫 ---------- */
export const box = () => { const r = stage.getBoundingClientRect(); return [r.width, r.height]; };
export function fit(area, pad = [0, 0, 0, 0]) { S.see = [area, pad]; const [W, H] = box(), [x, y, w, h] = area, [l, t, r, b] = pad, s = Math.max(.01, Math.min((W - l - r) / w, (H - t - b) / h)); at = { s, x: (W + l - r) / 2 - (x + w / 2) * s, y: (H + t - b) / 2 - (y + h / 2) * s }; return at; }
const whole = () => [0, 0, S.photo.width, S.photo.height], room = on => on ? [16, 16, 128, 48] : [18, 18, 18, 18];      // 尺寸線要的空位：左上右下
const spin = (p, t) => { if (!t) return p; const x = S.photo.width / 2, y = S.photo.height / 2, u = p[0] - x, v = p[1] - y; return [x + u * Math.cos(t) - v * Math.sin(t), y + u * Math.sin(t) + v * Math.cos(t)]; };
function turned([x, y, w, h], t = tilt()) { if (!t) return [x, y, w, h]; const q = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(p => spin(p, t)), X = q.map(p => p[0]), Y = q.map(p => p[1]); return [Math.min(...X), Math.min(...Y), Math.max(...X) - Math.min(...X), Math.max(...Y) - Math.min(...Y)]; }
const paper = () => flat() ? S.crop : scene().see;
function focus() { if (flat()) fit(S.crop); else if (rub === 'back') fit(whole()); else if (rub) fit(turned(S.area), room(false)); else fit(scene().see); }
const to = (v, p) => { const q = spin(p, tilt()); return [q[0] * v.s + v.x, q[1] * v.s + v.y]; };
function put(g, v, img) { const x = S.photo.width / 2, y = S.photo.height / 2; g.save(); g.translate(v.x + x * v.s, v.y + y * v.s); g.rotate(tilt()); g.scale(v.s, v.s); g.drawImage(img, -x, -y); g.restore(); }
export function canvas() { const [W, H] = box(), r = Math.min(3, devicePixelRatio || 1); if (!W) return null; if (view.width !== Math.round(W * r) || view.height !== Math.round(H * r)) { view.width = Math.round(W * r); view.height = Math.round(H * r); } const g = view.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); return [g, W, H]; }
function paint() {
  if (S.mode === 'three') return three.paint(); const c = canvas(); if (!c) return; const [g, W, H] = c, r0 = S.step === 'idle'; draw(g, W, H, at, r0 && !flat() ? look : 'photo', r0 && marks && !rub && S.size && look !== 'macro', 1, r0, r0 && rub === 'back', true);
  if (drag?.way && (drag.way === 'back' || drag.way === 'wall')) { g.strokeStyle = '#e0157d66'; g.lineWidth = 30; g.lineCap = g.lineJoin = 'round'; g.beginPath(); drag.rub.forEach((p, i) => { const q = to(at, p); i ? g.lineTo(...q) : g.moveTo(...q); }); g.lineTo(...to(at, drag.rub[drag.rub.length - 1])); g.stroke(); }
}
export function dot(g, [x, y], r) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = '#e0157d55'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke(); g.beginPath(); g.arc(x, y, 2.4, 0, 7); g.fillStyle = '#e0157d'; g.fill(); }
function draw(g, W, H, v, kind, size, u, dots, ghost, screen) {
  g.fillStyle = kind === 'photo' || !(screen && rub) ? '#0b2a21' : kind === 'sun' ? '#e4dccd' : '#2b2f31'; g.fillRect(0, 0, W + 1, H + 1); if (!S.photo) return; g.imageSmoothingQuality = 'high'; g.save();
  if (kind === 'photo') { if (screen && S.crop) { const [x, y, w, h] = S.crop; g.beginPath(); g.rect(x * v.s + v.x, y * v.s + v.y, w * v.s, h * v.s); g.clip(); } put(g, v, S.shot || S.photo); } else if (!(screen && rub)) { const { see, canvas } = scene(kind); g.drawImage(canvas, see[0] * v.s + v.x, see[1] * v.s + v.y, see[2] * v.s, see[3] * v.s); } else { if (ghost) { g.globalAlpha = .4; put(g, v, S.photo); g.globalAlpha = 1; } put(g, v, S.cut); } g.restore(); if (!size) return;
  const { top: T, bottom: B, left: L, right: R } = Object.fromEntries(SIDES.map(k => [k, to(v, S.box[k])])), ink = '#fff', X = Math.min(W - 12 * u, Math.max(R[0], T[0], B[0]) + 20 * u), Y = Math.min(H - 18 * u, Math.max(B[1], L[1], R[1]) + 20 * u);   // 尺寸線標在花的外面，像產品圖
  const line = (p, q, n, text, side) => { g.strokeStyle = ink; g.lineCap = 'butt'; { g.shadowColor = '#000c'; g.shadowBlur = 4 * u; } g.lineWidth = 2.6 * u; g.beginPath(); g.moveTo(...p); g.lineTo(...q); for (const d of [p, q]) { g.moveTo(d[0] - n[0] * 7 * u, d[1] - n[1] * 7 * u); g.lineTo(d[0] + n[0] * 7 * u, d[1] + n[1] * 7 * u); } g.stroke(); g.shadowBlur = 0; g.font = `800 ${18 * u}px ui-rounded,-apple-system,"PingFang TC","Noto Sans CJK TC","Noto Sans TC",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(text).width + 14 * u, x = (p[0] + q[0]) / 2 + (side ? (p[0] + w + 8 * u > W ? -1 : 1) * (w / 2 + 6 * u) : 0), y = (p[1] + q[1]) / 2; g.fillStyle = '#c4006a'; g.fillRect(x - w / 2, y - 14 * u, w, 28 * u); g.fillStyle = '#fff'; g.fillText(text, x, y + u); };
  g.strokeStyle = ink; g.lineWidth = 1.2 * u; g.setLineDash([4 * u, 4 * u]); g.globalAlpha = .6; g.beginPath(); for (const p of [T, B]) { g.moveTo(p[0] + 10 * u, p[1]); g.lineTo(X, p[1]); } for (const p of [L, R]) { g.moveTo(p[0], p[1] + 10 * u); g.lineTo(p[0], Y); } g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
  line([X, T[1]], [X, B[1]], [1, 0], cm(S.size.h) + ' 公分', true); line([L[0], Y], [R[0], Y], [0, 1], cm(S.size.w) + ' 公分'); if (dots) for (const p of [T, B, L, R]) dot(g, p, 8);
}

/* ---------- 手指：拉點、點掉、塗掉、補回 ---------- */
const spot = ev => { const r = view.getBoundingClientRect(); return spin([(ev.clientX - r.left - at.x) / at.s, (ev.clientY - r.top - at.y) / at.s], -tilt()); }, apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) * at.s;
view.addEventListener('pointerdown', ev => {
  if (S.mode === 'three') return three.down(ev); if (S.step === 'busy' || !S.photo) return; const p = spot(ev); if (S.step !== 'idle') return; if (rub) drag = { rub: [p], way: flat() ? 'wall' : rub };
  else if (marks && S.size && look !== 'macro') { const k = SIDES.map(k => [k, apart(S.box[k], p)]).sort((a, b) => a[1] - b[1])[0]; if (k[1] < 30) drag = { side: k[0], from: p, was: S.box[k[0]] }; } if (!drag) return; try { view.setPointerCapture(ev.pointerId); } catch {} ev.preventDefault();
});
view.addEventListener('pointermove', ev => {
  if (!drag) return; const p = spot(ev); if (drag.rub) { const a = drag.rub[drag.rub.length - 1]; if (!drag.on && apart(drag.rub[0], p) < 9) return; if (!drag.on) { drag.on = true; if (drag.way === 'cut') note(); } drag.rub.push(p); if (drag.way !== 'cut') return paint(); const g = S.cut.getContext('2d'); g.globalCompositeOperation = 'destination-out'; g.lineCap = 'round'; g.lineWidth = 26 / at.s; g.beginPath(); g.moveTo(...a); g.lineTo(...p); g.stroke(); g.globalCompositeOperation = 'source-over'; paint(); return; }
  const q = [drag.was[0] + p[0] - drag.from[0], drag.was[1] + p[1] - drag.from[1]]; S.moved = { ...S.moved, [drag.side]: q }; S.box[drag.side] = q; S.size = P.size(S.box, S.pose); numbers(); magnify(q); paint();
});
const note = () => { S.undo.push([S.alpha.slice(), S.kept.slice()]); if (S.undo.length > 12) S.undo.shift(); }, undone = () => { [S.alpha, S.kept] = S.undo.pop(); };
function redo() { P.dropCrumbs(S.G, S.alpha, S.kept); measure(); layer(); show(); }
view.addEventListener('pointerup', () => {
  const d = drag; drag = null; $('loupe').hidden = true; if (!d) return; if (!d.rub) return paint();
  if (d.way === 'wall') { S.wall.push({ p: d.rub, r: 15 / at.s }); P.wipe(S.photo, S.shot, S.wall); return show(); }
  const { w, h, k } = S.G, a = S.alpha; if (d.way === 'back') { note(); P.bringBack(S.G, a, d.rub.map(p => p.map(v => v / k)), 15 / at.s / k, S.kept); measure(); layer(); return show(); }
  if (d.on) { const r = 13 / at.s / k; for (let i = 1; i < d.rub.length; i++) { const p = d.rub[i - 1].map(v => v / k), q = d.rub[i].map(v => v / k), L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1e-6; for (let y = Math.max(0, Math.min(p[1], q[1]) - r | 0); y < Math.min(h, Math.max(p[1], q[1]) + r + 1); y++) for (let x = Math.max(0, Math.min(p[0], q[0]) - r | 0); x < Math.min(w, Math.max(p[0], q[0]) + r + 1); x++) { const t = Math.max(0, Math.min(1, ((x + .5 - p[0]) * (q[0] - p[0]) + (y + .5 - p[1]) * (q[1] - p[1])) / L / L)); if (Math.hypot(x + .5 - p[0] - t * (q[0] - p[0]), y + .5 - p[1] - t * (q[1] - p[1])) < r) a[y * w + x] = S.kept[y * w + x] = 0; } } return redo(); }
  const hit = P.wand(S.G, a, d.rub[0][0] / k, d.rub[0][1] / k); if (!hit) return say('這塊跟花連在一起', '用手指把它塗掉'); note(); for (let i = 0; i < a.length; i++) if (hit[i]) a[i] = S.kept[i] = 0; redo();
});
view.addEventListener('pointercancel', () => { const d = drag; drag = null; $('loupe').hidden = true; if (d?.on && d.way === 'cut') { undone(); layer(); } paint(); });
$('undo').onclick = () => { if (flat()) { S.wall?.pop(); P.wipe(S.photo, S.shot, S.wall); return show(); } if (!S.undo?.length) return; undone(); measure(); layer(); show(); };
function magnify(p) { const l = $('loupe'), g = l.getContext('2d'), z = Math.max(at.s * 2.2, .7) * 2, left = to(at, p)[0] > box()[0] / 2; l.hidden = false; l.style.left = left ? '10px' : 'auto'; l.style.right = left ? 'auto' : '10px'; g.fillStyle = '#0b2a21'; g.fillRect(0, 0, 232, 232); g.drawImage(S.photo, 116 - p[0] * z, 116 - p[1] * z, S.photo.width * z, S.photo.height * z); for (const [c, w] of [['#fff', 3], ['#e0157d', 1.4]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(116, 92); g.lineTo(116, 140); g.moveTo(92, 116); g.lineTo(140, 116); g.stroke(); } }

/* ---------- 存照片：iPhone 放大讓人長按，會進「照片」；其他的直接下載 ---------- */
let dl = null; self.claude?.use?.('downloads').then(d => { dl = d; }).catch(() => {}); const ios = () => /iPhone|iPad/.test(navigator.userAgent) || /Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
function picture(kind = flat() ? 'photo' : look) {
  const on = marks && S.size && kind !== 'macro', [x, y, w, h] = kind === 'photo' ? S.crop : scene(kind).see, s = kind === 'photo' ? 1 : scene(kind).canvas.width / w, u = Math.max(w, h * .8) * s / 400, o = document.createElement('canvas'); o.width = Math.round(w * s); o.height = Math.round(h * s); draw(o.getContext('2d'), o.width, o.height, { s, x: -x * s, y: -y * s }, kind, on, u);
  const t = new Date(), two = v => String(v).padStart(2, '0'); return { canvas: o, name: `${SHOTS.find(q => q[0] === kind)[1]}${S.size ? `_高${cm(S.size.h)}寬${cm(S.size.w)}` : ''}_${two(t.getMonth() + 1)}${two(t.getDate())}-${two(t.getHours())}${two(t.getMinutes())}.jpg` };
}
const pack = p => ({ name: p.name, canvas: p.canvas, url: p.canvas.toDataURL('image/jpeg', .93) }), others = () => S.mode !== 'pot' || !S.cut ? [] : SHOTS.map(q => q[0]).filter(k => k !== (flat() ? 'photo' : look) && (k !== 'macro' || S.rank.length));
// 轉傳：手機肯讓網頁叫出分享選單，就直接叫（按一下選 LINE）；不肯，就先幫忙複製好，到 LINE 貼上
const bytes = o => Uint8Array.from(atob(o.url.split(',')[1]), c => c.charCodeAt(0)), asFile = o => new File([bytes(o)], o.name, { type: 'image/jpeg' }), canShare = () => { try { return !!navigator.canShare?.({ files: [new File(['x'], 'x.jpg', { type: 'image/jpeg' })] }); } catch { return false; } };
// 照片當場包好再複製：toBlob 要等瀏覽器有空才做，畫面不動時會拖好幾秒
const copy = o => { try { return navigator.clipboard.write([new ClipboardItem({ 'image/png': new Blob([bytes({ url: o.canvas.toDataURL('image/png') })], { type: 'image/png' }) })]).then(() => true, () => false); } catch { return Promise.resolve(false); } };
async function send(list) {
  if (canShare()) try { await navigator.share({ files: list.map(asFile) }); return; } catch (e) { if (e?.name === 'AbortError') return; }
  // iPhone 的 Claude App：把檔案交出去，它會問一聲，按下去就是手機的分享選單，裡面有 LINE。Safari 開的不會，那邊走複製
  if (ios() && / Claude\//.test(navigator.userAgent) && dl) try { await dl.save({ filename: list[0].name, data: new Blob([bytes(list[0])], { type: 'image/jpeg' }) }); return; } catch (e) { if (e?.code === 'declined' || e?.code === 'rate_limited') return; }
  sheet(list, copy(list[0]));
}
$('save').onclick = () => send([pack(S.mode === 'three' ? three.picture() : picture())]);
$('all').onclick = () => send([pack(picture()), ...others().map(k => pack(picture(k)))]);
const words = (a, b) => { $('out-title').textContent = a; $('out-how').textContent = b; }, told = ok => ok ? words('複製好了，到 LINE 貼上就傳出去', '打開聊天室，在打字的格子長按，選「貼上」') : matchMedia('(pointer: coarse)').matches ? words('長按照片，選「分享」就能傳', '選 LINE，再選要傳給誰') : words('照片在這裡', '按「複製這張」，再到 LINE 貼上');
let round = 0;
export async function sheet(list, copied) {
  const box = $('out-all'), me = S, my = ++round; box.replaceChildren(); const put = o => { const d = document.createElement('div'), i = new Image(), row = document.createElement('div'), c = document.createElement('button'); i.alt = o.name; i.src = o.url; row.className = 'row even'; c.textContent = '複製這張'; c.onclick = async () => { const ok = await copy(o); told(ok); if (ok) { c.textContent = '複製好了'; setTimeout(() => { c.textContent = '複製這張'; }, 2500); } }; row.append(c); if (!ios()) { const k = document.createElement('button'); k.className = 'keep'; k.textContent = '存起來'; k.onclick = async () => { if (await store(o)) { k.textContent = '存好了'; setTimeout(() => { k.textContent = '存起來'; }, 2500); } }; row.append(k); } d.append(i, row); box.append(d); };
  list.forEach(put); if (copied) words('正在複製…', ''); else told(false); if (!$('out').open) $('out').showModal(); $('out').scrollTop = 0; if (copied) copied.then(ok => my === round && told(ok)); if (list.length > 1 || S.mode !== 'pot') return; for (const k of others()) { await breathe(); if (me !== S || my !== round || !$('out').open) return; put(pack(picture(k))); }
}
async function store(o) { const data = new Blob([bytes(o)], { type: 'image/jpeg' }); if (dl) try { await dl.save({ filename: o.name, data }); return true; } catch { return false; } const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = o.name; a.click(); return true; }
$('out-close').onclick = () => $('out').close();

/* ---------- 開頭 ---------- */
$('one').onclick = fetchIt;
$('one').onchange = ev => { const f = ev.target.files[0]; ev.target.value = ''; open(f); };
$('home').onclick = () => mode('start');
new ResizeObserver(() => { if (S.mode === 'start') return; if (S.see) fit(...S.see); paint(); }).observe(stage);
if (keep.get('busy', 0)) { keep.set('busy', 0); $('warn').hidden = false; $('warn').textContent = '上次做到一半停掉了。再停一次的話，先把手機上其他 App 關掉再試。'; }
export { S as state, at, P };                                    // 給 three.js 和測試用
