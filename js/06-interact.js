/* © 2026 PrusArt Inc. All rights reserved. Proprietary software — see LICENSE. */
"use strict";
/* ================= interaction ================= */
const ptrs = new Map();
let drag = null;
function toWorld(cx, cy) {
  const r = svg.getBoundingClientRect();
  return [S.vb[0] + (cx - r.left) * S.upp, -(S.vb[1] + (cy - r.top) * S.upp)];
}
function hitAt(cx, cy) {
  if (!S.items || !S.items.length) return null;
  const w = toWorld(cx, cy),
    tol = 10 * S.upp;
  for (let k = S.items.length - 1; k >= 0; k--) {
    const it = S.items[k],
      s = it.s,
      lx = w[0] - it.dx,
      ly = w[1] - it.dy;
    for (let j = s.openings.length - 1; j >= 0; j--) {
      const o = s.openings[j];
      if (o.shape === "circle") {
        if (Math.hypot(lx - o.x, ly - o.y) <= o.dia / 2 + tol)
          return { it, op: j };
      } else if (Array.isArray(o.pts) && o.pts.length > 2) {
        if (pip(o.pts, lx, ly)) return { it, op: j };
      } else if (
        lx >= o.x - tol &&
        lx <= o.x + o.w + tol &&
        ly >= o.y - tol &&
        ly <= o.y + o.h + tol
      )
        return { it, op: j };
    }
    if (pip(it.R.G.outer, lx, ly)) return { it };
    if (
      s.type === "pan" &&
      s.curb.on &&
      lx >= 0 &&
      lx <= s.curb.len &&
      ly >= -s.curb.w &&
      ly <= 0
    )
      return { it };
  }
  return null;
}
const canEdit = () => !S.client && S.tab !== "tot";
function connAt(cx, cy) {
  if (!S.items || !canEdit()) return null;
  const w = toWorld(cx, cy),
    tol = 22 * S.upp;
  for (const it of S.items) {
    const hp = it.R && it.R.heat;
    if (
      !hp ||
      !(
        S.layer === "wire" ||
        (S.layer !== "tile" && S.layer !== "prep" && it.s.heat.show)
      )
    )
      continue;
    const c = hp.conn;
    if (Math.hypot(w[0] - it.dx - c[0], w[1] - it.dy - c[1]) <= tol) return it;
    const sn = hp.sensor;
    if (sn && Math.hypot(w[0] - it.dx - sn[0], w[1] - it.dy - sn[1]) <= tol)
      return Object.assign({ sensor: true }, it);
  }
  return null;
}
/* ----- touch control -----
   One finger on the tile moves the tile (or the sheets, in Prep). One finger beside it
   moves a zoomed drawing, or flicks to the next surface. Two fingers always zoom and move
   the drawing, wherever they land, and never shift the tile. A niche or cut-out is dragged
   after "Move" in its hold menu (MV), with Cancel / Done. On-site mode moves nothing. */
