/* © 2026 PrusArt Inc. All rights reserved. Proprietary software — see LICENSE. */
"use strict";
/* ================= backsplash: outlets land well =================
   Slides the layout sideways (rows keep their height, so the bottom row on
   the counter stays as it is) until every outlet / switch box either sits
   inside one tile with at least 3/4″ of tile left around it, or a joint
   passes through it with at least 3/4″ of box on each side — no thin slivers
   around the cover plate. ⋯ → "Fit to the outlets" and an option in Layout
   options. If nothing is perfect, the best found is used and the narrowest
   spot is shown. */

const OLT = {
  ru: {
    btn: "Подогнать под розетки",
    opt: "Под розетки",
    ok: "Розетки: вокруг коробок минимум {m} плитки",
    best: "Лучше не получилось: у розетки узкий кусок {m}",
    none: "На этой поверхности нет розеток или выключателей",
  },
  en: {
    btn: "Fit to the outlets",
    opt: "Fit to outlets",
    ok: "Outlets: at least {m} of tile around every box",
    best: "Best found: a {m} sliver at an outlet",
    none: "No outlets or switches on this surface",
  },
};
const olt = (k) => (OLT[lang === "ru" ? "ru" : "en"] || OLT.en)[k] || k;
const OL_MIN = 0.75;

/* how badly the tile meets the boxes: 0 = every box is fine; also the narrowest spot */
function olScore(s) {
  const outs = (s.openings || []).filter(
    (o) => o.type === "outlet" && o.shape !== "circle",
  );
  if (!outs.length) return null;
  let R;
  try {
    R = compute(s);
  } catch (e) {
    return { pen: 1e6, mn: 0 };
  }
  const cells = (R.main || []).filter((p) => p.k === "r");
  let pen = 0,
    mn = 1e9;
  outs.forEach((o) => {
    const c = [
        [+o.x, +o.y],
        [+o.x + +o.w, +o.y],
        [+o.x + +o.w, +o.y + +o.h],
        [+o.x, +o.y + +o.h],
      ].map(R.toL),
      b = bboxOf(c);
    const hit = cells.filter(
      (p) =>
        p.x0 < b.x1 && p.x0 + p.lw > b.x0 && p.y0 < b.y1 && p.y0 + p.lh > b.y0,
    );
    if (hit.length === 1) {
      // inside one tile: tile left around the box
      const p = hit[0],
        m = Math.min(
          b.x0 - p.x0,
          p.x0 + p.lw - b.x1,
          b.y0 - p.y0,
          p.y0 + p.lh - b.y1,
        );
      mn = Math.min(mn, m);
      if (m < OL_MIN) pen += (OL_MIN - m) * 10;
    } else
      hit.forEach((p) => {
        // a joint runs through the box: the part of the box on each tile
        const ow = Math.min(b.x1, p.x0 + p.lw) - Math.max(b.x0, p.x0),
          oh = Math.min(b.y1, p.y0 + p.lh) - Math.max(b.y0, p.y0);
        [
          [ow, b.x1 - b.x0],
          [oh, b.y1 - b.y0],
        ].forEach(([v, full]) => {
          if (v < full - 1e-3) {
            mn = Math.min(mn, v);
            if (v < OL_MIN) pen += (OL_MIN - v) * 10;
          }
        });
      });
  });
  return { pen, mn: mn > 1e8 ? 99 : mn };
}
/* slide sideways (and only a little up / down if sideways is not enough) */
function olFit(s) {
  const T = effT(s);
  if (!T || T.shape === "hex" || (T.sheet && T.sheet.on && T.shape !== "rect"))
    return null;
  const s0 = olScore(s);
  if (!s0) return null;
  const { tw, th } = rdims(T),
    px = tw + +T.g,
    py = th + +T.g,
    ox0 = +s.tile.ox || 0,
    oy0 = +s.tile.oy || 0,
    // edge pieces count too: never make the smallest edge piece much worse
    edge0 = (() => {
      try {
        return scoreS(s, "x").mn;
      } catch (e) {
        return 0;
      }
    })();
  let best = { pen: s0.pen, mn: s0.mn, ox: ox0, oy: oy0, cost: s0.pen };
  const tryAt = (ox, oy) => {
    s.tile.ox = ox;
    s.tile.oy = oy;
    const sc = olScore(s);
    if (!sc) return;
    let e2 = edge0;
    try {
      e2 = scoreS(s, "x").mn;
    } catch (e) {}
    const cost =
      sc.pen +
      Math.max(0, Math.min(2, edge0) - e2) * 4 +
      Math.abs(ox - ox0) * 0.002;
    if (cost < best.cost - 1e-6)
      best = { pen: sc.pen, mn: sc.mn, ox, oy, cost };
  };
  const stepX = Math.max(0.125, px / 64);
  for (let d = 0; d < px; d += stepX) tryAt(ox0 + d, oy0);
  if (best.pen > 0) {
    // rows too, by small steps, when sliding alone can't do it
    for (let e = -th / 4; e <= th / 4; e += Math.max(0.125, py / 48))
      for (let d = 0; d < px; d += stepX * 2) tryAt(ox0 + d, oy0 + e);
  }
  s.tile.ox = best.ox;
  s.tile.oy = best.oy;
  try {
    normalizeS(s);
  } catch (e) {}
  return best;
}
function olAct() {
  const s = cur();
  if (!s || isMulti()) return;
  if (!olScore(s)) return toast(olt("none"), false);
  bkBefore(olt("btn"));
  const b = olFit(s);
  closeModal();
  renderPanel();
  changed();
  if (b)
    toast(
      (b.pen < 1e-6 ? olt("ok") : olt("best")).replace(
        "{m}",
        fmt(Math.max(0, Math.min(b.mn, 99))),
      ),
      false,
    );
}
{
  const a0 = act;
  act = function (a) {
    if (a === "olFit") return olAct();
    return a0.apply(this, arguments);
  };
}
/* ⋯ menu when the surface has outlets */
{
  const mm = moreMenu;
  moreMenu = function () {
    mm.apply(this, arguments);
    const s = cur();
    if (!s || isMulti() || !(s.openings || []).some((o) => o.type === "outlet"))
      return;
    const g = $("#mbody .mmgrid");
    if (g)
      g.insertAdjacentHTML(
        "afterbegin",
        `<button class="mm" data-act="olFit"><span>🔌</span>${olt("btn")}</button>`,
      );
  };
}
/* Layout options: one more card */
{
  const vl = varList;
  varList = function (s) {
    const L = vl.apply(this, arguments);
    if (
      (s.openings || []).some(
        (o) => o.type === "outlet" && o.shape !== "circle",
      )
    )
      L.push({ k: "olfit", f: (x) => olFit(x) });
    return L;
  };
  VRT.ru.olfit = OLT.ru.opt;
  VRT.en.olfit = OLT.en.opt;
}
