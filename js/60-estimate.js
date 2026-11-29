/* © 2026 PrusArt Inc. All rights reserved. Proprietary software — see LICENSE. */
"use strict";
/* ================= estimate: labor + materials =================
   Share → "Estimate". Labor lines come from the project (wall / floor / pan
   tile sf, niches, curb lf, edge trim lf, demo sf, board sf, heated floor sf,
   benches); materials come from the materials list. Prices: the crew's price
   list (DB.price, labor $ per unit) and material unit prices (DB.mprice, by
   item name, shared by all projects). Per project (P.est) any quantity or
   price can be changed and extra lines added; markup and tax on materials.
   A client PDF. Estimates are numbers for the client to see, not advice. */

const EST = {
  ru: {
    btn: "Смета",
    btnD: "работа + материалы, PDF клиенту",
    t: "Смета",
    labor: "Работа",
    mats: "Материалы",
    extra: "Дополнительно",
    qty: "Кол-во",
    price: "Цена",
    sum: "Сумма",
    addLine: "＋ Строка",
    lineName: "Название",
    markup: "Наценка на материалы, %",
    tax: "Налог на материалы, %",
    min: "Минимальная сумма работы",
    totLabor: "Итого работа",
    totMat: "Итого материалы",
    total: "ИТОГО",
    pdf: "PDF клиенту",
    saveDef: "Сохранить цены работы как мои",
    saved: "Цены сохранены — будут в новых сметах",
    note: "Примечание в смете",
    valid:
      "Цены действительны 30 дней. Окончательная сумма может измениться при скрытых повреждениях.",
    hint: "Количество считается из проекта — можно поправить. Цены работы — твой прайс; цены материалов запоминаются для всех проектов.",
    l_wall: "Плитка на стенах",
    l_floor: "Плитка на полу",
    l_pan: "Поддон душа (плитка)",
    l_niche: "Ниша",
    l_curb: "Бордюр душа",
    l_trim: "Профиль / край",
    l_demo: "Демонтаж (стены до стоек)",
    l_board: "Доска под плитку (Hydroblok и т.п.)",
    l_heat: "Тёплый пол (укладка мата)",
    l_bench: "Скамейка в душе",
    sf: "sf",
    lf: "lf",
    ea: "шт",
    estNo: "Смета",
    date: "Дата",
    client: "Клиент",
    addr: "Адрес",
  },
  en: {
    btn: "Estimate",
    btnD: "labor + materials, client PDF",
    t: "Estimate",
    labor: "Labor",
    mats: "Materials",
    extra: "Extra",
    qty: "Qty",
    price: "Price",
    sum: "Amount",
    addLine: "＋ Line",
    lineName: "Name",
    markup: "Markup on materials, %",
    tax: "Sales tax on materials, %",
    min: "Minimum labor amount",
    totLabor: "Labor total",
    totMat: "Materials total",
    total: "TOTAL",
    pdf: "Client PDF",
    saveDef: "Save labor prices as mine",
    saved: "Prices saved — new estimates use them",
    note: "Note on the estimate",
    valid:
      "Prices valid for 30 days. The final amount may change if hidden damage is found.",
    hint: "Quantities come from the project — change any. Labor prices are your price list; material prices are remembered for all projects.",
    l_wall: "Wall tile",
    l_floor: "Floor tile",
    l_pan: "Shower pan (tile)",
    l_niche: "Niche",
    l_curb: "Shower curb",
    l_trim: "Edge trim",
    l_demo: "Demo (walls to the studs)",
    l_board: "Backer board (Hydroblok etc.)",
    l_heat: "Heated floor (mat install)",
    l_bench: "Shower bench",
    sf: "sf",
    lf: "lf",
    ea: "ea",
    estNo: "Estimate",
    date: "Date",
    client: "Client",
    addr: "Address",
  },
};
const est = (k) => (EST[lang === "ru" ? "ru" : "en"] || EST.en)[k] || k;
const money = (v) =>
  "$" +
  (Math.round((+v || 0) * 100) / 100).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const EST_LAB = [
  ["wall", "sf"],
  ["floor", "sf"],
  ["pan", "sf"],
  ["niche", "ea"],
  ["curb", "lf"],
  ["trim", "lf"],
  ["demo", "sf"],
  ["board", "sf"],
  ["heat", "sf"],
  ["bench", "ea"],
];

