/* =====================================================================
   SAYISAL TASARIM — ardışıl devre şemaları (29/11/2026)
   Flip-floplu devrelerin kapı düzeyinde çizimleri. Çizim motoru ders.js → drawCircuit,
   flip-flop bloğu ardisil.js → ffBlock.

   Çizim kuralları (bütün şemalarda aynı):
   - Dış girişler ve flip-flop çıkışları soldaki dikey HATLARDIR; kapılar girişlerini bu hatlardan
     tellerle alır (her kapıya ayrı etiketli giriş verilmez).
   - Flip-flop çıkışları (Q, Q') sağdan çıkıp ÜSTTEN dolaşarak hatların tepesine geri döner;
     dıştaki dönüş soldaki hatta gider, böylece geri besleme telleri birbirini kesmez.
   - Saat tek bir ortak hattan bütün flip-floplara dağılır.
   - Flip-floplarda yalnız kullanılan çıkış çizilir: yalnız Q' gerekiyorsa Q', aksi hâlde Q; ikisi birden
     gerekiyorsa Q çizilir ve Q' ondan bir DEĞİL kapısıyla alınır (hoca kararı).
     Mandallarda (SR, S'R', D) Q' bir kapının kendi çıkışıdır, devrenin parçası olarak çizilir.

   Kullanım: <svg class="devre" data-ard-devre="ad" aria-label="…"></svg>
   ===================================================================== */
const ARD_DEVRE = {};

/* ---------- 8. hafta: VEYADEĞİL kapılı SR mandal (çapraz bağlı) ---------- */
ARD_DEVRE.srNor = (() => {
  const g1 = { id: "g1", t: "nor", x: 120, y: 30 }, g2 = { id: "g2", t: "nor", x: 120, y: 130 };
  // g1 çıkışı (Q) y = 50, g2 çıkışı (Q') y = 150; giriş pinleri g1: 40, 60; g2: 140, 160
  return {
    w: 330, h: 200,
    gates: [g1, g2],
    terms: [
      { id: "R", x: 40, y: 40, s: "R", a: "end", dx: -6 }, { id: "S", x: 40, y: 160, s: "S", a: "end", dx: -6 },
      { id: "Q", x: 290, y: 50, s: "Q", a: "start", dx: 6 }, { id: "Qn", x: 290, y: 150, s: "Q'", a: "start", dx: 6 }
    ],
    wires: [
      ["R", "g1.i0"], ["S", "g2.i1"], ["g1.o", "Q"], ["g2.o", "Qn"],
      // çapraz bağlantılar: Q → alttaki kapının üst girişi, Q' → üstteki kapının alt girişi
      // ders kitaplarındaki gibi iki gerinin arasında çaprazlanır (X)
      ["g1.o", "g2.i0", { via: [[210, 50], [210, 76], [100, 114], [100, 140]] }],
      ["g2.o", "g1.i1", { via: [[230, 150], [230, 124], [84, 86], [84, 60]] }]
    ],
    dots: [[210, 50], [230, 150]]
  };
})();

/* ---------- ortak yardımcılar ---------- */
// aktif-düşük pin için küçük daire (tel bu dairenin dışından bağlanır)
const ardBalon = (x, y) => `M${x - 4} ${y}a4 4 0 1 0 8 0a4 4 0 1 0 -8 0`;
// flip-flop bloğu + isteğe bağlı aktif-düşük PR (üst) ve CLR (alt) girişleri
function ardFF(id, x, y, tip, ad, asenkron, cikis) {
  const f = ffBlock(id, x, y, tip, ad, cikis);
  if (asenkron) {
    const cx = x + 28;                                  // ffBlock genişliği 56
    f.block.pins.push({ n: "PRi", side: "top", at: 0.5, lbl: "PR" }, { n: "CLRi", side: "bottom", at: 0.5, lbl: "CLR" });
    f.lines.push(ardBalon(cx, y - 4), ardBalon(cx, y + 64 + 4));
    f.PR = { x: cx, y: y - 8, o: "v" }; f.CLR = { x: cx, y: y + 72, o: "v" };
  }
  return f;
}

/* ---------- 8. hafta: VEDEĞİL kapılı S'R' mandal ---------- */
ARD_DEVRE.srNand = (() => {
  const g1 = { id: "g1", t: "nand", x: 120, y: 30 }, g2 = { id: "g2", t: "nand", x: 120, y: 130 };
  // VEDEĞİL çıkışı x + 53; Q y = 50, Q' y = 150
  return {
    w: 330, h: 200,
    gates: [g1, g2],
    terms: [
      { id: "S", x: 40, y: 40, s: "S'", a: "end", dx: -6 }, { id: "R", x: 40, y: 160, s: "R'", a: "end", dx: -6 },
      { id: "Q", x: 290, y: 50, s: "Q", a: "start", dx: 6 }, { id: "Qn", x: 290, y: 150, s: "Q'", a: "start", dx: 6 }
    ],
    wires: [
      ["S", "g1.i0"], ["R", "g2.i1"], ["g1.o", "Q"], ["g2.o", "Qn"],
      ["g1.o", "g2.i0", { via: [[210, 50], [210, 76], [100, 114], [100, 140]] }],
      ["g2.o", "g1.i1", { via: [[230, 150], [230, 124], [84, 86], [84, 60]] }]
    ],
    dots: [[210, 50], [230, 150]]
  };
})();

/* ---------- 8. hafta: D mandal (VEDEĞİL kapılı, En girişli) ---------- */
ARD_DEVRE.dMandal = {
  w: 460, h: 200,
  gates: [
    { id: "g1", t: "nand", x: 150, y: 30 },       // (D·En)'  → çıkış y = 50
    { id: "n1", t: "not", x: 90, y: 128 },        // D'
    { id: "g2", t: "nand", x: 150, y: 130 },      // (D'·En)' → çıkış y = 150
    { id: "g3", t: "nand", x: 270, y: 30 },       // mandal üst → Q   (girişler 40, 60; çıkış 50)
    { id: "g4", t: "nand", x: 270, y: 130 }       // mandal alt → Q'  (girişler 140, 160; çıkış 150)
  ],
  terms: [
    { id: "D", x: 30, y: 40, s: "D", a: "end", dx: -6 }, { id: "En", x: 30, y: 100, s: "En", a: "end", dx: -6 },
    { id: "Q", x: 430, y: 50, s: "Q", a: "start", dx: 6 }, { id: "Qn", x: 430, y: 150, s: "Q'", a: "start", dx: 6 }
  ],
  wires: [
    ["D", "g1.i0"], [{ x: 60, y: 40, o: "v" }, "n1.i0"], ["n1.o", "g2.i0"],
    [{ x: 120, y: 100, o: "v" }, "g1.i1"], [{ x: 120, y: 100, o: "v" }, "g2.i1"],
    ["g1.o", "g3.i0"], ["g2.o", "g4.i1", { mx: 225 }],
    ["g3.o", "Q"], ["g4.o", "Qn"],
    ["g3.o", "g4.i0", { via: [[355, 50], [355, 76], [255, 114], [255, 140]] }],
    ["g4.o", "g3.i1", { via: [[375, 150], [375, 124], [240, 86], [240, 60]] }]
  ],
  lines: ["M30 100H120"],
  dots: [[60, 40], [120, 100], [355, 50], [375, 150]]
};

/* ---------- 8. hafta: ana-uydu (master-slave) D flip-flop ---------- */
ARD_DEVRE.anaUydu = (() => {
  const mandal = (id, x, ad) => ({ id, x, y: 30, w: 96, h: 76, label: ad + "\nD mandal", pins: [
    { n: "D", side: "left", at: 0.28, lbl: "D" }, { n: "En", side: "left", at: 0.75, lbl: "En" },
    { n: "Q", side: "right", at: 0.28, lbl: "Q" }] });
  const yD = 30 + 76 * 0.28, yE = 30 + 76 * 0.75;
  return {
    w: 520, h: 200,
    blocks: [mandal("ana", 150, "Ana"), mandal("uydu", 330, "Uydu")],
    gates: [{ id: "n1", t: "not", x: 82, y: 148 }],      // Clk' → ana mandal (giriş y = 160)
    terms: [
      { id: "D", x: 30, y: yD, s: "D", a: "end", dx: -6 }, { id: "Clk", x: 30, y: 160, s: "Clk", a: "end", dx: -6 },
      { id: "Q", x: 500, y: yD, s: "Q", a: "start", dx: 6 }
    ],
    wires: [
      ["D", "ana.D"], ["ana.Q", "uydu.D"], ["uydu.Q", "Q"],
      ["Clk", "n1.i0"], ["n1.o", "ana.En", { mx: 135 }],
      [{ x: 56, y: 160, o: "v" }, "uydu.En", { via: [[56, 186], [300, 186], [300, yE]] }]
    ],
    dots: [[56, 160]],
    texts: [{ x: 288, y: yD - 7, s: "Y", cls: "lb" }]
  };
})();