svg.addEventListener(
  "touchstart",
  (e) => {
    if (S.tab === "tot") return;
    // the drawing owns every touch on it: no page scroll, no browser zoom
    e.preventDefault();
  },
  { passive: false },
);
/* ---------- moving the tile / a cut-out ---------- */
let MV = null; // a cut-out is being placed: {snap, tab, p, op:{s,j}}
const moving = () => !!MV && canEdit();
const canMove = () => canEdit() && !S.site && S.layer !== "wire";
const moveSnap = () => ({
  link: Object.assign({}, P.link),
  flink: Object.assign({}, P.flink),
  s: P.surfaces.map((s) => ({
    s,
    ox: s.tile.ox,
    oy: s.tile.oy,
    prepO: s.prepO ? Object.assign({}, s.prepO) : s.prepO,
    ops: s.openings.map((o) => [o, o.x, o.y]),
  })),
});
function moveRestore(q) {
  P.link.ox = q.link.ox;
  P.link.oy = q.link.oy;
  P.flink.ox = q.flink.ox;
  P.flink.oy = q.flink.oy;
  q.s.forEach((r) => {
    r.s.tile.ox = r.ox;
    r.s.tile.oy = r.oy;
    if (r.prepO) r.s.prepO = Object.assign({}, r.prepO);
    else delete r.s.prepO;
    r.ops.forEach(([o, x, y]) => {
      o.x = x;
      o.y = y;
    });
  });
}
function moveStart(op) {
  if (!canEdit() || !op) return;
  if (S.layer !== "tile") S.layer = "tile";
  S.ptEdit = false;
  S.zoneMove = false;
  MV = { snap: moveSnap(), tab: S.tab, p: P, op };
  renderTools();
  draw();
}
function moveEnd(keep) {
  const m = MV;
  MV = null;
  S.opDrag = null;
  if (m && !keep && m.p === P) {
    moveRestore(m.snap);
    changed();
    renderPanel();
  }
  renderTools();
  draw();
}
function renderMoveBar() {
  let el = $("#mvbar");
  if (!el) {
    el = document.createElement("div");
    el.id = "mvbar";
    $("#stage").appendChild(el);
  }
  el.hidden = !moving();
  el.innerHTML = moving()
    ? `<button data-act="mvCancel">${t("mvUndo")}</button><button data-act="mvDone" class="on">${t("mvOk")}</button>`
    : "";
}
/* leaving the surface, the project or the screen ends the mode and keeps the result */
function moveLeave() {
  if (!ptrs.size) S.vbLock = null;
  if (
    MV &&
    (MV.tab !== S.tab || MV.p !== P || S.client || S.plan || S.home)
  ) {
    MV = null;
  }
}
/* ---------- view: zoom and pan without redrawing on every frame ---------- */
const ZMAX = 14;
const atFit = () =>
  Math.abs(S.view.zoom - 1) < 0.03 && !S.view.panX && !S.view.panY;
