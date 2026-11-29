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
  return h;
}
function r3Apply() {
  const sc = $("#r3scene");
  if (!sc || !R3) return;
  sc.style.transform = `translateZ(${-R3.d}px) rotateX(${R3.tilt}deg) rotateZ(${R3.spin}deg) scale(${R3.z})`;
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
  R3 = { spin: -30, tilt: 58, z: 1, d: 380, walls: [] };
  modal(
    `<h3>🧊 ${r3t("t")} · ${esc(P.name || "")}</h3><p class="hint">${r3t("hint")}</p><div class="r3view nopull" id="r3view"><div class="r3scene" id="r3scene">${r3Build()}</div></div><div class="btns"><button class="btn" data-act="r3v:iso">${r3t("v_iso")}</button><button class="btn" data-act="r3v:top">${r3t("v_top")}</button><button class="btn" data-act="r3v:in">${r3t("v_in")}</button><button class="btn p" data-act="closeModal">${t("done")}</button></div>`,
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
    if (a === "r3v" && R3) {
      if (arg === "top") Object.assign(R3, { tilt: 0, z: 1 });
      else if (arg === "in") Object.assign(R3, { tilt: 80, z: 1.9 });
      else Object.assign(R3, { tilt: 58, spin: -30, z: 1 });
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