/* ---------- 8. hafta: D flip-flopla JK ve T ---------- */
ARD_DEVRE.dJK = (() => {
  const F = ardFF("f", 330, 40, "D", "");
  const dY = 40 + 64 * 0.3, q = 40 + 16, ck = 40 + 64 * 0.72;
  return {
    w: 500, h: 180,
    blocks: [F.block], lines: F.lines,
    gates: [
      { id: "g1", t: "and", x: 180, y: 20 },               // J·Q'   (girişler 30, 50; çıkış 40)
      { id: "n2", t: "not", x: 140, y: 38 },               // Q' = DEĞİL(Q)
      { id: "n1", t: "not", x: 62, y: 88 },                // K'
      { id: "g2", t: "and", x: 180, y: 90 },               // K'·Q   (girişler 100, 120; çıkış 110)
      { id: "g3", t: "or", x: 262, y: dY - 20 }            // D = JQ' + K'Q
    ],
    terms: [
      { id: "J", x: 30, y: 30, s: "J", a: "end", dx: -6 }, { id: "K", x: 30, y: 100, s: "K", a: "end", dx: -6 },
      { id: "Clk", x: 30, y: 160, s: "Clk", a: "end", dx: -6 }, { id: "Q", x: 480, y: q, s: "Q", a: "start", dx: 6 }
    ],
    wires: [
      ["J", "g1.i0"], ["K", "n1.i0"], ["n1.o", "g2.i0"],
      ["g1.o", "g3.i0", { mx: 245 }], ["g2.o", "g3.i1", { mx: 245 }], ["g3.o", "f.D"],
      ["f.Q", "Q"],
      // geri besleme üstten: dıştaki (Q) soldaki girişe
      // geri besleme üstten: Q → g2 (K'Q); aynı telden DEĞİL kapısıyla Q' → g1 (JQ')
      ["f.Q", "g2.i1", { via: [[424, q], [424, 6], [124, 6], [124, 120]] }],
      [{ x: 124, y: 50, o: "h" }, "n2.i0"], ["n2.o", "g1.i1"],
      ["Clk", "f.clk", { via: [[305, 160], [305, ck]] }]
    ],
    dots: [[424, q], [124, 50]]
  };
})();
ARD_DEVRE.dT = (() => {
  const F = ardFF("f", 270, 40, "D", "");
  const dY = 40 + 64 * 0.3, q = 40 + 16, ck = 40 + 64 * 0.72;
  return {
    w: 420, h: 180,
    blocks: [F.block], lines: F.lines,
    gates: [{ id: "x1", t: "xor", x: 150, y: dY - 20 }],       // girişler dY - 10, dY + 10
    terms: [
      { id: "T", x: 30, y: dY - 10, s: "T", a: "end", dx: -6 },
      { id: "Clk", x: 30, y: 160, s: "Clk", a: "end", dx: -6 }, { id: "Q", x: 400, y: q, s: "Q", a: "start", dx: 6 }
    ],
    wires: [
      ["T", "x1.i0"], ["x1.o", "f.D"], ["f.Q", "Q"],
      ["f.Q", "x1.i1", { via: [[360, q], [360, 6], [118, 6], [118, dY + 10]] }],
      ["Clk", "f.clk", { via: [[245, 160], [245, ck]] }]
    ],
    dots: [[360, q]]
  };
})();

/* ---------- 8. hafta: JK flip-floptan T ve D ---------- */
ARD_DEVRE.jkDonusum = (() => {
  const A = ardFF("a", 150, 30, "JK", ""), B = ardFF("b", 440, 30, "JK", "");
  const j = 30 + 64 * 0.22, k = 30 + 64 * 0.78, ck = 30 + 32;
  return {
    w: 600, h: 170,
    blocks: [A.block, B.block], lines: [...A.lines, ...B.lines],
    gates: [{ id: "n1", t: "not", x: 370, y: k - 12 }],
    terms: [
      { id: "T", x: 50, y: j, s: "T", a: "end", dx: -6 }, { id: "D", x: 330, y: j, s: "D", a: "end", dx: -6 },
      { id: "ck1", x: 50, y: 150, s: "Clk", a: "end", dx: -6 }, { id: "ck2", x: 330, y: 150, s: "Clk", a: "end", dx: -6 }
    ],
    wires: [
      ["T", "a.J"], [{ x: 100, y: j, o: "v" }, "a.K"],
      ["D", "b.J"], [{ x: 350, y: j, o: "v" }, "n1.i0"], ["n1.o", "b.K"],
      ["ck1", "a.clk", { via: [[125, 150], [125, ck]] }], ["ck2", "b.clk", { via: [[420, 150], [420, ck]] }]
    ],
    dots: [[100, j], [350, j]],
    texts: [{ x: 180, y: 120, s: "J = K = T: T flip-flop", cls: "lb small" }, { x: 470, y: 120, s: "J = D, K = D': D flip-flop", cls: "lb small" }]
  };
})();

/* ---------- 8. hafta: T flip-floplarla frekans bölme (T0 = 1, T1 = Q0) ---------- */
ARD_DEVRE.tBolme = (() => {
  const A = ardFF("f0", 130, 40, "T", ""), B = ardFF("f1", 330, 40, "T", "");
  const t = 40 + 64 * 0.3, q = 40 + 16;
  return {
    w: 480, h: 160,
    blocks: [A.block, B.block], lines: [...A.lines, ...B.lines, "M40 140H314"],
    terms: [{ id: "bir", x: 70, y: t, s: "1", a: "end", dx: -6 }, { id: "Q1", x: 450, y: q, s: "Q₁", a: "start", dx: 6 }],
    wires: [
      ["bir", "f0.T"], ["f0.Q", "f1.T", { mx: 260 }], ["f1.Q", "Q1"],
      [{ x: 260, y: q, o: "v" }, { x: 260, y: 12 }],
      [{ x: 114, y: 140, o: "v" }, "f0.clk"], [{ x: 314, y: 140, o: "v" }, "f1.clk"]
    ],
    dots: [[260, q], [114, 140]],
    texts: [{ x: 34, y: 144, s: "Clk", a: "end", cls: "lb" }, { x: 260, y: 6, s: "Q₀", cls: "lb" }]
  };
})();

/* ---------- 8. hafta: asenkron PR' ve CLR' girişli D flip-flop ---------- */
ARD_DEVRE.asenkronFF = (() => {
  const x = 190, y = 60, w = 100, h = 100, cx = x + w / 2;
  const d = y + h * 0.3, ck = y + h * 0.7;
  return {
    w: 460, h: 220,
    blocks: [{ id: "f", x, y, w, h, label: "", pins: [
      { n: "D", side: "left", at: 0.3, lbl: "D" }, { n: "clk", side: "left", at: 0.7 },
      { n: "Q", side: "right", at: 0.3, lbl: "Q" },
      { n: "PR", side: "top", at: 0.5, lbl: "PR" }, { n: "CLR", side: "bottom", at: 0.5, lbl: "CLR" }] }],
    lines: [`M${x} ${ck - 7}L${x + 10} ${ck}L${x} ${ck + 7}`, ardBalon(cx, y - 4), ardBalon(cx, y + h + 4)],
    terms: [
      { id: "D", x: 100, y: d, s: "D", a: "end", dx: -6 }, { id: "Clk", x: 100, y: ck, s: "Clk", a: "end", dx: -6 },
      { id: "PR", x: cx, y: 16, s: "PR'", dy: -6 }, { id: "CLR", x: cx, y: 204, s: "CLR'", dy: 18 },
      { id: "Q", x: 380, y: d, s: "Q", a: "start", dx: 6 }
    ],
    wires: [["D", "f.D"], ["Clk", "f.clk"], ["f.Q", "Q"],
            [{ x: cx, y: 16, o: "v" }, { x: cx, y: y - 8, o: "v" }], [{ x: cx, y: 204, o: "v" }, { x: cx, y: y + h + 8, o: "v" }]]
  };
})();

/* ---------- 9. hafta: Mano'nun iki D flip-floplu analiz örneği ----------
   D_A = Ax + Bx, D_B = A'x, y = (A + B)x' */
