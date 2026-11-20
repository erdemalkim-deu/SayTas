/* Hafta 13–14 — RTL, algoritmik durum makineleri (ASM) ve ASM ile tasarım (Mano, Bölüm 8)
   Alıştırmalar: rtl, asm-izle, kontrol-tasarim, carpici-izle
   Bileşenler:
     <svg class="devre asm" data-asm="mano"></svg>            ASM diyagramı (ASM_DEFS içinde)
     <svg class="devre asm" data-asm="mano" data-sim="mano">  aynı, deneme panelindeki durum vurgulanır
     <table class="ard-t" data-asm-iz="mano"></table>          zamanlama dizisi tablosu
     <table class="ard-t" data-carp="23,19,5"></table>         sıralı çarpıcı sayısal örneği (B, Q, n)
     <svg class="devre" data-asm-blok="1"></svg>               veri yolu / kontrol birimi blok şeması
     <svg class="devre asm" data-asm-ogeler="1"></svg>         ASM öğeleri */
"use strict";

/* ===================== ASM ÇİZİMİ ===================== */
// Ağaç düğümleri: {g: "T_1"} git | {d: "S", ev, t, f} karar | {c: [act], n} koşullu kutu
const asmAct = (txt, f) => ({ txt, do: f || (() => ({})) });
const ASM_SB = 124, ASM_DW = 96, ASM_DH = 46, ASM_GAP = 16;
function asmTextW(lines) { return Math.max(0, ...lines.map(s => String(s).replace(/_\{?(\w+)\}?/g, "$1").length)) * 7.4; }
function asmWidth(n) {
  if (!n || n.g) return 54;
  if (n.c) return Math.max(Math.max(86, asmTextW(n.c.map(a => a.txt)) + 20), asmWidth(n.n));
  const wf = asmWidth(n.f), wt = asmWidth(n.t);
  return Math.max(wf + wt + 14, ASM_DW + 2 * Math.max(wf, wt) - 40);
}
function asmArrow(g, x, y1, y2) { sv("path", { d: `M${x} ${y1}V${y2 - 1}`, class: "w", "marker-end": "url(#asm-uc)" }, g); }
function asmDrawNode(g, n, cx, y, opt) {
  if (n.g) {
    const hot = opt.cur === n.g && false;
    sv("rect", { x: cx - 24, y, width: 48, height: 20, rx: 10, class: "asm-git" + (hot ? " cur" : "") }, g);
    svText(g, cx, y + 14, "→ " + n.g, "middle", "lb small");
    return y + 20;
  }
  if (n.c) {
    const h = 10 + 15 * n.c.length, w = Math.max(86, asmTextW(n.c.map(a => a.txt)) + 20);
    sv("rect", { x: cx - w / 2, y, width: w, height: h, rx: Math.min(h / 2, 14), class: "gate asm-kosul" }, g);
    n.c.forEach((a, i) => svText(g, cx, y + 17 + 15 * i, a.txt, "middle", "lb"));
    asmArrow(g, cx, y + h, y + h + ASM_GAP);
    return asmDrawNode(g, n.n, cx, y + h + ASM_GAP, opt);
  }
  const W = asmWidth(n), wf = asmWidth(n.f), wt = asmWidth(n.t);
  const cy = y + ASM_DH / 2, hx = ASM_DW / 2;
  sv("path", { d: `M${cx} ${y}L${cx + hx} ${cy}L${cx} ${y + ASM_DH}L${cx - hx} ${cy}Z`, class: "gate asm-karar" }, g);
  svText(g, cx, cy + 4, n.d, "middle", "lb");
  const lx = cx - W / 2 + wf / 2, rx = cx + W / 2 - wt / 2, cy2 = y + ASM_DH + 14;
  sv("path", { d: `M${cx - hx} ${cy}H${lx}V${cy2 - 1}`, class: "w", "marker-end": "url(#asm-uc)" }, g);
  sv("path", { d: `M${cx + hx} ${cy}H${rx}V${cy2 - 1}`, class: "w", "marker-end": "url(#asm-uc)" }, g);
  svText(g, cx - hx - 6, cy - 5, "0", "end", "lb small");
  svText(g, cx + hx + 6, cy - 5, "1", "start", "lb small");
  return Math.max(asmDrawNode(g, n.f, lx, cy2, opt), asmDrawNode(g, n.t, rx, cy2, opt));
}
// spec: {blocks: [{name, code, acts: [act], tree}]}, opt: {cur}
function drawASM(svg, spec, opt = {}) {
  svg.replaceChildren();
  const defs = sv("defs", {}, svg);
  const mk = sv("marker", { id: "asm-uc", viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: "auto" }, defs);
  sv("path", { d: "M0 0L10 5L0 10Z", class: "asm-uc" }, mk);
  const g = sv("g", {}, svg);
  let x = 14, bottom = 0;
  spec.blocks.forEach(b => {
    const bw = Math.max(ASM_SB + 24, asmWidth(b.tree)) + 26;
    const cx = x + bw / 2, y0 = 34;
    const acts = b.acts.length ? b.acts : [];
    const h = Math.max(28, 12 + 15 * acts.length);
    asmArrow(g, cx, 10, y0);
    sv("rect", { x: cx - ASM_SB / 2, y: y0, width: ASM_SB, height: h, class: "gate asm-durum" + (opt.cur === b.name ? " cur" : "") }, g);
    svText(g, cx - ASM_SB / 2 - 3, y0 + 13, b.name, "end", "lb");
    if (b.code) svText(g, cx + ASM_SB / 2 + 3, y0 + 11, b.code, "start", "lb tiny");
    acts.forEach((a, i) => svText(g, cx, y0 + 18 + 15 * i, a.txt, "middle", "lb"));
    asmArrow(g, cx, y0 + h, y0 + h + ASM_GAP);
    bottom = Math.max(bottom, asmDrawNode(g, b.tree, cx, y0 + h + ASM_GAP, opt));
    x += bw;
  });
  const W = x + 4, H = bottom + 10;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.style.maxWidth = Math.round(W * 1.45) + "px";
  svg.setAttribute("role", "img");
}
// Bir saat kenarı: blok eylemleri + ağaçtaki koşullu eylemler, hepsi eski değerlerle hesaplanır
function asmStep(spec, cur, R, I) {
  const b = spec.blocks.find(x => x.name === cur);
  const upd = {};
  b.acts.forEach(a => Object.assign(upd, a.do(R, I)));
  let n = b.tree;
  while (!n.g) {
    if (n.c) { n.c.forEach(a => Object.assign(upd, a.do(R, I))); n = n.n; }
    else n = n.ev(R, I) ? n.t : n.f;
  }
  return { next: n.g, R: Object.assign({}, R, upd) };
}

