/* © 2026 PrusArt Inc. All rights reserved. Proprietary software — see LICENSE. */
"use strict";
/* ================= client sign-off on the layout =================
   Share → "Approve with the client": a plain summary of every surface
   (picture, tile, pattern, joint, size), the client's name and a finger
   signature. Saved in the project (P.signs, kept in backups and sync) with a
   fingerprint of the layout, so a later change shows "changed after
   approval" and asks for a new signature; old signatures stay as history.
   The client PDF ends with an "Approved" page. Opened from a client link,
   the client can send the signed confirmation back as a picture. This is a
   layout approval, not a contract. */

const SGN = {
  ru: {
    btn: "Согласовать с клиентом",
    t: "Согласование раскладки",
    intro:
      "Проверьте раскладку плитки по каждой поверхности. Подписывая, вы подтверждаете, что раскладка, плитка и швы согласованы.",
    name: "Имя клиента",
    sign: "Подпись пальцем",
    clear: "Очистить",
    doSign: "Подписать",
    needName: "Впишите имя",
    needInk: "Распишитесь в рамке",
    ok: "Согласовано",
    okOn: "Согласовано {d} — {n}",
    changed: "Изменено после согласования",
    changedOn: "Изменено после согласования {d}",
    resign: "Подписать заново",
    none: "Ещё не согласовано",
    hist: "История согласований",
    cur: "действует",
    old: "раскладка менялась",
    done: "Подписано. Спасибо!",
    pdf: "PDF клиенту с подписью",
    send: "Отправить подтверждение",
    sendD:
      "Отправьте подтверждение подрядчику сообщением или по почте — подпись к нему сама не придёт.",
    profile: "Профиль на краях",
    niches: "ниш",
    approved: "СОГЛАСОВАНО",
    pdfT: "Согласование раскладки",
    stOk: "Раскладка в этом PDF совпадает с подписанной.",
    stCh: "Внимание: раскладка изменена после подписи.",
    when: "Дата",
    note: "Подтверждение раскладки, не договор.",
  },
  en: {
    btn: "Approve with the client",
    t: "Layout approval",
    intro:
      "Please check the tile layout on every surface. By signing you confirm the layout, tile and joints are agreed.",
    name: "Client name",
    sign: "Sign with your finger",
    clear: "Clear",
    doSign: "Sign",
    needName: "Type your name",
    needInk: "Sign in the box",
    ok: "Approved",
    okOn: "Approved {d} — {n}",
    changed: "Changed after approval",
    changedOn: "Changed after approval of {d}",
    resign: "Sign again",
    none: "Not approved yet",
    hist: "Approval history",
    cur: "current",
    old: "layout changed since",
    done: "Signed. Thank you!",
    pdf: "Client PDF with the signature",
    send: "Send the confirmation",
    sendD:
      "Send the confirmation to the contractor by text or email — the signature doesn't reach them by itself.",
    profile: "Edge profile",
    niches: "niches",
    approved: "APPROVED",
    pdfT: "Layout approval",
    stOk: "The layout in this PDF is the one that was signed.",
    stCh: "Note: the layout was changed after it was signed.",
    when: "Date",
    note: "A layout approval, not a contract.",
  },
};
const sgn = (k) => (SGN[lang === "ru" ? "ru" : "en"] || SGN.en)[k] || k;
const sgDate = (ts) =>
  new Date(ts).toLocaleString(lang === "ru" ? "ru-RU" : "en-US", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
const sgDay = (ts) =>
  new Date(ts).toLocaleDateString(lang === "ru" ? "ru-RU" : "en-US", {
    day: "2-digit",
    month: "2-digit",
  });

/* ---------- what the client signs: a fingerprint of the layout ---------- */
function layoutHash(p) {
  p = p || P;
  if (!p) return "";
  const pick = (s) => ({
    n: s.name,
    ty: s.type,
    sh: s.shape,
    w: s.w,
    h: s.h,
    sg: s.segs,
    pts: s.shape === "custom" ? s.pts : null,
    t: s.tile,
    o: (s.openings || []).map((o) => {
      const c = Object.assign({}, o);
      delete c.id;
      return c;
    }),
    tr: s.trim,
    tk: s.trimK,
    pf: s.prof,
    cb: s.curb,
    dr: s.drain,
  });
  const str = JSON.stringify([p.sch && p.sch.type, p.surfaces.map(pick)]);
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h * 33) ^ str.charCodeAt(i)) >>> 0;
  return h.toString(36) + "." + str.length.toString(36);
}
function signLast(p) {
  p = p || P;
  const L = (p && p.signs) || [];
  return L.length ? L[L.length - 1] : null;
}
/* null: never signed · "ok" · "changed" */
function signState(p) {
  const s = signLast(p);
  if (!s) return null;
  return s.hash === layoutHash(p) ? "ok" : "changed";
}

