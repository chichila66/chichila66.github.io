/* ===== 索馬立方：積木定義、旋轉、解題器 ===== */
const PIECES = {
  1: { cells: [[0,0,0],[1,0,0],[0,0,1]],           color: '#3d3d3d', n: 3 },
  2: { cells: [[0,0,0],[0,0,1],[0,0,2],[1,0,0]],   color: '#f6cf1d', n: 4 },
  3: { cells: [[0,0,0],[0,0,1],[0,0,2],[1,0,1]],   color: '#f4f0e3', n: 4 },
  4: { cells: [[0,0,0],[0,0,1],[1,0,1],[1,0,2]],   color: '#e53935', n: 4 },
  5: { cells: [[0,0,0],[1,0,0],[0,1,0],[0,1,1]],   color: '#2fb84a', n: 4 },
  6: { cells: [[0,0,0],[1,0,0],[0,1,0],[1,0,1]],   color: '#7b3fd6', n: 4 },
  7: { cells: [[0,0,0],[1,0,0],[0,1,0],[0,0,1]],   color: '#1f6fe0', n: 4 },
};
const IDS = [1,2,3,4,5,6,7];

const rotX = ([x,y,z]) => [x,-z,y];
const rotY = ([x,y,z]) => [z,y,-x];
const rotZ = ([x,y,z]) => [-y,x,z];
const key3 = c => c[0] + ',' + c[1] + ',' + c[2];

function normCells(cs) {
  const m = [0,1,2].map(i => Math.min(...cs.map(c => c[i])));
  return cs.map(c => [c[0]-m[0], c[1]-m[1], c[2]-m[2]])
           .sort((a,b) => a[0]-b[0] || a[1]-b[1] || a[2]-b[2]);
}
function orientations(cs) {
  const out = new Map(), q = [normCells(cs)];
  while (q.length) {
    const c = q.pop(), k = JSON.stringify(c);
    if (out.has(k)) continue;
    out.set(k, c);
    for (const f of [rotX, rotY, rotZ]) q.push(normCells(c.map(f)));
  }
  return [...out.values()];
}
const ORIENTS = {};
for (const id of IDS) ORIENTS[id] = orientations(PIECES[id].cells);

/* 判斷 ids 這些積木（各用一次）能否剛好拼成 target；all=true 回傳全部解 */
function solveShape(target, ids, all = false, limit = 100000) {
  const idx = new Map();
  target.forEach((c, i) => idx.set(key3(c), i));
  const N = target.length;
  if (ids.reduce((s, i) => s + PIECES[i].n, 0) !== N) return all ? [] : null;
  const by = ids.map(id => {
    const b = Array.from({ length: N }, () => []), seen = new Set();
    for (const o of ORIENTS[id]) for (const t of target) {
      const d = [t[0]-o[0][0], t[1]-o[0][1], t[2]-o[0][2]];
      const cl = o.map(c => idx.get(key3([c[0]+d[0], c[1]+d[1], c[2]+d[2]])));
      if (cl.some(v => v === undefined)) continue;
      const s = [...cl].sort((a,b) => a-b).join();
      if (seen.has(s)) continue;
      seen.add(s);
      for (const v of cl) b[v].push(cl);
    }
    return b;
  });
  const fill = new Int8Array(N).fill(-1), used = new Array(ids.length).fill(false), sols = [];
  function rec() {
    const i = fill.indexOf(-1);
    if (i < 0) {
      sols.push(ids.map((id, j) => ({ id, cells: target.filter((_, v) => fill[v] === j) })));
      return !all || sols.length >= limit;
    }
    for (let j = 0; j < ids.length; j++) {
      if (used[j]) continue;
      for (const p of by[j][i]) {
        if (p.some(v => fill[v] >= 0)) continue;
        for (const v of p) fill[v] = j;
        used[j] = true;
        if (rec()) return true;
        used[j] = false;
        for (const v of p) fill[v] = -1;
      }
    }
    return false;
  }
  rec();
  return all ? sols : (sols[0] || null);
}

function cubeCells(n = 3) {
  const r = [];
  for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) r.push([x,y,z]);
  return r;
}

/* ===== 3D 檢視器（正投影 + 畫家演算法，不需外部函式庫）===== */
function hexToRgb(h) { const v = parseInt(h.slice(1), 16); return [(v>>16)&255, (v>>8)&255, v&255]; }
const FACES = [
  { n: [ 1,0,0], q: [[1,0,0],[1,1,0],[1,1,1],[1,0,1]] },
  { n: [-1,0,0], q: [[0,0,0],[0,0,1],[0,1,1],[0,1,0]] },
  { n: [0, 1,0], q: [[0,1,0],[0,1,1],[1,1,1],[1,1,0]] },
  { n: [0,-1,0], q: [[0,0,0],[1,0,0],[1,0,1],[0,0,1]] },
  { n: [0,0, 1], q: [[0,0,1],[1,0,1],[1,1,1],[0,1,1]] },
  { n: [0,0,-1], q: [[0,0,0],[0,1,0],[1,1,0],[1,0,0]] },
];
const LIGHT = (() => { const l = [-0.35, 0.8, 0.6], m = Math.hypot(...l); return l.map(v => v / m); })();

