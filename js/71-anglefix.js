/* © 2026 PrusArt Inc. All rights reserved. Proprietary software — see LICENSE. */
"use strict";
/* ================= close an outline by its corners =================
   When every wall was measured right but the outline still doesn't close, the
   corners aren't square. "Fit the corners, keep the lengths" turns the room's
   main corners (the ones near 90°) by the least amount that closes the outline;
   corners of notches and angled bits stay as typed. Shows old → new angle for
   each corner before applying. A floor linked to the plan changes the plan too. */

const AFT = {
  ru: {
    btn: "Подогнать углы, длины не трогать",
    t: "Подогнать углы",
    hint: "Длины всех стен остаются как введены. Меняются только основные углы комнаты (около 90°):",
    corner: "Угол между стеной {a} и {b}",
    go: "Применить",
    no: "Не получается замкнуть только углами (нужно больше {d}°) — проверь длины стен.",
    few: "Для подгонки нужно хотя бы 3 угла около 90°.",
    ok: "✓ Углы подогнаны, контур замкнут",
  },
  en: {
    btn: "Fit the corners, keep the lengths",
    t: "Fit the corners",
    hint: "All wall lengths stay as typed. Only the room's main corners (near 90°) change:",
    corner: "Corner between wall {a} and {b}",
    go: "Apply",
    no: "Can't close it with the corners alone (would need more than {d}°) — check the wall lengths.",
    few: "Needs at least 3 corners near 90°.",
    ok: "✓ Corners fitted, the outline closes",
  },
};
const aft = (k) => (AFT[lang === "ru" ? "ru" : "en"] || AFT.en)[k] || k;
const AF_MAX = 5; // degrees: more than this per corner is not "slightly off square"
let AF_PEND = null;

/* turns (degrees, after each wall) that close the outline, changing only `cand`:
   the end meets the start (x, y) and the turns add up to a full turn */
function angSolve(segs, a0, cand) {
  const L = segs.map((g) => +g.l || 0),
    A = segs.map((g) => +g.a || 0),
    n = L.length,
    full = A.reduce((q, v) => q + v, 0) >= 0 ? 360 : -360,
    D = Math.PI / 180;
  let err = 1;
  for (let it = 0; it < 40; it++) {
    let x = 0,
      y = 0,
      h = (+a0 || 0) * D;
    const Pt = [[0, 0]];
    for (let i = 0; i < n; i++) {
      x += L[i] * Math.cos(h);
      y += L[i] * Math.sin(h);
      Pt.push([x, y]);
      h += A[i] * D;
    }
    const rt = (A.reduce((q, v) => q + v, 0) - full) * D * 100; // weighted like inches
    err = Math.hypot(x, y) + Math.abs(rt) / 100;
    if (err < 1e-6) break;
    // turning corner j swings everything after it around point j+1
    const cols = cand.map((j) => {
      const vx = x - Pt[j + 1][0],
        vy = y - Pt[j + 1][1];
      return [-vy, vx, 100];
    });
    const M = [0, 1, 2].map((r) =>
      [0, 1, 2].map((c) => cols.reduce((q, v) => q + v[r] * v[c], 0)),
    );
    const lam = solve3(M, [x, y, rt]);
    if (!lam) return null;
    cand.forEach((j, k) => {
      A[j] -=
        (cols[k][0] * lam[0] + cols[k][1] * lam[1] + cols[k][2] * lam[2]) / D;
    });
  }
  return err > 0.01 ? null : A;
}
function solve3(M, b) {
  const a = M.map((r, i) => r.concat([b[i]]));
  for (let i = 0; i < 3; i++) {
    let p = i;
    for (let r = i + 1; r < 3; r++)
      if (Math.abs(a[r][i]) > Math.abs(a[p][i])) p = r;
    if (Math.abs(a[p][i]) < 1e-12) return null;
    [a[i], a[p]] = [a[p], a[i]];
    for (let r = 0; r < 3; r++) {
      if (r === i) continue;
      const f = a[r][i] / a[i][i];
      for (let c = i; c < 4; c++) a[r][c] -= f * a[i][c];
    }
  }
  return a.map((r, i) => r[3] / r[i]);
}
/* the room's main corners: turns near ±90° */
const afCand = (segs) =>
  segs
    .map((g, i) => i)
    .filter((i) => Math.abs(Math.abs(+segs[i].a || 0) - 90) < 8);