/* px position of the drawing's middle on the screen, free of the bars around it */
function viewMid() {
  const r = svg.getBoundingClientRect(),
    I = overlayInsets(r),
    ok = r.height - I.t - I.b > 80 && r.width - I.l - I.r > 80,
    q = ok ? I : { t: 0, b: 0, l: 0, r: 0 };
  return [
    r.left + r.width / 2 + (q.l - q.r) / 2,
    r.top + r.height / 2 + (q.t - q.b) / 2,
  ];
}
function gestStart(pts) {
  const n = pts.length,
    m = [
      pts.reduce((a, p) => a + p.x, 0) / n,
      pts.reduce((a, p) => a + p.y, 0) / n,
    ];
  return {
    m,
    d: n > 1 ? Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1 : 0,
    z: S.view.zoom,
    px: S.view.panX || 0,
    py: S.view.panY || 0,
    upp: S.upp || 1,
    vb: S.vb.slice(),
    r: svg.getBoundingClientRect(),
    c: viewMid(),
  };
}
/* keeps the point that was under the fingers under them */
function gestMove(g, m, z) {
  const upp = (g.upp * g.z) / z;
  S.view.zoom = z;
  S.view.panX = g.px + (g.m[0] - g.c[0]) * g.upp - (m[0] - g.c[0]) * upp;
  S.view.panY = g.py + (g.c[1] - g.m[1]) * g.upp - (g.c[1] - m[1]) * upp;
  const wx = g.vb[0] + (g.m[0] - g.r.left) * g.upp,
    wy = g.vb[1] + (g.m[1] - g.r.top) * g.upp;
  S.vb = [
    wx - (m[0] - g.r.left) * upp,
    wy - (m[1] - g.r.top) * upp,
    g.r.width * upp,
    g.r.height * upp,
  ];
  S.upp = upp;
  svg.setAttribute("viewBox", S.vb.join(" "));
}
/* after a gesture: back to fit when zoomed out, never lose the drawing off the screen */
function gestEnd() {
  if (S.view.zoom < 1.03) S.view = { zoom: 1, panX: 0, panY: 0 };
  else if (S.items && S.items.length) {
    let x0 = 1e9,
      x1 = -1e9,
      y0 = 1e9,
      y1 = -1e9;
    S.items.forEach((it) => {
      const b = it.R.G.bb;
      x0 = Math.min(x0, b.x0 + it.dx);
      x1 = Math.max(x1, b.x1 + it.dx);
      y0 = Math.min(y0, b.y0 + it.dy);
      y1 = Math.max(y1, b.y1 + it.dy);
    });
    const cl = (v, a) => Math.max(-a, Math.min(a, v));
    S.view.panX = cl(S.view.panX, (x1 - x0) / 2);
    S.view.panY = cl(S.view.panY, (y1 - y0) / 2);
  }
  draw();
}
const fitView = () => {
  S.view = { zoom: 1, panX: 0, panY: 0 };
  draw();
};
/* ---------- one finger ---------- */
function startDrag(x, y, target) {
  const near = (sel) =>
      target && target.closest ? target.closest(sel) : null,
    base = { x, y, x0: x, y0: y, s: null, op: null, upp: S.upp, moved: false };
  const vxEl = S.ptEdit ? near("[data-vx]") : null;
  if (vxEl && canEdit()) {
    const [si, vi] = vxEl.dataset.vx.split(":").map(Number),
      s = P.surfaces[si];
    if (s) {
      const T = effT(s);
      drag = Object.assign(base, {
        vx: {
          s,
          i: vi,
          pts: outerPoly(s).map((q) => q.slice()),
          ox: +T.ox || 0,
          oy: +T.oy || 0,
          ops: s.openings.map((o) => [o.x, o.y]),
          conn: s.heat && s.heat.conn ? s.heat.conn.slice() : null,
          sen: s.heat && s.heat.sensor ? s.heat.sensor.slice() : null,
          pos: s.pos ? { x: +s.pos.x || 0, y: +s.pos.y || 0 } : null,
          pan: [S.view.panX, S.view.panY],
        },
      });
      S.vbLock = { vb: S.vb.slice(), upp: S.upp };
      return;
    }
  }
  const dnEl = !S.ptEdit && !moving() ? near("[data-drn]") : null;
  if (dnEl && canEdit()) {
    const s = P.surfaces[+dnEl.dataset.drn];
    if (s && s.drain) {
      drag = Object.assign(base, { drn: { s, c: drainCenter(s) } });
      S.vbLock = { vb: S.vb.slice(), upp: S.upp };
      return;
    }
  }
  const ci = S.pickConn || moving() ? null : connAt(x, y);
  if (ci) {
    drag = Object.assign(base, { conn: ci });
    return;
  }
  const h = hitAt(x, y),
    dimEl = near("[data-dim]");
  drag = Object.assign(base, {
    s: h ? h.it.s : null,
    it: h ? h.it : null,
    op: h && h.op != null ? h.op : null,
    dim: dimEl ? dimEl.dataset.dim : null,
  });
  if (drag.s && isMulti()) S.sel = drag.s.id;
  if (zoneMode() && drag.s) {
    const s = drag.s;
    drag.zone = { px0: +(s.pos || {}).x || 0, py0: +(s.pos || {}).y || 0 };
    S.vbLock = { vb: S.vb.slice(), upp: S.upp };
  } else if (canMove() && !S.pickConn && !S.glPick && !S.ptEdit) {
    // on a cut-out or the shower zone it is still the tile that moves
    const s = MV ? MV.op.s : drag.s;
    if (s) {
      const T = effT(s),
        o = MV ? s.openings[MV.op.j] : null;
      drag.mv = {
        s,
        o,
        ox: o ? o.x : S.layer === "prep" ? +(s.prepO || {}).x || 0 : +T.ox || 0,
        oy: o ? o.y : S.layer === "prep" ? +(s.prepO || {}).y || 0 : +T.oy || 0,
      };
      // the drawing stays exactly where it is while something on it moves
      S.vbLock = { vb: S.vb.slice(), upp: S.upp };
    }
  }
}
/* a second finger landed: whatever the first one had started moving goes back */
function dropDrag() {
  const d = drag;
  drag = null;
  S.vbLock = null;
  S.drnDrag = null;
  S.opDrag = null;
  if (d && d.moved && d.undo) d.undo();
}
/* what to put back if this turns into a pinch */
function dragUndo(d) {
  if (d.mv) {
    const q = moveSnap();
    return () => moveRestore(q);
  }
  const s = d.zone ? d.s : (d.vx || d.drn || (d.conn && d.conn.it) || d.conn || {}).s;
  if (!s) return null;
  const txt = JSON.stringify(s),
    pan = [S.view.panX, S.view.panY],
    link = moveSnap();
  return () => {
    const q = JSON.parse(txt);
    P.link.ox = link.link.ox;
    P.link.oy = link.link.oy;
    P.flink.ox = link.flink.ox;
    P.flink.oy = link.flink.oy;
    Object.keys(s).forEach((k) => delete s[k]);
    Object.assign(s, q);
    [S.view.panX, S.view.panY] = pan;
  };
}
let gest = null, // the running zoom / pan of the drawing
  multi = false; // two fingers were down in this touch: no taps, no tile until all are up
