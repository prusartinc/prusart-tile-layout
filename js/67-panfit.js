/* © 2026 PrusArt Inc. All rights reserved. Proprietary software — see LICENSE. */
"use strict";
/* ================= shower pan: the product and how it is cut =================
   - more systems: wedi Fundo Primo, LATICRETE HYDRO BAN (point and linear),
     GoBoard Wedge (built to size), "My pan" (any brand typed in once, kept in DB.pans)
   - one-coat mud: metal lath + a membrane on top (KERDI, HYDRO BAN, RedGard)
   - a ready-made pan as it is sold vs. the shower: the pan is placed by the drain
     (or the cuts are typed in), every side shows how much is cut off or added
     (pre-sloped extension or dry-pack mortar) and how thick the edge ends up.
   Thickness inside a pan: 4 slopes from the drain to a level perimeter (point drain)
   or one slope to the drain edge (linear). Past the pan's edge an add-on keeps
   sloping 1/4″ per foot. Catalog numbers come from the makers' sheets; anything
   not printed there is marked "check the box". */

const PFT = {
  ru: {
    ps_wedi: "wedi Fundo Primo",
    ps_latc: "LATICRETE HYDRO BAN (трап-точка)",
    ps_latlin: "LATICRETE HYDRO BAN Linear",
    ps_gob: "GoBoard Wedge (собирается по размеру)",
    ps_custom: "Мой поддон (любая марка)",
    ps_mudkerdi: "Раствор 1 слой + сетка + мембрана",
    fitT: "Поддон и душ",
    asSold: "Поддон как продаётся",
    mode: "Как ставим",
    m_auto: "По трапу (сам считает срез)",
    m_man: "Вручную: ввожу срез / добор",
    rot: "Повернуть поддон на 90°",
    auto: "сам выбрал",
    g: "Толщина по краю (поддон)",
    h: "Толщина у трапа",
    pdx: "Трап в поддоне: от левого края",
    pdy: "Трап в поддоне: от переднего края",
    cut: "Срез",
    ext: "Добор",
    ek: "Чем добираем",
    ek_ext: "Наставка с уклоном (extension)",
    ek_mortar: "Раствор (dry-pack) + мембрана",
    s_l: "Слева",
    s_r: "Справа",
    s_b: "Сзади",
    s_f: "Спереди",
    edge: "Край",
    none: "—",
    same: "Душ = размер поддона",
    manNote:
      "Вручную: размер душа и место трапа считаются из поддона и срезов.",
    wThin:
      "{s}: после реза край ниже на {d} (по середине {t}). Разница уйдёт в клей / первый ряд на стене — лучше резать поровну с противоположных сторон.",
    wDrain: "Трап ближе {d} к краю душа — проверь, что поддон с ним совместим.",
    wSmall: "После реза поддон уже 24″ — проверь модель.",
    wBox: "Толщины этой модели нет в каталоге — введи «Толщина по краю» с коробки.",
    wLin: "Линейный трап стоит не вдоль той стороны, где у поддона трап — поверни поддон.",
    wGob: "Сторона длиннее 48″ от трапа — одного клина 4′ мало, нужен добор.",
    wExtSch: "Schluter: добор — раствором (dry-pack), сверху KERDI.",
    wExt: "Добор с уклоном 1/4″ на фут: у внешнего края {t}.",
    mortarV: "Раствор на добор: ≈ {v} куб. фут ({b} меш.)",
    myAdd: "＋ Добавить свою модель",
    myT: "Мой поддон",
    myName: "Название (марка, модель)",
    myW: "Ширина",
    myD: "Глубина",
    myDrain: "Трап",
    md_center: "по центру",
    md_off: "смещён",
    md_lin: "линейный (сзади)",
    mySave: "Сохранить",
    myDel: "Удалить модель",
    myNone: "Своих моделей пока нет — добавь первую.",
    mem: "Мембрана сверху",
    lath: "Металлическая сетка в растворе",
    mem_kerdi: "Schluter KERDI",
    mem_hydroban: "LATICRETE HYDRO BAN (жидкая)",
    mem_redgard: "RedGard (жидкая)",
    mem_none: "Другая (выбрать в «пироге»)",
    mLath: "Сетка металлическая 27″×96″",
    mDeck: "Раствор deck mud",
    mPanExt: "Наставка поддона",
    mWedge: "GoBoard Wedge 4′×4′",
    cutsN: "срез",
  },
  en: {
    ps_wedi: "wedi Fundo Primo",
    ps_latc: "LATICRETE HYDRO BAN (point drain)",
    ps_latlin: "LATICRETE HYDRO BAN Linear",
    ps_gob: "GoBoard Wedge (built to size)",
    ps_custom: "My pan (any brand)",
    ps_mudkerdi: "Mud one coat + lath + membrane",
    fitT: "Pan vs. shower",
    asSold: "Pan as sold",
    mode: "Placing",
    m_auto: "By the drain (cuts worked out)",
    m_man: "By hand: I type the cuts / add-ons",
    rot: "Turn the pan 90°",
    auto: "picked itself",
    g: "Edge thickness (pan)",
    h: "Thickness at the drain",
    pdx: "Drain in the pan: from the left edge",
    pdy: "Drain in the pan: from the front edge",
    cut: "Cut",
    ext: "Add",
    ek: "Add-on made of",
    ek_ext: "Pre-sloped extension",
    ek_mortar: "Dry-pack mortar + membrane",
    s_l: "Left",
    s_r: "Right",
    s_b: "Back",
    s_f: "Front",
    edge: "Edge",
    none: "—",
    same: "Shower = pan size",
    manNote:
      "By hand: the shower size and the drain spot follow the pan and the cuts.",
    wThin:
      "{s}: after the cut the edge is {d} lower ({t} in the middle). Thinset / the first wall course takes it up — better cut the same from opposite sides.",
    wDrain:
      "The drain is closer than {d} to the shower edge — check the pan allows it.",
    wSmall: "After the cuts the pan is under 24″ — check the model.",
    wBox: "This model's thickness isn't in the catalog — type the edge thickness from the box.",
    wLin: "The linear drain doesn't run along the pan's drain side — turn the pan.",
    wGob: "A side runs past 48″ from the drain — one 4′ wedge is short, add on.",
    wExtSch: "Schluter: add on with dry-pack mortar, KERDI over it.",
    wExt: "Add-on keeps 1/4″ per foot: {t} at its outer edge.",
    mortarV: "Mortar for the add-on: ≈ {v} cu ft ({b} bags)",
    myAdd: "＋ Add my own model",
    myT: "My pan",
    myName: "Name (brand, model)",
    myW: "Width",
    myD: "Depth",
    myDrain: "Drain",
    md_center: "center",
    md_off: "offset",
    md_lin: "linear (back)",
    mySave: "Save",
    myDel: "Delete model",
    myNone: "No models of your own yet — add the first.",
    mem: "Membrane on top",
    lath: "Metal lath in the mortar",
    mem_kerdi: "Schluter KERDI",
    mem_hydroban: "LATICRETE HYDRO BAN (liquid)",
    mem_redgard: "RedGard (liquid)",
    mem_none: "Other (pick in the layer stack)",
    mLath: "Metal lath 27″×96″",
    mDeck: "Deck mud",
    mPanExt: "Pan extension",
    mWedge: "GoBoard Wedge 4′×4′",
    cutsN: "cut",
  },
};
const pft = (k) => (PFT[lang === "ru" ? "ru" : "en"] || PFT.en)[k] || k;
["ru", "en"].forEach((l) =>
  Object.keys(PFT[l])
    .filter((k) => /^ps_/.test(k))
    .forEach((k) => (SHT[l][k] = PFT[l][k])),
);