function afPreview(si) {
  const s = P.surfaces[si];
  if (!s || !s.segs) return;
  const cand = afCand(s.segs);
  if (cand.length < 3) return toast(aft("few"), false);
  const A = angSolve(s.segs, s.a0, cand);
  if (!A) return toast(aft("no").replace("{d}", AF_MAX), false);
  const n = s.segs.length,
    sumA = A.reduce((q, v) => q + v, 0),
    inner = (a) => (sumA >= 0 ? 180 - a : 180 + a),
    r1 = (v) => Math.round(v * 100) / 100;
  const ch = s.segs
    .map((g, i) => ({ i, a: +g.a || 0, b: A[i] }))
    .filter((q) => Math.abs(q.a - q.b) > 0.004);
  if (ch.some((q) => Math.abs(q.a - q.b) > AF_MAX))
    return toast(aft("no").replace("{d}", AF_MAX), false);
  AF_PEND = { si, A };
  modal(
    `<h3>${aft("t")}</h3><p class="hint">${aft("hint")}</p><div class="aflist">${ch
      .map(
        (q) =>
          `<div class="mdrow"><span>${aft("corner")
            .replace("{a}", q.i + 1)
            .replace(
              "{b}",
              ((q.i + 1) % n) + 1,
            )}</span><b>${r1(inner(q.a))}° → ${r1(inner(q.b))}°</b></div>`,
      )
      .join(
        "",
      )}</div><div class="btns"><button class="btn p" data-act="afGo">${aft("go")}</button><button class="btn" data-act="walkFixOpen:${si}">${t("cancel")}</button></div>`,
  );
}
function afGo() {
  const pd = AF_PEND;
  AF_PEND = null;
  const s = pd && P.surfaces[pd.si];
  if (!s) return;
  bkBefore(aft("t"));
  const r = (v) => Math.round(v * 1000) / 1000;
  s.segs.forEach((g, i) => (g.a = r(pd.A[i])));
  // a floor that comes from the plan: the plan room gets the same corners
  const pl = P.plan;
  if (
    pl &&
    s.type === "floor" &&
    (s.fromPlan === "floor" || pl.src === s.id) &&
    pl.room.segs.length === s.segs.length
  ) {
    const same = pl.room.segs.every(
      (g, i) => Math.abs((+g.l || 0) - (+s.segs[i].l || 0)) < 0.13,
    );
    if (same) pl.room.segs.forEach((g, i) => (g.a = r(pd.A[i])));
  }
  closeModal();
  try {
    autoLayout(s);
  } catch (e) {}
  renderPanel();
  changed();
  toast(aft("ok"), false);
}
{
  const wf = walkFixModal;
  walkFixModal = function (si) {
    const r = wf.apply(this, arguments);
    try {
      const s = P.surfaces[si],
        b = $("#mbody");
      if (s && b && b.querySelector("h3") && afCand(s.segs || []).length >= 3) {
        const last = [...b.querySelectorAll(".btns")].pop();
        const html = `<h4>${aft("t")}</h4><div class="btns"><button class="btn p" data-act="afPrev:${si}">📐 ${aft("btn")}</button></div>`;
        if (last) last.insertAdjacentHTML("beforebegin", html);
        else b.insertAdjacentHTML("beforeend", html);
      }
    } catch (e) {
      console.error(e);
    }
    return r;
  };
}
{
  const a0 = act;
  act = function (a, arg) {
    if (a === "afPrev") return afPreview(+arg);
    if (a === "afGo") return afGo();
    return a0.apply(this, arguments);
  };
}