/* ---------- the approval screen ---------- */
let SGPAD = null;
function signRows() {
  return P.surfaces.map((s) => {
    let R = null;
    try {
      R = compute(s);
    } catch (e) {}
    const T = R ? R.T : s.tile,
      bb = R ? R.G.bb : { x0: 0, x1: +s.w, y0: 0, y1: +s.h },
      nN = (s.openings || []).filter((o) => o.type === "niche").length;
    return {
      s,
      R,
      name: s.name,
      dims: `${fmt(bb.x1 - bb.x0)} × ${fmt(bb.y1 - bb.y0)}`,
      tile: `${tileDesc(T)} · ${patName(T)} · ${t("grout")} ${fmt(+T.g)}`,
      sf: R ? sq(R.area) : "",
      extra: nN ? `${nN} ${sgn("niches")}` : "",
    };
  });
}
function signModal() {
  if (!P) return;
  const st = signState(),
    last = signLast(),
    rows = signRows();
  let h = `<h3>✍️ ${sgn("t")}</h3>`;
  if (st === "ok")
    h += `<div class="sgst ok">✓ ${sgn("okOn").replace("{d}", sgDate(last.at)).replace("{n}", esc(last.name))}</div>`;
  else if (st === "changed")
    h += `<div class="sgst ch">⚠ ${sgn("changedOn").replace("{d}", sgDate(last.at))}</div>`;
  h += `<p class="sgmeta"><b>${esc(P.name)}</b>${[P.client, P.addr]
    .filter(Boolean)
    .map((x) => " · " + esc(x))
    .join("")}</p><p class="hint">${sgn("intro")}</p>`;
  h += `<div class="sglist">${rows
    .map((r, i) => {
      let th = "";
      try {
        if (r.R) th = varThumb(r.s, r.R, "sg" + i, 110);
      } catch (e) {}
      return `<div class="sgrow"><div class="sgth">${th}</div><div><b>${esc(r.name)}</b><small>${esc(r.dims)}${r.sf ? ` · ${r.sf} sf` : ""}</small><small>${esc(r.tile)}</small>${r.extra ? `<small>${esc(r.extra)}</small>` : ""}</div></div>`;
    })
    .join("")}</div>`;
  if (P.sch && P.sch.type)
    h += `<p class="hint">${sgn("profile")}: ${esc(P.sch.type)}</p>`;
  h += `<label class="f w2"><span>${sgn("name")}</span><input id="sgName" type="text" autocomplete="name" value="${esc(P.client || "")}"></label>`;
  h += `<p class="hsec">${sgn("sign")}</p><canvas id="sgPad" class="sgpad nopull"></canvas>`;
  h += `<p class="hint sgerr" id="sgErr"></p><div class="btns"><button class="btn" data-act="signClear">${sgn("clear")}</button><button class="btn p" data-act="signSave">${st ? sgn("resign") : sgn("doSign")}</button></div>`;
  const L = P.signs || [];
  if (L.length)
    h += `<p class="hsec">${sgn("hist")}</p><div class="sghist">${L.slice()
      .reverse()
      .map(
        (s, j) =>
          `<div><img src="${s.img}" alt=""><span><b>${esc(s.name)}</b><small>${sgDate(s.at)} · ${j === 0 && st === "ok" ? sgn("cur") : sgn("old")}</small></span></div>`,
      )
      .join("")}</div><p class="hint">${sgn("note")}</p>`;
  modal(h);
  requestAnimationFrame(signPadInit);
}
function signPadInit() {
  const c = $("#sgPad");
  if (!c) return;
  const r = c.getBoundingClientRect(),
    dpr = Math.min(3, window.devicePixelRatio || 1);
  c.width = Math.round(r.width * dpr);
  c.height = Math.round(r.height * dpr);
  const x = c.getContext("2d");
  x.scale(dpr, dpr);
  x.lineWidth = 2.4;
  x.lineCap = x.lineJoin = "round";
  x.strokeStyle = "#161512";
  SGPAD = { c, x, ink: 0, last: null };
  const at = (e) => {
    const b = c.getBoundingClientRect();
    return [e.clientX - b.left, e.clientY - b.top];
  };
  c.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    c.setPointerCapture(e.pointerId);
    SGPAD.last = at(e);
    x.beginPath();
    x.arc(SGPAD.last[0], SGPAD.last[1], 1.1, 0, 7);
    x.fillStyle = "#161512";
    x.fill();
  });
  c.addEventListener("pointermove", (e) => {
    if (!SGPAD || !SGPAD.last) return;
    const q = at(e),
      l = SGPAD.last;
    x.beginPath();
    x.moveTo(l[0], l[1]);
    x.lineTo(q[0], q[1]);
    x.stroke();
    SGPAD.ink += Math.hypot(q[0] - l[0], q[1] - l[1]);
    SGPAD.last = q;
  });
  const up = () => SGPAD && (SGPAD.last = null);
  c.addEventListener("pointerup", up);
  c.addEventListener("pointercancel", up);
}
function signClear() {
  if (!SGPAD) return;
  SGPAD.x.clearRect(0, 0, SGPAD.c.width, SGPAD.c.height);
  SGPAD.ink = 0;
}
function signSave() {
  const name = (($("#sgName") || {}).value || "").trim(),
    err = $("#sgErr");
  if (!name) return err && (err.textContent = sgn("needName"));
  if (!SGPAD || SGPAD.ink < 40)
    return err && (err.textContent = sgn("needInk"));
  // a small picture of the signature (white background, ~600 px wide)
  const src = SGPAD.c,
    k = Math.min(1, 600 / src.width),
    o = document.createElement("canvas");
  o.width = Math.round(src.width * k);
  o.height = Math.round(src.height * k);
  const ox = o.getContext("2d");
  ox.fillStyle = "#fff";
  ox.fillRect(0, 0, o.width, o.height);
  ox.drawImage(src, 0, 0, o.width, o.height);
  const rec = {
    id: uid(),
    at: Date.now(),
    name,
    img: o.toDataURL("image/png"),
    hash: layoutHash(),
    list: signRows().map((r) => `${r.name}: ${r.dims} · ${r.tile}`),
  };
  P.signs = (P.signs || []).concat([rec]);
  if (!P.client) P.client = name;
  SGPAD = null;
  if (!S.shared) saveSoon();
  renderHeader();
  signBar();
  modal(
    `<h3>✓ ${sgn("done")}</h3><div class="sgst ok">${sgn("okOn").replace("{d}", sgDate(rec.at)).replace("{n}", esc(name))}</div><div class="btns" style="flex-direction:column">${S.shared ? `<button class="btn p w" data-act="signSend">${sgn("send")}</button><p class="hint">${sgn("sendD")}</p>` : `<button class="btn p w" data-act="pdf:client">${sgn("pdf")}</button><button class="btn w" data-act="signSend">${sgn("send")}</button>`}<button class="btn w" data-act="closeModal">${t("done")}</button></div>`,
  );
}
/* a picture of the approval: summary + signature, to send by text / email */
async function signImage() {
  const s = signLast();
  if (!s) return null;
  const W = 1080,
    lines = s.list || [],
    H = 360 + lines.length * 44 + 300,
    c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const x = c.getContext("2d"),
    F0 = (sz, b) =>
      `${b ? "700 " : ""}${sz}px -apple-system,Segoe UI,Roboto,Arial,sans-serif`;
  x.fillStyle = "#fff";
  x.fillRect(0, 0, W, H);
  x.fillStyle = "#161512";
  x.fillRect(0, 0, W, 150);
  x.fillStyle = "#f2efe8";
  x.font = F0(44, 1);
  x.fillText(`${sgn("approved")} ✓`, 48, 72);
  x.font = F0(28);
  x.fillText(`${P.name || ""}`.slice(0, 60), 48, 118);
  let y = 210;
  x.fillStyle = "#161512";
  x.font = F0(28, 1);
  x.fillText(`${s.name} · ${sgDate(s.at)}`, 48, y);
  y += 30;
  if (P.addr) {
    x.font = F0(24);
    x.fillStyle = "#5f5a48";
    x.fillText(P.addr.slice(0, 70), 48, y + 10);
    y += 30;
  }
  y += 30;
  x.font = F0(24);
  x.fillStyle = "#161512";
  lines.forEach((l) => {
    x.fillText(String(l).slice(0, 80), 48, y);
    y += 44;
  });
  const img = await new Promise((res) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => res(null);
    i.src = s.img;
  });
  if (img) {
    const w = 560,
      h = (img.height / img.width) * w;
    x.drawImage(img, 48, y, w, h);
    y += h;
  }
  x.strokeStyle = "#161512";
  x.lineWidth = 2;
  x.beginPath();
  x.moveTo(48, y + 6);
  x.lineTo(620, y + 6);
  x.stroke();
  x.font = F0(20);
  x.fillStyle = "#5f5a48";
  x.fillText(sgn("note"), 48, y + 40);
  return new Promise((res) => c.toBlob((b) => res(b), "image/png"));
}
async function signSend() {
  const b = await signImage();
  if (!b) return;
  const nm = `${
    (P.name || "layout")
      .replace(/[^\wЀ-ӿ -]+/g, "")
      .trim()
      .replace(/\s+/g, "_") || "layout"
  }_approved.png`;
  try {
    const f = new File([b], nm, { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [f] })) {
      await navigator.share({ files: [f], title: sgn("t") });
      return;
    }
  } catch (e) {
    if (e && e.name === "AbortError") return;
  }
  const url = URL.createObjectURL(b);
  modal(
    `<h3>${sgn("send")}</h3><img src="${url}" style="width:100%;border-radius:12px;border:1px solid var(--line)"><div class="btns"><a class="btn p" href="${url}" download="${esc(nm)}">⤓ PNG</a><button class="btn" data-act="closeModal">${t("close")}</button></div>`,
  );
}
{
  const a0 = act;
  act = function (a) {
    if (a === "signModal") return signModal();
    if (a === "signClear") return signClear();
    if (a === "signSave") return signSave();
    if (a === "signSend") return signSend();
    return a0.apply(this, arguments);
  };
}

