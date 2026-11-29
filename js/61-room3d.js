/* © 2026 PrusArt Inc. All rights reserved. Proprietary software — see LICENSE. */
"use strict";
/* ================= 3D view of the room =================
   From the room plan: the floor with its tile layout and every wall with the
   tile on it (the same drawings as the layout), stood up in CSS 3D. Drag to
   turn, pinch / wheel to zoom, buttons for views. Walls between you and the
   room hide themselves (doll-house view). For showing the client. */

const R3T = {
  ru: {
    btn: "3D вид",
    btnD: "комната в объёме для клиента",
    t: "3D вид",
    need: "3D строится по плану комнаты — сначала нарисуй план.",
    hint: "Крути пальцем, приближай двумя пальцами.",
    v_iso: "Сверху-сбоку",
    v_top: "Сверху",
    v_in: "Внутри",
    dims: "Размеры",
  },
  en: {
    btn: "3D view",
    btnD: "the room in 3D for the client",
    t: "3D view",
    need: "3D is built from the room plan — draw the plan first.",
    hint: "Drag to turn, pinch to zoom.",
    v_iso: "Corner view",
    v_top: "Top",
    v_in: "Inside",
    dims: "Sizes",
  },
};
const r3t = (k) => (R3T[lang === "ru" ? "ru" : "en"] || R3T.en)[k] || k;

