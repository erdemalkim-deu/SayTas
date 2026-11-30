/* =====================================================================
   SAYISAL TASARIM — işlemci blok şemaları: 14. hafta I. bölüm ve Basit-8 ekleri (29/11/2026)
   ard-devre.js'ten SONRA yüklenir; tanımları ARD_DEVRE'ye ekler (çizim: ders.js → drawCircuit).
   Tam ekran: D tuşu ya da çift tıklama (ardisil.js).
   Blok şemalarda uzak sinyaller ad etiketiyle bağlanır (aynı ad = aynı tel). Örnek değerler vurgu rengindedir.
   ===================================================================== */
(() => {
const D = ARD_DEVRE;
const kutu = (id, x, y, w, h, label, pins, cls) => ({ ...ardKutu(id, x, y, w, h, label, pins), ...(cls ? { cls } : {}) });
const egik = (x, y) => `M${x - 5} ${y + 7}L${x + 5} ${y - 7}`;

/* ---------- Basit-RISC: program ve veri belleği (Harvard) ---------- */
D.rsBellek = () => ({
  w: 820, h: 320,
  blocks: [
    kutu("pc", 30, 120, 60, 50, "PC", [["o", "right", 145]]),
    kutu("pm", 140, 80, 150, 130, "Program\nbelleği\n256 × 8", [["a", "left", 145], ["o", "right", 145]]),
    kutu("ir", 340, 120, 60, 50, "IR", [["i", "left", 145]]),
    kutu("rf", 470, 70, 130, 150, "Yazmaç\ndosyası", [["a", "right", 110, "R[Rs]"], ["d", "right", 170, "R[Rd]"], ["w", "bottom", 535]]),
    kutu("dm", 650, 70, 150, 150, "Veri\nbelleği\n256 × 8", [["a", "left", 110, "adres"], ["d", "left", 170, "veri"], ["o", "bottom", 725], ["y", "top", 670], ["r", "top", 780]])
  ],
  terms: [{ id: "yz", x: 670, y: 40, o: "v", s: "Yaz (ST)", a: "end", dx: 6, dy: -6 }, { id: "ok", x: 780, y: 40, o: "v", s: "Oku (LD)", a: "start", dx: -6, dy: -6 }],
  wires: [["pc.o", "pm.a"], ["pm.o", "ir.i"], ["rf.a", "dm.a"], ["rf.d", "dm.d"], ["yz", "dm.y"], ["ok", "dm.r"],
    ["dm.o", "rf.w", { via: [[725, 270], [535, 270]], cls: "w vurgu" }]],
  lines: [egik(115, 145), egik(315, 145)],
  texts: [{ x: 115, y: 135, s: "8", cls: "lb small" }, { x: 315, y: 135, s: "8", cls: "lb small" },
    { x: 215, y: 40, s: "Getir: IR ← PM[PC]", cls: "lb vurgu" }, { x: 630, y: 290, s: "LD R1, (R2): R1 ← DM[R2]", cls: "lb small vurgu" },
    { x: 630, y: 312, s: "ST R1, (R2): DM[R2] ← R1", cls: "lb small" }, { x: 420, y: 250, s: "iki ayrı bellek: Harvard", cls: "lb small" }]
});

/* ---------- ALU ve bayraklar (iki işlemci için ortak) ---------- */
function aluBlok(p) {
  return {
    w: 780, h: 370,
    buses: [{ name: "A", label: p.A, x: 120, y1: 50, y2: 260, lx: 108, ly: 46, la: "end" }, { name: "B", label: p.B, x: 150, y1: 50, y2: 320, lx: 160, ly: 46, la: "start" }],
    blocks: [
      kutu("ar", 210, 40, 150, 70, "Toplayıcı-\nçıkarıcı", [["a", "left", 60], ["b", "left", 90], ["o", "right", 75]], "gate vurgu"),
      kutu("ml", 210, 130, 150, 60, "VE / VEYA / XOR", [["a", "left", 145], ["b", "left", 175], ["o", "right", 160]]),
      kutu("ky", 210, 215, 150, 60, p.kayd, [["a", "left", 235], ["o", "right", 245]]),
      kutu("mx", 420, 40, 70, 290, "Çıkış\nseçici", [["i0", "left", 75, "0"], ["i1", "left", 160, "1"], ["i2", "left", 245, "2"], ["i3", "left", 300, "3"],
        ["s", "top", 455], ["o", "right", 185]]),
      kutu("fl", 650, 220, 110, 110, "Bayraklar", [["z", "left", 250, "Z"], ["n", "left", 280, "N"], ["c", "left", 310, "C"]])
    ],
    gates: [{ id: "nz", t: "nor", n: 1, x: 572, y: 238 }],
    terms: [{ id: "s", x: 455, y: 14, o: "v", s: p.sec, dy: -2 }, { id: "Y", x: 760, y: 185, s: p.Y, a: "start", dx: 6 },
      { id: "cc", x: 600, y: 310, s: "C (elde)", a: "end", dx: -6 }],
    wires: [["bus:A", "ar.a"], ["bus:B", "ar.b"], ["bus:A", "ml.a"], ["bus:B", "ml.b"], ["bus:A", "ky.a"],
      ["ar.o", "mx.i0", { mx: 390, cls: "w vurgu" }], ["ml.o", "mx.i1", { mx: 396 }], ["ky.o", "mx.i2", { mx: 390 }], ["bus:B", "mx.i3"],
      ["s", "mx.s"], ["mx.o", "Y", { cls: "w vurgu" }], ["nz.o", "fl.z"]],
    lines: ["M540 185V250H572", "M610 185V280H650", "M600 310H650"],
    dots: [[540, 185], [610, 185]],
    texts: [{ x: 534, y: 255, s: "8 girişli", a: "end", cls: "lb small" }, { x: 616, y: 270, s: "Y_7", a: "start", cls: "lb small" },
{ x: 285, y: 32, s: p.not1, cls: "lb small" },
      { x: 20, y: 358, s: p.ornek, a: "start", cls: "lb vurgu" }, { x: 175, y: 312, s: "geçir", a: "start", cls: "lb small" }]
  };
}
D.rsAlu = () => aluBlok({ A: "A", B: "B", Y: "Y", sec: "işlev", kayd: "SHL / SHR\nINC / DEC", not1: "SUB: B tümlenir, C_{in} = 1",
  ornek: "SUB, A = 5, B = 7: Y = 1111 1110 (−2), C = 0 (ödünç), N = 1, Z = 0" });
D.b8Alu = () => aluBlok({ A: "AC", B: "DR", Y: "AC ←", sec: "IR bitleri", kayd: "shl / shr", not1: "M = IR_4: ADD 0, SUB 1",
  ornek: "Z = (AC_7 + … + AC_0)', N = AC_7, C = son elde ya da dışarı çıkan bit" });

/* ---------- Basit-RISC kontrol birimi ---------- */
D.rsKontrol = () => ({
  w: 840, h: 320,
  blocks: [
    kutu("as", 130, 50, 150, 80, "Aşama yazmacı\nF D E M W", [["o", "right", 90], ["t", "top", 205], ["ck", "left", 110]]),
    kutu("dc", 130, 190, 150, 80, "4×16\nkod çözücü", [["i", "left", 230], ["o", "right", 230]]),
    kutu("km", 370, 50, 180, 220, "Kontrol mantığı\n(VE–VEYA)", [["a", "left", 90], ["q", "left", 230], ["b", "bottom", 460], ["n", "top", 500], ["o", "right", 160]], "gate vurgu")
  ],
  terms: [{ id: "ir", x: 10, y: 230, s: "IR_7…IR_4", a: "start", dy: -12 }, { id: "fl", x: 460, y: 305, o: "v", s: "Z, N, C", dy: 14 },
    { id: "ck", x: 70, y: 110, s: "saat", a: "end", dx: -6 }, { id: "ks", x: 600, y: 160 }],
  wires: [["as.o", "km.a"], ["ir", "dc.i"], ["dc.o", "km.q"], ["fl", "km.b"], ["ck", "as.ck"], ["km.o", "ks", { cls: "w vurgu" }],
    ["km.n", "as.t", { via: [[500, 18], [205, 18]] }]],
  texts: [{ x: 325, y: 82, s: "aşama", cls: "lb small" }, { x: 325, y: 222, s: "q_0…q_15", cls: "lb small" }, { x: 350, y: 12, s: "sonraki aşama", cls: "lb small" },
    ...["PMOku, IRYaz", "PCArt, PCYükle", "RegOku, RegYaz", "ALU işlevi", "DMOku, DMYaz", "seçiciler"].map((s, i) => ({ x: 610, y: 100 + i * 24, s, a: "start", cls: "lb small" })),
    { x: 700, y: 80, s: "kontrol sinyalleri", cls: "lb vurgu" }]
});

/* ---------- Basit-8: ortak veri yolu ---------- */
D.b8Yol = () => {
  const K = [["AR", 1], ["PC", 2], ["AC", 3], ["IR(0–3)", 4], ["M[AR]", 5]], H = ["AR", "PC", "DR", "AC", "IR", "OUT"];
  const blocks = [kutu("mx", 220, 40, 90, 260, "8×1\n(8 bit)", [...K.map(([, k]) => ["i" + k, "left", 30 + k * 40, String(k)]), ["s", "bottom", 265], ["o", "right", 170]])];
  const terms = [], wires = [], lines = [], dots = [], texts = [];
  K.forEach(([ad, k]) => { terms.push({ id: "k" + k, x: 160, y: 30 + k * 40, s: ad, a: "end", dx: -6 }); wires.push(["k" + k, "mx.i" + k, k === 2 ? { cls: "w vurgu" } : {}]); });
  terms.push({ id: "s", x: 265, y: 330, o: "v", s: "S_{2}S_{1}S_{0} = 010", dy: 16 }); wires.push(["s", "mx.s"]);
  lines.push({ d: "M310 170H380", cls: "w vurgu" }, "M380 40V340");
  H.forEach((ad, i) => {
    const y = 40 + i * 52, v = ad === "AR";
    blocks.push(kutu("h" + i, 460, y, 90, 38, ad, [["i", "left", y + 19], ["ld", "right", y + 19]], v ? "gate vurgu" : "gate"));
    lines.push({ d: `M380 ${y + 19}H460`, cls: v ? "w vurgu" : "w" }, `M550 ${y + 19}H600`);
    dots.push([380, y + 19]);
    texts.push({ x: 606, y: y + 24, s: ad + "_LD" + (v ? " = 1" : ""), a: "start", cls: v ? "lb small vurgu" : "lb small" });
  });
  texts.push({ x: 386, y: 360, s: "veri yolu (8 bit)", cls: "lb small" }, { x: 20, y: 360, s: "AR ← PC", a: "start", cls: "lb vurgu" });
  return { w: 720, h: 370, blocks, terms, wires, lines, dots, texts };
};

/* ---------- Basit-8: bellek arayüzü ---------- */
D.b8Bellek = () => ({
  w: 680, h: 280,
  blocks: [kutu("ar", 40, 100, 70, 50, "AR", [["o", "right", 125]]),
    kutu("m", 220, 70, 170, 150, "Bellek\n16 × 8", [["a", "left", 125, "adres"], ["d", "left", 190, "giriş"], ["o", "right", 125, "çıkış"], ["r", "top", 270], ["w", "top", 340]])],
  terms: [{ id: "ok", x: 270, y: 30, o: "v", s: "OKU", dy: -6 }, { id: "yz", x: 340, y: 30, o: "v", s: "YAZ", dy: -6 },
    { id: "gi", x: 120, y: 190, s: "veri yolundan (STA: AC)", a: "end", dx: -6 }, { id: "ci", x: 470, y: 125, s: "veri yoluna (S = 101)", a: "start", dx: 6 }],
  wires: [["ar.o", "m.a"], ["ok", "m.r"], ["yz", "m.w"], ["gi", "m.d"], ["m.o", "ci", { cls: "w vurgu" }]],
  lines: [egik(165, 125)],
  texts: [{ x: 165, y: 112, s: "4", cls: "lb small" }, { x: 340, y: 255, s: "bir çevrimde ya okuma ya yazma: tek veri yolu", cls: "lb small vurgu" }]
});

/* ---------- Basit-8: kontrol birimi ---------- */
D.b8Kontrol = () => ({
  w: 860, h: 335,
  blocks: [
    kutu("sc", 130, 50, 150, 70, "SC\n3 bit sayıcı", [["clr", "left", 70, "CLR"], ["ck", "left", 105], ["o", "right", 85]]),
    kutu("d1", 330, 40, 110, 90, "3×8\nkod çözücü", [["i", "left", 85], ["o", "right", 85]]),
    kutu("ir", 130, 170, 150, 60, "IR(4–7)", [["o", "right", 200]]),
    kutu("d2", 330, 155, 110, 90, "4×16\nkod çözücü", [["i", "left", 200], ["o", "right", 200]]),
    kutu("km", 500, 40, 150, 240, "Kontrol\nmantığı", [["t", "left", 85], ["d", "left", 200], ["b", "left", 265], ["o", "right", 155], ["c", "top", 575]], "gate vurgu"),
    kutu("s", 30, 230, 60, 50, "S", [["o", "right", 255]])
  ],
  gates: [{ id: "g", t: "and", x: 150, y: 265 }],
  terms: [{ id: "ck", x: 120, y: 295, s: "saat", a: "end", dx: -6 }, { id: "ckq", x: 260, y: 285, s: "kapılı saat", a: "start", dx: 6 },
    { id: "sck", x: 100, y: 105, s: "kapılı saat", a: "end", dx: -6 }, { id: "fl", x: 470, y: 265, s: "bayraklar, IR", a: "end", dx: -6 }, { id: "ks", x: 700, y: 155 }],
  wires: [["s.o", "g.i0", { mx: 120 }], ["ck", "g.i1"], ["g.o", "ckq"], ["sck", "sc.ck"], ["sc.o", "d1.i"], ["d1.o", "km.t"], ["ir.o", "d2.i"], ["d2.o", "km.d"],
    ["fl", "km.b"], ["km.o", "ks", { cls: "w vurgu" }], ["km.c", "sc.clr", { via: [[575, 14], [110, 14], [110, 70]] }]],
  texts: [{ x: 470, y: 77, s: "T_0…T_7", cls: "lb small" }, { x: 470, y: 192, s: "D_0…D_15", cls: "lb small" }, { x: 340, y: 10, s: "SC_{CLR}", cls: "lb small" },
    { x: 710, y: 150, s: "kontrol sinyalleri", a: "start", cls: "lb vurgu" }, { x: 30, y: 325, s: "HLT: S ← 0, saat durur", a: "start", cls: "lb small" }]
});

/* ---------- Basit-8: veri yolu seçimi, kodlayıcı ---------- */
D.b8Secim = () => {
  const X = ["x_1", "x_2", "x_3", "x_4", "x_5"], bx = k => 40 + k * 40;
  const buses = X.map((n, k) => ({ name: "x" + (k + 1), label: n, x: bx(k), y1: 30, y2: 280 }));
  const gates = [{ id: "s0", t: "or", n: 3, x: 330, y: 50 }, { id: "s1", t: "or", x: 330, y: 140, cls: "gate vurgu" }, { id: "s2", t: "or", x: 330, y: 220 }];
  const v = { cls: "w vurgu" };
  return {
    w: 820, h: 300, buses, gates,
    wires: [["bus:x1", "s0.i0"], ["bus:x3", "s0.i1"], ["bus:x5", "s0.i2"], ["bus:x2", "s1.i0", v], ["bus:x3", "s1.i1"], ["bus:x4", "s2.i0"], ["bus:x5", "s2.i1"],
      ["s0.o", "S0"], ["s1.o", "S1", v], ["s2.o", "S2"]],
    terms: [{ id: "S0", x: 420, y: 74, s: "S_0 = 0", a: "start", dx: 6 }, { id: "S1", x: 420, y: 160, s: "S_1 = 1", a: "start", dx: 6 }, { id: "S2", x: 420, y: 240, s: "S_2 = 0", a: "start", dx: 6 }],
    texts: [...["x_1 = T_3 IR_7 IR_6'  (AR)", "x_2 = T_0  (PC)", "x_3 = T_3 (D_1 + D_14)  (AC)", "x_4 = T_2 + T_3 D_7  (IR)", "x_5 = T_1 + T_3 a  (M)"]
      .map((s, i) => ({ x: 540, y: 60 + i * 44, s: s.replace(/_(\d+)/g, "_{$1}"), a: "start", cls: i === 1 ? "lb small vurgu" : "lb small" })),
      { x: 60, y: 296, s: "T_0'da yalnız x_2 = 1 → S = 010: yolda PC", a: "start", cls: "lb small vurgu" }]
  };
};
})();

