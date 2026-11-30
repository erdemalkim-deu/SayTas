/* Sayısal Tasarım — ortak slayt betiği: Karnaugh, Quine–McCluskey, devre çizimi, simülasyon */
/* Ortak ders temeli (yüksek kontrast, K tuşu): ~/.claude/ders-tasarim/, uygula.py assets/js/ortak.js'ye kopyalar */
(function () {
  var b = document.createElement("script");
  b.src = new URL("ortak.js", document.currentScript.src).href;
  document.head.appendChild(b);
})();
/* ===================== INTERFACE TEXT ===================== */
const TEXT = {
  stepFill: "Haritayı doldur",
  stepGroup: "1'leri grupla",
  stepDone: "Bitti",
  helpFill: "F = 1 olan her hücreye tıklayıp işaretleyin. Boş bırakılan hücreler 0 sayılır.",
  helpFillDc: "F = 1 olan hücrelere bir kez, önemsiz (don't care) hücrelere iki kez tıklayıp X yazın. Boş hücreler 0 sayılır.",
  helpGroup: "Bir grubun hücrelerini seçip grubu ekleyin. Tüm 1'ler kapsanana kadar tekrarlayın.",
  helpDone: "Çözüldü. Başka bir en sade gruplama deneyebilir ya da sonraki slayta geçebilirsiniz.",
  checkMap: "Haritayı kontrol et",
  addGroup: "Grup ekle",
  clearSel: "Seçimi temizle",
  checkGroups: "Çözümü kontrol et",
  reset: "Baştan başla",
  showSolution: "Çözümü göster",
  noGroups: "Henüz grup yok.",
  resultLabel: "Sadeleştirilmiş ifade",
  resultPending: "Gruplama doğru olduğunda burada görünür",
  mapWrong: n => `${n} hücre yanlış işaretli; kırmızı çerçeveyle gösterildi.`,
  mapOk: "Harita doğru. Şimdi 1'leri gruplayın.",
  selEmpty: "Önce hücre seçin.",
  selHasZero: "Bir grupta yalnızca 1 ve X bulunabilir.",
  selShape: "Bu geçerli bir grup değil. Gruplar 1, 2, 4 ya da 8 hücreli dikdörtgenlerdir; kenarlar karşı kenara bağlıdır.",
  selOnlyDc: "Yalnızca X'lerden oluşan bir grup hiçbir 1'i kapsamaz.",
  selDuplicate: "Bu grup zaten var.",
  notPrime: list => list.length > 1
    ? `${list.join(", ")} numaralı gruplar büyütülebilir. Büyük gruplar daha kısa terim verir.`
    : `${list[0]} numaralı grup büyütülebilir. Büyük gruplar daha kısa terim verir.`,
  uncovered: n => `${n} tane 1 henüz kapsanmadı (kırmızı altı çizili).`,
  redundant: list => list.length > 1
    ? `${list.join(", ")} numaralı gruplar aynı 1'leri kapsıyor; en az biri kaldırılabilir.`
    : `${list[0]} numaralı grup gereksiz: 1'leri zaten diğer gruplarca kapsanıyor.`,
  notMinimal: (k, l) => `Tüm 1'ler kapsandı, ama ${k} grup ve toplam ${l} değişkenle daha sade bir çözüm var.`,
  solved: "Doğru, bu en sade çarpımlar toplamı.",
  shown: "İşte en sade çözümlerden biri.",
  zero: "F'nin hiç 1'i yok; F = 0 ve gruplanacak bir şey yok.",
  newProblem: "Yeni soru",
  cellLabel: (m, v) => "minterm " + m + ", " + (v === "1" ? "bir" : v === "X" ? "önemsiz" : "sıfır"),
  removeGroup: i => i + ". grubu kaldır",
  badVars: "data-vars 2, 3 ya da 4 değişken içermeli.",
  // Quine–McCluskey
  qmNext: "Sonraki adım",
  qmAll: "Tüm adımları göster",
  qmRestart: "Baştan",
  qmCol: ["Mintermler", "İkililer", "Dörtlüler", "Sekizliler"],
  qmColN: k => k + "'lı gruplar",
  qmHead: ["1 sayısı", "Mintermler", "Desen", ""],
  qmChart: "Asal terim tablosu",
  qmSay: [
    "<b>Başlangıç.</b> Bu fonksiyonu Quine–McCluskey yöntemiyle çözmek için Sonraki adım'a basın.",
    "<b>1. adım.</b> Her minterm ve önemsiz terim (gri) ikili olarak yazılır ve içindeki 1 sayısına göre gruplanır.",
    "<b>Birleştirme.</b> Komşu gruplarda tam bir bitte farklı olan terimler, o bitin yerine tire konarak tek terimde birleşir. Birleşen terimler ✓ alır.",
    "<b>Asal terimler.</b> Daha fazla birleşemeyen terimler asal terimlerdir: P1, P2, …",
    "<b>Tablo.</b> Her asal terim bir satır, fonksiyonun her 1'i bir sütundur. Önemsiz terimler için sütun yoktur.",
    "<b>Temel asal terimler.</b> Tek X içeren bir sütun yalnızca o asal terimle kapsanabilir; bu terim cevapta mutlaka bulunur (daire içinde).",
    "<b>Sonuç.</b> Temel asal terimlere, kalan sütunları kapsayan en az sayıda asal terim eklenince en sade çarpımlar toplamı elde edilir."
  ],
  qmOnlyDc: "yalnız X",
  qmOnlyDcTitle: "Yalnızca önemsiz terimleri kapsıyor, gerekli değil",
  qmRowLabel: (pat, ms) => pat + ", mintermler " + ms,
  // Quine–McCluskey practice
  qpNextCol: "Sonraki sütun",
  qpNextStep: "Sonraki adım",
  qpShowPairs: "Eşleşmeleri göster",
  qpHelp: "Yalnızca tek bir bitte farklı olan iki terime tıklayarak onları birleştirin. Vurgulanan sütundaki tüm eşleşmeleri bulun, sonra Sonraki sütun'a basın. Önemsiz terimler gri italik gösterilir.",
  qpPending: "Son adımdan sonra burada görünür",
  qpEmptyNext: "Birleşen terimler burada görünür.",
  qpAdded: pat => `${pat} terimi oluştu.`,
  qpAlready: "Bu ikisini zaten birleştirdiniz.",
  qpDash: "Bunlar birleşemez: tireleri farklı yerlerde.",
  qpBits: "Bunlar birleşemez: birden fazla bitte farklılar.",
  qpFound: k => `Bu sütunda ${k} eşleşme bulundu.`,
  qpMissing: (k, t) => `${t} eşleşmeden ${k} tanesi eksik. Eşi bulunmamış terimler kırmızıyla gösterildi.`,
  qpColDone: k => `${k} eşleşmenin hepsi bulundu. Şimdi yeni sütundaki terimleri birleştirin.`,
  qpPrimes: "Artık birleşen terim yok. ✓ almayan terimler asal terimlerdir (P1, P2, …). Tablo için Sonraki adım'a basın.",
  qpShown: "Bu sütundaki tüm eşleşmeler bunlar. Devam etmek için Sonraki sütun'a basın."
};
/* ========================================================== */

const GRAY = { 1: [0, 1], 2: [0, 1, 3, 2] };
const GROUP_COLOURS = 6;

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
function tex(target, src, display) {
  if (window.katex) katex.render(src, target, { throwOnError: false, displayMode: !!display });
  else target.textContent = src;
}
const popcount = x => { let c = 0; while (x) { c += x & 1; x >>= 1; } return c; };
const nums = s => (s || "").split(",").map(x => x.trim()).filter(Boolean).map(Number);

/* ---------- Boolean algebra helpers ---------- */
// A cube (product term) is {mask, value}: minterm m is in the cube when (m & mask) === value.
function cubeOf(set, n) {
  const full = (1 << n) - 1;
  let and = full, or = 0;
  set.forEach(m => { and &= m; or |= m; });
  const mask = ~(and ^ or) & full;
  const value = and & mask;
  const ok = set.size === (1 << (n - popcount(mask)));
  return ok ? { mask, value } : null;
}
function members(c, n) {
  const out = [];
  for (let m = 0; m < (1 << n); m++) if ((m & c.mask) === c.value) out.push(m);
  return out;
}
function termTex(c, vars) {
  const n = vars.length;
  if (c.mask === 0) return "1";
  const lits = [];
  for (let i = 0; i < n; i++) {
    const bit = 1 << (n - 1 - i);
    if (c.mask & bit) lits.push((c.value & bit) ? vars[i] : "\\overline{" + vars[i] + "}");
  }
  // a thin space next to every complemented literal, so two bars never merge into one
  return lits.reduce((s, l, i) => s + (i && (l.startsWith("\\") || lits[i - 1].startsWith("\\")) ? "\\," : "") + l, "");
}
function isImplicant(c, n, allowed) { return members(c, n).every(m => allowed.has(m)); }
function isPrime(c, n, allowed) {
  for (let b = 0; b < n; b++) {
    const bit = 1 << b;
    if (c.mask & bit) {
      const bigger = { mask: c.mask & ~bit, value: c.value & ~bit };
      if (isImplicant(bigger, n, allowed)) return false;
    }
  }
  return true;
}
// All prime implicants that cover at least one 1, and the minimal covers' size.
function minimalCover(n, on, dc) {
  const allowed = new Set([...on, ...dc]);
  const full = (1 << n) - 1;
  const primes = [];
  for (let mask = 0; mask <= full; mask++) {
    for (let value = 0; value <= full; value++) {
      if (value & ~mask) continue;
      const c = { mask, value };
      if (!isImplicant(c, n, allowed) || !isPrime(c, n, allowed)) continue;
      if (members(c, n).some(m => on.has(m))) primes.push(c);
    }
  }
  const onList = [...on];
  let best = null;
  function search(start, chosen, k) {
    if (chosen.length === k) {
      const covered = new Set(chosen.flatMap(c => members(c, n)));
      if (onList.every(m => covered.has(m))) {
        const lits = chosen.reduce((a, c) => a + popcount(c.mask), 0);
        if (!best || lits < best.lits) best = { cover: chosen.slice(), lits };
      }
      return;
    }
    for (let i = start; i < primes.length; i++) {
      chosen.push(primes[i]);
      search(i + 1, chosen, k);
      chosen.pop();
    }
  }
  for (let k = 1; k <= primes.length && !best; k++) search(0, [], k);
  return best ? { count: best.cover.length, lits: best.lits, cover: best.cover } : { count: 0, lits: 0, cover: [] };
}

/* ---------- Keyboard: keep keys inside the map ---------- */
function keepTouch(box) {
  box.addEventListener("touchstart", e => e.stopPropagation(), { passive: true });
  box.addEventListener("touchmove", e => e.stopPropagation(), { passive: true });
}
function keepKeys(box, onArrow) {
  keepTouch(box);
  box.addEventListener("keydown", e => {
    if (!e.target.closest(".km-cell, button")) return;
    if (e.key === "Escape") {
      e.preventDefault();
      document.activeElement.blur();
      e.stopPropagation();
      return;
    }
    if (e.target.closest(".km-cell")) {
      if (e.key.startsWith("Arrow")) { e.preventDefault(); onArrow(e.target, e.key); }
      e.stopPropagation();
    } else if (e.key === " " || e.key === "Enter") {
      e.stopPropagation();
    }
  });
}

/* ===================== ONE EXERCISE ===================== */
function setupKmap(host, opts = {}) {
  const vars = host.dataset.vars.split(",").map(v => v.trim());
  const n = vars.length;
  if (n < 2 || n > 4) { host.textContent = TEXT.badVars; return; }
  const on = new Set(nums(host.dataset.minterms));
  const dc = new Set(nums(host.dataset.dontcares));
  const allowed = new Set([...on, ...dc]);
  const showIdx = host.dataset.indices !== "false";
  const allowReveal = host.dataset.solution !== "false";
  const rowBits = Math.floor(n / 2), colBits = n - rowBits;
  const rowCodes = GRAY[rowBits], colCodes = GRAY[colBits];
  const R = rowCodes.length, C = colCodes.length;
  const best = minimalCover(n, on, dc);

  // state
  const fill = new Map();          // minterm -> "1" | "X"
  let phase = "fill";              // fill | group | done
  let selection = new Set();
  let groups = [];                 // {cube, set:Set, colour}
  let nextColour = 0;

  host.className = "km";
  const left = el("div", "km-left");
  const panel = el("div", "km-panel");
  const result = el("div", "km-result");
  host.append(left, panel, result);

  // function statement
  const func = el("div", "km-func");
  let fsrc = (opts.name || "F") + "(" + vars.join(",") + ") = \\textstyle\\sum m(" + [...on].sort((a, b) => a - b).join(",") + ")";
  if (dc.size) fsrc += " + \\textstyle\\sum d(" + [...dc].sort((a, b) => a - b).join(",") + ")";
  tex(func, fsrc);
  left.append(func);

  // map grid
  const map = el("div", "km-map");
  map.style.gridTemplateColumns = `calc(var(--cell) * 0.9) repeat(${C}, var(--cell))`;
  const corner = el("div", "km-corner");
  corner.append(el("span", "rv", vars.slice(0, rowBits).map(uni).join("")), el("span", "cv", vars.slice(rowBits).map(uni).join("")));
  map.append(corner);
  colCodes.forEach(c => map.append(el("div", "km-hdr col", c.toString(2).padStart(colBits, "0"))));
  const cells = [];                // cells[r][c]
  const cellOf = new Map();        // minterm -> {btn, r, c}
  rowCodes.forEach((rc, r) => {
    map.append(el("div", "km-hdr row", rc.toString(2).padStart(rowBits, "0")));
    cells[r] = [];
    colCodes.forEach((cc, c) => {
      const m = (rc << colBits) | cc;
      const b = el("button", "km-cell");
      b.type = "button";
      b.dataset.m = m;
      if (showIdx) b.append(el("span", "idx", m));
      b.append(el("span", "val"));
      b.addEventListener("click", () => onCell(m));
      map.append(b);
      cells[r][c] = b;
      cellOf.set(m, { btn: b, r, c });
    });
  });
  left.append(map);

  // panel
  const steps = el("ol", "steps");
  const stepEls = [TEXT.stepFill, TEXT.stepGroup, TEXT.stepDone].map((t, i) => {
    const li = el("li");
    li.append(el("span", "n", i + 1), document.createTextNode(t));
    steps.append(li);
    return li;
  });
  const help = el("p", "km-help");
  const bar = el("div", "km-bar");
  const groupList = el("ul", "groups");
  const msg = el("p", "msg");
  msg.setAttribute("aria-live", "polite");
  const links = el("div", "km-links");
  const resetBtn = el("button", "link", TEXT.reset);
  if (opts.onNew) {
    const newBtn = el("button", "btn", TEXT.newProblem);
    newBtn.addEventListener("click", opts.onNew);
    links.append(newBtn);
    links.style.alignItems = "center";
  }
  links.append(resetBtn);
  let solBtn = null;
  if (allowReveal) { solBtn = el("button", "link", TEXT.showSolution); links.append(solBtn); }
  panel.append(steps, help, bar, groupList, msg, links);
  if (opts.tohum) TOHUM.arac(panel, opts.tohum);        // rastgele alıştırmada soru kodu

  const btnCheckMap = el("button", "btn primary", TEXT.checkMap);
  const btnAdd = el("button", "btn primary", TEXT.addGroup);
  const btnClear = el("button", "btn", TEXT.clearSel);
  const btnCheck = el("button", "btn", TEXT.checkGroups);

  // result line
  result.append(el("span", "lbl", TEXT.resultLabel));
  const expr = el("span", "expr");
  result.append(expr);

  /* ----- rendering ----- */
  function say(text, kind) { msg.textContent = text || ""; msg.className = "msg" + (kind ? " " + kind : ""); }

  function renderPhase() {
    host.classList.toggle("locked", phase === "done");
    host.classList.toggle("grouping", phase === "group");
    stepEls.forEach((li, i) => {
      const idx = { fill: 0, group: 1, done: 2 }[phase];
      li.className = i < idx ? "done" : i === idx ? "now" : "";
    });
    bar.replaceChildren();
    if (phase === "fill") {
      help.textContent = dc.size ? TEXT.helpFillDc : TEXT.helpFill;
      bar.append(btnCheckMap);
    } else if (phase === "group") {
      help.textContent = TEXT.helpGroup;
      bar.append(btnAdd, btnClear, btnCheck);
    } else {
      help.textContent = TEXT.helpDone;
    }
    groupList.style.display = phase === "fill" ? "none" : "";
    renderGroups();
    renderSelection();
    btnAdd.disabled = selection.size === 0;
    btnClear.disabled = selection.size === 0;
    btnCheck.disabled = groups.length === 0;
  }

  function renderCells() {
    cellOf.forEach(({ btn }, m) => {
      const v = fill.get(m) || "";
      btn.querySelector(".val").textContent = v;
      btn.classList.toggle("dc", v === "X");
      btn.setAttribute("aria-label", TEXT.cellLabel(m, v));
    });
  }

  function renderSelection() {
    cellOf.forEach(({ btn }, m) => btn.classList.toggle("sel", selection.has(m)));
  }

  function renderGroups() {
    // list
    groupList.replaceChildren();
    if (!groups.length && phase !== "fill") groupList.append(el("p", "groups-empty", TEXT.noGroups));
    groups.forEach((g, i) => {
      const li = el("li");
      li.style.setProperty("--gc", `var(--g${g.colour})`);
      const t = el("span", "t");
      tex(t, termTex(g.cube, vars));
      const cs = el("span", "cells", "m(" + [...g.set].sort((a, b) => a - b).join(",") + ")");
      li.append(el("span", null, (i + 1) + "."), t, cs);
      if (phase !== "done") {
        const x = el("button", null, "×");
        x.title = TEXT.removeGroup(i + 1);
        x.addEventListener("click", () => { groups.splice(i, 1); clearMarks(); say(""); renderPhase(); });
        li.append(x);
      }
      groupList.append(li);
    });
    // loops on the map
    map.querySelectorAll(".ring").forEach(r => r.remove());
    groups.forEach((g, gi) => {
      const rowsUsed = new Set(), colsUsed = new Set();
      g.set.forEach(m => { const p = cellOf.get(m); rowsUsed.add(p.r); colsUsed.add(p.c); });
      const fullRows = rowsUsed.size === R, fullCols = colsUsed.size === C;
      const inset = 3 + (gi % 4) * 6;            // iç içe halkalar (kalın halkalar üst üste binmesin)
      g.set.forEach(m => {
        const { btn, r, c } = cellOf.get(m);
        const has = (rr, cc) => g.set.has(+cells[rr][cc].dataset.m);
        // a side is open when the group continues there (inside the grid, or wrapping past the edge)
        const openL = c > 0 ? has(r, c - 1) : (!fullCols && has(r, C - 1));
        const openR = c < C - 1 ? has(r, c + 1) : (!fullCols && has(r, 0));
        const openT = r > 0 ? has(r - 1, c) : (!fullRows && has(R - 1, c));
        const openB = r < R - 1 ? has(r + 1, c) : (!fullRows && has(0, c));
        const ring = el("span", "ring");
        ring.style.setProperty("--gc", `var(--g${g.colour})`);
        const w = "var(--halka, 3px)";            // kalınlık ders.css'teki --halka ile ayarlanır
        ring.style.top = openT ? "-1px" : inset + "px";
        ring.style.bottom = openB ? "-1px" : inset + "px";
        ring.style.left = openL ? "-1px" : inset + "px";
        ring.style.right = openR ? "-1px" : inset + "px";
        ring.style.borderTopWidth = openT ? "0" : w;
        ring.style.borderBottomWidth = openB ? "0" : w;
        ring.style.borderLeftWidth = openL ? "0" : w;
        ring.style.borderRightWidth = openR ? "0" : w;
        const rad = "0.9em";
        ring.style.borderTopLeftRadius = !openT && !openL ? rad : "0";
        ring.style.borderTopRightRadius = !openT && !openR ? rad : "0";
        ring.style.borderBottomLeftRadius = !openB && !openL ? rad : "0";
        ring.style.borderBottomRightRadius = !openB && !openR ? rad : "0";
        btn.append(ring);
      });
    });
  }

  function renderResult(cover) {
    if (cover) {
      result.classList.add("solved");
      const src = (opts.name || "F") + " = " + (cover.length ? cover.map(c => termTex(c, vars)).join(" + ") : "0");
      tex(expr, src);
    } else {
      result.classList.remove("solved");
      expr.textContent = TEXT.resultPending;
    }
  }

  function clearMarks() {
    cellOf.forEach(({ btn }) => btn.classList.remove("wrong", "miss"));
  }

  /* ----- actions ----- */
  function onCell(m) {
    if (phase === "fill") {
      const v = fill.get(m) || "";
      const next = v === "" ? "1" : (v === "1" && dc.size ? "X" : "");
      if (next) fill.set(m, next); else fill.delete(m);
      cellOf.get(m).btn.classList.remove("wrong");
      say("");
      renderCells();
    } else if (phase === "group") {
      if (selection.has(m)) selection.delete(m); else selection.add(m);
      say("");
      renderPhase();
    }
  }

  btnCheckMap.addEventListener("click", () => {
    clearMarks();
    let wrong = 0;
    cellOf.forEach(({ btn }, m) => {
      const want = on.has(m) ? "1" : dc.has(m) ? "X" : "";
      if ((fill.get(m) || "") !== want) { btn.classList.add("wrong"); wrong++; }
    });
    if (wrong) { say(TEXT.mapWrong(wrong), "err"); return; }
    if (on.size === 0) {
      phase = "done";
      say(TEXT.zero, "ok");
      renderResult([]);
    } else {
      phase = "group";
      say(TEXT.mapOk, "ok");
    }
    renderPhase();
  });

  btnClear.addEventListener("click", () => { selection.clear(); say(""); renderPhase(); });

  btnAdd.addEventListener("click", () => {
    if (!selection.size) { say(TEXT.selEmpty, "err"); return; }
    if ([...selection].some(m => !allowed.has(m))) { say(TEXT.selHasZero, "err"); return; }
    const cube = cubeOf(selection, n);
    if (!cube) { say(TEXT.selShape, "err"); return; }
    if (![...selection].some(m => on.has(m))) { say(TEXT.selOnlyDc, "err"); return; }
    if (groups.some(g => g.cube.mask === cube.mask && g.cube.value === cube.value)) { say(TEXT.selDuplicate, "err"); return; }
    groups.push({ cube, set: new Set(selection), colour: nextColour++ % GROUP_COLOURS });
    selection.clear();
    clearMarks();
    say("");
    renderPhase();
  });

  btnCheck.addEventListener("click", () => {
    clearMarks();
    const problems = [];
    const notPrime = groups.map((g, i) => isPrime(g.cube, n, allowed) ? null : i + 1).filter(Boolean);
    if (notPrime.length) problems.push(TEXT.notPrime(notPrime));

    const covered = new Set(groups.flatMap(g => [...g.set]));
    const missing = [...on].filter(m => !covered.has(m));
    missing.forEach(m => cellOf.get(m).btn.classList.add("miss"));
    if (missing.length) problems.push(TEXT.uncovered(missing.length));

    const redundant = groups.map((g, i) => {
      const others = new Set(groups.filter((_, j) => j !== i).flatMap(h => [...h.set]));
      return [...g.set].filter(m => on.has(m)).every(m => others.has(m)) ? i + 1 : null;
    }).filter(Boolean);
    if (!missing.length && redundant.length) problems.push(TEXT.redundant(redundant));

    if (problems.length) { say(problems.join(" "), "err"); return; }

    const lits = groups.reduce((a, g) => a + popcount(g.cube.mask), 0);
    if (groups.length > best.count || lits > best.lits) {
      say(TEXT.notMinimal(best.count, best.lits), "info");
      return;
    }
    phase = "done";
    say(TEXT.solved, "ok");
    renderResult(groups.map(g => g.cube));
    renderPhase();
    if (opts.onSolved) opts.onSolved();
  });

  resetBtn.addEventListener("click", () => {
    fill.clear(); selection.clear(); groups = []; nextColour = 0; phase = "fill";
    clearMarks(); say(""); renderCells(); renderResult(null); renderPhase();
  });

  if (solBtn) solBtn.addEventListener("click", () => {
    fill.clear();
    on.forEach(m => fill.set(m, "1"));
    dc.forEach(m => fill.set(m, "X"));
    selection.clear(); nextColour = 0;
    groups = best.cover.map(cube => ({ cube, set: new Set(members(cube, n)), colour: nextColour++ % GROUP_COLOURS }));
    phase = "done";
    clearMarks();
    say(on.size ? TEXT.shown : TEXT.zero, "info");
    renderCells();
    renderResult(best.cover);
    renderPhase();
    if (opts.onSolved) opts.onSolved();
  });

  // arrow keys move between cells
  keepKeys(host, (btn, key) => {
    const { r, c } = cellOf.get(+btn.dataset.m);
    const d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[key];
    cells[(r + d[0] + R) % R][(c + d[1] + C) % C].focus();
  });

  renderCells();
  renderResult(null);
  renderPhase();
}