/* quantities from the project */
function estQty() {
  const q = {
    wall: 0,
    floor: 0,
    pan: 0,
    niche: 0,
    curb: 0,
    trim: 0,
    demo: 0,
    board: 0,
    heat: 0,
    bench: 0,
  };
  const pl = P.plan;
  P.surfaces.forEach((s) => {
    let R = null;
    try {
      R = compute(s);
    } catch (e) {
      return;
    }
    const sf = (R.area || 0) / 144;
    if (s.type === "wall") q.wall += sf;
    else if (s.type === "pan") q.pan += sf;
    else q.floor += sf;
    q.niche += (s.openings || []).filter((o) => o.type === "niche").length;
    if (s.type === "pan" && s.curb && s.curb.on)
      q.curb += (+s.curb.len || 0) / 12;
    q.trim += (+R.lf || 0) / 12;
    const und = (s.stack && s.stack.under) || "none";
    if (
      s.type === "wall" &&
      und !== "none" &&
      typeof underOf === "function" &&
      underOf(und).k === "board"
    )
      q.board += sf;
    if (s.type !== "wall" && s.heat && s.heat.on) q.heat += sf;
    // demo: wall areas built from plan walls that have drywall / old tile to tear off
    const m = /^(?:w|z)(\d+)/.exec(s.fromPlan || "");
    if (
      s.type === "wall" &&
      m &&
      pl &&
      typeof haveOf === "function" &&
      pl.have != null
    ) {
      const hv = haveOf(+m[1], pl);
      if (hv === "tile" || (hv === "dry" && und !== "none")) q.demo += sf;
    }
  });
  if (pl) q.bench = (pl.items || []).filter((it) => it.k === "bench").length;
  for (const k in q) q[k] = Math.round(q[k] * 10) / 10;
  return q;
}
function estState() {
  const E = (P.est = P.est || {}),
    pr = (DB.price = DB.price || {});
  E.q = E.q || {};
  E.p = E.p || {};
  E.mq = E.mq || {};
  E.extra = E.extra || [];
  if (E.markup == null) E.markup = pr.markup != null ? pr.markup : 0;
  if (E.tax == null) E.tax = pr.tax != null ? pr.tax : 0;
  return E;
}
function estLines() {
  const E = estState(),
    auto = estQty(),
    pr = DB.price || {},
    mp = DB.mprice || {};
  const lab = EST_LAB.map(([k, u]) => {
    const qty = E.q[k] != null ? +E.q[k] : auto[k],
      price = E.p[k] != null ? +E.p[k] : +pr[k] || 0;
    return { k, name: est("l_" + k), u: est(u), qty, price, sum: qty * price };
  }).filter((l) => l.qty > 0 || E.q[l.k] != null);
  let mats = [];
  try {
    mats = materials().map((r, i) => {
      const key = r[0] + "|" + i,
        n0 = parseFloat(String(r[1]).replace(",", ".")) || 0,
        qty = E.mq[key] != null ? +E.mq[key] : n0,
        unit = String(r[1])
          .replace(/^[\d.,\s]+/, "")
          .trim(),
        price = +mp[r[0]] || 0;
      return {
        key,
        name: r[0],
        note: r[2] || "",
        u: unit,
        qty,
        price,
        sum: qty * price,
      };
    });
  } catch (e) {}
  const extra = E.extra.map((x, i) => ({
    i,
    name: x.name || "",
    qty: +x.qty || 0,
    price: +x.price || 0,
    sum: (+x.qty || 0) * (+x.price || 0),
  }));
  let labor =
    lab.reduce((a, l) => a + l.sum, 0) + extra.reduce((a, l) => a + l.sum, 0);
  const minL = +(pr.min || 0);
  const minUsed = labor > 0 && minL > labor;
  if (minUsed) labor = minL;
  const matBase = mats.reduce((a, l) => a + l.sum, 0),
    markup = (matBase * (+E.markup || 0)) / 100,
    tax = ((matBase + markup) * (+E.tax || 0)) / 100,
    matTot = matBase + markup + tax;
  return {
    E,
    lab,
    mats,
    extra,
    labor,
    minUsed,
    matBase,
    markup,
    tax,
    matTot,
    total: labor + matTot,
  };
}

