/* © 2026 PrusArt Inc. All rights reserved. Proprietary software — see LICENSE. */
"use strict";
/* ================= plan ← floor outline =================
   A floor drawn on the Layout tab and the room plan used to be two separate
   drawings: the plan took the floor only once, when it was first opened. Now the
   plan notices when a floor's outline differs from the room and offers
   "Take the outline from the floor": the room gets the floor's walls, lengths
   and angles in the same orientation, the floor is linked to the plan, wall
   settings and items stay on their walls when the wall count is the same.
   An outline that doesn't close is sent to the floor's Fix first. */

const PFL = {
  ru: {
    diff: "Контур пола «{n}» не совпадает с планом комнаты.",
    btn: "Взять контур с пола",
    gapT: "Контур пола не замкнут",
    gap: "Стены пола «{n}» не сходятся на {g}. Сначала исправь длину одной стены — потом перенесу контур в план.",
    fix: "Исправить контур",
    askT: "Заменить контур плана?",
    ask: "Комната в плане станет как пол «{n}»: {k} стен. {keep}",
    keepY: "Двери, окна и предметы останутся на тех же стенах.",
    keepN:
      "Число стен меняется — предметы на стенах с номером больше {k} уберутся, остальные останутся.",
    go: "Заменить",
    ok: "✓ План взял контур пола",
  },
  en: {
    diff: "The outline of floor “{n}” doesn't match the room plan.",
    btn: "Take the outline from the floor",
    gapT: "The floor outline doesn't close",
    gap: "The walls of floor “{n}” miss by {g}. Fix one wall length first — then the outline goes to the plan.",
    fix: "Fix the outline",
    askT: "Replace the plan outline?",
    ask: "The plan room becomes floor “{n}”: {k} walls. {keep}",
    keepY: "Doors, windows and items stay on the same walls.",
    keepN:
      "The wall count changes — items on walls past {k} are removed, the rest stay.",
    go: "Replace",
    ok: "✓ The plan took the floor outline",
  },
};
const pfl = (k) => (PFL[lang === "ru" ? "ru" : "en"] || PFL.en)[k] || k;

