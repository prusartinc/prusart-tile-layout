/* © 2026 PrusArt Inc. All rights reserved. Proprietary software — see LICENSE. */
"use strict";
/* ================= one-page sheet for the GC =================
   Share → "Sheet for the GC": who hangs drywall + a note, then a PDF page:
   the plan with sizes; each wall: what is on it now, tear to studs or not,
   what goes under tile, tile height; niches / shelves; valve, head, drain,
   curb; glass; what has to be ready before the tile crew comes (blocking,
   drywall, heated-floor circuit, valve and drain set). */

const GCX = {
  ru: {
    btn: "Лист для GC",
    btnD: "план, стены, ниши, что подготовить",
    t: "Лист для GC",
    who: "Кто закрывает гипсокартон",
    w_gc: "GC",
    w_us: "мы (PrusArt)",
    w_sub: "субподрядчик",
    note: "Примечание для GC",
    make: "Сделать PDF",
    noPlan:
      "Без плана комнаты лист будет без чертежа — только списки. План: вкладка «План».",
    title: "ЛИСТ ДЛЯ GC — ПЛИТКА",
    walls: "Стены",
    wall: "Стена",
    now: "сейчас",
    demo: "снять до стоек",
    keep: "оставить",
    under: "под плитку",
    tileTo: "плитка до",
    noTile: "без плитки",
    built: "Ниши, полки, сантехника",
    fromL: "от левого угла",
    bottom: "низ на",
    center: "центр на",
    afloor: "от пола",
    deep: "глубина",
    pan: "Поддон",
    drain: "трап",
    curb: "бордюр",
    slope: "уклон 1/4″ на фут к трапу",
    ready: "Подготовить до нашего прихода",
    rDry: "Закрыть гипсокартоном стены {w} — {who}",
    rDryAll: "Гипсокартон: {who}",
    rGlass: "Блокировка под стекло: стена {w}",
    rBar: "Блокировка под поручни / полки: по согласованию с клиентом",
    rValve: "Смеситель (клапан) установлен на {z} от пола, по плану",
    rHead: "Выход лейки на {z} от пола",
    rDrain: "Трап установлен по плану, слив проверен",
    rHeat:
      "Подогрев пола: отдельная линия {v}V, GFCI, коробка под терморегулятор",
    rPlumb:
      "Стены в плоскости и в отвес (допуск 1/8″ на 8′); выгнутые стены выровнять",
    rBow: "Стена {w} выгнута на {v} — выровнять",
    rInsp: "Инспекция каркаса / сантехники пройдена до закрытия стен",
    sign: "Подготовлено",
    date: "Дата",
    notes: "Примечания",
  },
  en: {
    btn: "Sheet for the GC",
    btnD: "plan, walls, niches, what to prep",
    t: "Sheet for the GC",
    who: "Who hangs the drywall",
    w_gc: "GC",
    w_us: "us (PrusArt)",
    w_sub: "a subcontractor",
    note: "Note for the GC",
    make: "Make the PDF",
    noPlan:
      "Without a room plan the sheet has no drawing — lists only. Plan: the Plan tab.",
    title: "SCOPE SHEET FOR THE GC — TILE",
    walls: "Walls",
    wall: "Wall",
    now: "now",
    demo: "tear to the studs",
    keep: "keep",
    under: "under tile",
    tileTo: "tile to",
    noTile: "no tile",
    built: "Niches, shelves, plumbing",
    fromL: "from the left corner",
    bottom: "bottom at",
    center: "centre at",
    afloor: "above the floor",
    deep: "depth",
    pan: "Shower pan",
    drain: "drain",
    curb: "curb",
    slope: "slope 1/4″ per foot to the drain",
    ready: "Ready before the tile crew comes",
    rDry: "Drywall on walls {w} — {who}",
    rDryAll: "Drywall: {who}",
    rGlass: "Blocking for the glass: wall {w}",
    rBar: "Blocking for grab bars / shelves: as agreed with the client",
    rValve: "Valve set at {z} above the floor, per plan",
    rHead: "Shower head outlet at {z} above the floor",
    rDrain: "Drain set per plan, tested",
    rHeat: "Heated floor: dedicated {v}V circuit, GFCI, thermostat box",
    rPlumb: "Walls flat and plumb (1/8″ in 8′); float bowed walls",
    rBow: "Wall {w} bows {v} — float it flat",
    rInsp: "Framing / plumbing inspection passed before walls are closed",
    sign: "Prepared by",
    date: "Date",
    notes: "Notes",
  },
};
const gcx = (k) => (GCX[lang === "ru" ? "ru" : "en"] || GCX.en)[k] || k;

