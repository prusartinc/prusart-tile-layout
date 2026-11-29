/* © 2026 PrusArt Inc. All rights reserved. Proprietary software — see LICENSE. */
"use strict";
/* ================= shower pan mud bed =================
   For a mortar pan (mud + liner pre-slope, or one sloped bed under KERDI):
   how thick the mortar is at the drain, at every corner and at the middle of
   every side (slope 1/4″ per foot from the pan's settings, run measured from
   the drain — or across from a linear drain), how much mortar in cubic feet
   and how many bags. A ready-made pan needs none. ⋯ → "Pan mud bed";
   the GC sheet gets one line. Numbers follow panCalc (29-shower). */

const MDT = {
  ru: {
    btn: "Стяжка поддона",
    t: "Стяжка поддона",
    prefab: "Готовый поддон ({n}) — раствор для уклона не нужен.",
    drain: "У трапа",
    corner: "Угол",
    side: "Середина стороны",
    max: "Самое толстое место",
    vol: "Объём раствора",
    bags: "Мешков",
    bag: "Мешок: выход, куб. фут",
    bagN: "Название мешка",
    waste: "Запас, %",
    slope: "Уклон",
    perFt: "на фут",
    pre: "pre-slope",
    bed: "раствор над liner",
    sys: "Система",
    hint: "Толщина — от чернового пола (без плитки и клея). Числа на схеме — в дюймах.",
    line: "Стяжка: у трапа {d}, у стен до {m}, ≈ {v} куб. фут ({b} меш.)",
  },
  en: {
    btn: "Pan mud bed",
    t: "Pan mud bed",
    prefab: "Ready-made pan ({n}) — no mortar needed for the slope.",
    drain: "At the drain",
    corner: "Corner",
    side: "Middle of a side",
    max: "Thickest spot",
    vol: "Mortar volume",
    bags: "Bags",
    bag: "Bag yield, cu ft",
    bagN: "Bag name",
    waste: "Extra, %",
    slope: "Slope",
    perFt: "per foot",
    pre: "pre-slope",
    bed: "bed over the liner",
    sys: "System",
    hint: "Thickness over the subfloor (no tile or thinset). Numbers on the drawing are inches.",
    line: "Mud bed: {d} at the drain, up to {m} at the walls, ≈ {v} cu ft ({b} bags)",
  },
};
const mdt = (k) => (MDT[lang === "ru" ? "ru" : "en"] || MDT.en)[k] || k;

