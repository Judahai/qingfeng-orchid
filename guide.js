// 一步一步流程頁：一次只顯示一步；沒有 JavaScript 時整頁照順序往下讀
(function () {
  const all = [...document.querySelectorAll('.guide-step')];
  document.body.classList.add('guide-on');
  function show(focus) {
    const now = all.find(s => '#' + s.id === location.hash) || all[0];
    all.forEach(s => { s.hidden = s !== now; });
    if (focus) {
      document.querySelector('.guide').scrollIntoView();
      now.querySelector('h1, h2').focus({ preventScroll: true });
    }
  }
  window.addEventListener('hashchange', () => show(true));
  show(false);

  const zh = t => t.getFullYear() + ' 年 ' + (t.getMonth() + 1) + ' 月 ' + t.getDate() + ' 日';

  // 告別式流程：由過世日期推算期限，只在這支手機上計算
  const died = document.getElementById('died');
  if (died) {
    document.querySelector('.guide-date').hidden = false;
    died.addEventListener('input', e => {
      const [y, m, d] = e.target.value.split('-').map(Number);
      document.querySelectorAll('.guide-dl b').forEach(b => {
        if (!y || y < 1900) { b.textContent = ''; return; }
        let t;
        if (b.dataset.days) t = new Date(y, m - 1, d + Number(b.dataset.days) - 1);
        else {
          const end = m - 1 + Number(b.dataset.months);
          t = new Date(y, end, Math.min(d, new Date(y, end + 1, 0).getDate()) - 1);
        }
        b.textContent = '最晚 ' + zh(t);
      });
    });
  }

  // 喜事流程：廟會的下一次國曆日期（事先核對好的對照表，不靠手機的農曆換算）
  const table = document.getElementById('lunar-dates');
  if (table) {
    const dates = JSON.parse(table.textContent);
    const now = new Date();
    const today = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
    document.querySelectorAll('[data-lunar]').forEach(b => {
      const next = (dates[b.dataset.lunar] || []).find(d => d >= today);
      if (next) b.textContent = '下一次：國曆 ' + zh(new Date(...next.split('-').map((n, k) => k === 1 ? n - 1 : Number(n))));
    });
  }
})();
