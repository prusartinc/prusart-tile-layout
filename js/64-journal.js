/* © 2026 PrusArt Inc. All rights reserved. Proprietary software — see LICENSE. */
"use strict";
/* ================= site journal =================
   Photos and notes of the job, day by day. Each photo gets a stage
   (before / during / after); notes are short lines in P.log [{id,t,txt}].
   "Report PDF" puts it together: a cover with before / after side by side,
   then every day with its notes and photos. Share → Site journal, and
   a button in Photos. Photos themselves stay where they were (30-photos). */

const JRT = {
  ru: {
    btn: "Журнал объекта",
    btnD: "Фото до / во время / после и заметки по дням",
    t: "Журнал объекта",
    before: "До",
    during: "Работа",
    after: "После",
    all: "Все",
    addPh: "＋ Фото",
    addN: "Добавить",
    noteP: "Что сделано сегодня, что заметили, что докупить…",
    none: "Пока пусто. Снимайте «до» перед демонтажем — потом это лучшая часть отчёта.",
    pdf: "Отчёт PDF",
    stage: "Этап",
    rep: "Отчёт по объекту",
    ba: "До и после",
    days: "дн.",
    photos: "фото",
    notes: "заметок",
    delN: "Удалить заметку?",
  },
  en: {
    btn: "Site journal",
    btnD: "Before / during / after photos and notes by day",
    t: "Site journal",
    before: "Before",
    during: "During",
    after: "After",
    all: "All",
    addPh: "＋ Photo",
    addN: "Add",
    noteP: "What got done today, what you noticed, what to buy…",
    none: 'Empty so far. Shoot "before" ahead of demo — it becomes the best part of the report.',
    pdf: "Report PDF",
    stage: "Stage",
    rep: "Job report",
    ba: "Before and after",
    days: "days",
    photos: "photos",
    notes: "notes",
    delN: "Delete this note?",
  },
};
const jrt = (k) => (JRT[lang === "ru" ? "ru" : "en"] || JRT.en)[k] || k;
const JR_PH = ["before", "during", "after"];
const JR_COL = { before: "#8a5a2b", during: "#3f5f86", after: "#2f6b45" };
let JR = { f: "all", ph: "during" };

const jrDay = (ts) => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const jrDayName = (k) =>
  jrCap(
    new Date(k + "T12:00:00").toLocaleDateString(
      lang === "ru" ? "ru-RU" : "en-US",
      {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      },
    ),
  );
const jrCap = (s) =>
  s.charAt(0).toUpperCase() + s.slice(1).replace(/ г\.$/, "");
/* photos without a stage: before the first note / first "during" day count as "before" — no, keep it simple: unmarked = during */
const jrPh = (p) => (JR_PH.includes(p.ph) ? p.ph : "during");

