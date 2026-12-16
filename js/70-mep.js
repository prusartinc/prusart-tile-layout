/* © 2026 PrusArt Inc. All rights reserved. Proprietary software — see LICENSE. */
"use strict";
/* ================= pipes, boxes and panels on the walls =================
   Plan items for what comes out of a wall (a kitchen sink wall, a laundry, a vanity):
   water supply (3/8″, 1/2″, 3/4″; hot / cold), drain stub (1 1/2″, 2″, 3″), vent /
   cleanout cap, gas (1/2″, 3/4″), electrical boxes (1-, 2-, 3-gang, 4″ square,
   4 11/16″ square, round / octagon, low-voltage) and an access panel; a sewer access
   (cleanout fitting with a plug) and a hole for a flexible electrical conduit — for
   these two the outside diameter can be typed as measured on site.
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
    k_cln: "Sewer access",
    k_cdt: "Отверстие под conduit",
    od: "Наружный диаметр (замерь)",
    coH: "Не закрывать плиткой: пробка должна откручиваться. Сверху — съёмная крышка.",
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
    zref: "Высота считается от",
    z_tile: "плитки на полу",
    z_sub: "чернового пола",
    tT: "Трубы и коробки на стене {n}",
    cNo: "№",
    cWhat: "Что",
    cX: "От левого края",
    cXr: "от правого",
    cZ: "Высота центра",
    cZb: "низ на",
    xRef: "по {m}",
  },
  en: {
    k_sup: "Water supply",
    k_drn: "Drain",
    k_gas: "Gas",
    k_cap: "Cap / vent",
    k_box: "Electrical box",
    k_acc: "Access panel",
    k_cln: "Sewer access",
    k_cdt: "Electrical conduit hole",
    od: "Outside diameter (measure it)",
    coH: "Don't tile over it: the plug must come out. Cover it with a removable plate.",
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
    zref: "Heights measured from",
    z_tile: "floor tile",
    z_sub: "subfloor",
    tT: "Pipes and boxes on wall {n}",
    cNo: "#",
    cWhat: "What",
    cX: "From the left end",
    cXr: "from the right",
    cZ: "Center height",
    cZb: "bottom at",
    xRef: "to {m}",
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
  // the fitting around the plug, not the pipe; makers differ, so these are starting values
  cln: { 1.5: 2.375, 2: 2.875, 3: 4, 4: 5 },
  // flexible metal conduit, trade size → outside
  cdt: { "3/8": 0.585, "1/2": 0.875, "3/4": 1.075, "1in": 1.34 },
};
const MEP_OWN = new Set(["cln", "cdt"]); // outside diameter can be typed
const mepOD = (it) =>
  MEP_OWN.has(it.k) && +it.od > 0
    ? +it.od
    : MEP_OD[it.k]
      ? MEP_OD[it.k][it.sz]
      : 0;
const MEP_SZL = {
  "3/8": "3/8″",
  "1/2": "1/2″",
  "3/4": "3/4″",
  1.5: "1 1/2″",
  2: "2″",
  3: "3″",
  4: "4″",
  "1in": "1″",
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
const MEP_K = new Set(["sup", "drn", "gas", "cap", "box", "acc", "cln", "cdt"]);

const MEP_IC = {
  cln: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z M8.5 8.5h7v7h-7z",
  cdt: "M9 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0z M5.5 8.5H22 M5.5 15.5H22 M12 8.5v7 M15.5 8.5v7 M19 8.5v7",
};
Object.keys(MEP_IC).forEach(
  (k) =>
    (MEP_IC[k] =
      `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" style="vertical-align:-4px" aria-hidden="true"><path d="${MEP_IC[k]}"/></svg>`),
);
Object.assign(PL_KINDS, {
  sup: { ic: "≈", w: 0.625, dp: 2, h: 0.625, z: 20, pt: 1 },
  drn: { ic: "◎", w: 1.9, dp: 3, h: 1.9, z: 18, pt: 1 },
  cap: { ic: "◍", w: 2.375, dp: 2, h: 2.375, z: 26, pt: 1 },
  gas: { ic: "G", w: 0.84, dp: 2, h: 0.84, z: 12, pt: 1 },
  box: { ic: "▣", w: 4, dp: 2, h: 4, z: 18, pt: 1, el: 1 },
  acc: { ic: "▭", w: 14, dp: 0, h: 14, z: 6, inwall: 1 },
  cln: { ic: MEP_IC.cln, w: 2.875, dp: 3, h: 2.875, z: 18, pt: 1 },
  cdt: { ic: MEP_IC.cdt, w: 0.875, dp: 2, h: 0.875, z: 12, pt: 1, el: 1 },
});
["sup", "drn", "cap", "cln", "gas", "box", "cdt", "acc"].forEach(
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
        { sup: "1/2", gas: "1/2", cdt: "1/2", cap: "2", cln: "2" }[it.k] ||
        "1.5";
    if (it.k === "sup" && !it.hc) it.hc = "c";
    if (MEP_OWN.has(it.k) && (it.odS !== it.sz || !(+it.od > 0))) {
      it.od = T[it.sz]; // another size picked: back to its usual diameter
      it.odS = it.sz;
    }
    it.w = it.h = mepOD(it);
  }
}
/* heights typed from the floor tile: the drawing and the cuts are from the subfloor */
function mepOff() {
  const pl = P.plan;
  if (!pl || pl.mepZ === "sub") return 0;
  try {
    const f =
      P.surfaces.find((x) => x.type === "floor" && x.fromPlan === "floor") ||
      P.surfaces.find((x) => x.type === "floor");
    return f ? +stackOf(f).total || 0 : 0;
  } catch (e) {
    return 0;
  }
}
const mepHole = (it) => mepOD(it) + Math.max(0, +it.cl || 0);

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
  const o = mepOpen0(it, xc, z + mepOff(), x0);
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
  return {
    drn: "D",
    gas: "G",
    cap: "V",
    box: "E",
    acc: "A",
    cln: "CO",
    cdt: "EC",
  }[it.k];
}
/* items of one wall, numbered left to right as the wall is seen */
function mepList(i) {
  const pl = P.plan;
  if (!pl) return [];
  let W;
  try {
    W = planWall(i, planPts());
  } catch (e) {
    return [];
  }
  return pl.items
    .filter((it) => MEP_K.has(it.k) && +it.wall === i)
    .map((it) => (mepNorm(it), { it, x: W.ex(+it.c), L: W.L }))
    .sort((a, b) => a.x - b.x || +b.it.z - +a.it.z)
    .map((q, n) => Object.assign(q, { n: n + 1 }));
}
const mepNo = (it) => {
  const q = mepList(+it.wall).find((v) => v.it === it);
  return q ? q.n : "";
};
/* drawn to size on the wall view, with its number (the table has the sizes) */
function mepElev(it, xc, zc, Y, R, stc, sw, k) {
  mepNorm(it);
  zc += mepOff();
  const no = mepNo(it),
    badge = (x, z, r0) => {
      // number in a circle up-right of the item, with a short leader
      // odd numbers up-right, even down-right: neighbours a few inches apart don't collide
      const r = Math.max(2.6, 5 * k),
        up = no % 2 === 1,
        bx = x + r0 + r * 1.3,
        bz = up ? z + r0 + r * 1.3 : z - r0 - r * 1.3;
      return (
        `<path d="M${x} ${Y(z)}L${bx} ${Y(bz)}" stroke="${stc}" stroke-width="${0.5 * k}"/>` +
        `<circle cx="${bx}" cy="${Y(bz)}" r="${r}" fill="#fff" stroke="${stc}" stroke-width="${0.8 * k}"/>` +
        plText(bx, Y(bz), String(no), r * 1.25, {
          fill: stc,
          fw: 800,
          bg: "none",
        })
      );
    };
  if (it.k === "acc") {
    const x0 = xc - it.w / 2;
    return (
      R(
        x0,
        zc,
        +it.w,
        +it.h,
        `fill="#f3efe6" stroke="${stc}" stroke-width="${sw}" stroke-dasharray="${2 * k} ${1.5 * k}"`,
      ) + badge(xc + it.w / 2, zc + it.h, 0)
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
    return shape + badge(xc, zc, Math.max(b[0], b[1]) / 2);
  }
  const od = mepOD(it),
    col =
      it.k === "sup"
        ? it.hc === "h"
          ? "#d0342c"
          : it.hc === "c"
            ? "#2f6fb5"
            : "#888"
        : it.k === "gas"
          ? "#c9a227"
          : it.k === "cln"
            ? "#f1eee6"
            : it.k === "cdt"
              ? "#c3c7cb"
              : "#9a968c",
    rr = Math.max(od / 2, 1.6 * k, 0.9); // never smaller than a readable dot
  return (
    `<circle cx="${xc}" cy="${Y(zc)}" r="${mepHole(it) / 2}" fill="none" stroke="${stc}" stroke-width="${0.5 * k}" stroke-dasharray="${1 * k} ${1 * k}"/>` +
    `<circle cx="${xc}" cy="${Y(zc)}" r="${rr}" fill="${col}" stroke="${stc}" stroke-width="${sw}"/>` +
    // the square head of the plug / the open end of the conduit
    (it.k === "cln"
      ? R(
          xc - rr * 0.42,
          zc - rr * 0.42,
          rr * 0.84,
          rr * 0.84,
          `fill="none" stroke="${stc}" stroke-width="${sw}"`,
        )
      : it.k === "cdt"
        ? `<circle cx="${xc}" cy="${Y(zc)}" r="${rr * 0.6}" fill="#33363a"/>`
        : "") +
    badge(xc, zc, Math.max(rr, mepHole(it) / 2))
  );
}
/* one row of the table */
function mepRow(q, i) {
  const it = q.it,
    acc = it.k === "acc",
    x = acc ? q.x - it.w / 2 : q.x,
    xr = acc ? q.L - q.x - it.w / 2 : q.L - q.x;
  return {
    n: q.n,
    what: mepName(it),
    x: fmt(Math.max(0, x)),
    xr: fmt(Math.max(0, xr)),
    z: (acc ? mpt("cZb") + " " : "") + fmt(+it.z || 0),
  };
}
function mepRefs(i) {
  const pl = P.plan,
    m = typeof measOf === "function" ? measOf(i, pl) : "fin",
    ml = typeof mt === "function" ? mt("m_" + m) : m;
  return {
    x: mpt("xRef").replace("{m}", ml),
    z: mpt(pl.mepZ === "sub" ? "z_sub" : "z_tile"),
  };
}
/* table in the plan sheet under a wall view */
function mepTableHTML(i) {
  const L = mepList(i);
  if (!L.length) return "";
  const r = mepRefs(i);
  return `<p class="hsec">${mpt("tT").replace("{n}", i + 1)}</p><table class="meptab"><tr><th>${mpt("cNo")}</th><th>${mpt("cWhat")}</th><th>${mpt("cX")}<small>${esc(r.x)}</small></th><th>${mpt("cZ")}<small>${esc(mpt("zref").toLowerCase())} ${esc(r.z)}</small></th></tr>${L.map(
    (q) => {
      const w = mepRow(q, i);
      return `<tr data-act="mepSel:${q.it.id}"><td><b>${w.n}</b></td><td>${esc(w.what)}</td><td>${w.x}<small>${mpt("cXr")} ${w.xr}</small></td><td>${w.z}</td></tr>`;
    },
  ).join(
    "",
  )}</table><div class="grid2">${SEL(mpt("zref"), "plan.mepZ", ["tile", "sub"], 1, "p", "", (o) => mpt("z_" + o))}</div>`;
}
/* the same table on the wall's PDF sheet */
const MEP_ROWH = 30;
function mepTableH(i) {
  const n = mepList(i).length;
  return n ? 70 + n * MEP_ROWH : 0;
}
function mepTablePDF(x, i, M, y, w) {
  const L = mepList(i);
  if (!L.length) return y;
  const r = mepRefs(i),
    FT = (sz, b) =>
      `${b ? "700 " : ""}${sz}px -apple-system,Segoe UI,Roboto,Arial,sans-serif`,
    cols = [M, M + 60, M + w * 0.55, M + w * 0.79];
  x.fillStyle = "#111";
  x.font = FT(22, 1);
  x.fillText(mpt("tT").replace("{n}", i + 1), M, y + 24);
  y += 38;
  x.font = FT(15, 1);
  x.fillStyle = "#555";
  [
    mpt("cNo"),
    mpt("cWhat"),
    `${mpt("cX")} (${r.x})`,
    `${mpt("cZ")} (${r.z})`,
  ].forEach((h, j) => x.fillText(h, cols[j], y + 16));
  y += 24;
  x.strokeStyle = "#bbb";
  x.lineWidth = 1;
  L.forEach((q) => {
    const v = mepRow(q, i);
    x.beginPath();
    x.moveTo(M, y);
    x.lineTo(M + w, y);
    x.stroke();
    x.fillStyle = "#111";
    x.font = FT(18, 1);
    x.fillText(String(v.n), cols[0] + 8, y + 21);
    x.font = FT(17);
    let wt = v.what;
    while (x.measureText(wt).width > cols[2] - cols[1] - 12 && wt.length > 4)
      wt = wt.slice(0, -2);
    x.fillText(wt === v.what ? wt : wt + "…", cols[1], y + 21);
    x.font = FT(18, 1);
    x.fillText(v.x, cols[2], y + 21);
    x.font = FT(14);
    x.fillStyle = "#666";
    x.fillText(
      `${mpt("cXr")} ${v.xr}`,
      cols[2] + x.measureText(v.x).width + 60,
      y + 21,
    );
    x.fillStyle = "#111";
    x.font = FT(18, 1);
    x.fillText(v.z, cols[3], y + 21);
    y += MEP_ROWH;
  });
  return y + 6;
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
      if (P && P.plan && P.plan.items) {
        P.plan.items.forEach(mepNorm);
        // the sheet isn't redrawn while typing: keep the hole size in step
        const e = document.getElementById("mepHoleV"),
          it = e && S.plan && P.plan.items.find((x) => x.id === S.plan.sel);
        if (it) e.textContent = fmt(mepHole(it));
      }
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
      if (typeof h !== "string") return h;
      if (!it) {
        if (typeof V.v === "number" && (V.wsel == null || V.wsel === V.v)) {
          const tb = mepTableHTML(V.v);
          if (tb) h += tb;
        }
        return h;
      }
      if (!MEP_K.has(it.k)) return h;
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
        if (MEP_OWN.has(it.k)) f += F(mpt("od"), p + "od", "len", "p");
        f += F(mpt("cl"), p + "cl", "len", "p");
      }
      f += SEL(mpt("zref"), "plan.mepZ", ["tile", "sub"], 1, "p", "", (o) =>
        mpt("z_" + o),
      );
      f += `<label class="f w2" style="grid-column:1/-1"><span>${mpt("lab")}</span><input data-k="${p}lab" data-sc="p" data-t="text" value="${esc(it.lab || "")}" autocomplete="off"></label>`;
      h = h.replace('</h4><div class="grid2">', '</h4><div class="grid2">' + f);
      if (MEP_OD[it.k])
        h = h.replace(
          "</h4>",
          `</h4><p class="hint">${mpt("hole")}: ⌀ <span id="mepHoleV">${fmt(mepHole(it))}</span>${it.k === "cln" ? "<br>" + mpt("coH") : ""}</p>`,
        );
    } catch (e) {
      console.error(e);
    }
    return h;
  };
}
{
  const a0 = act;
  act = function (a, arg) {
    if (a === "mepSel") {
      S.plan.sel = arg;
      S.plan.wsel = null;
      return renderPlan();
    }
    return a0.apply(this, arguments);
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
            // as the wall is seen from the room, the same as on the wall view
            const xc = planWall(+it.wall, planPts()).ex(+it.c),
              along = it.k === "acc" ? xc - it.w / 2 : xc,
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