/* ---------- the screen ---------- */
function estModal() {
  if (!P) return;
  const L = estLines(),
    E = L.E,
    pr = DB.price || {};
  const inp = (attr, v, w) =>
    `<input class="esin" inputmode="decimal" ${attr} value="${v === "" ? "" : Math.round((+v || 0) * 100) / 100}" style="width:${w || 70}px">`;
  let h = `<h3>💲 ${est("t")} · ${esc(P.name || "")}</h3><p class="hint">${est("hint")}</p>`;
  h += `<p class="hsec">${est("labor")}</p><table class="estt"><tr><th></th><th>${est("qty")}</th><th>${est("price")}</th><th>${est("sum")}</th></tr>`;
  h += L.lab
    .map(
      (l) =>
        `<tr><td>${esc(l.name)}<small>${l.u}</small></td><td>${inp(`data-eq="${l.k}"`, l.qty, 58)}</td><td>${inp(`data-ep="${l.k}"`, l.price, 64)}</td><td class="n" data-es="l:${l.k}">${money(l.sum)}</td></tr>`,
    )
    .join("");
  h += L.extra
    .map(
      (x) =>
        `<tr><td><input class="esin esname" data-xn="${x.i}" value="${esc(x.name)}" placeholder="${est("lineName")}"></td><td>${inp(`data-xq="${x.i}"`, x.qty, 58)}</td><td>${inp(`data-xp="${x.i}"`, x.price, 64)}</td><td class="n" data-es="x:${x.i}">${money(x.sum)}</td></tr>`,
    )
    .join("");
  h += `</table><div class="btns"><button class="btn sm" data-act="estAdd">${est("addLine")}</button></div>`;
  if (L.mats.length) {
    h += `<p class="hsec">${est("mats")}</p><table class="estt"><tr><th></th><th>${est("qty")}</th><th>${est("price")}</th><th>${est("sum")}</th></tr>`;
    h += L.mats
      .map(
        (m) =>
          `<tr><td>${esc(m.name)}<small>${esc(m.u)}${m.note ? " · " + esc(m.note) : ""}</small></td><td>${inp(`data-mq="${esc(m.key)}"`, m.qty, 50)}</td><td>${inp(`data-mp="${esc(m.name)}"`, m.price, 64)}</td><td class="n" data-es="m:${esc(m.key)}">${money(m.sum)}</td></tr>`,
      )
      .join("");
    h += `</table>`;
  }
  h += `<div class="grid">${F(est("markup"), "est.markup", "num", "p")}${F(est("tax"), "est.tax", "num", "p")}${F(est("min"), "price.min", "num", "d", "w2")}</div>`;
  h += `<label class="f w2"><span>${est("note")}</span><textarea data-k="est.note" data-sc="p" data-t="text" rows="2">${esc(E.note || "")}</textarea></label>`;
  h += `<div class="esttot" id="esttot"></div>`;
  h += `<div class="btns"><button class="btn p" data-act="estPdf">${est("pdf")}</button><button class="btn" data-act="estSaveDef">${est("saveDef")}</button><button class="btn" data-act="closeModal">${t("close")}</button></div>`;
  modal(h);
  estTotals();
}
function estTotals() {
  const L = estLines(),
    el = $("#esttot");
  L.lab.forEach((l) => {
    const c = document.querySelector(`[data-es="l:${l.k}"]`);
    if (c) c.textContent = money(l.sum);
  });
  L.extra.forEach((x) => {
    const c = document.querySelector(`[data-es="x:${x.i}"]`);
    if (c) c.textContent = money(x.sum);
  });
  L.mats.forEach((m) => {
    const c = document.querySelector(`[data-es="m:${CSS.escape(m.key)}"]`);
    if (c) c.textContent = money(m.sum);
  });
  if (!el) return;
  el.innerHTML =
    `<div><span>${est("totLabor")}${L.minUsed ? ` (${est("min").toLowerCase()})` : ""}</span><b>${money(L.labor)}</b></div>` +
    `<div><span>${est("totMat")}${L.markup || L.tax ? ` (${money(L.matBase)} + ${money(L.markup + L.tax)})` : ""}</span><b>${money(L.matTot)}</b></div>` +
    `<div class="big"><span>${est("total")}</span><b>${money(L.total)}</b></div>`;
}
document.addEventListener("input", (e) => {
  const d = e.target && e.target.dataset;
  if (!d || !P || $("#modal").hidden || !$("#esttot")) return;
  const E = estState(),
    v = e.target.value.trim(),
    raw = v === "" ? null : parseFloat(v.replace(",", ".")),
    // quantities and prices from the project can't go below zero; extra lines may (a discount)
    num =
      raw == null || !isFinite(raw)
        ? null
        : d.xp != null || d.xq != null
          ? raw
          : Math.max(0, raw);
  if (d.eq) E.q[d.eq] = num;
  else if (d.ep) E.p[d.ep] = num;
  else if (d.mq) E.mq[d.mq] = num;
  else if (d.mp) {
    DB.mprice = DB.mprice || {};
    DB.mprice[d.mp] = num == null ? 0 : num;
  } else if (d.xn != null) E.extra[+d.xn].name = e.target.value;
  else if (d.xq != null) E.extra[+d.xq].qty = num || 0;
  else if (d.xp != null) E.extra[+d.xp].price = num || 0;
  else if (d.k === "est.markup") E.markup = num || 0;
  else if (d.k === "est.tax") E.tax = num || 0;
  else if (d.k === "price.min") (DB.price = DB.price || {}).min = num || 0;
  else return;
  saveSoon();
  estTotals();
});