/* everything grouped by day, newest first */
async function jrDays(filter) {
  const ph = PHDB.ok() ? await photosLoad() : [],
    log = (P.log = P.log || []),
    m = new Map(),
    get = (k) => {
      if (!m.has(k)) m.set(k, { k, ph: [], log: [] });
      return m.get(k);
    };
  ph.filter((p) => !filter || filter === "all" || jrPh(p) === filter).forEach(
    (p) => get(jrDay(p.t)).ph.push(p),
  );
  if (!filter || filter === "all")
    log.forEach((n) => get(jrDay(n.t)).log.push(n));
  const out = [...m.values()].sort((a, b) => (a.k < b.k ? 1 : -1));
  out.forEach((d) => {
    d.ph.sort((a, b) => a.t - b.t);
    d.log.sort((a, b) => a.t - b.t);
  });
  return out;
}
async function jrModal() {
  if (!P) return;
  const days = await jrDays(JR.f),
    all = PHDB.ok() ? await photosLoad() : [],
    cnt = (k) => all.filter((p) => jrPh(p) === k).length;
  const chip = (k, n) =>
    `<button class="jrchip ${JR.f === k ? "on" : ""}" data-act="jrF:${k}">${jrt(k)}${n != null ? ` <small>${n}</small>` : ""}</button>`;
  const seg = JR_PH.map(
    (k) =>
      `<button class="jrseg ${JR.ph === k ? "on" : ""}" data-act="jrPh:${k}" style="--c:${JR_COL[k]}">${jrt(k)}</button>`,
  ).join("");
  let h = `<h3>📓 ${jrt("t")} — ${esc(P.name || "")}</h3>`;
  h += `<div class="jradd"><div class="jrsegs">${seg}</div><label class="btn p jrph">${jrt("addPh")}<input type="file" accept="image/*" multiple id="jrin" hidden></label></div>`;
  h += `<div class="jrnote"><textarea id="jrtx" rows="2" placeholder="${esc(jrt("noteP"))}"></textarea><button class="btn" data-act="jrAddN">${jrt("addN")}</button></div>`;
  h += `<div class="jrchips">${chip("all")}${JR_PH.map((k) => chip(k, cnt(k))).join("")}</div>`;
  if (!days.length) h += `<p class="hint">${jrt("none")}</p>`;
  h += days
    .map(
      (d) =>
        `<div class="jrday"><div class="jrdh">${esc(jrDayName(d.k))}</div>${d.log
          .map(
            (n) =>
              `<div class="jrn"><span>${esc(n.txt)}</span><button class="jrx" data-act="jrDelN:${n.id}" aria-label="×">×</button></div>`,
          )
          .join("")}${
          d.ph.length
            ? `<div class="jrgrid">${d.ph
                .map(
                  (p) =>
                    `<button class="jrth" data-act="phView:${p.id}"><img src="${p.img}" alt=""><i style="background:${JR_COL[jrPh(p)]}">${jrt(jrPh(p))}</i></button>`,
                )
                .join("")}</div>`
            : ""
        }</div>`,
    )
    .join("");
  h += `<div class="btns"><button class="btn p" data-act="jrPdf">${jrt("pdf")}</button><button class="btn" data-act="closeModal">${t("close")}</button></div>`;
  modal(h);
  const inp = $("#jrin");
  if (inp)
    inp.onchange = async () => {
      const files = [...inp.files];
      if (!files.length) return;
      if (!PHDB.ok()) return toast(pht("noIdb"));
      toast(pht("saving"), false);
      await photosLoad();
      const sid = !isMulti() && cur() ? cur().id : "";
      for (const f of files) {
        const img = await photoShrink(f);
        if (img)
          PHOTOS.list.push({
            id: uid(),
            t: Date.now(),
            img,
            note: "",
            sid,
            ph: JR.ph,
          });
      }
      await photosSave();
      jrModal();
    };
}
function jrAddNote() {
  const tx = $("#jrtx"),
    v = tx && tx.value.trim();
  if (!v) return;
  (P.log = P.log || []).push({
    id: uid(),
    t: Date.now(),
    txt: v.slice(0, 2000),
  });
  saveSoon();
  jrModal();
}