ARD_DEVRE.manoD = (() => {
  const FA = { x: 430, y: 30 }, FB = { x: 430, y: 150 };
  const fa = ffBlock("fa", FA.x, FA.y, "D", "A"), fb = ffBlock("fb", FB.x, FB.y, "D", "B");
  const dA = FA.y + 64 * 0.3, dB = FB.y + 64 * 0.3;          // D pinleri
  const qA = FA.y + 16, qB = FB.y + 16;                       // Q pinleri
  // hatlar: x (dış giriş), B, A ve A'dan DEĞİL kapısıyla A' — geri dönüşler üstte iç içe (dıştaki en sola)
  const X = 30, HB = 60, HA = 90, HAn = 152, ALT = 300;
  return {
    w: 620, h: 320,
    buses: [
      { name: "x", x: X, y1: 30, y2: ALT },
      { name: "B", x: HB, y1: 6, y2: ALT, ly: ALT + 14 },
      { name: "A", x: HA, y1: 18, y2: ALT, ly: ALT + 14 },
      { name: "An", label: "A'", x: HAn, y1: 66, y2: ALT, ly: ALT + 14 },
      { name: "clk", label: "Clk", x: 405, y1: 60, y2: 228, ly: 244 }
    ],
    gates: [
      { id: "nA", t: "not", x: 102, y: 54 },                  // A' = DEĞİL(A); kapı girişlerinin arasındaki boşlukta
      { id: "g1", t: "and", x: 180, y: dA - 30 },             // Ax
      { id: "g2", t: "and", x: 180, y: dA + 30 },             // Bx
      { id: "g3", t: "or", x: 290, y: dA - 20 },              // D_A
      { id: "g4", t: "and", x: 180, y: dB - 20 },             // A'x = D_B
      { id: "n1", t: "not", x: 170, y: 226 },                 // x'
      { id: "g5", t: "or", x: 180, y: 260 },                  // A + B
      { id: "g6", t: "and", x: 300, y: 238 }                  // y
    ],
    blocks: [fa.block, fb.block],
    lines: [...fa.lines, ...fb.lines],
    terms: [{ id: "y", x: 600, y: 258, s: "y", a: "start", dx: 6 }],
    wires: [
      ["bus:A", "g1.i0"], ["bus:x", "g1.i1"],
      ["bus:B", "g2.i0"], ["bus:x", "g2.i1"],
      ["g1.o", "g3.i0", { mx: 262 }], ["g2.o", "g3.i1", { mx: 262 }], ["g3.o", "fa.D"],
      ["bus:An", "g4.i0"], ["bus:x", "g4.i1"], ["g4.o", "fb.D", { mx: 380 }],
      ["bus:x", "n1.i0"], ["bus:A", "g5.i0"], ["bus:B", "g5.i1"],
      ["n1.o", "g6.i0", { mx: 280 }], ["g5.o", "g6.i1", { mx: 280 }], ["g6.o", "y"],
      ["bus:clk", "fa.clk"], ["bus:clk", "fb.clk"],
      // geri besleme: çıkış → sağa → yukarı → sola → hattın tepesi
      ["fa.Q", { x: HA, y: 18 }, { via: [[506, qA], [506, 18]] }],
      ["fb.Q", { x: HB, y: 6 }, { via: [[522, qB], [522, 6]] }],
      ["bus:A", "nA.i0"], ["nA.o", { x: HAn, y: 66 }]
    ]
  };
})();

/* ---------- 12. hafta: 4 bitlik senkron ikili sayıcı (T flip-floplar, Count girişi) ----------
   T0 = Count, T1 = Count·A0, T2 = Count·A0·A1, T3 = Count·A0·A1·A2, Elde = Count·A0·A1·A2·A3 */
ARD_DEVRE.senkron = (() => {
  const FFY = 110, FX = [150, 310, 470, 630], GX = [230, 390, 550, 710];
  const T = FFY + 64 * 0.3, CK = FFY + 64 * 0.72, Q = FFY + 16, SAAT = 210, ZY = 40;  // ZY: VE zincirinin üst girişi
  const blocks = [], lines = [], wires = [], dots = [], gates = [];
  FX.forEach((x, i) => {
    const f = ffBlock("f" + i, x, FFY, "T", "A_" + i);
    blocks.push(f.block); lines.push(...f.lines);
    wires.push([{ x: x - 16, y: SAAT, o: "v" }, "f" + i + ".clk"]); dots.push([x - 16, SAAT]);
    gates.push({ id: "a" + i, t: "and", x: GX[i], y: ZY - 10 });      // pinler: i0 y = ZY, i1 y = ZY + 20, çıkış y = ZY + 10
    wires.push(["f" + i + ".Q", "a" + i + ".i1", { mx: x + 68 }]);      // A_i yukarı, zincirin VE kapısına
  });
  // T0 = Count: Count hattı a0'ın üst girişine, dal T0'a
  wires.push(["cnt", "a0.i0"], [{ x: 100, y: ZY, o: "v" }, "f0.T"]); dots.push([100, ZY]);
  // zincir: a_i çıkışı hem T_{i+1}'e hem a_{i+1}'in üst girişine
  for (let i = 0; i < 3; i++) {
    const ox = GX[i] + 45, dal = ox + 14;
    wires.push(["a" + i + ".o", "a" + (i + 1) + ".i0", { mx: GX[i + 1] - 8 }]);
    wires.push([{ x: dal, y: ZY + 10, o: "v" }, "f" + (i + 1) + ".T"]); dots.push([dal, ZY + 10]);
  }
  wires.push(["a3.o", "elde"]);
  return {
    w: 820, h: 240,
    gates, blocks, dots,
    lines: [...lines, `M40 ${SAAT}H${FX[3] - 16}`],
    terms: [
      { id: "cnt", x: 40, y: ZY, s: "Count", a: "end", dx: -6 },
      { id: "elde", x: 800, y: ZY + 10, s: "Elde", a: "end", dx: -4, dy: -8 }
    ],
    wires,
    texts: [{ x: 34, y: SAAT + 4, s: "Clk", a: "end", cls: "lb" }]
  };
})();

/* ===================== DENKLEMDEN ŞEMA (otomatik yerleştirme) =====================
   ardOto({ girisler: ["x"], ffler: [{ ad: "A", tip: "JK" }, …], denk: { J_A: "B", K_A: "B x'", …, y: "A' B x'" }, cikislar: ["y"] })
   Denklem yazımı: çarpım terimleri "+" ile, harfler boşlukla ayrılır; tümleyen "'" ile ("x'"); "A ⊕ x" XOR; "1" / "0" sabit.
   Yerleşim (bütün otomatik şemalarda aynı):
   - solda giriş hatları (tümleyeni gerekiyorsa yanında bir DEĞİL kapısı ve tümleyen hattı),
   - sonra flip-flop çıkış hatları: alttaki flip-flopun Q'su en dışta; geri besleme telleri üstte iç içe, kesişmez,
   - VE kapıları sütunu, VEYA / XOR sütunu, flip-floplar; saat flip-flopların solunda tek hat,
   - çıkış (y) devresi flip-flopların altında. */
