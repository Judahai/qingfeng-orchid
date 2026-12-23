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
