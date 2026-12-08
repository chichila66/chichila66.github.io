/* ===== 共用 ===== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const CUBE = cubeCells(3);
const FULL_SOL = solveShape(CUBE, IDS);

function confetti() {
  const box = $('#confetti'), cols = Object.values(PIECES).map(p => p.color).concat(['#6cc8a0', '#4a58a6']);
  for (let i = 0; i < 90; i++) {
    const c = el('i');
    c.style.left = Math.random() * 100 + 'vw';
    c.style.background = cols[i % cols.length];
    c.style.animationDuration = 1.8 + Math.random() * 1.8 + 's';
    c.style.animationDelay = Math.random() * .6 + 's';
    c.style.borderRadius = Math.random() < .5 ? '50%' : '2px';
    box.appendChild(c);
    setTimeout(() => c.remove(), 4500);
  }
}

/* 彈出視窗 */
const modal = $('#modal'), modalBody = $('#modalBody');
function openModal(node) { modalBody.innerHTML = ''; modalBody.appendChild(node); modal.classList.remove('hidden'); }
function closeModal() { modal.classList.add('hidden'); modalBody.innerHTML = ''; }
$('#modalClose').onclick = closeModal;
modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
function showImage(src) { const i = el('img'); i.src = src; openModal(i); }
function showPiece(id) {
  const w = el('div'), cv = el('canvas'); w.appendChild(cv);
  w.appendChild(el('div', 'cap', `${id} 號積木（${PIECES[id].n} 個小方塊）　👆 拖曳轉動`));
  openModal(w);
  const b = boundsOf(PIECES[id].cells);
  const v = new Viewer(cv, { center: b.center, radius: 2.1, spin: 0.01 });
  v.set(pieceCubes(id, PIECES[id].cells));
}

/* ===== 導覽列標示目前區塊 ===== */
const navLinks = $$('.topnav a');
const PAGES = $$('section.slide').map(s => s.id);
const TITLES = { cover: '首頁', what: '是甚麼？', origin: '怎麼來的？', why: '為什麼是這七塊？', quiz: '闖關挑戰', more: '還能拼什麼？' };
/* 每頁下方加上「上一頁／下一頁」 */
PAGES.forEach((id, i) => {
  const bar = el('div', 'pager');
  bar.innerHTML = (i > 0 ? `<a class="btn ghost" href="#${PAGES[i-1]}">◀ 上一頁：${TITLES[PAGES[i-1]]}</a>` : '<span></span>') +
                  (i < PAGES.length - 1 ? `<a class="btn" href="#${PAGES[i+1]}">下一頁：${TITLES[PAGES[i+1]]} ▶</a>` : `<a class="btn" href="#cover">回首頁 ⌂</a>`);
  document.getElementById(id).appendChild(bar);
});
function showPage(id) {
  if (!PAGES.includes(id)) id = 'cover';
  $$('section.slide').forEach(s => s.classList.toggle('current', s.id === id));
  navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + id && !a.classList.contains('brand') && !a.classList.contains('homebtn')));
  window.scrollTo(0, 0);
}
/* 依螢幕大小等比例縮放 1600×900 畫布，整頁一次看完不必捲動 */
function fitStage() {
  const vp = $('#viewport'), s = Math.min(vp.clientWidth / 1600, vp.clientHeight / 900);
  $('#stage').style.transform = `scale(${s})`;
  for (const v of VIEWERS) v._resize();
}
window.addEventListener('resize', fitStage);
fitStage();
window.addEventListener('hashchange', () => { showPage(location.hash.slice(1)); for (const v of VIEWERS) v._resize(); });
showPage(location.hash.slice(1));