function gcModal() {
  if (!P) return;
  if (!P.dryBy) P.dryBy = "gc";
  modal(
    `<h3>📋 ${gcx("t")}</h3>${P.plan ? "" : `<p class="hint">${gcx("noPlan")}</p>`}<div class="grid">${SEL(gcx("who"), "dryBy", ["gc", "sub", "us"], 0, "p", "w2", (o) => gcx("w_" + o))}<label class="f w2"><span>${gcx("note")}</span><textarea data-k="gcNote" data-sc="p" data-t="text" rows="3">${esc(P.gcNote || "")}</textarea></label></div><div class="btns"><button class="btn p" data-act="gcPdf">${gcx("make")}</button><button class="btn" data-act="closeModal">${t("close")}</button></div>`,
  );
}

/* the facts on the sheet */
function gcFacts() {
  const pl = P.plan,
    out = { walls: [], built: [], pan: [], ready: [] };
  const who = gcx("w_" + (P.dryBy || "gc"));
  if (!pl) {
    P.surfaces.forEach((s) => {
      if (s.type === "wall")
        out.walls.push(
          `${s.name}: ${fmt(+s.w)} × ${fmt(+s.h)} · ${tileDesc(s.tile)}`,
        );
      (s.openings || [])
        .filter((o) => o.type === "niche")
        .forEach((o) =>
          out.built.push(
            `${s.name}: ${pt("k_niche")} ${fmt(+o.w)} × ${fmt(+o.h)}, ${gcx("bottom")} ${fmt(+o.y)}, ${gcx("fromL")} ${fmt(+o.x)}`,
          ),
        );
    });
    out.ready.push(
      gcx("rDryAll").replace("{who}", who),
      gcx("rPlumb"),
      gcx("rInsp"),
    );
    return out;
  }
  const pts = planPts(),
    zones = planZones(pts),
    wet = typeof measWet === "function" ? measWet(pl) : new Set(),
    dryWalls = [],
    H = +pl.H || 96;
  pl.room.segs.forEach((g, i) => {
    const w = pl.walls[i] || {},
      zs = zones.filter((z) => z.wall === i),
      top = w.tile
        ? +w.tileH || H
        : zs.length
          ? Math.max(...zs.map((z) => z.z1))
          : 0,
      hv = typeof haveOf === "function" ? haveOf(i, pl) : "frame",
      bd = typeof brdOf === "function" ? brdOf(i, pl, wet) : "dry",
      tiled = top > 0;
    let line = `${gcx("wall")} ${i + 1} — ${fmt(+g.l)}: ${gcx("now")} ${typeof wst === "function" ? wst("h_" + hv) : hv}`;
    if (tiled) {
      if (hv === "tile" || (hv === "dry" && bd !== "dry"))
        line += ` → ${gcx("demo")}`;
      line += ` · ${gcx("under")}: ${bd === "dry" ? (typeof mt === "function" ? mt("b_dry") : "drywall") : underOf(bd).n}`;
      if (bd !== "dry") line += ` ${(w.bsize || "4x8").replace("x", "×")}`;
      line += ` · ${gcx("tileTo")} ${fmt(top)}`;
      if (bd === "dry" && hv === "frame") dryWalls.push(i + 1);
    } else {
      line += ` · ${gcx("noTile")}`;
      if (hv === "frame") dryWalls.push(i + 1);
    }
    const bw = +w.bow || 0;
    if (Math.abs(bw) > 0.01) {
      line += ` · ⌒ ${bw > 0 ? "+" : "−"}${fmt(Math.abs(bw))}`;
      out.ready.push(
        gcx("rBow")
          .replace("{w}", i + 1)
          .replace("{v}", fmt(Math.abs(bw))),
      );
    }
    out.walls.push(line);
  });
  const glassW = new Set();
  pl.items.forEach((it) => {
    const K = PL_KINDS[it.k] || {};
    if (it.k === "glass") {
      if (it.wall != null) glassW.add(+it.wall + 1);
      return;
    }
    if (it.wall == null || K.floor || K.el) return;
    const W = planWall(+it.wall, pts),
      e = planItemX(it, W),
      nm = `${gcx("wall")} ${+it.wall + 1}: ${pt("k_" + it.k)}`;
    if (it.k === "niche" || it.k === "shelf")
      out.built.push(
        `${nm} ${fmt(+it.w)} × ${fmt(+it.h)}${it.k === "niche" ? `, ${gcx("deep")} ${fmt(+it.dp)}` : ""} · ${gcx("bottom")} ${fmt(+it.z)} ${gcx("afloor")} · ${gcx("fromL")} ${fmt(e[0])}`,
      );
    else if (it.k === "valve" || it.k === "head") {
      const zc = +it.z + +it.h / 2;
      out.built.push(
        `${nm} · ${gcx("center")} ${fmt(zc)} ${gcx("afloor")} · ${gcx("fromL")} ${fmt((e[0] + e[1]) / 2)}`,
      );
      out.ready.push(
        gcx(it.k === "valve" ? "rValve" : "rHead").replace("{z}", fmt(zc)),
      );
    } else if (it.k === "shower" || it.k === "tub") {
      const s = P.surfaces.find((x) => x.fromPlan === "it" + it.id);
      let l = `${it.k === "shower" ? gcx("pan") : pt("k_tub")} ${fmt(+it.w)} × ${fmt(+it.dp)}`;
      if (s && s.type === "pan") {
        if (s.drain && s.drain.type !== "none")
          l += ` · ${gcx("drain")}: ${t("nhd_" + s.drain.type)}${s.drain.type === "linear" ? " " + fmt(+s.drain.len) : ""}`;
        if (s.curb && s.curb.on)
          l += ` · ${gcx("curb")} ${fmt(+s.curb.w)} × ${fmt(+s.curb.h)}`;
        l += ` · ${gcx("slope")}`;
        out.ready.push(gcx("rDrain"));
      }
      if (it.k === "tub" && (+it.rl || +it.rr))
        l += ` · ⚠ ${typeof tbx === "function" ? tbx("rl") : "rim"} ${fmt(+it.rl || 0)} / ${fmt(+it.rr || 0)}`;
      out.pan.push(l);
    }
  });
  glassW.forEach((w) => out.ready.push(gcx("rGlass").replace("{w}", w)));
  if (dryWalls.length)
    out.ready.unshift(
      gcx("rDry").replace("{w}", dryWalls.join(", ")).replace("{who}", who),
    );
  else out.ready.unshift(gcx("rDryAll").replace("{who}", who));
  const heat = P.surfaces.find((s) => s.heat && s.heat.on);
  if (heat)
    out.ready.push(gcx("rHeat").replace("{v}", heat.heat.volt || "120"));
  if (pl.items.some((it) => it.k === "shower" || it.k === "tub"))
    out.ready.push(gcx("rBar"));
  out.ready.push(gcx("rPlumb"), gcx("rInsp"));
  out.ready = [...new Set(out.ready)];
  return out;
}