let R3 = null;
/* one wall's picture: tile areas from the plan on a painted wall */
function r3WallSVG(i, W, H) {
  let body = "";
  P.surfaces
    .filter(
      (s2) =>
        s2.plOrg &&
        (s2.fromPlan === "w" + i || (s2.fromPlan || "").startsWith(`z${i}:`)),
    )
    .forEach((s2, j) => {
      try {
        const R2 = compute(s2);
        body += `<g transform="translate(${s2.plOrg[0]} ${-s2.plOrg[1]})">${surfBody(s2, R2, { id: `r3w${i}_${j}`, fs: 0.6, upp: W.L / 300, m: 0, noDims: 1 })}</g>`;
      } catch (e) {}
    });
  // doors and windows in this wall
  (P.plan.items || [])
    .filter((it) => +it.wall === i && (it.k === "door" || it.k === "window"))
    .forEach((it) => {
      try {
        const e = planItemX(it, W),
          z0 = +it.z || 0,
          hh = +it.h || 80;
        body += `<rect x="${e[0]}" y="${-(z0 + hh)}" width="${e[1] - e[0]}" height="${hh}" fill="${it.k === "door" ? "#8c7a63" : "#cfe6f3"}" stroke="#5f5a48" stroke-width="${W.L / 250}"/>`;
      } catch (e) {}
    });
  return `<svg viewBox="0 ${-H} ${W.L} ${H}" preserveAspectRatio="none" width="100%" height="100%"><rect x="0" y="${-H}" width="${W.L}" height="${H}" fill="#ebe6dc"/>${body}<rect x="0" y="${-H}" width="${W.L}" height="${H}" fill="none" stroke="#b9b2a4" stroke-width="${W.L / 300}"/></svg>`;
}
function r3FloorSVG(pts, bb) {
  let body = "";
  P.surfaces
    .filter((s2) => s2.type !== "wall" && /^(floor|it)/.test(s2.fromPlan || ""))
    .forEach((s2, j) => {
      try {
        const R2 = compute(s2),
          o = s2.fromPlan === "floor" ? [0, 0] : s2.plOrg || null;
        if (!o) return;
        body += `<g transform="translate(${o[0]} ${-o[1]})">${surfBody(s2, R2, { id: `r3f${j}`, fs: 0.6, upp: (bb.x1 - bb.x0) / 300, m: 0, noDims: 1 })}</g>`;
      } catch (e) {}
    });
  // shower pans: their own tile, placed through the pan's frame on the plan
  (P.plan.items || [])
    .filter((it) => it.k === "shower")
    .forEach((it, j) => {
      const s2 = P.surfaces.find((x) => x.fromPlan === "it" + it.id);
      if (!s2) return;
      try {
        const F = r3PanFrame(it, pts),
          R2 = compute(s2);
        body += `<g transform="matrix(${F.ux[0]} ${-F.ux[1]} ${-F.uy[0]} ${F.uy[1]} ${F.O[0]} ${-F.O[1]})">${surfBody(s2, R2, { id: `r3p${j}`, fs: 0.6, upp: (bb.x1 - bb.x0) / 300, m: 0, noDims: 1 })}</g>`;
      } catch (e) {}
    });
  const poly = pts.map((q) => `${q[0]},${-q[1]}`).join(" ");
  return `<svg viewBox="${bb.x0} ${-bb.y1} ${bb.x1 - bb.x0} ${bb.y1 - bb.y0}" preserveAspectRatio="none" width="100%" height="100%"><polygon points="${poly}" fill="#d9d3c7"/>${body}</svg>`;
}
function r3Build() {
  const pl = P.plan,
    pts = planPts(),
    bb = bboxOf(pts),
    H = +pl.H || 96,
    span = Math.max(bb.x1 - bb.x0, bb.y1 - bb.y0, H),
    K = 260 / span, // px per inch
    cx = (bb.x0 + bb.x1) / 2,
    cy = (bb.y0 + bb.y1) / 2;
  let h = `<div class="r3floor" style="left:${(bb.x0 - cx) * K}px;top:${(-bb.y1 + cy) * K}px;width:${(bb.x1 - bb.x0) * K}px;height:${(bb.y1 - bb.y0) * K}px">${r3FloorSVG(pts, bb)}</div>`;
  const walls = [];
  for (let i = 0; i < pts.length; i++) {
    const W = planWall(i, pts),
      // the wall seen from inside: its picture's left edge is the elevation's left
      S0 = plAt(W, W.cx(0), 0),
      E0 = plAt(W, W.cx(W.L), 0),
      ax = (S0[0] - cx) * K,
      ay = (-S0[1] + cy) * K,
      ang = (Math.atan2(-(E0[1] - S0[1]), E0[0] - S0[0]) * 180) / Math.PI;
    walls.push({
      i,
      nin: W.nin,
      mid: [(S0[0] + E0[0]) / 2 - cx, (S0[1] + E0[1]) / 2 - cy],
    });
    h += `<div class="r3wall" data-w="${i}" style="width:${W.L * K}px;height:${H * K}px;transform:translate3d(${ax}px,${ay}px,0) rotateZ(${ang}deg) rotateX(-90deg) translateY(${-H * K}px)">${r3WallSVG(i, W, H)}</div>`;
  }
  R3.walls = walls;
  R3.K = K;
  R3.c = [cx, cy];
  try {
    h += r3Items(pts, K, cx, cy);
  } catch (e) {
    console.error(e);
  }
  try {
    h += r3Labels(pts, K, cx, cy, H);
  } catch (e) {
    console.error(e);
  }
  return h;
}
function r3Apply() {
  const sc = $("#r3scene");
  if (!sc || !R3) return;
  const vw = $("#r3view");
  if (vw) vw.style.perspective = (R3.persp || 2600) + "px";
  sc.style.transform = `translateZ(${-R3.d}px) rotateX(${R3.tilt}deg) rotateZ(${R3.spin}deg) scale(${R3.z})`;
  sc.style.setProperty("--sp", R3.spin + "deg");
  sc.style.setProperty("--tl", R3.tilt + "deg");
  sc.style.setProperty("--zs", 1 / R3.z);
  requestAnimationFrame(r3LabelsPlace);
  // hide the walls between the eye and the room (their inside faces away from us)
  const s = (R3.spin * Math.PI) / 180,
    eye = [Math.sin(s), -Math.cos(s)]; // view direction projected on the floor (plan coords)
  (R3.walls || []).forEach((w) => {
    const el = document.querySelector(`.r3wall[data-w="${w.i}"]`);
    if (!el) return;
    // a wall whose inside normal points the same way we look is in front of the room
    const dot = w.nin[0] * eye[0] + w.nin[1] * eye[1];
    el.style.opacity = R3.tilt < 8 ? 1 : dot < -0.2 ? 0.08 : 1;
  });
}
function r3Modal() {
  if (!P || !P.plan) return toast(r3t("need"), false);
  try {
    if (typeof planAutoBuild === "function") planAutoBuild();
  } catch (e) {}
  R3 = { spin: -30, tilt: 55, z: 1, d: 300, persp: 2600, walls: [] };
  modal(
    `<h3>🧊 ${r3t("t")} · ${esc(P.name || "")}</h3><p class="hint">${r3t("hint")}</p><div class="r3view nopull" id="r3view"><div class="r3scene" id="r3scene">${r3Build()}</div></div><div class="btns"><button class="btn" data-act="r3v:iso">${r3t("v_iso")}</button><button class="btn" data-act="r3v:top">${r3t("v_top")}</button><button class="btn" data-act="r3v:in">${r3t("v_in")}</button><button class="btn" id="r3dimb" data-act="r3Dims">📏 ${r3t("dims")}</button><button class="btn p" data-act="closeModal">${t("done")}</button></div>`,
  );
  r3Apply();
  const v = $("#r3view"),
    tp = new Map();
  let pin = null;
  v.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    v.setPointerCapture(e.pointerId);
    tp.set(e.pointerId, [e.clientX, e.clientY]);
    if (tp.size === 2) {
      const [a, b] = [...tp.values()];
      pin = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: R3.z };
    }
  });
  v.addEventListener("pointermove", (e) => {
    const l = tp.get(e.pointerId);
    if (!l) return;
    tp.set(e.pointerId, [e.clientX, e.clientY]);
    if (tp.size === 2 && pin) {
      const [a, b] = [...tp.values()];
      R3.z = Math.max(
        0.4,
        Math.min(4, (pin.z * Math.hypot(a[0] - b[0], a[1] - b[1])) / pin.d),
      );
    } else if (tp.size === 1) {
      R3.spin += (e.clientX - l[0]) * 0.4;
      R3.tilt = Math.max(0, Math.min(88, R3.tilt - (e.clientY - l[1]) * 0.3));
    }
    r3Apply();
  });
  const up = (e) => {
    tp.delete(e.pointerId);
    if (tp.size < 2) pin = null;
  };
  v.addEventListener("pointerup", up);
  v.addEventListener("pointercancel", up);
  v.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      R3.z = Math.max(0.4, Math.min(4, R3.z * (e.deltaY < 0 ? 1.1 : 0.9)));
      r3Apply();
    },
    { passive: false },
  );
}
{
  const a0 = act;
  act = function (a, arg) {
    if (a === "r3Modal") return r3Modal();
    if (a === "r3Dims") {
      const v = $("#r3view");
      if (v) v.classList.toggle("nodims");
      const b = $("#r3dimb");
      if (b) b.classList.toggle("on", v && !v.classList.contains("nodims"));
      return;
    }
    if (a === "r3v" && R3) {
      if (arg === "top") Object.assign(R3, { tilt: 0, z: 1, persp: 2600 });
      else if (arg === "in")
        Object.assign(R3, { tilt: 78, z: 1.7, persp: 1300 });
      else Object.assign(R3, { tilt: 55, spin: -30, z: 1, persp: 2600 });
      return r3Apply();
    }
    return a0.apply(this, arguments);
  };
}
/* entry points: plan sheet, Share menu, client view */
{
  const sm = shareMenu;
  shareMenu = function () {
    const r = sm.apply(this, arguments);
    const rows = $("#mbody .lprows"),
      cl = rows && rows.querySelector('[data-act="client"]');
    if (P && P.plan) {
      const h = `<button class="lprow" data-act="r3Modal"><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z M12 12l8-4.5 M12 12v9 M12 12L4 7.5"/></svg><span><b>${r3t("btn")}</b><small>${r3t("btnD")}</small></span></button>`;
      if (cl) cl.insertAdjacentHTML("afterend", h);
      else if (rows) rows.insertAdjacentHTML("afterbegin", h);
    }
    return r;
  };
}
{
  const ps = planSheet;
  planSheet = function () {
    let h = ps.apply(this, arguments);
    const V = S.plan || {};
    if (
      typeof h === "string" &&
      V.sel == null &&
      V.wsel == null &&
      !V.fresh &&
      !h.includes('data-act="r3Modal"')
    )
      h = h.replace(
        /(<button[^>]*data-act="pinNew"[^>]*>[\s\S]*?<\/button>)/,
        `$1<button class="btn" data-act="r3Modal">🧊 ${r3t("btn")}</button>`,
      );
    return h;
  };
}
{
  const rt = renderTools;
  renderTools = function () {
    rt.apply(this, arguments);
    if (S.client && P && P.plan) {
      const el = $("#tools");
      if (el && !el.querySelector('[data-act="r3Modal"]'))
        el.insertAdjacentHTML(
          "afterbegin",
          `<button data-act="r3Modal" class="vbtn">🧊 3D</button>`,
        );
    }
  };
}