/* ===================== RANDOM PROBLEMS ===================== */
// Picks a function with 2–4 groups in its minimal cover; about half the time it has don't cares.
function randomProblem(varCounts, limits = {}) {
  const names = ["A", "B", "C", "D"];
  for (let tries = 0; tries < 500; tries++) {
    const n = varCounts[Math.floor(Math.random() * varCounts.length)];
    const N = 1 << n;
    const useDc = Math.random() < 0.5;
    const on = new Set(), dc = new Set();
    for (let m = 0; m < N; m++) {
      const r = Math.random();
      if (r < 0.42) on.add(m);
      else if (useDc && r < 0.42 + 0.14) dc.add(m);
    }
    if (on.size < 3 || on.size + dc.size > N - 2) continue;
    if (useDc && dc.size === 0) continue;
    const best = minimalCover(n, on, dc);
    if (best.count < 2 || best.count > 4) continue;
    if (limits.maxTerms && on.size + dc.size > limits.maxTerms) continue;
    if (limits.needPairs && qmTabulate(n, on, dc).columns.length < 2) continue;
    return { vars: names.slice(0, n), on, dc };
  }
  return { vars: ["A", "B", "C"], on: new Set([0, 2, 4, 5, 6]), dc: new Set() };
}

let currentRandom = null;                       // shared with the Quine–McCluskey slide
const randomListeners = [];

function setupRandom(host) {
  const counts = nums(host.dataset.random || "3,4").filter(k => k >= 2 && k <= 4);
  const tur = host.dataset.tur || "kmap", surum = +(host.dataset.surum || 1);
  function fresh(t) {
    const tohum = typeof t === "number" ? t : TOHUM.yeni();
    const pr = TOHUM.ile(tohum, () => randomProblem(counts.length ? counts : [3, 4]));
    currentRandom = pr;
    const box = el("div", "kmap");
    box.dataset.vars = pr.vars.join(",");
    box.dataset.minterms = [...pr.on].join(",");
    if (pr.dc.size) box.dataset.dontcares = [...pr.dc].join(",");
    if (host.dataset.indices) box.dataset.indices = host.dataset.indices;
    if (host.dataset.solution) box.dataset.solution = host.dataset.solution;
    host.replaceChildren(box);
    setupKmap(box, { onNew: () => fresh(), tohum: { tur, surum, tohum, yenile: fresh } });
    randomListeners.forEach(f => f(pr));
  }
  host.style.display = "contents";
  fresh(TOHUM.url(tur) || undefined);
}

/* ===================== QUINE–McCLUSKEY ===================== */
function patternOf(c, n) {
  let s = "";
  for (let i = n - 1; i >= 0; i--) {
    const bit = 1 << i;
    s += (c.mask & bit) ? ((c.value & bit) ? "1" : "0") : "-";
  }
  return s;
}

function qmTabulate(n, on, dc) {
  const full = (1 << n) - 1;
  const byOnes = (a, b) => popcount(a.value) - popcount(b.value) || a.ms[0] - b.ms[0];
  let col = [...new Set([...on, ...dc])].sort((a, b) => a - b)
    .map(m => ({ mask: full, value: m, ms: [m], used: false }));
  col.sort(byOnes);
  const columns = [col];
  while (true) {
    const next = [], seen = new Map();
    for (let i = 0; i < col.length; i++) {
      for (let j = i + 1; j < col.length; j++) {
        const a = col[i], b = col[j];
        if (a.mask !== b.mask) continue;
        const d = a.value ^ b.value;
        if (popcount(d) !== 1 || Math.abs(popcount(a.value) - popcount(b.value)) !== 1) continue;
        a.used = b.used = true;
        const c = { mask: a.mask & ~d, value: a.value & ~d };
        const key = c.mask + ":" + c.value;
        if (!seen.has(key)) {
          c.ms = [...new Set([...a.ms, ...b.ms])].sort((x, y) => x - y);
          c.used = false;
          seen.set(key, c);
          next.push(c);
        }
      }
    }
    if (!next.length) break;
    next.sort(byOnes);
    columns.push(next);
    col = next;
  }
  const primes = columns.flat().filter(c => !c.used);
  // only primes that cover a 1 get a label; primes made only of don't cares are left out of the chart
  let k = 0;
  primes.forEach(p => { p.useful = p.ms.some(m => on.has(m)); p.label = p.useful ? "P" + (++k) : TEXT.qmOnlyDc; });
  return { columns, primes };
}

function setupQM(host) {
  const fixed = host.dataset.minterms != null;
  host.className = "qm";
  keepTouch(host);

  function build(vars, on, dc) {
    const n = vars.length;
    const { columns, primes } = qmTabulate(n, on, dc);
    const best = minimalCover(n, on, dc);
    const onList = [...on].sort((a, b) => a - b);
    const chartRows = primes.filter(p => p.useful);
    const essential = new Set();
    const essCell = new Set();
    onList.forEach(m => {
      const rows = chartRows.filter(p => p.ms.includes(m));
      if (rows.length === 1) { essential.add(rows[0]); essCell.add(rows[0].label + ":" + m); }
    });
    const chosen = new Set(chartRows.filter(p => best.cover.some(c => c.mask === p.mask && c.value === p.value)));

    // steps: 0 start, 1 first column, 2.. one per further column, then primes, chart, essentials, result
    const C = columns.length;
    const S_PRIMES = C + 1, S_CHART = C + 2, S_ESS = C + 3, S_RESULT = C + 4;
    let step = 0;

    host.replaceChildren();
    const top = el("div", "qm-top");
    const func = el("div", "km-func");
    let fsrc = "F(" + vars.join(",") + ") = \\textstyle\\sum m(" + onList.join(",") + ")";
    if (dc.size) fsrc += " + \\textstyle\\sum d(" + [...dc].sort((a, b) => a - b).join(",") + ")";
    tex(func, fsrc);
    const bar = el("div", "km-bar");
    const bNext = el("button", "btn primary", TEXT.qmNext);
    const bAll = el("button", "btn", TEXT.qmAll);
    const bRestart = el("button", "link", TEXT.qmRestart);
    bar.append(bNext, bAll, bRestart);
    top.append(func, bar);
    const say = el("p", "qm-say");
    say.setAttribute("aria-live", "polite");
    const stage = el("div", "qm-stage");
    const result = el("div", "km-result");
    result.append(el("span", "lbl", TEXT.resultLabel));
    const expr = el("span", "expr");
    result.append(expr);
    host.append(top, say, stage, result);

    // implicant columns
    columns.forEach((col, ci) => {
      const box = el("div", "qm-col");
      box.dataset.step = ci + 1;
      box.append(el("h3", null, TEXT.qmCol[ci] || TEXT.qmColN(1 << ci)));
      const t = el("table");
      const hr = el("tr");
      TEXT.qmHead.forEach(h => hr.append(el("th", null, h)));
      t.append(hr);
      let lastOnes = -1;
      col.forEach(c => {
        const tr = el("tr");
        const ones = popcount(c.value);
        if (ones !== lastOnes && lastOnes !== -1) tr.className = "gstart";
        const onesTd = el("td", "ones", ones !== lastOnes ? ones : "");
        lastOnes = ones;
        const msTd = el("td");
        c.ms.forEach((m, k) => {
          if (k) msTd.append(document.createTextNode(","));
          msTd.append(el("span", dc.has(m) ? "dcm" : null, m));
        });
        const mark = el("td", "mark");
        if (c.used) { mark.textContent = "✓"; mark.classList.add("used"); mark.dataset.step = ci + 2; }
        else {
          mark.textContent = c.label; mark.classList.add("prime"); mark.dataset.step = S_PRIMES;
          if (!c.useful) { tr.classList.add("dconly"); mark.classList.remove("prime"); mark.title = TEXT.qmOnlyDcTitle; }
        }
        tr.append(onesTd, msTd, el("td", null, patternOf(c, n)), mark);
        t.append(tr);
      });
      box.append(t);
      stage.append(box);
    });

    // prime implicant chart
    const chart = el("div", "qm-chart");
    chart.dataset.step = S_CHART;
    chart.append(el("h3", null, TEXT.qmChart));
    const ct = el("table");
    const hr = el("tr");
    hr.append(el("th"), el("th"));
    onList.forEach(m => hr.append(el("th", "mt", m)));
    ct.append(hr);
    const rowEls = new Map();
    chartRows.forEach(p => {
      const tr = el("tr");
      const term = el("td", "term");
      tex(term, termTex(p, vars));
      tr.append(el("td", null, p.label), term);
      onList.forEach(m => {
        const td = el("td", "x", p.ms.includes(m) ? "X" : "");
        if (essCell.has(p.label + ":" + m)) td.dataset.ess = "1";
        tr.append(td);
      });
      ct.append(tr);
      rowEls.set(p, tr);
    });
    chart.append(ct);
    stage.append(chart);

    function render() {
      host.querySelectorAll("[data-step]").forEach(e => {
        const later = +e.dataset.step > step;
        e.classList.toggle("later", later);
      });
      const idx = step === 0 ? 0 : step === 1 ? 1 : step <= C ? 2 : step === S_PRIMES ? 3
                : step === S_CHART ? 4 : step === S_ESS ? 5 : 6;
      say.innerHTML = TEXT.qmSay[idx];
      chartRows.forEach(p => {
        const tr = rowEls.get(p);
        tr.classList.toggle("essential", step >= S_ESS && essential.has(p));
        tr.classList.toggle("chosen", step >= S_RESULT && chosen.has(p));
        tr.querySelectorAll("td[data-ess]").forEach(td => td.classList.toggle("ess", step >= S_ESS));
      });
      if (step >= S_RESULT) {
        result.classList.add("solved");
        const terms = chartRows.filter(p => chosen.has(p));
        tex(expr, "F = " + (terms.length ? terms.map(p => termTex(p, vars)).join(" + ") : "0"));
      } else {
        result.classList.remove("solved");
        expr.textContent = TEXT.resultPending;
      }
      bNext.disabled = bAll.disabled = step >= S_RESULT;
      // keep the newest part in view
      const newest = [...host.querySelectorAll("[data-step]")].filter(e => +e.dataset.step === step && e.matches(".qm-col, .qm-chart"))[0];
      if (newest) newest.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
    bNext.addEventListener("click", () => { step++; render(); });
    bAll.addEventListener("click", () => { step = S_RESULT; render(); });
    bRestart.addEventListener("click", () => { step = 0; render(); });
    render();
  }

  if (fixed) {
    build(host.dataset.vars.split(",").map(v => v.trim()), new Set(nums(host.dataset.minterms)), new Set(nums(host.dataset.dontcares)));
  } else {
    // follows the random practice slide
    const show = pr => build(pr.vars, pr.on, pr.dc);
    randomListeners.push(show);
    if (currentRandom) show(currentRandom);
  }
}

/* ===================== QUINE–McCLUSKEY PRACTICE ===================== */
function combineTerms(a, b) {
  if (a.mask !== b.mask) return { why: "dash" };
  const d = a.value ^ b.value;
  if (popcount(d) !== 1) return { why: "bits" };
  return { term: { mask: a.mask & ~d, value: a.value & ~d, ms: [...new Set([...a.ms, ...b.ms])].sort((x, y) => x - y) } };
}
const byOnes = (a, b) => popcount(a.value) - popcount(b.value) || a.ms[0] - b.ms[0];
const termKey = t => t.mask + ":" + t.value;

function setupQMPractice(host) {
  const counts = nums(host.dataset.random || "3,4").filter(k => k >= 2 && k <= 4);
  const maxTerms = +(host.dataset.maxTerms || 10);
  const allowShow = host.dataset.solution !== "false";
  host.classList.add("qm");
  keepTouch(host);
  // Enter/Space pick a row; Esc leaves; keys never reach reveal.js while inside
  host.addEventListener("keydown", e => {
    const row = e.target.closest("tr.pickable");
    if (e.key === "Escape") { document.activeElement.blur(); e.stopPropagation(); return; }
    if (row && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); row.click(); }
    if (row || e.target.closest("button")) e.stopPropagation();
  });

  let S;   // state of the current problem
  const tur = host.dataset.tur || "qm", surum = +(host.dataset.surum || 1);
  let tohum;

  function fresh(t) {
    tohum = typeof t === "number" ? t : TOHUM.yeni();
    const pr = TOHUM.ile(tohum, () => randomProblem(counts.length ? counts : [3, 4], { maxTerms, needPairs: true }));
    const n = pr.vars.length, full = (1 << n) - 1;
    const first = [...new Set([...pr.on, ...pr.dc])].map(m => ({ mask: full, value: m, ms: [m] })).sort(byOnes);
    S = {
      vars: pr.vars, n, on: pr.on, dc: pr.dc,
      cols: [first],          // completed columns + the active one
      used: [],               // per completed column: Set of row indices that were combined
      found: new Map(),       // active column: "i,j" -> combined term
      pick: null,             // selected row index in the active column
      missing: new Set(),
      phase: "pair",          // pair | primes | chart | ess | result
      primes: null,
      best: minimalCover(n, pr.on, pr.dc)
    };
    buildShell();
    say(TEXT.qpHelp, "info");
    render();
  }

  // ----- static parts -----
  let func, bMain, bNew, bReset, bShow, msgEl, stage, result, expr;
  function buildShell() {
    host.replaceChildren();
    const top = el("div", "qm-top");
    func = el("div", "km-func");
    let fsrc = "F(" + S.vars.join(",") + ") = \\textstyle\\sum m(" + [...S.on].sort((a, b) => a - b).join(",") + ")";
    if (S.dc.size) fsrc += " + \\textstyle\\sum d(" + [...S.dc].sort((a, b) => a - b).join(",") + ")";
    tex(func, fsrc);
    const bar = el("div", "km-bar");
    bMain = el("button", "btn primary", TEXT.qpNextCol);
    bNew = el("button", "btn", TEXT.newProblem);
    bar.append(bMain, bNew);
    const links = el("div", "km-links");
    bReset = el("button", "link", TEXT.reset);
    links.append(bReset);
    if (allowShow) { bShow = el("button", "link", TEXT.qpShowPairs); links.append(bShow); }
    top.append(func, bar, links);
    TOHUM.arac(top, { tur, surum, tohum, yenile: fresh });
    msgEl = el("p", "msg");
    msgEl.setAttribute("aria-live", "polite");
    stage = el("div", "qm-stage");
    result = el("div", "km-result");
    result.append(el("span", "lbl", TEXT.resultLabel));
    expr = el("span", "expr", TEXT.qpPending);
    result.append(expr);
    host.append(top, msgEl, stage, result);

    bMain.addEventListener("click", onMain);
    bNew.addEventListener("click", () => fresh());
    bReset.addEventListener("click", () => {
      S.cols = [S.cols[0]]; S.used = []; S.found = new Map(); S.pick = null; S.missing = new Set();
      S.phase = "pair"; S.primes = null;
      say(TEXT.qpHelp, "info"); render();
    });
    if (bShow) bShow.addEventListener("click", () => {
      if (S.phase !== "pair") return;
      validPairs().forEach(p => S.found.set(p.key, p.term));
      S.pick = null; S.missing = new Set();
      say(TEXT.qpShown, "info"); render();
    });
  }

  function say(text, kind) { msgEl.textContent = text || ""; msgEl.className = "msg" + (kind ? " " + kind : ""); }

  const active = () => S.cols[S.cols.length - 1];
  function validPairs() {
    const col = active(), out = [];
    for (let i = 0; i < col.length; i++)
      for (let j = i + 1; j < col.length; j++) {
        const r = combineTerms(col[i], col[j]);
        if (r.term) out.push({ i, j, key: i + "," + j, term: r.term });
      }
    return out;
  }
  function nextColumn() {
    const seen = new Map();
    S.found.forEach(t => { if (!seen.has(termKey(t))) seen.set(termKey(t), t); });
    return [...seen.values()].sort(byOnes);
  }

  // ----- student picks a row in the active column -----
  function onPick(i) {
    if (S.phase !== "pair") return;
    S.missing = new Set();
    if (S.pick === null) { S.pick = i; say(""); render(i); return; }
    if (S.pick === i) { S.pick = null; say(""); render(i); return; }
    const a = Math.min(S.pick, i), b = Math.max(S.pick, i);
    const key = a + "," + b;
    const col = active();
    const r = combineTerms(col[a], col[b]);
    S.pick = null;
    if (!r.term) say(r.why === "dash" ? TEXT.qpDash : TEXT.qpBits, "err");
    else if (S.found.has(key)) say(TEXT.qpAlready, "info");
    else {
      S.found.set(key, r.term);
      say(TEXT.qpAdded(patternOf(r.term, S.n)) + " " + TEXT.qpFound(S.found.size), "ok");
    }
    render(i);
  }

  // ----- Next column / Next step -----
  function onMain() {
    if (S.phase === "pair") {
      const all = validPairs();
      const missing = all.filter(p => !S.found.has(p.key));
      if (missing.length) {
        S.missing = new Set(missing.flatMap(p => [p.i, p.j]));
        S.pick = null;
        say(TEXT.qpMissing(missing.length, all.length), "err");
        render();
        return;
      }
      const usedRows = new Set(all.flatMap(p => [p.i, p.j]));
      S.used.push(usedRows);
      const next = nextColumn();
      S.found = new Map(); S.pick = null; S.missing = new Set();
      if (next.length) {
        S.cols.push(next);
        say(TEXT.qpColDone(all.length), "ok");
      } else {
        // last column: nothing combined, every row is prime
        S.phase = "primes";
        labelPrimes();
        say(TEXT.qpPrimes, "info");
      }
      render();
      return;
    }
    S.phase = { primes: "chart", chart: "ess", ess: "result" }[S.phase] || S.phase;
    say(S.phase === "chart" ? strip(TEXT.qmSay[4]) : S.phase === "ess" ? strip(TEXT.qmSay[5]) : strip(TEXT.qmSay[6]), "info");
    render();
  }
  const strip = h => h.replace(/<[^>]+>/g, "");

  function labelPrimes() {
    const primes = [];
    S.cols.forEach((col, ci) => col.forEach((t, ri) => { if (!(S.used[ci] && S.used[ci].has(ri))) primes.push(t); }));
    let k = 0;
    primes.forEach(p => { p.useful = p.ms.some(m => S.on.has(m)); p.label = p.useful ? "P" + (++k) : TEXT.qmOnlyDc; });
    S.primes = primes;
  }

  // ----- drawing -----
  function colTable(col, ci, mode) {
    // mode: "done" | "active" | "building"
    const box = el("div", "qm-col" + (mode === "active" ? " active" : mode === "building" ? " building" : ""));
    box.append(el("h3", null, TEXT.qmCol[ci] || TEXT.qmColN(1 << ci)));
    const t = el("table");
    const hr = el("tr");
    TEXT.qmHead.forEach(h => hr.append(el("th", null, h)));
    t.append(hr);
    if (!col.length) {
      const tr = el("tr", "empty");
      const td = el("td", null, TEXT.qpEmptyNext);
      td.colSpan = 4;
      tr.append(td);
      t.append(tr);
    }
    const pairedNow = new Set();
    if (mode === "active") S.found.forEach((_, key) => key.split(",").forEach(x => pairedNow.add(+x)));
    let last = -1;
    col.forEach((c, ri) => {
      const tr = el("tr");
      const ones = popcount(c.value);
      if (ones !== last && last !== -1) tr.classList.add("gstart");
      const onesTd = el("td", "ones", ones !== last ? ones : "");
      last = ones;
      const msTd = el("td");
      c.ms.forEach((m, k) => {
        if (k) msTd.append(document.createTextNode(","));
        msTd.append(el("span", S.dc.has(m) ? "dcm" : null, m));
      });
      const mark = el("td", "mark");
      if (mode === "done") {
        if (S.used[ci] && S.used[ci].has(ri)) { mark.textContent = "✓"; mark.classList.add("used"); }
        else if (S.primes) { mark.textContent = c.label; if (c.useful) mark.classList.add("prime"); else tr.classList.add("dconly"); }
      } else if (mode === "active" && pairedNow.has(ri)) {
        mark.textContent = "✓"; mark.classList.add("used");
      }
      tr.append(onesTd, msTd, el("td", null, patternOf(c, S.n)), mark);
      if (mode === "active") {
        tr.classList.add("pickable");
        tr.tabIndex = 0;
        tr.dataset.ri = ri;
        tr.setAttribute("aria-label", TEXT.qmRowLabel(patternOf(c, S.n), c.ms.join(" ")));
        if (S.pick === ri) tr.classList.add("picked");
        if (S.missing.has(ri)) tr.classList.add("missing");
        tr.addEventListener("click", () => onPick(ri));
      }
      t.append(tr);
    });
    box.append(t);
    if (mode === "active" && S.found.size) box.append(el("p", "qm-found", TEXT.qpFound(S.found.size)));
    return box;
  }

  function chartBox() {
    const onList = [...S.on].sort((a, b) => a - b);
    const rows = S.primes.filter(p => p.useful);
    const essential = new Set(), essCell = new Set();
    onList.forEach(m => {
      const r = rows.filter(p => p.ms.includes(m));
      if (r.length === 1) { essential.add(r[0]); essCell.add(r[0].label + ":" + m); }
    });
    const chosen = rows.filter(p => S.best.cover.some(c => c.mask === p.mask && c.value === p.value));
    const box = el("div", "qm-chart");
    box.append(el("h3", null, TEXT.qmChart));
    const t = el("table");
    const hr = el("tr");
    hr.append(el("th"), el("th"));
    onList.forEach(m => hr.append(el("th", "mt", m)));
    t.append(hr);
    rows.forEach(p => {
      const tr = el("tr");
      if ((S.phase === "ess" || S.phase === "result") && essential.has(p)) tr.classList.add("essential");
      if (S.phase === "result" && chosen.includes(p)) tr.classList.add("chosen");
      const term = el("td", "term");
      tex(term, termTex(p, S.vars));
      tr.append(el("td", null, p.label), term);
      onList.forEach(m => {
        const td = el("td", "x", p.ms.includes(m) ? "X" : "");
        if ((S.phase === "ess" || S.phase === "result") && essCell.has(p.label + ":" + m)) td.classList.add("ess");
        tr.append(td);
      });
      t.append(tr);
    });
    box.append(t);
    return { box, chosen };
  }

  function render(focusRow) {
    const sl = stage.scrollLeft;
    stage.replaceChildren();
    const pairing = S.phase === "pair";
    S.cols.forEach((col, ci) => {
      const isActive = pairing && ci === S.cols.length - 1;
      stage.append(colTable(col, ci, isActive ? "active" : "done"));
    });
    if (pairing) stage.append(colTable(nextColumn(), S.cols.length, "building"));
    let chosen = null;
    if (["chart", "ess", "result"].includes(S.phase)) {
      const c = chartBox();
      stage.append(c.box);
      chosen = c.chosen;
    }
    stage.scrollLeft = sl;
    const act = stage.querySelector(".qm-col.active, .qm-chart");
    if (act) act.scrollIntoView({ block: "nearest", inline: "nearest" });
    if (focusRow != null) {
      const row = stage.querySelector(`.qm-col.active tr[data-ri="${focusRow}"]`);
      if (row) row.focus({ preventScroll: true });
    }
    bMain.textContent = pairing ? TEXT.qpNextCol : TEXT.qpNextStep;
    bMain.disabled = S.phase === "result";
    if (bShow) bShow.disabled = !pairing;
    if (S.phase === "result") {
      result.classList.add("solved");
      tex(expr, "F = " + (chosen.length ? chosen.map(p => termTex(p, S.vars)).join(" + ") : "0"));
    } else {
      result.classList.remove("solved");
      expr.textContent = TEXT.qpPending;
    }
  }

  fresh(TOHUM.url(tur) || undefined);
}