/* ---------- catalog ---------- */
{
  const tray = PAN_SYS.tray;
  delete PAN_SYS.tray;
  Object.assign(PAN_SYS, {
    wedi: {
      k: "pre",
      mem: "none",
      brand: "wedi Fundo Primo",
      drain: "center",
      ext: 1,
    },
    latc: {
      k: "pre",
      mem: "none",
      brand: "LATICRETE HYDRO BAN Pre-Sloped",
      drain: "center",
      ext: 1,
    },
    latlin: {
      k: "pre",
      mem: "none",
      brand: "LATICRETE HYDRO BAN Linear Pre-Sloped",
      drain: "linear",
    },
    gob: { k: "wedge", mem: "none", brand: "GoBoard Wedge" },
    custom: { k: "pre", mem: "none", brand: "", drain: "center" },
    tray,
  });
  ["hbclassic", "hblow", "hbss", "hbssthin"].forEach(
    (k) => (PAN_SYS[k].ext = 1),
  );
  // wedi: 40 mm (1 9/16″) even perimeter; drain height from the slope
  PAN_MODELS.wedi = [
    ["1020x1020", 40, 40, 1.5625, null],
    ["1020x1220", 40, 48, 1.5625, null],
    ["914x1524", 36, 60, 1.5625, null],
    ["914x1828", 36, 72, 1.5625, null],
    ["1220x1220", 48, 48, 1.5625, null],
    ["1219x1524", 48, 60, 1.5625, null],
    ["1219x1828", 48, 72, 1.5625, null],
    ["1524x1524", 60, 60, 1.5625, null],
    ["1524x1828", 60, 72, 1.5625, null],
  ];
  // HYDRO BAN: sizes from the sell sheets; perimeter height not printed → typed from the box
  PAN_MODELS.latc = [
    ["3838", 38, 38, null, null],
    ["3648", 36, 48, null, null],
    ["3660", 36, 60, null, null],
    ["4848", 48, 48, null, null],
    ["4872", 48, 72, null, null],
    ["7272", 72, 72, null, null],
    ["3260", 32, 60, null, null],
    ["3260o", 32, 60, null, null, "off"],
    ["3866o", 38, 66, null, null, "off"],
  ];
  PAN_MODELS.latlin = [
    ["3466", 66, 34, null, null],
    ["3866", 66, 38, null, null],
    ["4466", 66, 44, null, null],
    ["5066", 66, 50, null, null],
  ];
  // my own models: [id, w, d, g, h, "off"|"lin"|undefined]
  Object.defineProperty(PAN_MODELS, "custom", {
    enumerable: true,
    get: () =>
      (DB.pans || []).map((p) => [
        p.id,
        +p.w,
        +p.d,
        p.g === "" || p.g == null ? null : +p.g,
        p.h === "" || p.h == null ? null : +p.h,
        p.dr === "off" ? "off" : p.dr === "lin" ? "lin" : undefined,
      ]),
  });
}
/* membranes for one-coat mud */
if (!UNDER.some((u) => u.id === "hydroban"))
  UNDER.push(
    {
      id: "hydroban",
      n: "LATICRETE HYDRO BAN",
      t: 0.03,
      k: "mem",
      u: [[50, "gal ≈50 sf"]],
    },
    {
      id: "redgard",
      n: "Custom RedGard",
      t: 0.03,
      k: "mem",
      u: [[55, "gal ≈55 sf"]],
    },
  );