/* ---------- where it shows ---------- */
function signRowHtml() {
  const st = signState(),
    last = signLast();
  const sub =
    st === "ok"
      ? sgn("okOn")
          .replace("{d}", sgDay(last.at))
          .replace("{n}", esc(last.name))
      : st === "changed"
        ? sgn("changed")
        : sgn("none");
  return `<button class="lprow ${st === "changed" ? "warn" : ""}" data-act="signModal"><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17c3-1 4-6 6-6s1 5 3 5 3-3 5-3 2 2 4 2 M3 21h18"/></svg><span><b>${sgn("btn")}</b><small>${st === "ok" ? "✓ " : st === "changed" ? "⚠ " : ""}${sub}</small></span></button>`;
}
{
  const sm = shareMenu;
  shareMenu = function () {
    const r = sm.apply(this, arguments);
    const rows = $("#mbody .lprows");
    if (rows) {
      const first = rows.firstElementChild;
      if (first) first.insertAdjacentHTML("afterend", signRowHtml());
      else rows.insertAdjacentHTML("afterbegin", signRowHtml());
    }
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
        `<button class="btn w" data-act="signModal">✍️ ${sgn("btn")}</button>`,
      );
    return r;
  };
}
/* header: a mark after the surface name; a bar when the layout changed */
{
  const rh = renderHeader;
  renderHeader = function () {
    rh.apply(this, arguments);
    try {
      const st = signState(),
        el = $("#hS");
      if (el && st && !S.home)
        el.textContent =
          (el.textContent || "").replace(/ · [✓⚠].*$/, "") +
          (st === "ok" ? ` · ✓ ${sgn("ok")}` : ` · ⚠ ${sgn("changed")}`);
    } catch (e) {}
    signBar();
  };
}
{
  const rt = renderTools;
  renderTools = function () {
    rt.apply(this, arguments);
    try {
      signBar();
    } catch (e) {}
  };
}
function signBar() {
  const stt = $("#stat");
  if (!stt) return;
  let b = $("#signbar");
  const st = P && !S.client ? signState() : null,
    tl = $("#tools"),
    chip = tl && tl.querySelector(".sgchip");
  // phones: a small chip in the tools row (no room for a bar)
  if (st === "changed" && narrowW()) {
    if (b) b.remove();
    if (tl && !chip) {
      const more = tl.querySelector('[data-act="more"]') || tl.lastElementChild;
      const h = `<button class="sgchip" data-act="signModal" title="${sgn("changed")}">✍</button>`;
      if (more) more.insertAdjacentHTML("afterend", h);
      else tl.insertAdjacentHTML("beforeend", h);
    }
    return;
  }
  if (chip) chip.remove();
  if (st !== "changed") {
    if (b) b.remove();
    return;
  }
  if (!b) {
    b = document.createElement("div");
    b.id = "signbar";
    stt.parentNode.insertBefore(b, stt);
  }
  b.innerHTML = `<span>⚠ ${sgn("changedOn").replace("{d}", sgDay(signLast().at))}</span><button class="btn sm" data-act="signModal">${sgn("resign")}</button>`;
}