/* ===================== DEVRE ÇİZİMİ ===================== */
const SVGNS = "http://www.w3.org/2000/svg";
function sv(tag, attrs, parent) {
  const e = document.createElementNS(SVGNS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.append(e);
  return e;
}
// "C_4" → C with subscript 4; "B'" kept as is
function svText(parent, x, y, s, anchor, cls) {
  const t = sv("text", { x, y, "text-anchor": anchor || "middle", class: cls || "lb" }, parent);
  String(s).split(/(_\{[^}]*\}|_\w+)/).forEach(part => {
    if (!part) return;
    if (part.startsWith("_")) {
      const sub = sv("tspan", { "baseline-shift": "sub", "font-size": "75%" }, t);
      sub.textContent = part.replace(/^_\{?|\}$/g, "");
    } else {
      const ts = sv("tspan", {}, t);
      ts.textContent = part;
    }
  });
  return t;
}
const OR_LIKE = new Set(["or", "nor", "xor", "xnor"]);

function drawGate(g, q, pins) {
  const n = q.n || (q.t === "not" ? 1 : 2);
  const h = q.h || (n === 1 ? 24 : n === 2 ? 40 : 48);
  const { x, y, t } = q;
  let d, outX;
  if (t === "and" || t === "nand") {
    d = `M${x} ${y}H${x + 25}A${h / 2} ${h / 2} 0 0 1 ${x + 25} ${y + h}H${x}Z`;
    outX = x + 25 + h / 2;
  } else if (OR_LIKE.has(t)) {
    d = `M${x} ${y}Q${x + 12} ${y + h / 2} ${x} ${y + h}Q${x + 35} ${y + h} ${x + 50} ${y + h / 2}Q${x + 35} ${y} ${x} ${y}Z`;
    outX = x + 50;
  } else {
    d = `M${x} ${y}L${x + 28} ${y + h / 2}L${x} ${y + h}Z`;
    outX = x + 28;
  }
  sv("path", { d, class: q.cls || "gate" }, g);
  if (t === "xor" || t === "xnor") sv("path", { d: `M${x - 7} ${y}Q${x + 5} ${y + h / 2} ${x - 7} ${y + h}`, class: "w" }, g);
  if (["nand", "nor", "not", "xnor"].includes(t)) {
    sv("circle", { cx: outX + 4, cy: y + h / 2, r: 4, class: "gate" }, g);
    outX += 8;
  }
  for (let k = 0; k < n; k++) {
    const tt = (2 * k + 1) / (2 * n);
    const py = y + h * tt;
    let px = x;
    if (OR_LIKE.has(t)) px = x + 24 * tt * (1 - tt) - (t === "xor" || t === "xnor" ? 7 : 0);
    pins[q.id + ".i" + k] = { x: px, y: py, o: "h" };
  }
  pins[q.id + ".o"] = { x: outX, y: y + h / 2, o: "h" };
  if (q.label) svText(g, outX + 4, y + h / 2 - 7, q.label, "start", "lb small");
}

function drawBlock(g, b, pins) {
  sv("rect", { x: b.x, y: b.y, width: b.w, height: b.h, rx: 4, class: b.cls || "gate" }, g);
  const lines = b.label.split("\n");
  lines.forEach((ln, i) => svText(g, b.x + b.w / 2, b.y + b.h / 2 + (i - (lines.length - 1) / 2) * 15 + 4, ln, "middle", b.small ? "lb small" : "lb"));
  (b.pins || []).forEach(p => {
    let x, y, o, lx, ly, a;
    if (p.side === "top") { x = b.x + b.w * p.at; y = b.y; o = "v"; lx = x; ly = y + 12; a = "middle"; }
    else if (p.side === "bottom") { x = b.x + b.w * p.at; y = b.y + b.h; o = "v"; lx = x; ly = y - 5; a = "middle"; }
    else if (p.side === "left") { x = b.x; y = b.y + b.h * p.at; o = "h"; lx = x + 4; ly = y + 4; a = "start"; }
    else { x = b.x + b.w; y = b.y + b.h * p.at; o = "h"; lx = x - 4; ly = y + 4; a = "end"; }
    pins[b.id + "." + p.n] = { x, y, o };
    if (p.lbl) svText(g, lx, ly, p.lbl, a, "lb tiny");
  });
}

function drawCircuit(svg, given) {
  const spec = given || CIRCUITS[svg.dataset.devre];
  if (!spec) return;
  svg.setAttribute("viewBox", `0 0 ${spec.w} ${spec.h}`);
  svg.style.maxWidth = Math.round(spec.w * 1.5) + "px";
  const g = sv("g", {}, svg);
  const pins = {};
  // isteğe bağlı zemin dikdörtgenleri ve vurgular: { x, y, w, h, cls, rx }
  (spec.rects || []).forEach(r => sv("rect", { x: r.x, y: r.y, width: r.w, height: r.h, rx: r.rx ?? 0, class: r.cls || "gate" }, g));
  (spec.buses || []).forEach(b => {
    sv("line", { x1: b.x, y1: b.y1, x2: b.x, y2: b.y2, class: "w" }, g);
    svText(g, b.lx ?? b.x, b.ly ?? b.y1 - 6, b.label || b.name, b.la || "middle");
    pins["bus:" + b.name] = { x: b.x, bus: true };
  });
  (spec.gates || []).forEach(q => drawGate(g, q, pins));
  (spec.blocks || []).forEach(b => drawBlock(g, b, pins));
  (spec.xors || []).forEach(o => {
    const r = o.r || 9;
    sv("circle", { cx: o.x, cy: o.y, r, class: "gate" }, g);
    sv("path", { d: `M${o.x - r} ${o.y}H${o.x + r}M${o.x} ${o.y - r}V${o.y + r}`, class: "w" }, g);
    pins[o.id + ".t"] = { x: o.x, y: o.y - r, o: "v" };
    pins[o.id + ".b"] = { x: o.x, y: o.y + r, o: "v" };
    pins[o.id + ".l"] = { x: o.x - r, y: o.y, o: "h" };
    pins[o.id + ".r"] = { x: o.x + r, y: o.y, o: "h" };
  });
  (spec.terms || []).forEach(t => {
    pins[t.id] = { x: t.x, y: t.y, o: t.o || "h" };
    if (t.s != null) svText(g, t.x + (t.dx || 0), t.y + (t.dy ?? 4), t.s, t.a || "middle");
  });
  const P = ref => typeof ref === "object" ? ref : pins[ref];
  (spec.wires || []).forEach(w => {
    const [ra, rb, opt = {}] = w;
    let b = P(rb), a;
    if (!b) { console.warn("pin yok", rb); return; }
    if (typeof ra === "string" && ra.startsWith("bus:")) {
      a = { x: pins[ra].x, y: b.y, o: "h" };
      sv("circle", { cx: a.x, cy: a.y, r: 2.6, class: "dot" }, g);
    } else a = P(ra);
    if (!a) { console.warn("pin yok", ra); return; }
    let d = `M${a.x} ${a.y}`;
    if (opt.via) opt.via.forEach(([x, y]) => d += `L${x} ${y}`), d += `L${b.x} ${b.y}`;
    else if (a.o === "h" && b.o === "h") d += a.y === b.y ? `H${b.x}` : `H${opt.mx ?? (a.x + b.x) / 2}V${b.y}H${b.x}`;
    else if (a.o === "v" && b.o === "v") d += a.x === b.x ? `V${b.y}` : `V${opt.my ?? (a.y + b.y) / 2}H${b.x}V${b.y}`;
    else if (a.o === "h") d += `H${b.x}V${b.y}`;
    else d += `V${b.y}H${b.x}`;
    sv("path", { d, class: opt.cls || "w" }, g);
  });
  (spec.lines || []).forEach(d => typeof d === "string" ? sv("path", { d, class: "w" }, g) : sv("path", { d: d.d, class: d.cls || "w" }, g));
  (spec.dots || []).forEach(([x, y]) => sv("circle", { cx: x, cy: y, r: 2.6, class: "dot" }, g));
  (spec.texts || []).forEach(t => svText(g, t.x, t.y, t.s, t.a || "middle", t.cls || "lb small"));
}

const faBlock = (id, x, y) => ({
  id, x, y, w: 70, h: 60, label: "TT", pins: [
    { n: "A", side: "top", at: 0.3 }, { n: "B", side: "top", at: 0.7 },
    { n: "Ci", side: "right", at: 0.5 }, { n: "Co", side: "left", at: 0.5 }, { n: "S", side: "bottom", at: 0.5 }
  ]
});

