/* © 2026 PrusArt Inc. All rights reserved. Proprietary software — see LICENSE. */
"use strict";
/* ================= photos pinned to the plan =================
   A project photo can sit at a point of the room plan (top view or a wall
   view): photo.pin = { v: "top" | wall index, x, y } in that view's drawing
   units (inches). Plan sheet → "Photo on the plan" takes a picture and asks
   where; a photo's screen → "Put on the plan". Camera marks on the plan open
   the photo. The GC sheet lists them with a picture each. */

const PINT = {
  ru: {
    btn: "Фото на план",
    where: "Нажми на план, где сделано фото",
    put: "Поставить на план",
    move: "Переставить на плане",
    off: "Убрать с плана",
    on: "На плане",
    placed: "Фото на плане",
    top: "план",
    wall: "стена",
    near: "у стены",
    cancel: "Отмена",
    gcT: "Фото с объекта",
  },
  en: {
    btn: "Photo on the plan",
    where: "Tap the plan where the photo was taken",
    put: "Put on the plan",
    move: "Move on the plan",
    off: "Remove from the plan",
    on: "On the plan",
    placed: "Photo is on the plan",
    top: "plan",
    wall: "wall",
    near: "by wall",
    cancel: "Cancel",
    gcT: "Site photos",
  },
};
const pint = (k) => (PINT[lang === "ru" ? "ru" : "en"] || PINT.en)[k] || k;