svg.addEventListener("pointerdown", (e) => {
  if (S.tab === "tot" || e.button > 0) return;
  if (e.isPrimary && ptrs.size) {
    // the end of an earlier touch never arrived (menu, call, notification):
    // forget those fingers, or one finger would act as two
    ptrs.clear();
    dropDrag();
    gest = null;
  }
  if (!ptrs.size) multi = false;
  try {
    svg.setPointerCapture(e.pointerId);
  } catch (_) {}
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptrs.size === 1) startDrag(e.clientX, e.clientY, e.target);
  else if (ptrs.size === 2) {
    const back = drag && drag.moved && drag.undo;
    dropDrag();
    if (back || gest) draw();
    multi = true;
    gest = gestStart([...ptrs.values()]);
  }
});
svg.addEventListener("pointermove", (e) => {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptrs.size >= 2) {
    if (!gest) return;
    const [a, b] = [...ptrs.values()],
      lo = Math.min(1, gest.z),
      z = Math.min(
        ZMAX,
        Math.max(lo, (gest.z * Math.hypot(a.x - b.x, a.y - b.y)) / gest.d),
      );
    gestMove(gest, [(a.x + b.x) / 2, (a.y + b.y) / 2], z);
    return;
  }
  if (gest) {
    gestMove(gest, [e.clientX, e.clientY], gest.z);
    return;
  }
  if (!drag) return;
  if (!drag.moved) {
    if (
      Math.hypot(e.clientX - drag.x, e.clientY - drag.y) <=
      (e.pointerType === "touch" ? 8 : 4)
    )
      return;
    drag.moved = true;
    // start from here, so nothing jumps by the first few pixels
    drag.x = e.clientX;
    drag.y = e.clientY;
    if (drag.vx || drag.drn || drag.conn || drag.zone || drag.mv)
      drag.undo = dragUndo(drag);
    else {
      drag.view = true;
      // the whole drawing is on the screen: nothing to move, a flick changes the surface
      if (!atFit() || e.pointerType !== "touch")
        gest = gestStart([{ x: e.clientX, y: e.clientY }]);
    }
    return;
  }
  const dx = (e.clientX - drag.x) * drag.upp,
    dy = (e.clientY - drag.y) * drag.upp,
    sn = (v) => Math.round(v * 16) / 16;
  if (drag.view) return;
  if (drag.conn) {
    const it = drag.conn,
      w = toWorld(e.clientX, e.clientY);
    if (it.sensor) it.s.heat.sensor = [w[0] - it.dx, w[1] - it.dy];
    else it.s.heat.conn = snapWall(it.R.G.outer, [w[0] - it.dx, w[1] - it.dy]);
    drawSoon();
    return;
  }
  if (drag.drn) {
    const q = drag.drn,
      s = q.s,
      d = s.drain,
      r8 = (v) => Math.round(v * 8) / 8,
      w = +s.w,
      h = +s.h;
    let cx = r8(q.c[0] + dx),
      cy = r8(q.c[1] - dy);
    // snap to the middle of the pan
    const tol = 8 * drag.upp;
    if (Math.abs(cx - w / 2) < tol) cx = w / 2;
    if (Math.abs(cy - h / 2) < tol) cy = h / 2;
    cx = Math.max(1, Math.min(w - 1, cx));
    cy = Math.max(1, Math.min(h - 1, cy));
    if (d.type === "linear") {
      const ln = +d.len || 0,
        wd = +d.wid || 2.75,
        cl = (v, a) => Math.max(0, Math.min(a, v));
      if (d.vert) {
        d.y = cl(cy - ln / 2, h - ln);
        d.x = cl(cx - wd / 2, w - wd);
      } else {
        d.x = cl(cx - ln / 2, w - ln);
        d.y = cl(cy - wd / 2, h - wd);
      }
    } else {
      d.x = cx;
      d.y = cy;
    }
    S.drnDrag = s.id;
    drawSoon();
    return;
  }
  if (drag.vx) {
    vxMove(drag.vx, dx, -dy, 10 * drag.upp);
    drawSoon();
    return;
  }
  if (drag.zone) {
    const p = zoneSnap(
      drag.s,
      drag.zone.px0 + dx,
      drag.zone.py0 - dy,
      12 * drag.upp,
    );
    drag.s.pos = { x: p[0], y: p[1] };
    drag.s.posUser = true;
    drawSoon();
    return;
  }
  if (drag.mv) {
    const m = drag.mv;
    if (m.o) {
      m.o.x = Math.round((m.ox + dx) * 8) / 8;
      m.o.y = Math.round((m.oy - dy) * 8) / 8;
      S.opDrag = { id: m.s.id, j: MV.op.j };
    } else if (S.layer === "prep")
      m.s.prepO = { x: sn(m.ox + dx), y: sn(m.oy - dy) };
    else setO(m.s, sn(m.ox + dx), sn(m.oy - dy));
    drawSoon();
  }
});
function pEnd(e) {
  if (!ptrs.has(e.pointerId)) return;
  const cancel = e.type === "pointercancel";
  ptrs.delete(e.pointerId);
  if (ptrs.size) {
    // a finger is still down after a zoom: it only moves the drawing
    drag = null;
    gest = gestStart([...ptrs.values()].slice(0, 2));
    return;
  }
  S.vbLock = null;
  if (gest) {
    gest = null;
    drag = null;
    S.lastTap = null;
    gestEnd();
    return;
  }
  if (multi) {
    drag = null;
    return;
  }
  if (ptrs.size === 0 && drag) {
    const d = drag;
    drag = null;
    if (d.drn) {
      S.vbLock = null;
      S.drnDrag = null;
      if (d.moved) {
        changed();
        renderPanel();
      } else if (!cancel) drainFocus();
      draw();
      return;
    }
    if (d.vx) {
      S.vbLock = null;
      if (d.moved) {
        changed();
        renderPanel();
      } else draw();
      return;
    }
    if (d.zone) {
      S.vbLock = null;
      if (d.moved) {
        changed();
        return;
      }
    }
    if (d.conn) {
      if (d.moved) changed();
      return;
    }
    if (!d.moved && !cancel) {
      // double tap on a surface: open it full screen (✕ brings you back)
      const now = Date.now(),
        lt = S.lastTap;
      if (
        lt &&
        (d.it || S.full) &&
        !S.pickConn &&
        !S.glPick &&
        now - lt.t < 380 &&
        Math.hypot(d.x - lt.x, d.y - lt.y) < 36
      ) {
        clearTimeout(S.tapTimer);
        S.lastTap = null;
        if (typeof lt.tab === "number" && S.tab === lt.tab && !atFit())
          fitView();
        else if (S.full) act("full");
        else openFull(d.it.s, lt.tab);
        return;
      }
      S.lastTap =
        d.it || S.full ? { t: now, x: d.x, y: d.y, tab: S.tab } : null;
      if (S.glPick && glPickTap(d.x, d.y)) return;
      if (S.pickConn && canEdit()) {
        const s2 = P.surfaces.find((x) => x.id === S.pickConn);
        const it = S.items.find((i) => i.s === s2);
        if (s2 && it) {
          const w = toWorld(d.x, d.y);
          s2.heat.conn = snapWall(it.R.G.outer, [w[0] - it.dx, w[1] - it.dy]);
          S.pickConn = null;
          changed();
          renderPanel();
        }
        return;
      }
      if (d.dim && canEdit()) {
        editDim(d.dim);
        return;
      }
      if (d.op != null && canEdit()) {
        editOpening(P.surfaces.indexOf(d.s), d.op);
        return;
      }
      if (!isMulti() && d.it && S.layer === "tile" && S.tab !== "tot") {
        if (atFit()) {
          pieceInfo(d.it, d.x, d.y);
          return;
        }
        // zoomed in: a second tap means "show the whole drawing", so wait for it
        const it = d.it,
          tab = S.tab;
        clearTimeout(S.tapTimer);
        S.tapTimer = setTimeout(() => {
          if (S.tab === tab && !drag && !ptrs.size) pieceInfo(it, d.x, d.y);
        }, 390);
        return;
      }
      if (isMulti() && d.it && !S.client) {
        // wait a moment: a second tap opens the surface full screen instead
        const it = d.it;
        clearTimeout(S.tapTimer);
        S.tapTimer = setTimeout(() => {
          S.tab = P.surfaces.indexOf(it.s);
          S.view = { zoom: 1, panX: 0, panY: 0 };
          renderAll();
        }, 300);
      }
      return;
    }
    if (d.mv) {
      S.opDrag = null;
      if (!d.mv.o && S.layer === "tile") normalizeS(d.mv.s);
      changed();
      if ((d.mv.o || S.layer === "prep") && !isMulti()) renderPanel();
    }
  }
}
svg.addEventListener("pointerup", (e) => {
  if (S.opDrag) {
    S.opDrag = null;
    drawSoon();
  }
});
svg.addEventListener("pointercancel", () => (S.opDrag = null));
svg.addEventListener("pointerup", pEnd);
svg.addEventListener("pointercancel", pEnd);
svg.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    if (S.tab === "tot" || !S.vb) return;
    const g = gestStart([{ x: e.clientX, y: e.clientY }]),
      z = Math.min(
        ZMAX,
        Math.max(Math.min(1, g.z), g.z * (e.deltaY < 0 ? 1.12 : 1 / 1.12)),
      );
    gestMove(g, g.m, z);
    drawSoon();
  },
  { passive: false },
);
new ResizeObserver(() => drawSoon()).observe($("#stage"));