const CIRCUITS = {
  analiz: {
    w: 410, h: 250,
    buses: [
      { name: "A", x: 30, y1: 22, y2: 240 }, { name: "B", x: 55, y1: 22, y2: 240 }, { name: "C", x: 80, y1: 22, y2: 240 },
      { name: "Bn", label: "B'", x: 160, y1: 40, y2: 240, lx: 168, ly: 58, la: "start" }
    ],
    gates: [
      { id: "n1", t: "not", x: 100, y: 28 },
      { id: "g1", t: "and", x: 200, y: 50, label: "T_1" },
      { id: "g2", t: "and", x: 200, y: 110, label: "T_2" },
      { id: "g3", t: "or", x: 300, y: 80 },
      { id: "g4", t: "nor", x: 200, y: 180 }
    ],
    terms: [{ id: "busBn", x: 160, y: 40 }, { id: "F", x: 378, y: 100, s: "F", dx: 12 }, { id: "G", x: 378, y: 200, s: "G", dx: 12 }],
    wires: [
      ["bus:B", "n1.i0"], ["n1.o", "busBn"],
      ["bus:A", "g1.i0"], ["bus:Bn", "g1.i1"], ["bus:B", "g2.i0"], ["bus:C", "g2.i1"],
      ["g1.o", "g3.i0", { mx: 274 }], ["g2.o", "g3.i1", { mx: 274 }], ["g3.o", "F"],
      ["bus:A", "g4.i0"], ["bus:C", "g4.i1"], ["g4.o", "G"]
    ]
  },
  ha: {
    w: 290, h: 180,
    buses: [{ name: "x", x: 30, y1: 22, y2: 170 }, { name: "y", x: 60, y1: 22, y2: 170 }],
    gates: [{ id: "g1", t: "xor", x: 140, y: 30 }, { id: "g2", t: "and", x: 140, y: 110 }],
    terms: [{ id: "S", x: 245, y: 50, s: "S", dx: 12 }, { id: "C", x: 245, y: 130, s: "C", dx: 12 }],
    wires: [["bus:x", "g1.i0"], ["bus:y", "g1.i1"], ["bus:x", "g2.i0"], ["bus:y", "g2.i1"], ["g1.o", "S"], ["g2.o", "C"]]
  },
  fa: {
    w: 470, h: 250,
    buses: [{ name: "x", x: 30, y1: 22, y2: 240 }, { name: "y", x: 55, y1: 22, y2: 240 }, { name: "z", x: 80, y1: 22, y2: 240 }],
    gates: [
      { id: "g1", t: "xor", x: 130, y: 30, label: "x⊕y" },
      { id: "g2", t: "xor", x: 280, y: 50 },
      { id: "g4", t: "and", x: 280, y: 110 },
      { id: "g3", t: "and", x: 130, y: 160, label: "xy" },
      { id: "g5", t: "or", x: 365, y: 140 }
    ],
    terms: [{ id: "S", x: 440, y: 70, s: "S", dx: 12 }, { id: "C", x: 440, y: 160, s: "C", dx: 12 }],
    wires: [
      ["bus:x", "g1.i0"], ["bus:y", "g1.i1"],
      ["g1.o", "g2.i0", { mx: 230 }], ["bus:z", "g2.i1"],
      ["g1.o", "g4.i0", { mx: 230 }], ["bus:z", "g4.i1"],
      ["bus:x", "g3.i0"], ["bus:y", "g3.i1"],
      ["g4.o", "g5.i0", { mx: 345 }], ["g3.o", "g5.i1"],
      ["g2.o", "S"], ["g5.o", "C"]
    ],
    dots: [[230, 60]],
    texts: [{ x: 155, y: 242, s: "1. yarım toplayıcı" }, { x: 318, y: 242, s: "2. yarım toplayıcı" }]
  },
  ripple: (() => {
    const xs = [40, 150, 260, 370], blocks = [], terms = [], wires = [], texts = [];
    xs.forEach((x, k) => {
      const i = 3 - k, id = "fa" + i;
      blocks.push(faBlock(id, x, 70));
      terms.push({ id: "A" + i, x: x + 21, y: 30, o: "v", s: "A_" + i, dy: -10 });
      terms.push({ id: "B" + i, x: x + 49, y: 30, o: "v", s: "B_" + i, dy: -10 });
      terms.push({ id: "S" + i, x: x + 35, y: 165, o: "v", s: "S_" + i, dy: 16 });
      wires.push(["A" + i, id + ".A"], ["B" + i, id + ".B"], [id + ".S", "S" + i]);
    });
    for (let i = 0; i < 3; i++) wires.push(["fa" + i + ".Co", "fa" + (i + 1) + ".Ci"]);
    terms.push({ id: "C0", x: 470, y: 100, s: "C_0", dx: 16 }, { id: "C4", x: 14, y: 100, s: "C_4", dy: -8, dx: 4 });
    wires.push(["C0", "fa0.Ci"], ["fa3.Co", "C4"]);
    texts.push({ x: 350, y: 94, s: "C_1" }, { x: 240, y: 94, s: "C_2" }, { x: 130, y: 94, s: "C_3" });
    return { w: 500, h: 195, blocks, terms, wires, texts };
  })(),
  addsub: (() => {
    const xs = [60, 170, 280, 390], blocks = [], terms = [], wires = [], xors = [], lines = [], dots = [], texts = [];
    xs.forEach((x, k) => {
      const i = 3 - k, id = "fa" + i;
      blocks.push(faBlock(id, x, 120));
      xors.push({ id: "x" + i, x: x + 49, y: 85 });
      terms.push({ id: "A" + i, x: x + 21, y: 24, o: "v", s: "A_" + i, dy: -10 });
      terms.push({ id: "B" + i, x: x + 49, y: 24, o: "v", s: "B_" + i, dy: -10 });
      terms.push({ id: "S" + i, x: x + 35, y: 222, o: "v", s: "S_" + i, dy: 15 });
      wires.push(["A" + i, id + ".A"], ["B" + i, "x" + i + ".t"], ["x" + i + ".b", id + ".B"], [id + ".S", "S" + i]);
      lines.push(`M${x + 30} 50V85H${x + 40}`);
      dots.push([x + 30, 50]);
    });
    for (let i = 0; i < 3; i++) wires.push(["fa" + i + ".Co", "fa" + (i + 1) + ".Ci"]);
    lines.push("M90 50H505", "M482 50V150H460", "M60 150H24V205H31", "M150 150V205H49", "M40 214V232");
    dots.push([482, 50], [150, 150]);
    xors.push({ id: "v", x: 40, y: 205 });
    texts.push({ x: 505, y: 43, s: "M", cls: "lb" }, { x: 492, y: 145, s: "C_0" }, { x: 240, y: 144, s: "C_2" },
      { x: 350, y: 144, s: "C_1" }, { x: 162, y: 168, s: "C_3" }, { x: 14, y: 143, s: "C_4" }, { x: 40, y: 246, s: "V", cls: "lb" });
    return { w: 520, h: 250, blocks, terms, wires, xors, lines, dots, texts };
  })(),
  bcd: {
    w: 400, h: 280,
    blocks: [
      { id: "u1", x: 140, y: 40, w: 180, h: 44, label: "4 bitlik toplayıcı", pins: [
        { n: "A", side: "top", at: 0.3 }, { n: "B", side: "top", at: 0.7 }, { n: "Ci", side: "right", at: 0.5 },
        { n: "Z", side: "bottom", at: 0.5 }, { n: "K", side: "left", at: 0.5 }] },
      { id: "d", x: 15, y: 110, w: 120, h: 50, label: "Düzeltme\nK + Z₈Z₄ + Z₈Z₂", small: true, pins: [
        { n: "K", side: "top", at: 0.5 }, { n: "Z", side: "right", at: 0.48 }, { n: "C", side: "bottom", at: 0.5 }] },
      { id: "u2", x: 140, y: 190, w: 180, h: 44, label: "4 bitlik toplayıcı", pins: [
        { n: "Z", side: "top", at: 0.5 }, { n: "X", side: "left", at: 0.5 }, { n: "S", side: "bottom", at: 0.5 }] }
    ],
    terms: [
      { id: "A", x: 194, y: 18, o: "v", s: "A", dy: -4 }, { id: "B", x: 266, y: 18, o: "v", s: "B", dy: -4 },
      { id: "Ci", x: 352, y: 62, s: "C_{gir}", a: "start", dx: 4 }, { id: "S", x: 230, y: 262, o: "v", s: "S (BCD)", dy: 14 },
      { id: "zt", x: 230, y: 134 }, { id: "Cout", x: 8, y: 182 }
    ],
    wires: [["A", "u1.A"], ["B", "u1.B"], ["Ci", "u1.Ci"], ["u1.K", "d.K"], ["u1.Z", "u2.Z"], ["zt", "d.Z"], ["d.C", "u2.X"], ["u2.S", "S"],
      [{ x: 75, y: 182, o: "h" }, "Cout"]],
    dots: [[230, 134], [75, 182]],
    texts: [{ x: 120, y: 56, s: "K", cls: "lb" }, { x: 240, y: 110, s: "Z₈Z₄Z₂Z₁", a: "start" }, { x: 112, y: 206, s: "0CC0", a: "middle" },
      { x: 8, y: 176, s: "C (elde çıkışı)", a: "start" }]
  },
  mult: {
    w: 470, h: 280,
    gates: [
      { id: "g0", t: "and", x: 70, y: 10 }, { id: "g1", t: "and", x: 70, y: 70 },
      { id: "g2", t: "and", x: 70, y: 125 }, { id: "g3", t: "and", x: 70, y: 200 }
    ],
    blocks: [
      { id: "h1", x: 200, y: 75, w: 70, h: 90, label: "YT", pins: [
        { n: "a", side: "left", at: 0.25 }, { n: "b", side: "left", at: 0.75 }, { n: "S", side: "right", at: 0.25, lbl: "S" }, { n: "C", side: "bottom", at: 0.5, lbl: "C" }] },
      { id: "h2", x: 320, y: 185, w: 70, h: 80, label: "YT", pins: [
        { n: "a", side: "left", at: 0.25 }, { n: "b", side: "left", at: 0.75 }, { n: "S", side: "right", at: 0.25, lbl: "S" }, { n: "C", side: "right", at: 0.75, lbl: "C" }] }
    ],
    terms: [
      { id: "a00", x: 40, y: 20, s: "A_0", a: "end", dx: -4 }, { id: "b00", x: 40, y: 40, s: "B_0", a: "end", dx: -4 },
      { id: "a10", x: 40, y: 80, s: "A_1", a: "end", dx: -4 }, { id: "b10", x: 40, y: 100, s: "B_0", a: "end", dx: -4 },
      { id: "a01", x: 40, y: 135, s: "A_0", a: "end", dx: -4 }, { id: "b01", x: 40, y: 155, s: "B_1", a: "end", dx: -4 },
      { id: "a11", x: 40, y: 210, s: "A_1", a: "end", dx: -4 }, { id: "b11", x: 40, y: 230, s: "B_1", a: "end", dx: -4 },
      { id: "C0", x: 430, y: 30, s: "C_0", a: "start", dx: 6 }, { id: "C1", x: 430, y: 97.5, s: "C_1", a: "start", dx: 6 },
      { id: "C2", x: 430, y: 205, s: "C_2", a: "start", dx: 6 }, { id: "C3", x: 430, y: 245, s: "C_3", a: "start", dx: 6 }
    ],
    wires: [
      ["a00", "g0.i0"], ["b00", "g0.i1"], ["a10", "g1.i0"], ["b10", "g1.i1"],
      ["a01", "g2.i0"], ["b01", "g2.i1"], ["a11", "g3.i0"], ["b11", "g3.i1"],
      ["g0.o", "C0"], ["g1.o", "h1.a", { mx: 150 }], ["g2.o", "h1.b", { mx: 160 }],
      ["h1.S", "C1"], ["h1.C", "h2.b"], ["g3.o", "h2.a", { mx: 295 }], ["h2.S", "C2"], ["h2.C", "C3"]
    ],
    texts: [{ x: 228, y: 190, s: "k_1", a: "end" }]
  },
  decf: (() => {
    const blocks = [{ id: "d", x: 60, y: 20, w: 90, h: 240, label: "3×8\nkod\nçözücü", pins: [
      { n: "A", side: "left", at: 0.25, lbl: "2²" }, { n: "B", side: "left", at: 0.5, lbl: "2¹" }, { n: "C", side: "left", at: 0.75, lbl: "2⁰" },
      ...[0, 1, 2, 3, 4, 5, 6, 7].map(k => ({ n: "D" + k, side: "right", at: (k + 0.5) / 8, lbl: String(k) }))] }];
    const gates = [{ id: "f1", t: "or", n: 3, x: 285, y: 50 }, { id: "f2", t: "or", n: 3, x: 285, y: 170 }];
    const terms = [{ id: "A", x: 26, y: 80, s: "A", a: "end", dx: -4 }, { id: "B", x: 26, y: 140, s: "B", a: "end", dx: -4 }, { id: "C", x: 26, y: 200, s: "C", a: "end", dx: -4 },
      { id: "F1", x: 370, y: 74, s: "F_1", a: "start", dx: 6 }, { id: "F2", x: 370, y: 194, s: "F_2", a: "start", dx: 6 }];
    const wires = [["A", "d.A"], ["B", "d.B"], ["C", "d.C"],
      ["d.D0", "f1.i0", { mx: 190 }], ["d.D3", "f1.i1", { mx: 205 }], ["d.D5", "f1.i2", { mx: 220 }],
      ["d.D1", "f2.i0", { mx: 238 }], ["d.D2", "f2.i1", { mx: 252 }], ["d.D6", "f2.i2", { mx: 266 }],
      ["f1.o", "F1"], ["f2.o", "F2"]];
    const lines = ["M150 155H166", "M150 245H166"];
    return { w: 400, h: 275, blocks, gates, terms, wires, lines };
  })(),
  mux: {
    w: 330, h: 230,
    blocks: [{ id: "m", x: 130, y: 20, w: 80, h: 170, label: "4×1\nMUX", pins: [
      ...[0, 1, 2, 3].map(k => ({ n: "I" + k, side: "left", at: (k + 0.5) / 4, lbl: String(k) })),
      { n: "S1", side: "bottom", at: 0.35 }, { n: "S0", side: "bottom", at: 0.65 }, { n: "Y", side: "right", at: 0.5 }] }],
    terms: [
      ...[0, 1, 2, 3].map(k => ({ id: "I" + k, x: 80, y: 20 + 170 * (k + 0.5) / 4, s: "I_" + k, a: "end", dx: -6 })),
      { id: "S1", x: 158, y: 215, o: "v", s: "S_1", dy: 14 }, { id: "S0", x: 182, y: 215, o: "v", s: "S_0", dy: 14 },
      { id: "Y", x: 270, y: 105, s: "Y", a: "start", dx: 6 }],
    wires: [["I0", "m.I0"], ["I1", "m.I1"], ["I2", "m.I2"], ["I3", "m.I3"], ["S1", "m.S1"], ["S0", "m.S0"], ["m.Y", "Y"]]
  },
  muxf: {
    w: 340, h: 235,
    buses: [{ name: "C", x: 40, y1: 22, y2: 95 }],
    gates: [{ id: "n1", t: "not", x: 95, y: 29.25 }],
    blocks: [{ id: "m", x: 170, y: 20, w: 80, h: 170, label: "4×1\nMUX", pins: [
      ...[0, 1, 2, 3].map(k => ({ n: "I" + k, side: "left", at: (k + 0.5) / 4, lbl: String(k) })),
      { n: "S1", side: "bottom", at: 0.35 }, { n: "S0", side: "bottom", at: 0.65 }, { n: "Y", side: "right", at: 0.5 }] }],
    terms: [
      { id: "one", x: 130, y: 126.25, s: "1", a: "end", dx: -6 }, { id: "zero", x: 130, y: 168.75, s: "0", a: "end", dx: -6 },
      { id: "S1", x: 198, y: 218, o: "v", s: "A", dy: 14 }, { id: "S0", x: 222, y: 218, o: "v", s: "B", dy: 14 },
      { id: "F", x: 300, y: 105, s: "F", a: "start", dx: 6 }],
    wires: [["bus:C", "n1.i0"], ["n1.o", "m.I0"], ["bus:C", "m.I1"], ["one", "m.I2"], ["zero", "m.I3"], ["S1", "m.S1"], ["S0", "m.S0"], ["m.Y", "F"]],
    texts: [{ x: 152, y: 35, s: "C'" }, { x: 152, y: 78, s: "C" }]
  }
};

/* ===================== İFADELER (çok çıkışlı fonksiyonlar) ===================== */
const rng = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const FUNCS = {
  analiz: { vars: ["A", "B", "C"], outs: [{ name: "F", on: [3, 4, 5, 7] }, { name: "G", on: [0, 2] }] },
  ha: { title: "Yarım toplayıcı", vars: ["x", "y"], outs: [{ name: "S", on: [1, 2] }, { name: "C", on: [3] }] },
  fa: { title: "Tam toplayıcı", vars: ["x", "y", "z"], outs: [{ name: "S", on: [1, 2, 4, 7] }, { name: "C", on: [3, 5, 6, 7] }] },
  ex3: { vars: ["A", "B", "C", "D"], dc: rng(10, 15), outs: [
    { name: "w", on: [5, 6, 7, 8, 9] }, { name: "x", on: [1, 2, 3, 4, 9] },
    { name: "y", on: [0, 3, 4, 7, 8] }, { name: "z", on: [0, 2, 4, 6, 8] }] },
  bcdk: { title: "K = 0 iken", vars: ["Z_8", "Z_4", "Z_2", "Z_1"], outs: [{ name: "C", on: rng(10, 15) }] },
  bcdc: { vars: ["K", "Z_8", "Z_4", "Z_2", "Z_1"], dc: rng(20, 31), outs: [{ name: "C", on: [...rng(10, 15), ...rng(16, 19)] }] },
  enc: { vars: ["D_3", "D_2", "D_1", "D_0"], outs: [
    { name: "x", on: rng(4, 15), dc: [0] }, { name: "y", on: [2, 3, ...rng(8, 15)], dc: [0] }, { name: "V", on: rng(1, 15) }] },
  decf: { vars: ["A", "B", "C"], outs: [{ name: "F_1", on: [0, 3, 5] }, { name: "F_2", on: [1, 2, 6] }] },
  muxf: { vars: ["A", "B", "C"], outs: [{ name: "F", on: [0, 3, 4, 5] }] },
  mult: { vars: ["A_1", "A_0", "B_1", "B_0"], outs: [3, 2, 1, 0].map(k => ({
    name: "C_" + k,
    on: rng(0, 15).filter(m => ((((m >> 3) & 1) * 2 + ((m >> 2) & 1)) * (((m >> 1) & 1) * 2 + (m & 1)) >> k) & 1)
  })) }
};
const outDc = (F, o) => new Set(o.dc || F.dc || []);
const uni = v => v.replace(/_(\d+)/g, (_, d) => subd(d));

// 0'ların en sade örtüsü (F' için çarpımlar toplamı); toplamlar çarpımı bundan okunur
function posCover(n, on, dc) {
  const zeros = new Set();
  for (let m = 0; m < (1 << n); m++) if (!on.has(m) && !dc.has(m)) zeros.add(m);
  return minimalCover(n, zeros, dc).cover;
}
// küp → değişken listesi; flip = toplam terimi (0'lardan) için kutupları çevir
function litsOf(c, n, flip) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const bit = 1 << (n - 1 - i);
    if (c.mask & bit) { let neg = !(c.value & bit); if (flip) neg = !neg; out.push({ v: i, neg }); }
  }
  return out;
}
const litTex = (F, l) => l.neg ? "\\overline{" + F.vars[l.v] + "}" : F.vars[l.v];
const prodTex = (F, t) => t.map((l, i) => (i && (l.neg || t[i - 1].neg) ? "\\," : "") + litTex(F, l)).join("");
const sumTex = (F, t) => t.length > 1 ? "(" + t.map(l => litTex(F, l)).join(" + ") + ")" : litTex(F, t[0]);

/* ===================== KAPI DEVRESİ ÜRETİCİ ===================== */
const pinPos = (t, x, y, h, n, k) => {
  const tt = (2 * k + 1) / (2 * n);
  return { x: OR_LIKE.has(t) ? x + 24 * tt * (1 - tt) - (t === "xor" || t === "xnor" ? 7 : 0) : x, y: y + h * tt };
};
const outXOf = (t, x, h) => ({ and: x + 25 + h / 2, nand: x + 33 + h / 2, or: x + 50, xor: x + 50, nor: x + 58, xnor: x + 58, not: x + 36 })[t];
const hOf = k => k <= 1 ? 24 : k === 2 ? 40 : k === 3 ? 48 : 14 * k;

function tieInputs(spec, src, t, gx, gy, h) {
  const p0 = pinPos(t, gx, gy, h, 2, 0), p1 = pinPos(t, gx, gy, h, 2, 1), fx = gx - 10;
  spec.lines.push(`M${src.x} ${src.y}H${fx}`, `M${fx} ${p0.y}V${p1.y}`, `M${fx} ${p0.y}H${p0.x}`, `M${fx} ${p1.y}H${p1.x}`);
  if (src.dot) spec.dots.push([src.x, src.y]);
  spec.dots.push([fx, src.y]);
}