/* ---------- the PDF ---------- */
async function estPdf() {
  modal(`<h3>${t("building")}</h3><p class="hint">…</p>`);
  await new Promise((r) => setTimeout(r, 40));
  try {
    const L = estLines(),
      rep = Rep(),
      date = new Date().toLocaleDateString(lang === "ru" ? "ru-RU" : "en-US");
    rep.cover(
      typeof LOGOIMG !== "undefined" ? LOGOIMG : null,
      `${est("estNo")} — ${P.name || ""}`,
      [P.client, P.addr, date].filter(Boolean).join(" · "),
    );
    const cols = [
      { t: "", w: 0.5 },
      { t: est("qty"), w: 0.14, r: true },
      { t: est("price"), w: 0.16, r: true },
      { t: est("sum"), w: 0.2, r: true },
    ];
    const lab = L.lab
      .filter((l) => l.sum > 0)
      .map((l) => [
        { t: l.name, b: true },
        `${Math.round(l.qty * 10) / 10} ${l.u}`,
        money(l.price),
        money(l.sum),
      ])
      .concat(
        L.extra
          .filter((x) => x.sum > 0 || x.name)
          .map((x) => [
            { t: x.name, b: true },
            String(x.qty),
            money(x.price),
            money(x.sum),
          ]),
      );
    rep.text(est("labor"), { size: 26, bold: true, after: 6 });
    if (lab.length) rep.table(cols, lab);
    rep.text(`${est("totLabor")}: ${money(L.labor)}`, {
      size: 22,
      bold: true,
      after: 18,
    });
    const mats = L.mats
      .filter((m) => m.sum > 0)
      .map((m) => [
        { t: (m.name + (m.note ? " · " + m.note : "")).slice(0, 70), b: true },
        `${m.qty} ${m.u}`,
        money(m.price),
        money(m.sum),
      ]);
    if (mats.length) {
      rep.text(est("mats"), { size: 26, bold: true, after: 6 });
      rep.table(cols, mats);
      if (L.markup)
        rep.text(`${est("markup").replace(", %", "")}: ${money(L.markup)}`, {
          size: 20,
        });
      if (L.tax)
        rep.text(`${est("tax").replace(", %", "")}: ${money(L.tax)}`, {
          size: 20,
        });
      rep.text(`${est("totMat")}: ${money(L.matTot)}`, {
        size: 22,
        bold: true,
        after: 18,
      });
    }
    rep.rule && rep.rule();
    rep.text(`${est("total")}: ${money(L.total)}`, {
      size: 34,
      bold: true,
      after: 16,
    });
    if (L.E.note) rep.text(L.E.note, { size: 20, after: 10 });
    rep.text(est("valid"), { size: 17, color: "#666" });
    const pages = rep.finish(P.name);
    PDF = {
      bytes: pdfFromCanvases(pages),
      name: `${
        (P.name || "project")
          .replace(/[^\wЀ-ӿ -]+/g, "")
          .trim()
          .replace(/\s+/g, "_") || "project"
      }_estimate.pdf`,
      n: pages.length,
    };
  } catch (e) {
    console.error(e);
    return modal(
      `<h3>Error</h3><p>${esc(e.message)}</p><div class="btns"><button class="btn" data-act="closeModal">${t("close")}</button></div>`,
    );
  }
  const url = URL.createObjectURL(
    new Blob([PDF.bytes], { type: "application/pdf" }),
  );
  modal(
    `<h3>${t("pdfReady")}</h3><p class="hint">${esc(PDF.name)} · ${PDF.n} ${t("pagesN")}</p><div class="btns" style="flex-direction:column"><button class="btn p w" data-act="sharePdf">${t("sharePdf")}</button><a class="btn w" style="text-align:center;text-decoration:none" href="${url}" download="${esc(PDF.name)}" target="_blank">${t("dlPdf")}</a><button class="btn w" data-act="estModal">← ${est("t")}</button></div>`,
  );
}
{
  const a0 = act;
  act = function (a) {
    if (a === "estModal") return estModal();
    if (a === "estPdf") return estPdf();
    if (a === "estAdd") {
      estState().extra.push({ name: "", qty: 1, price: 0 });
      saveSoon();
      return estModal();
    }
    if (a === "estSaveDef") {
      const E = estState(),
        pr = (DB.price = DB.price || {});
      EST_LAB.forEach(([k]) => {
        if (E.p[k] != null) pr[k] = +E.p[k];
      });
      pr.markup = +E.markup || 0;
      pr.tax = +E.tax || 0;
      saveSoon();
      return toast(est("saved"), false);
    }
    return a0.apply(this, arguments);
  };
}
/* entry points */
{
  const sm = shareMenu;
  shareMenu = function () {
    const r = sm.apply(this, arguments);
    const rows = $("#mbody .lprows"),
      gc = rows && rows.querySelector('[data-act="gcModal"]');
    const h = `<button class="lprow" data-act="estModal"><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18 M16.5 7.5c-.8-1.2-2.4-2-4.5-2-2.5 0-4.2 1.3-4.2 3.1 0 4.4 8.7 2.3 8.7 6.6 0 1.9-1.9 3.3-4.5 3.3-2.3 0-4-.9-4.8-2.4"/></svg><span><b>${est("btn")}</b><small>${est("btnD")}</small></span></button>`;
    if (gc) gc.insertAdjacentHTML("afterend", h);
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
        `<button class="btn w" data-act="estModal">💲 ${est("btn")}</button>`,
      );
    return r;
  };
}
{
  const rm = renderMat;
  renderMat = function () {
    const r = rm.apply(this, arguments);
    try {
      const b =
        document.querySelector('[data-act="matCsv"]') ||
        document.querySelector('[data-act="matCopy"]');
      if (b && !b.parentNode.querySelector('[data-act="estModal"]'))
        b.insertAdjacentHTML(
          "afterend",
          `<button class="btn p" data-act="estModal">💲 ${est("btn")}</button>`,
        );
    } catch (e) {}
    return r;
  };
}