const PF_MEM = ["kerdi", "hydroban", "redgard", "none"];

/* ---------- defaults ---------- */
{
  const pn = panNorm;
  panNorm = function (s) {
    const r = pn.apply(this, arguments);
    if (s && s.type === "pan") {
      if (!s.pfit)
        s.pfit = {
          mode: "auto",
          cut: { l: 0, r: 0, b: 0, f: 0 },
          ext: { l: 0, r: 0, b: 0, f: 0 },
          ek: "",
        };
      if (!s.pov) s.pov = {};
      if (s.cb && s.cb.mem == null) s.cb.mem = "kerdi";
      if (s.cb && s.cb.lath == null) s.cb.lath = true;
    }
    return r;
  };
}
const pfLin = (s, m) =>
  (PAN_SYS[s.psys] || {}).drain === "linear" || (m && m[5] === "lin");
const pfNum = (v) => (v === "" || v == null || !isFinite(+v) ? null : +v);
const PF_SIDES = ["l", "r", "b", "f"];

/* ---------- the fit ---------- */
function panFit(s, rotO) {
  if (!s || s.type !== "pan") return null;
  if (rotO == null && (!s.pfit || s.pfit.rot == null)) {
    // turn the pan whichever way needs less cutting / adding
    const a = panFit(s, false),
      b = panFit(s, true);
    if (!a || !b) return a || b;
    const sum = (f) =>
      PF_SIDES.reduce((q, k) => q + f.cut[k] + f.ext[k], 0) +
      f.warn.length * 0.01;
    const best = sum(b) < sum(a) - 1e-6 ? b : a;
    best.rotAuto = true;
    return best;
  }
  const sy = PAN_SYS[s.psys];
  if (!sy || sy.k !== "pre") return null;
  const m = panModel(s);
  if (!m) return null;
  const F = s.pfit || {},
    ov = s.pov || {},
    slope = +(s.cb && s.cb.slope) || 0.25,
    lin = pfLin(s, m),
    w = +s.w,
    hh = +s.h,
    warn = [];
  let MW = +m[1],
    MD = +m[2],
    pdx = pfNum(F.pdx),
    pdy = pfNum(F.pdy);
  if (pdx == null) pdx = MW / 2;
  if (pdy == null) pdy = m[5] === "off" ? MD * 0.25 : MD / 2;
  let thin = "b";
  const rot = rotO != null ? rotO : !!F.rot;
  if (rot) {
    [MW, MD] = [MD, MW];
    [pdx, pdy] = [pdy, pdx];
    thin = "r";
  }
  let g = pfNum(ov.g);
  const gBox = g == null && m[3] == null;
  if (g == null) g = m[3] != null ? +m[3] : 1.5;
  if (gBox) warn.push(pft("wBox"));
  // where the pan sits (left-front corner in shower coordinates)
  const d = s.drain || {},
    c = drainCenter(s);
  let x0, y0;
  if (F.mode === "man") {
    const C = F.cut || {},
      E = F.ext || {};
    x0 = -(+C.l || 0) + (+E.l || 0);
    y0 = -(+C.f || 0) + (+E.f || 0);
  } else if (lin) {
    const wid = +d.wid || 2.75,
      along = thin === "b" ? "x" : "y";
    if (d.type === "linear" && !!d.vert !== (along === "y"))
      warn.push(pft("wLin"));
    if (along === "x") {
      x0 = (w - MW) / 2;
      if (d.type === "linear" && +d.y < hh / 2) {
        thin = "f";
        y0 = +d.y > 3 ? +d.y : 0;
      } else
        y0 =
          (d.type === "linear" && hh - (+d.y + wid) > 3 ? +d.y + wid : hh) - MD;
    } else {
      y0 = (hh - MD) / 2;
      if (d.type === "linear" && +d.x < w / 2) {
        thin = "l";
        x0 = +d.x > 3 ? +d.x : 0;
      } else
        x0 =
          (d.type === "linear" && w - (+d.x + wid) > 3 ? +d.x + wid : w) - MW;
    }
  } else {
    x0 = c[0] - pdx;
    y0 = c[1] - pdy;
  }
  // thickness at the drain
  let h = pfNum(ov.h);
  if (h == null && m[4] != null) h = +m[4];
  if (h == null) {
    const run = lin
      ? thin === "b" || thin === "f"
        ? MD
        : MW
      : Math.min(pdx, MW - pdx, pdy, MD - pdy);
    h = Math.max(0.375, g - (run / 12) * slope);
  }
  h = Math.min(h, g);
  const facet = (u, v) => {
    if (lin) {
      const r =
        thin === "b"
          ? (MD - v) / MD
          : thin === "f"
            ? v / MD
            : thin === "l"
              ? u / MW
              : (MW - u) / MW;
      return h + (g - h) * r;
    }
    const rx =
        u < pdx
          ? (pdx - u) / Math.max(pdx, 1e-6)
          : (u - pdx) / Math.max(MW - pdx, 1e-6),
      ry =
        v < pdy
          ? (pdy - v) / Math.max(pdy, 1e-6)
          : (v - pdy) / Math.max(MD - pdy, 1e-6);
    return h + (g - h) * Math.min(1, Math.max(rx, ry));
  };
  const T = (x, y) => {
    const u = x - x0,
      v = y - y0,
      uc = Math.min(MW, Math.max(0, u)),
      vc = Math.min(MD, Math.max(0, v));
    return facet(uc, vc) + (Math.hypot(u - uc, v - vc) / 12) * slope;
  };
  const x1 = x0 + MW,
    y1 = y0 + MD,
    r4 = (v) => Math.round(v * 1000) / 1000;
  const cut = {
      l: r4(Math.max(0, -x0)),
      r: r4(Math.max(0, x1 - w)),
      f: r4(Math.max(0, -y0)),
      b: r4(Math.max(0, y1 - hh)),
    },
    ext = {
      l: r4(Math.max(0, x0)),
      r: r4(Math.max(0, w - x1)),
      f: r4(Math.max(0, y0)),
      b: r4(Math.max(0, hh - y1)),
    };
  // edges of the shower
  const edges = {};
  PF_SIDES.forEach((k) => {
    let mn = 1e9,
      mx = 0;
    for (let i = 0; i <= 24; i++) {
      const q = i / 24,
        p =
          k === "l"
            ? [0, q * hh]
            : k === "r"
              ? [w, q * hh]
              : k === "f"
                ? [q * w, 0]
                : [q * w, hh];
      const tv = T(p[0], p[1]);
      mn = Math.min(mn, tv);
      mx = Math.max(mx, tv);
    }
    edges[k] = { min: mn, max: mx };
  });
  const orig = (k) => {
    let mn = 1e9;
    for (let i = 0; i <= 24; i++) {
      const q = i / 24,
        p =
          k === "l"
            ? [0, q * MD]
            : k === "r"
              ? [MW, q * MD]
              : k === "f"
                ? [q * MW, 0]
                : [q * MW, MD];
      mn = Math.min(mn, facet(p[0], p[1]));
    }
    return mn;
  };
  PF_SIDES.forEach((k) => {
    const o0 = orig(k);
    if (cut[k] > 0.05 && edges[k].min < o0 - 0.24)
      warn.push(
        pft("wThin")
          .replace("{s}", pft("s_" + k))
          .replace("{d}", fmtIn(o0 - edges[k].min) + "″")
          .replace("{t}", fmtIn(edges[k].min) + "″"),
      );
  });
  if (!lin && Math.min(c[0], w - c[0], c[1], hh - c[1]) < 4)
    warn.push(pft("wDrain").replace("{d}", "4″"));
  if (MW - cut.l - cut.r < 24 || MD - cut.f - cut.b < 24)
    warn.push(pft("wSmall"));
  const hasExt = PF_SIDES.some((k) => ext[k] > 0.05);
  let ek =
    F.ek ||
    (sy.ext && !(s.psys === "latc" && m[5] === "off") ? "ext" : "mortar");
  if (!sy.ext) ek = "mortar";
  let mortar = 0;
  if (hasExt) {
    const extMax = Math.max(...PF_SIDES.map((k) => edges[k].max));
    if (/^sch/.test(s.psys)) warn.push(pft("wExtSch"));
    warn.push(pft("wExt").replace("{t}", fmtIn(extMax) + "″"));
    if (ek === "mortar")
      for (let x = 0.5; x < w; x += 1)
        for (let y = 0.5; y < hh; y += 1)
          if (x < x0 || x > x1 || y < y0 || y > y1) mortar += T(x, y);
  }
  const mud = P.mud || {},
    bagY = +mud.bag > 0 ? +mud.bag : 0.5,
    extra = mud.waste != null ? +mud.waste : 10;
  return {
    m,
    rot,
    MW,
    MD,
    pdx,
    pdy,
    lin,
    thin,
    g,
    h,
    gBox,
    x0,
    y0,
    cut,
    ext,
    edges,
    edgeMax: Math.max(...PF_SIDES.map((k) => edges[k].max)),
    T,
    hasExt,
    ek,
    mortarCuft: mortar / 1728,
    mortarBags:
      mortar > 0 ? Math.ceil(((mortar / 1728) * (1 + extra / 100)) / bagY) : 0,
    warn,
  };
}