/* ===== 封面：會轉動、可拆開的索馬立方 ===== */
(function cover() {
  const v = new Viewer($('#coverCanvas'), { radius: 3.4, spin: 0.006, yaw: -0.7, pitch: 0.55 });
  const parts = FULL_SOL.map(p => {
    const c = [0,1,2].map(i => p.cells.reduce((s, q) => s + q[i] + .5, 0) / p.cells.length - 1.5);
    const m = Math.hypot(...c) || 1;
    return { ...p, dir: c.map(x => x / m) };
  });
  let t = 0, target = 0;
  const build = () => v.set(parts.flatMap(p => p.cells.map(q => ({
    x: q[0] + p.dir[0] * t * 1.4, y: q[1] + p.dir[1] * t * 1.4, z: q[2] + p.dir[2] * t * 1.4,
    b: q, color: PIECES[p.id].color, group: 'p' + p.id }))));
  v.anim = () => { if (Math.abs(t - target) > 1e-3) { t += (target - t) * 0.08; build(); } };
  build();
  $('#explodeBtn').onclick = () => { target = target ? 0 : 1; $('#explodeBtn').textContent = target ? '合起來' : '拆開看看'; };
})();

/* ===== 是甚麼：七塊環繞 ===== */
(function ring() {
  const ring = $('#pieceRing');
  const pos = { 1: [40, 0], 2: [73, 6], 3: [79, 47], 4: [60, 74], 5: [20, 74], 6: [0, 47], 7: [6, 6] };
  const center = el('div', 'center'), cc = el('canvas'); center.appendChild(cc); ring.appendChild(center);
  center.style.cursor = 'grab';
  const cv = new Viewer(cc, { radius: 2.7, spin: 0.008, yaw: -0.6, pitch: 0.55 });
  cv.set(FULL_SOL.flatMap(p => pieceCubes(p.id, p.cells)));
  for (const id of IDS) {
    const d = el('div', 'pc'); const c = el('canvas');
    d.style.left = pos[id][0] + '%'; d.style.top = pos[id][1] + '%';
    d.appendChild(c); d.appendChild(el('div', 'cnt', `<span class="no">${id}號</span> ${PIECES[id].n}個`));
    ring.appendChild(d);
    miniViewer(c, PIECES[id].cells, PIECES[id].color, { minR: 1.7 });
    d.onclick = () => showPiece(id);
  }
})();

/* ===== 為什麼是這七塊 ===== */
(function why() {
  const g = $('#whyGrid');
  const list = [
    { nm: '3 格一直線', cells: [[0,0,0],[1,0,0],[2,0,0]], out: '沒有凹角，淘汰' },
    { nm: '3 格轉彎', id: 1 },
    { nm: '4 格一直線', cells: [[0,0,0],[1,0,0],[2,0,0],[3,0,0]], out: '沒有凹角，淘汰' },
    { nm: '4 格田字', cells: [[0,0,0],[1,0,0],[0,0,1],[1,0,1]], out: '沒有凹角，淘汰' },
    { nm: 'L 形', id: 2 }, { nm: 'T 形', id: 3 }, { nm: 'Z 形', id: 4 },
    { nm: '右旋', id: 5, tag: '和 6 號互為鏡像' }, { nm: '左旋', id: 6, tag: '和 5 號互為鏡像' }, { nm: '三叉', id: 7 },
  ];
  for (const it of list) {
    const card = el('div', 'why-card ' + (it.out ? 'out' : 'keep')), c = el('canvas');
    card.appendChild(c);
    if (it.id) card.appendChild(el('span', 'badge', it.id + '號'));
    card.appendChild(el('div', 'nm', it.nm));
    card.appendChild(el('div', 'tag', it.out || it.tag || '有凹角，保留'));
    g.appendChild(card);
    const cells = it.id ? PIECES[it.id].cells : it.cells;
    miniViewer(c, cells, it.id ? PIECES[it.id].color : '#bdbdbd', { minR: 2.1, spin: 0.007, yaw: -0.6 });
    if (it.id) { card.style.cursor = 'pointer'; card.onclick = () => showPiece(it.id); }
  }
})();

/* ===== 闖關：第 1、2 關 ===== */
const passed = [false, false, false];
function markPass(i) {
  if (passed[i]) return;
  passed[i] = true;
  $('#st' + i).textContent = '✔';
  confetti();
}
function pickButton(id, cls = 'pick') {
  const b = el('button', cls), c = el('canvas');
  b.appendChild(c); b.appendChild(el('div', '', id + '號'));
  b.dataset.id = id;
  setTimeout(() => miniViewer(c, PIECES[id].cells, PIECES[id].color, { minR: 1.7 }), 0);
  return b;
}
function combos(k) {
  const r = [], f = (s, a) => { if (a.length === k) { r.push(a); return; } for (let i = s; i <= 7; i++) f(i + 1, [...a, i]); };
  f(1, []); return r;
}

