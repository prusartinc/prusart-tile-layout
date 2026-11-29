/* © 2026 PrusArt Inc. All rights reserved. Proprietary software — see LICENSE. */
"use strict";
/* ================= one-time tips for the newer features =================
   Same rule as 32-tips: shown once, "Got it" hides it for good (DB.tips).
   Screens that open as a sheet get the tip at the top of the sheet. */
Object.assign(TIPS.ru, {
  planLock: [
    "Размеры стен",
    "Введённый размер фиксируется 🔒 — когда вводишь другой, подгоняются стены без замка. Удерживай палец на стене — добавить угол, на углу — удалить.",
  ],
  planMore: [
    "Ещё на плане",
    "Внизу: «Размеры голосом», «Фото на план», «Фото или чертёж под план» и «3D вид».",
  ],
  share: [
    "Всё для клиента и GC",
    "3D вид, согласование с подписью, смета, лист для GC, PDF и ссылка — всё здесь.",
  ],
  r3d: [
    "3D вид",
    "Крути одним пальцем, приближай двумя. «Размеры» включает и выключает подписи.",
  ],
  est: [
    "Смета",
    "Количества считаются из проекта. Впиши свои цены один раз и нажми «Сохранить цены работы как мои» — дальше подставятся сами.",
  ],
  var: [
    "Варианты",
    "Нажми на вариант — он станет раскладкой. Стрелка ↶ вернёт прежнюю.",
  ],
  sign: [
    "Согласование",
    "Дай клиенту пролистать и расписаться пальцем. Поменяешь раскладку потом — появится ✍ «подписать заново».",
  ],
  voice: [
    "Голосом",
    "Говори номер стены и размер: «стена 3 сто двенадцать с четвертью». Можно несколько стен подряд.",
  ],
  gc: [
    "Лист для GC",
    "Одна страница: план, что подготовить, ниши и высоты, фото с объекта.",
  ],
  trace: [
    "Обвести по фото",
    "Сначала две точки известного размера — это масштаб. Потом углы комнаты по очереди.",
  ],
  mud: [
    "Стяжка поддона",
    "Толщина раствора у стен считается от трапа и уклона 1/4″ на фут. Поправь минимальную толщину у трапа под свою систему.",
  ],
  journal: [
    "Журнал объекта",
    "Фото «до / в процессе / после» и заметки по дням. Кнопка «Отчёт PDF» соберёт всё для клиента или GC.",
  ],
});
Object.assign(TIPS.en, {
  planLock: [
    "Wall sizes",
    "A size you type is locked 🔒 — typing another moves only unlocked walls. Hold a wall to add a corner, hold a corner to remove it.",
  ],
  planMore: [
    "More on the plan",
    'Below: "Sizes by voice", "Photo on the plan", "Photo or drawing under the plan" and "3D view".',
  ],
  share: [
    "Everything for the client and GC",
    "3D view, approval with a signature, estimate, GC sheet, PDF and link — all here.",
  ],
  r3d: [
    "3D view",
    'Drag to turn, pinch to zoom. "Sizes" turns the labels on and off.',
  ],
  est: [
    "Estimate",
    'Quantities come from the project. Type your prices once and tap "Save labor prices as mine" — they fill in next time.',
  ],
  var: ["Options", "Tap an option to use it. Undo ↶ brings the old one back."],
  sign: [
    "Approval",
    'Let the client scroll and sign with a finger. Change the layout later and ✍ "sign again" shows up.',
  ],
  voice: [
    "By voice",
    'Say the wall and the size: "wall three one hundred twelve and a quarter". Several walls in a row work.',
  ],
  gc: [
    "GC sheet",
    "One page: the plan, what to prep, niches and heights, site photos.",
  ],
  trace: [
    "Trace over a photo",
    "First two points of a known size — that's the scale. Then the room corners in order.",
  ],
  mud: [
    "Pan mud bed",
    "Mortar thickness at the walls comes from the drain and a 1/4″ per foot slope. Set the minimum at the drain for your system.",
  ],
  journal: [
    "Site journal",
    'Before / during / after photos and notes by day. "Report PDF" puts it all together for the client or GC.',
  ],
});

/* a tip at the top of an open sheet */
function tipIn(id) {
  if (S.client || S.shared || !DB) return;
  DB.tips = DB.tips || {};
  if (DB.tips[id]) return;
  const T = TIPS[lang] || TIPS.en,
    tx = T[id],
    h3 = $("#mbody h3");
  if (!tx || !h3 || $("#mbody .tipin")) return;
  h3.insertAdjacentHTML(
    "afterend",
    `<div class="tipin" data-tip="${id}"><div><b>💡 ${esc(tx[0])}</b>${esc(tx[1])}</div><button data-act="tipOk:${id}">${esc(T.ok)}</button></div>`,
  );
}
{
  const to = tipOk;
  tipOk = function (id) {
    const r = to.apply(this, arguments);
    document
      .querySelectorAll(`.tipin[data-tip="${id}"]`)
      .forEach((e) => e.remove());
    return r;
  };
}
/* sheets that get a tip the first time */
[
  ["r3Modal", "r3d"],
  ["estModal", "est"],
  ["varModal", "var"],
  ["signModal", "sign"],
  ["vcModal", "voice"],
  ["shareMenu", "share"],
  ["gcModal", "gc"],
  ["ulTrace", "trace"],
  ["mudModal", "mud"],
  ["jrModal", "journal"],
].forEach(([fn, id]) => {
  if (typeof window[fn] !== "function") return;
  const f0 = window[fn];
  window[fn] = function () {
    const r = f0.apply(this, arguments);
    if (r && typeof r.then === "function")
      r.then(() => setTimeout(() => tipIn(id), 30));
    else setTimeout(() => tipIn(id), 30);
    return r;
  };
});
/* the plan: after the first plan tip, the lock / hold tip, then where the extras are */
{
  const tc = tipCheck;
  tipCheck = function () {
    if (
      S.plan &&
      !S.home &&
      !S.client &&
      !S.shared &&
      DB.tips &&
      DB.tips.plan
    ) {
      if (!DB.tips.planLock) return tipShow("planLock");
      if (!DB.tips.planMore) return tipShow("planMore");
      return;
    }
    return tc.apply(this, arguments);
  };
}