/* manual mode: the shower follows the pan */
function pfApplyMan(s) {
  const F = s.pfit;
  if (!F || F.mode !== "man") return;
  const m = panModel(s);
  if (!m || (PAN_SYS[s.psys] || {}).k !== "pre") return;
  let MW = +m[1],
    MD = +m[2],
    pdx = pfNum(F.pdx),
    pdy = pfNum(F.pdy);
  if (pdx == null) pdx = MW / 2;
  if (pdy == null) pdy = m[5] === "off" ? MD * 0.25 : MD / 2;
  if (F.rot) {
    [MW, MD] = [MD, MW];
    [pdx, pdy] = [pdy, pdx];
  }
  const C = F.cut || {},
    E = F.ext || {},
    n = (v) => Math.max(0, +v || 0);
  const w = MW - n(C.l) - n(C.r) + n(E.l) + n(E.r),
    h = MD - n(C.f) - n(C.b) + n(E.f) + n(E.b);
  if (w < 12 || h < 12) return;
  s.w = Math.round(w * 1000) / 1000;
  s.h = Math.round(h * 1000) / 1000;
  const d = s.drain || (s.drain = {});
  if (!pfLin(s, m) && d.type !== "linear") {
    d.type = "center";
    d.x = pdx - n(C.l) + n(E.l);
    d.y = pdy - n(C.f) + n(E.f);
  }
}
/* picking a model keeps the shower (from the plan or already measured); only the drain kind follows */
{
  const pa = panApplyModel;
  panApplyModel = function (s) {
    if (!(s.fromPlan || (s.pfit && s.pfit.keep))) {
      const r = pa.apply(this, arguments);
      if (s.pfit) s.pfit.keep = true;
      return r;
    }
    const m = panModel(s);
    if (!m) return;
    const d = s.drain || (s.drain = {});
    if (pfLin(s, m) && d.type !== "linear") {
      const len = Math.max(12, +s.w - 1);
      Object.assign(d, {
        type: "linear",
        vert: false,
        len,
        wid: 2.75,
        x: (+s.w - len) / 2,
        y: +s.h - 1 - 2.75,
      });
    } else if (!pfLin(s, m) && d.type === "linear")
      Object.assign(d, { type: "center", x: +s.w / 2, y: +s.h / 2 });
  };
}
/* the calc uses the real edges after cutting / adding; GoBoard wedge is built to size */
{
  const pc = panCalc;
  panCalc = function (s) {
    const R = pc.apply(this, arguments);
    try {
      const sy = PAN_SYS[s.psys] || {};
      if (sy.k === "pre" && R.m) {
        const f = panFit(s);
        if (f) {
          R.base = f.edgeMax;
          R.atDrain = f.h;
          R.parts = [{ n: sht("pPan"), t: f.edgeMax, c: "#e9b35c" }];
          R.fit = f;
        }
      } else if (sy.k === "wedge") {
        const at = 0.125;
        R.base = at + R.fall;
        R.atDrain = at;
        R.parts = [{ n: "GoBoard Wedge", t: R.base, c: "#e9b35c" }];
      }
      R.edge = R.base + R.pan.total;
      R.recess = R.edge - R.fl.total;
    } catch (e) {
      console.error(e);
    }
    return R;
  };
}
/* one-coat mud: the chosen membrane goes into the layer stack */
{
  const ch = changed;
  changed = function () {
    try {
      const s = typeof cur === "function" && !S.plan ? cur() : null;
      if (s && s.type === "pan") {
        panNorm(s);
        if (s.psys === "mudkerdi" && s.cb.mem !== "none") {
          s.stack = s.stack || {};
          s.stack.under = s.cb.mem;
        }
        pfApplyMan(s);
      }
    } catch (e) {
      console.error(e);
    }
    return ch.apply(this, arguments);
  };
}