/* the room's walls vs. a floor's walls: same count, lengths and turns (any start corner) */
function pflSame(f) {
  const pl = P.plan;
  if (!pl || !pl.room || !f) return true;
  const A = (pl.room.segs || []).map((g) => [+g.l || 0, +g.a || 0]);
  let B;
  try {
    B = outerPoly(f);
  } catch (e) {
    return true;
  }
  if (!B || B.length < 3) return true;
  const n = B.length;
  if (A.length !== n) return false;
  const L = B.map((q, i) =>
    Math.hypot(B[(i + 1) % n][0] - q[0], B[(i + 1) % n][1] - q[1]),
  );
  // compare edge lengths as a ring, both directions
  const tryRing = (arr) => {
    for (let s = 0; s < n; s++) {
      let ok = true;
      for (let i = 0; i < n && ok; i++)
        if (Math.abs(arr[(i + s) % n] - A[i][0]) > 0.13) ok = false;
      if (ok) return true;
    }
    return false;
  };
  if (!(tryRing(L) || tryRing(L.slice().reverse()))) return false;
  // orientation: the plan box and the floor box the same way round
  try {
    const pb = bboxOf(walkPoly(pl.room).pts),
      fb = bboxOf(B),
      pw = pb.x1 - pb.x0,
      ph = pb.y1 - pb.y0,
      fw = fb.x1 - fb.x0,
      fh = fb.y1 - fb.y0;
    if (Math.abs(pw - ph) > 1 && pw > ph !== fw > fh) return false;
  } catch (e) {}
  return true;
}
/* the floor the plan should follow: the open one, else the linked one, else the biggest */
function pflFloor() {
  const fl = P.surfaces.filter(
    (s) => s.type === "floor" && !s.ref && (s.segs || []).length >= 3,
  );
  if (!fl.length) return null;
  const c = typeof cur === "function" && !isMulti() ? cur() : null;
  if (c && fl.includes(c)) return c;
  const pl = P.plan || {};
  const linked =
    fl.find((s) => s.id === pl.src) || fl.find((s) => s.fromPlan === "floor");
  if (linked) return linked;
  return fl.slice().sort((a, b) => +b.w * +b.h - +a.w * +a.h)[0];
}
function pflGap(f) {
  try {
    if (f.shape === "walk" || f.segs) {
      const wk = walkPoly(f);
      return wk && wk.gap > 0.13 ? wk.gap : 0; // up to 1/8″ is closed for a plan
    }
  } catch (e) {}
  return 0;
}
function pflAsk(id) {
  const f = P.surfaces.find((s) => s.id === id);
  if (!f) return;
  const g = pflGap(f),
    nm = esc(f.name || "Floor");
  if (g)
    return modal(
      `<h3>⚠ ${pfl("gapT")}</h3><p>${pfl("gap").replace("{n}", nm).replace("{g}", fmt(g))}</p><div class="btns"><button class="btn p" data-act="pflFix:${esc(id)}">${pfl("fix")}</button><button class="btn" data-act="closeModal">${t("cancel")}</button></div>`,
    );
  const k = outerPoly(f).length,
    same = (P.plan.room.segs || []).length === k;
  modal(
    `<h3>${pfl("askT")}</h3><p>${pfl("ask")
      .replace("{n}", nm)
      .replace("{k}", k)
      .replace(
        "{keep}",
        same ? pfl("keepY") : pfl("keepN").replace("{k}", k),
      )}</p><div class="btns"><button class="btn p" data-act="pflGo:${esc(id)}">${pfl("go")}</button><button class="btn" data-act="closeModal">${t("cancel")}</button></div>`,
  );
}
function pflGo(id) {
  const f = P.surfaces.find((s) => s.id === id);
  if (!f) return;
  planEnsure();
  const pl = P.plan,
    oldWalls = (pl.walls || []).map((w) => Object.assign({}, w)),
    oldN = (pl.room.segs || []).length;
  bkBefore(pfl("btn"));
  // doors / toilets of the plan: planFromFloor re-makes them from the floor, keep ours if it has none
  const kept = pl.items
    .filter((it) => it.k === "door" || it.k === "toilet")
    .map((it) => Object.assign({}, it));
  const hadTr =
    (f.trans || []).length ||
    (f.openings || []).some((o) => o.type === "toilet");
  planFromFloor(f);
  // a corner closer than 1/8″ to the next one is the same corner (a hair-thin gap)
  const pts = walkPoly(pl.room).pts.filter((q, i, A) => {
    const nx = A[(i + 1) % A.length];
    return Math.hypot(nx[0] - q[0], nx[1] - q[1]) > 0.13;
  });
  if (pts.length >= 3 && pts.length !== pl.room.segs.length) {
    ptsToWalk(pl.room, pts);
    pl.walls = pl.room.segs.map(() => ({ th: 4.5, tile: false, tileH: null }));
  }
  const n = pl.room.segs.length;
  if (!hadTr)
    kept
      .filter((it) => it.wall == null || +it.wall < n)
      .forEach((it) => pl.items.push(it));
  if (n === oldN)
    pl.walls = pl.walls.map((w, i) =>
      Object.assign(w, oldWalls[i] || {}, { lk: false }),
    );
  planEnsure();
  try {
    planBuild();
    pl.bh = planHash(pl);
  } catch (e) {
    console.error(e);
  }
  closeModal();
  saveSoon();
  renderAll();
  if (S.plan && typeof renderPlan === "function") renderPlan();
  toast(pfl("ok"), false);
}
{
  const a0 = act;
  act = function (a, arg) {
    if (a === "pflAsk") return pflAsk(arg);
    if (a === "pflGo") return pflGo(arg);
    if (a === "pflFix") {
      closeModal();
      const i = P.surfaces.findIndex((s) => s.id === arg);
      if (i < 0) return;
      S.tab = i;
      if (S.plan && typeof planClose === "function") planClose();
      else navGo("lay");
      renderAll();
      return a0.call(this, "walkFixOpen", String(i));
    }
    return a0.apply(this, arguments);
  };
}
{
  const ps = planSheet;
  planSheet = function () {
    let h = ps.apply(this, arguments);
    try {
      const V = S.plan || {};
      if (typeof h !== "string" || V.sel != null || V.wsel != null || V.fresh)
        return h;
      const f = pflFloor();
      if (!f || pflSame(f)) return h;
      const box = `<div class="note pfl">${pfl("diff").replace("{n}", esc(f.name || "Floor"))} <button class="btn sm p" data-act="pflAsk:${esc(f.id)}">${pfl("btn")}</button></div>`;
      const m = h.match(
        /<button[^>]*data-act="pinNew"[^>]*>[\s\S]*?<\/button>/,
      );
      // after the row of add buttons if it is there, else on top
      if (m) {
        const j = h.indexOf("</div>", h.indexOf(m[0]) + m[0].length);
        h = j >= 0 ? h.slice(0, j + 6) + box + h.slice(j + 6) : box + h;
      } else h = box + h;
    } catch (e) {
      console.error(e);
    }
    return h;
  };
}
