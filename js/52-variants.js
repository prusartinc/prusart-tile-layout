/* © 2026 PrusArt Inc. All rights reserved. Proprietary software — see LICENSE. */
"use strict";
/* ================= layout variants side by side =================
   For the surface that is open: the layout as it is now, the automatic
   one (biggest smallest piece), a grout joint on the centre, a tile on the
   centre, the tile turned, a different offset. Each is a small picture with
   whole + cut tiles, the smallest piece and how many to order. Tap one to
   use it (undo brings the old one back). Also in "Show the client". */

const VRT = {
  ru: {
    t: "Варианты раскладки",
    btn: "Варианты",
    now: "Сейчас",
    auto: "Крупные края",
    autoD: "приложение подобрало",
    cj: "Шов по центру",
    ct: "Плитка по центру",
    rot: "Плитка повёрнута",
    off3: "Смещение 1/3",
    off2: "Смещение 1/2",
    grid: "Ровно, без смещения",
    tiles: "плиток",
    min: "мин. кусок",
    ord: "заказать",
    best: "крупнее всего",
    fewest: "меньше всего резов",
    hint: "Нажми на вариант — он станет раскладкой. Отменить можно стрелкой ↶.",
    hintC: "Нажми на вариант, который больше нравится.",
    none: "Для этой поверхности вариантов нет.",
    used: "Раскладка изменена",
  },
  en: {
    t: "Layout options",
    btn: "Options",
    now: "Current",
    auto: "Biggest edge pieces",
    autoD: "picked by the app",
    cj: "Joint on the centre",
    ct: "Tile on the centre",
    rot: "Tile turned",
    off3: "Offset 1/3",
    off2: "Offset 1/2",
    grid: "Straight, no offset",
    tiles: "tiles",
    min: "smallest",
    ord: "order",
    best: "biggest pieces",
    fewest: "fewest cuts",
    hint: "Tap an option to use it. Undo ↶ brings the old one back.",
    hintC: "Tap the option you like best.",
    none: "No options for this surface.",
    used: "Layout changed",
  },
};
const vrt = (k) => (VRT[lang === "ru" ? "ru" : "en"] || VRT.en)[k] || k;