/* ---------- drawing ---------- */
function pfSVG(s, f) {
  const w = +s.w,
    h = +s.h,
    bx0 = Math.min(0, f.x0),
    by0 = Math.min(0, f.y0),
    bx1 = Math.max(w, f.x0 + f.MW),
    by1 = Math.max(h, f.y0 + f.MD),
    pad = Math.max(w, h) * 0.12,
    W = bx1 - bx0 + 2 * pad,
    H = by1 - by0 + 2 * pad,
    fs = Math.max(w, h) / 15,
    Y = (v) => -v;
  let o = `<svg viewBox="${bx0 - pad} ${Y(by1 + pad)} ${W} ${H}" class="pfsvg"><defs><pattern id="pfh" width="${fs / 2}" height="${fs / 2}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="${fs / 2}" height="${fs / 2}" fill="#f6d9d5"/><line x1="0" y1="0" x2="0" y2="${fs / 2}" stroke="#d0342c" stroke-width="${fs / 12}"/></pattern></defs>`;
  // what gets cut: pan outside the shower (drawn as hatched pan, shower covers it)
  o += `<rect x="${f.x0}" y="${Y(f.y0 + f.MD)}" width="${f.MW}" height="${f.MD}" fill="url(#pfh)"/>`;
  o += `<rect x="0" y="${Y(h)}" width="${w}" height="${h}" fill="#c9d3a6"/>`; // add-on shows where the pan isn't
  const ix0 = Math.max(0, f.x0),
    iy0 = Math.max(0, f.y0),
    ix1 = Math.min(w, f.x0 + f.MW),
    iy1 = Math.min(h, f.y0 + f.MD);
  if (ix1 > ix0 && iy1 > iy0)
    o += `<rect x="${ix0}" y="${Y(iy1)}" width="${ix1 - ix0}" height="${iy1 - iy0}" fill="#efe6cf"/>`;
  o += `<rect x="${f.x0}" y="${Y(f.y0 + f.MD)}" width="${f.MW}" height="${f.MD}" fill="none" stroke="#8a6d3b" stroke-width="${fs / 9}" stroke-dasharray="${fs / 2} ${fs / 3}"/>`;
  o += `<rect x="0" y="${Y(h)}" width="${w}" height="${h}" fill="none" stroke="#161512" stroke-width="${fs / 6}"/>`;
  const d = s.drain || {},
    c = drainCenter(s);
  o +=
    d.type === "linear"
      ? d.vert
        ? `<rect x="${+d.x}" y="${Y(+d.y + +d.len)}" width="${+d.wid || 2.75}" height="${+d.len}" fill="#161512"/>`
        : `<rect x="${+d.x}" y="${Y(+d.y + (+d.wid || 2.75))}" width="${+d.len}" height="${+d.wid || 2.75}" fill="#161512"/>`
      : `<circle cx="${c[0]}" cy="${Y(c[1])}" r="${fs * 0.45}" fill="#161512"/>`;
  const lab = (x, y, txt, col, anc = "middle") =>
    `<text x="${x}" y="${Y(y)}" font-size="${fs * 0.78}" font-weight="700" text-anchor="${anc}" dominant-baseline="middle" fill="${col || "#161512"}" paint-order="stroke" stroke="#fff" stroke-width="${fs / 5}">${esc(txt)}</text>`;
  const sideTxt = (k) =>
    f.cut[k] > 0.05
      ? `−${fmtIn(f.cut[k])}″`
      : f.ext[k] > 0.05
        ? `+${fmtIn(f.ext[k])}″`
        : "";
  const col = (k) => (f.cut[k] > 0.05 ? "#b02a22" : "#4c5a1e");
  if (sideTxt("l")) o += lab(fs * 0.4, h / 2, sideTxt("l"), col("l"), "start");
  if (sideTxt("r"))
    o += lab(w - fs * 0.4, h / 2, sideTxt("r"), col("r"), "end");
  if (sideTxt("f")) o += lab(w / 2, fs * 0.8, sideTxt("f"), col("f"));
  if (sideTxt("b")) o += lab(w / 2, h - fs * 0.8, sideTxt("b"), col("b"));
  o += lab(c[0], c[1] + fs * 1.1, `${fmtIn(f.h)}″`);
  return o + "</svg>";
}