/* ---------- report PDF ---------- */
async function jrPdf() {
  if (!P) return;
  modal(`<h3>${t("building")}</h3><p class="hint">…</p>`);
  await new Promise((r) => setTimeout(r, 40));
  const days = (await jrDays("all")).reverse(),
    allPh = days.flatMap((d) => d.ph),
    PW = 1275,
    PH = 1650,
    M = 60,
    FNT = (sz, b) =>
      `${b ? "700 " : ""}${sz}px Manrope,-apple-system,Segoe UI,Roboto,Arial,sans-serif`,
    pages = [];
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
    String(str)
      .split("\n")
      .forEach((par) => {
        let line = "";
        par.split(" ").forEach((w) => {
          const tl = line ? line + " " + w : w;
          if (x.measureText(tl).width > maxW && line) {
            out.push(line);
            line = w;
          } else line = tl;
        });
        out.push(line);
      });
    return out;
  };
  const text = (s, o = {}) => {
    const sz = o.size || 20;
    wrap(s, PW - 2 * M - (o.ind || 0), sz, o.bold).forEach((ln) => {
      if (y + sz * 1.5 > PH - M - 30) np();
      x.font = FNT(sz, o.bold);
      x.fillStyle = o.color || "#161512";
      x.fillText(ln, M + (o.ind || 0), y + sz);
      y += sz * 1.45;
    });
    y += o.after == null ? 6 : o.after;
  };
  const load = (src) =>
    new Promise((r) => {
      const q = new Image();
      q.onload = () => r(q);
      q.onerror = () => r(null);
      q.src = src;
    });
  const tag = (p, X, Y) => {
    const k = jrPh(p),
      s = jrt(k);
    x.font = FNT(15, 1);
    const w = x.measureText(s).width + 18;
    x.fillStyle = JR_COL[k];
    x.fillRect(X + 8, Y + 8, w, 26);
    x.fillStyle = "#fff";
    x.fillText(s, X + 17, Y + 26);
  };
  // fit an image into a box (cover-crop so the grid stays even)
  const drawIn = (im, X, Y, W, H) => {
    const k = Math.max(W / im.width, H / im.height),
      sw = W / k,
      sh = H / k;
    x.drawImage(
      im,
      (im.width - sw) / 2,
      (im.height - sh) / 2,
      sw,
      sh,
      X,
      Y,
      W,
      H,
    );
  };
  try {
    np();
    // cover
    x.fillStyle = "#161512";
    x.fillRect(0, 0, PW, 210);
    x.fillStyle = "#fff";
    x.font = FNT(46, 1);
    x.fillText(jrt("rep"), M, 95);
    x.font = FNT(24);
    x.fillStyle = "#cfc9b8";
    const span = days.length
      ? `${jrDayName(days[0].k)} — ${jrDayName(days[days.length - 1].k)}`
      : "";
    x.fillText(
      [P.name || "", P.client && P.client.name ? P.client.name : "", span]
        .filter(Boolean)
        .join(" · "),
      M,
      145,
    );
    x.fillText(
      `${days.length} ${jrt("days")} · ${allPh.length} ${jrt("photos")} · ${(P.log || []).length} ${jrt("notes")}`,
      M,
      180,
    );
    y = 250;
    const bf = allPh.filter((p) => jrPh(p) === "before"),
      af = allPh.filter((p) => jrPh(p) === "after");
    if (bf.length && af.length) {
      text(jrt("ba"), { size: 28, bold: true, after: 14 });
      const n = Math.min(2, bf.length, af.length),
        cw = (PW - 2 * M - 24) / 2,
        ch = Math.min(520, (PH - y - M - 60) / n - 24);
      for (let i = 0; i < n; i++) {
        const [a, b] = await Promise.all([
          load(bf[i].img),
          load(af[af.length - 1 - i].img),
        ]);
        if (a) drawIn(a, M, y, cw, ch);
        if (b) drawIn(b, M + cw + 24, y, cw, ch);
        tag(bf[i], M, y);
        tag(af[af.length - 1 - i], M + cw + 24, y);
        y += ch + 24;
      }
    }
    // days
    for (const d of days) {
      if (y > PH - 300) np();
      else y += 10;
      x.fillStyle = "#efe9df";
      x.fillRect(M, y, PW - 2 * M, 44);
      x.fillStyle = "#161512";
      x.font = FNT(22, 1);
      x.fillText(jrDayName(d.k), M + 14, y + 30);
      y += 58;
      d.log.forEach((n) => {
        const tm = new Date(n.t).toLocaleTimeString(
          lang === "ru" ? "ru-RU" : "en-US",
          { hour: "2-digit", minute: "2-digit" },
        );
        text(`${tm} — ${n.txt}`, { size: 19 });
      });
      if (d.ph.length) {
        const cols = 3,
          gap = 16,
          cw = (PW - 2 * M - gap * (cols - 1)) / cols,
          ch = cw * 0.75;
        for (let i = 0; i < d.ph.length; i++) {
          const p = d.ph[i];
          if (i % cols === 0) {
            if (y + ch + 50 > PH - M - 30) np();
            else if (i)
              y +=
                ch +
                (d.ph.slice(i - cols, i).some((q) => (q.note || "").trim())
                  ? 50
                  : gap);
          }
          const X = M + (i % cols) * (cw + gap),
            im = await load(p.img);
          if (im) drawIn(im, X, y, cw, ch);
          tag(p, X, y);
          if ((p.note || "").trim()) {
            x.font = FNT(14);
            x.fillStyle = "#5f5a48";
            wrap(p.note.trim(), cw, 14)
              .slice(0, 2)
              .forEach((ln, k) => x.fillText(ln, X, y + ch + 18 + k * 17));
          }
        }
        const last = d.ph.slice(-((d.ph.length - 1) % cols) - 1);
        y += ch + (last.some((q) => (q.note || "").trim()) ? 56 : gap + 8);
      }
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
      }_journal.pdf`,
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
    `<h3>${t("pdfReady")}</h3><p class="hint">${esc(PDF.name)} · ${PDF.n} ${t("pagesN")}</p><div class="btns" style="flex-direction:column"><button class="btn p w" data-act="sharePdf">${t("sharePdf")}</button><a class="btn w" style="text-align:center;text-decoration:none" href="${url}" download="${esc(PDF.name)}" target="_blank">${t("dlPdf")}</a><button class="btn w" data-act="jrModal">${jrt("t")}</button></div>`,
  );
}
{
  const a0 = act;
  act = function (a, arg) {
    if (a === "jrModal") return jrModal();
    if (a === "jrPdf") return jrPdf();
    if (a === "jrAddN") return jrAddNote();
    if (a === "jrF") {
      JR.f = arg;
      return jrModal();
    }
    if (a === "jrPh") {
      JR.ph = arg;
      document
        .querySelectorAll(".jrseg")
        .forEach((b) =>
          b.classList.toggle("on", b.dataset.act === "jrPh:" + arg),
        );
      return;
    }
    if (a === "jrDelN")
      return modal(
        `<h3>${jrt("delN")}</h3><div class="btns"><button class="btn d" data-act="jrDelGo:${arg}">${t("del")}</button><button class="btn" data-act="jrModal">${t("cancel")}</button></div>`,
      );
    if (a === "jrDelGo") {
      P.log = (P.log || []).filter((n) => n.id !== arg);
      saveSoon();
      return jrModal();
    }
    return a0.apply(this, arguments);
  };
}
/* the stage on a single photo */
{
  const pv = photoView;
  photoView = async function (id) {
    const r = await pv.apply(this, arguments);
    const p = PHOTOS.list.find((q) => q.id === id),
      lab = $("#mbody select[data-phs]");
    if (p && lab) {
      const f = lab.closest("label");
      f.insertAdjacentHTML(
        "afterend",
        `<label class="f"><span>${jrt("stage")}</span><select data-phph="${p.id}">${JR_PH.map(
          (k) =>
            `<option value="${k}" ${jrPh(p) === k ? "selected" : ""}>${jrt(k)}</option>`,
        ).join("")}</select></label>`,
      );
      const bt = $('#mbody .btns [data-act="phots"]');
      if (bt)
        bt.insertAdjacentHTML(
          "afterend",
          `<button class="btn" data-act="jrModal">📓 ${jrt("t")}</button>`,
        );
    }
    return r;
  };
}
document.addEventListener("change", async (e) => {
  const id = e.target && e.target.dataset && e.target.dataset.phph;
  if (!id) return;
  const p = PHOTOS.list.find((x) => x.id === id);
  if (!p) return;
  p.ph = e.target.value;
  await photosSave();
});
/* entries: Share sheet and Photos */
{
  const sm = shareMenu;
  shareMenu = function () {
    const r = sm.apply(this, arguments);
    const rows = $("#mbody .lprows"),
      ph = rows && rows.querySelector('[data-act="gcModal"]');
    const h = `<button class="lprow" data-act="jrModal"><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h11a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6z M6 3v18 M10 8h5 M10 12h5"/></svg><span><b>${jrt("btn")}</b><small>${jrt("btnD")}</small></span></button>`;
    if (ph) ph.insertAdjacentHTML("afterend", h);
    else if (rows) rows.insertAdjacentHTML("beforeend", h);
    return r;
  };
}
{
  const pm = photosModal;
  photosModal = async function () {
    const r = await pm.apply(this, arguments);
    const add = $("#mbody .phadd");
    if (add)
      add.insertAdjacentHTML(
        "afterend",
        `<button class="btn phjr" data-act="jrModal">📓 ${jrt("t")}</button>`,
      );
    return r;
  };
}
