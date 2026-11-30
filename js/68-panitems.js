/* © 2026 PrusArt Inc. All rights reserved. Proprietary software — see LICENSE. */
"use strict";
/* ================= the pan: what stands on it, and the drain grate =================
   1. A pony wall drawn on the plan that reaches into a shower pan: the part
      over the pan is cut out of the pan's tile (benches already were, 36-bench).
   2. Drain grate: square / round point grates and linear drain widths from the
      catalog (Schluter, Oatey, HYDRO-BLOK, LATICRETE, ebbe INNI) or typed in.
      The grate is cut out of the pan's tile, the narrowest piece next to it is
      shown, and "Fit to the drain" slides the tile so no sliver is left
      around the grate (it ends inside one tile with room, or on the joints). */

const PIT = {
  ru: {
    gr: "Решётка трапа",
    gNone: "— не показывать —",
    gSize: "Размер решётки",
    gShape: "Форма",
    sq: "квадратная",
    round: "круглая",
    gWid: "Ширина щели / решётки",
    near: "У решётки самый узкий кусок плитки: {m}",
    nearOk: "У решётки нет узких кусков (меньше {m})",
    fit: "Подогнать плитку под трап",
    fitOk: "Плитка у трапа: самый узкий кусок {m}",
    fitBest: "Лучше не получилось: у трапа кусок {m}",
    inni: "Плитка идёт поверх трапа, видна только щель — резка вдоль одной линии.",
    pony: "Pony wall заходит на поддон — эта часть вырезана из плитки поддона.",
    custom: "Свой размер",
  },
  en: {
    gr: "Drain grate",
    gNone: "— don't show —",
    gSize: "Grate size",
    gShape: "Shape",
    sq: "square",
    round: "round",
    gWid: "Slot / grate width",
    near: "Narrowest tile piece at the grate: {m}",
    nearOk: "No thin pieces at the grate (under {m})",
    fit: "Fit the tile to the drain",
    fitOk: "Tile at the drain: narrowest piece {m}",
    fitBest: "Best found: a {m} piece at the drain",
    inni: "Tile runs over the drain, only the slot shows — one straight cut line.",
    pony: "A pony wall stands on the pan — that part is cut out of the pan tile.",
    custom: "My own size",
  },
};
const pit = (k) => (PIT[lang === "ru" ? "ru" : "en"] || PIT.en)[k] || k;
const GR_MIN = 1; // a piece next to the grate narrower than this is a sliver

/* id, label, kind ("pt" point / "lin" linear), shape, size (point) or width (linear) */
const GRATES = [
  ["sch4", "Schluter KERDI-DRAIN 4″", "pt", "sq", 4],
  ["sch6", "Schluter KERDI-DRAIN 6″", "pt", "sq", 6],
  ["sch6r", "Schluter KERDI-DRAIN 6″ round", "pt", "round", 6],
  ["oat4", "Oatey Designline 4″×4″", "pt", "sq", 4],
  ["oat6", "Oatey Designline 6″×6″", "pt", "sq", 6],
  ["oatr", "Oatey round 4 1/4″", "pt", "round", 4.25],
  ["hb375", "HYDRO-BLOK Low Profile 3 3/4″", "pt", "sq", 3.75],
  ["lat4", "LATICRETE HYDRO BAN 4″×4″", "pt", "sq", 4],
  ["ptc", "", "pt", "", 0],
  ["inni", "ebbe INNI (HYDRO-BLOK), tile-over", "lin", "", 0.34],
  ["kline", "Schluter KERDI-LINE-VARIO 1 11/16″", "lin", "", 1.6875],
  ["linc", "", "lin", "", 0],
];
const grOf = (id) => GRATES.find((g) => g[0] === id);

