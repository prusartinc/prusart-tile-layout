/* © 2026 PrusArt Inc. All rights reserved. Proprietary software — see LICENSE. */
"use strict";
/* ================= a photo or drawing under the room plan =================
   Take a photo of the GC's drawing or a paper sketch. 1) Mark two points of a
   known size and type it (scale). 2) Tap the corners of the room on the
   picture: the room is made in real sizes (straightened to 90° / 45°,
   rounded to 1/4″). The picture then shows faintly under the plan, can be
   hidden or removed. The picture stays on this device (key "planbg:<id>");
   the plan keeps where it sits (P.plan.bg). */

const ULT = {
  ru: {
    btn: "Фото или чертёж под план",
    btnD: "обвести стены по фото чертежа или эскиза",
    pick: "Выбрать фото",
    t: "Обвести по фото",
    s1: "Шаг 1. Нажми на две точки, расстояние между которыми знаешь (например, концы стены 60″).",
    s1b: "Сколько между точками?",
    s2: "Шаг 2. Ставь углы комнаты по очереди. Нажми на первую точку — контур замкнётся.",
    next: "Дальше",
    done: "Готово",
    undo: "Точка",
    again: "Заново",
    needD: "Введи расстояние",
    need3: "Нужно минимум 3 угла",
    made: "Комната по фото готова. Размеры примерные — проверь рулеткой и введи точные.",
    show: "Показывать фото под планом",
    op: "Прозрачность фото",
    del: "Убрать фото",
    redo: "Обвести заново",
    noImg: "Фото не найдено на этом устройстве.",
    replaceQ:
      "Заменить комнату контуром с фото? Двери, поддон и остальное на плане будут удалены.",
    zoom: "Приблизь двумя пальцами, чтобы точнее попасть в угол.",
  },
  en: {
    btn: "Photo or drawing under the plan",
    btnD: "trace the walls over a photo of a drawing or sketch",
    pick: "Pick a photo",
    t: "Trace over a photo",
    s1: "Step 1. Tap two points whose distance you know (e.g. the ends of a 60″ wall).",
    s1b: "Distance between the points?",
    s2: "Step 2. Tap the room corners in order. Tap the first point to close it.",
    next: "Next",
    done: "Done",
    undo: "Point",
    again: "Start over",
    needD: "Type the distance",
    need3: "At least 3 corners",
    made: "The room from the photo is ready. Sizes are approximate — check with a tape and type the real ones.",
    show: "Show the photo under the plan",
    op: "Photo opacity",
    del: "Remove the photo",
    redo: "Trace again",
    noImg: "The photo isn't on this device.",
    replaceQ:
      "Replace the room with the outline from the photo? Doors, the pan and the rest of the plan will be removed.",
    zoom: "Zoom in with two fingers to hit the corners more exactly.",
  },
};
const ult = (k) => (ULT[lang === "ru" ? "ru" : "en"] || ULT.en)[k] || k;
const ulKey = (pid) => "planbg:" + (pid || (P && P.id));
let ULBG = { pid: null, url: null, w: 0, h: 0 };
async function ulLoad() {
  if (!P) return null;
  if (ULBG.pid === P.id) return ULBG.url;
  let url = null;
  try {
    url = await PHDB.get(ulKey());
  } catch (e) {}
  ULBG = { pid: P.id, url, w: 0, h: 0 };
  if (url) {
    const im = await new Promise((r) => {
      const i = new Image();
      i.onload = () => r(i);
      i.onerror = () => r(null);
      i.src = url;
    });
    if (im) {
      ULBG.w = im.naturalWidth;
      ULBG.h = im.naturalHeight;
    }
  }
  return url;
}