async function gcPdf() {
  if (!P) return;
  modal(`<h3>${t("building")}</h3><p class="hint">…</p>`);
  await new Promise((r) => setTimeout(r, 40));
  const PW = 1275,
    PH = 1650,
    M = 60,
    FNT = (sz, b) =>
      `${b ? "700 " : ""}${sz}px -apple-system,Segoe UI,Roboto,Arial,sans-serif`;
  const pages = [];
  let c, x, y;
  const np = () => {
    c = document.createElement("canvas");
    c.width = PW;
    c.height = PH;
    x = c.getContext("2d");
    x.fillStyle = "#fff";
    x.fillRect(0, 0, PW, PH);
    pages.push(c);
    y = M;
  };
  const wrap = (str, maxW, sz, b) => {
    x.font = FNT(sz, b);
    const out = [];
    let line = "";
    String(str)
      .split(" ")
      .forEach((w) => {
        const tl = line ? line + " " + w : w;
        if (x.measureText(tl).width > maxW && line) {
          out.push(line);
          line = w;
        } else line = tl;
      });
    out.push(line);
    return out;
  };
  const text = (str, o = {}) => {
    const sz = o.size || 17,
      xx = o.x || M,
      lines = wrap(str, o.maxW || PW - M - xx, sz, o.bold);
    lines.forEach((ln, j) => {
      if (y + sz * 1.35 > PH - M - 30) np();
      x.font = FNT(sz, o.bold);
      x.fillStyle = o.color || "#161512";
      x.fillText(ln, j && o.hang ? xx + o.hang : xx, y + sz);
      y += sz * 1.35;
    });
    y += o.after == null ? 3 : o.after;
  };
  const head = (str) => {
    y += 8;
    if (y + 60 > PH - M - 30) np();
    x.fillStyle = "#161512";
    x.fillRect(M, y, PW - 2 * M, 2);
    y += 10;
    text(str, { size: 21, bold: true, after: 6 });
  };
  // the plan drawing needs a plan view state even when the Plan tab isn't open
  const hadV = !!S.plan;
  if (P.plan && !hadV) S.plan = { v: "top", sel: null, wsel: null };
  const V = S.plan,
    keep = V ? { sel: V.sel, wsel: V.wsel, z: V.z, hideE: V.hideE } : null,
    pal = PAL;
  try {
    const f = gcFacts(),
      date = new Date().toLocaleDateString(lang === "ru" ? "ru-RU" : "en-US");
    np();
    // title
    x.fillStyle = "#161512";
    x.fillRect(0, 0, PW, 120);
    x.fillStyle = "#f2efe8";
    x.font = FNT(32, 1);
    x.fillText(gcx("title"), M, 54);
    x.font = FNT(20);
    x.fillText(
      [P.name, P.client, P.addr, date]
        .filter(Boolean)
        .join(" · ")
        .slice(0, 110),
      M,
      92,
    );
    x.textAlign = "right";
    x.font = FNT(22, 1);
    x.fillText("PrusArt Inc", PW - M, 54);
    x.textAlign = "left";
    y = 140;
    // plan
    if (P.plan && V) {
      PAL = PAL_L;
      V.sel = null;
      V.wsel = null;
      V.z = 1;
      V.hideE = true;
      const pts = planPts(),
        ob = bboxOf(planOuter(pts)),
        aw = PW - 2 * M,
        ah = 740,
        bbw = ob.x1 - ob.x0 + 90,
        bbh = ob.y1 - ob.y0 + 90,
        sc =
          PL_SCALES.find((q) => bbw * q[1] <= aw && bbh * q[1] <= ah) ||
          PL_SCALES[PL_SCALES.length - 1];
      PLPRINT = { k: 1 / sc[1] };
      const img = await plSvgImage(planTopSVG(aw, ah), aw * 2, ah * 2);
      PLPRINT = null;
      if (img) x.drawImage(img, M, y, aw, ah);
      x.font = FNT(14);
      x.fillStyle = "#777";
      x.fillText(`${pt("pdfScale")}: ${sc[0]}`, M, y + ah + 4);
      y += ah + 16;
    }
    const col = (title, list) => {
      if (!list.length) return;
      head(title);
      list.forEach((l) =>
        text((/^☐/.test(l) ? "" : "• ") + l, { size: 17, hang: 18 }),
      );
    };
    col(gcx("walls"), f.walls);
    col(gcx("built"), f.pan.concat(f.built));
    col(
      gcx("ready"),
      f.ready.map((r) => "☐ " + r),
    );
    if (P.gcNote) {
      head(gcx("notes"));
      text(P.gcNote, { size: 17 });
    }
    y += 16;
    text(`${gcx("sign")}: PrusArt Inc · ${gcx("date")}: ${date}`, {
      size: 15,
      color: "#5f5a48",
    });
    // pinned photos (and photos with a note): two per row with where / note
    try {
      if (typeof photosLoad === "function") {
        const ph = (await photosLoad()).filter(
          (p) => p.pin || (p.note || "").trim(),
        );
        if (ph.length) {
          np();
          text(typeof pint === "function" ? pint("gcT") : "Photos", {
            size: 26,
            bold: true,
            after: 12,
          });
          const cw = (PW - 2 * M - 30) / 2;
          for (let i = 0; i < ph.length; i++) {
            const p = ph[i],
              im = await new Promise((r) => {
                const q = new Image();
                q.onload = () => r(q);
                q.onerror = () => r(null);
                q.src = p.img;
              });
            if (!im) continue;
            const ih = Math.min(420, (im.height / im.width) * cw),
              iw = (im.width / im.height) * ih,
              colX = M + (i % 2) * (cw + 30);
            if (i % 2 === 0 && y + ih + 90 > PH - M - 30) np();
            const y0 = y;
            x.drawImage(im, colX, y0, iw, ih);
            x.font = FNT(16, 1);
            x.fillStyle = "#161512";
            const cap = [
              `${i + 1}. ${typeof pinWhere === "function" ? pinWhere(p) : ""}`,
              (p.note || "").trim(),
            ].filter((z) => z && z !== `${i + 1}. `);
            cap.forEach((c2, j) => {
              x.font = FNT(16, j === 0);
              wrap(c2, cw, 16, j === 0)
                .slice(0, 2)
                .forEach((ln, k2) =>
                  x.fillText(ln, colX, y0 + ih + 22 + (j * 2 + k2) * 20),
                );
            });
            if (i % 2 === 1 || i === ph.length - 1) y = y0 + ih + 110;
          }
        }
      }
    } catch (e) {
      console.error(e);
    }
    pages.forEach((p, i) => {
      const cx = p.getContext("2d");
      cx.font = FNT(14);
      cx.fillStyle = "#888";
      cx.fillText(
        `© ${new Date().getFullYear()} PrusArt Inc. · ${P.name || ""}`,
        M,
        PH - 30,
      );
      cx.textAlign = "right";
      cx.fillText(`${i + 1} / ${pages.length}`, PW - M, PH - 30);
      cx.textAlign = "left";
    });
    PDF = {
      bytes: pdfFromCanvases(pages),
      name: `${
        (P.name || "project")
          .replace(/[^\wЀ-ӿ -]+/g, "")
          .trim()
          .replace(/\s+/g, "_") || "project"
      }_GC.pdf`,
      n: pages.length,
    };
  } catch (e) {
    PLPRINT = null;
    console.error(e);
    modal(
      `<h3>Error</h3><p>${esc(e.message)}</p><div class="btns"><button class="btn" data-act="closeModal">${t("close")}</button></div>`,
    );
    return;
  } finally {
    PAL = pal;
    if (V && keep) Object.assign(V, keep);
    if (!hadV) S.plan = null;
  }
  const url = URL.createObjectURL(
    new Blob([PDF.bytes], { type: "application/pdf" }),
  );
  modal(
    `<h3>${t("pdfReady")}</h3><p class="hint">${esc(PDF.name)} · ${PDF.n} ${t("pagesN")}</p><div class="btns" style="flex-direction:column"><button class="btn p w" data-act="sharePdf">${t("sharePdf")}</button><a class="btn w" style="text-align:center;text-decoration:none" href="${url}" download="${esc(PDF.name)}" target="_blank">${t("dlPdf")}</a><button class="btn w" data-act="closeModal">${t("close")}</button></div>`,
  );
}
{
  const a0 = act;
  act = function (a) {
    if (a === "gcModal") return gcModal();
    if (a === "gcPdf") return gcPdf();
    return a0.apply(this, arguments);
  };
}
/* entry points: Share menu (phones) and the PDF menu */
{
  const sm = shareMenu;
  shareMenu = function () {
    const r = sm.apply(this, arguments);
    const rows = $("#mbody .lprows"),
      pdf = rows && rows.querySelector('[data-act="nav:pdf"]');
    const h = `<button class="lprow" data-act="gcModal"><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4h8v3H8z M6 5H5v16h14V5h-1 M8 11h8 M8 15h5"/></svg><span><b>${gcx("btn")}</b><small>${gcx("btnD")}</small></span></button>`;
    if (pdf) pdf.insertAdjacentHTML("afterend", h);
    else if (rows) rows.insertAdjacentHTML("beforeend", h);
    return r;
  };
}
{
  const em = exportMenu;
  exportMenu = function () {
    const r = em.apply(this, arguments);
    const b = $('#mbody .btns [data-act="pdf:cut"]');
    if (b)
      b.insertAdjacentHTML(
        "afterend",
        `<button class="btn w" data-act="gcModal">📋 ${gcx("btn")}</button>`,
      );
    return r;
  };
}