// style: "andor" | "nand" | "nor"
function genCircuit(F, oi, style) {
  const n = F.vars.length, o = F.outs[oi];
  const on = new Set(o.on), dc = outDc(F, o);
  const isNor = style === "nor";
  const cover = isNor ? posCover(n, on, dc) : minimalCover(n, on, dc).cover;
  const terms = cover.map(c => litsOf(c, n, isNor)).sort((a, b) => b.length - a.length || a[0].v - b[0].v);
  const G1 = { andor: "and", nand: "nand", nor: "nor" }[style];
  const G2 = { andor: "or", nand: "nand", nor: "nor" }[style];
  const GI = { andor: "not", nand: "nand", nor: "nor" }[style];
  const finalSingle = l => style === "andor" ? l : { v: l.v, neg: !l.neg };

  const busLits = [];
  terms.forEach(t => {
    if (t.length > 1) busLits.push(...t);
    else busLits.push(terms.length > 1 ? finalSingle(t[0]) : t[0]);
  });
  const usedVars = [...new Set(busLits.map(l => l.v))].sort((a, b) => a - b);
  const negVars = [...new Set(busLits.filter(l => l.neg).map(l => l.v))].sort((a, b) => a - b);

  const spec = { buses: [], gates: [], terms: [], wires: [], lines: [], dots: [], texts: [] };
  const TOP = 26;
  const trueX = {};
  usedVars.forEach((v, i) => trueX[v] = 30 + i * 24);
  const lastTrue = 30 + (usedVars.length - 1) * 24;
  const xInv = lastTrue + 34;
  const compX = {}, compY = {};
  negVars.forEach((v, k) => compX[v] = xInv + outXOf(GI, 0, 24) + 18 + k * 24);
  const busRight = negVars.length ? compX[negVars[negVars.length - 1]] : lastTrue;
  const busX = l => l.neg ? compX[l.v] : trueX[l.v];

  // tümleyenler
  negVars.forEach((v, k) => {
    const gy = TOP + k * 32, yc = gy + 12, id = "inv" + k;
    spec.gates.push({ id, t: GI, n: GI === "not" ? 1 : 2, h: 24, x: xInv, y: gy });
    if (GI === "not") { spec.wires.push([{ x: trueX[v], y: yc, o: "h" }, id + ".i0"]); spec.dots.push([trueX[v], yc]); }
    else tieInputs(spec, { x: trueX[v], y: yc, dot: true }, GI, xInv, gy, 24);
    spec.wires.push([id + ".o", { x: compX[v], y: yc, o: "h" }]);
    compY[v] = yc;
  });

  // birinci seviye
  let y = TOP + negVars.length * 32 + (negVars.length ? 10 : 0);
  const x1 = busRight + 40;
  const rows = [];
  terms.forEach((t, i) => {
    if (t.length > 1) {
      const h = hOf(t.length), id = "t" + i;
      spec.gates.push({ id, t: G1, n: t.length, h, x: x1, y });
      t.forEach((l, k) => {
        const p = pinPos(G1, x1, y, h, t.length, k);
        spec.wires.push([{ x: busX(l), y: p.y, o: "h" }, id + ".i" + k]);
        spec.dots.push([busX(l), p.y]);
      });
      rows.push({ ref: id + ".o", y: y + h / 2, x: outXOf(G1, x1, h) });
      y += h + 14;
    } else {
      rows.push({ lit: terms.length > 1 ? finalSingle(t[0]) : t[0], y: y + 10 });
      y += 34;
    }
  });
  const x1End = Math.max(x1 + 44, ...rows.filter(r => r.ref).map(r => r.x));

  // ikinci seviye
  let outRef, outY, xEnd, bottom = y;
  if (terms.length >= 2) {
    const k = terms.length, h2 = hOf(k);
    const yc = rows.reduce((a, r) => a + r.y, 0) / k;
    const gy = Math.max(TOP, yc - h2 / 2);
    const x2 = x1End + 26 + 8 * k;
    spec.gates.push({ id: "fin", t: G2, n: k, h: h2, x: x2, y: gy });
    rows.forEach((r, j) => {
      const mx = x1End + 12 + 8 * (r.y < yc ? j : k - 1 - j);
      if (r.ref) spec.wires.push([r.ref, "fin.i" + j, { mx }]);
      else { const bx = busX(r.lit); spec.dots.push([bx, r.y]); spec.wires.push([{ x: bx, y: r.y, o: "h" }, "fin.i" + j, { mx }]); }
    });
    outRef = "fin.o"; outY = gy + h2 / 2; xEnd = outXOf(G2, x2, h2);
    bottom = Math.max(bottom, gy + h2 + 10);
  } else {
    const r = rows[0];
    if (r.ref && style === "andor") { outRef = r.ref; outY = r.y; xEnd = r.x; }
    else if (r.ref) {
      const gx = r.x + 28, gy = r.y - 12;
      spec.gates.push({ id: "finv", t: GI, n: 2, h: 24, x: gx, y: gy });
      tieInputs(spec, { x: r.x, y: r.y }, GI, gx, gy, 24);
      outRef = "finv.o"; outY = r.y; xEnd = outXOf(GI, gx, 24);
    } else {
      const bx = busX(r.lit); spec.dots.push([bx, r.y]);
      outRef = { x: bx, y: r.y, o: "h" }; outY = r.y; xEnd = x1 + 30;
    }
  }
  const fx = xEnd + 30;
  spec.terms.push({ id: "OUT", x: fx, y: outY, s: o.name, a: "start", dx: 6 });
  spec.wires.push([outRef, "OUT"]);
  bottom += 4;
  usedVars.forEach(v => spec.buses.push({ name: "t" + v, label: F.vars[v], x: trueX[v], y1: 18, y2: bottom }));
  negVars.forEach(v => spec.buses.push({ name: "c" + v, label: F.vars[v] + "'", x: compX[v], y1: compY[v], y2: bottom, lx: compX[v] + 4, ly: compY[v] + 15, la: "start" }));
  spec.w = fx + 40;
  spec.h = bottom + 6;

  // açıklama
  const name = F.outs[oi].name;
  let formula;
  if (terms.length === 1 && terms[0].length === 1) formula = `${name} = ${litTex(F, terms[0][0])}`;
  else if (style === "andor") formula = `${name} = ${terms.map(t => prodTex(F, t)).join(" + ")}`;
  else if (style === "nand") {
    const parts = terms.map(t => "\\overline{" + prodTex(F, t) + "}");
    formula = `${name} = ${terms.map(t => prodTex(F, t)).join(" + ")} = \\overline{${parts.join("\\cdot")}}`;
    if (terms.length === 1) formula = `${name} = ${prodTex(F, terms[0])} = \\overline{\\overline{${prodTex(F, terms[0])}}}`;
  } else {
    const pos = terms.map(t => sumTex(F, t)).join("");
    const parts = terms.map(t => "\\overline{" + sumTex(F, t) + "}");
    formula = terms.length > 1 ? `${name} = ${pos} = \\overline{${parts.join(" + ")}}` : `${name} = ${pos} = \\overline{\\overline{${sumTex(F, terms[0])}}}`;
  }
  return { spec, formula, gates: spec.gates.length };
}

/* ===================== GÖRÜNÜM SEÇİCİ ===================== */
const STYLE_NAMES = { orig: "Özgün devre", andor: "VE–VEYA", nand: "Yalnız VEDEĞİL", nor: "Yalnız VEYADEĞİL" };
const STYLE_NOTE = {
  andor: "İki seviyeli VE–VEYA: 1'lerin gruplanmasından (çarpımlar toplamı).",
  nand: "VEDEĞİL–VEDEĞİL: aynı çarpımlar toplamı, iki kez tümlenerek. Tümleyen için girişleri birleştirilmiş VEDEĞİL.",
  nor: "VEYADEĞİL–VEYADEĞİL: 0'ların gruplanmasından (toplamlar çarpımı), iki kez tümlenerek."
};
function setupView(host) {
  const F = FUNCS[host.dataset.ifade];
  const orig = host.dataset.devre;
  const styles = (orig ? ["orig"] : []).concat(["andor", "nand", "nor"]);
  let style = styles[0], oi = 0;
  host.classList.add("gorunum");
  const bar = el("div", "g-bar");
  const seg = el("div", "seg");
  seg.setAttribute("role", "group");
  seg.setAttribute("aria-label", "Gösterim");
  const btns = styles.map(s => {
    const b = el("button", null, STYLE_NAMES[s]);
    b.type = "button";
    b.addEventListener("click", () => { style = s; render(); });
    seg.append(b);
    return [s, b];
  });
  bar.append(seg);
  const chips = el("div", "seg chips");
  chips.setAttribute("role", "group");
  chips.setAttribute("aria-label", "Çıkış");
  const chipBtns = F.outs.map((o, i) => {
    const b = el("button", null, uni(o.name));
    b.type = "button";
    b.addEventListener("click", () => { oi = i; render(); });
    chips.append(b);
    return b;
  });
  if (F.outs.length > 1) bar.append(chips);
  const svg = sv("svg", { class: "devre" + (host.dataset.kucuk ? " kucuk" : ""), role: "img" });
  const cap = el("p", "g-cap");
  host.append(bar, svg, cap);
  host.addEventListener("keydown", e => { if (e.target.closest("button") && (e.key === " " || e.key === "Enter")) e.stopPropagation(); });
  keepTouch(host);
  function render() {
    btns.forEach(([s, b]) => b.setAttribute("aria-pressed", s === style ? "true" : "false"));
    chipBtns.forEach((b, i) => b.setAttribute("aria-pressed", i === oi ? "true" : "false"));
    chips.style.display = style === "orig" ? "none" : "";
    svg.replaceChildren();
    if (style === "orig") {
      drawCircuit(svg, CIRCUITS[orig]);
      svg.setAttribute("aria-label", host.dataset.label || "Özgün devre");
      cap.textContent = host.dataset.not || "";
    } else {
      const g = genCircuit(F, oi, style);
      drawCircuit(svg, g.spec);
      svg.setAttribute("aria-label", STYLE_NAMES[style] + " devresi, " + uni(F.outs[oi].name) + " çıkışı");
      cap.replaceChildren();
      const f = el("span", "g-f");
      tex(f, g.formula);
      cap.append(f, el("span", "g-n", ` ${g.gates} kapı. ${STYLE_NOTE[style]}`));
    }
  }
  render();
}

/* ===================== ÇÖZÜLMÜŞ HARİTALAR ===================== */
function ringsOn(cellAt, cellOfM, R, C, groups, small) {
  groups.forEach((g, gi) => {
    const rowsUsed = new Set(), colsUsed = new Set();
    g.set.forEach(m => { const p = cellOfM.get(m); rowsUsed.add(p.r); colsUsed.add(p.c); });
    const fullRows = rowsUsed.size === R, fullCols = colsUsed.size === C;
    const inset = small ? 2 + (gi % 3) * 5 : 3 + (gi % 4) * 6;   // kalın halkalar üst üste binmesin
    g.set.forEach(m => {
      const { node, r, c } = cellOfM.get(m);
      const has = (rr, cc) => g.set.has(cellAt[rr][cc]);
      const openL = c > 0 ? has(r, c - 1) : (!fullCols && has(r, C - 1));
      const openR = c < C - 1 ? has(r, c + 1) : (!fullCols && has(r, 0));
      const openT = r > 0 ? has(r - 1, c) : (!fullRows && has(R - 1, c));
      const openB = r < R - 1 ? has(r + 1, c) : (!fullRows && has(0, c));
      const ring = el("span", "ring");
      ring.style.setProperty("--gc", `var(--g${gi % 6})`);
      const w = small ? "var(--halka-kucuk, 2.5px)" : "var(--halka, 3px)", rad = small ? "0.6em" : "0.9em";   // kalınlık ders.css'te
      ring.style.top = openT ? "-1px" : inset + "px";
      ring.style.bottom = openB ? "-1px" : inset + "px";
      ring.style.left = openL ? "-1px" : inset + "px";
      ring.style.right = openR ? "-1px" : inset + "px";
      ring.style.borderTopWidth = openT ? "0" : w;
      ring.style.borderBottomWidth = openB ? "0" : w;
      ring.style.borderLeftWidth = openL ? "0" : w;
      ring.style.borderRightWidth = openR ? "0" : w;
      ring.style.borderTopLeftRadius = !openT && !openL ? rad : "0";
      ring.style.borderTopRightRadius = !openT && !openR ? rad : "0";
      ring.style.borderBottomLeftRadius = !openB && !openL ? rad : "0";
      ring.style.borderBottomRightRadius = !openB && !openR ? rad : "0";
      node.append(ring);
    });
  });
}

function solvedMap(F, oi, mode) {
  const n = F.vars.length, o = F.outs[oi];
  const on = new Set(o.on), dc = outDc(F, o);
  const pos = mode === "pos";
  const cover = pos ? posCover(n, on, dc) : minimalCover(n, on, dc).cover;
  const card = el("div", "h-card");
  const title = el("div", "h-t");
  title.textContent = (F.title ? F.title + ": " : "") + uni(o.name);
  card.append(title);
  const rowBits = Math.floor(n / 2), colBits = n - rowBits;
  const rowCodes = GRAY[rowBits], colCodes = GRAY[colBits], R = rowCodes.length, C = colCodes.length;
  const map = el("div", "km-map mini");
  map.style.gridTemplateColumns = `calc(var(--cell) * 0.9) repeat(${C}, var(--cell))`;
  const corner = el("div", "km-corner");
  corner.append(el("span", "rv", F.vars.slice(0, rowBits).map(uni).join("")), el("span", "cv", F.vars.slice(rowBits).map(uni).join("")));
  map.append(corner);
  colCodes.forEach(c => map.append(el("div", "km-hdr col", c.toString(2).padStart(colBits, "0"))));
  const cellAt = [], cellOfM = new Map();
  rowCodes.forEach((rc, r) => {
    map.append(el("div", "km-hdr row", rc.toString(2).padStart(rowBits, "0")));
    cellAt[r] = [];
    colCodes.forEach((cc, c) => {
      const m = (rc << colBits) | cc;
      const v = on.has(m) ? "1" : dc.has(m) ? "X" : "0";
      const d = el("div", "km-cell static");
      d.append(el("span", "idx", m));
      const val = el("span", "val" + ((pos ? v === "1" : v === "0") ? " faint" : ""), v);
      d.append(val);
      if (v === "X") d.classList.add("dc");
      map.append(d);
      cellAt[r][c] = m;
      cellOfM.set(m, { node: d, r, c });
    });
  });
  card.append(map);
  ringsOn(cellAt, cellOfM, R, C, cover.map(c => ({ set: new Set(members(c, n)) })), true);
  const ex = el("div", "h-e");
  const terms = cover.map(c => litsOf(c, n, pos));
  const rhs = terms.length ? (pos ? terms.map(t => sumTex(F, t)).join("") : terms.map(t => prodTex(F, t)).join(" + ")) : (pos ? "1" : "0");
  tex(ex, o.name + " = " + rhs);
  card.append(ex);
  return card;
}

function setupMaps(host) {
  const ids = host.dataset.ifade.split(",").map(s => s.trim());
  let mode = "sop";
  host.classList.add("haritalar");
  const seg = el("div", "seg");
  const modes = [["sop", "1'leri grupla: çarpımlar toplamı"], ["pos", "0'ları grupla: toplamlar çarpımı"]];
  const btns = modes.map(([m, t]) => {
    const b = el("button", null, t);
    b.type = "button";
    b.addEventListener("click", () => { mode = m; render(); });
    seg.append(b);
    return [m, b];
  });
  const grid = el("div", "h-grid");
  host.append(seg, grid);
  host.addEventListener("keydown", e => { if (e.target.closest("button") && (e.key === " " || e.key === "Enter")) e.stopPropagation(); });
  keepTouch(host);
  function render() {
    btns.forEach(([m, b]) => b.setAttribute("aria-pressed", m === mode ? "true" : "false"));
    grid.replaceChildren();
    ids.forEach(id => FUNCS[id].outs.forEach((_, oi) => grid.append(solvedMap(FUNCS[id], oi, mode))));
  }
  render();
}

/* ===================== ÇOKLAYICIYLA TASARIM ===================== */
function combosOf(n, k) {
  const out = [];
  (function rec(start, acc) {
    if (acc.length === k) { out.push(acc.slice()); return; }
    for (let i = start; i < n; i++) { acc.push(i); rec(i + 1, acc); acc.pop(); }
  })(0, []);
  return out;
}

// Seçme değişkenleri sel (en anlamlı önce) code değerine sabitlenince kalan fonksiyon
function residual(vars, on, dc, sel, code) {
  const n = vars.length, k = sel.length;
  const rem = [...Array(n).keys()].filter(i => !sel.includes(i)), r = rem.length;
  const ron = new Set(), rdc = new Set(), cells = [];
  for (let j = 0; j < (1 << r); j++) {
    let m = 0;
    for (let i = 0; i < n; i++) {
      const si = sel.indexOf(i);
      const bit = si >= 0 ? (code >> (k - 1 - si)) & 1 : (j >> (r - 1 - rem.indexOf(i))) & 1;
      m |= bit << (n - 1 - i);
    }
    const v = on.has(m) ? 1 : dc.has(m) ? "X" : 0;
    if (v === 1) ron.add(j); else if (v === "X") rdc.add(j);
    cells.push({ m, v });
  }
  const names = rem.map(i => vars[i]);
  let constant = null, terms = [];
  if (r === 0) constant = cells[0].v === 1 ? 1 : 0;
  else {
    const cover = minimalCover(r, ron, rdc).cover;
    if (!cover.length) constant = 0;
    else if (cover.some(c => c.mask === 0)) constant = 1;
    else terms = cover.map(c => litsOf(c, r, false));
  }
  return { rem, names, cells, constant, terms, ron, rdc };
}
const resTex = res => res.constant != null ? String(res.constant) : res.terms.map(t => prodTex({ vars: res.names }, t)).join(" + ");
const resPlain = res => res.constant != null ? String(res.constant)
  : res.terms.map(t => t.map(l => res.names[l.v] + (l.neg ? "'" : "")).join("")).join(" + ");

// Veri girişleri için gereken ek kapılar (aynı ifade bir kez kurulur, tümleyenler paylaşılır)
function muxCost(list) {
  const nots = new Set(), seen = new Set();
  let and = 0, or = 0;
  list.forEach(res => {
    if (res.constant != null) return;
    res.terms.forEach(t => t.forEach(l => { if (l.neg) nots.add(res.names[l.v]); }));
    const key = resPlain(res);
    if (seen.has(key)) return;
    seen.add(key);
    and += res.terms.filter(t => t.length > 1).length;
    if (res.terms.length > 1) or += 1;
  });
  const total = nots.size + and + or;
  if (!total) return { total, text: "ek kapı yok" };
  const parts = [];
  if (nots.size) parts.push(nots.size + " DEĞİL");
  if (and) parts.push(and + " VE");
  if (or) parts.push(or + " VEYA");
  return { total, text: parts.join(", ") };
}

function muxSpec(k, selNames, labels, outName) {
  const N = 1 << k, bh = Math.max(120, N * 24), bx = 160, by = 16;
  const blocks = [{ id: "m", x: bx, y: by, w: 80, h: bh, label: N + "×1\nMUX", pins: [
    ...labels.map((_, j) => ({ n: "I" + j, side: "left", at: (j + 0.5) / N, lbl: String(j) })),
    ...selNames.map((s, i) => ({ n: "S" + i, side: "bottom", at: (i + 1) / (k + 1), lbl: "" })),
    { n: "Y", side: "right", at: 0.5 }] }];
  const terms = [], wires = [], texts = [];
  labels.forEach((lb, j) => {
    const y = by + bh * (j + 0.5) / N;
    terms.push({ id: "in" + j, x: 120, y, s: lb, a: "end", dx: -6 });
    wires.push(["in" + j, "m.I" + j]);
  });
  selNames.forEach((s, i) => {
    const x = bx + 80 * (i + 1) / (k + 1);
    terms.push({ id: "s" + i, x, y: by + bh + 26, o: "v", s, dy: 14 });
    wires.push(["s" + i, "m.S" + i]);
    texts.push({ x, y: by + bh - 5, s: "S_" + (k - 1 - i), cls: "lb tiny" });
  });
  terms.push({ id: "out", x: 285, y: by + bh / 2, s: outName, a: "start", dx: 6 });
  wires.push(["m.Y", "out"]);
  return { w: 320, h: by + bh + 58, blocks, terms, wires, texts };
}

function randomMuxProblem() {
  const names = ["A", "B", "C", "D"];
  for (let t = 0; t < 200; t++) {
    const n = Math.random() < 0.5 ? 3 : 4, N = 1 << n;
    const useDc = Math.random() < 0.3;
    const on = new Set(), dc = new Set();
    for (let m = 0; m < N; m++) { const r = Math.random(); if (r < 0.45) on.add(m); else if (useDc && r < 0.55) dc.add(m); }
    if (on.size < 2 || on.size + dc.size > N - 2) continue;
    return { vars: names.slice(0, n), on, dc };
  }
  return { vars: ["A", "B", "C"], on: new Set([0, 3, 4, 5]), dc: new Set() };
}