/* the grate of a point drain as a hole in the pan's tile */
function drainHole(s) {
  const d = s.drain || {};
  if (d.type !== "center" || !d.gr) return null;
  const g = grOf(d.gr);
  if (!g || g[2] !== "pt") return null;
  const sz = g[0] === "ptc" ? +d.gsz : g[4],
    sh = g[0] === "ptc" ? d.gsh || "sq" : g[3];
  if (!(sz > 0)) return null;
  const c = drainCenter(s);
  return {
    poly:
      sh === "round"
        ? circlePoly(c[0], c[1], sz / 2)
        : rectPoly(c[0] - sz / 2, c[1] - sz / 2, sz, sz),
    type: "drain",
  };
}
/* the grate's (or linear drain's) box in pan coordinates */
function drainBox(s) {
  const d = s.drain || {};
  if (d.type === "linear")
    return d.vert
      ? { x0: +d.x, y0: +d.y, x1: +d.x + (+d.wid || 2.75), y1: +d.y + +d.len }
      : { x0: +d.x, y0: +d.y, x1: +d.x + +d.len, y1: +d.y + (+d.wid || 2.75) };
  const h = drainHole(s);
  return h ? bboxOf(h.poly) : null;
}

/* tile pieces left next to the grate: the thinnest, and how bad it is */
function grScore(s) {
  const B = drainBox(s);
  if (!B) return null;
  let R;
  try {
    R = compute(s);
  } catch (e) {
    return { pen: 1e6, mn: 0 };
  }
  const c = [
      [B.x0, B.y0],
      [B.x1, B.y0],
      [B.x1, B.y1],
      [B.x0, B.y1],
    ].map(R.toL),
    b = bboxOf(c),
    lin = (s.drain || {}).type === "linear",
    cells = (R.main || []).filter((p) => p.k === "r");
  let pen = 0,
    mn = 99;
  cells.forEach((p) => {
    const x1 = p.x0 + p.lw,
      y1 = p.y0 + p.lh;
    if (!(p.x0 < b.x1 && x1 > b.x0 && p.y0 < b.y1 && y1 > b.y0)) return;
    // what is left of this tile on each side of the grate
    const parts = [],
      ax = !lin || !!(s.drain || {}).vert, // across a linear drain only
      ay = !lin || !(s.drain || {}).vert;
    if (ax && b.x0 > p.x0) parts.push(b.x0 - p.x0);
    if (ax && x1 > b.x1) parts.push(x1 - b.x1);
    if (ay && b.y0 > p.y0) parts.push(b.y0 - p.y0);
    if (ay && y1 > b.y1) parts.push(y1 - b.y1);
    parts.forEach((v) => {
      // along a linear drain the tile simply runs to the drain ends — only across it counts
      if (v < 1e-3) return;
      mn = Math.min(mn, v);
      if (v < GR_MIN) pen += (GR_MIN - v) * 10;
    });
  });
  if (lin) pen *= 0.5;
  return { pen, mn };
}
function grFit(s) {
  const T = effT(s);
  if (!T || T.shape === "hex") return null;
  const s0 = grScore(s);
  if (!s0) return null;
  const { tw, th } = rdims(T),
    px = tw + +T.g,
    py = th + +T.g,
    edge = () => {
      try {
        return Math.min(scoreS(s, "x").mn, scoreS(s, "y").mn);
      } catch (e) {
        return 0;
      }
    },
    e0 = edge();
  let best = {
    ox: +s.tile.ox || 0,
    oy: +s.tile.oy || 0,
    pen: s0.pen,
    mn: s0.mn,
    cost: s0.pen,
  };
  const tryAt = (ox, oy) => {
    s.tile.ox = ox;
    s.tile.oy = oy;
    const sc = grScore(s);
    if (!sc) return;
    const cost =
      sc.pen +
      Math.max(0, Math.min(2, e0) - edge()) * 4 -
      Math.min(sc.mn, 3) * 0.05;
    if (cost < best.cost - 1e-6)
      best = { ox, oy, pen: sc.pen, mn: sc.mn, cost };
  };
  const ox0 = best.ox,
    oy0 = best.oy,
    sx = Math.max(0.125, px / 32),
    sy = Math.max(0.125, py / 32);
  for (let k = 0; k < 2; k++) {
    const by = best.oy;
    for (let d = 0; d < px; d += sx) tryAt(ox0 + d, by);
    const bx = best.ox;
    for (let d = 0; d < py; d += sy) tryAt(bx, oy0 + d);
  }
  s.tile.ox = best.ox;
  s.tile.oy = best.oy;
  try {
    normalizeS(s);
  } catch (e) {}
  return best;
}