/* ===================== MANO ÖRNEĞİ (Bölüm 8.4) ===================== */
const abit = (x, i) => (x >> i) & 1;
const ASM_DEFS = {};
ASM_DEFS.mano = {
  blocks: [
    { name: "T_0", code: "00", acts: [], tree: { d: "S", ev: (R, I) => I.S, f: { g: "T_0" },
      t: { c: [asmAct("A ← 0", () => ({ A: 0 })), asmAct("F ← 0", () => ({ F: 0 }))], n: { g: "T_1" } } } },
    { name: "T_1", code: "01", acts: [asmAct("A ← A + 1", R => ({ A: (R.A + 1) & 15 }))],
      tree: { d: "A_3", ev: R => abit(R.A, 2),
        f: { c: [asmAct("E ← 0", () => ({ E: 0 }))], n: { g: "T_1" } },
        t: { c: [asmAct("E ← 1", () => ({ E: 1 }))], n: { d: "A_4", ev: R => abit(R.A, 3), f: { g: "T_1" }, t: { g: "T_2" } } } } },
    { name: "T_2", code: "11", acts: [asmAct("F ← 1", () => ({ F: 1 }))], tree: { g: "T_0" } }
  ]
};
ASM_DEFS.blok = {   // ASM bloğu örneği (tek blok)
  blocks: [{ name: "T_1", acts: [asmAct("A ← A + 1")], tree: { d: "E", f: { g: "T_2" },
    t: { c: [asmAct("R ← 0")], n: { d: "F", f: { g: "T_3" }, t: { g: "T_4" } } } } }]
};
ASM_DEFS.carpici = {
  blocks: [
    { name: "T_0", code: "00", acts: [], tree: { d: "S", f: { g: "T_0" }, t: { c: [asmAct("A ← 0, C ← 0"), asmAct("P ← n")], n: { g: "T_1" } } } },
    { name: "T_1", code: "01", acts: [asmAct("P ← P − 1")], tree: { d: "Q_0", f: { g: "T_2" }, t: { c: [asmAct("A ← A + B,"), asmAct("C ← C_{out}")], n: { g: "T_2" } } } },
    { name: "T_2", code: "10", acts: [asmAct("shr CAQ, C ← 0")], tree: { d: "Z", f: { g: "T_1" }, t: { g: "T_0" } } }
  ]
};
const MANO_CODES = { T_0: [0, 0], T_1: [0, 1], T_2: [1, 1] };
ARD_SIMS.mano = {
  in: ["S"], state: ["G1", "G0", "A4", "A3", "A2", "A1", "E", "F"],
  labels: { G1: "G_1", G0: "G_0", A4: "A_4", A3: "A_3", A2: "A_2", A1: "A_1" },
  init: { A4: 1, A2: 1 }, initIn: { S: 1 },
  next(v, s) {
    const name = s.G1 ? "T_2" : s.G0 ? "T_1" : "T_0";
    const A = s.A4 * 8 + s.A3 * 4 + s.A2 * 2 + s.A1;
    const r = asmStep(ASM_DEFS.mano, name, { A, E: s.E, F: s.F }, { S: v.S });
    const [G1, G0] = MANO_CODES[r.next];
    return { G1, G0, A4: abit(r.R.A, 3), A3: abit(r.R.A, 2), A2: abit(r.R.A, 1), A1: abit(r.R.A, 0), E: r.R.E, F: r.R.F };
  },
  note: (v, s) => {
    const name = s.G1 ? "T2" : s.G0 ? "T1" : "T0";
    return `Şu an ${name}, A = ${s.A4}${s.A3}${s.A2}${s.A1} (${s.A4 * 8 + s.A3 * 4 + s.A2 * 2 + s.A1}), E = ${s.E}, F = ${s.F}.` +
      (name === "T1" ? ` Kenarda A artar; karar kutuları A'nın ŞİMDİKİ değerine (A₃ = ${s.A3}, A₄ = ${s.A4}) bakar.` : name === "T0" ? (v.S ? " S = 1: kenarda A ve F temizlenir." : " S = 0: bekleniyor.") : " Kenarda F ← 1 ve T0'a dönüş.");
  }
};
function manoTrace(A0, E0, F0) {
  const rows = [{ st: "T_0", A: A0, E: E0, F: F0 }];
  let st = "T_0", R = { A: A0, E: E0, F: F0 };
  for (let k = 0; k < 30; k++) {
    const r = asmStep(ASM_DEFS.mano, st, R, { S: 1 });
    st = r.next; R = r.R;
    rows.push({ st, A: R.A, E: R.E, F: R.F });
    if (st === "T_0") break;
  }
  return rows;
}

/* ===================== SIRALI ÇARPICI ===================== */
function multTrace(B, Q, n) {
  const mask = (1 << n) - 1, pw = n.toString(2).length;
  let C = 0, A = 0, P = n;
  const rows = [{ kind: "ilk", lbl: "Başlangıç", C, A, Q, P }];
  for (let it = 0; it < n; it++) {
    const q0 = Q & 1;
    P--;
    if (q0) { const s = A + B; C = s >> n; A = s & mask; }
    rows.push({ kind: "ekle", q0, lbl: q0 ? "Q₀ = 1: A ← A + B, P ← P − 1" : "Q₀ = 0: P ← P − 1", C, A, Q, P });
    Q = (Q >> 1) | ((A & 1) << (n - 1));
    A = (A >> 1) | (C << (n - 1));
    C = 0;
    rows.push({ kind: "kaydir", lbl: "CAQ sağa kaydır" + (P === 0 ? " (P = 0: bitti)" : ""), C, A, Q, P });
  }
  return { rows, pw, n, B, Q0: rows[0].Q, A, Q };
}