function setupMuxDesign(host) {
  const exercise = host.dataset.alistirma === "1";
  const showCompare = host.dataset.karsilastir === "1";
  let P, k, choices, choice, answers = [], sim = {};
  const tur = host.dataset.tur || "mux", surum = +(host.dataset.surum || 1);
  let tohum = null;
  function yeniMux(t) { tohum = typeof t === "number" ? t : TOHUM.yeni(); load(TOHUM.ile(tohum, randomMuxProblem)); }
  host.classList.add("mx");
  keepTouch(host);
  host.addEventListener("keydown", e => {
    if (e.target.closest("button, select") && (e.key === " " || e.key === "Enter" || e.key.startsWith("Arrow"))) e.stopPropagation();
  });

  function load(pr) {
    P = pr;
    const n = P.vars.length;
    k = exercise ? n - 1 : +(host.dataset.secme || n - 1);
    choices = combosOf(n, k);
    const pref = (host.dataset.secim || "").split(",").map(s => s.trim()).filter(Boolean);
    const pi = choices.findIndex(c => c.map(i => P.vars[i]).join(",") === pref.join(","));
    choice = pi >= 0 ? pi : 0;
    answers = [];
    sim = {};
    P.vars.forEach(v => sim[v] = 0);
    build();
  }

  function build() {
    host.replaceChildren();
    const sel = choices[choice];
    const N = 1 << k;
    const res = [...Array(N).keys()].map(code => residual(P.vars, P.on, P.dc, sel, code));

    // fonksiyon + seçim
    const top = el("div", "mx-top");
    const f = el("div", "km-func");
    let fsrc = "F(" + P.vars.join(",") + ") = \\textstyle\\sum m(" + [...P.on].sort((a, b) => a - b).join(",") + ")";
    if (P.dc.size) fsrc += " + \\textstyle\\sum d(" + [...P.dc].sort((a, b) => a - b).join(",") + ")";
    tex(f, fsrc);
    top.append(f);
    if (exercise) {
      const nb = el("button", "btn", TEXT.newProblem);
      nb.addEventListener("click", () => yeniMux());
      top.append(nb);
    }
    if (tohum !== null) {
      const kutu = el("div"); kutu.style.flexBasis = "100%";
      TOHUM.arac(kutu, { tur, surum, tohum, yenile: yeniMux });
      top.append(kutu);
    }
    host.append(top);

    const selRow = el("div", "mx-sel");
    selRow.append(el("span", "mx-lbl", "Seçme girişleri " + [...Array(k).keys()].map(i => "S" + subd(k - 1 - i)).join("") + " ="));
    const seg = el("div", "seg chips");
    choices.forEach((c, ci) => {
      const b = el("button", null, c.map(i => P.vars[i]).join(""));
      b.type = "button";
      b.setAttribute("aria-pressed", ci === choice ? "true" : "false");
      b.addEventListener("click", () => { choice = ci; answers = []; build(); });
      seg.append(b);
    });
    selRow.append(seg);
    const remNames = res[0].names;
    selRow.append(el("span", "mx-lbl", remNames.length ? "Veri değişkeni: " + remNames.join(", ") : "Tüm değişkenler seçmede"));
    host.append(selRow);

    // uygulama tablosu
    const row = el("div", "mx-row");
    const t = el("table", "mx-t");
    const hr = el("tr");
    hr.append(el("th", null, "Giriş"), el("th", null, sel.map(i => P.vars[i]).join("")));
    const r = remNames.length;
    for (let j = 0; j < (1 << r); j++) hr.append(el("th", "c", r ? remNames.join("") + "=" + j.toString(2).padStart(r, "0") : ""));
    hr.append(el("th", null, "Veri girişi"));
    t.append(hr);
    const rowEls = [], exEls = [];
    res.forEach((rs, code) => {
      const tr = el("tr");
      tr.append(el("td", "in", "I" + subd(code)), el("td", "code", code.toString(2).padStart(k, "0")));
      rs.cells.forEach(c => {
        const td = el("td", "m " + (c.v === 1 ? "on" : c.v === "X" ? "dc" : "off"));
        td.append(el("span", null, c.m));
        if (c.v === "X") td.title = "önemsiz";
        tr.append(td);
      });
      const ex = el("td", "ex");
      if (exercise) {
        const s = document.createElement("select");
        s.setAttribute("aria-label", "I" + code + " veri girişi");
        const v = remNames[0];
        [["", "seçin"], ["0", "0"], ["1", "1"], [v, v], [v + "'", v + "'"]].forEach(([val, txt]) => {
          const o = document.createElement("option"); o.value = val; o.textContent = txt; s.append(o);
        });
        s.value = answers[code] || "";
        s.addEventListener("change", () => { answers[code] = s.value; tr.classList.remove("ok", "bad"); drawMux(); });
        ex.append(s);
      } else {
        tex(ex, resTex(rs));
      }
      tr.append(ex);
      t.append(tr);
      rowEls.push(tr);
      exEls.push(ex);
    });
    const left = el("div", "mx-left");
    left.append(t);
    if (!exercise) left.append(el("p", "mx-cost", "Bu seçimde veri girişleri için ek kapı: " + muxCost(res).text + "."));

    // deneme
    const tryRow = el("div", "mx-try");
    tryRow.append(el("span", "mx-lbl", "Deneyin:"));
    const bits = {};
    P.vars.forEach(v => {
      const b = el("button", "bit");
      b.type = "button";
      b.title = v;
      b.addEventListener("click", () => { sim[v] ^= 1; updateTry(); });
      const wrap = el("span", "mx-bit");
      wrap.append(el("span", null, v), b);
      tryRow.append(wrap);
      bits[v] = b;
    });
    const tryOut = el("span", "mx-out");
    tryRow.append(tryOut);
    left.append(tryRow);
    row.append(left);

    const svg = sv("svg", { class: "devre mx-svg", role: "img" });
    row.append(svg);
    host.append(row);

    function labelsNow() {
      return res.map((rs, code) => exercise ? (answers[code] || "?") : resPlain(rs));
    }
    function drawMux() {
      svg.replaceChildren();
      drawCircuit(svg, muxSpec(k, sel.map(i => P.vars[i]), labelsNow(), "F"));
      svg.setAttribute("aria-label", (1 << k) + "×1 çoklayıcı; seçme " + sel.map(i => P.vars[i]).join(", ") + "; girişler " + labelsNow().join(", "));
    }
    function updateTry() {
      P.vars.forEach(v => { bits[v].textContent = sim[v]; bits[v].setAttribute("aria-pressed", sim[v] ? "true" : "false"); });
      const code = sel.reduce((a, i) => a * 2 + sim[P.vars[i]], 0);
      const j = remNames.reduce((a, nm) => a * 2 + sim[nm], 0);
      const m = P.vars.reduce((a, v) => a * 2 + sim[v], 0);
      rowEls.forEach((tr, c) => {
        tr.classList.toggle("now", c === code);
        [...tr.querySelectorAll("td.m")].forEach((td, jj) => td.classList.toggle("cur", c === code && jj === j));
      });
      const val = P.on.has(m) ? "1" : P.dc.has(m) ? "X" : "0";
      tryOut.textContent = `minterm ${m}: I${subd(code)} seçilir, F = ${val}`;
    }
    drawMux();
    updateTry();

    // kontrol (alıştırma)
    if (exercise) {
      const bar = el("div", "km-bar");
      const chk = el("button", "btn primary", "Kontrol et");
      const shw = el("button", "link", "Cevabı göster");
      const msg = el("p", "msg");
      msg.setAttribute("aria-live", "polite");
      bar.append(chk, shw);
      host.append(bar, msg);
      const okSet = rs => {
        const v = rs.names[0], cands = { "0": [0, 0], "1": [1, 1], [v]: [0, 1], [v + "'"]: [1, 0] };
        return Object.keys(cands).filter(key => rs.cells.every((c, jj) => c.v === "X" || c.v === cands[key][jj]));
      };
      chk.addEventListener("click", () => {
        let wrong = 0, empty = 0;
        res.forEach((rs, code) => {
          const a = answers[code] || "";
          rowEls[code].classList.remove("ok", "bad");
          if (!a) { empty++; return; }
          const good = okSet(rs).includes(a);
          rowEls[code].classList.add(good ? "ok" : "bad");
          if (!good) wrong++;
        });
        if (empty) { msg.textContent = `${empty} veri girişi henüz seçilmedi.`; msg.className = "msg err"; }
        else if (wrong) { msg.textContent = `${wrong} veri girişi yanlış (kırmızı). Satırdaki daireli mintermlere tekrar bakın.`; msg.className = "msg err"; }
        else { msg.textContent = "Doğru! Çoklayıcı devresi tamam."; msg.className = "msg ok"; }
      });
      shw.addEventListener("click", () => {
        res.forEach((rs, code) => { answers[code] = okSet(rs)[0]; });
        build();
        host.querySelector(".msg").textContent = "Doğru cevap yerleştirildi.";
        host.querySelector(".msg").className = "msg info";
      });
    }

    // tüm seçimlerin karşılaştırması
    if (showCompare && !exercise) {
      const box = el("div", "mx-cmp");
      box.append(el("div", "mx-lbl", "Tüm seçimler (satıra tıklayıp seçin)"));
      const ct = el("table", "mx-t cmp");
      const h = el("tr");
      h.append(el("th", null, "Seçme"));
      for (let c = 0; c < N; c++) h.append(el("th", null, "I" + subd(c)));
      h.append(el("th", null, "Ek kapı"));
      ct.append(h);
      const costs = choices.map(c => muxCost([...Array(N).keys()].map(code => residual(P.vars, P.on, P.dc, c, code))).total);
      const best = Math.min(...costs);
      choices.forEach((c, ci) => {
        const rr = [...Array(N).keys()].map(code => residual(P.vars, P.on, P.dc, c, code));
        const tr = el("tr", ci === choice ? "now" : "");
        tr.tabIndex = 0;
        tr.addEventListener("click", () => { choice = ci; answers = []; build(); });
        tr.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); choice = ci; build(); } });
        tr.append(el("td", "in", c.map(i => P.vars[i]).join("")));
        rr.forEach(rs => { const td = el("td"); tex(td, resTex(rs)); tr.append(td); });
        const cost = muxCost(rr);
        const td = el("td", "cost" + (cost.total === best ? " best" : ""), cost.text);
        tr.append(td);
        ct.append(tr);
      });
      box.append(ct);
      host.append(box);
    }
  }

  if (host.dataset.random === "1") yeniMux(TOHUM.url(tur) || undefined);
  else load({ vars: host.dataset.vars.split(",").map(s => s.trim()), on: new Set(nums(host.dataset.minterms)), dc: new Set(nums(host.dataset.dontcares)) });
}

/* ===================== ADIM ADIM ALIŞTIRMALAR ===================== */
const VAR_NAMES = ["A", "B", "C", "D"];
function randomFunc() {
  for (let t = 0; t < 400; t++) {
    const n = Math.random() < 0.5 ? 3 : 4, N = 1 << n, on = new Set();
    for (let m = 0; m < N; m++) if (Math.random() < 0.45) on.add(m);
    if (on.size < 3 || on.size > N - 2) continue;
    const best = minimalCover(n, on, new Set());
    if (best.count < 2 || best.count > 4) continue;
    return { vars: VAR_NAMES.slice(0, n), n, on, cover: best.cover };
  }
  return { vars: ["A", "B", "C"], n: 3, on: new Set([0, 3, 4, 5]), cover: minimalCover(3, new Set([0, 3, 4, 5]), new Set()).cover };
}
const funcTex = P => "F(" + P.vars.join(",") + ") = " + P.cover.map(c => prodTex(P, litsOf(c, P.n, false))).join(" + ");
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const setEq = (a, b) => a.size === b.size && [...a].every(x => b.has(x));

function bitButtons(row, names, state, onChange) {
  const btns = {};
  names.forEach(v => {
    const w = el("span", "mx-bit");
    const b = el("button", "bit");
    b.type = "button";
    b.addEventListener("click", () => { state[v] ^= 1; paint(); onChange(); });
    w.append(el("span", null, uni(v)), b);
    row.append(w);
    btns[v] = b;
  });
  function paint() { names.forEach(v => { btns[v].textContent = state[v]; btns[v].setAttribute("aria-pressed", state[v] ? "true" : "false"); }); }
  paint();
}

// Ortak iskelet: adım çubuğu, açıklama, gövde, Kontrol et / Sonraki adım / Cevabı göster
function setupWizard(host, make, steps) {
  host.classList.add("wz");
  keepTouch(host);
  host.addEventListener("keydown", e => {
    if (e.key === "Escape") { document.activeElement.blur(); e.stopPropagation(); return; }
    if (e.target.closest("button, select, td.tik") && (e.key === " " || e.key === "Enter")) {
      if (e.target.matches("td.tik")) { e.preventDefault(); e.target.click(); }
      e.stopPropagation();
    }
  });
  let st, cur, done, tohum;
  // Tohumlu üretim: aynı soru kodu (SD-<tür>-<tohum>) her zaman aynı soruyu verir (~/.claude/ders-tasarim/tohum.js)
  const tur = host.dataset.tur || "soru", surum = +(host.dataset.surum || 1);
  function fresh(t) {
    tohum = typeof t === "number" ? t : TOHUM.yeni();
    st = TOHUM.ile(tohum, make); cur = 0; done = []; draw();
  }
  function draw(after) {
    host.replaceChildren();
    const S = steps[cur], last = steps.length - 1;
    const top = el("div", "wz-top");
    const desc = el("div", "wz-desc");
    st.describe(desc);
    const nb = el("button", "btn", TEXT.newProblem);
    nb.addEventListener("click", () => fresh());
    top.append(desc, nb);
    TOHUM.arac(desc, { tur, surum, tohum, yenile: fresh });
    const bar0 = el("ol", "steps");
    steps.forEach((s, i) => {
      const li = el("li", i < cur || done[i] && i !== cur ? "done" : i === cur ? "now" : "");
      li.append(el("span", "n", done[i] ? "✓" : i + 1), document.createTextNode(s.name));
      if (i <= cur || done[i - 1]) {
        li.classList.add("git");
        li.tabIndex = 0;
        li.addEventListener("click", () => { if (i !== cur && (i < cur || done[i - 1])) { cur = i; draw(); } });
        li.addEventListener("keydown", e => { if (e.key === "Enter") li.click(); });
      }
      bar0.append(li);
    });
    const help = el("p", "km-help wz-help");
    help.innerHTML = S.help(st);
    const body = el("div", "wz-body");
    const bar = el("div", "km-bar");
    const chk = el("button", "btn primary", "Kontrol et");
    const nxt = el("button", "btn", "Sonraki adım →");
    const shw = el("button", "link", "Cevabı göster");
    const msg = el("p", "msg");
    msg.setAttribute("aria-live", "polite");
    if (!S.internal && !S.final) bar.append(chk);
    if (cur < last) bar.append(nxt);
    if (!S.internal && !S.final) bar.append(shw);
    host.append(top, bar0, help, body, bar, msg);
    if (window.renderMathInElement) renderMathInElement(help, { delimiters: [{ left: "$", right: "$", display: false }], throwOnError: false });
    const say = (t, kind) => {
      msg.textContent = t || "";
      msg.className = "msg" + (kind ? " " + kind : "");
      if (window.renderMathInElement) renderMathInElement(msg, { delimiters: [{ left: "$", right: "$", display: false }], throwOnError: false });
    };
    const ok = m => { done[cur] = true; say(m || "Doğru.", "ok"); nxt.disabled = false; bar0.children[cur].querySelector(".n").textContent = "✓"; };
    const api = { ok, say, redraw: () => draw() };
    S.render(body, st, api);
    if (S.final) done[cur] = true;
    nxt.disabled = !done[cur];
    chk.addEventListener("click", () => { const r = S.check(st); if (r.ok) ok(r.msg); else say(r.msg, "err"); });
    shw.addEventListener("click", () => { S.show(st); done[cur] = true; draw({ text: "Cevap yerleştirildi. " + (S.after ? S.after(st) : ""), kind: "info" }); });
    nxt.addEventListener("click", () => { cur++; draw(); });
    if (after) say(after.text, after.kind);
    if (window.renderMathInElement) renderMathInElement(msg, { delimiters: [{ left: "$", right: "$", display: false }], throwOnError: false });
  }
  fresh(TOHUM.url(tur) || undefined);
}

/* ---------- Kod çözücüyle rastgele fonksiyon ---------- */
function decSpec(P, conn, gate) {
  const n = P.n, N = 1 << n, pitch = n === 3 ? 26 : 16, bh = N * pitch + 8, bx = 70, by = 14;
  const blocks = [{ id: "d", x: bx, y: by, w: 84, h: bh, label: n + "×" + N + "\nkod\nçözücü", pins: [
    ...P.vars.map((v, i) => ({ n: v, side: "left", at: (i + 1) / (n + 1) })),
    ...[...Array(N).keys()].map(k => ({ n: "D" + k, side: "right", at: (k + 0.5) / N, lbl: String(k) }))] }];
  const terms = P.vars.map((v, i) => ({ id: "in" + v, x: 34, y: by + bh * (i + 1) / (n + 1), s: v, a: "end", dx: -6 }));
  const wires = P.vars.map(v => ["in" + v, "d." + v]);
  const gates = [], lines = [];
  const list = [...conn].sort((a, b) => a - b);
  const k = Math.max(list.length, 1), gh = Math.max(24, hOf(k)), gx = 290;
  const gy = Math.max(by, by + bh / 2 - gh / 2);
  if (gate && list.length) {
    gates.push({ id: "g", t: gate, n: list.length, h: gh, x: gx, y: gy });
    list.forEach((d, j) => wires.push(["d.D" + d, "g.i" + j, { mx: 178 + j * 7 }]));
    terms.push({ id: "F", x: outXOf(gate, gx, gh) + 34, y: gy + gh / 2, s: "F", a: "start", dx: 6 });
    wires.push(["g.o", "F"]);
  }
  for (let d = 0; d < N; d++) if (!conn.has(d)) lines.push(`M${bx + 84} ${by + bh * (d + 0.5) / N}H${bx + 98}`);
  return { w: 420, h: Math.max(by + bh, gy + gh) + 18, blocks, terms, wires, gates, lines };
}

