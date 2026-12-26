// 去背模型在背景執行，畫面不會卡住。第一次下載後存在這支手機裡，下次就不用再下載。
import * as ort from './lib/ort.wasm.min.mjs';
const FILES = [['lib/ort-wasm-simd-threaded.wasm', 11246032, false], ['lib/orchid-1.txt', 17088237, true], ['lib/orchid-2.txt', 17088237, true], ['lib/orchid-3.txt', 17088243, true]], KEY = 'cut-model-70fa5323', ALL = FILES.reduce((s, f) => s + f[1], 0);
const T = new Uint8Array(256).fill(64); 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'.split('').forEach((c, i) => { T[c.charCodeAt(0)] = i; });
let got = 0; const store = (mode, run) => new Promise((ok, no) => { const q = indexedDB.open('flower-camera', 1); q.onupgradeneeded = () => q.result.createObjectStore('files'); q.onerror = () => no(q.error); q.onsuccess = () => { const t = q.result.transaction('files', mode), r = run(t.objectStore('files')); t.oncomplete = () => { q.result.close(); ok(r.result); }; t.onerror = t.onabort = () => { q.result.close(); no(t.error); }; }; });
async function pull([url, size, text]) {
  const r = await fetch(url); if (!r.ok) throw Error(url + ' ' + r.status); const o = new Uint8Array(size), rd = r.body.getReader(); let n = 0, acc = 0, bits = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; const from = n; if (text) { for (let i = 0; i < value.length; i++) { const v = T[value[i]]; if (v === 64) continue; acc = (acc << 6 | v) & 0xFFFF; bits += 6; if (bits >= 8) { bits -= 8; o[n++] = acc >> bits & 255; } } } else { o.set(value, n); n += value.length; } got += n - from; postMessage({ got: got / ALL }); }
  if (n !== size) throw Error(`${url} 不完整 ${n}/${size}`); return o;
}
let job = null, fine = false; const load = () => job ||= (async () => {
  let kept = null; try { kept = await store('readonly', s => s.get(KEY)); } catch {}
  if (!kept) { const [wasm, ...p] = await Promise.all(FILES.map(pull)), model = new Uint8Array(p.reduce((s, x) => s + x.length, 0)); let i = 0; for (const x of p) { model.set(x, i); i += x.length; } kept = { wasm: wasm.buffer, model: model.buffer }; try { await store('readwrite', s => { s.getAllKeys().onsuccess = e => { for (const k of e.target.result) if (k !== KEY) s.delete(k); }; return s.put(kept, KEY); }); } catch {} }      // 舊版的模型順便清掉，不佔手機空間
  postMessage({ got: 1 }); ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = kept.wasm; ort.env.wasm.wasmPaths = { mjs: new URL('lib/ort-wasm-simd-threaded.mjs', import.meta.url).href };
  const s = await ort.InferenceSession.create(new Uint8Array(kept.model), { executionProviders: ['wasm'], graphOptimizationLevel: 'all' }); fine = true; postMessage({ ready: true }); return s;
})(); const oops = e => postMessage({ error: String(e?.message || e), net: !fine }), start = () => load().catch(oops);
store('readonly', s => s.count(KEY)).then(n => n && start()).catch(() => {});      // 這支手機已經有了就先準備好；沒有就等人按拍照才下載
onmessage = async ({ data: { id, rgba, go } }) => { if (go) return void start();      // rgba：768×768，回傳每一格「是不是這盆花」0～1
  try { const s = await load(), d = new Uint8Array(rgba), N = 768 * 768, x = new Float32Array(3 * N); for (let i = 0; i < N; i++) { x[i] = d[i * 4]; x[N + i] = d[i * 4 + 1]; x[2 * N + i] = d[i * 4 + 2]; }
    const r = await s.run({ x: new ort.Tensor('float32', x, [1, 3, 768, 768]) }), m = Float32Array.from(r.a.data); r.a.dispose?.(); postMessage({ id, matte: m.buffer }, [m.buffer]);
  } catch (e) { oops(e); }
};