/* ===================== STATİK BİLEŞENLER ===================== */
function setupAsmStatic() {
  document.querySelectorAll("svg.asm[data-asm]").forEach(svg => {
    const spec = ASM_DEFS[svg.dataset.asm];
    if (!spec) return;
    if (!svg.getAttribute("aria-label")) svg.setAttribute("aria-label", "ASM diyagramı");
    const simId = svg.dataset.sim;
    if (simId && ARD_SIMS[simId]) {
      const def = ARD_SIMS[simId];
      const nm = s => s.G1 ? "T_2" : s.G0 ? "T_1" : "T_0";
      drawASM(svg, spec, { cur: nm(def.init || {}) });
      (ardSimListeners[simId] = ardSimListeners[simId] || []).push((code, v, s) => drawASM(svg, spec, { cur: nm(s) }));
    } else drawASM(svg, spec);
  });
  document.querySelectorAll("table[data-asm-iz]").forEach(t => {
    const rows = manoTrace(10, 0, 0);
    const hr = el("tr");
    hr.append(el("th", null, "Kenar"), el("th", "sep", "Durum"), el("th", "sep", "A₄A₃A₂A₁"), el("th", null, "A"), el("th", "sep", "E"), el("th", null, "F"), el("th", "sep", "Açıklama"));
    t.append(hr);
    rows.forEach((r, k) => {
      const tr = el("tr");
      const prev = rows[k - 1];
      let why = k === 0 ? "S = 1 bekleniyor (A, E rastgele)" : prev.st === "T_0" ? "A ← 0, F ← 0" : prev.st === "T_2" ? "F ← 1, T0'a dön" :
        `A ← A + 1; önceki A₃ = ${abit(prev.A, 2)} → E ← ${abit(prev.A, 2)}` + (r.st === "T_2" ? "; A₄ = 1 → T2" : "");
      tr.append(el("td", null, k), el("td", "sep", uni(r.st)), el("td", "sep", bstr(r.A, 4)), el("td", "dim", r.A), el("td", "sep", r.E), el("td", null, r.F), el("td", "sep dim", why));
      t.append(tr);
    });
  });
  document.querySelectorAll("table[data-carp]").forEach(t => {
    const [B, Q, n] = t.dataset.carp.split(",").map(Number);
    const tr0 = multTrace(B, Q, n);
    const hr = el("tr");
    hr.append(el("th", null, "İşlem"), el("th", "sep", "C"), el("th", null, "A"), el("th", null, "Q"), el("th", "sep", "P"));
    t.append(hr);
    tr0.rows.forEach(r => {
      const tr = el("tr");
      tr.append(el("td", "dim", r.lbl), el("td", "sep", r.C), el("td", null, bstr(r.A, n)), el("td", null, bstr(r.Q, n)), el("td", "sep", bstr(r.P, tr0.pw)));
      t.append(tr);
    });
    const tr = el("tr");
    const td = el("td", null, `Çarpım AQ = ${bstr(tr0.A, n)}${bstr(tr0.Q, n)} = ${B} × ${Q} = ${B * Q}`);
    td.colSpan = 5; td.style.textAlign = "left";
    tr.append(td); t.append(tr);
  });
  document.querySelectorAll("svg[data-asm-blok]").forEach(svg => {
    drawCircuit(svg, {
      w: 480, h: 190,
      blocks: [
        { id: "k", x: 30, y: 40, w: 130, h: 110, label: "Kontrol\nbirimi", pins: [{ n: "o1", side: "right", at: 0.3 }, { n: "i1", side: "right", at: 0.75 }, { n: "in", side: "left", at: 0.5 }, { n: "clk", side: "bottom", at: 0.5 }] },
        { id: "v", x: 300, y: 40, w: 150, h: 110, label: "Veri yolu\n(yazmaçlar,\nmikro işlemler)", pins: [{ n: "i1", side: "left", at: 0.3 }, { n: "o1", side: "left", at: 0.75 }, { n: "clk", side: "bottom", at: 0.5 }, { n: "din", side: "top", at: 0.5 }] }
      ],
      terms: [{ id: "S", x: 4, y: 95, s: "" }, { id: "ck", x: 240, y: 178, o: "v" }, { id: "dd", x: 375, y: 12, o: "v", s: "veri girişi", dy: -2 }],
      wires: [["k.o1", "v.i1"], ["v.o1", "k.i1"], ["S", "k.in"], ["ck", "k.clk", { my: 172 }], ["ck", "v.clk", { my: 172 }], ["dd", "v.din"]],
      texts: [{ x: 230, y: 64, s: "kontrol sinyalleri →" }, { x: 230, y: 115, s: "← durum sinyalleri" }, { x: 12, y: 86, s: "S", cls: "lb" }, { x: 240, y: 188, s: "ortak saat" }]
    });
  });
  document.querySelectorAll("svg[data-carp-blok]").forEach(svg => {
    drawCircuit(svg, {
      w: 500, h: 215,
      blocks: [
        { id: "k", x: 14, y: 14, w: 96, h: 64, label: "Kontrol\nbirimi", small: true, pins: [{ n: "z", side: "right", at: 0.75 }, { n: "s", side: "top", at: 0.5 }] },
        { id: "b", x: 170, y: 14, w: 130, h: 28, label: "B (çarpılan)", small: true, pins: [{ n: "o", side: "bottom", at: 0.5 }] },
        { id: "t", x: 170, y: 72, w: 130, h: 30, label: "Paralel toplayıcı", small: true, pins: [{ n: "b", side: "top", at: 0.5 }, { n: "o", side: "bottom", at: 0.5 }, { n: "co", side: "left", at: 0.5 }, { n: "a", side: "right", at: 0.5 }] },
        { id: "c", x: 60, y: 140, w: 34, h: 28, label: "C", pins: [{ n: "i", side: "top", at: 0.5 }] },
        { id: "a", x: 110, y: 140, w: 150, h: 28, label: "A", pins: [{ n: "i", side: "top", at: 0.6 }, { n: "o", side: "top", at: 0.9 }] },
        { id: "q", x: 276, y: 140, w: 150, h: 28, label: "Q (çarpan)", small: true, pins: [{ n: "q0", side: "right", at: 0.5 }] },
        { id: "p", x: 340, y: 14, w: 100, h: 28, label: "P sayacı", small: true, pins: [{ n: "o", side: "bottom", at: 0.5 }] },
        { id: "zd", x: 340, y: 72, w: 100, h: 28, label: "P = 0 ?", small: true, pins: [{ n: "i", side: "top", at: 0.5 }, { n: "o", side: "bottom", at: 0.8 }] }
      ],
      terms: [{ id: "S", x: 62, y: 2, o: "v" }, { id: "Q0", x: 470, y: 154, s: "Q_0", a: "start", dx: 4 }, { id: "Z", x: 420, y: 122, o: "v", s: "Z", dy: 0, dx: 10 }],
      wires: [["b.o", "t.b"], ["t.o", "a.i"], ["t.co", "c.i"], ["a.o", "t.a", { via: [[245, 122], [318, 122], [318, 87]] }], ["q.q0", "Q0"], ["p.o", "zd.i"], ["zd.o", "Z"], ["S", "k.s"]],
      texts: [{ x: 70, y: 10, s: "S", cls: "lb" }, { x: 350, y: 196, s: "C, A, Q birlikte sağa kaydırılır →" }, { x: 130, y: 81, s: "C_{out}" }, { x: 14, y: 200, s: "durum sinyalleri: Q₀, Z", a: "start" }]
    });
  });
  document.querySelectorAll("svg[data-asm-ogeler]").forEach(svg => {
    svg.replaceChildren();
    svg.setAttribute("viewBox", "0 0 470 150");
    svg.style.maxWidth = "700px";
    const g = sv("g", {}, svg);
    sv("rect", { x: 20, y: 40, width: 120, height: 44, class: "gate asm-durum" }, g);
    svText(g, 17, 54, "T_3", "end", "lb"); svText(g, 143, 52, "011", "start", "lb tiny");
    svText(g, 80, 60, "R ← 0", "middle", "lb"); svText(g, 80, 76, "Başla", "middle", "lb");
    svText(g, 80, 110, "durum kutusu", "middle", "lb small");
    sv("path", { d: "M235 34L290 62L235 90L180 62Z", class: "gate asm-karar" }, g);
    svText(g, 235, 66, "x = 1?", "middle", "lb"); svText(g, 176, 56, "0", "end", "lb small"); svText(g, 294, 56, "1", "start", "lb small");
    svText(g, 235, 110, "karar kutusu", "middle", "lb small");
    sv("rect", { x: 330, y: 44, width: 120, height: 36, rx: 16, class: "gate asm-kosul" }, g);
    svText(g, 390, 66, "A ← A + 1", "middle", "lb");
    svText(g, 390, 110, "koşullu kutu", "middle", "lb small");
    svText(g, 390, 126, "(karar kutusunun bir çıkışında)", "middle", "lb tiny");
  });
}
document.addEventListener("DOMContentLoaded", setupAsmStatic);

