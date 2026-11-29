/* © 2026 PrusArt Inc. All rights reserved. Proprietary software — see LICENSE. */
"use strict";
/* ================= my defaults for new projects =================
   DB.my holds the crew's usual choices: wall / floor tile, grout, what goes
   under tile on wet walls (board, sheet size), edge profile, shower tile
   height, waste, what walls are measured to. Every project created after
   they are set starts with them (P.myOn marks such a project, so old
   projects never change). "Save as my defaults" takes them from the
   project that is open. Home → Tools → My defaults. */

const MYT = {
  ru: {
    t: "Мои стандарты",
    hint: "С этим начинается каждый новый проект. Старые проекты не меняются.",
    wt: "Плитка на стенах",
    ft: "Плитка на полу",
    w: "Ширина",
    h: "Высота",
    g: "Шов",
    brd: "Под плитку на мокрых стенах",
    bsize: "Листы",
    prof: "Профиль на краях",
    tzh: "Высота плитки в душе / над ванной",
    waste: "Запас на бой, %",
    meas: "Размеры стен обычно по",
    fromCur: "Взять из открытого проекта",
    fromCurD: "плитка, шов, профиль, доска, запас",
    saved: "Сохранено как мои стандарты",
    off: "Не использовать",
    sec: "Стандарты",
  },
  en: {
    t: "My defaults",
    hint: "Every new project starts with these. Old projects don't change.",
    wt: "Wall tile",
    ft: "Floor tile",
    w: "Width",
    h: "Height",
    g: "Grout joint",
    brd: "Under tile on wet walls",
    bsize: "Sheets",
    prof: "Edge profile",
    tzh: "Tile height in the shower / over the tub",
    waste: "Waste allowance, %",
    meas: "Walls are usually measured to",
    fromCur: "Take from the open project",
    fromCurD: "tile, grout, profile, board, waste",
    saved: "Saved as my defaults",
    off: "Don't use",
    sec: "Defaults",
  },
};
const myt = (k) => (MYT[lang === "ru" ? "ru" : "en"] || MYT.en)[k] || k;

function myDef() {
  return {
    on: true,
    wt: { w: 12, h: 24 },
    ft: { w: 24, h: 24 },
    g: 0.125,
    brd: "hb12",
    bsize: "4x8",
    prof: "JOLLY",
    tzh: 84,
    waste: 10,
    meas: "frame",
  };
}
function myGet() {
  if (!DB.my) return null;
  const d = myDef(),
    m = DB.my;
  m.wt = Object.assign({}, d.wt, m.wt || {});
  m.ft = Object.assign({}, d.ft, m.ft || {});
  for (const k in d) if (m[k] == null) m[k] = d[k];
  // a mistyped value never reaches a new project: sizes must be > 0, waste 0–50 %
  ["wt", "ft"].forEach((t2) =>
    ["w", "h"].forEach((x) => {
      if (!(+m[t2][x] > 0)) m[t2][x] = d[t2][x];
    }),
  );
  if (!(+m.g >= 0) || +m.g > 1) m.g = d.g;
  if (!(+m.tzh > 0)) m.tzh = d.tzh;
  if (!(+m.waste >= 0) || +m.waste > 50) m.waste = d.waste;
  return m.on === false ? null : m;
}
const myOn = () => !!(P && P.myOn && myGet());

/* ---------- applying them ---------- */
{
  const np = newProject;
  newProject = function (sample) {
    const p = np.apply(this, arguments);
    const m = !sample && myGet();
    if (m && p) {
      p.myOn = 1;
      p.waste = +m.waste || p.waste;
      if (m.prof) p.sch.type = p.sch.profile = m.prof;
    }
    return p;
  };
}
{
  const ns = newSurface;
  newSurface = function (type) {
    const s = ns.apply(this, arguments);
    if (!myOn()) return s;
    const m = myGet(),
      copied =
        type === "wall" &&
        P.surfaces.some((x) => x.type === "wall" && x.id !== s.id);
    if (type === "wall" && !copied)
      Object.assign(s.tile, {
        w: +m.wt.w,
        h: +m.wt.h,
        g: +m.g,
        pattern: +m.wt.w === +m.wt.h ? "grid" : s.tile.pattern,
      });
    if (type === "floor")
      Object.assign(s.tile, { w: +m.ft.w, h: +m.ft.h, g: +m.g });
    return s;
  };
}
{
  const st = stdTile;
  stdTile = function (type) {
    const tl = st.apply(this, arguments);
    if (!myOn() || type === "pan") return tl;
    const m = myGet(),
      d = type === "floor" ? m.ft : m.wt;
    Object.assign(tl, { w: +d.w, h: +d.h, g: +m.g });
    if (+d.w === +d.h) tl.pattern = "grid";
    return tl;
  };
}
/* the new-project questions start with them too */
{
  const nd = nhDefaults;
  nhDefaults = function () {
    const N = nd.apply(this, arguments),
      m = myGet();
    if (m) {
      Object.assign(N.tiles, {
        ww: +m.wt.w,
        wh: +m.wt.h,
        fw: +m.ft.w,
        fh: +m.ft.h,
      });
      if (m.prof) N.prof = m.prof;
      if (N.sh && m.tzh) N.sh.h = +m.tzh;
    }
    return N;
  };
}
/* plan: measured-to, board, sheet size, tile height on new tubs / showers */
{
  const pe = planEnsure;
  planEnsure = function () {
    const pl = pe.apply(this, arguments);
    if (pl && myOn()) {
      const m = myGet();
      if (m.meas && pl.meas == null) pl.meas = m.meas;
      (pl.walls || []).forEach((w) => {
        if (w && w.bsize == null) w.bsize = m.bsize;
      });
      (pl.items || []).forEach((it) => {
        if (
          it.tzh != null &&
          !it.myT &&
          (it.k === "shower" || it.k === "tub")
        ) {
          it.tzh = +m.tzh || it.tzh;
          it.myT = 1;
        }
      });
    }
    return pl;
  };
}
{
  const bo = brdOf;
  brdOf = function (i, pl, wet) {
    const w = ((pl || {}).walls || [])[i] || {};
    if ((!w.brd || w.brd === "auto") && wet && wet.has(i) && myOn())
      return myGet().brd || "hb12";
    return bo.apply(this, arguments);
  };
}

