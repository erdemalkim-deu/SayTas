/* =====================================================================
   SAYISAL TASARIM — 7. hafta kombinasyonel blok şemaları (29/11/2026)
   ard-devre.js'ten SONRA yüklenir; tanımları ARD_DEVRE'ye ekler, çizimi ard-devre.js yapar
   (ders.js → drawCircuit). Tam ekran: D tuşu ya da çift tıklama (ardisil.js).

   Kurallar (ard-devre.js ile aynı):
   - Girişler soldaki dikey HATLARDIR; tümleyen gereken her giriş bir DEĞİL kapısıyla
     hemen sağındaki ikinci hatta çevrilir (A, A', B, B', …). Kapılar girişlerini tellerle alır.
   - Her şemada slayttaki örnek vurgu rengiyle işaretlidir; değerler slayt metniyle aynıdır.
   ===================================================================== */
(() => {
const D = ARD_DEVRE;
const egik = (x, y, yatay = true) => yatay ? `M${x - 5} ${y + 7}L${x + 5} ${y - 7}` : `M${x - 7} ${y + 5}L${x + 7} ${y - 5}`;

/* Giriş hatları: her ad için düz hat ve DEĞİL kapısıyla tümleyen hattı (ad + "n").
   adlar: ["A", "B"] → hatlar A (x0), A' (x0+60), B (x0+110), B' (x0+170) …
   İlk kapı girişi yTop + 52'den aşağıda olmalı: tümleyen etiketleri yTop + 40'tadır. */
function ciftHat(adlar, x0, yTop, yBot, sp = {}) {
  const S = { buses: [], gates: [], terms: [], wires: [] }, X = {};
  adlar.forEach((n, i) => {
    const x = x0 + i * 110;
    X[n] = x; X[n + "n"] = x + 60;
    S.buses.push({ name: n, label: n, x, y1: yTop, y2: yBot },
      { name: n + "n", label: n + "'", x: x + 60, y1: yTop + 20, y2: yBot, lx: x + 66, ly: yTop + 42, la: "start" });
    S.gates.push({ id: "not_" + n, t: "not", x: x + 12, y: yTop + 8 });
    S.terms.push({ id: "ust_" + n, x: x + 60, y: yTop + 20 });
    S.wires.push(["bus:" + n, "not_" + n + ".i0"], ["not_" + n + ".o", "ust_" + n]);
  });
  return Object.assign(S, { X });
}
const birles = (...ss) => {
  const o = { buses: [], gates: [], terms: [], wires: [], blocks: [], lines: [], dots: [], texts: [] };
  ss.forEach(s => Object.keys(o).forEach(k => s[k] && o[k].push(...s[k])));
  return o;
};
const lit = (ad, b) => "bus:" + ad + (b ? "" : "n");    // b = 1 → düz hat, 0 → tümleyen

/* ---------- Karşılaştırıcı (a): bir bitin hücresi ---------- */
D.karsiHucre = () => {
  const h = ciftHat(["A_{i}", "B_{i}"], 40, 30, 270);
  return Object.assign(birles(h), {
    w: 560, h: 290,
    gates: [...h.gates, { id: "x", t: "xnor", x: 280, y: 80 }, { id: "g", t: "and", x: 280, y: 150 }, { id: "l", t: "and", x: 280, y: 220 }],
    terms: [...h.terms, { id: "tx", x: 380, y: 100, s: "x_{i}", a: "start", dx: 6 }, { id: "tg", x: 380, y: 170, s: "G_{i} = A_{i}B_{i}'", a: "start", dx: 6 },
      { id: "tl", x: 380, y: 240, s: "L_{i} = A_{i}'B_{i}", a: "start", dx: 6 }],
    wires: [...h.wires, ["bus:A_{i}", "x.i0"], ["bus:B_{i}", "x.i1"], ["bus:A_{i}", "g.i0"], ["bus:B_{i}n", "g.i1"],
      ["bus:A_{i}n", "l.i0"], ["bus:B_{i}", "l.i1"], ["x.o", "tx"], ["g.o", "tg"], ["l.o", "tl"]],
    texts: [{ x: 320, y: 70, s: "eşitlik (XNOR)", cls: "lb small" }]
  });
};

/* ---------- Karşılaştırıcı (b): x, G, L hatlarından üç çıkış ---------- */
D.karsiAg = () => {
  const AD = ["G_3", "L_3", "x_3", "G_2", "L_2", "x_2", "G_1", "L_1", "x_1", "G_0", "L_0", "x_0"];
  // örnek A = 1011, B = 1001
  const DEG = { G_3: 0, L_3: 0, x_3: 1, G_2: 0, L_2: 0, x_2: 1, G_1: 1, L_1: 0, x_1: 0, G_0: 0, L_0: 0, x_0: 1 };
  const bx = k => 30 + k * 34;
  const buses = AD.map((n, k) => ({ name: n, label: n, x: bx(k), y1: 40, y2: 540 }));
  const gates = [
    { id: "a2", t: "and", x: 450, y: 70 }, { id: "a3", t: "and", n: 3, x: 450, y: 120 }, { id: "a4", t: "and", n: 4, x: 450, y: 180 },
    { id: "og", t: "or", n: 4, x: 570, y: 120 },
    { id: "e", t: "and", n: 4, x: 450, y: 250 },
    { id: "b2", t: "and", x: 450, y: 360 }, { id: "b3", t: "and", n: 3, x: 450, y: 410 }, { id: "b4", t: "and", n: 4, x: 450, y: 470 },
    { id: "ol", t: "or", n: 4, x: 570, y: 410, cls: "gate" }
  ];
  gates[2 - 1].cls = "gate vurgu";                       // a3 = x3·x2·G1 = 1
  gates[3].cls = "gate vurgu";
  const wires = [
    [{ x: bx(0), y: 52, o: "h" }, "og.i0", { via: [[540, 52], [540, 126]] }],
    ["bus:x_3", "a2.i0"], ["bus:G_2", "a2.i1"],
    ["bus:x_3", "a3.i0"], ["bus:x_2", "a3.i1"], ["bus:G_1", "a3.i2"],
    ["bus:x_3", "a4.i0"], ["bus:x_2", "a4.i1"], ["bus:x_1", "a4.i2"], ["bus:G_0", "a4.i3"],
    ["a2.o", "og.i1", { mx: 552 }], ["a3.o", "og.i2", { mx: 558, cls: "w vurgu" }], ["a4.o", "og.i3", { mx: 552 }],
    ["bus:x_3", "e.i0"], ["bus:x_2", "e.i1"], ["bus:x_1", "e.i2"], ["bus:x_0", "e.i3"],
    [{ x: bx(1), y: 340, o: "h" }, "ol.i0", { via: [[540, 340], [540, 416]] }],
    ["bus:x_3", "b2.i0"], ["bus:L_2", "b2.i1"],
    ["bus:x_3", "b3.i0"], ["bus:x_2", "b3.i1"], ["bus:L_1", "b3.i2"],
    ["bus:x_3", "b4.i0"], ["bus:x_2", "b4.i1"], ["bus:x_1", "b4.i2"], ["bus:L_0", "b4.i3"],
    ["b2.o", "ol.i1", { mx: 552 }], ["b3.o", "ol.i2", { mx: 558 }], ["b4.o", "ol.i3", { mx: 552 }],
    ["og.o", "tg", { cls: "w vurgu" }], ["e.o", "te"], ["ol.o", "tl"]
  ];
  const terms = [{ id: "tg", x: 660, y: 144, s: "(A > B)", a: "start", dx: 6 }, { id: "te", x: 660, y: 274, s: "(A = B)", a: "start", dx: 6 },
    { id: "tl", x: 660, y: 434, s: "(A < B)", a: "start", dx: 6 }];
  const texts = AD.map((n, k) => ({ x: bx(k), y: 562, s: String(DEG[n]), cls: "lb vurgu" }));
  texts.push({ x: 6, y: 590, s: "A = 1011, B = 1001: x_{3}x_{2}G_{1} = 1 → (A > B) = 1", a: "start", cls: "lb vurgu" },
    { x: 650, y: 130, s: "1", a: "end", cls: "lb small vurgu" }, { x: 650, y: 260, s: "0", a: "end", cls: "lb small" }, { x: 650, y: 420, s: "0", a: "end", cls: "lb small" });
  return { w: 760, h: 600, buses, gates, wires, terms, texts, dots: [[bx(0), 52], [bx(1), 340]] };
};

/* ---------- 3×8 kod çözücü (etkinleştirmeli) ---------- */
D.dec3x8 = () => {
  const h = ciftHat(["A", "B", "C"], 40, 30, 560), SEC = 5;
  const gates = [], wires = [], terms = [];
  for (let k = 0; k < 8; k++) {
    const y = 90 + k * 58, b = [(k >> 2) & 1, (k >> 1) & 1, k & 1];
    gates.push({ id: "d" + k, t: "and", n: 4, x: 430, y, cls: k === SEC ? "gate vurgu" : "gate" });
    wires.push([lit("A", b[0]), `d${k}.i0`], [lit("B", b[1]), `d${k}.i1`], [lit("C", b[2]), `d${k}.i2`], ["bus:E", `d${k}.i3`],
      [`d${k}.o`, "D" + k, k === SEC ? { cls: "w vurgu" } : {}]);
    terms.push({ id: "D" + k, x: 520, y: y + 24, s: `D_${k}` + (k === SEC ? " = 1" : ""), a: "start", dx: 6 });
  }
  const S = birles(h);
  S.buses.push({ name: "E", label: "E", x: 370, y1: 30, y2: 560 });
  return Object.assign(S, { w: 640, h: 600, gates: [...S.gates, ...gates], wires: [...S.wires, ...wires], terms: [...S.terms, ...terms],
    texts: [{ x: 40, y: 592, s: "E = 1, ABC = 101 → yalnız D_5 = 1", a: "start", cls: "lb vurgu" }] });
};

/* ---------- VEDEĞİL kapılı 2×4 kod çözücü (aktif-düşük) ---------- */
D.dec2x4nand = () => {
  const h = ciftHat(["A", "B"], 130, 30, 350), SEC = 2;
  const S = birles(h);
  S.buses.push({ name: "En", label: "E'", x: 40, y1: 30, y2: 120 }, { name: "E", label: "E", x: 100, y1: 50, y2: 350, lx: 106, ly: 72, la: "start" });
  S.gates.push({ id: "nE", t: "not", x: 52, y: 38 });
  S.terms.push({ id: "eT", x: 100, y: 50 });
  S.wires.push(["bus:En", "nE.i0"], ["nE.o", "eT"]);
  for (let k = 0; k < 4; k++) {
    const y = 80 + k * 66, b = [(k >> 1) & 1, k & 1];
    S.gates.push({ id: "d" + k, t: "nand", n: 3, x: 400, y, cls: k === SEC ? "gate vurgu" : "gate" });
    S.wires.push(["bus:E", `d${k}.i0`], [lit("A", b[0]), `d${k}.i1`], [lit("B", b[1]), `d${k}.i2`], [`d${k}.o`, "D" + k, k === SEC ? { cls: "w vurgu" } : {}]);
    S.terms.push({ id: "D" + k, x: 500, y: y + 24, s: `D_${k}' = ${k === SEC ? 0 : 1}`, a: "start", dx: 6 });
  }
  S.texts.push({ x: 40, y: 382, s: "E' = 0, AB = 10 → yalnız D_2' = 0", a: "start", cls: "lb vurgu" });
  return Object.assign(S, { w: 630, h: 395 });
};

/* ---------- İki 3×8'den 4×16 ---------- */
D.dec4x16 = () => {
  const ust = ardKutu("u", 260, 40, 120, 170, "3×8\nkod çözücü", [["x", "left", 80], ["y", "left", 120], ["z", "left", 160], ["E", "bottom", 320, "E"], ["o", "right", 125]]);
  const alt = { ...ardKutu("a", 260, 270, 120, 170, "3×8\nkod çözücü", [["x", "left", 310], ["y", "left", 350], ["z", "left", 390], ["E", "bottom", 320, "E"], ["o", "right", 355]]), cls: "gate vurgu" };
  return {
    w: 600, h: 520,
    buses: [{ name: "w", x: 40, y1: 30, y2: 480 }, { name: "x", x: 90, y1: 30, y2: 320 }, { name: "y", x: 130, y1: 30, y2: 360 }, { name: "z", x: 170, y1: 30, y2: 400 }],
    blocks: [ust, alt],
    gates: [{ id: "n", t: "not", x: 200, y: 218 }],
    terms: [{ id: "uo", x: 470, y: 125 }, { id: "ao", x: 470, y: 355 }],
    wires: [["bus:x", "u.x"], ["bus:y", "u.y"], ["bus:z", "u.z"], ["bus:x", "a.x"], ["bus:y", "a.y"], ["bus:z", "a.z"],
      ["bus:w", "n.i0"], ["n.o", "u.E"], [{ x: 40, y: 470, o: "h" }, "a.E", { via: [[320, 470]], cls: "w vurgu" }],
      ["u.o", "uo"], ["a.o", "ao", { cls: "w vurgu" }]],
    lines: [egik(430, 125), egik(430, 355)],
    dots: [[40, 470]],
    texts: [{ x: 430, y: 112, s: "8", cls: "lb small" }, { x: 430, y: 342, s: "8", cls: "lb small" },
      { x: 476, y: 130, s: "D_0–D_7", a: "start", cls: "lb" }, { x: 476, y: 360, s: "D_8–D_15", a: "start", cls: "lb" },
      { x: 262, y: 224, s: "w'", a: "start", cls: "lb small" },
      { x: 40, y: 508, s: "wxyz = 1011 → alttaki etkin, 3. çıkışı: D_11", a: "start", cls: "lb vurgu" }]
  };
};

/* ---------- 1×4 veri dağıtıcı ---------- */
D.demux = () => {
  const h = ciftHat(["A", "B"], 80, 30, 350), SEC = 2;
  const S = birles(h);
  S.buses.push({ name: "E", label: "E", x: 30, y1: 30, y2: 350 });
  for (let k = 0; k < 4; k++) {
    const y = 80 + k * 66, b = [(k >> 1) & 1, k & 1];
    S.gates.push({ id: "d" + k, t: "and", n: 3, x: 340, y, cls: k === SEC ? "gate vurgu" : "gate" });
    S.wires.push(["bus:E", `d${k}.i0`], [lit("A", b[0]), `d${k}.i1`], [lit("B", b[1]), `d${k}.i2`], [`d${k}.o`, "D" + k, k === SEC ? { cls: "w vurgu" } : {}]);
    S.terms.push({ id: "D" + k, x: 430, y: y + 24, s: `D_${k} = ${k === SEC ? "E" : "0"}`, a: "start", dx: 6 });
  }
  S.texts.push({ x: 30, y: 382, s: "veri E, AB = 10 → yalnız D_2'ye gider", a: "start", cls: "lb vurgu" });
  return Object.assign(S, { w: 560, h: 395 });
};

/* ---------- Kod çözücüyle tam toplayıcı ---------- */
D.decFA = () => {
  const yo = k => 60 + k * 45;
  const blocks = [ardKutu("d", 120, 40, 100, 360, "3×8\nkod\nçözücü", [["x", "left", 140], ["y", "left", 220], ["z", "left", 300],
    ...[0, 1, 2, 3, 4, 5, 6, 7].map(k => ["o" + k, "right", yo(k), String(k)])])];
  const gates = [{ id: "S", t: "or", n: 4, x: 420, y: 90 }, { id: "C", t: "or", n: 4, x: 420, y: 290, cls: "gate vurgu" }];
  const W = (k, g, i, mx, v) => [`d.o${k}`, `${g}.i${i}`, v ? { mx, cls: "w vurgu" } : { mx }];
  return {
    w: 640, h: 450, blocks, gates,
    terms: [{ id: "tx", x: 60, y: 140, s: "x = 1", a: "end", dx: -6 }, { id: "ty", x: 60, y: 220, s: "y = 1", a: "end", dx: -6 }, { id: "tz", x: 60, y: 300, s: "z = 0", a: "end", dx: -6 },
      { id: "So", x: 520, y: 114, s: "S = 0", a: "start", dx: 6 }, { id: "Co", x: 520, y: 314, s: "C = 1", a: "start", dx: 6 }],
    wires: [["tx", "d.x"], ["ty", "d.y"], ["tz", "d.z"],
      W(1, "S", 0, 300), W(2, "S", 1, 310), W(4, "S", 2, 320), W(7, "S", 3, 330),
      W(3, "C", 0, 360), W(5, "C", 1, 370), W(6, "C", 2, 380, true), W(7, "C", 3, 390),
      ["S.o", "So"], ["C.o", "Co", { cls: "w vurgu" }]],
    dots: [[330, yo(7)]],
    texts: [{ x: 120, y: 438, s: "xyz = 110 → yalnız D_6 = 1 → C = 1, S = 0", a: "start", cls: "lb vurgu" }]
  };
};

/* ---------- Sekizliden ikiliye kodlayıcı ---------- */
D.kod83 = () => {
  const bx = k => k ? 70 + k * 40 : 30, DEG = [0, 0, 0, 0, 0, 1, 0, 0];
  const buses = [0, 1, 2, 3, 4, 5, 6, 7].map(k => ({ name: "D" + k, label: "D_" + k, x: bx(k), y1: 30, y2: k ? 300 : 110 }));
  const gates = [{ id: "x", t: "or", n: 4, x: 440, y: 50, cls: "gate vurgu" }, { id: "y", t: "or", n: 4, x: 440, y: 140 }, { id: "z", t: "or", n: 4, x: 440, y: 230, cls: "gate vurgu" }];
  const G = { x: [4, 5, 6, 7], y: [2, 3, 6, 7], z: [1, 3, 5, 7] }, wires = [];
  Object.entries(G).forEach(([g, ks]) => ks.forEach((k, i) => wires.push([`bus:D${k}`, `${g}.i${i}`, k === 5 ? { cls: "w vurgu" } : {}])));
  ["x", "y", "z"].forEach(g => wires.push([g + ".o", "t" + g, g === "y" ? {} : { cls: "w vurgu" }]));
  return {
    w: 620, h: 365, buses, gates, wires,
    terms: [{ id: "tx", x: 540, y: 74, s: "x = 1", a: "start", dx: 6 }, { id: "ty", x: 540, y: 164, s: "y = 0", a: "start", dx: 6 }, { id: "tz", x: 540, y: 254, s: "z = 1", a: "start", dx: 6 }],
    texts: [...DEG.map((v, k) => ({ x: bx(k), y: 320, s: String(v), cls: v ? "lb vurgu" : "lb" })),
      { x: 30, y: 132, s: "bağlı", cls: "lb small" }, { x: 30, y: 148, s: "değil", cls: "lb small" },
      { x: 30, y: 352, s: "D_5 = 1 → xyz = 101", a: "start", cls: "lb vurgu" }]
  };
};

/* ---------- 4×1 çoklayıcı, kapı düzeyi ---------- */
D.mux4kapi = () => {
  const h = ciftHat(["S_1", "S_0"], 40, 30, 360), SEC = 2, S = birles(h);
  for (let k = 0; k < 4; k++) {
    const y = 80 + k * 72, b = [(k >> 1) & 1, k & 1], v = k === SEC;
    S.gates.push({ id: "a" + k, t: "and", n: 3, x: 320, y, cls: v ? "gate vurgu" : "gate" });
    S.terms.push({ id: "I" + k, x: 280, y: y + 40, s: "I_" + k, a: "end", dx: -6 });
    S.wires.push([lit("S_1", b[0]), `a${k}.i0`], [lit("S_0", b[1]), `a${k}.i1`], ["I" + k, `a${k}.i2`, v ? { cls: "w vurgu" } : {}],
      [`a${k}.o`, `o.i${k}`, { mx: 400 + (k === 1 || k === 2 ? 12 : 0), ...(v ? { cls: "w vurgu" } : {}) }]);
  }
  S.gates.push({ id: "o", t: "or", n: 4, x: 440, y: 180 });
  S.terms.push({ id: "Y", x: 540, y: 204, s: "Y = I_2", a: "start", dx: 6 });
  S.wires.push(["o.o", "Y", { cls: "w vurgu" }]);
  S.texts.push({ x: 40, y: 392, s: "S_{1}S_{0} = 10 → yalnız üçüncü VE kapısı açık", a: "start", cls: "lb vurgu" });
  return Object.assign(S, { w: 660, h: 405 });
};

/* ---------- Dörtlü 2×1 çoklayıcı (etkinleştirmeli) ---------- */
D.mux2x1x4 = () => {
  const A = [1, 0, 1, 0], B = [0, 1, 1, 1];                 // A3..A0 = 1010, B3..B0 = 0111
  const gates = [{ id: "nS", t: "not", x: 60, y: 88 }, { id: "ga", t: "and", x: 130, y: 30 }, { id: "gb", t: "and", x: 130, y: 110, cls: "gate vurgu" }];
  const terms = [{ id: "E", x: 20, y: 40, s: "E = 1", a: "end", dx: -6 }, { id: "S", x: 20, y: 100, s: "S = 1", a: "end", dx: -6 },
    { id: "esn", x: 200, y: 50 }, { id: "es", x: 230, y: 130 }];
  const wires = [["E", "ga.i0"], [{ x: 40, y: 40, o: "v" }, "gb.i0"], ["S", "nS.i0"], ["nS.o", "ga.i1", { mx: 115 }], [{ x: 50, y: 100, o: "v" }, "gb.i1"],
    ["ga.o", "esn"], ["gb.o", "es", { cls: "w vurgu" }]];
  const buses = [{ name: "ESn", label: "ES'", x: 200, y1: 50, y2: 560, lx: 194, ly: 72, la: "end" }, { name: "ES", label: "ES", x: 230, y1: 130, y2: 560, lx: 236, ly: 152, la: "start" }];
  const lines = [{ d: "M230 130V560", cls: "w vurgu" }], texts = [];
  for (let i = 3; i >= 0; i--) {
    const y = 180 + (3 - i) * 96, k = 3 - i;
    gates.push({ id: "a" + i, t: "and", x: 320, y }, { id: "b" + i, t: "and", x: 320, y: y + 50, cls: "gate vurgu" }, { id: "o" + i, t: "or", x: 410, y: y + 15 });
    terms.push({ id: "A" + i, x: 290, y: y + 10, s: "A_" + i, a: "end", dx: -6 }, { id: "B" + i, x: 290, y: y + 60, s: "B_" + i, a: "end", dx: -6 },
      { id: "Y" + i, x: 500, y: y + 35, s: `Y_${i} = ${B[k]}`, a: "start", dx: 6 });
    wires.push(["A" + i, `a${i}.i0`], ["bus:ESn", `a${i}.i1`], ["B" + i, `b${i}.i0`], ["bus:ES", `b${i}.i1`, { cls: "w vurgu" }],
      [`a${i}.o`, `o${i}.i0`, { mx: 395 }], [`b${i}.o`, `o${i}.i1`, { mx: 395, cls: "w vurgu" }], [`o${i}.o`, "Y" + i]);
  }
  texts.push({ x: 20, y: 592, s: "A = 1010, B = 0111, E = 1, S = 1 → Y = B = 0111", a: "start", cls: "lb vurgu" });
  return { w: 620, h: 600, buses, gates, terms, wires, lines, texts, dots: [[40, 40], [50, 100]] };
};

/* ---------- İki 4×1'den 8×1 ---------- */
D.mux8 = () => {
  const m = (id, y, v) => ({ ...ardKutu(id, 150, y, 90, 150, "4×1\nMUX", [...[0, 1, 2, 3].map(k => ["i" + k, "left", y + 20 + k * 37, String(k)]),
    ["s1", "bottom", 175, "S1"], ["s0", "bottom", 215, "S0"], ["o", "right", y + 75]]), cls: v ? "gate vurgu" : "gate" });
  const m1 = m("m1", 30, false), m2 = m("m2", 240, true);
  // m2'nin seçme pinleri üstte olsun: ortak seçme hatları iki çoklayıcının arasından geçer
  m2.pins = m2.pins.map(p => p.n === "s1" || p.n === "s0" ? { ...p, side: "top" } : p);
  const m3 = ardKutu("m3", 340, 150, 70, 110, "2×1", [["a", "left", 170, "0"], ["b", "left", 240, "1"], ["s", "bottom", 375], ["o", "right", 205]]);
  const terms = [], wires = [];
  for (let k = 0; k < 8; k++) {
    const mm = k < 4 ? "m1" : "m2", y = (k < 4 ? 30 : 240) + 20 + (k % 4) * 37, v = k === 6;
    terms.push({ id: "I" + k, x: 90, y, s: "I_" + k, a: "end", dx: -6 });
    wires.push(["I" + k, `${mm}.i${k % 4}`, v ? { cls: "w vurgu" } : {}]);
  }
  terms.push({ id: "S1", x: 100, y: 200, s: "S_1 = 1", a: "end", dx: -6 }, { id: "S0", x: 100, y: 215, s: "S_0 = 0", a: "end", dx: -6, dy: 12 }, { id: "S2", x: 375, y: 420, o: "v", s: "S_2 = 1", dy: 18 },
    { id: "Y", x: 470, y: 205, s: "Y = I_6", a: "start", dx: 6 });
  wires.push(["m1.o", "m3.a", { mx: 290 }], ["m2.o", "m3.b", { mx: 290, cls: "w vurgu" }], ["S2", "m3.s"], ["m3.o", "Y", { cls: "w vurgu" }]);
  const lines = ["M100 200H175", "M100 215H215", "M175 180V200", "M215 180V215", "M175 240V200", "M215 240V215"];
  return { w: 560, h: 450, blocks: [m1, m2, m3], terms, wires, lines, dots: [[175, 200], [215, 215]],
    texts: [{ x: 300, y: 160, s: "Y_a", a: "middle", cls: "lb small" }, { x: 300, y: 290, s: "Y_b", a: "middle", cls: "lb small vurgu" }] };
};

/* ---------- Üç durumlu tamponlar ---------- */
const tampon = (x, y, cls = "gate") => ({ d: `M${x} ${y - 15}L${x} ${y + 15}L${x + 30} ${y}Z`, cls });
D.ucDurum2 = () => ({
  w: 420, h: 260,
  gates: [{ id: "n", t: "not", x: 60, y: 113 }],
  lines: [
    "M60 80H150", { d: "M60 170H150", cls: "w vurgu" }, tampon(150, 80), tampon(150, 170, "gate vurgu"),
    "M180 80H240V125", { d: "M180 170H240V125H340", cls: "w vurgu" },
    "M0 220H40", { d: "M40 220H165V178", cls: "w vurgu" }, "M40 220V125H60", "M96 125H165V88"
  ],
  dots: [[40, 220], [240, 125]],
  texts: [{ x: 64, y: 72, s: "A", a: "start", cls: "lb" }, { x: 64, y: 162, s: "B = 1", a: "start", cls: "lb vurgu" },
    { x: 4, y: 242, s: "S = 1", a: "start", cls: "lb vurgu" }, { x: 120, y: 118, s: "S'", a: "middle", cls: "lb small" },
    { x: 346, y: 130, s: "Y = B", a: "start", cls: "lb vurgu" }, { x: 200, y: 66, s: "Z", cls: "lb small" },
    { x: 100, y: 258, s: "A'nın tamponu Z, B sürer", a: "start", cls: "lb vurgu" }]
});
D.ucDurum4 = () => {
  const yk = k => 50 + k * 62, SEC = 2, lines = [], terms = [], wires = [], dots = [];
  const blocks = [ardKutu("d", 40, 30, 90, 240, "2×4\nkod\nçözücü", [["s1", "left", 110], ["s0", "left", 190], ...[0, 1, 2, 3].map(k => ["o" + k, "right", yk(k) + 30, String(k)])])];
  terms.push({ id: "S1", x: 0, y: 110, s: "S_1", a: "start", dy: -6 }, { id: "S0", x: 0, y: 190, s: "S_0", a: "start", dy: -6 });
  wires.push(["S1", "d.s1"], ["S0", "d.s0"]);
  for (let k = 0; k < 4; k++) {
    const y = yk(k), v = k === SEC;
    lines.push({ d: `M200 ${y}H260`, cls: v ? "w vurgu" : "w" }, tampon(260, y, v ? "gate vurgu" : "gate"),
      { d: `M130 ${y + 30}H275V${y + 8}`, cls: v ? "w vurgu" : "w" }, { d: `M290 ${y}H330`, cls: v ? "w vurgu" : "w" });
    terms.push({ id: "I" + k, x: 200, y, s: "I_" + k, a: "end", dx: -6 });
    if (k) dots.push([330, y]);
  }
  lines.push(`M330 ${yk(0)}V${yk(3)}`, { d: `M330 ${yk(2)}V${(yk(1) + yk(2)) / 2}H400`, cls: "w vurgu" });
  dots.push([330, (yk(1) + yk(2)) / 2]);
  return { w: 470, h: 300, blocks, terms, wires, lines, dots,
    texts: [{ x: 406, y: (yk(1) + yk(2)) / 2 + 5, s: "Y = I_2", a: "start", cls: "lb vurgu" }, { x: 345, y: yk(3) + 30, s: "ortak yol", a: "start", cls: "lb small" },
      { x: 40, y: 296, s: "S_{1}S_{0} = 10 → yalnız 2. tampon etkin", a: "start", cls: "lb vurgu" }] };
};
})();