function ardIfade(s) {
  s = String(s).trim();
  if (s === "0" || s === "1") return { sabit: s };
  if (s.startsWith("=")) return { ayni: s.slice(1).trim() };            // başka bir girişle aynı tel (ör. K_A: "=J_A")
  if (s.includes("⊕")) return { xor: s.split("⊕").map(x => x.trim()) };
  if (s.includes("⊙")) return { xor: s.split("⊙").map(x => x.trim()), xnor: true };
  return { or: s.split("+").map(p => p.trim().split(/\s+/)) };
}
const ardHat = lit => lit.endsWith("'") ? lit.slice(0, -1) + "n" : lit;
function ardOto(T) {
  const F = T.ffler, n = F.length, ifade = {};
  Object.entries(T.denk).forEach(([k, v]) => ifade[k] = ardIfade(v));
  // kullanılan harfler
  const kul = new Set();
  Object.values(ifade).forEach(e => (e.xor || (e.or || []).flat()).forEach(l => kul.add(l)));
  const gates = [], blocks = [], lines = [], wires = [], terms = [], dots = [], buses = [], texts = [];
  // --- giriş hatları ---
  let X = 30;
  const UST = 6 + 8 * n + 18;                 // geri besleme kanalının altı
  const girisTum = [];
  T.girisler.forEach(g => {
    buses.push({ name: g, x: X, y1: UST - 8, y2: 0 });
    if (kul.has(g + "'")) {
      gates.push({ id: "not_" + g, t: "not", x: X + 12, y: UST + 2 });
      girisTum.push({ g, x: X + 62 });
      buses.push({ name: g + "n", label: g + "'", x: X + 62, y1: UST + 14, y2: 0, ly: 0 });
      wires.push(["bus:" + g, "not_" + g + ".i0"], ["not_" + g + ".o", { x: X + 62, y: UST + 14 }]);
      X += 62 + 30;
    } else X += 30;
  });
  // --- flip-flop çıkış hatları: dıştan içe (alttaki FF'nin Q'su en solda); yalnız Q geri döner,
  //     tümleyen gerekiyorsa hattın yanında bir DEĞİL kapısı ve tümleyen hattı (giriş hatlarındaki gibi) ---
  const sinyal = [];
  for (let i = n - 1; i >= 0; i--) {
    const a = F[i].ad, yalnizTum = kul.has(a + "'") && !kul.has(a);
    // yalnız tümleyen kullanılıyorsa Q' çizilir ve hattın adı A' olur; DEĞİL kapısı gerekmez
    sinyal.push(yalnizTum ? { i, q: "Qn", ad: a + "n", lbl: a + "'" } : { i, q: "Q", ad: a, lbl: a });
  }
  X += 4;
  sinyal.forEach((s, k) => {
    s.x = X; s.yc = 6 + 8 * k;
    if (s.q === "Q" && kul.has(s.ad + "'")) {
      gates.push({ id: "not_" + s.ad, t: "not", x: X + 12, y: UST + 2 });
      buses.push({ name: s.ad + "n", label: s.ad + "'", x: X + 62, y1: UST + 14, y2: 0, ly: 0 });
      wires.push(["bus:" + s.ad, "not_" + s.ad + ".i0"], ["not_" + s.ad + ".o", { x: X + 62, y: UST + 14 }]);
      X += 62 + 26;
    } else X += 26;
  });
  X -= 26;
  const G1 = X + 50, G2 = G1 + 95;
  // --- bantlar: her FF girişi ve her çıkış için bir dikey bölge ---
  const pinler = [];
  F.forEach((f, i) => FF_IN[f.tip].forEach(g => pinler.push({ ff: i, g, ad: g + "_" + f.ad })));
  const cikis = (T.cikislar || []).map(c => ({ ad: c, cikis: true }));
  // her çarpım terimine kapısının gerçek yüksekliği kadar yer (çok girişli VE kapıları üst üste binmesin)
  const terimYuk = pr => pr.length <= 2 ? 46 : 16 * pr.length + 8;
  const bantYuk = e => e.ayni ? 0 : e.sabit ? 30 : e.xor ? Math.max(48, 16 * e.xor.length) + 10 : e.or.reduce((s, pr) => s + terimYuk(pr), 0);
  let y = UST + 10;
  const FFX = G2 + 70 + 10 * pinler.length, ffY = [];
  let ffAlt = -1e9;
  pinler.forEach((p, k) => {
    const e = ifade[p.ad]; p.e = e; p.y0 = y; p.h = bantYuk(e); y += p.h + 8;
  });
  // FF dikey yerleri: ilk girişinin bandına yakın, üst üste binmeden
  F.forEach((f, i) => {
    const ilk = pinler.find(p => p.ff === i), son = [...pinler].reverse().find(p => p.ff === i);
    const orta = (ilk.y0 + son.y0 + son.h) / 2;
    const yy = Math.max(ffAlt + 30, orta - 32, UST);
    ffY.push(yy); ffAlt = yy + 64;
    const fb = ardFF("f" + i, FFX, yy, f.tip, f.ad, false, sinyal.find(s => s.i === i).q);
    blocks.push(fb.block); lines.push(...fb.lines);
  });
  const pinY = (i, g) => { const ins = FF_IN[F[i].tip]; const j = ins.indexOf(g); return ffY[i] + 64 * (ins.length === 1 ? 0.3 : (j === 0 ? 0.22 : 0.78)); };
  y = Math.max(y, ffAlt + 24);
  cikis.forEach(c => { c.e = ifade[c.ad]; c.y0 = y; c.h = bantYuk(c.e); y += c.h + 8; });
  const ALT = y + 4;
  // --- bir bandın devresini kur; çıkış noktasını döndür ---
  const hatTel = (lit, hedef) => wires.push(["bus:" + ardHat(lit), hedef]);
  let gid = 0;
  function kur(e, y0, h) {
    const orta = y0 + h / 2;
    if (e.sabit) return { sabit: e.sabit, y: orta };
    if (e.xor) {
      const m = e.xor.length, gh = m === 2 ? 40 : 16 * m, id = "x" + gid++;
      gates.push({ id, t: e.xnor ? "xnor" : "xor", x: G2, y: orta - gh / 2, n: m, h: gh });
      e.xor.forEach((l, j) => hatTel(l, id + ".i" + j));
      return { pin: id + ".o", y: orta };
    }
    const m = e.or.length, cik = [];
    let yy = y0;
    e.or.forEach((pr, k) => {
      const sy = yy + terimYuk(pr) / 2; yy += terimYuk(pr);
      if (pr.length === 1) { const tid = "t" + gid++; terms.push({ id: tid, x: G1 + 45, y: sy }); hatTel(pr[0], tid); cik.push({ pin: tid, y: sy }); }
      else {
        const id = "a" + gid++, gh = pr.length === 2 ? 40 : 16 * pr.length;
        gates.push({ id, t: "and", x: G1, y: sy - gh / 2, n: pr.length, h: pr.length === 2 ? undefined : gh });
        pr.forEach((l, j) => hatTel(l, id + ".i" + j));
        cik.push({ pin: id + ".o", y: sy });
      }
    });
    if (m === 1) return cik[0];
    const id = "o" + gid++, gh = m === 2 ? 40 : 16 * m;
    gates.push({ id, t: "or", x: G2, y: orta - gh / 2, n: m, h: m === 2 ? undefined : gh });
    cik.forEach((c, k) => wires.push([c.pin, id + ".i" + k, { mx: G1 + 56 + 8 * k }]));
    return { pin: id + ".o", y: orta };
  }
  // FF girişleri
  const pinCik = {};
  pinler.forEach((p, k) => {
    const c = p.e.ayni ? pinCik[p.e.ayni] : kur(p.e, p.y0, p.h), hedef = "f" + p.ff + "." + p.g, mx = FFX - 22 - 10 * k;
    pinCik[p.ad] = c;
    if (c.sabit) { terms.push({ id: "k" + k, x: FFX - 26, y: pinY(p.ff, p.g), s: c.sabit, a: "end", dx: -4 }); wires.push(["k" + k, hedef]); }
    else {
      wires.push([c.pin, hedef, { mx }]);
      if (p.e.ayni) dots.push([mx, c.y]);
    }
  });
  // saat: flip-flopların solunda dikey hat, alttan girer
  const SX = FFX - 12;
  buses.push({ name: "clk", label: "Clk", x: SX, y1: ffY[0] + 20, y2: ALT, ly: ALT + 14 });
  F.forEach((f, i) => wires.push(["bus:clk", "f" + i + ".clk"]));
  // geri besleme: pin → sağa → yukarı (kanal) → sola → hattın tepesi
  sinyal.forEach((s, k) => {
    const py = ffY[s.i] + (s.q === "Q" ? 16 : 48), xr = FFX + 56 + 14 + 12 * (sinyal.length - 1 - k);
    buses.push({ name: s.ad, label: s.lbl, x: s.x, y1: s.yc, y2: ALT, ly: ALT + 14 });
    wires.push(["f" + s.i + "." + s.q, { x: s.x, y: s.yc }, { via: [[xr, py], [xr, s.yc]] }]);
  });
  const SAG = FFX + 56 + 14 + 12 * sinyal.length + 30;
  // çıkışlar
  cikis.forEach((c, k) => {
    const o = kur(c.e, c.y0, c.h), tid = "cik" + k;
    terms.push({ id: tid, x: SAG, y: o.y, s: c.ad, a: "start", dx: 6 });
    wires.push([o.pin, tid]);
  });
  // giriş hatlarının boyu
  buses.forEach(b => { if (!b.y2) b.y2 = ALT; if (b.ly === 0) b.ly = ALT + 14; });
  return { w: SAG + 30, h: ALT + 24, buses, gates, blocks, lines, wires, terms, dots, texts };
}

/* ---------- 9. hafta: analiz örnekleri (denklemler ard-analiz.js'teki ARD_SIMS ile aynı) ---------- */
ARD_DEVRE.dtah = () => ardOto({ girisler: ["x"], ffler: [{ ad: "A", tip: "D" }, { ad: "B", tip: "D" }],
  denk: { D_A: "A ⊕ B", D_B: "A' + x", y: "A' B x'" }, cikislar: ["y"] });
ARD_DEVRE.dxor = () => ardOto({ girisler: ["x", "y"], ffler: [{ ad: "A", tip: "D" }], denk: { D_A: "A ⊕ x ⊕ y" } });
ARD_DEVRE.d11 = () => ardOto({ girisler: ["x"], ffler: [{ ad: "A", tip: "D" }, { ad: "B", tip: "D" }],
  denk: { D_A: "B x", D_B: "x", y: "A" }, cikislar: ["y"] });
ARD_DEVRE.manoJK = () => ardOto({ girisler: ["x"], ffler: [{ ad: "A", tip: "JK" }, { ad: "B", tip: "JK" }],
  denk: { J_A: "B", K_A: "B x'", J_B: "x'", K_B: "A ⊕ x" } });
ARD_DEVRE.jk2 = () => ardOto({ girisler: ["x"], ffler: [{ ad: "A", tip: "JK" }, { ad: "B", tip: "JK" }],
  denk: { J_A: "x", K_A: "B'", J_B: "A", K_B: "x'", y: "A' B" }, cikislar: ["y"] });
ARD_DEVRE.manoT = () => ardOto({ girisler: ["x"], ffler: [{ ad: "A", tip: "T" }, { ad: "B", tip: "T" }],
  denk: { T_A: "B x", T_B: "x", y: "A B" }, cikislar: ["y"] });
ARD_DEVRE.t2 = () => ardOto({ girisler: ["x"], ffler: [{ ad: "A", tip: "T" }, { ad: "B", tip: "T" }],
  denk: { T_A: "x'", T_B: "A + x", y: "A B x" }, cikislar: ["y"] });
ARD_DEVRE.sr2 = () => ardOto({ girisler: ["x"], ffler: [{ ad: "A", tip: "SR" }, { ad: "B", tip: "SR" }],
  denk: { S_A: "B x", R_A: "x'", S_B: "A' x", R_B: "A", y: "A B" }, cikislar: ["y"] });

