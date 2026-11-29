/* © 2026 PrusArt Inc. All rights reserved. Proprietary software — see LICENSE. */
"use strict";
/* ================= wide screens (iPad, computer) =================
   A sheet that holds a big picture or a wide table gets a wider box on
   screens from 900 px: data-w="l" (≈ 900 px) or "xl" (≈ 1180 px). The
   CSS (app.css, "wide sheets") does the rest; phones are not touched. */
const WIDE = [
  [".r3view", "xl"],
  [".vgrid", "xl"],
  [".jrday, .jradd", "xl"],
  [".estt", "l"],
  [".sgpad, .sglist", "l"],
  ["[data-k='gcNote']", "l"],
  [".mudsvg", "l"],
  [".phgrid", "l"],
];
function wideMark() {
  const b = $("#mbody");
  if (!b) return;
  const hit = WIDE.find(([q]) => b.querySelector(q));
  if (hit) b.dataset.w = hit[1];
  else delete b.dataset.w;
}
{
  const m0 = modal;
  modal = function () {
    const r = m0.apply(this, arguments);
    wideMark();
    return r;
  };
}