/* ---------- panel ---------- */
function pfHTML(s) {
  const sy = PAN_SYS[s.psys] || {};
  let h = "";
  if (sy.k === "mud1") {
    h += `<div class="grid">${SEL(pft("mem"), "cb.mem", PF_MEM, 1, "s", "w2", (o) => pft("mem_" + o))}</div>${CHK(pft("lath"), "cb.lath", 1)}`;
    return h;
  }
  if (sy.k === "wedge") {
    const R = panCalc(s);
    if (R.run > 48) h += `<p class="note">${pft("wGob")}</p>`;
    return h;
  }
  if (s.psys === "custom") {
    const L = DB.pans || [];
    h += `<div class="btns">${L.map((p) => `<button class="btn sm" data-act="pfMy:${p.id}">✎ ${esc(p.n || p.id)}</button>`).join("")}<button class="btn sm" data-act="pfMy:new">${pft("myAdd")}</button></div>`;
    if (!L.length) h += `<p class="hint">${pft("myNone")}</p>`;
  }
  const f = panFit(s);
  if (!f) return h;
  const m = f.m,
    FT = s.pfit;
  h += `<p class="hsec">${pft("fitT")}</p><p class="hint">${pft("asSold")}: <b>${fmtIn(+m[1])}″ × ${fmtIn(+m[2])}″</b> · ${pft("edge")} ${fmtIn(f.g)}″ · ${sht("pAtDrain").replace(/\s*\(.*\)/, "")} ${fmtIn(f.h)}″</p>`;
  h += `<div class="grid">${optLenS(pft("g"), "pov.g", s.pov.g, m[3] != null ? +m[3] : 1.5)}${optLenS(pft("h"), "pov.h", s.pov.h, f.h)}`;
  if (m[5] === "off" || s.psys === "custom")
    h +=
      optLenS(pft("pdx"), "pfit.pdx", FT.pdx, f.pdx) +
      optLenS(pft("pdy"), "pfit.pdy", FT.pdy, f.pdy);
  h += `${SEL(pft("mode"), "pfit.mode", ["auto", "man"], 1, "s", "w2", (o) => pft("m_" + o))}</div>${CHK(pft("rot") + (f.rotAuto ? ` <small>(${pft("auto")}${f.rot ? " ✓" : ""})</small>` : ""), "pfit.rot", 1)}`;
  if (FT.mode === "man") {
    h += `<p class="hint">${pft("manNote")}</p><div class="grid">${PF_SIDES.map((k) => F(`${pft("cut")} · ${pft("s_" + k)}`, "pfit.cut." + k)).join("")}${PF_SIDES.map((k) => F(`${pft("ext")} · ${pft("s_" + k)}`, "pfit.ext." + k)).join("")}</div>`;
  }
  h += pfSVG(s, f);
  h += `<div class="pftab">${PF_SIDES.map((k) => {
    const what =
      f.cut[k] > 0.05
        ? `<span class="pfc">${pft("cut")} ${fmtIn(f.cut[k])}″</span>`
        : f.ext[k] > 0.05
          ? `<span class="pfe">${pft("ext")} ${fmtIn(f.ext[k])}″</span>`
          : `<span>${pft("none")}</span>`;
    const e = f.edges[k],
      et =
        Math.abs(e.max - e.min) < 1 / 32
          ? `${fmtIn(e.max)}″`
          : `${fmtIn(e.min)}–${fmtIn(e.max)}″`;
    return `<div><b>${pft("s_" + k)}</b>${what}<small>${pft("edge")} ${et}</small></div>`;
  }).join("")}</div>`;
  if (f.hasExt) {
    if (sy.ext)
      h += `<div class="grid">${SEL(pft("ek"), "pfit.ek", ["ext", "mortar"], 1, "s", "w2", (o) => pft("ek_" + o))}</div>`;
    if (f.ek === "mortar" && f.mortarCuft > 0)
      h += `<p class="hint">${pft("mortarV")
        .replace("{v}", Math.round(f.mortarCuft * 10) / 10)
        .replace("{b}", f.mortarBags)}</p>`;
  }
  if (
    FT.mode !== "man" &&
    (Math.abs(+s.w - f.MW) > 0.01 || Math.abs(+s.h - f.MD) > 0.01)
  )
    h += `<div class="btns"><button class="btn sm" data-act="pfSame">${pft("same")}</button></div>`;
  h += f.warn.map((x) => `<p class="note">${esc(x)}</p>`).join("");
  return h;
}
{
  const ps = panSection;
  panSection = function (s) {
    let h = ps.apply(this, arguments);
    try {
      panNorm(s);
      if (s.psys === "custom") {
        // option names for my own models
        h = h.replace(
          /(<select data-k="pmodel"[^>]*>)([\s\S]*?)(<\/select>)/,
          (a, o, mid, e) =>
            o +
            `<option value="">—</option>` +
            (DB.pans || [])
              .map(
                (p) =>
                  `<option value="${esc(p.id)}" ${p.id === s.pmodel ? "selected" : ""}>${esc(p.n || p.id)} · ${fmtIn(+p.w)}″ × ${fmtIn(+p.d)}″</option>`,
              )
              .join("") +
            e,
        );
      }
      const mark = `<p class="hsec">${sht("shCalc")}</p>`,
        i = h.indexOf(mark),
        add = pfHTML(s);
      if (add) h = i >= 0 ? h.slice(0, i) + add + h.slice(i) : h + add;
    } catch (e) {
      console.error(e);
    }
    return h;
  };
}