/* move one corner; the others stay put. Snaps to 1/8" and to the neighbours' lines. */
function vxMove(v, dx, dy, tol) {
  const s = v.s,
    pts = v.pts.map((q) => q.slice()),
    n = pts.length,
    i = v.i,
    r8 = (x) => Math.round(x * 8) / 8;
  let x = r8(v.pts[i][0] + dx),
    y = r8(v.pts[i][1] + dy);
  [pts[(i - 1 + n) % n], pts[(i + 1) % n]].forEach((q) => {
    if (Math.abs(q[0] - x) < tol) x = q[0];
    if (Math.abs(q[1] - y) < tol) y = q[1];
  });
  pts[i] = [x, y];
  if (polyArea(pts) < 1) return;
  const m0 = [
      Math.min(...v.pts.map((q) => q[0])),
      Math.min(...v.pts.map((q) => q[1])),
    ],
    m1 = [Math.min(...pts.map((q) => q[0])), Math.min(...pts.map((q) => q[1]))],
    sx = m1[0] - m0[0],
    sy = m1[1] - m0[1];
  ptsToWalk(s, pts);
  // the outline is re-based at its corner: shift everything else back so it stays in place
  s.openings.forEach((o, k) => {
    o.x = v.ops[k][0] - sx;
    o.y = v.ops[k][1] - sy;
  });
  if (v.conn) s.heat.conn = [v.conn[0] - sx, v.conn[1] - sy];
  if (v.sen) s.heat.sensor = [v.sen[0] - sx, v.sen[1] - sy];
  if (!isZLinked(s)) setO(s, v.ox - sx, v.oy - sy);
  if (v.pos) s.pos = { x: v.pos.x + sx, y: v.pos.y + sy };
  S.view.panX = v.pan[0] - sx;
  S.view.panY = v.pan[1] - sy;
}