/* the ways to lay this surface out; each changes the surface in place */
function varList(s) {
  const T = s.tile,
    L = [
      { k: "now", f: () => {} },
      { k: "auto", f: (x) => autoLayout(x) },
    ];
  const sheet = T.sheet && T.sheet.on && T.shape !== "rect";
  if (sheet) return L.slice(0, 1);
  const ctr = (x, joint) => {
    const b = bboxOf(outerPoly(x));
    centerOn(x, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, joint);
  };
  L.push(
    { k: "cj", f: (x) => ctr(x, true) },
    { k: "ct", f: (x) => ctr(x, false) },
  );
  if (T.shape === "rect" && +T.w !== +T.h)
    L.push({
      k: "rot",
      f: (x) => {
        x.tile.rot = !x.tile.rot;
        autoLayout(x);
      },
    });
  const pat = T.pattern;
  if (pat === "offset" || pat === "brick") {
    const o = +T.off || 0.5;
    L.push({
      k: Math.abs(o - 1 / 3) < 0.01 ? "off2" : "off3",
      f: (x) => {
        x.tile.off = Math.abs(o - 1 / 3) < 0.01 ? 0.5 : 1 / 3;
        autoLayout(x);
      },
    });
    if (T.shape === "rect")
      L.push({
        k: "grid",
        f: (x) => {
          x.tile.pattern = "grid";
          autoLayout(x);
        },
      });
  }
  return L;
}
function varThumb(s, R, id, W0) {
  const b = bboxOf(outerPoly(s)),
    w = Math.max(1, b.x1 - b.x0),
    h = Math.max(1, b.y1 - b.y0),
    k = w / W0,
    pad = 2 * k,
    body = surfBody(s, R, { id, fs: 0.5, upp: k, m: 0, noDims: 1 });
  return `<svg viewBox="${b.x0 - pad} ${-b.y1 - pad} ${w + 2 * pad} ${h + 2 * pad}" preserveAspectRatio="xMidYMid meet">${body}</svg>`;
}
let VAR = null;
function varModal() {
  const s = cur();
  if (!s || isMulti()) return toast(vrt("none"), false);
  const snap = JSON.stringify(P.surfaces),
    orig = P.surfaces,
    idx = P.surfaces.indexOf(s),
    list = varList(s),
    out = [],
    seen = new Set();
  list.forEach((v, i) => {
    P.surfaces = JSON.parse(snap);
    const x = P.surfaces[idx];
    try {
      v.f(x);
      const R = compute(x),
        key = JSON.stringify([
          x.tile.rot,
          x.tile.pattern,
          x.tile.off,
          Math.round(((+x.tile.ox % 64) + 64) * 16) % 1024,
          Math.round(((+x.tile.oy % 64) + 64) * 16) % 1024,
          R.full,
          R.cuts,
        ]);
      if (i > 0 && seen.has(key)) return;
      seen.add(key);
      out.push({
        i,
        k: v.k,
        full: R.full,
        cuts: R.cuts,
        minc: R.minc,
        bad: R.bad,
        order: R.order,
        svg: varThumb(x, R, "vr" + i, 150),
      });
    } catch (e) {
      console.error(e);
    }
  });
  // the real surfaces were never touched: the options ran on copies
  P.surfaces = orig;
  VAR = { id: s.id, idx, list };
  const mx = Math.max(...out.map((o) => (o.minc < 1e8 ? o.minc : 0))),
    fc = Math.min(...out.map((o) => o.cuts));
  const card = (o) =>
    `<button class="vcard ${o.k === "now" ? "now" : ""}" data-act="varPick:${o.i}"><div class="vth">${o.svg}</div><b>${vrt(o.k)}</b><span>${vrt("tiles")} <b>${o.full} + ${o.cuts}</b></span><span class="${o.bad ? "bad" : ""}">${vrt("min")} <b>${o.minc < 1e8 ? fmt(o.minc) : "—"}</b></span><span>${vrt("ord")} <b>${o.order}</b></span>${o.minc < 1e8 && Math.abs(o.minc - mx) < 1e-6 && out.length > 1 ? `<i class="vtag">★ ${vrt("best")}</i>` : o.cuts === fc && out.length > 1 ? `<i class="vtag">✂ ${vrt("fewest")}</i>` : ""}</button>`;
  modal(
    `<h3>${vrt("t")} · ${esc(s.name)}</h3><p class="hint">${S.client ? vrt("hintC") : vrt("hint")}</p><div class="vgrid">${out.map(card).join("")}</div>`,
  );
}
function varPick(i) {
  if (!VAR) return closeModal();
  const s = P.surfaces[VAR.idx];
  if (!s || s.id !== VAR.id) return closeModal();
  const v = VAR.list[+i];
  closeModal();
  if (!v || v.k === "now") return;
  bkBefore(vrt("t"));
  v.f(s);
  VAR = null;
  renderPanel();
  changed();
  toast(vrt("used"), false);
}
{
  const a0 = act;
  act = function (a, arg) {
    if (a === "varModal") return varModal();
    if (a === "varPick") return varPick(arg);
    return a0.apply(this, arguments);
  };
}
/* entry points: the More menu (this surface) and the client view */
{
  const mm = moreMenu;
  moreMenu = function () {
    mm.apply(this, arguments);
    const s = cur();
    if (!s || isMulti()) return;
    const g = $("#mbody .mmgrid");
    if (g)
      g.insertAdjacentHTML(
        "afterbegin",
        `<button class="mm" data-act="varModal"><span>◫</span>${vrt("btn")}</button>`,
      );
  };
}
{
  const rt = renderTools;
  renderTools = function () {
    rt.apply(this, arguments);
    if (S.client && cur() && !isMulti()) {
      const el = $("#tools");
      if (el && !el.querySelector('[data-act="varModal"]'))
        el.insertAdjacentHTML(
          "afterbegin",
          `<button data-act="varModal" class="vbtn">◫ ${vrt("btn")}</button>`,
        );
    }
  };
}
