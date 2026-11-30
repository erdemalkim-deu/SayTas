/* =====================================================================
   SAYISAL TASARIM — 3. ve 5. hafta kapı düzeyi şemaları (29/11/2026)
   ard-devre.js'ten SONRA yüklenir; tanımları ARD_DEVRE'ye ekler (çizim: ders.js → drawCircuit).
   Tam ekran: D tuşu ya da çift tıklama (ardisil.js).

   Kurallar (ard-komb-sema.js ile aynı):
   - Birden çok kapıya giden girişler soldaki dikey hatlardır; tümleyeni gerekenler bir DEĞİL
     kapısıyla hemen sağdaki ikinci hatta çevrilir. Tek kapıya giden girişler doğrudan etiketlenir.
   - Slayttaki örnek değerler vurgu rengindedir.
   ===================================================================== */
(() => {
const D = ARD_DEVRE;

/* giriş hatları: düz ve tümlenmiş çiftler (x, x', y, y' …); ilk kapı girişi yTop + 52'den aşağıda olmalı */
function ciftHat(adlar, x0, yTop, yBot) {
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
const hat = (name, x, y1, y2, label) => ({ name, label: label || name, x, y1, y2 });

/* ===================== 3. HAFTA ===================== */

/* Tahtada: F = xy' + x'z + yz' */
D.b3Tahta = () => {
  const S = ciftHat(["x", "y", "z"], 40, 30, 290);
  return Object.assign(ekle(S, {
    gates: [{ id: "a1", t: "and", x: 400, y: 80, label: "xy'", cls: "gate vurgu" }, { id: "a2", t: "and", x: 400, y: 150, label: "x'z" },
      { id: "a3", t: "and", x: 400, y: 220, label: "yz'" }, { id: "o", t: "or", n: 3, x: 520, y: 146, cls: "gate vurgu" }],
    wires: [["bus:x", "a1.i0"], ["bus:yn", "a1.i1"], ["bus:xn", "a2.i0"], ["bus:z", "a2.i1"], ["bus:y", "a3.i0"], ["bus:zn", "a3.i1"],
      ["a1.o", "o.i0", { mx: 490, cls: "w vurgu" }], ["a2.o", "o.i1", { mx: 496 }], ["a3.o", "o.i2", { mx: 490 }], ["o.o", "F", { cls: "w vurgu" }]],
    terms: [{ id: "F", x: 620, y: 170, s: "F", a: "start", dx: 6 }],
    texts: [{ x: 40, y: 318, s: "xyz = 101 → xy' = 1 → F = 1;  kapı girişi 2 + 2 + 2 + 3 = 9", a: "start", cls: "lb vurgu" }]
  }), { w: 680, h: 330 });
};

/* Literal sayısı: x'y'z + x'yz + xy'  ile  x'z + xy' */
D.b3Maliyet1 = () => {
  const S = ciftHat(["x", "y"], 30, 30, 290);
  S.buses.push(hat("z", 250, 30, 290));
  return Object.assign(ekle(S, {
    gates: [{ id: "a1", t: "and", n: 3, x: 320, y: 70, label: "x'y'z" }, { id: "a2", t: "and", n: 3, x: 320, y: 140, label: "x'yz" },
      { id: "a3", t: "and", x: 320, y: 214, label: "xy'" }, { id: "o", t: "or", n: 3, x: 440, y: 136 }],
    wires: [["bus:xn", "a1.i0"], ["bus:yn", "a1.i1"], ["bus:z", "a1.i2"], ["bus:xn", "a2.i0"], ["bus:y", "a2.i1"], ["bus:z", "a2.i2"],
      ["bus:x", "a3.i0"], ["bus:yn", "a3.i1"], ["a1.o", "o.i0", { mx: 410 }], ["a2.o", "o.i1", { mx: 416 }], ["a3.o", "o.i2", { mx: 410 }], ["o.o", "F"]],
    terms: [{ id: "F", x: 530, y: 160, s: "F", a: "start", dx: 6 }],
    texts: [{ x: 30, y: 316, s: "3 + 3 + 2 + 3 = 11 kapı girişi", a: "start", cls: "lb vurgu" }]
  }), { w: 570, h: 325 });
};
D.b3Maliyet2 = () => {
  const S = ciftHat(["x", "y"], 30, 30, 290);
  S.buses.push(hat("z", 250, 30, 290));
  return Object.assign(ekle(S, {
    gates: [{ id: "a1", t: "and", x: 320, y: 90, label: "x'z" }, { id: "a2", t: "and", x: 320, y: 180, label: "xy'" }, { id: "o", t: "or", x: 440, y: 130 }],
    wires: [["bus:xn", "a1.i0"], ["bus:z", "a1.i1"], ["bus:x", "a2.i0"], ["bus:yn", "a2.i1"], ["a1.o", "o.i0", { mx: 410 }], ["a2.o", "o.i1", { mx: 410 }], ["o.o", "F"]],
    terms: [{ id: "F", x: 530, y: 150, s: "F", a: "start", dx: 6 }],
    texts: [{ x: 30, y: 316, s: "2 + 2 + 2 = 6 kapı girişi", a: "start", cls: "lb vurgu" }]
  }), { w: 570, h: 325 });
};

/* İki ve üç seviyeli gerçekleme */
const bes = () => ["A", "B", "C", "D", "E"].map((n, i) => hat(n, 30 + i * 32, 30, 250));
D.b3Seviye3 = () => ({
  w: 560, h: 290, buses: bes(),
  gates: [{ id: "g1", t: "and", x: 230, y: 40, label: "AB" }, { id: "g2", t: "or", x: 230, y: 170 },
    { id: "g3", t: "and", x: 330, y: 140 }, { id: "g4", t: "or", x: 440, y: 90 }],
  wires: [["bus:A", "g1.i0"], ["bus:B", "g1.i1"], ["bus:D", "g2.i0"], ["bus:E", "g2.i1"], ["bus:C", "g3.i0"], ["g2.o", "g3.i1", { mx: 300 }],
    ["g1.o", "g4.i0", { mx: 415 }], ["g3.o", "g4.i1", { mx: 415 }], ["g4.o", "F"]],
  terms: [{ id: "F", x: 530, y: 110, s: "F", a: "start", dx: 6 }],
  texts: [{ x: 255, y: 228, s: "D + E", cls: "lb small" }, { x: 355, y: 132, s: "C(D + E)", cls: "lb small" },
    { x: 255, y: 280, s: "1. seviye", cls: "lb small" }, { x: 355, y: 280, s: "2. seviye", cls: "lb small" }, { x: 465, y: 280, s: "3. seviye", cls: "lb small" }]
});
D.b3Seviye2 = () => ({
  w: 470, h: 290, buses: bes(),
  gates: [{ id: "g1", t: "and", x: 230, y: 40, label: "AB" }, { id: "g2", t: "and", x: 230, y: 110, label: "CD" }, { id: "g3", t: "and", x: 230, y: 180, label: "CE" },
    { id: "o", t: "or", n: 3, x: 340, y: 106 }],
  wires: [["bus:A", "g1.i0"], ["bus:B", "g1.i1"], ["bus:C", "g2.i0"], ["bus:D", "g2.i1"], ["bus:C", "g3.i0"], ["bus:E", "g3.i1"],
    ["g1.o", "o.i0", { mx: 310 }], ["g2.o", "o.i1", { mx: 316 }], ["g3.o", "o.i2", { mx: 310 }], ["o.o", "F"]],
  terms: [{ id: "F", x: 430, y: 130, s: "F", a: "start", dx: 6 }],
  texts: [{ x: 255, y: 280, s: "1. seviye", cls: "lb small" }, { x: 365, y: 280, s: "2. seviye", cls: "lb small" }]
});

/* Sekiz temel kapı */
D.b3Kapilar = () => {
  const K = [["VE", "and", "F = xy"], ["VEYA", "or", "F = x + y"], ["DEĞİL", "not", "F = x'"], ["Tampon", "buf", "F = x"],
    ["VEDEĞİL", "nand", "F = (xy)'"], ["VEYADEĞİL", "nor", "F = (x + y)'"], ["XOR", "xor", "F = x ⊕ y"], ["XNOR", "xnor", "F = x ⊙ y"]];
  const gates = [], terms = [], wires = [], texts = [], lines = [];
  K.forEach(([ad, t, f], k) => {
    const cx = (k % 4) * 215, cy = Math.floor(k / 4) * 165, tek = t === "not" || t === "buf";
    gates.push({ id: "g" + k, t, n: tek ? 1 : 2, x: cx + 80, y: tek ? cy + 63 : cy + 55 });
    if (tek) { terms.push({ id: `x${k}`, x: cx + 35, y: cy + 75, s: "x", a: "end", dx: -6 }); wires.push([`x${k}`, `g${k}.i0`]); }
    else {
      terms.push({ id: `x${k}`, x: cx + 35, y: cy + 65, s: "x", a: "end", dx: -6 }, { id: `y${k}`, x: cx + 35, y: cy + 85, s: "y", a: "end", dx: -6 });
      wires.push([`x${k}`, `g${k}.i0`], [`y${k}`, `g${k}.i1`]);
    }
    terms.push({ id: `F${k}`, x: cx + 180, y: cy + 75, s: "F", a: "start", dx: 6 });
    wires.push([`g${k}.o`, `F${k}`]);
    texts.push({ x: cx + 105, y: cy + 34, s: ad, cls: "lb" }, { x: cx + 105, y: cy + 135, s: f, cls: "lb vurgu" });
    lines.push({ d: `M${cx + 4} ${cy + 6}h205v150h-205Z`, cls: "ince" });
  });
  return { w: 862, h: 335, gates, terms, wires, texts, lines };
};

/* Çok girişli kapılar: x = 1, y = 1, z = 0 */
D.b3NorZincir = () => ({
  w: 360, h: 170,
  gates: [{ id: "g1", t: "nor", x: 90, y: 20 }, { id: "g2", t: "nor", x: 210, y: 50 }],
  terms: [{ id: "x", x: 40, y: 30, s: "x = 1", a: "end", dx: -6 }, { id: "y", x: 40, y: 50, s: "y = 1", a: "end", dx: -6 }, { id: "z", x: 40, y: 110, s: "z = 0", a: "end", dx: -6 },
    { id: "F", x: 320, y: 70, s: "1", a: "start", dx: 6 }],
  wires: [["x", "g1.i0"], ["y", "g1.i1"], ["g1.o", "g2.i0", { mx: 180 }], ["z", "g2.i1", { mx: 180 }], ["g2.o", "F", { cls: "w vurgu" }]],
  texts: [{ x: 160, y: 30, s: "0", cls: "lb vurgu" }, { x: 180, y: 160, s: "(x ↓ y) ↓ z = 1", cls: "lb vurgu" }]
});
D.b3Nor3 = () => ({
  w: 300, h: 170,
  gates: [{ id: "g", t: "nor", n: 3, x: 110, y: 40 }],
  terms: [{ id: "x", x: 60, y: 48, s: "x = 1", a: "end", dx: -6 }, { id: "y", x: 60, y: 64, s: "y = 1", a: "end", dx: -6 }, { id: "z", x: 60, y: 80, s: "z = 0", a: "end", dx: -6 },
    { id: "F", x: 230, y: 64, s: "0", a: "start", dx: 6 }],
  wires: [["x", "g.i0"], ["y", "g.i1"], ["z", "g.i2"], ["g.o", "F", { cls: "w vurgu" }]],
  texts: [{ x: 150, y: 160, s: "(x + y + z)' = 0", cls: "lb vurgu" }]
});
D.b3Xor3 = () => ({
  w: 360, h: 170,
  gates: [{ id: "g1", t: "xor", x: 100, y: 20 }, { id: "g2", t: "xor", x: 220, y: 50 }],
  terms: [{ id: "x", x: 40, y: 30, s: "x = 1", a: "end", dx: -6 }, { id: "y", x: 40, y: 50, s: "y = 1", a: "end", dx: -6 }, { id: "z", x: 40, y: 110, s: "z = 0", a: "end", dx: -6 },
    { id: "F", x: 320, y: 70, s: "0", a: "start", dx: 6 }],
  wires: [["x", "g1.i0"], ["y", "g1.i1"], ["g1.o", "g2.i0", { mx: 185 }], ["z", "g2.i1", { mx: 185 }], ["g2.o", "F", { cls: "w vurgu" }]],
  texts: [{ x: 165, y: 30, s: "0", cls: "lb vurgu" }, { x: 180, y: 160, s: "x ⊕ y ⊕ z = 0", cls: "lb vurgu" }]
});

/* Pozitif ve negatif mantık */
D.b3Pozitif = () => {
  const ucgen = (x, y) => ({ d: `M${x} ${y}L${x + 12} ${y}L${x} ${y - 9}Z`, cls: "dot vurgu-dolu" });
  return {
    w: 800, h: 210,
    blocks: [{ id: "k", x: 70, y: 50, w: 100, h: 90, label: "Kapı", pins: [{ n: "x", side: "left", at: 25 / 90 }, { n: "y", side: "left", at: 65 / 90 }, { n: "F", side: "right", at: 0.5 }] }],
    gates: [{ id: "p", t: "and", x: 370, y: 75 }, { id: "n", t: "or", x: 620, y: 75 }],
    terms: [{ id: "kx", x: 30, y: 75, s: "x", a: "end", dx: -6 }, { id: "ky", x: 30, y: 115, s: "y", a: "end", dx: -6 }, { id: "kF", x: 220, y: 95, s: "F", a: "start", dx: 6 },
      { id: "px", x: 320, y: 85, s: "x", a: "end", dx: -6 }, { id: "py", x: 320, y: 105, s: "y", a: "end", dx: -6 }, { id: "pF", x: 470, y: 95, s: "F", a: "start", dx: 6 },
      { id: "nx", x: 560, y: 85, s: "x", a: "end", dx: -6 }, { id: "ny", x: 560, y: 105, s: "y", a: "end", dx: -6 }, { id: "nF", x: 730, y: 95, s: "F", a: "start", dx: 6 }],
    wires: [["kx", "k.x"], ["ky", "k.y"], ["k.F", "kF"], ["px", "p.i0"], ["py", "p.i1"], ["p.o", "pF"], ["nx", "n.i0"], ["ny", "n.i1"], ["n.o", "nF"]],
    lines: [ucgen(592, 85), ucgen(592, 105), ucgen(690, 95)],
    texts: [{ x: 120, y: 30, s: "Gerilim (H, L)", cls: "lb" }, { x: 395, y: 30, s: "Pozitif mantık: VE", cls: "lb" }, { x: 650, y: 30, s: "Negatif mantık: VEYA", cls: "lb" },
      { x: 120, y: 175, s: "F = H yalnız x = y = H", cls: "lb small" }, { x: 395, y: 175, s: "H = 1, L = 0", cls: "lb small" },
      { x: 650, y: 175, s: "L = 1, H = 0; üçgen: polarite", cls: "lb small vurgu" }]
  };
};

/* ===================== 5. HAFTA ===================== */

/* VE-VEYA-DEĞİL ve VEYA-VE-DEĞİL: iki seviyeli yapılar */
function ikiYapi(ust, alt) {
  const gates = [], terms = [], wires = [], texts = [];
  [ust, alt].forEach(([baslik, t1, t2, son, eAd], s) => {
    const yo = s * 200, p = "s" + s;
    texts.push({ x: 200, y: yo + 14, s: baslik, cls: "lb vurgu" });
    gates.push({ id: p + "g1", t: t1, x: 110, y: yo + 25 }, { id: p + "g2", t: t1, x: 110, y: yo + 95 }, { id: p + "f", t: son, n: 3, x: 270, y: yo + 71 });
    [["A", 35], ["B", 55], ["C", 105], ["D", 125], [eAd, 160]].forEach(([n, y]) => terms.push({ id: p + n, x: 60, y: yo + y, s: n, a: "end", dx: -6 }));
    terms.push({ id: p + "F", x: 380, y: yo + 95, s: "F", a: "start", dx: 6 });
    wires.push([p + "A", p + "g1.i0"], [p + "B", p + "g1.i1"], [p + "C", p + "g2.i0"], [p + "D", p + "g2.i1"],
      [p + "g1.o", p + "f.i0", { mx: 230 }], [p + "g2.o", p + "f.i1", { mx: 236 }], [p + eAd, p + "f.i2", { mx: 230 }], [p + "f.o", p + "F"]);
  });
  return { w: 430, h: 380, gates, terms, wires, texts };
}
D.n5Aoi = () => ikiYapi(["VE–VEYADEĞİL", "and", "and", "nor", "E"], ["VEDEĞİL–VE", "nand", "nand", "and", "E'"]);
D.n5Oai = () => ikiYapi(["VEYA–VEDEĞİL", "or", "or", "nand", "E"], ["VEYADEĞİL–VEYA", "nor", "nor", "or", "E'"]);

/* Tahtada: tek VE-VEYA-DEĞİL, F = (B'D + ABD')' */
D.n5TekAoi = () => {
  const S = ciftHat(["B", "D"], 90, 30, 250);
  S.buses.push(hat("A", 30, 30, 250));
  return Object.assign(ekle(S, {
    gates: [{ id: "a1", t: "and", x: 340, y: 80, label: "B'D" }, { id: "a2", t: "and", n: 3, x: 340, y: 150, label: "ABD'" }, { id: "o", t: "nor", x: 450, y: 110, cls: "gate vurgu" }],
    wires: [["bus:Bn", "a1.i0"], ["bus:D", "a1.i1"], ["bus:A", "a2.i0"], ["bus:B", "a2.i1"], ["bus:Dn", "a2.i2"],
      ["a1.o", "o.i0", { mx: 425 }], ["a2.o", "o.i1", { mx: 425 }], ["o.o", "F"]],
    terms: [{ id: "F", x: 550, y: 130, s: "F", a: "start", dx: 6 }],
    texts: [{ x: 30, y: 280, s: "F' = B'D + ABD'  →  F = (B'D + ABD')': tek VE-VEYA-DEĞİL", a: "start", cls: "lb vurgu" }]
  }), { w: 600, h: 290 });
};

/* Eşlik üreteci (3 bit) ve denetleyicisi (4 bit) */
D.n5Uretec = () => ({
  w: 360, h: 170,
  gates: [{ id: "g1", t: "xor", x: 100, y: 20 }, { id: "g2", t: "xor", x: 220, y: 50 }],
  terms: [{ id: "x", x: 40, y: 30, s: "x", a: "end", dx: -6 }, { id: "y", x: 40, y: 50, s: "y", a: "end", dx: -6 }, { id: "z", x: 40, y: 110, s: "z", a: "end", dx: -6 },
    { id: "P", x: 320, y: 70, s: "P", a: "start", dx: 6 }],
  wires: [["x", "g1.i0"], ["y", "g1.i1"], ["g1.o", "g2.i0", { mx: 185 }], ["z", "g2.i1", { mx: 185 }], ["g2.o", "P"]],
  texts: [{ x: 180, y: 160, s: "P = x ⊕ y ⊕ z", cls: "lb vurgu" }]
});
D.n5Denetci = () => ({
  w: 380, h: 200,
  gates: [{ id: "g1", t: "xor", x: 100, y: 20 }, { id: "g2", t: "xor", x: 100, y: 110 }, { id: "g3", t: "xor", x: 230, y: 65 }],
  terms: [{ id: "x", x: 40, y: 30, s: "x", a: "end", dx: -6 }, { id: "y", x: 40, y: 50, s: "y", a: "end", dx: -6 },
    { id: "z", x: 40, y: 120, s: "z", a: "end", dx: -6 }, { id: "p", x: 40, y: 140, s: "P", a: "end", dx: -6 }, { id: "C", x: 340, y: 85, s: "C", a: "start", dx: 6 }],
  wires: [["x", "g1.i0"], ["y", "g1.i1"], ["z", "g2.i0"], ["p", "g2.i1"], ["g1.o", "g3.i0", { mx: 200 }], ["g2.o", "g3.i1", { mx: 200 }], ["g3.o", "C"]],
  texts: [{ x: 190, y: 190, s: "C = 1: tek sayıda bit bozuk", cls: "lb vurgu" }]
});

/* Dört bitlik eşlik: zincir ve ağaç, örnek wxyz = 1011 */
D.n5Zincir = () => ({
  w: 430, h: 200,
  gates: [{ id: "g1", t: "xor", x: 90, y: 20 }, { id: "g2", t: "xor", x: 190, y: 60 }, { id: "g3", t: "xor", x: 290, y: 100 }],
  terms: [{ id: "w", x: 40, y: 30, s: "w = 1", a: "end", dx: -6 }, { id: "x", x: 40, y: 50, s: "x = 0", a: "end", dx: -6 },
    { id: "y", x: 40, y: 90, s: "y = 1", a: "end", dx: -6 }, { id: "z", x: 40, y: 130, s: "z = 1", a: "end", dx: -6 }, { id: "P", x: 380, y: 120, s: "P = 1", a: "start", dx: 6 }],
  wires: [["w", "g1.i0"], ["x", "g1.i1"], ["g1.o", "g2.i0", { mx: 165 }], ["y", "g2.i1"], ["g2.o", "g3.i0", { mx: 265 }], ["z", "g3.i1"], ["g3.o", "P", { cls: "w vurgu" }]],
  texts: [{ x: 150, y: 32, s: "1", cls: "lb vurgu" }, { x: 250, y: 72, s: "0", cls: "lb vurgu" }, { x: 215, y: 185, s: "3 XOR, 3 kapı gecikmesi", cls: "lb vurgu" }]
});
D.n5Agac = () => ({
  w: 400, h: 200,
  gates: [{ id: "g1", t: "xor", x: 120, y: 20 }, { id: "g2", t: "xor", x: 120, y: 100 }, { id: "g3", t: "xor", x: 250, y: 60 }],
  terms: [{ id: "w", x: 60, y: 30, s: "w = 1", a: "end", dx: -6 }, { id: "x", x: 60, y: 50, s: "x = 0", a: "end", dx: -6 },
    { id: "y", x: 60, y: 110, s: "y = 1", a: "end", dx: -6 }, { id: "z", x: 60, y: 130, s: "z = 1", a: "end", dx: -6 }, { id: "P", x: 340, y: 80, s: "P = 1", a: "start", dx: 6 }],
  wires: [["w", "g1.i0"], ["x", "g1.i1"], ["y", "g2.i0"], ["z", "g2.i1"], ["g1.o", "g3.i0", { mx: 215 }], ["g2.o", "g3.i1", { mx: 215 }], ["g3.o", "P", { cls: "w vurgu" }]],
  texts: [{ x: 185, y: 32, s: "1", cls: "lb vurgu" }, { x: 185, y: 112, s: "0", cls: "lb vurgu" }, { x: 200, y: 185, s: "3 XOR, 2 kapı gecikmesi", cls: "lb vurgu" }]
});
})();