/* mortar thickness everywhere on a mortar pan, or null for a ready-made one */
function mudData(s) {
  if (!s || s.type !== "pan") return null;
  panNorm(s);
  const sy = PAN_SYS[s.psys] || PAN_SYS.tray;
  if (sy.k !== "mud1" && sy.k !== "mud2") return { prefab: true, sys: s.psys };
  const cb = s.cb || {},
    slope = +cb.slope || 0.25,
    c = drainCenter(s),
    d = s.drain || {},
    // mortar only (the liner is not mortar): pre-slope + bed, or the one sloped bed
    t0 = sy.k === "mud2" ? (+cb.pre || 0) + (+cb.bed || 0.75) : +cb.min || 0.75;
  const run = (p) =>
    d.type === "linear"
      ? d.vert
        ? Math.abs(p[0] - c[0])
        : Math.abs(p[1] - c[1])
      : Math.hypot(p[0] - c[0], p[1] - c[1]);
  const T = (p) => t0 + (run(p) / 12) * slope,
    poly = outerPoly(s),
    pts = [];
  poly.forEach((q, i) => {
    pts.push({ k: "corner", p: q, t: T(q) });
    const n = poly[(i + 1) % poly.length],
      m = [(q[0] + n[0]) / 2, (q[1] + n[1]) / 2];
    pts.push({ k: "side", p: m, t: T(m) });
  });
  // volume: thickness summed over a 1″ grid inside the pan
  const bb = bboxOf(poly);
  let cuin = 0;
  for (let x = bb.x0 + 0.5; x < bb.x1; x += 1)
    for (let y = bb.y0 + 0.5; y < bb.y1; y += 1)
      if (pip(poly, x, y)) cuin += T([x, y]);
  const cuft = cuin / 1728,
    M = (P.mud = P.mud || {}),
    yieldFt = +M.bag > 0 ? +M.bag : 0.5,
    extra = M.waste != null ? +M.waste : 10;
  return {
    prefab: false,
    sy,
    slope,
    t0,
    drain: c,
    pts,
    max: Math.max(...pts.map((q) => q.t)),
    cuft,
    bags: Math.ceil((cuft * (1 + extra / 100)) / yieldFt),
    poly,
  };
}
function mudLine(s) {
  const D = mudData(s);
  if (!D || D.prefab) return "";
  return mdt("line")
    .replace("{d}", fmt(D.t0))
    .replace("{m}", fmt(D.max))
    .replace("{v}", (Math.round(D.cuft * 10) / 10).toString())
    .replace("{b}", D.bags);
}
function mudSVG(s, D) {
  const bb = bboxOf(D.poly),
    pad = 10,
    W = bb.x1 - bb.x0 + 2 * pad,
    H = bb.y1 - bb.y0 + 2 * pad,
    fs = Math.max(3, Math.min(W, H) / 14),
    y = (v) => -v;
  const tMin = D.t0,
    tMax = D.max || tMin + 0.01;
  // shading: thicker = darker
  let cells = "";
  const st = Math.max(2, Math.round(Math.max(W, H) / 40));
  for (let x = bb.x0; x < bb.x1; x += st)
    for (let yy = bb.y0; yy < bb.y1; yy += st) {
      const cx = x + st / 2,
        cy = yy + st / 2;
      if (!pip(D.poly, cx, cy)) continue;
      const tt = D.pts.length ? D.t0 + 0 : 0;
      const run =
        s.drain && s.drain.type === "linear"
          ? s.drain.vert
            ? Math.abs(cx - D.drain[0])
            : Math.abs(cy - D.drain[1])
          : Math.hypot(cx - D.drain[0], cy - D.drain[1]);
      const tv = tt + (run / 12) * D.slope,
        k = (tv - tMin) / (tMax - tMin || 1),
        c = Math.round(236 - k * 70);
      cells += `<rect x="${x}" y="${y(yy + st)}" width="${st + 0.05}" height="${st + 0.05}" fill="rgb(${c},${c - 6},${c - 22})"/>`;
    }
  const poly = D.poly.map((q) => `${q[0]},${y(q[1])}`).join(" "),
    dr =
      s.drain && s.drain.type === "linear"
        ? s.drain.vert
          ? `<line x1="${D.drain[0]}" y1="${y(bb.y0 + 2)}" x2="${D.drain[0]}" y2="${y(bb.y1 - 2)}" stroke="#161512" stroke-width="${fs / 3}"/>`
          : `<line x1="${bb.x0 + 2}" y1="${y(D.drain[1])}" x2="${bb.x1 - 2}" y2="${y(D.drain[1])}" stroke="#161512" stroke-width="${fs / 3}"/>`
        : `<circle cx="${D.drain[0]}" cy="${y(D.drain[1])}" r="${fs * 0.55}" fill="#161512"/>`;
  const lab = (p, txt, bold) =>
    `<text x="${p[0]}" y="${y(p[1])}" font-size="${fs}" font-weight="${bold ? 800 : 600}" text-anchor="middle" dominant-baseline="middle" fill="#161512" paint-order="stroke" stroke="#fff" stroke-width="${fs / 4}">${txt}</text>`;
  const c0 = [(bb.x0 + bb.x1) / 2, (bb.y0 + bb.y1) / 2];
  const labs = D.pts
    .map((q) => {
      // pull corner labels a bit inside so they stay on the drawing
      const p = [
        q.p[0] + (c0[0] - q.p[0]) * 0.12,
        q.p[1] + (c0[1] - q.p[1]) * 0.12,
      ];
      return lab(p, fmt(q.t), q.t >= D.max - 1e-6);
    })
    .join("");
  return `<svg viewBox="${bb.x0 - pad} ${y(bb.y1 + pad)} ${W} ${H}" class="mudsvg">${cells}<polygon points="${poly}" fill="none" stroke="#161512" stroke-width="${fs / 5}"/>${dr}${lab([D.drain[0], D.drain[1] + fs * 1.3], fmt(D.t0), 1)}${labs}</svg>`;
}
function mudModal() {
  const s = cur();
  if (!s || s.type !== "pan") return;
  const D = mudData(s);
  if (D.prefab) {
    return modal(
      `<h3>🧮 ${mdt("t")}</h3><p>${mdt("prefab").replace("{n}", esc(typeof sht === "function" ? sht("ps_" + s.psys) : s.psys))}</p><div class="btns"><button class="btn p" data-act="closeModal">${t("done")}</button></div>`,
    );
  }
  const M = (P.mud = P.mud || {});
  if (M.bag == null) M.bag = 0.5;
  if (M.waste == null) M.waste = 10;
  if (!M.name) M.name = lang === "ru" ? "Deck mud 60 lb" : "Deck mud 60 lb";
  const row = (a, b) => `<div class="mdrow"><span>${a}</span><b>${b}</b></div>`;
  modal(
    `<h3>🧮 ${mdt("t")} · ${esc(s.name)}</h3><p class="hint">${mdt("hint")}</p>${mudSVG(s, D)}<div class="mdtab">${row(mdt("sys"), esc(typeof sht === "function" ? sht("ps_" + s.psys) : s.psys))}${row(mdt("slope"), `${fmt(D.slope)} ${mdt("perFt")}`)}${row(mdt("drain"), fmt(D.t0))}${row(mdt("max"), fmt(D.max))}${row(mdt("vol"), `${Math.round(D.cuft * 10) / 10} cu ft`)}${row(mdt("bags"), `<span id="mdbags">${D.bags}</span> × ${esc(M.name)}`)}</div><div class="grid">${F(mdt("bag"), "mud.bag", "num", "p")}${F(mdt("waste"), "mud.waste", "num", "p")}<label class="f w2"><span>${mdt("bagN")}</span><input data-k="mud.name" data-sc="p" data-t="text" value="${esc(M.name)}"></label></div><div class="btns"><button class="btn p" data-act="closeModal">${t("done")}</button></div>`,
  );
}
document.addEventListener("input", (e) => {
  const k = e.target && e.target.dataset && e.target.dataset.k;
  if (!k || !/^mud\.(bag|waste)$/.test(k) || !$("#mdbags")) return;
  const v = parseFloat(String(e.target.value).replace(",", "."));
  P.mud = P.mud || {};
  if (isFinite(v) && v >= 0) P.mud[k.split(".")[1]] = v;
  const D = mudData(cur());
  if (D && !D.prefab) $("#mdbags").textContent = D.bags;
});
{
  const a0 = act;
  act = function (a) {
    if (a === "mudModal") return mudModal();
    return a0.apply(this, arguments);
  };
}
/* ⋯ menu: for a pan */
{
  const mm = moreMenu;
  moreMenu = function () {
    mm.apply(this, arguments);
    const s = cur();
    if (!s || isMulti() || s.type !== "pan") return;
    const g = $("#mbody .mmgrid");
    if (g)
      g.insertAdjacentHTML(
        "afterbegin",
        `<button class="mm" data-act="mudModal"><span>🧮</span>${mdt("btn")}</button>`,
      );
  };
}
/* GC sheet: one line per mortar pan */
{
  const gf = gcFacts;
  gcFacts = function () {
    const f = gf.apply(this, arguments);
    try {
      P.surfaces
        .filter((s) => s.type === "pan")
        .forEach((s) => {
          const l = mudLine(s);
          if (l) f.pan.push(`${s.name}: ${l}`);
        });
    } catch (e) {}
    return f;
  };
}