function makeQuiz(root, cfg) {
  const k = cfg.k, N = cfg.shape.length;
  const answers = combos(k).filter(c => solveShape(cfg.shape, c));
  const card = el('div', 'card');
  card.innerHTML = `
    <div class="quiz-grid">
      <div class="canvas-wrap"><canvas></canvas>
        <div class="view-btns"><button class="btn small layer">🧱 分層看</button></div>
        <div class="stamp">通過</div>
      </div>
      <div>
        <div class="q-head"><span class="qnum">問題 ${cfg.num}</span>${cfg.text}</div>
        <div class="picker-title">點選你認為用到的積木（選 ${k} 塊）：</div>
        <div class="picker"></div>
        <div class="answer-line">答：${Array.from({ length: k }, () => '<span class="slot">&nbsp;</span> 號').join('、')}。</div>
        <div class="row">
          <button class="btn check">對答案</button>
          <button class="btn small clear">清除</button>
          <button class="btn small hint">💡 提示</button>
          <button class="btn small show">👀 看答案</button>
        </div>
        <div class="feedback"></div>
      </div>
    </div>`;
  root.appendChild(card);
  const b = boundsOf(cfg.shape);
  const v = new Viewer($('canvas', card), { center: b.center, radius: b.radius * 1.12, yaw: cfg.yaw, pitch: cfg.pitch });
  const fb = $('.feedback', card), slots = $$('.slot', card), stamp = $('.stamp', card);
  let sel = [], coloring = null, hintLv = 0, layer = 0, layerT = 0;
  const say = (msg, type = 'info') => { fb.className = 'feedback ' + type; fb.innerHTML = msg; };
  const render = () => {
    const colorOf = new Map();
    if (coloring) for (const p of coloring) for (const c of p.cells) colorOf.set(key3(c), p);
    v.set(cfg.shape.map(c => {
      const p = colorOf.get(key3(c));
      return { x: c[0], y: c[1], z: c[2] + c[2] * 0.8 * layerT, b: c, color: p ? PIECES[p.id].color : '#d4d4d4',
               group: (p ? 'p' + p.id : 'g') + (layerT > 0.01 ? 'L' + c[2] : '') };
    }));
  };
  v.anim = () => { if (Math.abs(layerT - layer) > 1e-3) { layerT += (layer - layerT) * 0.1; render(); } };
  render();
  const picker = $('.picker', card);
  const updSlots = () => {
    slots.forEach((s, i) => s.innerHTML = sel[i] ?? '&nbsp;');
    $$('.pick', picker).forEach(p => p.classList.toggle('sel', sel.includes(+p.dataset.id)));
  };
  for (const id of IDS) {
    const btn = pickButton(id);
    btn.onclick = () => {
      if (sel.includes(id)) sel = sel.filter(x => x !== id);
      else if (sel.length < k) sel.push(id);
      else { say(`最多只能選 ${k} 塊喔！先點一下已選的積木取消。`, 'info'); return; }
      updSlots();
    };
    picker.appendChild(btn);
  }
  $('.layer', card).onclick = e => { layer = layer ? 0 : 1; e.target.textContent = layer ? '🧱 合起來' : '🧱 分層看'; };
  $('.clear', card).onclick = () => { sel = []; updSlots(); say(''); fb.className = 'feedback'; };
  $('.hint', card).onclick = () => {
    hintLv++;
    if (hintLv === 1) say(`這個形狀總共有 <b>${N}</b> 個小方塊。1 號有 3 個小方塊，其他每塊都是 4 個。<br>試試「分層看」數一數被擋住的方塊！`);
    else {
      const sol = solveShape(cfg.shape, answers[0]), p = sol[0];
      coloring = [p]; render();
      say(`其中一塊是 <b>${p.id} 號</b>（已經幫你塗上顏色了），另外${k === 2 ? '一' : '兩'}塊是哪個呢？`);
    }
  };
  $('.show', card).onclick = () => {
    coloring = solveShape(cfg.shape, answers[0]); render();
    say(`參考答案：${answers.map(a => '<b>' + a.map(x => x + '號').join('＋') + '</b>').join('、')}（畫面用顏色標出其中一種拼法，可以轉轉看）`, 'info');
  };
  $('.check', card).onclick = () => {
    if (sel.length < k) { say(`要選 ${k} 塊積木喔，目前只選了 ${sel.length} 塊。`, 'no'); return; }
    const total = sel.reduce((s, i) => s + PIECES[i].n, 0);
    if (total !== N) { say(`你選的積木加起來有 ${total} 個小方塊，但這個形狀有 ${N} 個喔！再數數看～`, 'no'); return; }
    const sol = solveShape(cfg.shape, sel);
    if (!sol) { say('這幾塊拼不出這個形狀喔！把形狀轉一轉，從不同角度觀察再試試看～', 'no'); return; }
    coloring = sol; render();
    stamp.classList.add('on');
    const others = answers.filter(a => a.join() !== [...sel].sort().join());
    say(`🎉 答對了！畫面已用顏色標出每一塊積木的位置。${others.length ? `<br>其實 ${others.map(a => '<b>' + a.map(x => x + '號').join('＋') + '</b>').join('、')} 也能拼出來喔！` : ''}`, 'ok');
    markPass(cfg.idx);
  };
}