/* ===================== ORTAK: ikili sayı girişi ===================== */
const binOK = (s, val, w) => (s || "").replace(/\s/g, "") === bstr(val, w);
function binCell(store, key, w) {
  const td = el("td");
  const i = numInput(() => store[key], x => store[key] = x, w + 1);
  i.dataset.k = key;
  i.setAttribute("aria-label", key);
  td.append(i);
  return td;
}
function markInputs(host, list) {   // list: [key, ok]
  let wrong = 0;
  list.forEach(([k, ok]) => {
    const i = host.querySelector(`[data-k="${CSS.escape(k)}"]`);
    if (i) { i.classList.toggle("bad", !ok); i.classList.toggle("okc", ok); }
    if (!ok) wrong++;
  });
  return wrong;
}

/* ===================== ALIŞTIRMA: RTL ===================== */
ARD_TUR.rtl = host => {
  const OPS = [
    (a, b) => ({ tex: `R_${a} \\leftarrow R_${b}`, f: R => R[b] }),
    (a, b) => ({ tex: `R_${a} \\leftarrow R_${a} + R_${b}`, f: R => (R[a] + R[b]) & 15 }),
    (a, b) => ({ tex: `R_${a} \\leftarrow R_${a} - R_${b}`, f: R => (R[a] - R[b]) & 15 }),
    a => ({ tex: `R_${a} \\leftarrow R_${a} + 1`, f: R => (R[a] + 1) & 15 }),
    a => ({ tex: `R_${a} \\leftarrow R_${a} - 1`, f: R => (R[a] - 1) & 15 }),
    a => ({ tex: `R_${a} \\leftarrow \\overline{R_${a}}`, f: R => ~R[a] & 15 }),
    (a, b) => ({ tex: `R_${a} \\leftarrow R_${a} \\wedge R_${b}`, f: R => R[a] & R[b] }),
    (a, b) => ({ tex: `R_${a} \\leftarrow R_${a} \\vee R_${b}`, f: R => R[a] | R[b] }),
    (a, b) => ({ tex: `R_${a} \\leftarrow R_${a} \\oplus R_${b}`, f: R => R[a] ^ R[b] }),
    a => ({ tex: `R_${a} \\leftarrow \\text{shl}\\; R_${a}`, f: R => (R[a] << 1) & 15 }),
    a => ({ tex: `R_${a} \\leftarrow \\text{shr}\\; R_${a}`, f: R => R[a] >> 1 })
  ];
  setupWizard(host, () => {
    const R0 = { 1: rnd(16), 2: rnd(16), 3: rnd(16) };
    const x = rnd(2);
    const steps = [];
    let R = Object.assign({}, R0);
    const swapAt = rnd(4);
    for (let k = 1; k <= 4; k++) {
      let ops;
      if (k - 1 === swapAt) {
        const [a, b] = shuffle([1, 2, 3]);
        ops = [{ dst: a, ...OPS[0](a, b) }, { dst: b, ...OPS[0](b, a) }];
      } else {
        const cnt = 1 + rnd(2), dsts = shuffle([1, 2, 3]).slice(0, cnt);
        ops = dsts.map(a => { const b = pick([1, 2, 3].filter(z => z !== a)); return { dst: a, ...pick(OPS)(a, b) }; });
      }
      const cond = k > 1 && rnd(3) === 0 ? (rnd(2) ? "x" : "\\overline{x}") : null;
      const active = cond == null || (cond === "x" ? x === 1 : x === 0);
      const nr = Object.assign({}, R);
      if (active) ops.forEach(o => nr[o.dst] = o.f(R));
      steps.push({ k, ops, cond, active, R: nr });
      R = nr;
    }
    const P = { R0, x, steps, ans: {} };
    P.describe = d => {
      const p = el("p", null, `Dört bitlik yazmaçlar: R1 = ${bstr(R0[1], 4)}, R2 = ${bstr(R0[2], 4)}, R3 = ${bstr(R0[3], 4)}; giriş x = ${x}. Her saat kenarında bir kontrol sinyali (T1, T2, …) etkindir.`);
      d.append(p);
    };
    return P;
  }, [
    { name: "Aktarımları uygula",
      help: () => "Her satırdaki kontrol koşulu doğruysa aktarımlar <b>aynı kenarda, eski değerlerle</b> yapılır (virgül = eşzamanlı). Koşul yanlışsa yazmaçlar değişmez. Sonuçları 4 bitlik ikili sayı olarak yazın (ör. 0110). Toplama/çıkarma 4 bitte, taşma atılarak.",
      render(body, P) {
        const t = el("table", "ard-t");
        const hr = el("tr");
        hr.append(el("th", null, "Kenar"), el("th", "sep", "Aktarım"), el("th", "sep", "R1"), el("th", null, "R2"), el("th", null, "R3"));
        t.append(hr);
        const r0 = el("tr");
        r0.append(el("td", null, 0), el("td", "sep dim", "başlangıç"), el("td", "sep", bstr(P.R0[1], 4)), el("td", null, bstr(P.R0[2], 4)), el("td", null, bstr(P.R0[3], 4)));
        t.append(r0);
        P.steps.forEach(s => {
          const tr = el("tr");
          const st = el("td", "sep");
          st.style.textAlign = "left";
          tex(st, (s.cond ? s.cond + "\\," : "") + `T_${s.k}:\\; ` + s.ops.map(o => o.tex).join(",\\; "));
          tr.append(el("td", null, s.k), st);
          [1, 2, 3].forEach((r, j) => { const td = binCell(P.ans, s.k + "R" + r, 4); if (!j) td.className = "sep"; tr.append(td); });
          t.append(tr);
        });
        body.append(t);
      },
      check(P) {
        const list = [];
        P.steps.forEach(s => [1, 2, 3].forEach(r => list.push([s.k + "R" + r, binOK(P.ans[s.k + "R" + r], s.R[r], 4)])));
        const w = markInputs(host, list);
        if (!w) return { ok: true, msg: "Doğru! Eşzamanlı aktarımda (ör. takas) her hedef, kenardan ÖNCEKİ değerlerle hesaplanır." };
        return { ok: false, msg: `${w} değer yanlış ya da boş (kırmızı). İpucu: koşulu (x ya da x') sağlanmayan satırda hiçbir yazmaç değişmez.` };
      },
      show(P) { P.steps.forEach(s => [1, 2, 3].forEach(r => P.ans[s.k + "R" + r] = bstr(s.R[r], 4))); }
    },
    { name: "Açıklama", final: true,
      help: () => "Her kenarda hesaplanan değerler (onluk karşılıklarıyla):",
      render(body, P) {
        const t = el("table", "ard-t");
        const hr = el("tr");
        hr.append(el("th", null, "Kenar"), el("th", "sep", "Etkin mi?"), el("th", "sep", "R1"), el("th", null, "R2"), el("th", null, "R3"));
        t.append(hr);
        P.steps.forEach(s => {
          const tr = el("tr");
          tr.append(el("td", null, s.k), el("td", "sep dim", s.active ? "evet" : `hayır (x = ${P.x})`));
          [1, 2, 3].forEach((r, j) => tr.append(el("td", j ? null : "sep", `${bstr(s.R[r], 4)} (${s.R[r]})`)));
          t.append(tr);
        });
        body.append(t);
      }
    }
  ]);
};