/* where a pin is, in words */
function pinWhere(p) {
  const pin = p && p.pin;
  if (!pin || !P.plan) return "";
  if (pin.v !== "top") return `${pint("wall")} ${+pin.v + 1}`;
  try {
    const pts = planPts(),
      q = [pin.x, -pin.y];
    let best = 0,
      bd = 1e9;
    for (let i = 0; i < pts.length; i++) {
      const W = planWall(i, pts),
        t2 = Math.max(
          0,
          Math.min(W.L, (q[0] - W.a[0]) * W.u[0] + (q[1] - W.a[1]) * W.u[1]),
        ),
        d = Math.hypot(
          q[0] - W.a[0] - W.u[0] * t2,
          q[1] - W.a[1] - W.u[1] * t2,
        );
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    return `${pint("top")}, ${pint("near")} ${best + 1}`;
  } catch (e) {
    return pint("top");
  }
}

/* ---------- placing ---------- */
function pinAsk(id) {
  S.plPinFor = id;
  if (!S.plan) navGo("plan");
  closeModal();
  pinBar();
}
function pinBar() {
  let b = $("#pinbar");
  if (!S.plPinFor || !S.plan) {
    if (b) b.remove();
    return;
  }
  if (!b) {
    b = document.createElement("div");
    b.id = "pinbar";
    document.body.appendChild(b);
  }
  b.innerHTML = `<span>📍 ${pint("where")}</span><button class="btn sm" data-act="pinCancel">${pint("cancel")}</button>`;
}
async function pinNew() {
  const inp = document.createElement("input");
  inp.type = "file";
  inp.accept = "image/*";
  inp.capture = "environment";
  inp.onchange = async () => {
    const f = inp.files && inp.files[0];
    if (!f) return;
    await photosLoad();
    const img = await photoShrink(f);
    if (!img) return;
    const id = uid();
    PHOTOS.list.push({ id, t: Date.now(), img, note: "", sid: "" });
    await photosSave();
    pinAsk(id);
  };
  inp.click();
}
/* the next tap on the plan places the photo */
document.addEventListener(
  "pointerdown",
  async (e) => {
    const svg = e.target.closest && e.target.closest("#plsvg svg");
    if (!svg) return;
    // a camera mark: open its photo
    const mk = e.target.closest("[data-ph]");
    if (mk && !S.plPinFor) {
      e.stopPropagation();
      e.preventDefault();
      const id = mk.getAttribute("data-ph");
      const up = (ev) => {
        document.removeEventListener("pointerup", up, true);
        if (Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 12)
          photoView(id);
      };
      document.addEventListener("pointerup", up, true);
      return;
    }
    if (!S.plPinFor || !S.plan) return;
    e.stopPropagation();
    e.preventDefault();
    const q = plPoint(svg, e),
      id = S.plPinFor;
    S.plPinFor = null;
    pinBar();
    await photosLoad();
    const p = PHOTOS.list.find((x) => x.id === id);
    if (!p) return;
    p.pin = { v: S.plan.v === "top" ? "top" : +S.plan.v, x: q[0], y: q[1] };
    await photosSave();
    renderPlan();
    toast(pint("placed"), false);
  },
  true,
);

/* ---------- camera marks on the plan ---------- */
{
  const pd = planDraw;
  planDraw = function () {
    const r = pd.apply(this, arguments);
    try {
      const V = S.plan,
        svg = document.querySelector("#plsvg svg");
      if (!V || !svg || !P) return r;
      if (PHOTOS.pid !== P.id) {
        photosLoad().then(() => S.plan && planDraw());
        return r;
      }
      const v = V.v === "top" ? "top" : +V.v,
        k =
          +(svg.getAttribute("data-k") || 0) ||
          (() => {
            const c = svg.querySelector("circle[data-pw]");
            return c ? +c.getAttribute("r") / 7 : 1;
          })(),
        NS = "http://www.w3.org/2000/svg";
      PHOTOS.list
        .filter((p) => p.pin && p.pin.v === v)
        .forEach((p) => {
          const g = document.createElementNS(NS, "g");
          g.setAttribute("data-ph", p.id);
          g.setAttribute("style", "cursor:pointer");
          const R0 = 8 * k,
            x = p.pin.x,
            y = p.pin.y;
          g.innerHTML = `<circle cx="${x}" cy="${y}" r="${R0 * 1.6}" fill="transparent"/><circle cx="${x}" cy="${y}" r="${R0}" fill="#161512" stroke="#fff" stroke-width="${1.4 * k}"/><path d="M${x - 4.2 * k} ${y - 1.8 * k}h${2 * k}l${1 * k} ${-1.4 * k}h${2.4 * k}l${1 * k} ${1.4 * k}h${2 * k}v${5 * k}h${-8.4 * k}z" fill="none" stroke="#f2efe8" stroke-width="${0.9 * k}" stroke-linejoin="round"/><circle cx="${x}" cy="${y + 0.7 * k}" r="${1.5 * k}" fill="none" stroke="#f2efe8" stroke-width="${0.9 * k}"/>`;
          svg.appendChild(g);
        });
    } catch (e) {
      console.error(e);
    }
    return r;
  };
}

/* ---------- the photo screen: put on / take off the plan ---------- */
{
  const pv = photoView;
  photoView = async function (id) {
    const r = await pv.apply(this, arguments);
    const p = PHOTOS.list.find((x) => x.id === id),
      b = $("#mbody .btns");
    if (p && b && P.plan) {
      if (p.pin)
        b.insertAdjacentHTML(
          "beforebegin",
          `<p class="hint">📍 ${pint("on")}: ${esc(pinWhere(p))}</p>`,
        );
      b.insertAdjacentHTML(
        "afterbegin",
        `<button class="btn p" data-act="pinPut:${id}">📍 ${p.pin ? pint("move") : pint("put")}</button>${p.pin ? `<button class="btn" data-act="pinOff:${id}">${pint("off")}</button>` : ""}`,
      );
    }
    return r;
  };
}
{
  const a0 = act;
  act = function (a, arg) {
    if (a === "pinNew") return pinNew();
    if (a === "pinPut") return pinAsk(arg);
    if (a === "pinCancel") {
      S.plPinFor = null;
      return pinBar();
    }
    if (a === "pinOff")
      return (async () => {
        await photosLoad();
        const p = PHOTOS.list.find((x) => x.id === arg);
        if (p) delete p.pin;
        await photosSave();
        if (S.plan) renderPlan();
        photoView(arg);
      })();
    return a0.apply(this, arguments);
  };
}
/* plan sheet (nothing picked): the button */
{
  const ps = planSheet;
  planSheet = function () {
    let h = ps.apply(this, arguments);
    const V = S.plan || {};
    if (typeof h === "string" && V.sel == null && V.wsel == null && !V.fresh) {
      const b = `<button class="btn" data-act="pinNew">📍 ${pint("btn")}</button>`;
      h = h.replace(
        /(<button[^>]*data-act="plLib"[^>]*>[\s\S]*?<\/button>)/,
        `$1${b}`,
      );
      if (!h.includes('data-act="pinNew"'))
        h = h.replace(/(<div class="btns">)/, `$1${b}`);
    }
    return h;
  };
}
/* leaving the plan cancels a pending placement */
{
  const pr = renderPlan;
  renderPlan = function () {
    const r = pr.apply(this, arguments);
    pinBar();
    return r;
  };
}
{
  const ng = navGo;
  navGo = function () {
    const r = ng.apply(this, arguments);
    if (!S.plan && S.plPinFor) {
      S.plPinFor = null;
      pinBar();
    }
    return r;
  };
}
