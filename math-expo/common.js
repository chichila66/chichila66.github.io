/* 共用：畫布縮放、數學符號背景、圖片放大、閒置回首頁 */
(function () {
  function fit() {
    const vp = document.getElementById('viewport'), st = document.getElementById('stage');
    if (!vp || !st) return;
    st.style.transform = `scale(${Math.min(vp.clientWidth / 1600, vp.clientHeight / 900)})`;
  }
  window.addEventListener('resize', fit);
  document.addEventListener('DOMContentLoaded', fit);
  fit();

  // 淡淡的數學符號
  window.addSymbols = function (el, n = 18) {
    const sy = ['π', '√2', 'Σ', '∞', 'x²', '△', '÷', '≈', '%', 'θ', 'a²+b²=c²', '∠', '½', 'y=ax+b', '≠', '±', '∫', '3.14'];
    const box = document.createElement('div'); box.className = 'symbols';
    let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < n; i++) {
      const s = document.createElement('span');
      s.textContent = sy[i % sy.length];
      s.style.left = (rnd() * 96) + '%'; s.style.top = (rnd() * 92) + '%';
      s.style.fontSize = (28 + rnd() * 46) + 'px';
      s.style.transform = `rotate(${(rnd() - .5) * 40}deg)`;
      box.appendChild(s);
    }
    el.prepend(box);
  };

  // 圖片放大（可左右切換）
  window.lightbox = function (list, idx) {
    let i = idx;
    const m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = `<img><div class="cap"></div><button class="close">✕</button>` +
      (list.length > 1 ? `<button class="nav-btn prev">◀</button><button class="nav-btn next">▶</button>` : '');
    const img = m.querySelector('img'), cap = m.querySelector('.cap');
    const show = () => { img.src = list[i].src; cap.textContent = list[i].cap || ''; };
    const close = () => { m.remove(); document.removeEventListener('keydown', key); };
    const key = e => { if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); };
    const go = d => { i = (i + d + list.length) % list.length; show(); };
    m.onclick = e => { if (e.target === m) close(); };
    m.querySelector('.close').onclick = close;
    if (list.length > 1) { m.querySelector('.prev').onclick = () => go(-1); m.querySelector('.next').onclick = () => go(1); }
    document.addEventListener('keydown', key);
    document.body.appendChild(m); show();
  };

  // 閒置 3 分鐘回首頁（展場用）
  const home = document.body.dataset.home;
  if (home) {
    let t; const reset = () => { clearTimeout(t); t = setTimeout(() => location.href = home, 180000); };
    ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(e => window.addEventListener(e, reset, { passive: true }));
    reset();
  }
})();