/* ===================== ALIŞTIRMA: ASM izleme ===================== */
function randomTraceASM() {
  for (let tries = 0; tries < 200; tries++) {
    const inc = rnd(3) > 0, i = rnd(4);
    let j = rnd(4); if (j === i) j = (i + 1 + rnd(3)) & 3;
    const tog = rnd(3) === 0;
    const init = rnd(16), e0 = rnd(2);
    const t2clr = rnd(2) === 0;
    const nm = k => "A_" + (k + 1);
    const spec = { blocks: [
      { name: "T_0", acts: [], tree: { d: "S", ev: (R, I) => I.S, f: { g: "T_0" },
        t: { c: [asmAct(`A ← ${bstr(init, 4)}`, () => ({ A: init })), asmAct("F ← 0", () => ({ F: 0 }))], n: { g: "T_1" } } } },
      { name: "T_1", acts: [inc ? asmAct("A ← A + 1", R => ({ A: (R.A + 1) & 15 })) : asmAct("A ← A − 1", R => ({ A: (R.A + 15) & 15 }))],
        tree: { d: nm(i), ev: R => abit(R.A, i),
          f: { g: "T_1" },
          t: { c: [tog ? asmAct("E ← E'", R => ({ E: 1 - R.E })) : asmAct("E ← 1", () => ({ E: 1 }))],
            n: { d: nm(j), ev: R => abit(R.A, j), f: { g: "T_1" }, t: { g: "T_2" } } } } },
      { name: "T_2", acts: t2clr ? [asmAct("F ← 1", () => ({ F: 1 })), asmAct("E ← 0", () => ({ E: 0 }))] : [asmAct("F ← 1", () => ({ F: 1 }))], tree: { g: "T_0" } }
    ] };
    const R0 = { A: rnd(16), E: e0, F: rnd(2) };
    const rows = [{ st: "T_0", ...R0 }];
    let st = "T_0", R = R0;
    for (let k = 0; k < 14; k++) {
      const r = asmStep(spec, st, R, { S: 1 }); st = r.next; R = r.R;
      rows.push({ st, ...R });
      if (st === "T_0") break;
    }
    if (st !== "T_0" || rows.length < 6 || rows.length > 11) continue;
    if (!rows.some(r => r.E !== rows[0].E)) continue;
    return { spec, rows };
  }
  return null;
}
ARD_TUR["asm-izle"] = host => {
  setupWizard(host, () => {
    const { spec, rows } = randomTraceASM();
    const P = { spec, rows, ans: {} };
    P.describe = d => d.append(el("p", null, `Başlangıçta durum T0, A = ${bstr(rows[0].A, 4)}, E = ${rows[0].E}, F = ${rows[0].F}. S = 1 sürekli. A = A₄A₃A₂A₁ (A₁ en anlamsız bit). Devre T0'a dönene kadar izleyin.`));
    return P;
  }, [
    { name: "Diyagramı izle",
      help: () => "Her kenardan sonraki durumu ve yazmaçları yazın. Bir bloktaki <b>bütün</b> işlemler (durum kutusu + seçilen yoldaki koşullu kutular) aynı kenarda olur; karar kutuları kenardan <b>önceki</b> değerlere bakar. Durum hücresine tıklayın; A'yı 4 bit ikili yazın.",
      render(body, P) {
        const row = el("div", "ard-row");
        const svg = sv("svg", { class: "devre asm" });
        drawASM(svg, P.spec);
        svg.style.flex = "1 1 24em";
        const t = el("table", "ard-t");
        const hr = el("tr");
        hr.append(el("th", null, "Kenar"), el("th", "sep", "Durum"), el("th", "sep", "A"), el("th", "sep", "E"), el("th", null, "F"));
        t.append(hr);
        P.rows.forEach((r, k) => {
          const tr = el("tr");
          tr.append(el("td", null, k));
          if (k === 0) { tr.append(el("td", "sep", "T₀"), el("td", "sep", bstr(r.A, 4)), el("td", "sep", r.E), el("td", null, r.F)); t.append(tr); return; }
          const ds = el("td", "sep"); ds.dataset.k = k + "st";
          cycleCell(ds, ["T₀", "T₁", "T₂"], () => P.ans[k + "st"], v => P.ans[k + "st"] = v);
          const a = binCell(P.ans, k + "A", 4); a.className = "sep";
          const e = el("td", "sep"); e.dataset.k = k + "E"; cycleCell(e, ["0", "1"], () => P.ans[k + "E"], v => P.ans[k + "E"] = v);
          const f = el("td"); f.dataset.k = k + "F"; cycleCell(f, ["0", "1"], () => P.ans[k + "F"], v => P.ans[k + "F"] = v);
          tr.append(ds, a, e, f);
          t.append(tr);
        });
        row.append(t, svg);
        body.append(row);
      },
      check(P) {
        const list = [];
        P.rows.forEach((r, k) => {
          if (!k) return;
          list.push([k + "st", P.ans[k + "st"] === uni(r.st)], [k + "A", binOK(P.ans[k + "A"], r.A, 4)], [k + "E", P.ans[k + "E"] === String(r.E)], [k + "F", P.ans[k + "F"] === String(r.F)]);
        });
        let w = 0;
        list.forEach(([key, ok]) => {
          const n = host.querySelector(`[data-k="${key}"]`);
          if (!n) return;
          n.classList.toggle("bad", !ok);
          if (!ok) w++;
        });
        if (!w) return { ok: true, msg: "Doğru! Karar kutuları eski değerlere baktığı için A artarken alınan karar bir adım geriden gelir." };
        const first = P.rows.findIndex((r, k) => k && !(P.ans[k + "st"] === uni(r.st) && binOK(P.ans[k + "A"], r.A, 4) && P.ans[k + "E"] === String(r.E) && P.ans[k + "F"] === String(r.F)));
        return { ok: false, msg: `${w} hücre yanlış ya da boş. İlk hatalı satır: ${first}. kenar.` };
      },
      show(P) { P.rows.forEach((r, k) => { if (k) { P.ans[k + "st"] = uni(r.st); P.ans[k + "A"] = bstr(r.A, 4); P.ans[k + "E"] = String(r.E); P.ans[k + "F"] = String(r.F); } }); }
    },
    { name: "Sonuç", final: true,
      help: () => "Doğru zamanlama dizisi:",
      render(body, P) {
        const t = el("table", "ard-t");
        const hr = el("tr");
        hr.append(el("th", null, "Kenar"), el("th", "sep", "Durum"), el("th", "sep", "A"), el("th", null, "(onluk)"), el("th", "sep", "E"), el("th", null, "F"));
        t.append(hr);
        P.rows.forEach((r, k) => {
          const tr = el("tr");
          tr.append(el("td", null, k), el("td", "sep", uni(r.st)), el("td", "sep", bstr(r.A, 4)), el("td", "dim", r.A), el("td", "sep", r.E), el("td", null, r.F));
          t.append(tr);
        });
        body.append(t);
      }
    }
  ]);
};