/* ---------- 10. hafta: tasarım örneklerinin sonuç devreleri (denklemler ard-tasarim.js ile aynı) ---------- */
ARD_DEVRE.uc1 = () => ardOto({ girisler: ["x"], ffler: [{ ad: "A", tip: "D" }, { ad: "B", tip: "D" }],
  denk: { D_A: "A x + B x", D_B: "A x + B' x", y: "A B" }, cikislar: ["y"] });
ARD_DEVRE.m110 = () => ardOto({ girisler: ["x"], ffler: [{ ad: "A", tip: "D" }, { ad: "B", tip: "D" }],
  denk: { D_A: "A x + B x", D_B: "A' B' x", y: "A x'" }, cikislar: ["y"] });
ARD_DEVRE.jkOrnek = () => ardOto({ girisler: ["x"], ffler: [{ ad: "A", tip: "JK" }, { ad: "B", tip: "JK" }],
  denk: { J_A: "B x'", K_A: "B x", J_B: "x", K_B: "A ⊙ x" } });
ARD_DEVRE.jkUD = () => ardOto({ girisler: ["x"], ffler: [{ ad: "A", tip: "JK" }, { ad: "B", tip: "JK" }],
  denk: { J_A: "B ⊕ x", K_A: "=J_A", J_B: "1", K_B: "1" } });
ARD_DEVRE.sayT = () => ardOto({ girisler: [], ffler: [{ ad: "A2", tip: "T" }, { ad: "A1", tip: "T" }, { ad: "A0", tip: "T" }],
  denk: { T_A2: "A1 A0", T_A1: "A0", T_A0: "1" } });
ARD_DEVRE.dz101 = () => ardOto({ girisler: ["x"], ffler: [{ ad: "A", tip: "D" }, { ad: "B", tip: "D" }],
  denk: { D_A: "B x'", D_B: "x", y: "A x" }, cikislar: ["y"] });
ARD_DEVRE.johnson3 = () => ardOto({ girisler: [], ffler: [{ ad: "A", tip: "D" }, { ad: "B", tip: "D" }, { ad: "C", tip: "D" }],
  denk: { D_A: "B", D_B: "C", D_C: "A'" } });
ARD_DEVRE.johnson3d = () => ardOto({ girisler: [], ffler: [{ ad: "A", tip: "D" }, { ad: "B", tip: "D" }, { ad: "C", tip: "D" }],
  denk: { D_A: "B", D_B: "C", D_C: "A' + B' C" } });

/* ===================== YATAY DİZİLER: kaydırmalı sayıcılar ve dalgalı sayıcılar ===================== */
/* Kaydırmalı yazmaç kökenli sayıcı: adlar soldan sağa; her Q bir sonrakinin D'sine; son flip-flopun Q (halka)
   ya da Q' (Johnson) çıkışı üstten dolaşıp ilk D'ye döner. Ortak saat altta. */
function ardKaydirma(adlar, tumleyen, gb) {
  const FY = 70, AR = 170, X0 = 130, d = FY + 16, q = FY + 16, SAAT = 190;   // D pini Q ile aynı hizada: tel düz
  const blocks = [], lines = [], wires = [], dots = [], texts = [];
  adlar.forEach((ad, i) => {
    const x = X0 + AR * i, f = ardFF("f" + i, x, FY, "D", ad, false, tumleyen && i === adlar.length - 1 ? "Qn" : "Q");
    f.block.pins[0].at = 0.25;
    blocks.push(f.block); lines.push(...f.lines);
    if (i) wires.push(["f" + (i - 1) + ".Q", "f" + i + ".D", { mx: x - 40 }]);
    wires.push([{ x: x - 16, y: SAAT, o: "v" }, "f" + i + ".clk"]); dots.push([x - 16, SAAT]);
  });
  const son = adlar.length - 1, xs = X0 + AR * son + 56, sag = xs + 30;
  const gates = [];
  // Johnson: son flip-flopun yalnız Q' çıkışı kullanılır, o çizilir; halka: Q
  wires.push(["f" + son + "." + (tumleyen ? "Qn" : "Q"), "f0.D", { via: [[sag, tumleyen ? FY + 48 : q], [sag, 22], [X0 - 50, 22], [X0 - 50, d]] }]);
  texts.push({ x: (X0 + sag) / 2, y: 16, s: gb || (tumleyen ? adlar[son] + "'" : adlar[son]), cls: "lb" },
             { x: 40, y: SAAT + 5, s: "Clk", a: "end", cls: "lb" });
  lines.push(`M44 ${SAAT}H${X0 + AR * son - 16}`);
  return { w: sag + 30, h: SAAT + 20, blocks, lines, wires, dots, texts, gates };
}

/* Dalgalı sayıcı: T = 1; A0 dış saatle, her A_i bir öncekinin Q çıkışıyla, düşen kenarda (saat girişinde daire).
   temizle: true → A3·A2 VEDEĞİL kapısı bütün CLR' girişlerine (mod-12). */
function ardDalgali(nBit, temizle) {
  const FY = 80, AR = 170, X0 = 130, t = FY + 64 * 0.3, ck = FY + 64 * 0.72, q = FY + 16;
  const blocks = [], lines = [], wires = [], dots = [], texts = [], terms = [], gates = [];
  const CLRY = FY + 64 + 30;
  for (let i = 0; i < nBit; i++) {
    const x = X0 + AR * i, f = ardFF("f" + i, x, FY, "T", "");
    blocks.push(f.block); lines.push(...f.lines);
    terms.push({ id: "bir" + i, x: x - 22, y: t, s: "1", a: "end", dx: -4 }); wires.push(["bir" + i, "f" + i + ".T"]);
    // düşen kenar: saat pininin önünde daire, tel dairenin solundan bağlanır
    lines.push(ardBalon(x - 4, ck));
    const cg = { x: x - 8, y: ck, o: "h" };
    if (i === 0) { terms.push({ id: "clk", x: 40, y: ck, s: "Clk", a: "end", dx: -6 }); wires.push(["clk", cg]); }
    else wires.push(["f" + (i - 1) + ".Q", cg, { via: [[x - 70 + 56 - 40, q], [x - 40, q], [x - 40, ck]] }]);
    // çıkış adı: Q telinden yukarı
    const ox = x + 56 + 18;
    wires.push([{ x: ox, y: q, o: "v" }, { x: ox, y: 24 }]); dots.push([ox, q]);
    texts.push({ x: ox, y: 18, s: "A" + "₀₁₂₃₄₅"[i], cls: "lb" });
    if (temizle) { lines.push(ardBalon(x + 28, FY + 64 + 4)); wires.push([{ x: x + 28, y: FY + 72, o: "v" }, { x: x + 28, y: CLRY }]); dots.push([x + 28, CLRY]); }
  }
  // son Q'nun kendi teli
  const sonX = X0 + AR * (nBit - 1) + 56;
  wires.push(["f" + (nBit - 1) + ".Q", { x: sonX + 18, y: q }]);
  if (temizle) {
    const gx = X0 + AR * (nBit - 1) + 100, gy = CLRY + 20;
    gates.push({ id: "g", t: "nand", x: gx, y: gy });              // girişler gy+10 (A3), gy+30 (A2); çıkış gx+53
    const a3x = X0 + AR * 3 + 56 + 18, a2x = X0 + AR * 2 + 56 + 18;
    wires.push([{ x: a3x, y: q, o: "v" }, "g.i0", { via: [[a3x, gy + 10]] }]);
    wires.push([{ x: a2x, y: q, o: "v" }, "g.i1", { via: [[a2x, gy + 30]] }]);
    wires.push(["g.o", { x: X0 + 28, y: CLRY }, { via: [[gx + 75, gy + 20], [gx + 75, CLRY + 60], [X0 - 20, CLRY + 60], [X0 - 20, CLRY]] }]);
    lines.push(`M${X0 + 28} ${CLRY}H${X0 + AR * 3 + 28}`);
    texts.push({ x: X0 - 26, y: CLRY + 40, s: "CLR'", a: "end", cls: "lb small" });
  }
  return { w: X0 + AR * nBit + (temizle ? 120 : 20), h: temizle ? CLRY + 80 : FY + 100, blocks, lines, wires, dots, texts, terms, gates };
}

/* ---------- 11. hafta ---------- */
ARD_DEVRE.dalgali = () => ardDalgali(4, false);
ARD_DEVRE.mod12 = () => ardDalgali(4, true);
ARD_DEVRE.halka = () => ardKaydirma(["A_3", "A_2", "A_1", "A_0"], false, "A₀ → A₃");
ARD_DEVRE.johnson4 = () => ardKaydirma(["A", "B", "C", "E"], true, "E' → A");
ARD_DEVRE.johnson3sag = () => ardKaydirma(["A", "B", "C"], true, "C' → A");