const Q1 = [[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,2,0],[1,2,0],[0,1,1],[1,1,1]];
const Q2 = [[0,0,0],[1,0,0],[2,0,0],[0,1,0],[1,1,0],[0,2,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1],[0,0,2]];
makeQuiz($('#stage0'), { idx: 0, num: 1, k: 2, shape: Q1, text: '這個形狀是用哪兩塊拼成呢？', yaw: -0.55, pitch: 0.62 });
makeQuiz($('#stage1'), { idx: 1, num: 2, k: 3, shape: Q2, text: '這個形狀是用哪三塊拼成呢？<br><small>（可以先數數看共有幾個小方塊）</small>', yaw: -2.36, pitch: 0.6 });

$$('.stage-tab').forEach(t => t.onclick = () => {
  $$('.stage-tab').forEach(x => x.classList.toggle('active', x === t));
  $$('.stage').forEach((s, i) => s.classList.toggle('hidden', i !== +t.dataset.stage));
});

/* ===== 第 3 關：看解答（逐塊組裝動畫）===== */
(function () {
  const msg = $('#buildMsg'), btn = $('#solveBtn');
  const v = new Viewer($('#buildCanvas'), { radius: 3.3, frame: 3, yaw: -0.62, pitch: 0.62 });
  const sols = solveShape(CUBE, IDS, true, 400);
  let n = 0, busy = false;
  v.set([]);
  btn.onclick = () => {
    if (busy) return;
    busy = true; btn.disabled = true;
    const sol = sols[(n++ * 37) % sols.length].slice()
      .sort((a, b) => Math.min(...a.cells.map(c => c[2])) - Math.min(...b.cells.map(c => c[2])));
    let i = 0, cubes = [];
    v.set(cubes);
    msg.innerHTML = '一塊一塊放進去…';
    const step = () => {
      if (i >= sol.length) {
        busy = false; btn.disabled = false; btn.textContent = '🔄 換一種解法';
        msg.innerHTML = '完成！這是其中一種解法（共有 240 種），可以拖曳畫面轉動觀察。';
        return;
      }
      const p = sol[i++];
      cubes = cubes.concat(pieceCubes(p.id, p.cells));
      v.set(cubes);
      msg.innerHTML = `放入 <b>${p.id} 號</b>（${i} / 7）`;
      setTimeout(step, 700);
    };
    step();
  };
})();

/* ===== 圖片放大 ===== */
$$('.zoomable').forEach(i => i.onclick = () => showImage(i.src));

/* ===== 閒置 3 分鐘自動回到封面（展場用） ===== */
let idleT;
const resetIdle = () => { clearTimeout(idleT); idleT = setTimeout(() => { closeModal(); location.href = '../index.html'; }, 180000); };
['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(ev => window.addEventListener(ev, resetIdle, { passive: true }));
resetIdle();
