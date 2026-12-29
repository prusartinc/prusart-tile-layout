/* © 2026 PrusArt Inc. All rights reserved. Proprietary software — see LICENSE. */
"use strict";
/* ================= copyright notice in the app ================= */
const COPY_LINE = () =>
  `© ${new Date().getFullYear()} PrusArt Inc. ${lang === "ru" ? "Все права защищены." : "All rights reserved."}`;
{
  const rh = renderHome;
  renderHome = function () {
    const r = rh.apply(this, arguments);
    try {
      const el = homeEl();
      if (el && !S.nh && !el.querySelector(".hcopy"))
        el.insertAdjacentHTML(
          "beforeend",
          `<p class="hcopy">Tile Layout ${APP_VERSION} · ${APP_DATE}<br>${COPY_LINE()}</p>`,
        );
    } catch (e) {}
    return r;
  };
}