/* ===================== 12. hafta: yazmaçlar ===================== */
/* Kaydırmalı yazmaç (seri giriş → … → seri çıkış) */
function ardSeriYazmac(adlar) {
  const FY = 70, AR = 170, X0 = 130, q = FY + 16, SAAT = 180;
  const blocks = [], lines = [], wires = [], dots = [], texts = [], terms = [];
  adlar.forEach((ad, i) => {
    const x = X0 + AR * i, f = ardFF("f" + i, x, FY, "D", ad);
    f.block.pins[0].at = 0.25;
    blocks.push(f.block); lines.push(...f.lines);
    if (i) wires.push(["f" + (i - 1) + ".Q", "f" + i + ".D"]);
    wires.push([{ x: x - 16, y: SAAT, o: "v" }, "f" + i + ".clk"]); dots.push([x - 16, SAAT]);
  });
  const son = adlar.length - 1;
  terms.push({ id: "SI", x: 50, y: q, s: "Seri giriş", a: "end", dx: -6 }, { id: "SO", x: X0 + AR * son + 110, y: q, s: "Seri çıkış", a: "start", dx: 6 });
  wires.push(["SI", "f0.D"], ["f" + son + ".Q", "SO"]);
  lines.push(`M44 ${SAAT}H${X0 + AR * son - 16}`);
  texts.push({ x: 40, y: SAAT + 5, s: "Clk", a: "end", cls: "lb" });
  return { w: X0 + AR * son + 230, h: SAAT + 20, blocks, lines, wires, dots, texts, terms };
}

/* Çoklayıcılı yazmaç: her bitte bir çoklayıcı (2×1 ya da 4×1) ve bir D flip-flop.
   kaynak(k, j): k. sütundaki çoklayıcının j. girişi → { q: sütun } (bir flip-flopun Q'su) ya da { dis: "ad" } (dışarıdan). */
function ardMuxYazmac({ n, girisSay, secme, kaynak, adlar }) {
  const AR = 240, X0 = 170, MY = 110, MH = girisSay === 2 ? 70 : 110, MW = 54;
  const FX = k => X0 + AR * k + 100, yY = MY + MH / 2, FY = yY - 16, ck = FY + 64 * 0.72;
  const SY0 = MY + MH + 34, SAAT = SY0 + 14 * secme.length + 22;
  const blocks = [], lines = [], wires = [], dots = [], texts = [], terms = [];
  // satırlar: her Q için bir yatay hat; sağdaki sütunlar daha yukarıda (kesişmeler az olsun)
  const satir = k => 24 + 12 * (n - 1 - k);
  const pinY = j => MY + MH * (2 * j + 1) / (2 * girisSay);
  for (let k = 0; k < n; k++) {
    const x = X0 + AR * k;
    const pins = [];
    for (let j = 0; j < girisSay; j++) pins.push({ n: "i" + j, side: "left", at: (2 * j + 1) / (2 * girisSay), lbl: String(j) });
    secme.forEach((s, m) => pins.push({ n: "s" + m, side: "bottom", at: (m + 1) / (secme.length + 1), lbl: "" }));
    pins.push({ n: "Y", side: "right", at: 0.5 });
    blocks.push({ id: "m" + k, x, y: MY, w: MW, h: MH, label: "MUX", small: true, pins });
    const f = ardFF("f" + k, FX(k), FY, "D", adlar[k]);
    f.block.pins[0].at = 0.25;
    blocks.push(f.block); lines.push(...f.lines);
    wires.push(["m" + k + ".Y", "f" + k + ".D"]);
    // saat
    wires.push([{ x: FX(k) - 14, y: SAAT, o: "v" }, "f" + k + ".clk"]); dots.push([FX(k) - 14, SAAT]);
    // seçme hatları
    secme.forEach((s, m) => { const px = x + MW * (m + 1) / (secme.length + 1); wires.push([{ x: px, y: SY0 + 14 * m, o: "v" }, { x: px, y: MY + MH, o: "v" }]); dots.push([px, SY0 + 14 * m]); });
    // Q → yükselti → satır
    const rx = FX(k) + 56 + 14, ry = satir(k);
    wires.push(["f" + k + ".Q", { x: rx, y: ry }, { via: [[rx, yY]] }]);
    texts.push({ x: rx + 4, y: ry - 4, s: adlar[k].replace(/_(\d)/, (m, d) => "₀₁₂₃"[d]), a: "start", cls: "lb" });
  }
  // girişler: her pin için ayrı bir iniş (x - 12, -24, …)
  const satirUc = {};   // satırın kapsadığı x aralığı
  for (let k = 0; k < n; k++) for (let j = 0; j < girisSay; j++) {
    const x = X0 + AR * k, dx = x - 12 - 12 * j, py = pinY(j), kay = kaynak(k, j);
    if (kay.q != null) {
      const ry = satir(kay.q);
      wires.push([{ x: dx, y: ry, o: "v" }, "m" + k + ".i" + j]); dots.push([dx, ry]);
      const rx = X0 + AR * kay.q + 170, u = satirUc[kay.q] || (satirUc[kay.q] = [1e9, -1e9]);
      u[0] = Math.min(u[0], dx, rx); u[1] = Math.max(u[1], dx, rx);
    } else {
      // dış giriş: en üstten iner, adı tepede; aynı sütunda birden çok dış giriş varsa adlar basamaklanır
      const e = [...Array(j).keys()].filter(jj => kaynak(k, jj).dis != null).length, ty = 6 - 18 * e;
      terms.push({ id: "d" + k + j, x: dx, y: ty, s: kay.dis, a: "middle", dy: -6 });
      wires.push([{ x: dx, y: ty, o: "v" }, "m" + k + ".i" + j]);
    }
  }
  Object.entries(satirUc).forEach(([k, [a, b]]) => lines.push(`M${a} ${satir(+k)}H${b}`));
  // seçme ve saat hatları
  const solX = X0 - 70, sagX = X0 + AR * (n - 1) + MW;
  secme.forEach((s, m) => { lines.push(`M${solX} ${SY0 + 14 * m}H${sagX}`); texts.push({ x: solX - 6, y: SY0 + 14 * m + 5, s, a: "end", cls: "lb" }); });
  lines.push(`M${solX} ${SAAT}H${FX(n - 1) - 14}`);
  texts.push({ x: solX - 6, y: SAAT + 5, s: "Clk", a: "end", cls: "lb" });
  return { w: X0 + AR * n + 40, h: SAAT + 20, blocks, lines, wires, dots, texts, terms };
}

ARD_DEVRE.kaydir4 = () => ardSeriYazmac(["A_3", "A_2", "A_1", "A_0"]);
// paralel yüklemeli: D_i = Load·I_i + Load'·A_i → 2×1 çoklayıcı: 0 ← A_i, 1 ← I_i
ARD_DEVRE.yazmac4 = () => ardMuxYazmac({ n: 4, girisSay: 2, secme: ["Load"], adlar: ["A_3", "A_2", "A_1", "A_0"],
  kaynak: (k, j) => j === 0 ? { q: k } : { dis: "I" + "₃₂₁₀"[k] } });
// evrensel: 0 ← A_i (değişmez), 1 ← sağa kaydır (soldaki bit; A3 için sağa seri giriş), 2 ← sola kaydır (sağdaki bit; A0 için sola seri giriş), 3 ← I_i
ARD_DEVRE.evrensel = () => ardMuxYazmac({ n: 4, girisSay: 4, secme: ["S₁", "S₀"], adlar: ["A_3", "A_2", "A_1", "A_0"],
  kaynak: (k, j) => j === 0 ? { q: k } : j === 1 ? (k === 0 ? { dis: "Sağa SI" } : { q: k - 1 }) : j === 2 ? (k === 3 ? { dis: "Sola SI" } : { q: k + 1 }) : { dis: "I" + "₃₂₁₀"[k] } });

/* Seri toplayıcı (Mano): iki kaydırmalı yazmaç, bir tam toplayıcı, elde için bir D flip-flop */
ARD_DEVRE.seritop = () => {
  const yaz = (id, y, ad) => ({ id, x: 150, y, w: 220, h: 56, label: ad, pins: [
    { n: "SI", side: "left", at: 0.5, lbl: "SI" }, { n: "SO", side: "right", at: 0.5, lbl: "SO" }, { n: "clk", side: "bottom", at: 0.5 }] });
  const TT = { id: "tt", x: 480, y: 60, w: 150, h: 130, label: "Tam\ntoplayıcı", pins: [
    { n: "x", side: "left", at: 0.2, lbl: "x" }, { n: "y", side: "left", at: 0.5, lbl: "y" }, { n: "z", side: "left", at: 0.8, lbl: "z" },
    { n: "S", side: "right", at: 0.3, lbl: "S" }, { n: "C", side: "right", at: 0.7, lbl: "C" }] };
  const F = ardFF("q", 700, 190, "D", "");
  const SAAT = 300;
  return {
    w: 820, h: 320,
    blocks: [yaz("A", 60, "Yazmaç A"), yaz("B", 170, "Yazmaç B"), TT, F.block],
    lines: [...F.lines, `M60 ${SAAT}H684`, "M250 116L260 106L270 116", "M250 226L260 216L270 226"],   // yazmaçların saat üçgeni
    wires: [
      ["A.SO", "tt.x", { mx: 430 }], ["B.SO", "tt.y", { mx: 445 }], ["bsi", "B.SI"],
      ["tt.S", "A.SI", { via: [[660, 99], [660, 20], [110, 20], [110, 88]] }],     // toplam A'nın soluna kayar
      ["tt.C", "q.D", { mx: 676 }],
      ["q.Q", "tt.z", { via: [[776, 206], [776, 272], [460, 272], [460, 164]] }],   // elde z'ye döner
      [{ x: 135, y: SAAT, o: "v" }, "A.clk", { via: [[135, 143], [260, 143]] }], [{ x: 260, y: SAAT, o: "v" }, "B.clk"],
      [{ x: 684, y: SAAT, o: "v" }, "q.clk"]
    ],
    terms: [{ id: "bsi", x: 96, y: 198, s: "Seri giriş", a: "end", dx: -6 }],
    dots: [[135, SAAT], [260, SAAT], [684, SAAT]],
    texts: [{ x: 54, y: SAAT + 5, s: "Clk", a: "end", cls: "lb" }, { x: 728, y: 182, s: "elde", cls: "lb small" }]
  };
};