/* ===================== ALIŞTIRMA: kontrol birimi tasarımı ===================== */
function randomCtrlASM() {
  for (let tries = 0; tries < 300; tries++) {
    const n = rnd(2) ? 3 : 4;
    const vars = ["x", "y"];
    const S = range(n);
    const tree = i => {
      const r = rnd(10);
      const others = S.filter(z => z !== i);
      if (r < 2) return { g: pick(S) };
      if (r < 7) { const v = pick(vars); let a = pick(S), b = pick(S); if (a === b) b = pick(others.filter(z => z !== a).length ? others.filter(z => z !== a) : others); return { d: v, t: { g: a }, f: { g: b } }; }
      const v1 = pick(vars), v2 = vars.find(z => z !== v1);
      const a = pick(S), b = pick(S), c = pick(S);
      if (a === b && b === c) return undefined;
      return rnd(2) ? { d: v1, t: { g: a }, f: { d: v2, t: { g: b }, f: { g: c } } } : { d: v1, t: { d: v2, t: { g: a }, f: { g: b } }, f: { g: c } };
    };
    const trees = S.map(i => tree(i));
    if (trees.some(t => t === undefined)) continue;
    // ulaşılabilirlik
    const seen = new Set([0]), q = [0];
    const tgts = t => t.g != null ? [t.g] : [...tgts(t.t), ...tgts(t.f)];
    while (q.length) { const s = q.shift(); tgts(trees[s]).forEach(z => { if (!seen.has(z)) { seen.add(z); q.push(z); } }); }
    if (seen.size < n) continue;
    if (trees.filter(t => t.d).length < 2) continue;
    // kenarlar: {from, lits: [[var, val]], to}
    const edges = [];
    const walk = (i, t, lits) => { if (t.g != null) edges.push({ from: i, lits, to: t.g }); else { walk(i, t.t, [...lits, [t.d, 1]]); walk(i, t.f, [...lits, [t.d, 0]]); } };
    trees.forEach((t, i) => walk(i, t, []));
    edges.forEach((e, k) => { e.id = k; e.tex = `T_${e.from}` + e.lits.map(([v, b]) => b ? v : `\\overline{${v}}`).join(""); });
    const nameTree = t => t.g != null ? { g: "T_" + t.g } : { d: t.d, t: nameTree(t.t), f: nameTree(t.f) };
    const spec = { blocks: S.map(i => ({ name: "T_" + i, code: bstr(i, 2), acts: [], tree: nameTree(trees[i]) })) };
    const nextOf = (i, x, y) => { let t = trees[i]; while (t.g == null) t = (t.d === "x" ? x : y) ? t.t : t.f; return t.g; };
    return { n, trees, edges, spec, nextOf };
  }
}
ARD_TUR["kontrol-tasarim"] = host => {
  setupWizard(host, () => {
    const P = randomCtrlASM();
    P.sel = range(P.n).map(() => new Set());
    P.ans = {};
    P.solved = {};
    P.describe = d => d.append(el("p", null, `${P.n} durumlu bir kontrol biriminin ASM diyagramı (girişler x, y). Kontrol mantığını önce durum başına bir flip-flop (one-hot), sonra ikili kodlamayla (G₁G₀, kodlar kutuların sağında) tasarlayın.`));
    return P;
  }, [
    { name: "One-hot denklemler",
      help: () => "Durum başına bir D flip-flop: $T_i$'ye giren her ok, $D_{T_i}$'ye bir terim ekler (kaynak durum × yol üzerindeki koşullar). Her denklem için doğru terimleri seçin.",
      render(body, P) {
        const row = el("div", "ard-row");
        const svg = sv("svg", { class: "devre asm" }); drawASM(svg, P.spec); svg.style.flex = "1 1 26em";
        const col = el("div", "ard-col");
        range(P.n).forEach(i => {
          const line = el("div", "ard-prow");
          const lb = el("span", "ard-eq"); tex(lb, `D_{T_${i}} =`); line.append(lb);
          const seg = el("div", "seg chips");
          P.edges.forEach(e => {
            const b = el("button"); b.type = "button";
            tex(b, e.tex);
            b.setAttribute("aria-pressed", P.sel[i].has(e.id) ? "true" : "false");
            b.addEventListener("click", () => { if (P.sel[i].has(e.id)) P.sel[i].delete(e.id); else P.sel[i].add(e.id); b.setAttribute("aria-pressed", P.sel[i].has(e.id) ? "true" : "false"); line.classList.remove("bad"); });
            seg.append(b);
          });
          line.append(seg);
          line.dataset.k = "oh" + i;
          col.append(line);
        });
        row.append(col, svg);
        body.append(row);
      },
      check(P) {
        let w = 0;
        range(P.n).forEach(i => {
          const want = new Set(P.edges.filter(e => e.to === i).map(e => e.id));
          const ok = setEq(want, P.sel[i]);
          const ln = host.querySelector(`[data-k="oh${i}"]`);
          if (ln) ln.style.background = ok ? "" : "var(--err-bg)";
          if (!ok) w++;
        });
        return w ? { ok: false, msg: `${w} denklem yanlış. Her T_i için: hangi oklar T_i'de bitiyor ve o okların yolundaki karar kutusu çıkışları neler?` }
          : { ok: true, msg: "Doğru. One-hot'ta her denklem doğrudan diyagramdan okunur; sadeleştirme gerekmez." };
      },
      show(P) { range(P.n).forEach(i => P.sel[i] = new Set(P.edges.filter(e => e.to === i).map(e => e.id))); }
    },
    { name: "Durum tablosu",
      help: P => `İkili kodlama: $T_i$ durumunun kodu $G_1G_0 = i$. Her şimdiki durum ve $x, y$ için sonraki durumun kodunu yazın.${P.n === 3 ? " (11 kodu kullanılmıyor.)" : ""}`,
      render(body, P) {
        const t = el("table", "ard-t");
        const hr = el("tr");
        hr.append(el("th", null, "Durum"), el("th", null, "G₁"), el("th", null, "G₀"), el("th", "sep", "x"), el("th", null, "y"), el("th", "sep", "G₁(t+1)"), el("th", null, "G₀(t+1)"));
        t.append(hr);
        range(P.n).forEach(i => range(4).forEach(c => {
          const tr = el("tr");
          tr.append(el("td", "dim", c ? "" : uni("T_" + i)), el("td", null, i >> 1), el("td", null, i & 1), el("td", "sep", c >> 1), el("td", null, c & 1));
          ["1", "0"].forEach((b, j) => {
            const key = i + "-" + c + "-" + b, td = el("td", j ? "" : "sep");
            td.dataset.k = key;
            cycleCell(td, ["0", "1"], () => P.ans[key], v => P.ans[key] = v);
            tr.append(td);
          });
          t.append(tr);
        }));
        const row = el("div", "ard-row");
        const svg = sv("svg", { class: "devre asm" }); drawASM(svg, P.spec); svg.style.flex = "1 1 22em";
        row.append(t, svg);
        body.append(row);
      },
      check(P) {
        let w = 0;
        range(P.n).forEach(i => range(4).forEach(c => {
          const nx = P.nextOf(i, c >> 1, c & 1);
          ["1", "0"].forEach(b => {
            const key = i + "-" + c + "-" + b, want = String(b === "1" ? nx >> 1 : nx & 1);
            const ok = P.ans[key] === want;
            const td = host.querySelector(`[data-k="${key}"]`);
            if (td) td.classList.toggle("bad", !ok);
            if (!ok) w++;
          });
        }));
        return w ? { ok: false, msg: `${w} hücre yanlış ya da boş. Karar kutusunda olmayan bir giriş, o durumda sonucu etkilemez (iki satır aynı olur).` }
          : { ok: true, msg: "Doğru. Şimdi D_G1 ve D_G0'ı haritalarla sadeleştirin." };
      },
      show(P) { range(P.n).forEach(i => range(4).forEach(c => { const nx = P.nextOf(i, c >> 1, c & 1); P.ans[i + "-" + c + "-1"] = String(nx >> 1); P.ans[i + "-" + c + "-0"] = String(nx & 1); })); }
    },
    { name: "Haritalar",
      help: P => `$D_{G_1} = G_1(t+1)$ ve $D_{G_0} = G_0(t+1)$; değişkenler $G_1, G_0, x, y$.${P.n === 3 ? " Kullanılmayan 11 durumunun satırları önemsizdir (X)." : ""}`,
      render(body, P) {
        const box = el("div", "ard-kmaps");
        [1, 0].forEach(b => {
          const on = [], dc = [];
          range(16).forEach(m => {
            const i = m >> 2, c = m & 3;
            if (i >= P.n) { dc.push(m); return; }
            const nx = P.nextOf(i, c >> 1, c & 1);
            if ((b ? nx >> 1 : nx & 1)) on.push(m);
          });
          const d = el("div", "kmap");
          d.dataset.vars = "G_1,G_0,x,y"; d.dataset.minterms = on.join(","); if (dc.length) d.dataset.dontcares = dc.join(",");
          box.append(d);
          setupKmap(d, { name: `D_{G_${b}}`, onSolved: () => { P.solved[b] = true; } });
        });
        body.append(box);
      },
      check(P) { return P.solved[1] && P.solved[0] ? { ok: true, msg: "Doğru." } : { ok: false, msg: "İki harita da çözülmeli (haritalardaki “Çözümü kontrol et”)." }; },
      show(P) { P.solved[1] = P.solved[0] = true; }
    },
    { name: "Karşılaştır", final: true,
      help: () => "İki gerçeklemenin özeti:",
      render(body, P) {
        const col = el("div", "ard-col");
        col.append(el("p", "not", `One-hot: ${P.n} flip-flop, kod çözücü yok:`));
        range(P.n).forEach(i => { const e = el("div", "ard-eq"); const ts = P.edges.filter(x => x.to === i).map(x => x.tex); tex(e, `D_{T_${i}} = ` + (ts.length ? ts.join(" + ") : "0")); col.append(e); });
        col.append(el("p", "not", "İkili kodlama: 2 flip-flop + 2×4 kod çözücü (T₀…T₃ çıkışları):"));
        [1, 0].forEach(b => {
          const on = new Set(), dc = new Set();
          range(16).forEach(m => { const i = m >> 2, c = m & 3; if (i >= P.n) { dc.add(m); return; } const nx = P.nextOf(i, c >> 1, c & 1); if (b ? nx >> 1 : nx & 1) on.add(m); });
          const best = minimalCover(4, on, dc);
          const e = el("div", "ard-eq");
          tex(e, `D_{G_${b}} = ` + (best.cover.length ? best.cover.map(c => termTex(c, ["G_1", "G_0", "x", "y"])).join(" + ") : "0"));
          col.append(e);
        });
        body.append(col);
      }
    }
  ]);
};