/* ---------- pans, curbs, pony walls, benches, tubs, fixtures, glass, doors ---------- */
/* pan local (x from the left facing the back wall, y from the front) → plan */
function r3PanFrame(it, pts) {
  const W = planWall(+it.wall, pts),
    c = +it.c,
    w = +it.w / 2,
    dp = +it.dp || 0,
    P2 = (x, y) => plAt(W, W.flip ? c + w - x : c - w + x, dp - y),
    O = P2(0, 0),
    X = P2(1, 0),
    Y = P2(0, 1);
  return {
    P2,
    O,
    ux: [X[0] - O[0], X[1] - O[1]],
    uy: [Y[0] - O[0], Y[1] - O[1]],
  };
}
const r3Px = (v) => v.toFixed(2);
/* a colour a bit lighter / darker: faces turned away from the light are darker */
function r3Shade(hex, f) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
  if (!m) return hex;
  const n = parseInt(m[1], 16),
    c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) =>
      Math.max(
        0,
        Math.min(255, Math.round(f >= 1 ? v + (255 - v) * (f - 1) : v * f)),
      ),
    );
  return `rgb(${c.join(",")})`;
}
const R3_LIGHT = [-0.55, 0.83]; // light from the upper left of the plan
function r3Lit(A, B) {
  const d = [B[0] - A[0], B[1] - A[1]],
    L = Math.hypot(d[0], d[1]) || 1,
    n = [-d[1] / L, d[0] / L]; // a side's outward normal (polygons go counter-clockwise)
  return 0.82 + 0.16 * (n[0] * R3_LIGHT[0] + n[1] * R3_LIGHT[1]);
}
/* tile drawn with plain rectangles (Safari shows no SVG patterns inside 3D) */
function r3TileRects(L, H, T, col) {
  const w = Math.max(0.5, +(T && T.w) || 12),
    h = Math.max(0.5, +(T && T.h) || 12),
    g = Math.max(0.06, +(T && T.g) || 0.125),
    rot = T && T.rot,
    tw = rot ? h : w,
    th = rot ? w : h,
    nx = Math.ceil(L / (tw + g)),
    ny = Math.ceil(H / (th + g));
  if (nx * ny > 900) return `<rect width="${L}" height="${H}" fill="${col}"/>`;
  let r = `<rect width="${L}" height="${H}" fill="#9d978b"/>`;
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const x = i * (tw + g),
        y = H - (j + 1) * (th + g) + g;
      r += `<rect x="${x.toFixed(2)}" y="${Math.max(0, y).toFixed(2)}" width="${Math.min(tw, L - x).toFixed(2)}" height="${Math.min(th, y < 0 ? th + y : th).toFixed(2)}" fill="${col}"/>`;
    }
  return r;
}
/* a vertical face from plan point A to B, z0..z1 (inches).
   look: { col, tile (T) , extra (svg in 0..L × 0..H, y down), op } */