/* ---------- the tracing screen ---------- */
let UL = null;
function ulStart() {
  modal(
    `<h3>📐 ${ult("t")}</h3><p class="hint">${ult("btnD")}</p><label class="btn p">${ult("pick")}<input type="file" accept="image/*" id="ulin" hidden></label>`,
  );
  $("#ulin").addEventListener("change", async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const url = await photoShrink(f);
    if (!url) return;
    await PHDB.put(ulKey(), url);
    ULBG = { pid: P.id, url, w: 0, h: 0 };
    await new Promise((r) => {
      const i = new Image();
      i.onload = () => {
        ULBG.w = i.naturalWidth;
        ULBG.h = i.naturalHeight;
        r();
      };
      i.onerror = r;
      i.src = url;
    });
    ulTrace();
  });
}
async function ulTrace() {
  const url = await ulLoad();
  if (!url || !ULBG.w) return toast(ult("noImg"), false);
  UL = { step: 1, cal: [], pts: [], s: 0, z: 1, tx: 0, ty: 0 };
  modal(
    `<h3>📐 ${ult("t")}</h3><p class="hint" id="ulhint"></p><div class="ulwrap nopull"><svg id="ulsvg" viewBox="0 0 ${ULBG.w} ${ULBG.h}" preserveAspectRatio="xMidYMid meet"><g id="ulg"><image href="${url}" x="0" y="0" width="${ULBG.w}" height="${ULBG.h}"/><g id="ulov"></g></g></svg></div><div id="ulctl"></div>`,
  );
  ulRender();
  const svg = $("#ulsvg"),
    pt2 = (e) => {
      const m = $("#ulg").getScreenCTM();
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
      return [p.x, p.y];
    },
    touches = new Map();
  let pinch = null,
    downAt = null;
  svg.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    svg.setPointerCapture(e.pointerId);
    touches.set(e.pointerId, [e.clientX, e.clientY]);
    if (touches.size === 2) {
      const [a, b] = [...touches.values()];
      pinch = {
        d: Math.hypot(a[0] - b[0], a[1] - b[1]),
        z: UL.z,
        tx: UL.tx,
        ty: UL.ty,
        m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
      };
      downAt = null;
    } else downAt = { x: e.clientX, y: e.clientY, p: pt2(e), moved: false };
  });
  svg.addEventListener("pointermove", (e) => {
    if (!touches.has(e.pointerId)) return;
    touches.set(e.pointerId, [e.clientX, e.clientY]);
    const r = svg.getBoundingClientRect(),
      k = ULBG.w / Math.max(1, r.width); // image px per screen px at z=1 (width-fit)
    if (pinch && touches.size === 2) {
      const [a, b] = [...touches.values()],
        d = Math.hypot(a[0] - b[0], a[1] - b[1]),
        m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      UL.z = Math.max(1, Math.min(8, (pinch.z * d) / Math.max(1, pinch.d)));
      UL.tx = pinch.tx + ((m[0] - pinch.m[0]) * k) / UL.z;
      UL.ty = pinch.ty + ((m[1] - pinch.m[1]) * k) / UL.z;
      ulView();
    } else if (
      downAt &&
      Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 8
    ) {
      // one finger drag pans when zoomed in
      if (UL.z > 1) {
        UL.tx += ((e.clientX - downAt.x) * k) / UL.z;
        UL.ty += ((e.clientY - downAt.y) * k) / UL.z;
        downAt.x = e.clientX;
        downAt.y = e.clientY;
        ulView();
      }
      downAt.moved = true;
    }
  });
  const up = (e) => {
    touches.delete(e.pointerId);
    if (touches.size < 2) pinch = null;
    if (!downAt || downAt.moved) return (downAt = null);
    ulTap(downAt.p);
    downAt = null;
  };
  svg.addEventListener("pointerup", up);
  svg.addEventListener("pointercancel", (e) => {
    touches.delete(e.pointerId);
    pinch = null;
    downAt = null;
  });
}
function ulView() {
  const g = $("#ulg");
  if (!g) return;
  const cx = ULBG.w / 2,
    cy = ULBG.h / 2;
  g.setAttribute(
    "transform",
    `translate(${cx + UL.tx} ${cy + UL.ty}) scale(${UL.z}) translate(${-cx} ${-cy})`,
  );
  ulRender();
}
function ulTap(p) {
  if (UL.step === 1) {
    if (UL.cal.length >= 2) UL.cal = [];
    UL.cal.push(p);
  } else {
    const P0 = UL.pts[0],
      r = ULBG.w / 40 / UL.z;
    if (UL.pts.length >= 3 && Math.hypot(p[0] - P0[0], p[1] - P0[1]) < r)
      return ulApply();
    UL.pts.push(p);
  }
  ulRender();
}
function ulRender() {
  const ov = $("#ulov");
  if (!ov) return;
  const r = ULBG.w / 120 / UL.z,
    sw = ULBG.w / 300 / UL.z;
  let h = "";
  if (UL.step === 1) {
    if (UL.cal.length === 2)
      h += `<line x1="${UL.cal[0][0]}" y1="${UL.cal[0][1]}" x2="${UL.cal[1][0]}" y2="${UL.cal[1][1]}" stroke="#2f6fab" stroke-width="${sw * 1.5}"/>`;
    h += UL.cal
      .map(
        (q) =>
          `<circle cx="${q[0]}" cy="${q[1]}" r="${r}" fill="#2f6fab" stroke="#fff" stroke-width="${sw}"/>`,
      )
      .join("");
  } else {
    if (UL.pts.length > 1)
      h += `<polyline points="${UL.pts.map((q) => q.join(",")).join(" ")}" fill="none" stroke="#b4441b" stroke-width="${sw * 1.5}"/>`;
    h += UL.pts
      .map(
        (q, i) =>
          `<circle cx="${q[0]}" cy="${q[1]}" r="${i === 0 ? r * 1.5 : r}" fill="${i === 0 ? "#161512" : "#b4441b"}" stroke="#fff" stroke-width="${sw}"/>`,
      )
      .join("");
  }
  ov.innerHTML = h;
  const hint = $("#ulhint"),
    ctl = $("#ulctl");
  if (!hint || !ctl) return;
  if (UL.step === 1) {
    hint.textContent = ult("s1") + " " + ult("zoom");
    if (UL.cal.length === 2 && !$("#uldist"))
      ctl.innerHTML = `<div class="grid"><label class="f w2"><span>${ult("s1b")}</span><input id="uldist" inputmode="decimal" placeholder="60"></label></div><div class="btns"><button class="btn p" data-act="ulNext">${ult("next")}</button><button class="btn" data-act="ulAgain">${ult("again")}</button></div>`;
    else if (UL.cal.length < 2) ctl.innerHTML = "";
  } else {
    hint.textContent = ult("s2");
    if (!$("#uldone"))
      ctl.innerHTML = `<div class="btns"><button class="btn" data-act="ulUndo">↶ ${ult("undo")}</button><button class="btn" data-act="ulAgain">${ult("again")}</button><button class="btn p" id="uldone" data-act="ulDone">${ult("done")}</button></div>`;
  }
}
function ulNext() {
  const v = parseLen(($("#uldist") || {}).value || "");
  if (!(v > 0)) return toast(ult("needD"), false);
  const [a, b] = UL.cal,
    d = Math.hypot(a[0] - b[0], a[1] - b[1]);
  if (!(d > 2)) return;
  UL.s = v / d; // inches per image px
  UL.step = 2;
  $("#ulctl").innerHTML = "";
  ulRender();
}
function ulApply() {
  if (UL.pts.length < 3) return toast(ult("need3"), false);
  const pl = planEnsure();
  if (pl.items.length && !confirm(ult("replaceQ"))) return;
  bkBefore(ult("t"));
  // image px → inches, y up
  let pts = UL.pts.map((q) => [q[0] * UL.s, -q[1] * UL.s]);
  if (sArea(pts) < 0) pts = pts.slice().reverse();
  const i0 = pts.reduce(
    (bi, q, i) =>
      q[1] < pts[bi][1] - 1e-6 ||
      (Math.abs(q[1] - pts[bi][1]) < 1e-6 && q[0] < pts[bi][0])
        ? i
        : bi,
    0,
  );
  pts = pts.slice(i0).concat(pts.slice(0, i0));
  const O = pts[0];
  ptsToWalk(
    pl.room,
    pts.map((q) => [q[0] - O[0], q[1] - O[1]]),
  );
  // straighten: turns near a multiple of 45° snap to it; sizes to 1/4″
  pl.room.segs.forEach((g) => {
    const a = +g.a || 0,
      s45 = Math.round(a / 45) * 45;
    if (Math.abs(a - s45) <= 7) g.a = s45;
    g.l = Math.max(1, Math.round(g.l * 4) / 4);
  });
  {
    // the first wall's direction snaps too
    const a0 = +pl.room.a0 || 0,
      s0 = Math.round(a0 / 45) * 45;
    if (Math.abs(a0 - s0) <= 7) pl.room.a0 = s0;
  }
  closeWalk(pl.room);
  pl.walls = pl.room.segs.map(() => ({ th: 4.5, tile: false, tileH: null }));
  pl.items = [];
  P.surfaces.forEach((s2) => {
    if (/^(w|z)\d+/.test(s2.fromPlan || "")) delete s2.fromPlan;
  });
  // where the picture sits on the plan: image (0,0) is the top-left corner
  // walkPoly moves the room so its lowest-left corner is at 0,0: follow it
  const Z = walkPoly(pl.room).pts[0];
  pl.bg = {
    on: true,
    x: -O[0] + Z[0],
    y: -O[1] + Z[1],
    w: ULBG.w * UL.s,
    h: ULBG.h * UL.s,
    op: 0.45,
  };
  planEnsure();
  UL = null;
  const V = S.plan;
  if (V) {
    V.fresh = false;
    V.sel = V.wsel = null;
    V.v = "top";
    V.z = 1;
    V.zx = V.zy = 0;
  }
  closeModal();
  saveSoon();
  if (S.plan) renderPlan();
  toast(ult("made"), false);
}
{
  const a0 = act;
  act = function (a) {
    if (a === "ulStart") return ulStart();
    if (a === "ulTrace") return ulTrace();
    if (a === "ulNext") return ulNext();
    if (a === "ulDone") return ulApply();
    if (a === "ulUndo") {
      if (UL) UL.pts.pop();
      return ulRender();
    }
    if (a === "ulAgain") {
      if (UL) {
        UL.step = 1;
        UL.cal = [];
        UL.pts = [];
        $("#ulctl").innerHTML = "";
      }
      return ulRender();
    }
    if (a === "ulDel") {
      if (P && P.plan) delete P.plan.bg;
      PHDB.put(ulKey(), null);
      ULBG = { pid: P && P.id, url: null, w: 0, h: 0 };
      saveSoon();
      return S.plan && renderPlan();
    }
    return a0.apply(this, arguments);
  };
}