/* ===================== ALIŞTIRMA: sıralı çarpıcı ===================== */
ARD_TUR["carpici-izle"] = host => {
  setupWizard(host, () => {
    const n = rnd(2) ? 4 : 5, top = 1 << n;
    let B, Q;
    do { B = 2 + rnd(top - 2); Q = 2 + rnd(top - 2); } while (popcount(Q) < 2 || popcount(Q) === n);
    const T = multTrace(B, Q, n);
    const P = { n, B, Q, T, ans: {} };
    P.describe = d => d.append(el("p", null, `n = ${n} bit. Çarpılan B = ${bstr(B, n)} (${B}), çarpan Q = ${bstr(Q, n)} (${Q}). Başlangıç: C = 0, A = ${"0".repeat(n)}, P = ${bstr(n, T.pw)}.`));
    return P;
  }, [
    { name: "Tabloyu doldur",
      help: P => `T1'de: $P \\leftarrow P - 1$ ve $Q_0 = 1$ ise $A \\leftarrow A + B$ (elde C'ye). T2'de: $C, A, Q$ birlikte bir bit sağa kaydırılır, $C \\leftarrow 0$. Değerleri ikili yazın (A, Q: ${P.n} bit; P: ${P.T.pw} bit). Gri hücreler değişmeyen değerlerdir.`,
      render(body, P) {
        const n = P.n, pw = P.T.pw;
        const t = el("table", "ard-t");
        const hr = el("tr");
        hr.append(el("th", null, "İşlem"), el("th", "sep", "C"), el("th", null, "A"), el("th", null, "Q"), el("th", "sep", "P"));
        t.append(hr);
        P.T.rows.forEach((r, k) => {
          const tr = el("tr");
          const lab = k === 0 ? "Başlangıç" : r.kind === "ekle" ? `T1: Q₀ = ${P.T.rows[k - 1].Q & 1}` : "T2: CAQ sağa kaydır";
          tr.append(el("td", "dim", lab));
          if (k === 0) { tr.append(el("td", "sep", "0"), el("td", null, bstr(0, n)), el("td", null, bstr(r.Q, n)), el("td", "sep", bstr(r.P, pw))); t.append(tr); return; }
          const c = el("td", "sep");
          if (r.kind === "ekle") { c.dataset.k = k + "C"; cycleCell(c, ["0", "1"], () => P.ans[k + "C"], v => P.ans[k + "C"] = v); }
          else { c.textContent = "0"; c.classList.add("dim"); }
          tr.append(c, binCell(P.ans, k + "A", n));
          if (r.kind === "ekle") tr.append(el("td", "dim", bstr(r.Q, n)));
          else tr.append(binCell(P.ans, k + "Q", n));
          if (r.kind === "ekle") { const p = binCell(P.ans, k + "P", pw); p.className = "sep"; tr.append(p); }
          else tr.append(el("td", "sep dim", bstr(r.P, pw)));
          t.append(tr);
        });
        body.append(t);
      },
      check(P) {
        const n = P.n, pw = P.T.pw, list = [];
        P.T.rows.forEach((r, k) => {
          if (!k) return;
          list.push([k + "A", binOK(P.ans[k + "A"], r.A, n)]);
          if (r.kind === "ekle") list.push([k + "C", P.ans[k + "C"] === String(r.C)], [k + "P", binOK(P.ans[k + "P"], r.P, pw)]);
          else list.push([k + "Q", binOK(P.ans[k + "Q"], r.Q, n)]);
        });
        let w = 0;
        list.forEach(([key, ok]) => { const x = host.querySelector(`[data-k="${key}"]`); if (x) { x.classList.toggle("bad", !ok); if (x.tagName === "INPUT") x.classList.toggle("okc", ok); } if (!ok) w++; });
        return w ? { ok: false, msg: `${w} değer yanlış ya da boş. Kaydırmada C, A'nın en anlamlı bitine; A'nın en anlamsız biti Q'nun en anlamlı bitine girer.` }
          : { ok: true, msg: `Doğru! Çarpım AQ = ${bstr(P.T.A, n)}${bstr(P.T.Q, n)} = ${P.B * P.Q} = ${P.B} × ${P.Q}.` };
      },
      show(P) {
        P.T.rows.forEach((r, k) => { if (!k) return; P.ans[k + "A"] = bstr(r.A, P.n); if (r.kind === "ekle") { P.ans[k + "C"] = String(r.C); P.ans[k + "P"] = bstr(r.P, P.T.pw); } else P.ans[k + "Q"] = bstr(r.Q, P.n); });
      }
    },
    { name: "Sonuç", final: true,
      help: () => "Tam tablo ve çarpım:",
      render(body, P) {
        const t = el("table", "ard-t");
        t.dataset.carp = `${P.B},${P.Q},${P.n}`;
        // statik üreticiyle aynı tablo
        const T = P.T, n = P.n;
        const hr = el("tr"); hr.append(el("th", null, "İşlem"), el("th", "sep", "C"), el("th", null, "A"), el("th", null, "Q"), el("th", "sep", "P")); t.append(hr);
        T.rows.forEach(r => { const tr = el("tr"); tr.append(el("td", "dim", r.lbl), el("td", "sep", r.C), el("td", null, bstr(r.A, n)), el("td", null, bstr(r.Q, n)), el("td", "sep", bstr(r.P, T.pw))); t.append(tr); });
        const p = el("p", "ard-box", `AQ = ${bstr(T.A, n)} ${bstr(T.Q, n)} = ${T.A * (1 << n) + T.Q} = ${P.B} × ${P.Q}`);
        body.append(t, p);
      }
    }
  ]);
};