/* ---------- the client PDF ends with the approval page ---------- */
let SIGN_PDF = null;
{
  const mp = makePdf;
  makePdf = async function (kind) {
    SIGN_PDF = null;
    const s = kind === "client" && signLast();
    if (s) {
      const img = await new Promise((res) => {
        const i = new Image();
        i.onload = () => res(i);
        i.onerror = () => res(null);
        i.src = s.img;
      });
      SIGN_PDF = { s, img, st: signState() };
    }
    try {
      return await mp.apply(this, arguments);
    } finally {
      SIGN_PDF = null;
    }
  };
}
{
  const R0 = Rep;
  Rep = function () {
    const r = R0.apply(this, arguments),
      fin = r.finish;
    r.finish = function (title) {
      const sp = SIGN_PDF;
      if (sp) {
        try {
          r.np();
          r.text(sgn("pdfT"), { size: 40, bold: true, after: 12 });
          r.text([P.name, P.client, P.addr].filter(Boolean).join(" · "), {
            size: 22,
            after: 18,
          });
          (sp.s.list || []).forEach((l) => r.text("• " + l, { size: 20 }));
          r.space(30);
          r.text(sp.st === "ok" ? sgn("stOk") : sgn("stCh"), {
            size: 20,
            bold: true,
            color: sp.st === "ok" ? "#1f6b3a" : "#b3261e",
            after: 20,
          });
          if (sp.img) {
            const w = 520,
              h = (sp.img.height / sp.img.width) * w;
            r.image(sp.img, w, h);
          }
          r.text(`${sgn("name")}: ${sp.s.name}`, { size: 22, bold: true });
          r.text(`${sgn("when")}: ${sgDate(sp.s.at)}`, { size: 20 });
          r.text(sgn("note"), { size: 16, color: "#777" });
        } catch (e) {
          console.error(e);
        }
      }
      return fin.apply(this, arguments);
    };
    return r;
  };
}

/* the client link carries the layout, not old signatures (keeps it short);
   the fingerprint of the last approval goes along so the client sees its state */
{
  const ss = shareStrip;
  shareStrip = function (p) {
    const o = ss.apply(this, arguments);
    if (o && o.signs && o.signs.length) {
      const l = o.signs[o.signs.length - 1];
      o.signs = [
        {
          id: l.id,
          at: l.at,
          name: l.name,
          hash: l.hash,
          img: "",
          list: l.list,
        },
      ];
    }
    return o;
  };
}