/* ---------- my own models ---------- */
function pfMyModal(id) {
  DB.pans = DB.pans || [];
  const p = DB.pans.find((x) => x.id === id) || {
      id: "",
      n: "",
      w: 36,
      d: 60,
      g: 1.5,
      h: "",
      dr: "center",
      pdx: "",
      pdy: "",
    },
    v = (x) => (x === "" || x == null ? "" : fmtIn(+x)),
    inp = (lab, k, val, ph) =>
      `<label class="f"><span>${lab}</span><input data-pfm="${k}" value="${val}" ${ph ? `placeholder="${ph}"` : ""} autocomplete="off"></label>`;
  modal(
    `<h3>${pft("myT")}</h3><div class="grid"><label class="f w2"><span>${pft("myName")}</span><input data-pfm="n" value="${esc(p.n)}" autocomplete="off"></label>${inp(pft("myW"), "w", v(p.w))}${inp(pft("myD"), "d", v(p.d))}${inp(pft("g"), "g", v(p.g))}${inp(pft("h"), "h", v(p.h), t("autoV"))}<label class="f w2"><span>${pft("myDrain")}</span><select data-pfm="dr">${["center", "off", "lin"].map((k) => `<option value="${k}" ${p.dr === k ? "selected" : ""}>${pft("md_" + k)}</option>`).join("")}</select></label>${inp(pft("pdx"), "pdx", v(p.pdx), t("autoV"))}${inp(pft("pdy"), "pdy", v(p.pdy), t("autoV"))}</div><div class="btns"><button class="btn p" data-act="pfMySave:${esc(p.id || "new")}">${pft("mySave")}</button>${p.id ? `<button class="btn d" data-act="pfMyDel:${esc(p.id)}">${pft("myDel")}</button>` : ""}<button class="btn" data-act="closeModal">${t("cancel")}</button></div>`,
  );
}
function pfMySave(id) {
  const g = (k) => {
      const el = $(`#mbody [data-pfm="${k}"]`);
      return el ? el.value : "";
    },
    L = (k) => {
      const s2 = String(g(k)).trim();
      if (!s2) return "";
      const v = parseLen(s2);
      return isFinite(v) && v >= 0 ? v : "";
    };
  const w = L("w"),
    d = L("d");
  if (!(w > 0 && d > 0)) return toast("?", false);
  DB.pans = DB.pans || [];
  let p = DB.pans.find((x) => x.id === id);
  if (!p) {
    p = { id: "my" + uid().slice(0, 6) };
    DB.pans.push(p);
  }
  Object.assign(p, {
    n: String(g("n")).trim().slice(0, 60) || `${fmtIn(w)}″ × ${fmtIn(d)}″`,
    w,
    d,
    g: L("g"),
    h: L("h"),
    dr: g("dr") || "center",
    pdx: L("pdx"),
    pdy: L("pdy"),
  });
  const s = cur();
  if (s && s.type === "pan") {
    s.psys = "custom";
    s.pmodel = p.id;
    s.pfit = s.pfit || {};
    if (p.pdx !== "") s.pfit.pdx = p.pdx;
    if (p.pdy !== "") s.pfit.pdy = p.pdy;
  }
  closeModal();
  changed();
  renderPanel();
  saveSoon();
}
{
  const a0 = act;
  act = function (a, arg) {
    if (a === "pfSame") {
      const s = cur(),
        f = panFit(s);
      if (!f) return;
      bkBefore(pft("same"));
      s.w = f.MW;
      s.h = f.MD;
      if (!f.lin && s.drain) {
        s.drain.x = f.pdx;
        s.drain.y = f.pdy;
      }
      changed();
      return renderPanel();
    }
    if (a === "pfMy") return pfMyModal(arg === "new" ? "" : arg);
    if (a === "pfMySave") return pfMySave(arg === "new" ? "" : arg);
    if (a === "pfMyDel") {
      DB.pans = (DB.pans || []).filter((p) => p.id !== arg);
      const s = cur();
      if (s && s.pmodel === arg) s.pmodel = "";
      closeModal();
      changed();
      renderPanel();
      return saveSoon();
    }
    return a0.apply(this, arguments);
  };
}