const VIEWERS = new Set();
class Viewer {
  constructor(canvas, o = {}) {
    this.cv = canvas; this.ctx = canvas.getContext('2d');
    this.yaw = o.yaw ?? -0.62; this.pitch = o.pitch ?? 0.6;
    this.spin = o.spin || 0; this.center = o.center || [1.5,1.5,1.5];
    this.radius = o.radius || 3; this.frame = o.frame || 0;
    this.edge = o.edge || 'rgba(0,0,0,.55)';
    this.cubes = []; this.polys = []; this.dirty = true; this.visible = true;
    this.onPick = o.onPick || null; this.onRotate = o.onRotate || null;
    this.interactive = o.interactive !== false;
    if (this.interactive) this._bind();
    new ResizeObserver(() => this._resize()).observe(canvas);
    new IntersectionObserver(es => { this.visible = es[0].isIntersecting; this.dirty = true; }).observe(canvas);
    this._resize();
    VIEWERS.add(this);
  }
  _resize() {
    const d = window.devicePixelRatio || 1, r = this.cv.getBoundingClientRect();
    this.cv.width = Math.max(1, r.width * d); this.cv.height = Math.max(1, r.height * d);
    this.dirty = true;
  }
  _bind() {
    const cv = this.cv; let st = null;
    cv.style.touchAction = 'none';
    cv.addEventListener('pointerdown', e => { st = { x: e.clientX, y: e.clientY, moved: false, yaw: this.yaw, pitch: this.pitch }; cv.setPointerCapture(e.pointerId); this.dragging = true; });
    cv.addEventListener('pointermove', e => {
      if (!st) return;
      const dx = e.clientX - st.x, dy = e.clientY - st.y;
      if (Math.abs(dx) + Math.abs(dy) > 6) st.moved = true;
      if (st.moved) {
        this.yaw = st.yaw - dx * 0.011;
        this.pitch = Math.max(0.05, Math.min(1.5, st.pitch + dy * 0.009));
        this.dirty = true; this.onRotate && this.onRotate();
      }
    });
    const end = e => {
      if (!st) return;
      if (!st.moved && this.onPick) {
        const r = cv.getBoundingClientRect(), d = cv.width / r.width;
        this.onPick(this.hit((e.clientX - r.left) * d, (e.clientY - r.top) * d));
      }
      st = null; this.dragging = false;
    };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  }
  set(cubes) { this.cubes = cubes; this.dirty = true; }
  basis() {
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    return { c, s, cp, sp };
  }
  proj(x, y, z, B) {
    x -= this.center[0]; y -= this.center[1]; z -= this.center[2];
    const x1 = x*B.c - y*B.s, y1 = x*B.s + y*B.c;
    return [x1, -(z*B.cp + y1*B.sp), y1*B.cp - z*B.sp];
  }
  hit(px, py) {
    for (let i = this.polys.length - 1; i >= 0; i--) {
      const p = this.polys[i];
      let inside = false;
      for (let a = 0, b = 3; a < 4; b = a++) {
        const [xa, ya] = p.pts[a], [xb, yb] = p.pts[b];
        if ((ya > py) !== (yb > py) && px < (xb - xa) * (py - ya) / (yb - ya) + xa) inside = !inside;
      }
      if (inside) return p.cube;
    }
    return null;
  }
  draw() {
    const ctx = this.ctx, W = this.cv.width, H = this.cv.height, B = this.basis();
    const sc = Math.min(W, H) / (2 * this.radius), ox = W / 2, oy = H / 2;
    const P = (x, y, z) => { const p = this.proj(x, y, z, B); return [ox + p[0]*sc, oy + p[1]*sc, p[2]]; };
    ctx.clearRect(0, 0, W, H);
    ctx.lineJoin = 'round';
    // 底板格線
    if (this.frame) {
      const n = this.frame;
      ctx.strokeStyle = 'rgba(60,70,130,.35)'; ctx.lineWidth = Math.max(1, sc * 0.02);
      ctx.fillStyle = 'rgba(255,255,255,.22)';
      ctx.beginPath(); [[0,0],[n,0],[n,n],[0,n]].forEach(([x,y],i) => { const p = P(x,y,0); i ? ctx.lineTo(p[0],p[1]) : ctx.moveTo(p[0],p[1]); }); ctx.closePath(); ctx.fill();
      ctx.beginPath();
      for (let i = 0; i <= n; i++) {
        let a = P(i,0,0), b = P(i,n,0); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]);
        a = P(0,i,0); b = P(n,i,0); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]);
      }
      ctx.stroke();
    }
    // 懸空積木在地板的影子
    if (this.shadows && this.shadows.length) {
      ctx.fillStyle = 'rgba(29,42,122,.28)';
      for (const [x, y] of this.shadows) {
        ctx.beginPath(); [[0,0],[1,0],[1,1],[0,1]].forEach(([a,b],i) => { const p = P(x+a, y+b, 0); i ? ctx.lineTo(p[0],p[1]) : ctx.moveTo(p[0],p[1]); }); ctx.closePath(); ctx.fill();
      }
    }
    // 依群組建立佔位表（略過同一塊積木內部相接的面）
    const occ = new Map();
    for (const cb of this.cubes) {
      const g = cb.group ?? '_';
      if (!occ.has(g)) occ.set(g, new Set());
      occ.get(g).add(key3(cb.b || [cb.x, cb.y, cb.z]));
    }
    const list = this.cubes.map(cb => ({ cb, d: this.proj(cb.x + .5, cb.y + .5, cb.z + .5, B)[2] }));
    list.sort((a, b) => b.d - a.d);
    this.polys = [];
    const lw = Math.max(1, sc * 0.03);
    for (const { cb } of list) {
      const rgb = hexToRgb(cb.color), alpha = cb.alpha ?? 1, set = occ.get(cb.group ?? '_');
      const [rx, ry, rz] = cb.b || [cb.x, cb.y, cb.z];
      for (const f of FACES) {
        const [nx, ny, nz] = f.n;
        const ny1 = nx*B.s + ny*B.c, dn = ny1*B.cp - nz*B.sp;
        if (dn >= -1e-9) continue;
        if (cb.group != null && set.has(key3([rx+nx, ry+ny, rz+nz]))) continue;
        const v = [nx*B.c - ny*B.s, nz*B.cp + ny1*B.sp, -dn];
        const sh = 0.5 + 0.5 * Math.max(0, v[0]*LIGHT[0] + v[1]*LIGHT[1] + v[2]*LIGHT[2]);
        const pts = f.q.map(q => P(cb.x + q[0], cb.y + q[1], cb.z + q[2]));
        ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath();
        ctx.fillStyle = `rgba(${rgb.map(c => Math.round(c * sh)).join(',')},${alpha})`;
        ctx.fill();
        ctx.strokeStyle = cb.stroke || this.edge; ctx.lineWidth = cb.strokeW ? lw * cb.strokeW : lw;
        if (cb.dash) ctx.setLineDash([lw * 3, lw * 2]);
        ctx.stroke(); ctx.setLineDash([]);
        this.polys.push({ pts, cube: cb });
      }
    }
    // 外框
    if (this.frame) {
      const n = this.frame, E = [[0,0,0],[n,0,0],[n,n,0],[0,n,0],[0,0,n],[n,0,n],[n,n,n],[0,n,n]];
      const ed = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
      ctx.strokeStyle = 'rgba(60,70,130,.45)'; ctx.lineWidth = Math.max(1, sc * 0.015); ctx.setLineDash([sc*.08, sc*.06]);
      ctx.beginPath();
      for (const [a, b] of ed) { const p = P(...E[a]), q = P(...E[b]); ctx.moveTo(p[0],p[1]); ctx.lineTo(q[0],q[1]); }
      ctx.stroke(); ctx.setLineDash([]);
    }
  }
}
function loop(t) {
  for (const v of VIEWERS) {
    if (v.anim) v.anim(t);
    if (v.spin && v.visible && !v.dragging) { v.yaw += v.spin; v.dirty = true; }
    if (v.dirty && v.visible) { v.draw(); v.dirty = false; }
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

/* 把積木 cells 轉成檢視器方塊 */
function pieceCubes(id, cells, extra = {}) {
  return cells.map(c => ({ x: c[0], y: c[1], z: c[2], color: PIECES[id].color, group: 'p' + id, pid: id, ...extra }));
}
function boundsOf(cells) {
  const mn = [0,1,2].map(i => Math.min(...cells.map(c => c[i]))), mx = [0,1,2].map(i => Math.max(...cells.map(c => c[i])) + 1);
  return { center: mn.map((v, i) => (v + mx[i]) / 2), radius: Math.hypot(mx[0]-mn[0], mx[1]-mn[1], mx[2]-mn[2]) / 2 * 1.08 };
}
/* 小縮圖用檢視器 */
function miniViewer(canvas, cells, color, o = {}) {
  const b = boundsOf(cells);
  const v = new Viewer(canvas, { center: b.center, radius: Math.max(b.radius, o.minR || 1.6), yaw: o.yaw ?? -0.62, pitch: o.pitch ?? 0.6, spin: o.spin || 0, interactive: o.interactive ?? false });
  v.set(cells.map(c => ({ x: c[0], y: c[1], z: c[2], color, group: 'g' })));
  return v;
}