/* ===================== 11. HAFTA EK ÖRNEKLERİ (yazmaçsız ASM'ler) ===================== */
// Mealy ve Moore çıkışlarının ASM'deki yeri
ASM_DEFS.cikislar = {
  blocks: [
    { name: "S_0", acts: [], tree: { d: "x", f: { g: "S_0" }, t: { g: "S_1" } } },
    { name: "S_1", acts: [asmAct("Hazır = 1")], tree: { d: "x", f: { g: "S_0" }, t: { c: [asmAct("Yaz = 1")], n: { g: "S_1" } } } }
  ]
};
// Trafik ışığı denetleyicisi: x = yan yolda araç var
ASM_DEFS.trafik = {
  blocks: [
    { name: "S_0", code: "00", acts: [asmAct("AnaY, YanK")], tree: { d: "x", f: { g: "S_0" }, t: { g: "S_1" } } },
    { name: "S_1", code: "01", acts: [asmAct("AnaS, YanK")], tree: { g: "S_2" } },
    { name: "S_2", code: "11", acts: [asmAct("AnaK, YanY")], tree: { d: "x", f: { g: "S_3" }, t: { g: "S_2" } } },
    { name: "S_3", code: "10", acts: [asmAct("AnaK, YanS")], tree: { g: "S_0" } }
  ]
};
// Tahtada çözelim: üç durumlu denetleyici (girişler S ve x)
ASM_DEFS.uclu = {
  blocks: [
    { name: "T_0", code: "00", acts: [], tree: { d: "S", f: { g: "T_0" }, t: { g: "T_1" } } },
    { name: "T_1", code: "01", acts: [asmAct("Bekle = 1")], tree: { d: "x", f: { g: "T_1" }, t: { g: "T_2" } } },
    { name: "T_2", code: "10", acts: [asmAct("Bitti = 1")], tree: { g: "T_0" } }
  ]
};
// Trafik ışığı, iki satıra bölünmüş hâli (projeksiyonda daha büyük görünsün)
ASM_DEFS.trafik1 = { blocks: ASM_DEFS.trafik.blocks.slice(0, 2) };
ASM_DEFS.trafik2 = { blocks: ASM_DEFS.trafik.blocks.slice(2, 4) };

