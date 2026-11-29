/* © 2026 PrusArt Inc. All rights reserved. Proprietary software — see LICENSE. */
"use strict";
/* ================= materials as a CSV file =================
   Materials tab → "CSV file": supplier, item, quantity, note, project — opens
   in Excel / Google Sheets / Numbers or goes to the supplier as an attachment.
   Unit prices from the estimate (DB.mprice) are added when there are any. */

function csvCell(v) {
  const s = String(v == null ? "" : v);
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
function matCsv() {
  const ru = lang === "ru",
    rows = materials(),
    pr = DB.mprice || {},
    head = ru
      ? [
          "Поставщик",
          "Материал",
          "Количество",
          "Примечание",
          "Цена за ед.",
          "Проект",
        ]
      : ["Supplier", "Item", "Quantity", "Note", "Unit price", "Project"],
    none = ru ? "Поставщик не указан" : "No supplier set";
  const body = rows
    .map((r) => [
      supOf(r[0]) || none,
      r[0],
      r[1],
      r[2] || "",
      pr[r[0]] != null ? pr[r[0]] : "",
      P.name || "",
    ])
    .sort((a, b) => String(a[0]).localeCompare(String(b[0])));
  return (
    "﻿" +
    [head]
      .concat(body)
      .map((r) => r.map(csvCell).join(","))
      .join("\r\n")
  );
}
async function matCsvSave() {
  const txt = matCsv(),
    nm = `${
      (P.name || "materials")
        .replace(/[^\wЀ-ӿ -]+/g, "")
        .trim()
        .replace(/\s+/g, "_") || "materials"
    }_materials.csv`,
    blob = new Blob([txt], { type: "text/csv;charset=utf-8" });
  try {
    const f = new File([blob], nm, { type: "text/csv" });
    if (navigator.canShare && navigator.canShare({ files: [f] })) {
      await navigator.share({ files: [f], title: nm });
      return;
    }
  } catch (e) {
    if (e && e.name === "AbortError") return;
  }
  const url = URL.createObjectURL(blob);
  modal(
    `<h3>CSV</h3><p class="hint">${esc(nm)}</p><div class="btns" style="flex-direction:column"><a class="btn p w" style="text-align:center;text-decoration:none" href="${url}" download="${esc(nm)}">⤓ ${lang === "ru" ? "Скачать CSV" : "Download CSV"}</a><button class="btn w" data-act="closeModal">${t("close")}</button></div>`,
  );
}
{
  const a0 = act;
  act = function (a) {
    if (a === "matCsv") return matCsvSave();
    return a0.apply(this, arguments);
  };
}
{
  const rm = renderMat;
  renderMat = function () {
    const r = rm.apply(this, arguments);
    try {
      const b = document.querySelector('[data-act="matCopy"]');
      if (b && !b.parentNode.querySelector('[data-act="matCsv"]'))
        b.insertAdjacentHTML(
          "afterend",
          `<button class="btn" data-act="matCsv">⤓ ${lang === "ru" ? "CSV файл (Excel)" : "CSV file (Excel)"}</button>`,
        );
    } catch (e) {}
    return r;
  };
}