/* ---------- the screen ---------- */
function myModal() {
  if (!DB.my) DB.my = myDef();
  const m = myGet() || DB.my,
    profs = Object.keys(PROF).filter((k) => PROF[k].use === "edge"),
    brds = BRD_K.filter((k) => k !== "auto" && k !== "dry");
  modal(
    `<h3>⭐ ${myt("t")}</h3><p class="hint">${myt("hint")}</p>` +
      `<p class="hsec">${myt("wt")}</p><div class="grid">${F(myt("w"), "my.wt.w", "len", "d")}${F(myt("h"), "my.wt.h", "len", "d")}</div>` +
      `<p class="hsec">${myt("ft")}</p><div class="grid">${F(myt("w"), "my.ft.w", "len", "d")}${F(myt("h"), "my.ft.h", "len", "d")}</div>` +
      `<div class="grid">${F(myt("g"), "my.g", "len", "d")}${F(myt("waste"), "my.waste", "num", "d")}${F(myt("tzh"), "my.tzh", "len", "d", "w2")}${SEL(myt("brd"), "my.brd", brds, 0, "d", "w2", (o) => underOf(o).n)}${SEL(myt("bsize"), "my.bsize", ["4x8", "3x5"], 0, "d", "", (o) => o.replace("x", "×"))}${SEL(myt("prof"), "my.prof", profs, 0, "d", "", (o) => o)}${SEL(myt("meas"), "my.meas", ["frame", "dry", "tile", "fin"], 0, "d", "w2", (o) => (typeof mt === "function" ? mt("m_" + o) : o))}</div>` +
      `<div class="btns">${P ? `<button class="btn" data-act="myFromCur">${myt("fromCur")}</button>` : ""}<button class="btn p" data-act="closeModal">${t("done")}</button></div>`,
  );
}
function myFromCur() {
  if (!P) return;
  const m = DB.my || (DB.my = myDef()),
    w = P.surfaces.find((s) => s.type === "wall"),
    f = P.surfaces.find((s) => s.type === "floor");
  if (w) {
    m.wt = { w: +w.tile.w, h: +w.tile.h };
    m.g = +w.tile.g;
  }
  if (f) m.ft = { w: +f.tile.w, h: +f.tile.h };
  m.waste = +P.waste || m.waste;
  if (P.sch && P.sch.type) m.prof = P.sch.type;
  const pl = P.plan;
  if (pl) {
    if (pl.meas) m.meas = pl.meas;
    const wb = (pl.walls || []).find(
      (x) => x && x.brd && x.brd !== "auto" && x.brd !== "dry",
    );
    if (wb) m.brd = wb.brd;
    const wz = (pl.items || []).find(
      (it) => it.tzh != null && (it.k === "shower" || it.k === "tub"),
    );
    if (wz) m.tzh = +wz.tzh;
  }
  m.on = true;
  saveSoon();
  toast(myt("saved"), false);
  myModal();
}
{
  const a0 = act;
  act = function (a) {
    if (a === "myModal") return myModal();
    if (a === "myFromCur") return myFromCur();
    return a0.apply(this, arguments);
  };
}
/* Home → Tools: one more button */
{
  const rh = renderHome;
  renderHome = function () {
    const r = rh.apply(this, arguments);
    try {
      const tl = !S.nh && homeEl().querySelector(".htools");
      if (tl && !tl.querySelector('[data-act="myModal"]'))
        tl.insertAdjacentHTML(
          "afterbegin",
          `<button data-act="myModal"><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg><span>${myt("t")}</span></button>`,
        );
    } catch (e) {}
    return r;
  };
}