/* ---------- materials ---------- */
{
  const mt = materials;
  materials = function () {
    const rows = mt.apply(this, arguments);
    try {
      P.surfaces
        .filter((s) => s.type === "pan")
        .forEach((s) => {
          panNorm(s);
          const sy = PAN_SYS[s.psys] || {},
            area = (+s.w * +s.h) / 144;
          if (sy.k === "pre") {
            const f = panFit(s);
            if (!f) return;
            const m = f.m,
              nm =
                s.psys === "custom"
                  ? ((DB.pans || []).find((p) => p.id === m[0]) || {}).n || ""
                  : sy.brand;
            const cuts = PF_SIDES.filter((k) => f.cut[k] > 0.05)
              .map((k) => `${pft("s_" + k)} ${fmtIn(f.cut[k])}″`)
              .join(", ");
            rows.push([
              `${nm} ${fmtIn(+m[1])}″×${fmtIn(+m[2])}″`,
              `1 ${t("pcs")}`,
              cuts ? `${pft("cutsN")}: ${cuts}` : "",
            ]);
            if (f.hasExt && f.ek === "ext") {
              let n = 0;
              PF_SIDES.forEach((k) => {
                if (f.ext[k] <= 0.05) return;
                const len = k === "l" || k === "r" ? +s.h : +s.w;
                n += Math.ceil(len / 72) * Math.ceil(f.ext[k] / 12);
              });
              rows.push([
                `${pft("mPanExt")} · ${sy.brand}`,
                `${n} ${t("pcs")}`,
                PF_SIDES.filter((k) => f.ext[k] > 0.05)
                  .map((k) => `${pft("s_" + k)} +${fmtIn(f.ext[k])}″`)
                  .join(", "),
              ]);
            }
            if (f.mortarBags)
              rows.push([
                `${pft("mDeck")} (${s.name})`,
                `${f.mortarBags}`,
                `≈ ${Math.round(f.mortarCuft * 10) / 10} cu ft`,
              ]);
          } else if (sy.k === "wedge") {
            rows.push([
              pft("mWedge"),
              `${Math.max(4, Math.ceil((area / 16) * 1.15))} ${t("pcs")}`,
              s.name,
            ]);
          } else if (sy.k === "mud1" || sy.k === "mud2") {
            const D = typeof mudData === "function" ? mudData(s) : null;
            if (D && !D.prefab)
              rows.push([
                `${pft("mDeck")} (${s.name})`,
                `${D.bags}`,
                `≈ ${Math.round(D.cuft * 10) / 10} cu ft`,
              ]);
            if (sy.k === "mud1" && s.cb.lath)
              rows.push([
                pft("mLath"),
                `${Math.max(1, Math.ceil((area * 1.1) / 18))} ${t("pcs")}`,
                s.name,
              ]);
          }
        });
    } catch (e) {
      console.error(e);
    }
    return rows;
  };
}
