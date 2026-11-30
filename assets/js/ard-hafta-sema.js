/* =====================================================================
   SAYISAL TASARIM — 6, 8, 11 ve 12. hafta ek şemaları (29/11/2026)
   ard-devre.js'ten SONRA yüklenir; tanımları ARD_DEVRE'ye ekler (çizim: ders.js → drawCircuit).
   Tam ekran: D tuşu ya da çift tıklama (ardisil.js).

   Kurallar: birden çok kapıya giden girişler soldaki dikey hatlardır (tümleyen gerekiyorsa DEĞİL
   kapısıyla sağdaki ikinci hat). Blok şemalarda uzak sinyaller ad etiketiyle bağlanır (aynı ad = aynı tel).
   Slayttaki örnek değerler vurgu rengindedir.
   ===================================================================== */
(() => {
const D = ARD_DEVRE;
const hat = (name, x, y1, y2, label) => ({ name, label: label || name, x, y1, y2 });
function ciftHat(adlar, x0, yTop, yBot) {            // ilk kapı girişi yTop + 52'den aşağıda olmalı
  const S = { buses: [], gates: [], terms: [], wires: [] };
  adlar.forEach((n, i) => {
    const x = x0 + i * 110;
    S.buses.push({ name: n, label: n, x, y1: yTop, y2: yBot },
      { name: n + "n", label: n + "'", x: x + 60, y1: yTop + 20, y2: yBot, lx: x + 66, ly: yTop + 40, la: "start" });
    S.gates.push({ id: "not_" + n, t: "not", x: x + 12, y: yTop + 8 });
    S.terms.push({ id: "ust_" + n, x: x + 60, y: yTop + 20 });
    S.wires.push(["bus:" + n, "not_" + n + ".i0"], ["not_" + n + ".o", "ust_" + n]);
  });
  return S;
}
const ekle = (S, o) => { Object.entries(o).forEach(([k, v]) => { S[k] = (S[k] || []).concat(v); }); return S; };
const kutu = (id, x, y, w, h, label, pins, cls) => ({ ...ardKutu(id, x, y, w, h, label, pins), ...(cls ? { cls } : {}) });

/* ===================== 6. HAFTA ===================== */

/* Elde öngörü üreteci: C1, C2, C3 iki seviyede. Örnek A = 0110, B = 0111, C0 = 0 */
D.claUretec = () => {
  const AD = ["C_0", "P_0", "G_0", "P_1", "G_1", "P_2", "G_2"], DEG = [0, 1, 0, 0, 1, 0, 1];
  const bx = k => 30 + k * 30;
  const buses = AD.map((n, k) => hat(n, bx(k), 30, 470));
  const gates = [
    { id: "o1", t: "or", x: 420, y: 30 }, { id: "a10", t: "and", x: 300, y: 50 },
    { id: "o2", t: "or", n: 3, x: 420, y: 120, cls: "gate vurgu" }, { id: "a21", t: "and", x: 300, y: 135 }, { id: "a22", t: "and", n: 3, x: 300, y: 185 },
    { id: "o3", t: "or", n: 4, x: 420, y: 270, cls: "gate vurgu" }, { id: "a31", t: "and", x: 300, y: 285 }, { id: "a32", t: "and", n: 3, x: 300, y: 335 },
    { id: "a33", t: "and", n: 4, x: 300, y: 395 }
  ];
  const wires = [
    ["bus:G_0", "o1.i0"], ["bus:P_0", "a10.i0"], ["bus:C_0", "a10.i1"], ["a10.o", "o1.i1", { mx: 396 }],
    ["bus:G_1", "o2.i0", { cls: "w vurgu" }], ["bus:P_1", "a21.i0"], ["bus:G_0", "a21.i1"], ["bus:P_1", "a22.i0"], ["bus:P_0", "a22.i1"], ["bus:C_0", "a22.i2"],
    ["a21.o", "o2.i1", { mx: 396 }], ["a22.o", "o2.i2", { mx: 402 }],
    ["bus:G_2", "o3.i0", { cls: "w vurgu" }], ["bus:P_2", "a31.i0"], ["bus:G_1", "a31.i1"], ["bus:P_2", "a32.i0"], ["bus:P_1", "a32.i1"], ["bus:G_0", "a32.i2"],
    ["bus:P_2", "a33.i0"], ["bus:P_1", "a33.i1"], ["bus:P_0", "a33.i2"], ["bus:C_0", "a33.i3"],
    ["a31.o", "o3.i1", { mx: 396 }], ["a32.o", "o3.i2", { mx: 402 }], ["a33.o", "o3.i3", { mx: 408 }],
    ["o1.o", "C1"], ["o2.o", "C2", { cls: "w vurgu" }], ["o3.o", "C3", { cls: "w vurgu" }]
  ];
  const terms = [{ id: "C1", x: 520, y: 50, s: "C_1 = 0", a: "start", dx: 6 }, { id: "C2", x: 520, y: 144, s: "C_2 = 1", a: "start", dx: 6 },
    { id: "C3", x: 520, y: 294, s: "C_3 = 1", a: "start", dx: 6 }];
  const texts = AD.map((n, k) => ({ x: bx(k), y: 490, s: String(DEG[k]), cls: DEG[k] ? "lb vurgu" : "lb" }));
  texts.push({ x: 30, y: 515, s: "A = 0110, B = 0111: G = 0110, P = 0001", a: "start", cls: "lb vurgu" });
  return { w: 640, h: 525, buses, gates, wires, terms, texts };
};

/* Gecikme: dalgalı zincir ve elde öngörülü yapı, birim kapı gecikmeleriyle */
D.claGecikme = () => {
  const blocks = [], wires = [], terms = [], texts = [];
  const TT = (i, x) => kutu("t" + i, x, 60, 80, 56, "TT", [["ci", "right", 88, ""], ["co", "left", 88, ""], ["s", "bottom", x + 40, ""]]);
  [3, 2, 1, 0].forEach((i, k) => blocks.push(TT(i, 110 + k * 130)));
  texts.push({ x: 20, y: 30, s: "Dalgalı:", a: "start", cls: "lb" });
  terms.push({ id: "c0", x: 610, y: 88, s: "C_0", a: "start", dx: 6 });
  wires.push(["c0", "t0.ci"], ["t0.co", "t1.ci"], ["t1.co", "t2.ci"], ["t2.co", "t3.ci"]);
  terms.push({ id: "c4", x: 50, y: 88 }); wires.push(["t3.co", "c4", { cls: "w vurgu" }]);
  [["C_1", 3, 475], ["C_2", 5, 345], ["C_3", 7, 215]].forEach(([n, t, x]) => texts.push({ x, y: 80, s: `${n}: ${t}`, cls: "lb small" }));
  texts.push({ x: 80, y: 80, s: "C_4: 9", cls: "lb small vurgu" });
  [[3, 8], [2, 6], [1, 4], [0, 2]].forEach(([i, t], k) => { terms.push({ id: "s" + i, x: 150 + k * 130, y: 150, o: "v", s: `S_${i}: ${t}`, dy: 18 }); wires.push([`t${i}.s`, "s" + i]); });
  texts.push({ x: 20, y: 205, s: "Elde öngörülü:", a: "start", cls: "lb" });
  blocks.push(kutu("pg", 110, 230, 120, 60, "P_i, G_i", [["i", "left", 260], ["o", "right", 260]]),
    kutu("la", 290, 230, 140, 60, "Elde öngörü", [["i", "left", 260], ["o", "right", 260]], "gate vurgu"),
    kutu("xs", 490, 230, 170, 60, "S_i = P_i ⊕ C_i", [["i", "left", 260]]));
  texts.push({ x: 170, y: 310, s: "1. birim", cls: "lb small" }, { x: 360, y: 310, s: "C_1–C_4: 3. birim", cls: "lb small vurgu" },
    { x: 575, y: 310, s: "toplamlar: 4. birim", cls: "lb small" });
  terms.push({ id: "ab", x: 60, y: 260, s: "A, B", a: "end", dx: -6 });
  wires.push(["ab", "pg.i"], ["pg.o", "la.i"], ["la.o", "xs.i", { cls: "w vurgu" }]);
  texts.push({ x: 340, y: 345, s: "birim: bir kapı gecikmesi; sayılar sinyalin hazır olduğu an", cls: "lb small" });
  return { w: 690, h: 355, blocks, wires, terms, texts };
};

/* 3 × 2 bitlik çarpıcı: A = 101, B = 11 */
D.carpici3x2 = () => {
  const AD = ["A_2", "A_1", "A_0", "B_1", "B_0"], bx = k => 30 + k * 32;
  const buses = AD.map((n, k) => hat(n, bx(k), 30, 380));
  const G = [["A_0", "B_0", 1], ["A_1", "B_0", 0], ["A_2", "B_0", 1], ["A_0", "B_1", 1], ["A_1", "B_1", 0], ["A_2", "B_1", 1]];
  const gates = G.map(([a, b], k) => ({ id: "g" + k, t: "and", x: 230, y: 40 + k * 55, label: a.replace("_", "_") + b }));
  const wires = [], texts = [], terms = [];
  G.forEach(([a, b, v], k) => { wires.push([`bus:${a}`, `g${k}.i0`], [`bus:${b}`, `g${k}.i1`]); texts.push({ x: 290, y: 40 + k * 55 + 36, s: String(v), cls: "lb small vurgu" }); });
  gates.forEach(g => { g.label = undefined; });
  const yo = [100, 130, 160, 215, 245, 275];
  const add = kutu("t", 360, 80, 120, 230, "3 bitlik\ntoplayıcı", [["a0", "left", 100, "a₀"], ["a1", "left", 130, "a₁"], ["a2", "left", 160, "a₂"],
    ["b0", "left", 215, "b₀"], ["b1", "left", 245, "b₁"], ["b2", "left", 275, "b₂"],
    ["s0", "right", 120], ["s1", "right", 180], ["s2", "right", 240], ["co", "right", 300]]);
  wires.push(["g1.o", "t.a0", { mx: 300 }], ["g2.o", "t.a1", { mx: 306 }], ["g3.o", "t.b0", { mx: 312 }], ["g4.o", "t.b1", { mx: 318 }], ["g5.o", "t.b2", { mx: 324 }]);
  terms.push({ id: "z", x: 345, y: 160, s: "0", a: "end", dx: -4 }); wires.push(["z", "t.a2"]);
  terms.push({ id: "C0", x: 560, y: 60, s: "C_0 = 1", a: "start", dx: 6 }, { id: "C1", x: 560, y: 120, s: "C_1 = 1", a: "start", dx: 6 },
    { id: "C2", x: 560, y: 180, s: "C_2 = 1", a: "start", dx: 6 }, { id: "C3", x: 560, y: 240, s: "C_3 = 1", a: "start", dx: 6 },
    { id: "C4", x: 560, y: 300, s: "C_4 = 0", a: "start", dx: 6 });
  wires.push(["g0.o", "C0"], ["t.s0", "C1"], ["t.s1", "C2"], ["t.s2", "C3"], ["t.co", "C4"]);
  texts.push({ x: 30, y: 405, s: "A = 101, B = 11: toplayıcıya 010 ve 101 girer → 111; çarpım 01111 = 15", a: "start", cls: "lb vurgu" });
  const glab = ["A_0B_0", "A_1B_0", "A_2B_0", "A_0B_1", "A_1B_1", "A_2B_1"];
  glab.forEach((s, k) => texts.push({ x: 248, y: 40 + k * 55 + 25, s: s.replace(/_(\d)/g, "_{$1}"), cls: "lb small" }));
  return { w: 660, h: 415, buses, gates, wires, terms, texts, blocks: [add] };
};

/* ===================== 8. HAFTA ===================== */

/* En yüksek saat frekansı: FF → kombinasyonel → FF */
D.ffYol = () => {
  const f1 = ffBlock("f1", 60, 60, "D", "FF₁"), f2 = ffBlock("f2", 470, 60, "D", "FF₂");
  const X = t => 60 + t * 28;
  const lines = [...f1.lines, ...f2.lines,
    "M20 200H450", "M40 200V106H60", "M450 200V106H470",
    { d: `M${X(0)} 250h${3 * 28}v30h${-3 * 28}Z`, cls: "zemin" }, { d: `M${X(3)} 250h${10 * 28}v30h${-10 * 28}Z`, cls: "hucre" },
    { d: `M${X(13)} 250h${2 * 28}v30h${-2 * 28}Z`, cls: "zemin" },
    { d: `M${X(0)} 300V292M${X(0)} 296H${X(15)}M${X(15)} 300V292`, cls: "w vurgu" }];
  return {
    w: 620, h: 335,
    blocks: [f1.block, f2.block, kutu("k", 210, 50, 180, 90, "Kombinasyonel\ndevre", [["i", "left", 76], ["o", "right", 79]])],
    wires: [["f1.Q", "k.i"], ["k.o", "f2.D"]],
    lines, dots: [[40, 200]],
    texts: [{ x: 163, y: 68, s: "t_{pd} = 3", cls: "lb small" }, { x: 300, y: 160, s: "t_{komb} = 10 (en uzun yol)", cls: "lb small" }, { x: 430, y: 72, s: "t_s = 2", cls: "lb small" },
      { x: 20, y: 220, s: "saat", a: "start", cls: "lb small" },
      { x: X(1.5), y: 270, s: "3", cls: "lb small" }, { x: X(8), y: 270, s: "t_{komb} = 10", cls: "lb small" }, { x: X(14), y: 270, s: "2", cls: "lb small" },
      { x: X(7.5), y: 322, s: "T ≥ 15 ns → f_{max} ≈ 66,7 MHz", cls: "lb vurgu" }]
  };
};

/* ===================== 11. HAFTA ===================== */

/* Dalgalı sayıcıda yayılma: 0111 → 1000, t_pd = 10 ns */
D.dalgaliGecikme = () => {
  const x0 = 90, k = 8, X = t => x0 + (t + 5) * k, lines = [], texts = [], rects = [];
  const sat = [["Saat", 40], ["A_0", 90], ["A_1", 135], ["A_2", 180], ["A_3", 225]];
  sat.forEach(([ad, y]) => texts.push({ x: 8, y: y + 5, s: ad, a: "start", cls: "lb" }));
  [0, 10, 20, 30, 40].forEach(t => { lines.push({ d: `M${X(t)} 22V262`, cls: "ince" }); texts.push({ x: X(t), y: 16, s: t + " ns", cls: "lb small" }); });
  const hi = y => y - 12, lo = y => y + 12;
  const tek = (y, parca, v) => { let d = ""; parca.forEach(([t, b], i) => { const yy = b ? hi(y) : lo(y), t2 = i + 1 < parca.length ? parca[i + 1][0] : 50;
    d += (i ? `L${X(t)} ${yy}` : `M${X(t)} ${yy}`) + `L${X(t2)} ${yy}`; }); lines.push({ d, cls: v ? "w vurgu" : "w" }); };
  tek(40, [[-5, 1], [0, 0]]);
  tek(90, [[-5, 1], [10, 0]]); tek(135, [[-5, 1], [20, 0]]); tek(180, [[-5, 1], [30, 0]]); tek(225, [[-5, 0], [40, 1]], true);
  [[0, 90, 135], [10, 135, 180], [20, 180, 225]].forEach(([t, y1, y2]) => lines.push({ d: `M${X(t + 10)} ${lo(y1)}L${X(t + 10)} ${hi(y2)}`, cls: "ince" }));
  const DG = [[-5, 0, "7", 0], [0, 10, "7", 0], [10, 20, "6", 1], [20, 30, "4", 1], [30, 40, "0", 1], [40, 50, "8", 0]];
  texts.push({ x: 8, y: 285, s: "Değer", a: "start", cls: "lb" });
  DG.slice(1).forEach(([a, b, s, ara]) => { if (ara) rects.push({ x: X(a) + 1, y: 268, w: X(b) - X(a) - 2, h: 26, cls: "zemin" });
    texts.push({ x: (X(a) + X(b)) / 2, y: 286, s, cls: ara ? "lb vurgu" : "lb" }); });
  texts.push({ x: X(25), y: 318, s: "ara değerler 6, 4, 0 kısa süre görünür; doğru değer 40 ns sonra", cls: "lb small vurgu" });
  return { w: 520, h: 330, lines, texts, rects };
};

/* Johnson sayıcının kod çözülmesi: sekiz iki girişli VE */
D.johnsonCoz = () => {
  const S = ciftHat(["A", "B", "C", "E"], 30, 30, 520), SEC = 2;
  const K = [["A", 0, "E", 0, "0000"], ["A", 1, "B", 0, "1000"], ["B", 1, "C", 0, "1100"], ["C", 1, "E", 0, "1110"],
    ["A", 1, "E", 1, "1111"], ["A", 0, "B", 1, "0111"], ["B", 0, "C", 1, "0011"], ["C", 0, "E", 1, "0001"]];
  const lit = (n, b) => "bus:" + n + (b ? "" : "n"), ad = (n, b) => n + (b ? "" : "'");
  K.forEach(([p, pb, q, qb, kod], k) => {
    const y = 80 + k * 55, v = k === SEC;
    S.gates.push({ id: "j" + k, t: "and", x: 510, y, cls: v ? "gate vurgu" : "gate" });
    S.wires.push([lit(p, pb), `j${k}.i0`], [lit(q, qb), `j${k}.i1`], [`j${k}.o`, "o" + k, v ? { cls: "w vurgu" } : {}]);
    S.terms.push({ id: "o" + k, x: 600, y: y + 20, s: `${k}: ${kod} (${ad(p, pb)}${ad(q, qb)})`, a: "start", dx: 6 });
  });
  S.texts = [{ x: 30, y: 545, s: "ABCE = 1100: yalnız BC' = 1 (2. durum)", a: "start", cls: "lb vurgu" }];
  return Object.assign(S, { w: 800, h: 555 });
};

/* Kontrol: 2 D flip-flop + 2×4 kod çözücü. D_G1 = T1A3A4, D_G0 = T0S + T1 */
D.kontrolKod = () => {
  const f1 = ffBlock("f1", 430, 50, "D", "G₁"), f0 = ffBlock("f0", 430, 160, "D", "G₀");
  return {
    w: 740, h: 300,
    buses: [hat("S", 30, 40, 240), hat("A3", 60, 40, 240, "A_3"), hat("A4", 90, 40, 240, "A_4"),
      { ...hat("T2", 130, 6, 240, "T_2"), ly: 258 }, { ...hat("T1", 160, 14, 240, "T_1"), ly: 258 }, { ...hat("T0", 190, 22, 240, "T_0"), ly: 258 }],
    gates: [{ id: "g1", t: "and", n: 3, x: 260, y: 60, label: "T_{1}A_{3}A_{4}" }, { id: "g2", t: "and", x: 260, y: 150, label: "T_{0}S" }, { id: "o", t: "or", x: 340, y: 170 }],
    blocks: [f1.block, f0.block, kutu("d", 540, 40, 80, 200, "2×4\nkod\nçözücü", [["a", "left", 66, "G₁"], ["b", "left", 176, "G₀"],
      ["o0", "right", 70, "0"], ["o1", "right", 120, "1"], ["o2", "right", 170, "3"], ["o3", "right", 220, "2"]])],
    wires: [["bus:T1", "g1.i0"], ["bus:A3", "g1.i1"], ["bus:A4", "g1.i2"], ["bus:T0", "g2.i0"], ["bus:S", "g2.i1"],
      ["g2.o", "o.i0", { mx: 325 }], ["bus:T1", "o.i1"], ["g1.o", "f1.D", { mx: 400 }], ["o.o", "f0.D", { mx: 410 }],
      ["f1.Q", "d.a"], ["f0.Q", "d.b"]],
    lines: [...f1.lines, ...f0.lines, "M620 70H650V22H190", "M620 120H670V14H160", "M620 170H690V6H130", "M620 220H632",
      "M420 270H20", "M420 270V96H430", "M420 206H430"],
    dots: [[420, 206]],
    texts: [{ x: 636, y: 225, s: "–", a: "start", cls: "lb small" }, { x: 230, y: 285, s: "saat", a: "start", cls: "lb small" },
      { x: 404, y: 60, s: "D_{G1}", a: "end", cls: "lb small" }, { x: 412, y: 210, s: "D_{G0}", a: "end", cls: "lb small" },
      { x: 560, y: 285, s: "T_0 = 00, T_1 = 01, T_2 = 11", cls: "lb small vurgu" }]
  };
};

/* Kontrol: durum başına bir 4×1 çoklayıcı */
D.kontrolMux = () => {
  const f1 = ffBlock("f1", 410, 70, "D", "G₁"), f0 = ffBlock("f0", 410, 250, "D", "G₀");
  const mux = (id, y) => kutu(id, 250, y, 90, 150, "4×1\nMUX", [...[0, 1, 2, 3].map(k => ["i" + k, "left", y + 22 + k * 35, String(k)]),
    ["s1", y < 100 ? "bottom" : "top", 272, "S1"], ["s0", y < 100 ? "bottom" : "top", 312, "S0"], ["o", "right", y + 75]]);
  const terms = [], wires = [];
  [["0", 52], ["X", 122], ["0", 157]].forEach(([s, y], k) => { terms.push({ id: "m1c" + k, x: 225, y, s, a: "end", dx: -4 }); });
  wires.push(["m1c0", "m1.i0"], ["m1c1", "m1.i2"], ["m1c2", "m1.i3"]);
  [["S", 232, 0], ["1", 267, 1], ["X", 302, 2], ["0", 337, 3]].forEach(([s, y, i]) => { terms.push({ id: "m0c" + i, x: 225, y, s, a: "end", dx: -4 }); wires.push(["m0c" + i, "m0.i" + i]); });
  return {
    w: 600, h: 420,
    blocks: [mux("m1", 30), mux("m0", 210), f1.block, f0.block],
    gates: [{ id: "a", t: "and", x: 110, y: 45, label: "A_{3}A_{4}" }],
    terms: [...terms, { id: "A3", x: 60, y: 55, s: "A_3", a: "end", dx: -6 }, { id: "A4", x: 60, y: 75, s: "A_4", a: "end", dx: -6 }],
    wires: [...wires, ["A3", "a.i0"], ["A4", "a.i1"], ["a.o", "m1.i1", { mx: 215 }], ["m1.o", "f1.D", { mx: 380 }], ["m0.o", "f0.D", { mx: 380 }]],
    lines: [...f1.lines, ...f0.lines,
      "M466 86H490V185H272", "M466 266H510V195H312", "M272 185V180", "M312 195V180", "M272 185V210", "M312 195V210",
      "M400 400H20", "M400 400V116H410", "M400 296H410"],
    dots: [[272, 185], [312, 195], [400, 296]],
    texts: [{ x: 500, y: 180, s: "G_1", a: "start", cls: "lb small" }, { x: 516, y: 210, s: "G_0", a: "start", cls: "lb small" },
      { x: 24, y: 394, s: "saat", a: "start", cls: "lb small" },
      { x: 300, y: 25, s: "G_1'in sonraki değeri", cls: "lb small vurgu" }, { x: 300, y: 380, s: "G_0'ın sonraki değeri", cls: "lb small vurgu" }]
  };
};

/* ===================== 12. HAFTA ===================== */

/* E, F, A örneğinin veri yolu (Mano Şekil 8.10). Uzak sinyaller ad etiketiyle bağlıdır. */
D.efaVeriYolu = () => {
  const fe = ffBlock("fe", 500, 150, "JK", "E"), ff = ffBlock("ff", 500, 260, "JK", "F");
  const et = (id, x, y, s, a = "end") => ({ id, x, y, s, a, dx: a === "end" ? -6 : 6 });
  return {
    w: 660, h: 370,
    blocks: [kutu("k", 70, 60, 110, 200, "Kontrol\nbirimi", [["S", "left", 100, ""], ["A3", "left", 160, ""], ["A4", "left", 220, ""],
      ["T0", "right", 100, ""], ["T1", "right", 160, ""], ["T2", "right", 220, ""]]),
      kutu("a", 470, 20, 170, 110, "A sayacı\nA_4 … A_1", [["clr", "left", 45, "Temizle"], ["say", "left", 105, "Say"], ["ck", "bottom", 610]]),
      fe.block, ff.block],
    gates: [{ id: "g0", t: "and", x: 330, y: 40 }, { id: "g1", t: "and", x: 330, y: 150 }, { id: "g2", t: "and", x: 330, y: 210 }],
    terms: [et("S", 30, 100, "S"), et("A3", 30, 160, "A_3"), et("A4", 30, 220, "A_4"),
      et("T0", 230, 100, "T_0", "start"), et("T1", 230, 160, "T_1", "start"), et("T2", 230, 220, "T_2", "start"),
      et("g0a", 300, 50, "T_0"), et("g0b", 300, 70, "S"), et("g1a", 300, 160, "T_1"), et("g1b", 300, 180, "A_3"),
      et("g2a", 300, 220, "T_1"), et("g2b", 300, 240, "A_3'"),
      et("say", 430, 105, "T_1"), et("fj", 460, 274, "T_2"), et("fk", 460, 310, "T_{0}S")],
    wires: [["S", "k.S"], ["A3", "k.A3"], ["A4", "k.A4"], ["k.T0", "T0"], ["k.T1", "T1"], ["k.T2", "T2"],
      ["g0a", "g0.i0"], ["g0b", "g0.i1"], ["g1a", "g1.i0"], ["g1b", "g1.i1"], ["g2a", "g2.i0"], ["g2b", "g2.i1"],
      ["g0.o", "a.clr", { mx: 430 }], ["say", "a.say"], ["g1.o", "fe.J", { mx: 450 }], ["g2.o", "fe.K", { mx: 450 }],
      ["fj", "ff.J"], ["fk", "ff.K"]],
    lines: [...fe.lines, ...ff.lines, "M20 350H610", "M610 350V130", "M480 350V182H500", "M480 292H500"],
    dots: [[480, 350], [480, 292]],
    texts: [{ x: 400, y: 52, s: "T_{0}S", cls: "lb small vurgu" }, { x: 395, y: 162, s: "J_E", cls: "lb small" }, { x: 395, y: 222, s: "K_E", cls: "lb small" },
      { x: 24, y: 344, s: "saat", a: "start", cls: "lb small" }, { x: 340, y: 300, s: "aynı ad = aynı tel", cls: "lb small" }]
  };
};
})();