function r3Face(A, B, z0, z1, K, cx, cy, look) {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]),
    H = z1 - z0;
  if (L < 0.2 || H < 0.05) return "";
  const ang = (Math.atan2(-(B[1] - A[1]), B[0] - A[0]) * 180) / Math.PI,
    lit = look.flat ? 1 : r3Lit(A, B),
    col = r3Shade(look.col || "#eeeeee", lit),
    body = look.tile
      ? r3TileRects(L, H, look.tile, col)
      : `<rect width="${L}" height="${H}" fill="${look.rgba || col}"/>`;
  return `<div class="r3face" style="width:${r3Px(L * K)}px;height:${r3Px(H * K)}px;${look.op != null ? `opacity:${look.op};` : ""}transform:translate3d(${r3Px((A[0] - cx) * K)}px,${r3Px((-A[1] + cy) * K)}px,${r3Px(z0 * K)}px) rotateZ(${ang}deg) rotateX(-90deg) translateY(${r3Px(-H * K)}px)"><svg viewBox="0 0 ${L} ${H}" preserveAspectRatio="none" width="100%" height="100%">${body}${look.extra ? look.extra(L, H) : ""}<rect width="${L}" height="${H}" fill="none" stroke="${look.edge || "rgba(0,0,0,.22)"}" stroke-width="${look.ew || Math.max(L, H) / 160}"/></svg></div>`;
}
/* a flat polygon at height z; inner = extra svg in plan coords (x, -y) */
function r3Top(poly, z, K, cx, cy, look) {
  const bb = bboxOf(poly),
    w = bb.x1 - bb.x0,
    h = bb.y1 - bb.y0;
  if (w < 0.2 || h < 0.2) return "";
  const pts = poly.map((q) => `${q[0]},${-q[1]}`).join(" ");
  let body = `<polygon points="${pts}" fill="${look.rgba || r3Shade(look.col || "#eeeeee", 1.06)}"/>`;
  if (look.tile) {
    const id = "r3c" + (r3Top.n = (r3Top.n || 0) + 1);
    body = `<defs><clipPath id="${id}"><polygon points="${pts}"/></clipPath></defs><g clip-path="url(#${id})"><g transform="translate(${bb.x0} ${-bb.y1})">${r3TileRects(w, h, look.tile, r3Shade(look.col, 1.06))}</g></g>`;
  }
  return `<div class="r3face" style="width:${r3Px(w * K)}px;height:${r3Px(h * K)}px;transform:translate3d(${r3Px((bb.x0 - cx) * K)}px,${r3Px((-bb.y1 + cy) * K)}px,${r3Px(z * K)}px)"><svg viewBox="${bb.x0} ${-bb.y1} ${w} ${h}" preserveAspectRatio="none" width="100%" height="100%">${body}${look.inner || ""}<polygon points="${pts}" fill="none" stroke="rgba(0,0,0,.28)" stroke-width="${Math.max(w, h) / 160}"/></svg></div>`;
}
/* a prism: polygon (counter-clockwise) from z0 to z1; faceLook(i) may override per side */
function r3Box(poly, z0, z1, K, cx, cy, look, top, faceLook) {
  if (sArea(poly) < 0) poly = poly.slice().reverse();
  let h = "";
  for (let i = 0; i < poly.length; i++)
    h += r3Face(
      poly[i],
      poly[(i + 1) % poly.length],
      z0,
      z1,
      K,
      cx,
      cy,
      (faceLook && faceLook(i, poly)) || look,
    );
  h += r3Top(poly, z1, K, cx, cy, top || look);
  return h;
}
function r3Ell(cx0, cy0, rx, ry, n) {
  const out = [];
  for (let k = 0; k < (n || 16); k++) {
    const a = (k / (n || 16)) * Math.PI * 2;
    out.push([cx0 + rx * Math.cos(a), cy0 + ry * Math.sin(a)]);
  }
  return out;
}
/* an item's own frame on the plan: u along its width from its left end, v out from the wall */
function r3Frame(it, pts) {
  const W = planWall(+it.wall, pts),
    c = +it.c,
    w = +it.w;
  return (u, v) => plAt(W, c - w / 2 + u, v);
}
const R3COL = {
  white: "#fbfbf9",
  wood: "#b98d63",
  stone: "#e7e3da",
  metal: "#cfd3d6",
  dark: "#8f8a80",
};
/* simple, recognisable fixtures */
function r3Fixture(it, pts, K, cx, cy) {
  const F = r3Frame(it, pts),
    w = +it.w || 0,
    d = +it.dp || 0,
    z0 = +it.z || 0,
    hh = +it.h || 0,
    R = (u0, v0, u1, v1) => [F(u0, v0), F(u1, v0), F(u1, v1), F(u0, v1)],
    W0 = { col: R3COL.white };
  let h = "";
  if (it.k === "tub") {
    const acr = it.acr === "acr",
      rim = acr ? 2 : 3.5,
      basin = R(rim, rim, w - rim, d - rim)
        .map((q) => `${q[0]},${-q[1]}`)
        .join(" "),
      dr = F(acr ? w / 2 : rim + 4, d / 2);
    h += r3Box(R(0, 0, w, d), z0, z0 + hh, K, cx, cy, W0, {
      col: R3COL.white,
      inner: `<polygon points="${basin}" fill="#e9ecee" stroke="#c9cdd0" stroke-width="0.6" stroke-linejoin="round"/><circle cx="${dr[0]}" cy="${-dr[1]}" r="1.1" fill="#9aa0a4"/>`,
    });
    return h;
  }
  if (it.k === "toilet") {
    // tank at the wall, the bowl in front, a seat on top
    h += r3Box(R(1, 0.5, w - 1, 8), 15, Math.max(16, hh), K, cx, cy, W0);
    const bowl = r3Ell(
        w / 2,
        8 + (d - 8) / 2 - 0.5,
        w / 2 - 2.5,
        (d - 8) / 2,
        14,
      ).map((q) => F(q[0], q[1])),
      ped = r3Ell(
        w / 2,
        8 + (d - 8) / 2 - 2,
        w / 2 - 5,
        (d - 8) / 2 - 4,
        10,
      ).map((q) => F(q[0], q[1])),
      hole = r3Ell(
        w / 2,
        8 + (d - 8) / 2,
        w / 2 - 5,
        (d - 8) / 2 - 3.5,
        14,
      ).map((q) => F(q[0], q[1]));
    h += r3Box(ped, 0, 9, K, cx, cy, W0);
    h += r3Box(bowl, 9, 15, K, cx, cy, W0, {
      col: R3COL.white,
      inner: `<polygon points="${hole.map((q) => `${q[0]},${-q[1]}`).join(" ")}" fill="#dfe3e5" stroke="#b9bec2" stroke-width="0.5"/>`,
    });
    return h;
  }
  if (it.k === "vanity" || it.k === "cab") {
    const top = Math.max(1, hh - 1.25),
      wood = { col: R3COL.wood },
      front = (i, poly) => {
        // the front side (away from the wall) gets doors
        const A = poly[i],
          B = poly[(i + 1) % poly.length],
          m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2],
          back = F(w / 2, 0);
        if (Math.hypot(m[0] - back[0], m[1] - back[1]) < d * 0.75) return null;
        const n = Math.max(
          1,
          Math.round(Math.hypot(B[0] - A[0], B[1] - A[1]) / 18),
        );
        return {
          col: R3COL.wood,
          extra: (L, H) => {
            let e = "";
            for (let k = 0; k < n; k++) {
              const x0 = (k * L) / n + 0.8,
                x1 = ((k + 1) * L) / n - 0.8;
              e += `<rect x="${x0}" y="1.2" width="${x1 - x0}" height="${H - 5}" fill="none" stroke="rgba(60,35,15,.45)" stroke-width="0.5"/><rect x="${k % 2 ? x0 + 1.5 : x1 - 2}" y="${H * 0.25}" width="0.5" height="5" fill="#5b4a3a"/>`;
            }
            return (
              e +
              `<rect x="0" y="${H - 4}" width="${L}" height="4" fill="rgba(0,0,0,.18)"/>`
            );
          },
        };
      };
    h += r3Box(
      R(0.5, 0, w - 0.5, d - 0.5),
      0,
      top,
      K,
      cx,
      cy,
      wood,
      null,
      front,
    );
    const sink =
      it.k === "vanity"
        ? (() => {
            const e = r3Ell(
                w / 2,
                d / 2 + 0.5,
                Math.min(8, w / 2 - 3),
                Math.min(6, d / 2 - 3),
                16,
              ).map((q) => F(q[0], q[1])),
              f = F(w / 2, 2.2);
            return `<polygon points="${e.map((q) => `${q[0]},${-q[1]}`).join(" ")}" fill="#f4f6f7" stroke="#b9bec2" stroke-width="0.6"/><circle cx="${f[0]}" cy="${-f[1]}" r="0.9" fill="#9aa0a4"/>`;
          })()
        : "";
    h += r3Box(
      R(0, 0, w, d),
      top,
      hh,
      K,
      cx,
      cy,
      { col: R3COL.stone },
      { col: R3COL.stone, inner: sink },
    );
    if (it.k === "vanity")
      h += r3Box(R(w / 2 - 0.6, 1.4, w / 2 + 0.6, 2.6), hh, hh + 7, K, cx, cy, {
        col: R3COL.metal,
      });
    return h;
  }
  if (it.k === "mirror") {
    h += r3Face(F(0, 0.6), F(w, 0.6), z0, z0 + hh, K, cx, cy, {
      col: "#dce6ea",
      flat: 1,
      edge: "#8f8a80",
      ew: 0.8,
      extra: (L, H) =>
        `<path d="M${L * 0.15} ${H * 0.85}L${L * 0.45} ${H * 0.15}" stroke="rgba(255,255,255,.7)" stroke-width="${L / 30}"/>`,
    });
    return h;
  }
  const col = {
    ucab: R3COL.wood,
    fridge: R3COL.metal,
    range: R3COL.metal,
    shelf: R3COL.stone,
  }[it.k];
  if (col && hh > 0) h += r3Box(R(0, 0, w, d), z0, z0 + hh, K, cx, cy, { col });
  return h;
}
function r3Items(pts, K, cx, cy) {
  const pl = P.plan;
  let h = "";
  const surfTile = (pre) => {
    const s2 = P.surfaces.find((x) => (x.fromPlan || "").startsWith(pre));
    return s2 ? s2.tile : null;
  };
  const tileLook = (T) => ({
    col: "#c8d9ec",
    tile: T || { w: 12, h: 12, g: 0.125 },
  });
  pl.items.forEach((it) => {
    const Kd = PL_KINDS[it.k] || {};
    try {
      if (it.k === "shower") {
        const cb = planCurbOf(it),
          pan = P.surfaces.find((x) => x.fromPlan === "it" + it.id);
        if (cb && pan) {
          const F = r3PanFrame(it, pts),
            len = Math.min(+cb.len || +it.w, +it.w),
            q = [F.P2(0, 0), F.P2(len, 0), F.P2(len, -cb.w), F.P2(0, -cb.w)];
          h += r3Box(q, 0, +pan.curb.h || 4.5, K, cx, cy, tileLook(pan.tile));
        }
        return;
      }
      if (it.k === "glass") {
        const g = planGlassEnds(it),
          z0 = +it.z || 0;
        h += r3Face(g.A, g.B, z0, z0 + (+it.h || 76), K, cx, cy, {
          rgba: "rgba(170,215,235,.42)",
          flat: 1,
          edge: "#7d9aa8",
          ew: 0.9,
        });
        return;
      }
      if (it.k === "pony") {
        h += r3Box(
          planFoot(it, pts),
          0,
          ponyDims(it).H,
          K,
          cx,
          cy,
          tileLook(surfTile(`pony:${it.id}:`)),
        );
        return;
      }
      if (it.k === "bench") {
        h += r3Box(
          planFoot(it, pts),
          0,
          +it.h || 18,
          K,
          cx,
          cy,
          tileLook(surfTile(`bench:${it.id}:`)),
        );
        return;
      }
      if (Kd.inwall || Kd.pt || Kd.el || Kd.ceil || Kd.floor) return;
      h += r3Fixture(it, pts, K, cx, cy);
    } catch (e) {
      console.error(e);
    }
  });
  return h;
}

