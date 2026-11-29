/* © 2026 PrusArt Inc. All rights reserved. Proprietary software — see LICENSE. */
"use strict";
/* ================= wall sizes by voice =================
   Plan → "Sizes by voice": say "wall three one hundred twelve and a quarter"
   / "стена 3 сто двенадцать с четвертью" / "стена 2 8 футов 4 дюйма". The wall
   gets the size, it is locked, the room closes with the free walls (same as
   typing it). Without "wall N" the size goes to the selected wall. Where the
   browser can't listen, the same box takes the phone keyboard's dictation 🎤. */

const VCT = {
  ru: {
    btn: "Размеры голосом",
    t: "Размеры голосом",
    hint: "Скажи: «стена 3 сто двенадцать с четвертью» или «стена 2 8 футов 4 дюйма». Можно подряд несколько стен.",
    start: "🎤 Слушать",
    stop: "■ Стоп",
    listening: "Слушаю…",
    box: "Или продиктуй / впиши сюда",
    boxHint: "На iPhone нажми 🎤 на клавиатуре и говори.",
    apply: "Применить",
    noWall:
      "Не понял, какая стена. Скажи «стена 3 …» или выбери стену на плане.",
    noNum: "Не понял размер",
    set: "Стена {n} = {v}",
    noRec:
      "Этот браузер не слушает сам — используй диктовку клавиатуры (🎤) в поле ниже.",
    log: "Введено",
  },
  en: {
    btn: "Sizes by voice",
    t: "Sizes by voice",
    hint: 'Say: "wall three one hundred twelve and a quarter" or "wall 2 8 feet 4 inches". Several walls in a row work.',
    start: "🎤 Listen",
    stop: "■ Stop",
    listening: "Listening…",
    box: "Or dictate / type here",
    boxHint: "On iPhone tap 🎤 on the keyboard and speak.",
    apply: "Apply",
    noWall: 'Which wall? Say "wall 3 …" or pick a wall on the plan.',
    noNum: "Didn't get the size",
    set: "Wall {n} = {v}",
    noRec:
      "This browser doesn't listen by itself — use the keyboard dictation (🎤) in the box below.",
    log: "Entered",
  },
};
const vct = (k) => (VCT[lang === "ru" ? "ru" : "en"] || VCT.en)[k] || k;

