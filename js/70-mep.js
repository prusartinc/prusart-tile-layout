/* © 2026 PrusArt Inc. All rights reserved. Proprietary software — see LICENSE. */
"use strict";
/* ================= pipes, boxes and panels on the walls =================
   Plan items for what comes out of a wall (a kitchen sink wall, a laundry, a vanity):
   water supply (3/8″, 1/2″, 3/4″; hot / cold), drain stub (1 1/2″, 2″, 3″), vent /
   cleanout cap, gas (1/2″, 3/4″), electrical boxes (1-, 2-, 3-gang, 4″ square,
   4 11/16″ square, round / octagon, low-voltage) and an access panel.
   Position: wall + distance along it (center) + height of the center from the floor.
   On the wall's tile: a round hole = pipe outside size + clearance (1/4″ by default,
   the escutcheon covers it), a box cut to the box, an access panel cut out.
   Shown on the plan (letter mark), on the wall view (to size), listed on the GC sheet. */

const MPT = {
  ru: {
    k_sup: "Подача воды",
    k_drn: "Слив",
    k_gas: "Газ",
    k_cap: "Заглушка / вентиляция",
    k_box: "Электрокоробка",
    k_acc: "Люк / ревизия",
    sz: "Размер трубы",
    hc: "Вода",
    hc_c: "холодная",
    hc_h: "горячая",
    hc_x: "—",
    bt: "Коробка",
    bt_g1: "1-gang",
    bt_g2: "2-gang",
    bt_g3: "3-gang",
    bt_sq4: "4″ квадратная",
    bt_sq411: "4 11/16″ квадратная",
    bt_oct: "Круглая / octagon 4″",
    bt_lv: "Low-voltage (сеть, TV)",
    cl: "Зазор вокруг трубы в плитке",
    lab: "Подпись (посудомойка, ice maker…)",
    hole: "Отверстие в плитке",
    center: "центр на высоте",
    grp: "Трубы и электрика",
  },
  en: {
    k_sup: "Water supply",
    k_drn: "Drain",
    k_gas: "Gas",
    k_cap: "Cap / vent",
    k_box: "Electrical box",
    k_acc: "Access panel",
    sz: "Pipe size",
    hc: "Water",
    hc_c: "cold",
    hc_h: "hot",
    hc_x: "—",
    bt: "Box",
    bt_g1: "1-gang",
    bt_g2: "2-gang",
    bt_g3: "3-gang",
    bt_sq4: "4″ square",
    bt_sq411: "4 11/16″ square",
    bt_oct: "Round / octagon 4″",
    bt_lv: "Low-voltage (data, TV)",
    cl: "Clearance around the pipe in tile",
    lab: "Label (dishwasher, ice maker…)",
    hole: "Hole in the tile",
    center: "center at",
    grp: "Pipes and electrical",
  },
};
const mpt = (k) => (MPT[lang === "ru" ? "ru" : "en"] || MPT.en)[k] || k;
["ru", "en"].forEach((l) =>
  Object.keys(MPT[l])
    .filter((k) => /^k_/.test(k))
    .forEach((k) => (PLT[l][k] = MPT[l][k])),
);

/* nominal size → outside size of the pipe, inches */
const MEP_OD = {
  sup: { "3/8": 0.5, "1/2": 0.625, "3/4": 0.875 },
  drn: { 1.5: 1.9, 2: 2.375, 3: 3.5 },
  cap: { 1.5: 1.9, 2: 2.375, 3: 3.5 },
  gas: { "1/2": 0.84, "3/4": 1.05 },
};
const MEP_SZL = {
  "3/8": "3/8″",
  "1/2": "1/2″",
  "3/4": "3/4″",
  1.5: "1 1/2″",
  2: "2″",
  3: "3″",
};
/* box face: w, h, round? */
const MEP_BOX = {
  g1: [2.25, 3.75],
  g2: [4, 3.75],
  g3: [5.75, 3.75],
  sq4: [4, 4],
  sq411: [4.6875, 4.6875],
  oct: [4, 4, 1],
  lv: [2.25, 3.75],
};
const MEP_K = new Set(["sup", "drn", "gas", "cap", "box", "acc"]);

Object.assign(PL_KINDS, {
  sup: { ic: "≈", w: 0.625, dp: 2, h: 0.625, z: 20, pt: 1 },
  drn: { ic: "◎", w: 1.9, dp: 3, h: 1.9, z: 18, pt: 1 },
  cap: { ic: "◍", w: 2.375, dp: 2, h: 2.375, z: 26, pt: 1 },
  gas: { ic: "G", w: 0.84, dp: 2, h: 0.84, z: 12, pt: 1 },
  box: { ic: "▣", w: 4, dp: 2, h: 4, z: 18, pt: 1, el: 1 },
  acc: { ic: "▭", w: 14, dp: 0, h: 14, z: 6, inwall: 1 },
});
["sup", "drn", "cap", "gas", "box", "acc"].forEach(
  (k) => PL_ORDER.includes(k) || PL_ORDER.push(k),
);

