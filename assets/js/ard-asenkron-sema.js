/* =====================================================================
   SAYISAL TASARIM — Ek: asenkron devre şemaları (29/11/2026)
   ard-devre.js'ten SONRA yüklenir; tanımları ARD_DEVRE'ye ekler (çizim: ders.js → drawCircuit).
   Tam ekran: D tuşu ya da çift tıklama (ardisil.js).

   Kurallar (ard-asenkron.js'teki "analiz" çizimiyle aynı):
   - Girişler ve ikincil değişkenler (y) soldaki dikey hatlardır; hat adları altta yazılır.
   - Geri besleme: Y → Δ (geri besleme gecikmesi) → y; dönüş yolları üstten, birbirini kesmeden döner.
   - Denklemler slayt metniyle aynıdır; fazlalık (tehlike giderme) terimleri vurgu rengindedir.
   ===================================================================== */
(() => {
const D = ARD_DEVRE;
const daire = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
const delta = (id, x, y) => ({ id, x, y: y - 15, w: 40, h: 30, label: "Δ", pins: [{ n: "i", side: "left", at: 0.5 }, { n: "o", side: "right", at: 0.5 }] });
const hat = (name, label, x, y1, y2) => ({ name, label, x, y1, y2, lx: x, ly: y2 + 16 });
// ok: (x1,y1) → (x2,y2) düğüm kenarına kadar çizgi ve ok başı (r: düğüm yarıçapı)
function ok(x1, y1, x2, y2, r = 20, cls = "w") {
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
  const ax = x1 + ux * r, ay = y1 + uy * r, bx = x2 - ux * r, by = y2 - uy * r;
  const k = 10, w = 5;
  return [{ d: `M${ax} ${ay}L${bx} ${by}`, cls },
    { d: `M${bx} ${by}L${bx - ux * k - uy * w} ${by - uy * k + ux * w}L${bx - ux * k + uy * w} ${by - uy * k - ux * w}Z`, cls: cls === "w" ? "dot" : "dot vurgu-dolu" }];
}

/* ---------- Asenkron devrenin genel blok şeması ---------- */
D.asnBlok = () => ({
  w: 600, h: 380,
  blocks: [
    { id: "k", x: 200, y: 40, w: 200, h: 240, label: "Kombinasyonel\ndevre", pins: [{ n: "x", side: "left", at: 40 / 240 }, { n: "z", side: "right", at: 40 / 240 },
      { n: "y1", side: "left", at: 120 / 240 }, { n: "yk", side: "left", at: 200 / 240 }, { n: "Y1", side: "right", at: 120 / 240 }, { n: "Yk", side: "right", at: 200 / 240 }] },
    delta("d1", 450, 160), delta("dk", 450, 240)
  ],
  terms: [{ id: "tx", x: 60, y: 80 }, { id: "tz", x: 540, y: 80 }],
  wires: [["tx", "k.x"], ["k.z", "tz"], ["k.Y1", "d1.i"], ["k.Yk", "dk.i"]],
  lines: ["M490 160H560V340H140V160H200", "M490 240H530V310H170V240H200", "M175 87L185 73", "M415 87L425 73"],
  texts: [
    { x: 64, y: 72, s: "n giriş x", a: "start", cls: "lb" }, { x: 536, y: 72, s: "m çıkış z", a: "end", cls: "lb" },
    { x: 420, y: 152, s: "Y_1", cls: "lb" }, { x: 420, y: 232, s: "Y_k", cls: "lb" }, { x: 420, y: 205, s: "⋮", cls: "lb" },
    { x: 180, y: 152, s: "y_1", cls: "lb" }, { x: 186, y: 232, s: "y_k", cls: "lb" }, { x: 180, y: 205, s: "⋮", cls: "lb" },
    { x: 350, y: 368, s: "Δ: geri besleme yolundaki gecikme; Y uyarma, y ikincil değişken", cls: "lb small" },
    { x: 300, y: 300, s: "kararlı: her i için Y_i = y_i", cls: "lb small vurgu" }
  ]
});

/* ---------- Tahtada: Y = x1x2 + x1y ---------- */
D.asnTahta1 = () => ({
  w: 520, h: 230,
  buses: [hat("x1", "x_1", 30, 40, 175), hat("x2", "x_2", 60, 40, 175), hat("y", "y", 90, 14, 175)],
  gates: [{ id: "g1", t: "and", x: 170, y: 40, label: "x_{1}x_{2}" }, { id: "g2", t: "and", x: 170, y: 120, label: "x_{1}y" }, { id: "o", t: "or", x: 290, y: 80 }],
  blocks: [delta("d", 400, 100)],
  wires: [["bus:x1", "g1.i0"], ["bus:x2", "g1.i1"], ["bus:x1", "g2.i0"], ["bus:y", "g2.i1"],
    ["g1.o", "o.i0", { mx: 262 }], ["g2.o", "o.i1", { mx: 262 }], ["o.o", "d.i"]],
  lines: ["M440 100H470V14H90"],
  dots: [],
  texts: [{ x: 365, y: 92, s: "Y", cls: "lb" }, { x: 455, y: 92, s: "y", cls: "lb" },
    { x: 280, y: 222, s: "Y = x_{1}x_{2} + x_{1}y: x_{1}x_{2} = 10 iken y kendini tutar (bellek)", cls: "lb small vurgu" }]
});

/* ---------- VEYADEĞİL SR mandal, geri besleme Q'dan kesilmiş ---------- */
D.asnSR = () => ({
  w: 500, h: 220,
  gates: [{ id: "g1", t: "nor", x: 200, y: 30 }, { id: "g2", t: "nor", x: 200, y: 130 }],
  blocks: [delta("d", 320, 50)],
  terms: [{ id: "R", x: 60, y: 40, s: "R", a: "end", dx: -6 }, { id: "S", x: 60, y: 160, s: "S", a: "end", dx: -6 }],
  wires: [["R", "g1.i0"], ["S", "g2.i1"], ["g1.o", "d.i"]],
  lines: [
    "M258 150H280V95H180V60H200",                         // Q' → üst kapının alt girişi
    { d: "M360 50H420V115H170V140H200", cls: "w vurgu" },  // y (= Q) → alt kapının üst girişi
    "M420 50H436"                                          // Q çıkışı
  ],
  dots: [[420, 50]],
  texts: [{ x: 290, y: 42, s: "Y", cls: "lb" }, { x: 390, y: 42, s: "y = Q", cls: "lb vurgu" }, { x: 290, y: 168, s: "Q'", cls: "lb" },
    { x: 440, y: 55, s: "Q", a: "start", cls: "lb" },
    { x: 250, y: 205, s: "kesim noktası Q: Y = SR' + R'y", cls: "lb small vurgu" }]
});

/* ---------- İki SR mandallı devre ---------- */
D.asnMandalli = () => {
  const mandal = (id, y) => ({ id, x: 430, y, w: 100, h: 100, label: "SR\nmandal",
    pins: [{ n: "S", side: "left", at: 0.2, lbl: "S" }, { n: "R", side: "left", at: 0.8, lbl: "R" }, { n: "Q", side: "right", at: 0.5, lbl: "Q" }] });
  return {
    w: 640, h: 388,
    buses: [hat("x1", "x_1", 30, 30, 330), hat("x1n", "x_1'", 90, 40, 330), hat("x2", "x_2", 140, 30, 330), hat("x2n", "x_2'", 200, 40, 330),
      hat("y2", "y_2", 240, 8, 330), hat("y1", "y_1", 270, 20, 330)],
    gates: [{ id: "n1", t: "not", x: 42, y: 28 }, { id: "n2", t: "not", x: 152, y: 28 },
      { id: "s1", t: "and", x: 330, y: 60, label: "S_1" }, { id: "r1", t: "and", x: 330, y: 120, label: "R_1" },
      { id: "s2", t: "and", x: 330, y: 220, label: "S_2" }, { id: "r2", t: "and", x: 330, y: 280, label: "R_2" }],
    blocks: [mandal("m1", 60), mandal("m2", 220)],
    terms: [{ id: "t1", x: 90, y: 40 }, { id: "t2", x: 200, y: 40 }],
    wires: [["bus:x1", "n1.i0"], ["n1.o", "t1"], ["bus:x2", "n2.i0"], ["n2.o", "t2"],
      ["bus:x1", "s1.i0"], ["bus:y2", "s1.i1"], ["bus:x1n", "r1.i0"], ["bus:x2n", "r1.i1"],
      ["bus:x1", "s2.i0"], ["bus:x2", "s2.i1"], ["bus:x2n", "r2.i0"], ["bus:y1", "r2.i1"],
      ["s1.o", "m1.S", { mx: 400 }], ["r1.o", "m1.R", { mx: 400 }], ["s2.o", "m2.S", { mx: 400 }], ["r2.o", "m2.R", { mx: 400 }]],
    lines: ["M530 110H570V20H270", "M530 270H600V8H240"],
    texts: [{ x: 548, y: 102, s: "y_1", cls: "lb" }, { x: 548, y: 262, s: "y_2", cls: "lb" },
      { x: 320, y: 378, s: "S_{1} = x_{1}y_{2}, R_{1} = x_{1}'x_{2}', S_{2} = x_{1}x_{2}, R_{2} = x_{2}'y_{1}", cls: "lb small vurgu" }]
  };
};

/* ---------- Kapılı mandal: kapılarla ve SR mandalla ---------- */
D.asnKapiliKapi = () => ({
  w: 560, h: 276,
  buses: [hat("D", "D", 30, 14, 220), hat("G", "G", 60, 30, 220), hat("Gn", "G'", 120, 42, 220), hat("y", "y", 160, 10, 220)],
  gates: [{ id: "n", t: "not", x: 72, y: 30 }, { id: "a1", t: "and", x: 230, y: 40, label: "DG" }, { id: "a2", t: "and", x: 230, y: 104, label: "G'y" },
    { id: "a3", t: "and", x: 230, y: 168, label: "Dy", cls: "gate vurgu" }, { id: "o", t: "or", n: 3, x: 340, y: 100 }],
  blocks: [delta("d", 420, 124)],
  terms: [{ id: "tn", x: 120, y: 42 }, { id: "Q", x: 540, y: 124, s: "Q", a: "start", dx: 6 }],
  wires: [["bus:G", "n.i0"], ["n.o", "tn"], ["bus:D", "a1.i0"], ["bus:G", "a1.i1"], ["bus:Gn", "a2.i0"], ["bus:y", "a2.i1"],
    ["bus:D", "a3.i0", { cls: "w vurgu" }], ["bus:y", "a3.i1", { cls: "w vurgu" }],
    ["a1.o", "o.i0", { mx: 310 }], ["a2.o", "o.i1", { mx: 316 }], ["a3.o", "o.i2", { mx: 310, cls: "w vurgu" }], ["o.o", "d.i"]],
  lines: ["M460 124H540", "M490 124V10H160"],
  dots: [[490, 124]],
  texts: [{ x: 400, y: 116, s: "Y", cls: "lb" }, { x: 475, y: 116, s: "y", cls: "lb" },
    { x: 280, y: 268, s: "Y = DG + G'y + Dy (Dy: fazlalık terimi, tehlikeyi giderir)", cls: "lb small vurgu" }]
});
D.asnKapiliSR = () => ({
  w: 470, h: 272,
  buses: [hat("D", "D", 30, 20, 220), hat("Dn", "D'", 90, 32, 220), hat("G", "G", 130, 20, 220)],
  gates: [{ id: "n", t: "not", x: 42, y: 20 }, { id: "s", t: "and", x: 200, y: 50, label: "S = DG" }, { id: "r", t: "and", x: 200, y: 150, label: "R = D'G" }],
  blocks: [{ id: "m", x: 310, y: 50, w: 100, h: 140, label: "SR\nmandal",
    pins: [{ n: "S", side: "left", at: 20 / 140, lbl: "S" }, { n: "R", side: "left", at: 120 / 140, lbl: "R" }, { n: "Q", side: "right", at: 0.5, lbl: "Q" }] }],
  terms: [{ id: "tn", x: 90, y: 32 }, { id: "Q", x: 450, y: 120, s: "Q", a: "start", dx: 6 }],
  wires: [["bus:D", "n.i0"], ["n.o", "tn"], ["bus:D", "s.i0"], ["bus:G", "s.i1"], ["bus:Dn", "r.i0"], ["bus:G", "r.i1"],
    ["s.o", "m.S"], ["r.o", "m.R"], ["m.Q", "Q"]],
  texts: [{ x: 235, y: 262, s: "G = 0 iken S = R = 0: mandal korur", cls: "lb small vurgu" }]
});

/* ---------- Birleştirme diyagramı ---------- */
D.asnBirlestirme = () => {
  const P = { a: [200, 70], c: [80, 160], d: [200, 250], b: [360, 70], e: [480, 160], f: [360, 250] };
  const lines = [
    { d: `M${P.a}L${P.c}L${P.d}Z`, cls: "zemin" }, { d: `M${P.b}L${P.e}L${P.f}Z`, cls: "zemin" }
  ];
  const kenar = [["a", "c", 1], ["a", "d", 1], ["c", "d", 1], ["b", "e", 1], ["b", "f", 1], ["e", "f", 1], ["a", "b", 0]];
  kenar.forEach(([u, v, s]) => lines.push({ d: `M${P[u]}L${P[v]}`, cls: s ? "w vurgu" : "w" }));
  const texts = [];
  Object.entries(P).forEach(([k, [x, y]]) => { lines.push({ d: daire(x, y, 20), cls: "gate" }); texts.push({ x, y: y + 6, s: k, cls: "lb" }); });
  texts.push({ x: 160, y: 172, s: "(a, c, d)", cls: "lb small vurgu" }, { x: 400, y: 172, s: "(b, e, f)", cls: "lb small vurgu" },
    { x: 280, y: 40, s: "(a, b) de uyumlu", cls: "lb small" }, { x: 280, y: 300, s: "seçilen iki küme bütün durumları kapsar: iki satır", cls: "lb small vurgu" });
  return { w: 560, h: 310, lines, texts };
};

/* ---------- Yarışsız atama: geçiş diyagramı ---------- */
D.asnGecis = () => {
  const lines = [], texts = [], dug = (k, x, y, kod, dx = 0) => { lines.push({ d: daire(x, y, 22), cls: "gate" }); texts.push({ x, y: y + 6, s: k, cls: "lb" }); if (kod) texts.push({ x: x + dx, y: y + 5, s: kod, a: dx < 0 ? "end" : "start", cls: "lb vurgu" }); };
  // solda üçgen: üç satır, hepsi birbirine geçiyor
  lines.push({ d: "M120 60L40 200M120 60L200 200M40 200L200 200", cls: "w" });
  lines.push({ d: "M40 200L200 200", cls: "w vurgu" });
  dug("a", 120, 60); dug("b", 40, 200); dug("c", 200, 200);
  texts.push({ x: 120, y: 260, s: "üç satır, üç geçiş: iki bitle olmaz", cls: "lb small" });
  // sağda kare: Karnaugh komşuluğu, d ek satır
  const A = [360, 60], B = [520, 60], C = [520, 200], Dd = [360, 200];
  lines.push({ d: `M${A}L${B}M${B}L${C}`, cls: "w" }, { d: `M${A}L${Dd}L${C}`, cls: "w vurgu" });
  dug("a", ...A, "00", -30); dug("b", ...B, "01", 30); dug("c", ...C, "11", 30); dug("d", ...Dd, "10", -30);
  texts.push({ x: 440, y: 268, s: "a ↔ c geçişi d üzerinden: her adım tek bit", cls: "lb small vurgu" });
  return { w: 580, h: 280, lines, texts };
};

/* ---------- Statik-1 tehlike: F = x'z + xy (+ yz) ---------- */
function tehlike(ekli) {
  const gates = [{ id: "n", t: "not", x: 42, y: 28 }, { id: "a1", t: "and", x: 220, y: 40, label: "x'z" }, { id: "a2", t: "and", x: 220, y: 110, label: "xy" },
    { id: "o", t: "or", n: ekli ? 3 : 2, x: 340, y: ekli ? 96 : 70 }];
  const wires = [["bus:x", "n.i0"], ["n.o", "tn"], ["bus:xn", "a1.i0"], ["bus:z", "a1.i1"], ["bus:x", "a2.i0"], ["bus:y", "a2.i1"],
    ["a1.o", "o.i0", { mx: 310 }], ["a2.o", "o.i1", { mx: 316 }], ["o.o", "F"]];
  if (ekli) {
    gates.push({ id: "a3", t: "and", x: 220, y: 180, label: "yz", cls: "gate vurgu" });
    wires.push(["bus:y", "a3.i0", { cls: "w vurgu" }], ["bus:z", "a3.i1", { cls: "w vurgu" }], ["a3.o", "o.i2", { mx: 310, cls: "w vurgu" }]);
  }
  const yF = ekli ? 120 : 90;
  return {
    w: 470, h: 250,
    buses: [hat("x", "x", 30, 20, 215), hat("xn", "x'", 90, 40, 215), hat("y", "y", 130, 20, 215), hat("z", "z", 160, 20, 215)],
    gates, wires,
    terms: [{ id: "tn", x: 90, y: 40 }, { id: "F", x: 440, y: yF, s: "F", a: "start", dx: 6 }],
    texts: [{ x: 300, y: 245, s: ekli ? "yz, x değişirken F'yi 1'de tutar" : "y = z = 1, x: 1 → 0 iken F bir an 0", cls: "lb small vurgu" }]
  };
}
D.asnTehlike = () => tehlike(false);
D.asnTehlikeYok = () => tehlike(true);

/* ---------- İkiye bölen devre: geçiş halkası ---------- */
D.asnHalka = () => {
  const P = { a: [200, 80], b: [420, 80], c: [420, 260], d: [200, 260] }, K = { a: "00", b: "01", c: "11", d: "10" }, Z = { a: 0, b: 0, c: 1, d: 1 };
  const lines = [], texts = [], R = 34;
  [["a", "b", "x: 0 → 1", 0], ["b", "c", "x: 1 → 0, z tümlenir", 1], ["c", "d", "x: 0 → 1", 0], ["d", "a", "x: 1 → 0, z tümlenir", 1]].forEach(([u, v, s, vur]) => {
    lines.push(...ok(...P[u], ...P[v], R, vur ? "w vurgu" : "w"));
    const dikey = P[u][0] === P[v][0], mx = (P[u][0] + P[v][0]) / 2, my = (P[u][1] + P[v][1]) / 2;
    texts.push({ x: dikey ? mx + (mx > 300 ? 12 : -12) : mx, y: dikey ? my + 5 : my - 10, s, a: dikey ? (mx > 300 ? "start" : "end") : "middle", cls: vur ? "lb small vurgu" : "lb small" });
  });
  Object.entries(P).forEach(([k, [x, y]]) => {
    lines.push({ d: daire(x, y, R), cls: "gate" });
    texts.push({ x, y: y - 2, s: k, cls: "lb" }, { x, y: y + 16, s: K[k], cls: "lb small" }, { x, y: y < 150 ? y - 44 : y + 56, s: "z = " + Z[k], cls: "lb small" });
  });
  return { w: 620, h: 330, lines, texts };
};
})();