/* ---------- sizes, facing the eye ---------- */
function r3Lab(P3, txt, K, cx, cy, cls) {
  // an invisible anchor in 3D; the label itself is drawn flat on top (never hidden by walls)
  return `<div class="r3lab ${cls || ""}" data-t="${esc(txt)}" style="transform:translate3d(${r3Px((P3[0] - cx) * K)}px,${r3Px((-P3[1] + cy) * K)}px,${r3Px(P3[2] * K)}px)"></div>`;
}
function r3LabelsPlace() {
  const v = $("#r3view");
  if (!v) return;
  let ov = $("#r3ov");
  if (!ov) {
    ov = document.createElement("div");
    ov.id = "r3ov";
    ov.className = "noemo";
    v.appendChild(ov);
  }
  const vr = v.getBoundingClientRect(),
    an = [...v.querySelectorAll(".r3lab")];
  while (ov.children.length < an.length)
    ov.appendChild(document.createElement("span"));
  an.forEach((a, i) => {
    const r = a.getBoundingClientRect(),
      sp = ov.children[i];
    sp.className = a.className.replace("r3lab", "r3l");
    sp.textContent = a.dataset.t;
    sp.style.left = r.left - vr.left + "px";
    sp.style.top = r.top - vr.top + "px";
    sp.style.visibility = "";
  });
  // labels that would sit on top of each other: keep the more useful one
  const pri = (el) =>
    el.classList.contains("it")
      ? 0
      : el.classList.contains("ni")
        ? 1
        : el.classList.contains("th")
          ? 2
          : 3;
  const els = [...ov.children]
      .slice(0, an.length)
      .sort((a, b) => pri(a) - pri(b)),
    kept = [];
  els.forEach((el) => {
    const r = el.getBoundingClientRect();
    if (
      kept.some(
        (k) =>
          r.left < k.right + 2 &&
          r.right > k.left - 2 &&
          r.top < k.bottom + 2 &&
          r.bottom > k.top - 2,
      )
    )
      el.style.visibility = "hidden";
    else kept.push(r);
  });
}
function r3Labels(pts, K, cx, cy, H) {
  const pl = P.plan,
    zones = planZones(pts);
  let h = "";
  for (let i = 0; i < pts.length; i++) {
    const W = planWall(i, pts),
      m = plAt(W, W.L / 2, 10);
    h += r3Lab([m[0], m[1], 0.5], fmt(W.L), K, cx, cy, "wl");
    // tile height on this wall
    const w = pl.walls[i] || {},
      zs = zones.filter((z) => z.wall === i),
      top = w.tile
        ? +w.tileH || H
        : zs.length
          ? Math.max(...zs.map((z) => z.z1))
          : 0;
    if (top > 0) {
      const zx = zs.length ? (zs[0].x0 + zs[0].x1) / 2 : W.L / 2,
        q = plAt(W, W.cx(zx), 2);
      h += r3Lab([q[0], q[1], top], "↕ " + fmt(top), K, cx, cy, "th");
    }
    // niches and their height
    P.surfaces
      .filter(
        (s2) =>
          s2.plOrg &&
          (s2.fromPlan === "w" + i || (s2.fromPlan || "").startsWith(`z${i}:`)),
      )
      .forEach((s2) =>
        (s2.openings || [])
          .filter((o) => o.type === "niche")
          .forEach((o) => {
            const ex = s2.plOrg[0] + +o.x + +o.w / 2,
              ez = s2.plOrg[1] + +o.y + +o.h / 2,
              q = plAt(W, W.cx(ex), 2);
            h += r3Lab(
              [q[0], q[1], ez],
              `${fmt(+o.w)}×${fmt(+o.h)} · ↑${fmt(s2.plOrg[1] + +o.y)}`,
              K,
              cx,
              cy,
              "ni",
            );
          }),
      );
  }
  pl.items.forEach((it) => {
    try {
      if (it.k === "shower") {
        const F = r3PanFrame(it, pts),
          c = F.P2(+it.w / 2, (+it.dp || 0) / 2),
          cb = planCurbOf(it),
          pan = P.surfaces.find((x) => x.fromPlan === "it" + it.id);
        h += r3Lab(
          [c[0], c[1], 1],
          `${fmt(+it.w)} × ${fmt(+it.dp)}`,
          K,
          cx,
          cy,
          "it",
        );
        if (cb && pan) {
          const q = F.P2(Math.min(+cb.len || +it.w, +it.w) / 2, -cb.w / 2);
          h += r3Lab(
            [q[0], q[1], (+pan.curb.h || 4.5) + 2],
            `${lang === "ru" ? "бордюр" : "curb"} ${fmt(+pan.curb.h || 4.5)}`,
            K,
            cx,
            cy,
            "it",
          );
        }
        return;
      }
      if (it.k === "pony" || it.k === "bench" || it.k === "tub") {
        const ft = planFoot(it, pts),
          b = bboxOf(ft),
          zt = it.k === "pony" ? ponyDims(it).H : +it.h || 0,
          name = (typeof pt === "function" ? pt("k_" + it.k) : it.k).replace(
            /\s*\(.*\)/,
            "",
          ),
          d = it.k === "pony" ? ponyDims(it) : null;
        h += r3Lab(
          [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, zt + 3],
          `${name} ${d ? `${fmt(d.L)} × ${fmt(d.H)}` : `↕ ${fmt(zt)}`}`,
          K,
          cx,
          cy,
          "it",
        );
      }
    } catch (e) {}
  });
  return h;
}