function setupDecoderDrill(host) {
  setupWizard(host, () => {
    const P = randomFunc();
    P.fill = new Set(); P.gate = null; P.conn = new Set(); P.sim = {};
    P.vars.forEach(v => P.sim[v] = 0);
    P.zeros = new Set([...Array(1 << P.n).keys()].filter(m => !P.on.has(m)));
    P.describe = d => {
      const f = el("div", "km-func"); tex(f, funcTex(P));
      d.append(f, el("p", null, `Bu fonksiyonu bir ${P.n}×${1 << P.n} kod çözücü ve tek bir kapıyla gerçekleyin.`));
    };
    return P;
  }, [
    { name: "Mintermleri bul",
      help: P => "İfadeyi her satırda hesaplayın ve $F$ sütununa 1 yazın (hücreye tıklayın). Her çarpım terimi, değişkenlerinin sabit olduğu satırlarda 1'dir.",
      render(body, P) {
        const N = 1 << P.n, per = N > 8 ? 8 : N;
        for (let c = 0; c < N / per; c++) {
          const t = el("table", "dt wz-tt");
          const hr = el("tr");
          P.vars.forEach(v => hr.append(el("th", null, v)));
          hr.append(el("th", null, "m"), el("th", "o", "F"));
          t.append(hr);
          for (let m = c * per; m < (c + 1) * per; m++) {
            const tr = el("tr");
            P.vars.forEach((_, i) => tr.append(el("td", null, (m >> (P.n - 1 - i)) & 1)));
            tr.append(el("td", "mm", m));
            const td = el("td", "o tik" + (P.fill.has(m) ? " one" : ""), P.fill.has(m) ? "1" : "0");
            td.tabIndex = 0;
            td.setAttribute("role", "button");
            td.setAttribute("aria-label", "minterm " + m + ", F = " + (P.fill.has(m) ? 1 : 0));
            td.addEventListener("click", () => {
              if (P.fill.has(m)) P.fill.delete(m); else P.fill.add(m);
              td.textContent = P.fill.has(m) ? "1" : "0"; td.classList.toggle("one", P.fill.has(m));
              t.querySelectorAll("td.bad").forEach(x => x.classList.remove("bad"));
            });
            tr.append(td);
            t.append(tr);
          }
          body.append(t);
        }
      },
      check(P) {
        if (setEq(P.fill, P.on)) return { ok: true, msg: `Doğru: $F = \\sum m(${[...P.on].sort((a, b) => a - b).join(",")})$.` };
        const wrong = [...Array(1 << P.n).keys()].filter(m => P.fill.has(m) !== P.on.has(m)).length;
        return { ok: false, msg: `${wrong} satır yanlış. Terimleri tek tek kontrol edin: her terim hangi satırlarda 1?` };
      },
      show(P) { P.fill = new Set(P.on); }
    },
    { name: "Kapıyı seç",
      help: P => "Kod çözücü her mintermi bir çıkışta üretir. $F$, 1 olduğu çıkışların VEYA'sı ya da 0 olduğu çıkışların VEYADEĞİL'i olarak yazılabilir. Daha az girişli olanı seçin.",
      render(body, P) {
        const box = el("div", "wz-opts");
        [["or", `VEYA kapısı: F'nin 1 olduğu ${P.on.size} çıkış`, `F = D_{${[...P.on].sort((a, b) => a - b).join("}+D_{")}}`],
         ["nor", `VEYADEĞİL kapısı: F'nin 0 olduğu ${P.zeros.size} çıkış`, `F = \\overline{D_{${[...P.zeros].sort((a, b) => a - b).join("}+D_{")}}}`]].forEach(([g, t, f]) => {
          const b = el("button", "opt");
          b.type = "button";
          b.setAttribute("aria-pressed", P.gate === g ? "true" : "false");
          b.append(el("span", "opt-t", t));
          const fx = el("span", "opt-f"); tex(fx, f); b.append(fx);
          b.addEventListener("click", () => { P.gate = g; box.querySelectorAll(".opt").forEach(o => o.setAttribute("aria-pressed", "false")); b.setAttribute("aria-pressed", "true"); });
          box.append(b);
        });
        body.append(box);
      },
      check(P) {
        if (!P.gate) return { ok: false, msg: "Önce bir kapı seçin." };
        const cnt = P.gate === "or" ? P.on.size : P.zeros.size, other = P.gate === "or" ? P.zeros.size : P.on.size;
        if (cnt <= other) return { ok: true, msg: cnt === other ? "İkisi de aynı sayıda giriş ister; bu seçim de doğru." : `Doğru: ${cnt} girişli kapı, ${other} girişliden ucuz.` };
        return { ok: false, msg: `Bu kapı ${cnt} giriş ister; diğeri yalnızca ${other}. Sonuç yine doğru olurdu, ama daha pahalı.` };
      },
      show(P) { P.gate = P.on.size <= P.zeros.size ? "or" : "nor"; }
    },
    { name: "Çıkışları bağla",
      help: P => P.gate === "or" ? "VEYA kapısına, $F$'nin 1 olduğu mintermlerin çıkışlarını bağlayın (aşağıdaki numaralara tıklayın)." : "VEYADEĞİL kapısına, $F$'nin 0 olduğu mintermlerin çıkışlarını bağlayın (aşağıdaki numaralara tıklayın).",
      render(body, P) {
        const col = el("div", "wz-col");
        const chips = el("div", "seg chips wz-chips");
        const svg = sv("svg", { class: "devre wz-svg", role: "img", "aria-label": "Kod çözücü ve kapı" });
        const draw = () => { svg.replaceChildren(); drawCircuit(svg, decSpec(P, P.conn, P.gate || "or")); };
        [...Array(1 << P.n).keys()].forEach(d => {
          const b = el("button", null, "D" + subd(d));
          b.type = "button";
          b.setAttribute("aria-pressed", P.conn.has(d) ? "true" : "false");
          b.addEventListener("click", () => { if (P.conn.has(d)) P.conn.delete(d); else P.conn.add(d); b.setAttribute("aria-pressed", P.conn.has(d) ? "true" : "false"); draw(); });
          chips.append(b);
        });
        col.append(chips, svg);
        body.append(col);
        draw();
      },
      check(P) {
        const target = P.gate === "or" ? P.on : P.zeros;
        if (setEq(P.conn, target)) return { ok: true, msg: "Doğru bağlantı. Son adımda devreyi deneyin." };
        const extra = [...P.conn].filter(d => !target.has(d)).length, miss = [...target].filter(d => !P.conn.has(d)).length;
        return { ok: false, msg: `${miss} eksik, ${extra} fazla bağlantı var.` };
      },
      show(P) { P.conn = new Set(P.gate === "or" ? P.on : P.zeros); }
    },
    { name: "Deneyin", final: true,
      help: P => "Girişleri değiştirin: kod çözücünün hangi çıkışının 1 olduğunu ve kapının çıkışını izleyin. Devre her girişte fonksiyonla aynı değeri vermeli.",
      render(body, P) {
        const col = el("div", "wz-col");
        const row = el("div", "mx-try");
        const out = el("p", "mx-out");
        const svg = sv("svg", { class: "devre wz-svg", role: "img", "aria-label": "Tamamlanmış devre" });
        drawCircuit(svg, decSpec(P, P.conn, P.gate || "or"));
        const upd = () => {
          const m = P.vars.reduce((a, v) => a * 2 + P.sim[v], 0);
          const g = P.gate === "nor" ? (P.conn.has(m) ? 0 : 1) : (P.conn.has(m) ? 1 : 0);
          out.textContent = `D${subd(m)} = 1. Kapı çıkışı ${g}, fonksiyon ${P.on.has(m) ? 1 : 0}: ${g === (P.on.has(m) ? 1 : 0) ? "uyuyor" : "uymuyor"}.`;
        };
        bitButtons(row, P.vars, P.sim, upd);
        col.append(row, out, svg);
        body.append(col);
        upd();
      }
    }
  ]);
}

/* ---------- Öncelikli kodlayıcı ---------- */
function setupPriorityDrill(host) {
  setupWizard(host, () => {
    const n = Math.random() < 0.5 ? 3 : 4;
    const order = shuffle([...Array(n).keys()]);                 // en yüksek öncelik önce
    const names = [...Array(n).keys()].map(i => "D_" + (n - 1 - i));   // en anlamlı bit önce
    const win = m => order.find(i => (m >> i) & 1);
    const xs = [], ys = [], vs = [];
    for (let m = 1; m < (1 << n); m++) { const w = win(m); if ((w >> 1) & 1) xs.push(m); if (w & 1) ys.push(m); vs.push(m); }
    // sıkıştırılmış tablo: hiçbiri, sonra en düşük öncelikliden en yükseğe
    const rows = [{ pat: [...Array(n).keys()].map(() => 0), x: "X", y: "X", V: "0" }];
    [...order].reverse().forEach(w => {
      const r = order.indexOf(w);
      rows.push({ pat: [...Array(n).keys()].map(i => i === w ? 1 : order.indexOf(i) < r ? 0 : "X"), x: String((w >> 1) & 1), y: String(w & 1), V: "1", w });
    });
    const P = { n, order, names, xs, ys, vs, rows, fill: rows.map(() => ({ x: "", y: "", V: "" })), sim: {} };
    names.forEach(v => P.sim[v] = 0);
    P.F = { vars: names, outs: [{ name: "x", on: xs, dc: [0] }, { name: "y", on: ys, dc: [0] }, { name: "V", on: vs }] };
    P.describe = d => {
      const f = el("div", "km-func");
      tex(f, "\\text{Öncelik: }" + order.map(i => "D_" + i).join(" > "));
      d.append(f, el("p", null, `${n} girişli öncelikli kodlayıcı. Çıkış kodu xy, 1 olan en yüksek öncelikli girişin numarasıdır (D₂ → 10). V, en az bir giriş 1 olduğunda 1'dir.`));
    };
    return P;
  }, [
    { name: "Tabloyu doldur",
      help: P => "Her satırda kazanan giriş 1'dir; ondan yüksek öncelikliler 0, düşük öncelikliler X'tir (önemsiz). Çıkış hücrelerine tıklayarak 0, 1 ya da X yazın.",
      render(body, P) {
        const t = el("table", "dt wz-tt");
        const hr = el("tr");
        P.names.forEach(v => { const th = el("th"); tex(th, v); hr.append(th); });
        ["x", "y", "V"].forEach(o => { const th = el("th", "o"); tex(th, o); hr.append(th); });
        t.append(hr);
        P.rows.forEach((r, ri) => {
          const tr = el("tr");
          for (let i = P.n - 1; i >= 0; i--) tr.append(el("td", r.pat[i] === "X" ? "x" : null, r.pat[i]));
          ["x", "y", "V"].forEach(o => {
            const td = el("td", "o tik", P.fill[ri][o] || "·");
            td.tabIndex = 0;
            td.setAttribute("role", "button");
            td.addEventListener("click", () => {
              const seq = ["", "0", "1", "X"];
              P.fill[ri][o] = seq[(seq.indexOf(P.fill[ri][o]) + 1) % 4];
              td.textContent = P.fill[ri][o] || "·";
              tr.classList.remove("bad");
            });
            tr.append(td);
          });
          tr.dataset.ri = ri;
          t.append(tr);
        });
        body.append(t);
      },
      check(P) {
        let wrong = 0;
        P.rows.forEach((r, ri) => {
          const f = P.fill[ri];
          const bad = f.x !== r.x || f.y !== r.y || f.V !== r.V;
          if (bad) wrong++;
          const tr = document.querySelector(`section.present .wz-tt tr[data-ri="${ri}"]`);
          if (tr) tr.classList.toggle("bad", bad);
        });
        return wrong ? { ok: false, msg: `${wrong} satırda hata var (kırmızı). Hiçbir giriş yokken x ve y önemsizdir (X), V = 0.` }
                     : { ok: true, msg: "Tablo doğru. Şimdi x ve y için haritaları çözün; hiç giriş olmayan durum (minterm 0) önemsizdir." };
      },
      show(P) { P.rows.forEach((r, ri) => P.fill[ri] = { x: r.x, y: r.y, V: r.V }); }
    },
    { name: "x haritası", internal: true,
      help: P => "Tablodaki her satır birçok minterme karşılık gelir (X'ler 0 ya da 1 olabilir). $x = 1$ olan bütün mintermleri işaretleyin, minterm 0'a X yazın ve gruplayın.",
      render(body, P, api) {
        const k = el("div", "kmap");
        k.dataset.vars = P.names.join(","); k.dataset.minterms = P.xs.join(","); k.dataset.dontcares = "0";
        body.append(k);
        setupKmap(k, { name: "x", onSolved: () => api.ok("x tamam.") });
      }
    },
    { name: "y haritası", internal: true,
      help: P => "Aynı yöntemle $y$: kazanan girişin numarasının en düşük biti 1 olan mintermler.",
      render(body, P, api) {
        const k = el("div", "kmap");
        k.dataset.vars = P.names.join(","); k.dataset.minterms = P.ys.join(","); k.dataset.dontcares = "0";
        body.append(k);
        setupKmap(k, { name: "y", onSolved: () => api.ok("y tamam.") });
      }
    },
    { name: "Devre", final: true,
      help: P => "$V$ tüm girişlerin VEYA'sıdır. Devreyi VE–VEYA, yalnız VEDEĞİL ya da yalnız VEYADEĞİL olarak görün ve girişleri deneyin.",
      render(body, P) {
        const id = "__oncelik";
        FUNCS[id] = P.F;
        const v = el("div"); v.dataset.ifade = id;
        const col = el("div", "wz-col");
        const row = el("div", "mx-try"), out = el("p", "mx-out");
        const upd = () => {
          const m = P.names.reduce((a, nm) => a * 2 + P.sim[nm], 0);
          if (!m) { out.textContent = "Hiç giriş yok: V = 0, x ve y önemsiz."; return; }
          const w = P.order.find(i => (m >> i) & 1);
          out.textContent = `Kazanan D${subd(w)}: xy = ${(w >> 1) & 1}${w & 1}, V = 1.`;
        };
        bitButtons(row, P.names, P.sim, upd);
        col.append(row, out, v);
        body.append(col);
        setupView(v);
        upd();
      }
    }
  ]);
}

/* ---------- Çoklayıcı ---------- */
function implTable(P, sel, mode, onCell) {
  // mode: "circle" (öğrenci daire çizer) | "answer" (daireler gösterilir, girişler seçilir)
  const k = sel.length, N = 1 << k;
  const res = [...Array(N).keys()].map(code => residual(P.vars, P.on, new Set(), sel, code));
  const names = res[0].names, r = names.length;
  const t = el("table", "mx-t");
  const hr = el("tr");
  hr.append(el("th", null, "Giriş"), el("th", null, sel.map(i => P.vars[i]).join("")));
  for (let j = 0; j < (1 << r); j++) hr.append(el("th", "c", names.join("") + "=" + j.toString(2).padStart(r, "0")));
  if (mode === "answer") hr.append(el("th", null, "Veri girişi"));
  t.append(hr);
  const rowEls = [];
  res.forEach((rs, code) => {
    const tr = el("tr");
    tr.dataset.code = code;
    tr.append(el("td", "in", "I" + subd(code)), el("td", "code", code.toString(2).padStart(k, "0")));
    rs.cells.forEach(c => {
      const circled = mode === "circle" ? P.circ.has(c.m) : P.on.has(c.m);
      const td = el("td", "m " + (circled ? "on" : "off") + (mode === "circle" ? " tik" : ""));
      td.append(el("span", null, c.m));
      if (mode === "circle") {
        td.tabIndex = 0;
        td.setAttribute("role", "button");
        td.setAttribute("aria-label", "minterm " + c.m);
        td.addEventListener("click", () => { onCell(c.m); td.classList.toggle("on", P.circ.has(c.m)); td.classList.toggle("off", !P.circ.has(c.m)); td.classList.remove("bad"); });
      }
      tr.append(td);
    });
    if (mode === "answer") {
      const ex = el("td", "ex");
      const s = document.createElement("select");
      s.setAttribute("aria-label", "I" + code + " veri girişi");
      const v = names[0];
      [["", "seçin"], ["0", "0"], ["1", "1"], [v, v], [v + "'", v + "'"]].forEach(([val, txt]) => { const o = document.createElement("option"); o.value = val; o.textContent = txt; s.append(o); });
      s.value = P.answers[code] || "";
      s.addEventListener("change", () => { P.answers[code] = s.value; tr.classList.remove("ok", "bad"); if (onCell) onCell(); });
      ex.append(s);
      tr.append(ex);
    }
    t.append(tr);
    rowEls.push(tr);
  });
  return { t, res, rowEls, names };
}
const muxOkSet = rs => {
  const v = rs.names[0], cands = { "0": [0, 0], "1": [1, 1], [v]: [0, 1], [v + "'"]: [1, 0] };
  return Object.keys(cands).filter(key => rs.cells.every((c, j) => c.v === "X" || c.v === cands[key][j]));
};