/* ---------- the picture under the plan ---------- */
{
  const pts0 = planTopSVG;
  planTopSVG = function () {
    let h = pts0.apply(this, arguments);
    const pl = P && P.plan,
      bg = pl && pl.bg;
    if (!bg || !bg.on || (typeof PLPRINT !== "undefined" && PLPRINT)) return h;
    if (ULBG.pid !== P.id) {
      ulLoad().then((u) => u && S.plan && renderPlan());
      return h;
    }
    if (!ULBG.url) return h;
    // the room may have been rotated by the walk's first direction: the picture keeps its own frame
    const img = `<image href="${ULBG.url}" x="${bg.x}" y="${-bg.y}" width="${bg.w}" height="${bg.h}" opacity="${bg.op == null ? 0.45 : bg.op}" preserveAspectRatio="none" pointer-events="none"/>`;
    // right after the room fill, under the walls
    const i = h.indexOf(`fill="${PLC.fill}"/>`);
    if (i > 0) {
      const j = i + `fill="${PLC.fill}"/>`.length;
      h = h.slice(0, j) + img + h.slice(j);
    }
    return h;
  };
}
/* plan sheet: entry points and the picture settings */
{
  const ps = planSheet;
  planSheet = function () {
    let h = ps.apply(this, arguments);
    const pl = P.plan,
      V = S.plan || {};
    if (!pl || typeof h !== "string") return h;
    const b = `<button class="btn" data-act="ulStart">📷 ${ult("btn")}</button>`;
    // the fresh-plan start screen
    if (h.includes('data-act="plDraw"') && V.fresh)
      h = h.replace(
        /(<button[^>]*data-act="plBlank"[^>]*>[^<]*<\/button>)/,
        `$1${b}`,
      );
    else if (V.sel == null && V.wsel == null) {
      let blk = `<div class="btns">${pl.bg ? "" : b}</div>`;
      if (pl.bg)
        blk = `<p class="hsec">📷 ${ult("btn")}</p>${CHK(ult("show"), "plan.bg.on", 1, "p")}${SEL(ult("op"), "plan.bg.op", [0.2, 0.35, 0.45, 0.6, 0.8], 1, "p", "w2", (o) => Math.round(o * 100) + "%")}<div class="btns"><button class="btn" data-act="ulTrace">${ult("redo")}</button><button class="btn d" data-act="ulDel">${ult("del")}</button></div>`;
      h = h.includes("<!--/room-->")
        ? h.replace("<!--/room-->", blk + "<!--/room-->")
        : h + blk;
    }
    return h;
  };
}