/* ---------- pony walls over a pan ---------- */
function ponyPanCuts() {
  const pl = P && P.plan;
  if (!pl || !pl.items) return;
  const pts = planPts();
  P.surfaces.forEach((s) => {
    if (s.type === "pan" && s.openings)
      s.openings = s.openings.filter((o) => !(o.pl && o.pk === "pony"));
  });
  const ponies = pl.items.filter((it) => it.k === "pony");
  if (!ponies.length) return;
  pl.items
    .filter((it) => it.k === "shower")
    .forEach((sh) => {
      const pan = P.surfaces.find((x) => x.fromPlan === "it" + sh.id);
      if (!pan) return;
      const W = planWall(sh.wall, pts),
        c = +sh.c,
        hw = +sh.w / 2,
        dp = +sh.dp,
        toPan = (q) => {
          const s2 = (q[0] - W.a[0]) * W.u[0] + (q[1] - W.a[1]) * W.u[1],
            d = (q[0] - W.a[0]) * W.nin[0] + (q[1] - W.a[1]) * W.nin[1];
          return [W.flip ? c + hw - s2 : s2 - c + hw, dp - d];
        };
      let poly;
      try {
        poly = outerPoly(pan);
      } catch (e) {
        poly = rectPoly(0, 0, +pan.w, +pan.h);
      }
      ponies.forEach((it) => {
        let A;
        try {
          A = planFoot(it, pts).map(toPan);
        } catch (e) {
          return;
        }
        if (sArea(A) < 0) A = A.slice().reverse();
        let X = clipConvex(poly, A);
        if (!X || X.length < 3 || Math.abs(sArea(X)) < 1) return;
        const q = bboxOf(X);
        pan.openings = pan.openings || [];
        pan.openings.push({
          id: uid(),
          pl: 1,
          type: "cutout",
          shape: "rect",
          trim: false,
          pk: "pony",
          pi: it.id,
          x: q.x0,
          y: q.y0,
          w: q.x1 - q.x0,
          h: q.y1 - q.y0,
          pts: X.map((v) => [
            Math.round(v[0] * 1000) / 1000,
            Math.round(v[1] * 1000) / 1000,
          ]),
        });
      });
    });
}
{
  const pb = planBuild;
  planBuild = function () {
    const r = pb.apply(this, arguments);
    try {
      ponyPanCuts();
      P.ppv = 1;
      // the plan resets a linear drain to 2 3/4″; keep the chosen drain's width
      P.surfaces
        .filter(
          (s) =>
            s.type === "pan" &&
            s.drain &&
            s.drain.type === "linear" &&
            s.drain.gr,
        )
        .forEach((s) => grApply(s));
    } catch (e) {
      console.error(e);
    }
    return r;
  };
}
/* a linear drain takes the chosen width (keeping its wall side) */
function grApply(s) {
  const d = s.drain,
    g = grOf(d.gr);
  if (!g || g[2] !== "lin") return;
  const w = g[0] === "linc" ? +d.gwid : g[4];
  if (!(w > 0) || Math.abs(w - (+d.wid || 2.75)) < 1e-6) return;
  const old = +d.wid || 2.75;
  // stay against the back / right wall if it was there
  if (d.vert) {
    if (+d.x + old >= +s.w - 3) d.x = +d.x + old - w;
  } else if (+d.y + old >= +s.h - 3) d.y = +d.y + old - w;
  d.wid = w;
}