/* Sayıcılar (denklemler slayttakiyle aynı) */
ARD_DEVRE.yukasa = () => ardOto({ girisler: ["Up", "Down"], ffler: [{ ad: "A3", tip: "T" }, { ad: "A2", tip: "T" }, { ad: "A1", tip: "T" }, { ad: "A0", tip: "T" }],
  denk: { T_A3: "Up A2 A1 A0 + Up' Down A2' A1' A0'", T_A2: "Up A1 A0 + Up' Down A1' A0'", T_A1: "Up A0 + Up' Down A0'", T_A0: "Up + Down" } });
ARD_DEVRE.bcd = () => ardOto({ girisler: [], ffler: [{ ad: "Q8", tip: "T" }, { ad: "Q4", tip: "T" }, { ad: "Q2", tip: "T" }, { ad: "Q1", tip: "T" }],
  denk: { T_Q8: "Q8 Q1 + Q4 Q2 Q1", T_Q4: "Q2 Q1", T_Q2: "Q8' Q1", T_Q1: "1", y: "Q8 Q1" }, cikislar: ["y"] });
ARD_DEVRE.keyfi = () => ardOto({ girisler: [], ffler: [{ ad: "A", tip: "JK" }, { ad: "B", tip: "JK" }, { ad: "C", tip: "JK" }],
  denk: { J_A: "B", K_A: "=J_A", J_B: "C", K_B: "1", J_C: "B'", K_C: "1" } });
// paralel yüklemeli sayıcının bir biti: öncelik Clear > Load > Count; C = alttaki bitlerin VE'si (elde)
// D = Clear'·Load·I + Clear'·Load'·Count'·A + Clear'·Load'·Count·(A ⊕ C)
ARD_DEVRE.yuklemeliBit = () => ardOto({ girisler: ["Clear", "Load", "Count", "I", "C"], ffler: [{ ad: "A", tip: "D" }],
  denk: { D_A: "Clear' Load I + Clear' Load' Count' A + Clear' Load' Count A C' + Clear' Load' Count A' C" } });

/* ===================== 14. hafta III: boru hattı ve skor tablosu ===================== */
// boru hattı yazmacı: ince uzun blok, verilen yüksekliklerde sol/sağ pin çifti
const ardBYaz = (id, x, ys, ad) => ({ id, x, y: 20, w: 18, h: 290, label: "", pins: ys.flatMap(y => [
  { n: "l" + y, side: "left", at: (y - 20) / 290 }, { n: "r" + y, side: "right", at: (y - 20) / 290 }]), ad });
const ardKutu = (id, x, y, w, h, label, pins) => ({ id, x, y, w, h, label, pins: pins.map(([n, side, py, lbl]) => ({ n, side, at: side === "left" || side === "right" ? (py - y) / h : (py - x) / w, lbl })) });

ARD_DEVRE.borYol = () => {
  const FD = ardBYaz("fd", 200, [150]), DE = ardBYaz("de", 380, [130, 170, 255]), EM = ardBYaz("em", 530, [150, 255]), MW = ardBYaz("mw", 700, [80, 150, 255]);
  const blocks = [
    ardKutu("pc", 20, 125, 44, 50, "PC", [["i", "left", 150], ["o", "right", 150]]),
    ardKutu("bir", 90, 30, 50, 36, "+1", [["i", "left", 48], ["o", "right", 48]]),
    ardKutu("pm", 90, 105, 84, 90, "Program\nbelleği", [["i", "left", 150], ["o", "right", 150]]),
    FD,
    ardKutu("rf", 240, 92, 120, 116, "Yazmaç\ndosyası", [["i", "left", 150], ["a", "right", 130], ["b", "right", 170], ["w", "bottom", 300]]),
    ardKutu("kc", 240, 228, 120, 54, "Kontrol\nçözücü", [["i", "left", 255], ["o", "right", 255]]),
    DE,
    ardKutu("alu", 430, 105, 70, 90, "ALU", [["a", "left", 130], ["b", "left", 170], ["o", "right", 150]]),
    EM,
    ardKutu("dm", 580, 105, 90, 90, "Veri\nbelleği", [["i", "left", 150], ["o", "right", 150]]),
    MW,
    ardKutu("mx", 745, 60, 40, 110, "MUX", [["y", "left", 80, "0"], ["d", "left", 150, "1"], ["s", "bottom", 765], ["o", "right", 115]])
  ];
  return {
    w: 830, h: 350, blocks,
    wires: [
      ["pc.o", "pm.i"], [{ x: 77, y: 150, o: "v" }, "bir.i"], ["bir.o", "pc.i", { via: [[160, 48], [160, 8], [8, 8], [8, 150]] }],
      ["pm.o", "fd.l150"], ["fd.r150", "rf.i"], [{ x: 235, y: 150, o: "v" }, "kc.i"],
      ["rf.a", "de.l130"], ["rf.b", "de.l170"], ["kc.o", "de.l255"],
      ["de.r130", "alu.a"], ["de.r170", "alu.b"], ["alu.o", "em.l150"], ["de.r255", "em.l255"],
      ["em.r150", "dm.i"], [{ x: 562, y: 150, o: "v" }, "mw.l80"], ["dm.o", "mw.l150"], ["em.r255", "mw.l255"],
      ["mw.r80", "mx.y"], ["mw.r150", "mx.d"], ["mw.r255", "mx.s", { via: [[765, 255]] }],
      ["mx.o", "rf.w", { via: [[805, 115], [805, 322], [300, 322]] }]
    ],
    dots: [[77, 150], [235, 150], [562, 150]],
    texts: [
      { x: 210, y: 14, s: "F/D", cls: "lb small" }, { x: 390, y: 14, s: "D/E", cls: "lb small" }, { x: 540, y: 14, s: "E/M", cls: "lb small" }, { x: 710, y: 14, s: "M/W", cls: "lb small" },
      { x: 120, y: 342, s: "F", cls: "lb" }, { x: 300, y: 342, s: "D", cls: "lb" }, { x: 465, y: 342, s: "E", cls: "lb" }, { x: 625, y: 342, s: "M", cls: "lb" }, { x: 770, y: 342, s: "W", cls: "lb" },
      { x: 465, y: 248, s: "kontrol", cls: "lb small" }, { x: 640, y: 76, s: "Y", cls: "lb small" },
      { x: 370, y: 125, s: "A", cls: "lb small" }, { x: 370, y: 165, s: "B", cls: "lb small" }, { x: 322, y: 318, s: "yaz", a: "start", cls: "lb small" }
    ]
  };
};

