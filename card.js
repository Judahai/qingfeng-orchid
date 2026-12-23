/* 輓聯／賀詞卡片：產生器與訂花頁共用同一個版模。畫面預覽、存圖、傳給家人都是同一張。 */
(function () {
    const W = 1080, H = 1620;
    const SERIF = '"Noto Serif TC", "Songti TC", "PMingLiU", serif';
    const SANS = '"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
    const THEMES = {
        // 告別式：米白紙、墨黑字，不用紅色
        funeral: { paper: ['#fdfbf5', '#f3eee1'], ink: '#1d1815', line: 'rgba(90,86,80,.6)', bloom: 'rgba(96,90,82,.42)', fill: 'rgba(255,255,255,.75)', heart: 'rgba(112,104,92,.5)', back: '#e9e2d3', note: '#5c5248' },
        // 喜事：正紅紙、燙金字
        joy: { paper: ['#c01f2a', '#97121d'], gold: ['#fbeab8', '#e3b657', '#f7dd99'], ink: '#f3d590', line: 'rgba(240,205,125,.85)', bloom: 'rgba(245,212,135,.5)', fill: 'rgba(150,14,26,.55)', heart: 'rgba(250,224,155,.75)', back: '#f4ead8', note: '#6d1527' }
    };
    const base = {};

    // ---------- 蝴蝶蘭線描 ----------
    function petal(c, a, len, wid, t) {
        c.save(); c.rotate(a); c.beginPath(); c.moveTo(0, 0);
        c.bezierCurveTo(wid * .75, -len * .18, wid, -len * .82, 0, -len);
        c.bezierCurveTo(-wid, -len * .82, -wid * .75, -len * .18, 0, 0);
        c.fillStyle = t.fill; c.fill(); c.stroke();
        c.save(); c.globalAlpha *= .5; c.lineWidth *= .6;
        for (const k of [-.36, 0, .36]) { c.beginPath(); c.moveTo(0, -len * .2); c.quadraticCurveTo(wid * k * .9, -len * .5, wid * k, -len * .82); c.stroke(); }
        c.restore(); c.restore();
    }
    function bloom(c, x, y, s, r, squeeze, t) {
        c.save(); c.translate(x, y); c.rotate(r); c.scale(squeeze, 1);
        c.strokeStyle = t.bloom; c.lineWidth = 2.6; c.lineJoin = 'round';
        petal(c, 0, s * .98, s * .5, t); petal(c, 2.45, s * .94, s * .47, t); petal(c, -2.45, s * .94, s * .47, t);
        petal(c, 1.36, s * 1.08, s * .92, t); petal(c, -1.36, s * 1.08, s * .92, t);
        c.strokeStyle = t.heart; c.fillStyle = t.fill; c.lineWidth = 2.8;
        for (const d of [1, -1]) { c.beginPath(); c.moveTo(0, s * .06); c.bezierCurveTo(d * s * .16, -s * .06, d * s * .3, s * .06, d * s * .17, s * .22); c.quadraticCurveTo(d * s * .08, s * .2, 0, s * .06); c.fill(); c.stroke(); }
        c.beginPath(); c.moveTo(0, s * .08); c.bezierCurveTo(s * .15, s * .2, s * .1, s * .38, 0, s * .46); c.bezierCurveTo(-s * .1, s * .38, -s * .15, s * .2, 0, s * .08); c.fill(); c.stroke();
        c.beginPath(); c.arc(0, -s * .02, s * .075, 0, 7); c.fillStyle = t.heart; c.fill();
        c.restore();
    }
    function bud(c, x, y, s, r, t) {
        c.save(); c.translate(x, y); c.rotate(r); c.strokeStyle = t.bloom; c.fillStyle = t.fill; c.lineWidth = 2.4;
        c.beginPath(); c.moveTo(0, -s); c.bezierCurveTo(s * .8, -s * .7, s * .75, s * .6, 0, s * .8); c.bezierCurveTo(-s * .75, s * .6, -s * .8, -s * .7, 0, -s); c.fill(); c.stroke();
        c.beginPath(); c.moveTo(0, -s); c.quadraticCurveTo(s * .28, 0, 0, s * .8); c.stroke(); c.restore();
    }
    function spray(c, t) {
        const P = [[62, 70], [250, 60], [470, 190], [300, 640]]; // 花梗：左上垂下
        const at = u => { const v = 1 - u; return [0, 1].map(i => v * v * v * P[0][i] + 3 * v * v * u * P[1][i] + 3 * v * u * u * P[2][i] + u * u * u * P[3][i]); };
        c.strokeStyle = t.bloom; c.lineWidth = 5; c.lineCap = 'round';
        c.beginPath(); c.moveTo(...P[0]); c.bezierCurveTo(...P[1], ...P[2], ...P[3]); c.stroke();
        [[.78, 44, 6, 13, .3], [.88, -36, 12, 11, .1], [.965, 26, 22, 9, .15]].forEach(([u, dx, dy, s, r]) => {
            const [x, y] = at(u); c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + dx * .6, y, x + dx, y + dy); c.stroke(); bud(c, x + dx, y + dy + s, s * 1.7, r, t);
        });
        [[.24, -46, 74, 66, -.35, .94], [.4, 62, 26, 74, .3, .96], [.5, -84, 62, 76, -.18, 1], [.64, -52, 84, 58, -.1, .9]].forEach(([u, dx, dy, s, r, q]) => {
            const [x, y] = at(u); c.strokeStyle = t.bloom; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + dx * .3, y + dy * .7, x + dx, y + dy); c.stroke(); bloom(c, x + dx, y + dy, s, r, q, t);
        });
    }

    function frame(c, t) {
        c.strokeStyle = t.line;
        const box = (m, n, w) => { // 內凹角外框
            const a = m, b = W - m, d = H - m; c.lineWidth = w; c.beginPath();
            c.moveTo(a + n, a); c.lineTo(b - n, a); c.arc(b, a, n, Math.PI, Math.PI / 2, true);
            c.lineTo(b, d - n); c.arc(b, d, n, -Math.PI / 2, Math.PI, true);
            c.lineTo(a + n, d); c.arc(a, d, n, 0, -Math.PI / 2, true);
            c.lineTo(a, a + n); c.arc(a, a, n, Math.PI / 2, 0, true); c.stroke();
        };
        box(44, 34, 5); box(60, 30, 1.8);
    }

    function background(theme) {
        if (base[theme]) return base[theme];
        const t = THEMES[theme], cv = document.createElement('canvas'); cv.width = W; cv.height = H;
        const c = cv.getContext('2d'), g = c.createRadialGradient(W / 2, H * .42, 80, W / 2, H * .5, H * .72);
        g.addColorStop(0, t.paper[0]); g.addColorStop(1, t.paper[1]); c.fillStyle = g; c.fillRect(0, 0, W, H);
        let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647; // 固定紙紋，每次都一樣
        for (let i = 0; i < 520; i++) {
            const x = rnd() * W, y = rnd() * H, a = rnd() * 6.3, l = 12 + rnd() * 34;
            c.strokeStyle = theme === 'joy' ? (i % 2 ? 'rgba(255,205,140,.05)' : 'rgba(60,0,8,.07)') : (i % 2 ? 'rgba(255,255,255,.6)' : 'rgba(120,98,66,.07)');
            c.lineWidth = 1 + rnd(); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l, y + Math.sin(a) * l, x + Math.cos(a + .7) * l * 1.6, y + Math.sin(a + .7) * l * 1.6); c.stroke();
        }
        frame(c, t);
        const plain = document.createElement('canvas'); plain.width = W; plain.height = H; plain.getContext('2d').drawImage(cv, 0, 0); base[theme + '-plain'] = plain;
        c.translate(12, 12); c.scale(.84, .84); spray(c, t);
        return base[theme] = cv;
    }

    // ---------- 直書 ----------
    const TURN = { '（': '︵', '）': '︶', '(': '︵', ')': '︶', '「': '﹁', '」': '﹂', '－': '︱', '-': '︱', '—': '︱', '～': '︴' };
    // 切成一格一格：中文一字一格，英文字串轉 90 度，兩碼以內數字並排，空白留半格
    function cells(text) {
        return (String(text).trim().match(/[A-Za-z0-9&.'’]+(?: (?=[A-Za-z0-9&])[A-Za-z0-9&.'’]+)*|\s+|./gu) || []).map(s =>
            /^\s+$/.test(s) ? { gap: 1 } : /^[A-Za-z0-9&]/.test(s) && s.length > 2 ? { turn: s } : { ch: TURN[s] || s });
    }
    const PITCH = 1.14, GAP = .5;
    function measure(c, list, size, weight) {
        c.font = `${weight} ${size}px ${SERIF}`;
        return list.reduce((h, k) => h + (k.gap ? size * GAP : k.turn ? c.measureText(k.turn).width + size * .24 : size * PITCH), 0);
    }
    function column(c, text, x, top, bottom, size, min, weight, align) {
        const list = cells(text); if (!list.length) return;
        while (size > min && measure(c, list, size, weight) > bottom - top) size -= 2;
        const h = Math.min(measure(c, list, size, weight), bottom - top), squeeze = Math.min(1, (bottom - top) / measure(c, list, size, weight));
        let y = align === 'top' ? top : align === 'bottom' ? bottom - h : (top + bottom - h) / 2;
        c.font = `${weight} ${size}px ${SERIF}`; c.textAlign = 'center'; c.textBaseline = 'middle';
        for (const k of list) {
            const step = (k.gap ? size * GAP : k.turn ? c.measureText(k.turn).width + size * .24 : size * PITCH) * squeeze;
            if (k.turn) { c.save(); c.translate(x, y + step / 2); c.rotate(Math.PI / 2); c.fillText(k.turn, 0, 0, step); c.restore(); }
            else if (k.ch) c.fillText(k.ch, x, y + step / 2, size * 1.25);
            y += step;
        }
    }

    function paint(cv, d) {
        const theme = d.theme === 'funeral' ? 'funeral' : 'joy', t = THEMES[theme], c = cv.getContext('2d');
        if (cv.width !== W) { cv.width = W; cv.height = H; }
        // 落款太長會碰到左上的蘭花，就用沒有花的底
        const full = background(theme), long = H - 140 - measure(c, cells(d.bottom), 74, 700) < 640;
        c.drawImage(long ? base[theme + '-plain'] : full, 0, 0);
        let ink = t.ink;
        if (t.gold) { ink = c.createLinearGradient(0, 150, W * .35, H - 150); [0, .45, 1].forEach((s, i) => ink.addColorStop(s, t.gold[i])); }
        c.fillStyle = ink;
        if (theme === 'joy') { c.shadowColor = 'rgba(60,0,6,.45)'; c.shadowBlur = 5; c.shadowOffsetY = 3; }
        const n = [...d.middle].length;
        column(c, d.middle, W / 2, 190, H - 190, n <= 4 ? 262 : 210, 96, 900, 'center');
        column(c, d.top, W - 172, 140, H - 150, 82, 44, 700, 'top');
        column(c, d.bottom, 172, 140, H - 140, 74, 40, 700, 'bottom');
        c.shadowColor = 'transparent';
    }
    const fonts = list => Promise.all(list.map(([f, text]) => document.fonts.load(f, text))).catch(() => { });
    const atMost = (ms, p) => Promise.race([p, new Promise(r => setTimeout(r, ms))]); // 網路慢時不讓客人一直等
    const load = d => fonts([['900 80px "Noto Serif TC"', d.middle], ['700 80px "Noto Serif TC"', d.top + d.bottom]]);

    let turn = 0;
    // 先畫一次，字型到了再畫一次；打字很快時只畫最後一次
    function render(cv, d) {
        const id = cv._qf = ++turn; cv.qfData = d;
        cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', `卡片預覽。上款：${d.top}。中款：${d.middle}。下款：${d.bottom}`);
        paint(cv, d); load(d).then(() => { if (cv._qf === id) paint(cv, d); });
    }

    // ---------- 圖片 ----------
    const round = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
    async function image(d, forFamily) {
        const words = d.top + d.middle + d.bottom;
        await atMost(2500, Promise.all([load(d), fonts([['700 40px "Noto Serif TC"', '請幫我看名字和稱謂對不對'], ['700 40px "Noto Sans TC"', words], ['500 40px "Noto Sans TC"', '上中下款慶豐蘭園chingfeng.tw']])]));
        const t = THEMES[d.theme === 'funeral' ? 'funeral' : 'joy'], card = document.createElement('canvas'); paint(card, d);
        const cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = 1080;
        const w = forFamily ? 720 : 940, h = w * 1.5, y = forFamily ? 190 : 70;
        cv.height = forFamily ? y + h + 470 : y + h + 110;
        c.fillStyle = t.back; c.fillRect(0, 0, cv.width, cv.height);
        c.textBaseline = 'middle'; c.textAlign = 'center';
        if (forFamily) { c.fillStyle = t.note; c.font = `700 54px ${SERIF}`; c.fillText('請幫我看名字和稱謂對不對', 540, 100, 980); }
        c.save(); c.shadowColor = 'rgba(40,24,14,.3)'; c.shadowBlur = 40; c.shadowOffsetY = 18; c.drawImage(card, (1080 - w) / 2, y, w, h); c.restore();
        if (forFamily) { // 橫排大字，長輩不用看直書也能核對
            const by = y + h + 56; c.fillStyle = '#fff'; round(c, 60, by, 960, 300, 14); c.fill();
            [['上款', d.top], ['中款', d.middle], ['下款', d.bottom]].forEach(([k, v], i) => {
                const ly = by + 58 + i * 92; c.textAlign = 'left';
                c.fillStyle = t.note; c.font = `500 34px ${SANS}`; c.fillText(k, 104, ly);
                let s = 50; do { c.font = `700 ${s}px ${SANS}`; s -= 2; } while (s > 26 && c.measureText(v).width > 760);
                c.fillStyle = '#1d1815'; c.fillText(v, 210, ly, 780);
            });
        }
        c.textAlign = 'center'; c.fillStyle = t.note; c.font = `500 30px ${SANS}`; c.fillText('慶豐蘭園　chingfeng.tw', 540, cv.height - 52);
        return new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error('toBlob')), 'image/jpeg', .93));
    }
    function show(blob) {
        const url = URL.createObjectURL(blob), box = document.createElement('dialog'); box.className = 'qf-card-dialog';
        box.innerHTML = '<img alt="做好的卡片"><p>長按圖片可以存到手機照片</p><button type="button">關閉</button>';
        box.querySelector('img').src = url; box.querySelector('button').onclick = () => box.close();
        box.onclick = e => { if (e.target === box) box.close(); };
        box.onclose = () => { URL.revokeObjectURL(url); box.remove(); };
        document.body.append(box); box.showModal();
    }
    async function busy(btn, fn) {
        const was = btn.textContent; btn.disabled = true; btn.textContent = '圖片準備中…';
        try { await fn(); } catch (e) { console.error(e); alert('圖片沒有做出來，請再按一次'); } finally { btn.disabled = false; btn.textContent = was; }
    }
    const save = (btn, cv) => busy(btn, async () => { window.qfTrack?.('card_image'); show(await image(cv.qfData)); });
    const share = (btn, cv) => busy(btn, async () => {
        window.qfTrack?.('card_share');
        const blob = await image(cv.qfData, true), file = new File([blob], '卡片請幫我確認.jpg', { type: 'image/jpeg' });
        if (navigator.canShare?.({ files: [file] })) {
            try { return await navigator.share({ files: [file], text: '請幫我看這張卡片的名字和稱謂對不對' }); } catch (e) { if (e.name === 'AbortError') return; }
        }
        show(blob);
    });

    const style = document.createElement('style');
    style.textContent = `
        .qf-card { display: block; width: 100%; max-width: 340px; height: auto; aspect-ratio: 2 / 3; margin: 0 auto; box-shadow: 0 18px 40px rgba(40, 24, 14, .24); }
        .qf-card-dialog { margin: auto; border: 0; padding: 16px; background: #fff; border-radius: 6px; text-align: center; max-width: min(92vw, 480px); color: #1f1613; }
        .qf-card-dialog::backdrop { background: rgba(31, 22, 19, .8); }
        .qf-card-dialog img { max-width: 100%; max-height: 70dvh; display: block; margin: 0 auto; }
        .qf-card-dialog p { margin: 12px 0; font-size: 1rem; }
        .qf-card-dialog button { font: inherit; font-weight: 700; padding: 11px 32px; border-radius: 50px; border: 1px solid #3a2a24; background: #fff; color: #3a2a24; cursor: pointer; }`;
    document.head.append(style);
    window.QFCard = { render, save, share, image };
})();