/* ---------- panel ---------- */
function grHTML(s) {
  const d = s.drain || {};
  if (d.type !== "center" && d.type !== "linear") return "";
  const kind = d.type === "linear" ? "lin" : "pt",
    L = GRATES.filter((g) => g[2] === kind),
    lab = (g) => (g[1] ? g[1] : pit("custom"));
  let h = `<div class="grid"><label class="f w2"><span>${pit("gr")}</span><select data-k="drain.gr" data-sc="s" data-rb="1"><option value="">${pit("gNone")}</option>${L.map((g) => `<option value="${g[0]}" ${d.gr === g[0] ? "selected" : ""}>${esc(lab(g))}</option>`).join("")}</select></label>`;
  if (d.gr === "ptc")
    h +=
      F(pit("gSize"), "drain.gsz") +
      SEL(pit("gShape"), "drain.gsh", ["sq", "round"], 1, "s", "", (o) =>
        pit(o),
      );
  if (d.gr === "linc") h += F(pit("gWid"), "drain.gwid");
  h += "</div>";
  if (d.gr === "inni") h += `<p class="hint">${pit("inni")}</p>`;
  const sc = d.gr ? grScore(s) : null;
  if (sc) {
    const thin = sc.mn < GR_MIN - 1e-3;
    h += `<p class="${thin ? "note" : "hint"}">${(thin ? pit("near") : pit("nearOk")).replace("{m}", fmtIn(thin ? sc.mn : GR_MIN) + "″")}</p>`;
    h += `<div class="btns"><button class="btn sm" data-act="grFit">⌖ ${pit("fit")}</button></div>`;
  }
  return h;
}
{
  const ps = panSection;
  panSection = function (s) {
    let h = ps.apply(this, arguments);
    try {
      const i = h.indexOf('data-k="drain.type"');
      if (i >= 0) {
        let j = h.indexOf("</div>", i) + 6;
        const chk =
          (s.drain || {}).type === "linear"
            ? CHK(t("drainVert"), "drain.vert", 1)
            : "";
        if (chk && h.startsWith(chk, j)) j += chk.length;
        h = h.slice(0, j) + grHTML(s) + h.slice(j);
      }
      if ((s.openings || []).some((o) => o.pl && o.pk === "pony"))
        h = `<p class="hint">${pit("pony")}</p>` + h;
    } catch (e) {
      console.error(e);
    }
    return h;
  };
}
{
  const ch = changed;
  changed = function () {
    try {
      const s = typeof cur === "function" && !S.plan ? cur() : null;
      if (s && s.type === "pan" && s.drain) {
        const g = grOf(s.drain.gr);
        // a grate of the other kind can't stay picked
        if (
          s.drain.gr &&
          (!g || g[2] !== (s.drain.type === "linear" ? "lin" : "pt"))
        )
          s.drain.gr = "";
        if (s.drain.type === "linear" && s.drain.gr) grApply(s);
      }
    } catch (e) {
      console.error(e);
    }
    return ch.apply(this, arguments);
  };
}
{
  const a0 = act;
  act = function (a) {
    if (a === "grFit") {
      const s = cur();
      if (!s || s.type !== "pan") return;
      bkBefore(pit("fit"));
      const b = grFit(s);
      changed();
      renderPanel();
      if (b)
        toast(
          (b.pen < 1e-6 ? pit("fitOk") : pit("fitBest")).replace(
            "{m}",
            fmtIn(Math.min(b.mn, 99)) + "″",
          ),
          false,
        );
      return;
    }
    return a0.apply(this, arguments);
  };
}
/* materials: the grate */
{
  const mt = materials;
  materials = function () {
    const rows = mt.apply(this, arguments);
    try {
      P.surfaces
        .filter((s) => s.type === "pan" && s.drain && s.drain.gr)
        .forEach((s) => {
          const g = grOf(s.drain.gr);
          if (!g) return;
          const nm =
            g[0] === "ptc"
              ? `${pit("gr")} ${fmtIn(+s.drain.gsz || 0)}″ ${pit(s.drain.gsh || "sq")}`
              : g[0] === "linc"
                ? `${pit("gr")} ${fmtIn(+s.drain.len || 0)}″`
                : g[2] === "lin"
                  ? `${g[1]} · ${fmtIn(+s.drain.len || 0)}″`
                  : g[1];
          rows.push([nm, `1 ${t("pcs")}`, s.name]);
        });
    } catch (e) {
      console.error(e);
    }
    return rows;
  };
}
/* projects made before this version: cut the pony walls out of their pans once */
{
  const ra = renderAll;
  renderAll = function () {
    try {
      if (
        P &&
        P.plan &&
        P.ppv !== 1 &&
        P.surfaces.some((s) => s.type === "pan" && s.fromPlan)
      ) {
        ponyPanCuts();
        P.ppv = 1;
        saveSoon();
      }
    } catch (e) {
      console.error(e);
    }
    return ra.apply(this, arguments);
  };
}