ARD_DEVRE.borYon = () => {
  const DE = ardBYaz("de", 40, [88, 208, 345]), EM = ardBYaz("em", 380, [175, 345]), MW = ardBYaz("mw", 480, [175, 345]);
  DE.h = EM.h = MW.h = 340; [DE, EM, MW].forEach(b => b.pins.forEach(p => p.at = (p.at * 290) / 340));
  const blocks = [DE, EM, MW,
    ardKutu("ma", 160, 70, 70, 90, "MUX", [["i0", "left", 88, "0"], ["i1", "left", 115, "1"], ["i2", "left", 142, "2"], ["s", "top", 195], ["o", "right", 115]]),
    ardKutu("mb", 160, 190, 70, 90, "MUX", [["i0", "left", 208, "0"], ["i1", "left", 235, "1"], ["i2", "left", 262, "2"], ["s", "bottom", 195], ["o", "right", 235]]),
    ardKutu("alu", 260, 95, 70, 160, "ALU", [["a", "left", 115], ["b", "left", 235], ["o", "right", 175]]),
    ardKutu("yb", 150, 300, 200, 64, "Yönlendirme\nbirimi", [["i", "left", 345], ["em", "bottom", 330], ["mw", "bottom", 300], ["sa", "left", 315], ["sb", "top", 195]])
  ];
  return {
    w: 600, h: 420, blocks,
    wires: [
      ["de.r88", "ma.i0"], ["de.r208", "mb.i0"], ["ma.o", "alu.a"], ["mb.o", "alu.b"], ["alu.o", "em.l175"], ["em.r175", "mw.l175"],
      // E/M.Y geri: ALU girişlerinin 1 numaralı ucuna
      [{ x: 440, y: 175, o: "v" }, { x: 130, y: 115 }, { via: [[440, 22], [130, 22], [130, 115]] }], [{ x: 130, y: 115, o: "v" }, "ma.i1"], [{ x: 130, y: 115, o: "v" }, "mb.i1"],
      // M/W (Y ya da MDR) geri: 2 numaralı uca
      ["mw.r175", { x: 116, y: 142 }, { via: [[540, 175], [540, 8], [116, 8], [116, 142]] }], [{ x: 116, y: 142, o: "v" }, "ma.i2"], [{ x: 116, y: 142, o: "v" }, "mb.i2"],
      ["de.r345", "yb.i"], ["yb.sb", "mb.s"], ["yb.sa", "ma.s", { via: [[100, 315], [100, 56], [195, 56]] }],
      ["em.r345", "yb.em", { via: [[410, 345], [410, 392], [330, 392]] }], ["mw.r345", "yb.mw", { via: [[510, 345], [510, 404], [300, 404]] }]
    ],
    dots: [[440, 175], [130, 115], [116, 142]],
    texts: [
      { x: 49, y: 14, s: "D/E", cls: "lb small" }, { x: 389, y: 14, s: "E/M", cls: "lb small" }, { x: 489, y: 14, s: "M/W", cls: "lb small" },
      { x: 300, y: 34, s: "E/M.Y", cls: "lb small" }, { x: 300, y: 0, s: "M/W: Y ya da MDR", cls: "lb small" },
      { x: 66, y: 338, s: "D/E.Rd, Rs", a: "start", cls: "lb small" }, { x: 420, y: 386, s: "E/M.Rd, RegYaz", a: "start", cls: "lb small" }, { x: 520, y: 410, s: "M/W.Rd, RegYaz", a: "start", cls: "lb small" }
    ]
  };
};

ARD_DEVRE.borAlgila = () => ({
  w: 760, h: 270,
  blocks: [
    ardKutu("k1", 170, 30, 96, 60, "2 bit\neşit mi?", [["a", "left", 45], ["b", "left", 75], ["o", "right", 60]]),
    ardKutu("k2", 170, 120, 96, 60, "2 bit\neşit mi?", [["a", "left", 135], ["b", "left", 165], ["o", "right", 150]])
  ],
  gates: [
    { id: "g1", t: "and", x: 310, y: 50 },      // eşit · OkurRd   (girişler 60, 80; çıkış 70)
    { id: "g2", t: "and", x: 310, y: 130 },     // eşit · OkurRs   (girişler 140, 160; çıkış 150)
    { id: "g3", t: "or", x: 400, y: 90 },       // girişler 100, 120; çıkış 110
    { id: "g4", t: "and", x: 490, y: 100 },     // · D/E.DMOku     (girişler 110, 130; çıkış 120)
    { id: "n1", t: "not", x: 600, y: 168 }
  ],
  terms: [
    { id: "deRd", x: 40, y: 20, s: "D/E.Rd", a: "end", dx: -6 }, { id: "fdRd", x: 40, y: 75, s: "F/D.Rd", a: "end", dx: -6 }, { id: "fdRs", x: 40, y: 165, s: "F/D.Rs", a: "end", dx: -6 },
    { id: "okRd", x: 40, y: 205, s: "Rd okunur", a: "end", dx: -6 }, { id: "okRs", x: 40, y: 228, s: "Rs okunur", a: "end", dx: -6 },
    { id: "ld", x: 40, y: 250, s: "D/E.DMOku (LD)", a: "end", dx: -6 },
    { id: "bek", x: 720, y: 120, s: "Bekle → D/E kontrolü ← 0 (baloncuk)", a: "start", dx: 6 },
    { id: "yaz", x: 720, y: 180, s: "PCYaz, F/DYaz", a: "start", dx: 6 }
  ],
  wires: [
    ["deRd", "k1.a", { via: [[140, 20], [140, 45]] }], [{ x: 140, y: 45, o: "v" }, "k2.a", { via: [[140, 135]] }],
    ["fdRd", "k1.b"], ["fdRs", "k2.b"],
    ["k1.o", "g1.i0", { mx: 290 }], ["okRd", "g1.i1", { via: [[280, 205], [280, 80]] }],
    ["k2.o", "g2.i0", { mx: 290 }], ["okRs", "g2.i1", { via: [[296, 228], [296, 160]] }],
    ["g1.o", "g3.i0", { mx: 375 }], ["g2.o", "g3.i1", { mx: 375 }], ["g3.o", "g4.i0"], ["ld", "g4.i1", { via: [[470, 250], [470, 130]] }],
    ["g4.o", "bek"], [{ x: 570, y: 120, o: "v" }, "n1.i0", { via: [[570, 180]] }], ["n1.o", "yaz"]
  ],
  dots: [[140, 45], [570, 120]]
});

ARD_DEVRE.skorBlok = () => ({
  w: 880, h: 330,
  blocks: [
    ardKutu("kom", 20, 130, 110, 60, "Sıradaki\nkomut", [["o", "right", 160]]),
    ardKutu("cik", 170, 116, 150, 88, "Çıkar izni\nbirim boş\nWAW yok", [["i", "left", 160], ["o", "right", 160], ["t", "top", 245], ["b", "bottom", 245]]),
    ardKutu("ytab", 150, 10, 300, 60, "Yazmaç durum tablosu\nR0–R3: meşgul, birim", [["b", "bottom", 245], ["r", "right", 40]]),
    ardKutu("btab", 150, 250, 300, 60, "Birim durum tablosu\nmeşgul, Rd, Rs, hazır", [["t", "top", 245], ["r", "right", 280]]),
    ardKutu("oku", 370, 116, 160, 88, "Oku izni\nkaynaklar hazır\nRAW yok", [["i", "left", 160], ["o", "right", 160], ["t", "top", 480], ["b", "bottom", 480]]),
    ardKutu("alu", 580, 80, 100, 56, "ALU₁, ALU₂\n1 saat", [["i", "left", 108], ["o", "right", 108]]),
    ardKutu("bel", 580, 190, 100, 56, "Bellek\n3 saat", [["i", "left", 218], ["o", "right", 218]]),
    ardKutu("yaz", 730, 116, 120, 88, "Yaz izni\nWAR yok", [["a", "left", 140], ["b", "left", 180], ["t", "top", 790]])
  ],
  wires: [
    ["kom.o", "cik.i"], ["ytab.b", "cik.t"], ["btab.t", "cik.b"], ["cik.o", "oku.i"],
    ["oku.o", "alu.i", { mx: 555 }], ["oku.o", "bel.i", { mx: 555 }], ["alu.o", "yaz.a", { mx: 705 }], ["bel.o", "yaz.b", { mx: 705 }],
    ["ytab.r", "oku.t", { via: [[480, 40]] }], ["ytab.r", "yaz.t", { via: [[790, 40]] }], ["btab.r", "oku.b", { via: [[480, 280]] }]
  ],
  dots: [[555, 160], [480, 40]]
});

/* Kenar payı: şema görünür olduğunda bütün çizim (yazılar dahil) ölçülür ve görünüm kutusu gerekiyorsa
   büyütülür; "Count" gibi sola yaslı yazılar kenardan kesilmez. Gizli slaytta ölçülemediği için
   slayt açılınca yapılır. */
function ardDevreKutu(svg) {
  if (svg.dataset.kutu) return;
  let b;
  try { b = svg.getBBox(); } catch (e) { return; }
  if (!b || !b.width) return;
  const [x, y, w, h] = svg.getAttribute("viewBox").split(/[\s,]+/).map(Number), m = 6;
  const x0 = Math.min(x, b.x - m), y0 = Math.min(y, b.y - m);
  const x1 = Math.max(x + w, b.x + b.width + m), y1 = Math.max(y + h, b.y + b.height + m);
  svg.setAttribute("viewBox", `${x0} ${y0} ${x1 - x0} ${y1 - y0}`);
  svg.style.maxWidth = Math.round((x1 - x0) * 1.5) + "px";
  svg.dataset.kutu = "1";
}
const ardDevreSlayt = sec => sec && sec.querySelectorAll("svg.devre[data-ard-devre]").forEach(ardDevreKutu);

/* Çiz: ders.js yüklenirken var olan şemalar çizilir; bunlar sayfa yüklenince */
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("svg.devre[data-ard-devre]").forEach(svg => {
    const spec = ARD_DEVRE[svg.dataset.ardDevre];
    if (!spec) { svg.replaceChildren(); console.warn("ard-devre: tanım yok", svg.dataset.ardDevre); return; }
    svg.setAttribute("role", "img");
    drawCircuit(svg, typeof spec === "function" ? spec() : spec);
  });
  if (window.Reveal && Reveal.on) {
    const simdiki = () => ardDevreSlayt(Reveal.getCurrentSlide());
    if (Reveal.isReady()) simdiki(); else Reveal.on("ready", simdiki);
    Reveal.on("slidechanged", simdiki);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(simdiki);
  }
});