/* sizes follow the type */
function mepNorm(it) {
  if (!it || !MEP_K.has(it.k)) return;
  if (it.cl == null || it.cl === "") it.cl = 0.25;
  if (it.k === "box") {
    if (!MEP_BOX[it.bt]) it.bt = "sq4";
    const b = MEP_BOX[it.bt];
    it.w = b[0];
    it.h = b[1];
  } else if (it.k !== "acc") {
    const T = MEP_OD[it.k];
    if (!T[it.sz])
      it.sz =
        it.k === "sup"
          ? "1/2"
          : it.k === "gas"
            ? "1/2"
            : it.k === "cap"
              ? "2"
              : "1.5";
    if (it.k === "sup" && !it.hc) it.hc = "c";
    it.w = it.h = T[it.sz];
  }
}
const mepHole = (it) =>
  (MEP_OD[it.k] ? MEP_OD[it.k][it.sz] : 0) + Math.max(0, +it.cl || 0);

/* what it is called on the tile drawing */
function mepName(it) {
  const base =
    it.k === "box"
      ? mpt("bt_" + it.bt)
      : it.k === "acc"
        ? mpt("k_acc")
        : `${mpt("k_" + it.k)} ${MEP_SZL[it.sz]}${it.k === "sup" && it.hc !== "x" ? " " + mpt("hc_" + it.hc) : ""}`;
  return it.lab ? `${base} · ${it.lab}` : base;
}
{
  const on = opName;
  opName = function (o) {
    if (o && o.nm && MEP_K.has(o.pk)) return o.nm;
    return on.apply(this, arguments);
  };
}
/* the cut in the wall's tile (z: center for pipes and boxes, bottom for a panel) */
function mepOpen(it, xc, z, x0) {
  mepNorm(it);
  const o = mepOpen0(it, xc, z, x0);
  if (o) o.nm = mepName(it);
  return o;
}
function mepOpen0(it, xc, z, x0) {
  if (it.k === "acc")
    return {
      type: "cutout",
      shape: "rect",
      trim: false,
      x: x0,
      y: z,
      w: +it.w,
      h: +it.h,
      pk: "acc",
    };
  if (it.k === "box") {
    const b = MEP_BOX[it.bt];
    return b[2]
      ? { type: "outlet", shape: "circle", x: xc, y: z, dia: b[0], pk: "box" }
      : {
          type: "outlet",
          shape: "rect",
          x: xc - b[0] / 2,
          y: z - b[1] / 2,
          w: b[0],
          h: b[1],
          pk: "box",
        };
  }
  return {
    type: "pipe",
    shape: "circle",
    x: xc,
    y: z,
    dia: Math.round(mepHole(it) * 1000) / 1000,
    pk: it.k,
  };
}
/* the letter on the plan */
function mepLab(it) {
  if (!MEP_K.has(it.k)) return "";
  if (it.k === "sup") return it.hc === "h" ? "H" : it.hc === "c" ? "C" : "W";
  return { drn: "D", gas: "G", cap: "V", box: "E", acc: "A" }[it.k];
}
/* drawn to size on the wall view */
function mepElev(it, xc, zc, Y, R, stc, sw, k) {
  mepNorm(it);
  const lab = (x, z, s) =>
    plText(x, Y(z), s, Math.max(3, 4 * k), { fill: stc, fw: 600, bg: "none" });
  if (it.k === "acc") {
    const x0 = xc - it.w / 2;
    return (
      R(
        x0,
        zc,
        +it.w,
        +it.h,
        `fill="#f3efe6" stroke="${stc}" stroke-width="${sw}" stroke-dasharray="${2 * k} ${1.5 * k}"`,
      ) + lab(xc, zc + it.h / 2, "A")
    );
  }
  if (it.k === "box") {
    const b = MEP_BOX[it.bt];
    const shape = b[2]
      ? `<circle cx="${xc}" cy="${Y(zc)}" r="${b[0] / 2}" fill="#e6e8ea" stroke="${stc}" stroke-width="${sw}"/>`
      : R(
          xc - b[0] / 2,
          zc - b[1] / 2,
          b[0],
          b[1],
          `fill="#e6e8ea" stroke="${stc}" stroke-width="${sw}"`,
        );
    return shape + (it.lab ? lab(xc, zc - b[1] / 2 - 2, it.lab) : "");
  }
  const od = MEP_OD[it.k][it.sz],
    col =
      it.k === "sup"
        ? it.hc === "h"
          ? "#d0342c"
          : it.hc === "c"
            ? "#2f6fb5"
            : "#888"
        : it.k === "gas"
          ? "#c9a227"
          : "#f7f7f5";
  return (
    `<circle cx="${xc}" cy="${Y(zc)}" r="${mepHole(it) / 2}" fill="none" stroke="${stc}" stroke-width="${0.5 * k}" stroke-dasharray="${1 * k} ${1 * k}"/>` +
    `<circle cx="${xc}" cy="${Y(zc)}" r="${od / 2}" fill="${col}" stroke="${stc}" stroke-width="${sw}"/>` +
    lab(
      xc,
      zc + od / 2 + 2,
      `${mepLab(it)} ${MEP_SZL[it.sz]}${it.lab ? " · " + it.lab : ""}`,
    )
  );
}
/* new items get their sizes; an existing plan keeps them in step */
{
  const pn = planNew;
  planNew = function (k) {
    const it = pn.apply(this, arguments);
    if (MEP_K.has(k)) mepNorm(it);
    return it;
  };
}
{
  const ch = changed;
  changed = function () {
    try {
      if (P && P.plan && P.plan.items) P.plan.items.forEach(mepNorm);
    } catch (e) {}
    return ch.apply(this, arguments);
  };
}
/* fields of the selected item */
{
  const ps = planSheet;
  planSheet = function () {
    let h = ps.apply(this, arguments);
    try {
      const pl = P.plan,
        V = S.plan || {},
        idx = pl.items.findIndex((x) => x.id === V.sel),
        it = pl.items[idx];
      if (typeof h !== "string" || !it || !MEP_K.has(it.k)) return h;
      mepNorm(it);
      const p = `plan.items.${idx}.`,
        szs = MEP_OD[it.k] ? Object.keys(MEP_OD[it.k]) : [];
      let f = "";
      if (it.k === "box")
        f += SEL(mpt("bt"), p + "bt", Object.keys(MEP_BOX), 1, "p", "", (o) =>
          mpt("bt_" + o),
        );
      else if (szs.length) {
        f += SEL(mpt("sz"), p + "sz", szs, 1, "p", "", (o) => MEP_SZL[o]);
        if (it.k === "sup")
          f += SEL(mpt("hc"), p + "hc", ["c", "h", "x"], 1, "p", "", (o) =>
            mpt("hc_" + o),
          );
        f += F(mpt("cl"), p + "cl", "len", "p");
      }
      f += `<label class="f w2" style="grid-column:1/-1"><span>${mpt("lab")}</span><input data-k="${p}lab" data-sc="p" data-t="text" value="${esc(it.lab || "")}" autocomplete="off"></label>`;
      h = h.replace('</h4><div class="grid2">', '</h4><div class="grid2">' + f);
      if (MEP_OD[it.k])
        h = h.replace(
          "</h4>",
          `</h4><p class="hint">${mpt("hole")}: ⌀ ${fmt(mepHole(it))}</p>`,
        );
    } catch (e) {
      console.error(e);
    }
    return h;
  };
}
/* GC sheet: what is on each wall */
{
  const gf = gcFacts;
  gcFacts = function () {
    const out = gf.apply(this, arguments);
    try {
      const pl = P.plan;
      if (pl)
        pl.items
          .filter((it) => MEP_K.has(it.k))
          .forEach((it) => {
            mepNorm(it);
            const what =
              it.k === "box"
                ? `${mpt("k_box")} ${mpt("bt_" + it.bt)}`
                : it.k === "acc"
                  ? `${mpt("k_acc")} ${fmt(+it.w)} × ${fmt(+it.h)}`
                  : `${mpt("k_" + it.k)} ${MEP_SZL[it.sz]}${it.k === "sup" && it.hc !== "x" ? " " + mpt("hc_" + it.hc) : ""}`;
            const along = it.k === "acc" ? +it.c - it.w / 2 : +it.c,
              ht =
                it.k === "acc"
                  ? `${gcx("bottom")} ${fmt(+it.z)}`
                  : `${mpt("center")} ${fmt(+it.z)}`;
            out.built.push(
              `${pt("plWall")} ${+it.wall + 1}: ${what}${it.lab ? " (" + it.lab + ")" : ""} — ${gcx("fromL")} ${fmt(along)}, ${ht}`,
            );
          });
    } catch (e) {
      console.error(e);
    }
    return out;
  };
}