function setupMuxDrill(host) {
  setupWizard(host, () => {
    const P = randomFunc();
    P.k = P.n - 1; P.choices = combosOf(P.n, P.k); P.choice = null; P.circ = new Set(); P.answers = []; P.sim = {};
    P.vars.forEach(v => P.sim[v] = 0);
    P.describe = d => {
      const f = el("div", "km-func"); tex(f, funcTex(P));
      d.append(f, el("p", null, `Bu fonksiyonu bir ${1 << P.k}×1 çoklayıcıyla gerçekleyin: ${P.k} değişken seçme girişlerine, kalan değişken veri girişlerine gider.`));
    };
    return P;
  }, [
    { name: "Seçme girişleri",
      help: P => "Seçme girişlerine gidecek değişkenleri seçin. Her seçim doğru bir devre verir; seçimler yalnızca veri girişlerinin ne kadar basit olacağıyla ayrılır.",
      render(body, P) {
        const seg = el("div", "seg chips");
        P.choices.forEach((c, ci) => {
          const b = el("button", null, c.map(i => P.vars[i]).join(""));
          b.type = "button";
          b.setAttribute("aria-pressed", P.choice === ci ? "true" : "false");
          b.addEventListener("click", () => { P.choice = ci; P.circ = new Set(); P.answers = []; seg.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", "false")); b.setAttribute("aria-pressed", "true"); });
          seg.append(b);
        });
        const lbl = el("span", "mx-lbl", "Seçme girişleri:");
        const row = el("div", "mx-sel"); row.append(lbl, seg);
        body.append(row);
      },
      check(P) {
        if (P.choice == null) return { ok: false, msg: "Önce bir seçim yapın." };
        const sel = P.choices[P.choice], rest = P.vars.filter((_, i) => !sel.includes(i));
        return { ok: true, msg: `Seçme: ${sel.map(i => P.vars[i]).join(", ")}; veri değişkeni ${rest[0]}. Şimdi uygulama tablosunu kurun.` };
      },
      show(P) {
        const costs = P.choices.map(c => muxCost([...Array(1 << P.k).keys()].map(code => residual(P.vars, P.on, new Set(), c, code))).total);
        P.choice = costs.indexOf(Math.min(...costs));
      },
      after: P => "En az ek kapı gerektiren seçim yapıldı."
    },
    { name: "Mintermleri işaretle",
      help: P => "Tabloda her satır bir veri girişi, her sütun veri değişkeninin bir değeridir. $F = 1$ olan mintermlere tıklayıp daire içine alın: ifadenin her terimini tek tek değerlendirin.",
      render(body, P) {
        const { t } = implTable(P, P.choices[P.choice], "circle", m => { if (P.circ.has(m)) P.circ.delete(m); else P.circ.add(m); });
        body.append(t);
      },
      check(P) {
        if (setEq(P.circ, P.on)) return { ok: true, msg: `Doğru: $F = \\sum m(${[...P.on].sort((a, b) => a - b).join(",")})$.` };
        document.querySelectorAll("section.present .mx-t td.tik").forEach(td => {
          const m = +td.textContent; td.classList.toggle("bad", P.circ.has(m) !== P.on.has(m));
        });
        return { ok: false, msg: "Yanlış işaretli mintermler kırmızı çerçeveli." };
      },
      show(P) { P.circ = new Set(P.on); }
    },
    { name: "Veri girişleri",
      help: P => "Her satırı okuyun: iki minterm de daireli ise $1$, hiçbiri değilse $0$; yalnız veri değişkeni 1 iken daireliyse o değişken, yalnız 0 iken daireliyse tümleyeni.",
      render(body, P) {
        const sel = P.choices[P.choice];
        const row = el("div", "mx-row");
        const svg = sv("svg", { class: "devre mx-svg", role: "img", "aria-label": "Çoklayıcı" });
        const draw = () => { svg.replaceChildren(); drawCircuit(svg, muxSpec(P.k, sel.map(i => P.vars[i]), [...Array(1 << P.k).keys()].map(c => P.answers[c] || "?"), "F")); };
        const { t } = implTable(P, sel, "answer", draw);
        row.append(t, svg);
        body.append(row);
        draw();
      },
      check(P) {
        const sel = P.choices[P.choice];
        let wrong = 0, empty = 0;
        [...Array(1 << P.k).keys()].forEach(code => {
          const rs = residual(P.vars, P.on, new Set(), sel, code), a = P.answers[code] || "";
          const tr = document.querySelector(`section.present .mx-t tr[data-code="${code}"]`);
          if (!a) { empty++; return; }
          const good = muxOkSet(rs).includes(a);
          if (!good) wrong++;
          if (tr) { tr.classList.toggle("ok", good); tr.classList.toggle("bad", !good); }
        });
        if (empty) return { ok: false, msg: `${empty} veri girişi henüz seçilmedi.` };
        return wrong ? { ok: false, msg: `${wrong} veri girişi yanlış (kırmızı).` } : { ok: true, msg: "Bütün veri girişleri doğru." };
      },
      show(P) {
        const sel = P.choices[P.choice];
        P.answers = [...Array(1 << P.k).keys()].map(code => muxOkSet(residual(P.vars, P.on, new Set(), sel, code))[0]);
      }
    },
    { name: "Deneyin", final: true,
      help: P => "Girişleri değiştirerek seçilen veri girişini ve çıkışı izleyin. Altta, bu seçimin maliyeti diğer seçimlerle karşılaştırılıyor.",
      render(body, P) {
        const sel = P.choices[P.choice];
        const col = el("div", "wz-col");
        const row = el("div", "mx-try"), out = el("p", "mx-out");
        const svg = sv("svg", { class: "devre mx-svg", role: "img", "aria-label": "Tamamlanmış çoklayıcı devresi" });
        drawCircuit(svg, muxSpec(P.k, sel.map(i => P.vars[i]), P.answers.map(a => a || "?"), "F"));
        const upd = () => {
          const m = P.vars.reduce((a, v) => a * 2 + P.sim[v], 0);
          const code = sel.reduce((a, i) => a * 2 + P.sim[P.vars[i]], 0);
          out.textContent = `Seçilen I${subd(code)} = ${P.answers[code]}; F(${m}) = ${P.on.has(m) ? 1 : 0}.`;
        };
        bitButtons(row, P.vars, P.sim, upd);
        const costs = P.choices.map(c => ({ c, cost: muxCost([...Array(1 << P.k).keys()].map(code => residual(P.vars, P.on, new Set(), c, code))) }));
        const mine = costs[P.choice].cost, best = Math.min(...costs.map(x => x.cost.total));
        const note = el("p", "mx-cost", `Bu seçimde ek kapı: ${mine.text}. ` + costs.map(x => x.c.map(i => P.vars[i]).join("") + ": " + x.cost.text).join("; ") + "." +
          (mine.total === best ? " Sizin seçiminiz en ucuzlardan biri." : " Daha ucuz bir seçim vardı."));
        col.append(row, out, svg, note);
        body.append(col);
        upd();
      }
    }
  ]);
}

/* ===================== DENEME PANELLERİ (simülasyon) ===================== */
const SUBS = "₀₁₂₃₄₅₆₇₈₉";
const subd = s => String(s).replace(/\d/g, d => SUBS[d]);
const LBL = { GT: "A>B", EQ: "A=B", LT: "A<B", Elde: "Elde" };
const lbl = b => LBL[b] || b.replace(/^([A-Za-z]+)(\d+)$/, (_, a, d) => a + subd(d));
const bv = (v, bits) => bits.reduce((a, b) => a * 2 + (v[b] ? 1 : 0), 0);
const setBits = (o, bits, n) => { bits.forEach((b, i) => o[b] = (n >> (bits.length - 1 - i)) & 1); return o; };
const A4 = ["A3", "A2", "A1", "A0"], B4 = ["B3", "B2", "B1", "B0"], S4 = ["S3", "S2", "S1", "S0"];
const D8 = ["D0", "D1", "D2", "D3", "D4", "D5", "D6", "D7"];
const sgn4 = x => x > 7 ? x - 16 : x;

const SIMS = {
  analiz: { in: ["A", "B", "C"], out: ["T1", "T2", "F", "G"],
    f: v => { const T1 = v.A & (1 - v.B), T2 = v.B & v.C; return { T1, T2, F: T1 | T2, G: 1 - (v.A | v.C) }; },
    note: v => "minterm " + bv(v, ["A", "B", "C"]), init: { A: 1 } },
  ex3: { in: ["A", "B", "C", "D"], out: ["w", "x", "y", "z"],
    f: v => { const n = bv(v, ["A", "B", "C", "D"]); return n > 9 ? { w: null, x: null, y: null, z: null } : setBits({}, ["w", "x", "y", "z"], n + 3); },
    note: v => { const n = bv(v, ["A", "B", "C", "D"]); return n > 9 ? `${n}: BCD'de kullanılmaz (önemsiz)` : `BCD ${n} → excess-3 ${n + 3}`; }, init: { C: 1, D: 1 } },
  ha: { in: ["x", "y"], out: ["C", "S"], f: v => ({ C: v.x & v.y, S: v.x ^ v.y }),
    note: v => `${v.x} + ${v.y} = ${(v.x + v.y).toString(2).padStart(2, "0")}₂`, init: { x: 1, y: 1 } },
  fa: { in: ["x", "y", "z"], out: ["C", "S"], f: v => { const s = v.x + v.y + v.z; return { C: s >> 1, S: s & 1 }; },
    note: v => { const s = v.x + v.y + v.z; return `${v.x} + ${v.y} + ${v.z} = ${s} = ${s.toString(2).padStart(2, "0")}₂`; }, init: { x: 1, z: 1 } },
  ripple: { in: [{ name: "A", bits: A4, dec: 1 }, { name: "B", bits: B4, dec: 1 }, "C0"],
    out: [{ name: "Elde", bits: ["C4", "C3", "C2", "C1"] }, { name: "S", bits: S4, dec: 1 }],
    f: v => { const o = {}; let c = v.C0; for (let i = 0; i < 4; i++) { const s = v["A" + i] + v["B" + i] + c; o["S" + i] = s & 1; c = s >> 1; o["C" + (i + 1)] = c; } return o; },
    note: (v, o) => { const a = bv(v, A4), b = bv(v, B4); return `${a} + ${b}${v.C0 ? " + 1" : ""} = ${a + b + v.C0}` + (o.C4 ? " (4 bite sığmaz, C₄ = 1)" : ""); },
    init: { A2: 1, A1: 1, B2: 1, B1: 1, B0: 1 } },
  cla: { in: [{ name: "A", bits: A4, dec: 1 }, { name: "B", bits: B4, dec: 1 }, "C0"],
    out: [{ name: "P", bits: ["P3", "P2", "P1", "P0"] }, { name: "G", bits: ["G3", "G2", "G1", "G0"] }, { name: "Elde", bits: ["C4", "C3", "C2", "C1"] }, { name: "S", bits: S4, dec: 1 }],
    f: v => {
      const o = {}, P = [], G = [];
      for (let i = 0; i < 4; i++) { P[i] = v["A" + i] ^ v["B" + i]; G[i] = v["A" + i] & v["B" + i]; o["P" + i] = P[i]; o["G" + i] = G[i]; }
      const C = [v.C0];
      C[1] = G[0] | (P[0] & C[0]);
      C[2] = G[1] | (P[1] & G[0]) | (P[1] & P[0] & C[0]);
      C[3] = G[2] | (P[2] & G[1]) | (P[2] & P[1] & G[0]) | (P[2] & P[1] & P[0] & C[0]);
      C[4] = G[3] | (P[3] & G[2]) | (P[3] & P[2] & G[1]) | (P[3] & P[2] & P[1] & G[0]) | (P[3] & P[2] & P[1] & P[0] & C[0]);
      for (let i = 1; i <= 4; i++) o["C" + i] = C[i];
      for (let i = 0; i < 4; i++) o["S" + i] = P[i] ^ C[i];
      return o;
    },
    note: (v, o) => `${bv(v, A4)} + ${bv(v, B4)}${v.C0 ? " + 1" : ""} = ${bv(o, S4) + 16 * o.C4}`,
    init: { A2: 1, A1: 1, B2: 1, B1: 1, B0: 1 } },
  addsub: { in: ["M", { name: "A", bits: A4, dec: 1 }, { name: "B", bits: B4, dec: 1 }],
    out: [{ name: "S", bits: S4, dec: 1 }, "C4", "C3", "V"],
    f: v => { const o = {}; let c = v.M; for (let i = 0; i < 4; i++) { const s = v["A" + i] + (v["B" + i] ^ v.M) + c; o["S" + i] = s & 1; c = s >> 1; if (i === 2) o.C3 = c; } o.C4 = c; o.V = o.C4 ^ o.C3; return o; },
    note: (v, o) => { const a = bv(v, A4), b = bv(v, B4), s = bv(o, S4), op = v.M ? "−" : "+";
      return `İşaretsiz: ${a} ${op} ${b}, S = ${s}, C₄ = ${o.C4}. İşaretli: ${sgn4(a)} ${op} ${sgn4(b)}, S = ${sgn4(s)}${o.V ? " (taşma)" : ""}`; },
    init: { M: 1, A2: 1, A0: 1, B1: 1, B0: 1 } },
  bcd: { in: [{ name: "A", bits: A4, dec: 1 }, { name: "B", bits: B4, dec: 1 }],
    out: ["K", { name: "Z", bits: ["Z8", "Z4", "Z2", "Z1"], dec: 1 }, "C", { name: "S", bits: S4, dec: 1 }],
    f: v => { const t = bv(v, A4) + bv(v, B4), o = { K: t >> 4 }; setBits(o, ["Z8", "Z4", "Z2", "Z1"], t & 15);
      o.C = o.K | (o.Z8 & o.Z4) | (o.Z8 & o.Z2); setBits(o, S4, ((t & 15) + (o.C ? 6 : 0)) & 15); return o; },
    note: (v, o) => { const a = bv(v, A4), b = bv(v, B4);
      if (a > 9 || b > 9) return "Girişlerden biri BCD değil (9'dan büyük).";
      return o.C ? `${a} + ${b} = ${a + b}: 0110 eklenir, elde 1, rakam ${bv(o, S4)}` : `${a} + ${b} = ${a + b}: düzeltme gerekmez`; },
    init: { A2: 1, A1: 1, A0: 1, B3: 1 } },
  mult: { in: [{ name: "A", bits: ["A1", "A0"], dec: 1 }, { name: "B", bits: ["B1", "B0"], dec: 1 }],
    out: [{ name: "C", bits: ["C3", "C2", "C1", "C0"], dec: 1 }],
    f: v => { const p00 = v.A0 & v.B0, p10 = v.A1 & v.B0, p01 = v.A0 & v.B1, p11 = v.A1 & v.B1, k1 = p10 & p01;
      return { C0: p00, C1: p10 ^ p01, C2: p11 ^ k1, C3: p11 & k1 }; },
    note: (v, o) => `${bv(v, ["A1", "A0"])} × ${bv(v, ["B1", "B0"])} = ${bv(o, ["C3", "C2", "C1", "C0"])}`,
    init: { A1: 1, A0: 1, B1: 1, B0: 1 } },
  comp: { in: [{ name: "A", bits: A4, dec: 1 }, { name: "B", bits: B4, dec: 1 }],
    out: [{ name: "x", bits: ["x3", "x2", "x1", "x0"] }, "GT", "EQ", "LT"],
    f: v => { const o = {}; for (let i = 0; i < 4; i++) o["x" + i] = 1 - (v["A" + i] ^ v["B" + i]);
      const a = bv(v, A4), b = bv(v, B4); o.GT = +(a > b); o.EQ = +(a === b); o.LT = +(a < b); return o; },
    init: { A3: 1, A1: 1, A0: 1, B3: 1, B0: 1 } },
  dec: { in: ["E", "A", "B", "C"], out: [{ name: "D", label: "D₀…D₇", bits: D8, idx: 1 }],
    f: v => { const n = bv(v, ["A", "B", "C"]), o = {}; D8.forEach((d, k) => o[d] = v.E && k === n ? 1 : 0); return o; },
    note: v => v.E ? `ABC = ${v.A}${v.B}${v.C} → D${subd(bv(v, ["A", "B", "C"]))} = 1` : "E = 0: bütün çıkışlar 0", init: { E: 1, A: 1, C: 1 } },
  decf: { in: ["A", "B", "C"], out: [{ name: "D", label: "D₀…D₇", bits: D8, idx: 1 }, "F1", "F2"],
    f: v => { const n = bv(v, ["A", "B", "C"]), o = {}; D8.forEach((d, k) => o[d] = k === n ? 1 : 0);
      o.F1 = o.D0 | o.D3 | o.D5; o.F2 = o.D1 | o.D2 | o.D6; return o; },
    note: v => "minterm " + bv(v, ["A", "B", "C"]), init: { B: 1, C: 1 } },
  enc: { in: ["D3", "D2", "D1", "D0"], out: ["x", "y", "V"],
    f: v => v.D3 ? { x: 1, y: 1, V: 1 } : v.D2 ? { x: 1, y: 0, V: 1 } : v.D1 ? { x: 0, y: 1, V: 1 } : v.D0 ? { x: 0, y: 0, V: 1 } : { x: null, y: null, V: 0 },
    note: v => { const k = [3, 2, 1, 0].find(i => v["D" + i]); return k == null ? "Hiç giriş yok: V = 0" : `En yüksek öncelikli 1: D${subd(k)}`; },
    init: { D2: 1, D1: 1 } },
  mux: { in: [{ name: "S", label: "S₁S₀", bits: ["S1", "S0"] }, { name: "I", label: "I₀…I₃", bits: ["I0", "I1", "I2", "I3"], idx: 1 }], out: ["Y"],
    f: v => ({ Y: v["I" + bv(v, ["S1", "S0"])] }), note: v => `Seçilen giriş: I${subd(bv(v, ["S1", "S0"]))}`, init: { S1: 1, I2: 1 } },
  muxf: { in: ["A", "B", "C"], out: [{ name: "I", label: "I₀…I₃", bits: ["I0", "I1", "I2", "I3"], idx: 1 }, "F"],
    f: v => { const I = [1 - v.C, v.C, 1, 0]; return { I0: I[0], I1: I[1], I2: I[2], I3: I[3], F: I[2 * v.A + v.B] }; },
    note: v => { const k = 2 * v.A + v.B, m = 4 * v.A + 2 * v.B + v.C;
      return `AB = ${v.A}${v.B}: I${subd(k)} seçilir. Minterm ${m} ${[0, 3, 4, 5].includes(m) ? "fonksiyonda var" : "fonksiyonda yok"}.`; } }
};

const grp = g => typeof g === "string" ? { name: g, bits: [g] } : g;
const simListeners = {};
const simState = {};

function setupSim(host) {
  const id = host.dataset.sim, def = SIMS[id];
  if (!def) return;
  const ins = def.in.map(grp), outs = def.out.map(grp);
  const v = {};
  ins.forEach(g => g.bits.forEach(b => v[b] = (def.init && def.init[b]) || 0));
  simState[id] = v;
  keepTouch(host);
  host.addEventListener("keydown", e => { if (e.target.closest("button") && (e.key === " " || e.key === "Enter")) e.stopPropagation(); });
  host.append(el("div", "sim-t", "Deneyin"));
  const grid = el("div", "sim-grid");
  host.append(grid);
  const outCells = {}, decs = [];
  function row(g, isIn) {
    grid.append(el("span", "sim-l" + (isIn ? "" : " out"), g.label || lbl(g.name)));
    const bits = el("span", "sim-bits");
    g.bits.forEach(b => {
      if (isIn) {
        const bt = el("button", "bit");
        bt.type = "button";
        bt.title = lbl(b);
        bt.addEventListener("click", () => { v[b] ^= 1; update(); });
        bits.append(bt);
        outCells[b] = bt;
      } else {
        const c = el("span", "bit o");
        c.title = lbl(b);
        bits.append(c);
        outCells[b] = c;
      }
    });
    grid.append(bits);
    const d = el("span", "sim-d");
    grid.append(d);
    if (g.dec) decs.push([g, d, isIn]);
  }
  ins.forEach(g => row(g, true));
  grid.append(el("span", "sim-sep"));
  outs.forEach(g => row(g, false));
  const note = el("p", "sim-n");
  host.append(note);
  function update() {
    const o = def.f(v);
    ins.forEach(g => g.bits.forEach(b => {
      outCells[b].textContent = v[b];
      outCells[b].setAttribute("aria-pressed", v[b] ? "true" : "false");
      outCells[b].setAttribute("aria-label", lbl(b) + " = " + v[b]);
    }));
    outs.forEach(g => g.bits.forEach(b => {
      const x = o[b];
      outCells[b].textContent = x == null ? "X" : x;
      outCells[b].classList.toggle("one", x === 1);
      outCells[b].classList.toggle("dc", x == null);
    }));
    decs.forEach(([g, d, isIn]) => {
      const src = isIn ? v : o;
      d.textContent = g.bits.some(b => src[b] == null) ? "" : "= " + bv(src, g.bits);
    });
    note.textContent = def.note ? def.note(v, o) : "";
    (simListeners[id] || []).forEach(f => f(v));
  }
  update();
}

// Doğruluk tablosu, aynı tanımdan üretilir; denemedeki satır vurgulanır
function setupTable(t) {
  const id = t.dataset.sim, def = SIMS[id];
  if (!def) return;
  const fix = {};
  (t.dataset.fix || "").split(",").filter(Boolean).forEach(p => { const [k, val] = p.split("="); fix[k.trim()] = +val; });
  const inBits = def.in.map(grp).flatMap(g => g.bits).filter(b => !(b in fix));
  const outBits = def.out.map(grp).flatMap(g => g.bits);
  const hr = el("tr");
  inBits.forEach(b => hr.append(el("th", null, lbl(b))));
  outBits.forEach(b => hr.append(el("th", "o", lbl(b))));
  t.append(hr);
  const rows = [];
  for (let r = 0; r < (1 << inBits.length); r++) {
    const v = Object.assign({}, fix);
    inBits.forEach((b, i) => v[b] = (r >> (inBits.length - 1 - i)) & 1);
    const o = def.f(v);
    const tr = el("tr");
    inBits.forEach(b => tr.append(el("td", null, v[b])));
    outBits.forEach(b => { const x = o[b]; tr.append(el("td", "o" + (x === 1 ? " one" : "") + (x == null ? " x" : ""), x == null ? "X" : x)); });
    t.append(tr);
    rows.push([v, tr]);
  }
  (simListeners[id] = simListeners[id] || []).push(sv_ => {
    rows.forEach(([v, tr]) => tr.classList.toggle("now", inBits.every(b => v[b] === sv_[b]) && Object.keys(fix).every(k => sv_[k] === fix[k])));
  });
}

/* ===================== START ===================== */
document.querySelectorAll(".reveal .slides > section").forEach(sec => {
  const inner = el("div", "slide-inner");
  while (sec.firstChild) inner.appendChild(sec.firstChild);
  sec.appendChild(inner);
});
// konu slaytları: soru satırını listenin üstüne al (numaralar 1'den başlasın)
document.querySelectorAll("ol.adim").forEach(ol => {
  const wrap = el("div", "adimlar");
  ol.replaceWith(wrap);
  const q = ol.querySelector("li.soru");
  if (q) { const p = el("p", "soru"); p.innerHTML = q.innerHTML; q.remove(); wrap.append(p); }
  wrap.append(ol);
  keepTouch(wrap);
});
if (window.renderMathInElement) {
  renderMathInElement(document.querySelector(".reveal .slides"), {
    // \( … \) ve \[ … \] yeni içerik için (KURALLAR.md §7); $ … $ eski içerikte kalır
    delimiters: [{ left: "$$", right: "$$", display: true }, { left: "\\[", right: "\\]", display: true },
                 { left: "\\(", right: "\\)", display: false }, { left: "$", right: "$", display: false }],
    throwOnError: false
  });
}
document.querySelectorAll("svg.devre[data-devre]").forEach(s => drawCircuit(s));
document.querySelectorAll("div[data-ifade]:not(.haritalar)").forEach(setupView);
document.querySelectorAll(".haritalar").forEach(setupMaps);
document.querySelectorAll(".mx-tasarim").forEach(setupMuxDesign);
document.querySelectorAll(".adimli").forEach(h => ({ kodcozucu: setupDecoderDrill, oncelikli: setupPriorityDrill, cokla: setupMuxDrill })[h.dataset.tur](h));
document.querySelectorAll("table.dt[data-sim]").forEach(setupTable);
document.querySelectorAll(".sim").forEach(setupSim);
document.querySelectorAll(".konu .gorsel").forEach(keepTouch);
document.querySelectorAll(".qm").forEach(setupQM);                 // listens for random problems
document.querySelectorAll(".kmap-random").forEach(setupRandom);
document.querySelectorAll(".qm-random").forEach(setupQMPractice);
document.querySelectorAll(".kmap").forEach(h => setupKmap(h));

Reveal.initialize({
  hash: true,
  slideNumber: "c/t",
  transition: "fade",
  transitionSpeed: "fast",
  width: "100%",
  height: "100%",
  margin: 0,
  minScale: 1,
  maxScale: 1,
  center: false,
  // reveal.js switches narrow screens (<435px) to its scroll view, which breaks the exercise layout
  scrollActivationWidth: null
});