/* ---------- words → numbers ---------- */
const VN_RU = {
  ноль: 0,
  один: 1,
  одна: 1,
  одну: 1,
  два: 2,
  две: 2,
  три: 3,
  четыре: 4,
  пять: 5,
  шесть: 6,
  семь: 7,
  восемь: 8,
  девять: 9,
  десять: 10,
  одиннадцать: 11,
  двенадцать: 12,
  тринадцать: 13,
  четырнадцать: 14,
  пятнадцать: 15,
  шестнадцать: 16,
  семнадцать: 17,
  восемнадцать: 18,
  девятнадцать: 19,
  двадцать: 20,
  тридцать: 30,
  сорок: 40,
  пятьдесят: 50,
  шестьдесят: 60,
  семьдесят: 70,
  восемьдесят: 80,
  девяносто: 90,
  сто: 100,
  двести: 200,
  триста: 300,
  четыреста: 400,
  пятьсот: 500,
  шестьсот: 600,
  первая: 1,
  вторая: 2,
  третья: 3,
  четвёртая: 4,
  четвертая: 4,
  пятая: 5,
  шестая: 6,
  седьмая: 7,
  восьмая: 8,
};
const VN_EN = {
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
  first: 1,
  second: 2,
  third: 3,
  fourth: 4,
  fifth: 5,
  sixth: 6,
};
/* fractions said in words → "+n/d" tokens */
function vcFrac(s) {
  const rep = [
    [/(?:с|и)\s+половин(?:ой|а)/g, " +1/2 "],
    [/(?:с|и)\s+четвертью/g, " +1/4 "],
    [/три\s+четверти/g, " +3/4 "],
    [/(?:and\s+)?a\s+half/g, " +1/2 "],
    [/(?:and\s+)?(?:a|one)\s+quarter/g, " +1/4 "],
    [/(?:and\s+)?three\s+quarters?/g, " +3/4 "],
    [/половин[аы]/g, " +1/2 "],
    [/четверть/g, " +1/4 "],
  ];
  rep.forEach(([re, v]) => (s = s.replace(re, v)));
  // "три восьмых", "5 шестнадцатых", "three eighths", "and 5/16"
  const den = {
    восьм: 8,
    шестнадцат: 16,
    четверт: 4,
    eighth: 8,
    sixteenth: 16,
    quarter: 4,
  };
  s = s.replace(
    /(\d+|[a-zа-яё]+)\s+(восьм\S*|шестнадцат\S*|четверт\S*|eighths?|sixteenths?|quarters?)/g,
    (all, n, d) => {
      const num = /^\d+$/.test(n) ? +n : VN_RU[n] != null ? VN_RU[n] : VN_EN[n];
      const k = Object.keys(den).find((x) => d.startsWith(x));
      return num != null && k ? ` +${num}/${den[k]} ` : all;
    },
  );
  return s;
}
/* "сто двенадцать" → 112 inside a token list */
function vcWords(tokens) {
  const out = [];
  let acc = null;
  const flush = () => {
    if (acc != null) out.push(String(acc));
    acc = null;
  };
  tokens.forEach((w) => {
    const v = VN_RU[w] != null ? VN_RU[w] : VN_EN[w] != null ? VN_EN[w] : null;
    if (w === "hundred" && acc != null) return (acc *= 100);
    if (v == null) {
      flush();
      return out.push(w);
    }
    if (acc == null) acc = v;
    else if (acc >= 100 && acc % 100 === 0 && v < 100) acc += v;
    else if (acc >= 20 && acc % 10 === 0 && acc % 100 !== 0 && v < 10) acc += v;
    else if (acc >= 100 && acc % 10 === 0 && v < 10) acc += v;
    else {
      flush();
      acc = v;
    }
  });
  flush();
  return out;
}
/* text → [{ wall: n | null, v: inches }] */
function vcParse(text) {
  let s =
    " " +
    String(text).toLowerCase().replace(/ё/g, "е").replace(/[,]/g, " ") +
    " ";
  s = s
    .replace(/(\d)\s*[-–]\s*(\d+\/\d+)/g, "$1 $2")
    .replace(/(\d+)\s*\/\s*(\d+)/g, "$1/$2");
  s = s.replace(/[″"]/g, " in ").replace(/[′']/g, " ft ");
  s = vcFrac(s);
  const tok = vcWords(s.split(/\s+/).filter(Boolean));
  const res = [];
  let cur = null;
  const push = () => {
    if (cur && cur.v > 0) res.push(cur);
    cur = null;
  };
  for (let i = 0; i < tok.length; i++) {
    const w = tok[i];
    if (/^(стен[аеуы]?|wall)$/.test(w)) {
      push();
      const n = tok[i + 1];
      if (n && /^\d+$/.test(n)) {
        cur = { wall: +n, v: 0, ft: false };
        i++;
      } else cur = { wall: null, v: 0 };
      continue;
    }
    if (!cur) cur = { wall: null, v: 0 };
    if (/^\d+(\.\d+)?$/.test(w)) {
      // a new number after a finished size starts the next entry
      if (cur.v > 0 && !cur.ft && !cur.wantIn) {
        push();
        cur = { wall: null, v: 0 };
      }
      cur.v += +w * (cur.ftNext ? 12 : 1);
      cur.last = +w;
      cur.wantIn = false;
      continue;
    }
    if (/^\+?\d+\/\d+$/.test(w)) {
      const [a, b] = w.replace("+", "").split("/").map(Number);
      if (b) cur.v += a / b;
      continue;
    }
    if (/^(фут\S*|feet|foot|ft)$/.test(w) && cur.last != null) {
      cur.v += cur.last * 11; // the number was counted once as inches
      cur.ft = true;
      cur.wantIn = true;
      continue;
    }
    if (/^(дюйм\S*|inch\S*|in)$/.test(w)) {
      cur.wantIn = false;
      continue;
    }
  }
  push();
  return res.map((r) => ({ wall: r.wall, v: Math.round(r.v * 16) / 16 }));
}

/* ---------- applying a size to a wall ---------- */
function vcApply(text) {
  const pl = P && P.plan;
  if (!pl) return [];
  const got = vcParse(text),
    done = [];
  got.forEach((g) => {
    let i =
      g.wall != null
        ? g.wall - 1
        : S.plan && S.plan.wsel != null
          ? S.plan.wsel
          : null;
    if (i == null || !(i >= 0 && i < pl.room.segs.length)) {
      toast(vct("noWall"), false);
      return;
    }
    bkBefore(vct("t"));
    pl.room.segs[i].l = g.v;
    pl.walls[i] = pl.walls[i] || { th: 4.5, tile: false, tileH: null };
    pl.walls[i].lk = true;
    if (typeof plFitLocked === "function") plFitTell(plFitLocked(i));
    done.push(
      vct("set")
        .replace("{n}", i + 1)
        .replace("{v}", fmt(g.v)),
    );
  });
  if (!got.length) toast(vct("noNum"), false);
  if (done.length) {
    saveSoon();
    if (S.plan) renderPlan();
  }
  return done;
}

/* ---------- the voice screen ---------- */
let VC = null;
function vcModal() {
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  VC = { rec: null, on: false, log: [] };
  modal(
    `<h3>🎤 ${vct("t")}</h3><p class="hint">${vct("hint")}</p>${Rec ? `<div class="btns"><button class="btn p vcbig" id="vcbtn" data-act="vcToggle">${vct("start")}</button></div><p class="vclive" id="vclive"></p>` : `<p class="hint">${vct("noRec")}</p>`}<label class="f w2"><span>${vct("box")}</span><input id="vcbox" type="text" autocomplete="off" placeholder="${lang === "ru" ? "стена 3 112 1/4" : "wall 3 112 1/4"}"></label><p class="hint">${vct("boxHint")}</p><div class="btns"><button class="btn p" data-act="vcBox">${vct("apply")}</button><button class="btn" data-act="closeModal">${t("done")}</button></div><div id="vclog"></div>`,
  );
  const bx = $("#vcbox");
  if (bx)
    bx.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        act("vcBox");
      }
    });
}
function vcLog(lines) {
  if (!VC) return;
  VC.log = lines.concat(VC.log).slice(0, 12);
  const el = $("#vclog");
  if (el)
    el.innerHTML = VC.log.length
      ? `<p class="hsec">${vct("log")}</p>` +
        VC.log.map((l) => `<div class="vcl">✓ ${esc(l)}</div>`).join("")
      : "";
}
function vcToggle() {
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Rec || !VC) return;
  const btn = $("#vcbtn"),
    live = $("#vclive");
  if (VC.on) {
    VC.on = false;
    try {
      VC.rec && VC.rec.stop();
    } catch (e) {}
    if (btn) btn.textContent = vct("start");
    return;
  }
  const r = new Rec();
  r.lang = lang === "ru" ? "ru-RU" : "en-US";
  r.interimResults = true;
  r.continuous = true;
  r.onresult = (e) => {
    let fin = "",
      tmp = "";
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const tx = e.results[i][0].transcript;
      if (e.results[i].isFinal) fin += tx + " ";
      else tmp += tx;
    }
    if (live) live.textContent = tmp || fin;
    if (fin.trim()) vcLog(vcApply(fin));
  };
  r.onend = () => {
    // keep listening until Stop (browsers end a session after a pause)
    if (VC && VC.on && !$("#modal").hidden)
      try {
        r.start();
      } catch (e) {}
    else if (btn) btn.textContent = vct("start");
  };
  r.onerror = () => {};
  VC.rec = r;
  VC.on = true;
  if (btn) btn.textContent = vct("stop");
  if (live) live.textContent = vct("listening");
  try {
    r.start();
  } catch (e) {}
}
{
  const a0 = act;
  act = function (a) {
    if (a === "vcModal") return vcModal();
    if (a === "vcToggle") return vcToggle();
    if (a === "vcBox") {
      const bx = $("#vcbox");
      if (!bx) return;
      const d = vcApply(bx.value);
      if (d.length) {
        vcLog(d);
        bx.value = "";
      }
      return;
    }
    return a0.apply(this, arguments);
  };
}
{
  const cm = closeModal;
  closeModal = function () {
    if (VC && VC.on) {
      VC.on = false;
      try {
        VC.rec && VC.rec.stop();
      } catch (e) {}
    }
    return cm.apply(this, arguments);
  };
}
/* plan sheet: next to "Redraw outline", and on a selected wall */
{
  const ps = planSheet;
  planSheet = function () {
    let h = ps.apply(this, arguments);
    if (typeof h !== "string") return h;
    const b = `<button class="btn" data-act="vcModal">🎤 ${vct("btn")}</button>`;
    if (h.includes('data-act="plDraw">✏️'))
      h = h.replace(
        /(<button class="btn" data-act="plDraw">✏️[^<]*<\/button>)/,
        `$1${b}`,
      );
    return h;
  };
}
