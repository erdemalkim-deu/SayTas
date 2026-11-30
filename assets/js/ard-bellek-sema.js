/* =====================================================================
   SAYISAL TASARIM — 13. hafta bellek ve programlanabilir mantık şemaları (29/11/2026)
   ard-devre.js'ten SONRA yüklenir; tanımları ARD_DEVRE'ye ekler, çizimi ard-devre.js yapar
   (ders.js → drawCircuit). Tam ekran: D tuşu ya da çift tıklama (ardisil.js).

   Çizim kuralları:
   - Programlanabilir bağlantı × ile gösterilir (Mano'daki kısa gösterim: VE/VEYA kapısının
     tek giriş hattı, üzerindeki × bağlantıların hepsini temsil eder).
   - Vurgulanan yol (seçilen sözcük, seçilen satır) vurgu rengiyle ve kalın çizilir.
   - Sayılar slaytlardaki tablolarla aynıdır; tablolar değişirse buradaki veriler de değişmelidir.
   ===================================================================== */
(() => {
const D = ARD_DEVRE;
const capraz = (x, y, s = 5) => `M${x - s} ${y - s}L${x + s} ${y + s}M${x + s} ${y - s}L${x - s} ${y + s}`;
const egik = (x, y, yatay = true) => yatay ? `M${x - 5} ${y + 7}L${x + 5} ${y - 7}` : `M${x - 7} ${y + 5}L${x + 7} ${y - 5}`;
const kutuYol = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}Z`;
const daire = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
// aşağı bakan kapılar (giriş üstten, çıkış alttan)
const veyaAsagi = (x, y, w = 36, h = 44) => `M${x - w / 2} ${y}Q${x} ${y + 10} ${x + w / 2} ${y}Q${x + w / 2} ${y + h * 0.65} ${x} ${y + h}Q${x - w / 2} ${y + h * 0.65} ${x - w / 2} ${y}Z`;
const xorEk = (x, y, w = 36) => `M${x - w / 2} ${y - 7}Q${x} ${y + 3} ${x + w / 2} ${y - 7}`;
const degilAsagi = (x, y) => [{ d: `M${x - 10} ${y}L${x + 10} ${y}L${x} ${y + 18}Z`, cls: "gate" }, { d: daire(x, y + 22, 4), cls: "gate" }];
const sub = i => "_" + i;

/* ---------- RAM blok şeması: iki biçim yan yana ---------- */
function ramBlok(k1, k2) {
  return {
    w: 560, h: 270,
    blocks: [ardKutu("m", 200, 60, 190, 150, "Bellek birimi\n2ᵏ sözcük\nher sözcük n bit", [["a", "left", 95], ["r", "left", 150], ["y", "left", 185], ["di", "top", 295], ["do", "bottom", 295]])],
    terms: [{ id: "adr", x: 20, y: 95 }, { id: "c1", x: 20, y: 150 }, { id: "c2", x: 20, y: 185 }, { id: "vg", x: 295, y: 10, o: "v" }, { id: "vc", x: 295, y: 262, o: "v" }],
    wires: [["adr", "m.a"], ["c1", "m.r"], ["c2", "m.y"], ["vg", "m.di"], ["m.do", "vc"]],
    lines: [egik(172, 95), egik(295, 35, false), egik(295, 238, false)],
    texts: [
      { x: 24, y: 86, s: "k adres hattı", a: "start", cls: "lb" }, { x: 172, y: 80, s: "k", cls: "lb small" },
      { x: 24, y: 141, s: k1, a: "start", cls: "lb" }, { x: 24, y: 176, s: k2, a: "start", cls: "lb" },
      { x: 310, y: 30, s: "n veri girişi", a: "start", cls: "lb" }, { x: 310, y: 248, s: "n veri çıkışı", a: "start", cls: "lb" }
    ]
  };
}
D.ramBlok = () => ramBlok("Okuma", "Yazma");
D.ramYonga = () => ramBlok("Bellek etkin", "R/W'");

/* ---------- İkili hücre (BC): SR mandal + kapılar ---------- */
D.hucre = () => ({
  w: 790, h: 310,
  buses: [
    { name: "G", label: "Giriş", x: 40, y1: 25, y2: 150 }, { name: "S", label: "Seç", x: 95, y1: 25, y2: 258 },
    { name: "RW", label: "R/W'", x: 150, y1: 25, y2: 274 },
    { name: "Gn", label: "Giriş'", x: 250, y1: 32, y2: 230, lx: 256, ly: 52, la: "start" },
    { name: "Y", label: "Yaz", x: 300, y1: 72, y2: 215, lx: 306, ly: 92, la: "start" }
  ],
  gates: [
    { id: "n1", t: "not", x: 180, y: 20 }, { id: "n2", t: "not", x: 180, y: 60 },
    { id: "g1", t: "and", n: 3, x: 360, y: 100 }, { id: "g2", t: "and", n: 3, x: 360, y: 180 },
    { id: "g3", t: "and", n: 3, x: 600, y: 240 }
  ],
  blocks: [ardKutu("sr", 440, 104, 110, 120, "SR\nmandal", [["s", "left", 124, "S"], ["r", "left", 204, "R"], ["q", "right", 164, "Q"]])],
  terms: [{ id: "gnT", x: 250, y: 32 }, { id: "yT", x: 300, y: 72 }, { id: "cik", x: 720, y: 264, s: "Çıkış", a: "start", dx: 6 }],
  wires: [
    ["bus:G", "n1.i0"], ["n1.o", "gnT"], ["bus:RW", "n2.i0"], ["n2.o", "yT"],
    ["bus:S", "g1.i0"], ["bus:Y", "g1.i1"], ["bus:G", "g1.i2"], ["g1.o", "sr.s"],
    ["bus:S", "g2.i0"], ["bus:Y", "g2.i1"], ["bus:Gn", "g2.i2"], ["g2.o", "sr.r"],
    ["bus:S", "g3.i0"], ["bus:RW", "g3.i1"], ["sr.q", "g3.i2", { mx: 570 }], ["g3.o", "cik"]
  ],
  texts: [
    { x: 236, y: 18, s: "Yaz = (R/W')' : 1 iken yazma", a: "start" },
    { x: 600, y: 230, s: "okuma: Seç · R/W' · Q", a: "start" }
  ]
});

/* ---------- Okuma ve yazma çevrimi: dalga şekilleri ---------- */
function cevrim(tur) {
  const x0 = 120, k = 4.2, X = t => x0 + t * k, lines = [], texts = [], rects = [];
  const sat = [["Saat", 44], ["Adres", 96], ["Etkin", 142], ["R/W'", 188], [tur === "yaz" ? "Veri gir." : "Veri çık.", 238]];
  sat.forEach(([ad, y]) => texts.push({ x: 6, y: y + 5, s: ad, a: "start", cls: "lb" }));
  [0, 20, 40, 60, 80].forEach(t => lines.push({ d: `M${X(t)} 26V262`, cls: "ince" }));
  ["T_1", "T_2", "T_3", "T_1"].forEach((s, i) => texts.push({ x: X(i * 20 + 10), y: 18, s, cls: "lb" }));
  const hi = y => y - 13, lo = y => y + 13;
  let d = `M${X(0)} ${lo(44)}`;                        // saat: her çevrimin ilk yarısı 1
  for (let t = 0; t < 80; t += 20) d += `L${X(t)} ${hi(44)}L${X(t + 10)} ${hi(44)}L${X(t + 10)} ${lo(44)}L${X(t + 20)} ${lo(44)}`;
  lines.push(d);
  const kar = (y, a, b, yazi, bilinmez) => {          // veri yolu: [a,b] geçerli, dışı önemsiz
    const h = hi(y), l = lo(y), e = 1.5;
    rects.push({ x: X(0), y: h, w: X(a - e) - X(0), h: l - h, cls: "zemin" }, { x: X(b + e), y: h, w: X(80) - X(b + e), h: l - h, cls: "zemin" });
    if (bilinmez) rects.push({ x: X(bilinmez[0] + e), y: h, w: X(bilinmez[1] - e) - X(bilinmez[0] + e), h: l - h, cls: "zemin" });
    lines.push(`M${X(0)} ${h}H${X(a - e)}L${X(a + e)} ${l}H${X(b - e)}L${X(b + e)} ${h}H${X(80)}`,
      `M${X(0)} ${l}H${X(a - e)}L${X(a + e)} ${h}H${X(b - e)}L${X(b + e)} ${l}H${X(80)}`);
    if (bilinmez) lines.push(`M${X(bilinmez[1] - e)} ${h}L${X(bilinmez[1] + e)} ${l}M${X(bilinmez[1] - e)} ${l}L${X(bilinmez[1] + e)} ${h}`);
    texts.push({ x: X(((bilinmez ? bilinmez[1] : a) + b) / 2), y: y + 5, s: yazi, cls: "lb small" });
  };
  const tek = (y, parca) => {                          // tek hat: [[t, değer], ...]
    let d = "", py = null;
    parca.forEach(([t, v], i) => { const yy = v ? hi(y) : lo(y), t2 = i + 1 < parca.length ? parca[i + 1][0] : 80;
      d += (py == null ? `M${X(t)} ${yy}` : `L${X(t)} ${yy}`) + `L${X(t2)} ${yy}`; py = yy; });
    lines.push(d);
  };
  kar(96, 3, 63, "geçerli adres");
  tek(142, [[0, 0], [3, 1], [63, 0]]);
  if (tur === "yaz") {
    tek(188, [[0, 1], [23, 0], [41, 1]]);
    kar(238, 3, 63, "geçerli veri");
    texts.push({ x: X(32), y: 222 - 50, s: "yazma darbesi", cls: "lb small vurgu" });
    lines.push({ d: `M${X(23)} ${lo(188)}H${X(41)}`, cls: "w vurgu" });
  } else {
    tek(188, [[0, 1]]);
    kar(238, 3, 63, "veri", [3, 53]);
    texts.push({ x: X(28), y: 243, s: "henüz hazır değil", cls: "lb small" });
    lines.push({ d: `M${X(3)} 270H${X(53)}M${X(3)} 264V276M${X(53)} 264V276`, cls: "w vurgu" });
    texts.push({ x: X(28), y: 290, s: "erişim süresi 50 ns", cls: "lb small vurgu" });
    lines.push({ d: `M${X(60)} 222V256`, cls: "w vurgu" });
    texts.push({ x: X(60) - 30, y: 290, s: "60 ns: yazmaca al", a: "start", cls: "lb small vurgu" });
  }
  return { w: 500, h: 300, rects, lines, texts };
}
D.cevrimYaz = () => cevrim("yaz");
D.cevrimOku = () => cevrim("oku");

/* ---------- 4 × 4 RAM: kod çözücü, 16 ikili hücre, sütun başına VEYA ---------- */
D.ram4x4 = () => {
  const CX = c => 260 + c * 160, RY = r => 110 + r * 72, SEC = 2;
  const blocks = [ardKutu("dec", 90, 80, 90, 260, "2×4\nkod\nçözücü", [["a1", "left", 180], ["a0", "left", 240], ["en", "bottom", 135],
    ...[0, 1, 2, 3].map(r => ["o" + r, "right", RY(r) - 10, String(r)])])];
  const lines = [], dots = [], wires = [], gates = [], terms = [], texts = [];
  terms.push({ id: "A1", x: 50, y: 180 }, { id: "A0", x: 50, y: 240 },
    { id: "en", x: 135, y: 380, o: "v", s: "Bellek etkin", dy: 18 });
  wires.push(["A1", "dec.a1"], ["A0", "dec.a0"], ["dec.en", "en"]);
  lines.push(`M200 56H${CX(3) - 28}`);
  texts.push({ x: 194, y: 61, s: "R/W'", a: "end", cls: "lb" });
  for (let c = 0; c < 4; c++) {
    const xd = CX(c) - 14, xw = CX(c) - 28;
    lines.push(`M${xd} 30V${RY(3) + 14}`, `M${xw} 56V${RY(3) + 30}`);
    texts.push({ x: xd, y: 24, s: "D" + sub(3 - c), cls: "lb" });
    if (c < 3) dots.push([xw, 56]);
    gates.push({ id: "or" + c, t: "or", n: 4, x: CX(c) + 90, y: 410 });
    terms.push({ id: "q" + c, x: CX(c) + 150, y: 480, o: "v", s: "Ç" + sub(3 - c), dy: 18 });
    wires.push(["or" + c + ".o", "q" + c]);
  }
  for (let r = 0; r < 4; r++) {
    const yr = RY(r) - 10, v = r === SEC ? "w vurgu" : "w";
    lines.push({ d: `M180 ${yr}H${CX(3) + 10}`, cls: v });
    for (let c = 0; c < 4; c++) {
      blocks.push({ ...ardKutu(`bc${r}${c}`, CX(c), RY(r), 56, 40, "BC", []), cls: r === SEC ? "gate vurgu" : "gate" });
      lines.push({ d: `M${CX(c) + 10} ${yr}V${RY(r)}`, cls: v });
      if (c < 3) dots.push([CX(c) + 10, yr]);
      const xd = CX(c) - 14, xw = CX(c) - 28, xo = CX(c) + 62 + 6 * (3 - r);
      lines.push(`M${xd} ${RY(r) + 14}H${CX(c)}`, `M${xw} ${RY(r) + 30}H${CX(c)}`);
      if (r < 3) dots.push([xd, RY(r) + 14], [xw, RY(r) + 30]);
      wires.push([{ x: CX(c) + 56, y: RY(r) + 20, o: "h" }, `or${c}.i${r}`, { via: [[xo, RY(r) + 20], [xo, 410 + 48 * (2 * r + 1) / 8]] }]);
    }
  }
  texts.push({ x: 44, y: 185, s: "A_1 = 1", a: "end", cls: "lb vurgu" }, { x: 44, y: 245, s: "A_0 = 0", a: "end", cls: "lb vurgu" });
  return { w: 930, h: 515, blocks, gates, terms, wires, lines, dots, texts };
};

/* ---------- İki boyutlu (çakışık) kod çözme ---------- */
function ikiBoyut(kb, sx, sy, xAd, yAd) {
  const N = 1 << kb, bin = v => v.toString(2).padStart(kb, "0");
  const RS = [[0, 150], [1, 200], [null, 250], [sx, 300], [null, 350], [N - 1, 400]];
  const CS = [[0, 300], [1, 370], [null, 440], [sy, 510], [null, 580], [N - 1, 650]];
  const blocks = [
    ardKutu("xd", 110, 110, 120, 320, `${kb} × ${N}\nX kod\nçözücü`, [["i", "left", 265], ...RS.filter(r => r[0] != null).map(([v, y]) => ["r" + v, "right", y, String(v)])]),
    ardKutu("yd", 270, 30, 410, 60, `${kb} × ${N}  Y kod çözücü`, [["i", "top", 475], ...CS.filter(c => c[0] != null).map(([v, x]) => ["c" + v, "bottom", x, String(v)])])
  ];
  const lines = [], texts = [];
  lines.push(`M10 265H110`, egik(60, 265), `M475 0V30`, egik(475, 14, false));
  texts.push({ x: 14, y: 255, s: xAd, a: "start", cls: "lb small" }, { x: 72, y: 284, s: String(kb), cls: "lb small" },
    { x: 488, y: 14, s: yAd + "  (" + kb + " bit)", a: "start", cls: "lb small" });
  RS.forEach(([v, y]) => { if (v != null) lines.push({ d: `M230 ${y}H690`, cls: v === sx ? "w vurgu" : "w" }); });
  CS.forEach(([v, x]) => { if (v != null) lines.push({ d: `M${x} 90V430`, cls: v === sy ? "w vurgu" : "w" }); });
  RS.forEach(([rv, y]) => CS.forEach(([cv, x]) => {
    if (rv == null && cv == null) texts.push({ x, y: y + 6, s: "⋱", cls: "lb" });
    else if (rv == null) texts.push({ x, y: y + 6, s: "⋮", cls: "lb" });
    else if (cv == null) texts.push({ x, y: y + 5, s: "…", cls: "lb" });
    else lines.push({ d: kutuYol(x - 11, y - 11, 22, 22), cls: rv === sx && cv === sy ? "dolu" : "hucre" });
  }));
  texts.push({ x: 700, y: 296, s: `X = ${bin(sx)} = ${sx}`, a: "start", cls: "lb small vurgu" },
    { x: CS[3][1], y: 452, s: `Y = ${bin(sy)} = ${sy}`, cls: "lb small vurgu" },
    { x: 700, y: 330, s: `seçilen hücre: (${sx}, ${sy})`, a: "start", cls: "lb small vurgu" });
  return { w: 860, h: 465, blocks, lines, texts };
}
D.ikiBoyut1K = () => ikiBoyut(5, 12, 20, "A_9–A_5", "A_4–A_0");
D.ikiBoyut4K = () => ikiBoyut(6, 39, 5, "A_11–A_6", "A_5–A_0");

/* ---------- Kapasite genişletme: 4 satır × 2 yonga ---------- */
function genis(p) {
  const CX = c => 260 + c * 260, RT = r => 70 + r * 90;
  const blocks = [ardKutu("dec", 60, 110, 80, 320, "2×4\nkod\nçözücü", [["a", "left", 220], ["b", "left", 300], ...[0, 1, 2, 3].map(r => ["o" + r, "right", RT(r) + 70, String(r)])])];
  const lines = [], dots = [], texts = [], terms = [], wires = [];
  terms.push({ id: "ua", x: 10, y: 220 }, { id: "ub", x: 10, y: 300 });
  wires.push(["ua", "dec.a"], ["ub", "dec.b"]);
  texts.push({ x: 12, y: 212, s: p.ust[0], a: "start", cls: "lb small" }, { x: 12, y: 292, s: p.ust[1], a: "start", cls: "lb small" });
  lines.push(`M170 30H${CX(1) - 30}`, egik(440, 30));
  texts.push({ x: 170, y: 20, s: `${p.adr}  (${p.an} bit, ortak)`, a: "start", cls: "lb small" });
  for (let c = 0; c < 2; c++) {
    const xa = CX(c) - 30, xv = CX(c) + 150;
    lines.push(`M${xa} 30V${RT(3) + 16}`, `M${xv} ${RT(0) + 28}V472`, egik(xv, 450, false));
    if (c === 0) dots.push([xa, 30]);
    texts.push({ x: xv, y: 492, s: p.veri[c], cls: "lb" }, { x: xv + 12, y: 448, s: String(p.vn), a: "start", cls: "lb small" });
  }
  for (let r = 0; r < 4; r++) {
    const ycs = RT(r) + 70, v = r === p.sec ? "w vurgu" : "w";
    lines.push({ d: `M140 ${ycs}H${CX(1) + 24}`, cls: v });
    for (let c = 0; c < 2; c++) {
      const x = CX(c);
      blocks.push({ ...ardKutu(`y${r}${c}`, x, RT(r), 120, 56, p.cip, [["a", "left", RT(r) + 16, "A"], ["d", "right", RT(r) + 28, "D"], ["s", "bottom", x + 24, "YS"]]),
        cls: r === p.sec ? "gate vurgu" : "gate" });
      lines.push(`M${x - 30} ${RT(r) + 16}H${x}`, `M${x + 120} ${RT(r) + 28}H${x + 150}`, { d: `M${x + 24} ${ycs}V${RT(r) + 56}`, cls: v });
      if (r < 3) dots.push([x - 30, RT(r) + 16]);
      if (r > 0) dots.push([x + 150, RT(r) + 28]);
      if (c === 0) dots.push([x + 24, ycs]);
    }
  }
  if (p.not) texts.push({ x: 40, y: 475, s: p.not, a: "start", cls: "lb vurgu" });
  return { w: 740, h: 505, blocks, terms, wires, lines, dots, texts };
}
D.genis4Kx8 = () => genis({ cip: "1K × 4", adr: "A_9–A_0", an: 10, ust: ["A_11", "A_10"], veri: ["D_7–D_4", "D_3–D_0"], vn: 4 });
D.genis8Kx16 = () => genis({ cip: "2K × 8", adr: "A_10–A_0", an: 11, ust: ["A_12", "A_11"], veri: ["D_15–D_8", "D_7–D_0"], vn: 8, sec: 3,
  not: "1A3C: A_{12}A_{11} = 11 → 3. satır" });

/* ---------- Hamming: hangi eşlik biti hangi konumları denetler ---------- */
D.hammingKapsam = () => {
  const soz = [0, 0, 1, 1, 1, 0, 0, 1, 0, 1, 0, 0];              // Hamming kodu slaytındaki sözcük (konum 1..12)
  const x0 = 130, cw = 46, X = p => x0 + (p - 1) * cw + cw / 2, P = [1, 2, 4, 8];
  const rects = [], lines = [], texts = [];
  const Y = { konum: 30, ikili: 58, rol: 86, sozcuk: 290 }, RY = i => 122 + i * 38;
  P.forEach(p => rects.push({ x: x0 + (p - 1) * cw, y: 14, w: cw, h: 290, cls: "zemin" }));
  texts.push({ x: 8, y: Y.konum + 5, s: "Konum", a: "start", cls: "lb" }, { x: 8, y: Y.ikili + 5, s: "İkili", a: "start", cls: "lb" },
    { x: 8, y: Y.rol + 5, s: "Bit", a: "start", cls: "lb" }, { x: 8, y: Y.sozcuk + 5, s: "Sözcük", a: "start", cls: "lb" });
  for (let p = 1; p <= 12; p++) {
    texts.push({ x: X(p), y: Y.konum + 5, s: String(p), cls: "lb" }, { x: X(p), y: Y.ikili + 5, s: p.toString(2).padStart(4, "0"), cls: "lb small" },
      { x: X(p), y: Y.rol + 5, s: P.includes(p) ? "P" + sub(p) : "D", cls: "lb" }, { x: X(p), y: Y.sozcuk + 5, s: String(soz[p - 1]), cls: "lb" });
  }
  lines.push(`M${x0} 100H${x0 + 12 * cw}`, `M${x0} 270H${x0 + 12 * cw}`);
  P.forEach((p, i) => {
    const y = RY(i);
    texts.push({ x: 8, y: y + 5, s: `C${sub(p)} grubu`, a: "start", cls: "lb" });
    let bir = 0;
    for (let q = 1; q <= 12; q++) {
      const ic = (q & p) !== 0;
      lines.push({ d: kutuYol(x0 + (q - 1) * cw + 4, y - 14, cw - 8, 28), cls: q === p ? "dolu" : ic ? "hucre" : "ince" });
      if (ic) { bir += soz[q - 1]; texts.push({ x: X(q), y: y + 5, s: String(soz[q - 1]), cls: q === p ? "lb" : "lb" }); }
    }
    texts.push({ x: x0 + 12 * cw + 14, y: y + 5, s: `${bir} tane 1 → çift`, a: "start", cls: "lb small vurgu" });
  });
  return { w: 830, h: 310, rects, lines, texts };
};

/* ---------- Hata düzeltme donanımı ---------- */
D.hataDuzelt = () => ({
  w: 860, h: 330,
  blocks: [
    ardKutu("oku", 20, 130, 110, 100, "Okunan\nsözcük\n12 bit", [["o", "right", 180], ["b", "bottom", 75]]),
    ...[["c1", "C_1: 1,3,5,7,9,11"], ["c2", "C_2: 2,3,6,7,10,11"], ["c4", "C_4: 4,5,6,7,12"], ["c8", "C_8: 8,9,10,11,12"]].map(([id, s], i) =>
      ardKutu(id, 190, 30 + i * 62, 190, 44, s, [["i", "left", 52 + i * 62], ["o", "right", 52 + i * 62]])),
    ardKutu("dec", 440, 30, 110, 230, "4 × 16\nkod\nçözücü", [0, 1, 2, 3].map(i => ["i" + i, "left", 52 + i * 62]).concat([["o", "right", 145]])),
    ardKutu("duz", 620, 100, 110, 90, "12 XOR\nbiti\ntümler", [["a", "left", 145], ["b", "bottom", 675], ["o", "right", 145]])
  ],
  terms: [{ id: "cik", x: 790, y: 145 }],
  wires: [
    ...["c1", "c2", "c4", "c8"].map(id => ["oku.o", id + ".i", { mx: 160 }]),
    ...["c1", "c2", "c4", "c8"].map((id, i) => [id + ".o", "dec.i" + i]),
    ["dec.o", "duz.a"], ["oku.b", "duz.b", { via: [[75, 300], [675, 300]] }], ["duz.o", "cik"]
  ],
  lines: [egik(585, 145), egik(160, 300), egik(145, 180)],
  dots: [[160, 180]],
  texts: [
    { x: 585, y: 132, s: "12", cls: "lb small" }, { x: 160, y: 290, s: "12", cls: "lb small" },
    { x: 736, y: 128, s: "Düzeltilmiş", a: "start", cls: "lb small" }, { x: 736, y: 172, s: "sözcük", a: "start", cls: "lb small" },
    { x: 495, y: 282, s: "C = 0 → hiçbir bit tümlenmez", cls: "lb small vurgu" }
  ]
});

/* ---------- ROM dizisi: kod çözücü + VEYA dizisi, bağlantılar × ---------- */
function romDizi(p) {
  const blocks = [], lines = [], texts = [], terms = [], wires = [], dots = [];
  let y = 90;
  const sat = p.satir.map(s => { const r = { ...s, y }; y += s.bosluk ? 40 : 46; return r; });
  const yIlk = sat[0].y, ySon = sat[sat.length - 1].y, dTop = yIlk - 30, dBot = ySon + 30;
  const nIn = p.girdi.length, inY = i => dTop + (dBot - dTop) * (i + 1) / (nIn + 1);
  blocks.push(ardKutu("dec", 120, dTop, 100, dBot - dTop, p.dec + "\nkod\nçözücü",
    [...p.girdi.map((g, i) => ["i" + i, "left", inY(i)]), ...sat.filter(s => !s.bosluk).map(s => ["o" + s.i, "right", s.y, String(s.i)])]));
  p.girdi.forEach((g, i) => { terms.push({ id: "g" + i, x: 70, y: inY(i), s: g, a: "end", dx: -6 }); wires.push(["g" + i, "dec.i" + i]); });
  const CX = j => 300 + j * 60, xSon = CX(p.cikis.length - 1) + 30, ORy = ySon + 40;
  sat.forEach(s => {
    if (s.bosluk) { texts.push({ x: 250, y: s.y + 6, s: "⋮", cls: "lb" }); p.cikis.forEach((c, j) => texts.push({ x: CX(j), y: s.y + 6, s: "⋮", cls: "lb small" })); return; }
    lines.push({ d: `M220 ${s.y}H${xSon}`, cls: s.i === p.sec ? "w vurgu" : "w" });
    [...s.b].forEach((b, j) => { if (b === "1") lines.push({ d: capraz(CX(j), s.y), cls: s.i === p.sec ? "w vurgu" : "w" }); });
  });
  p.cikis.forEach((c, j) => {
    const x = CX(j);
    lines.push(`M${x} ${yIlk - 20}V${ORy + 6}`, { d: veyaAsagi(x, ORy), cls: "gate" }, `M${x} ${ORy + 44}V${ORy + 62}`);
    texts.push({ x, y: ORy + 80, s: c, cls: "lb" });
  });
  (p.ek || []).forEach(([kaynak, ad], k) => {               // ROM dışı çıkışlar (kare alma: B1 = 0, B0 = A0)
    const x = xSon + 50 + k * 60;
    lines.push({ d: `M${x} ${ORy - 20}V${ORy + 62}`, cls: "w" });
    texts.push({ x, y: ORy - 28, s: kaynak, cls: "lb vurgu" }, { x, y: ORy + 80, s: ad, cls: "lb" });
  });
  if (p.ek) lines.push({ d: kutuYol(110, dTop - 16, xSon - 90, ORy + 62 - dTop + 26), cls: "ince" }), texts.push({ x: 116, y: dTop - 22, s: p.kutu, a: "start", cls: "lb small" });
  return { w: (p.ek ? xSon + 50 + p.ek.length * 60 : xSon + 40), h: ORy + 92, blocks, lines, texts, terms, wires, dots };
}
D.rom32x8 = () => romDizi({
  dec: "5 × 32", girdi: ["I_4", "I_3", "I_2", "I_1", "I_0"], cikis: ["A_7", "A_6", "A_5", "A_4", "A_3", "A_2", "A_1", "A_0"],
  satir: [{ i: 0, b: "10110110" }, { i: 1, b: "00011101" }, { i: 2, b: "11000101" }, { bosluk: true }, { i: 31, b: "00110011" }]
});
D.romKare = () => romDizi({
  dec: "3 × 8", girdi: ["A_2", "A_1", "A_0"], cikis: ["B_5", "B_4", "B_3", "B_2"], kutu: "8 × 4 ROM", sec: 6,
  satir: [0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ i, b: [5, 4, 3, 2].map(k => ((i * i) >> k) & 1).join("") })),
  ek: [["0", "B_1"], ["A_0", "B_0"]]
});

/* ---------- 2 bitlik çarpıcı: ROM blok ---------- */
D.romCarpici = () => ({
  w: 420, h: 190,
  blocks: [ardKutu("r", 150, 20, 120, 150, "16 × 4\nROM", [...[0, 1, 2, 3].map(i => ["i" + i, "left", 47 + i * 32]), ...[0, 1, 2, 3].map(i => ["o" + i, "right", 47 + i * 32])])],
  terms: [...["A_1", "A_0", "B_1", "B_0"].map((s, i) => ({ id: "a" + i, x: 60, y: 47 + i * 32, s, a: "end", dx: -6 })),
    ...["C_3", "C_2", "C_1", "C_0"].map((s, i) => ({ id: "c" + i, x: 350, y: 47 + i * 32, s, a: "start", dx: 6 }))],
  wires: [0, 1, 2, 3].flatMap(i => [["a" + i, "r.i" + i], ["r.o" + i, "c" + i]]),
  texts: [{ x: 105, y: 186, s: "adres (4 bit)", cls: "lb small" }, { x: 310, y: 186, s: "içerik (4 bit)", cls: "lb small" }]
});

/* ---------- BCD → 7 parçalı gösterge ---------- */
const YEDI = ["1111110", "0110000", "1101101", "1111001", "0110011", "1011011", "1011111", "1110000", "1111111", "1111011"];   // abcdefg
function gosterge(x, y, w, h, bits, t) {                    // t: parça kalınlığı
  const m = h / 2, k = t / 2, out = [];
  const yat = (x1, x2, yy) => `M${x1 + k} ${yy}L${x1 + t} ${yy - k}H${x2 - t}L${x2 - k} ${yy}L${x2 - t} ${yy + k}H${x1 + t}Z`;
  const dik = (xx, y1, y2) => `M${xx} ${y1 + k}L${xx + k} ${y1 + t}V${y2 - t}L${xx} ${y2 - k}L${xx - k} ${y2 - t}V${y1 + t}Z`;
  const P = { a: yat(x, x + w, y), b: dik(x + w, y, y + m), c: dik(x + w, y + m, y + h), d: yat(x, x + w, y + h), e: dik(x, y + m, y + h), f: dik(x, y, y + m), g: yat(x, x + w, y + m) };
  "abcdefg".split("").forEach((s, i) => out.push({ d: P[s], cls: bits[i] === "1" ? "parca yanik" : "parca" }));
  return out;
}
D.yediParca = () => {
  const RAK = 2, bits = YEDI[RAK], lines = [], texts = [], terms = [], wires = [];
  const blocks = [ardKutu("rom", 130, 20, 110, 200, "16 × 7\nROM", [...[0, 1, 2, 3].map(i => ["i" + i, "left", 60 + i * 40]), ..."abcdefg".split("").map((s, i) => ["o" + i, "right", 35 + i * 28])])];
  [3, 2, 1, 0].forEach((b, i) => { terms.push({ id: "a" + i, x: 80, y: 60 + i * 40, s: `A${sub(b)} = ${(RAK >> b) & 1}`, a: "end", dx: -6 }); wires.push(["a" + i, "rom.i" + i]); });
  "abcdefg".split("").forEach((s, i) => {
    terms.push({ id: "s" + i, x: 330, y: 35 + i * 28, s: `${s} = ${bits[i]}`, a: "start", dx: 6 });
    wires.push(["rom.o" + i, "s" + i, { cls: bits[i] === "1" ? "w vurgu" : "w" }]);
  });
  lines.push(...gosterge(450, 30, 80, 170, bits, 16));
  ["a", "b", "c", "d", "e", "f", "g"].forEach((s, i) => {
    const pos = { a: [490, 18], b: [548, 75], c: [548, 160], d: [490, 226], e: [432, 160], f: [432, 75], g: [476, 100] }[s];
    texts.push({ x: pos[0], y: pos[1], s, cls: "lb small" });
  });
  texts.push({ x: 300, y: 248, s: `adres 0010 (rakam 2) → içerik ${bits}`, cls: "lb small vurgu" });
  YEDI.forEach((b, r) => { lines.push(...gosterge(30 + r * 58, 285, 30, 56, b, 7)); texts.push({ x: 45 + r * 58, y: 366, s: String(r), cls: "lb" }); });
  return { w: 600, h: 380, blocks, terms, wires, lines, texts };
};

/* ---------- PLA ve PAL dizileri ---------- */
const terimAd = lit => Object.entries(lit).map(([v, b]) => v + (b ? "" : "'")).join("") || "–";
function girisSutun(girdi, lines, texts, dots, x0, aralik, tepe, geri = []) {     // her giriş: düz ve tümlenmiş dikey hat
  const X = {};
  girdi.forEach((g, i) => {
    const xt = x0 + i * aralik, xc = xt + 30;
    X[g] = [xt, xc];
    if (tepe) { lines.push(`M${xt} ${tepe}V40`); }
    if (geri.includes(g)) texts.push({ x: xt - 6, y: tepe + 6, s: g, a: "end", cls: "lb vurgu" });
    else texts.push({ x: xt, y: (tepe ?? 26) - 8, s: g, cls: "lb" });
    lines.push(`M${xt} 40H${xc}V48`, ...degilAsagi(xc, 48));
    dots.push([xt, 40]);
    texts.push({ x: xc + 6, y: 96, s: g + "'", a: "start", cls: "lb small" });
  });
  return X;
}
function pla(p) {
  const lines = [], texts = [], dots = [], gates = [], wires = [], terms = [];
  const X = girisSutun(p.girdi, lines, texts, dots, 90, p.aralik || 80, 26);
  const xSonG = X[p.girdi[p.girdi.length - 1]][1], xa = xSonG + 40, Y = k => 130 + k * 50, yb = Y(p.terim.length - 1) + 20;
  p.girdi.forEach(g => lines.push(`M${X[g][0]} 40V${yb}`, `M${X[g][1]} 74V${yb}`));
  const CX = m => xa + 100 + m * 100, ORy = yb + 20;
  p.terim.forEach((t, k) => {
    const y = Y(k);
    lines.push(`M70 ${y}H${xa}`);
    texts.push({ x: 62, y: y + 5, s: terimAd(t), a: "end", cls: "lb small" });
    Object.entries(t).forEach(([v, b]) => lines.push(capraz(X[v][b ? 0 : 1], y)));
    gates.push({ id: "t" + k, t: "and", n: 1, x: xa, y: y - 12 });
    lines.push(`M${xa + 37} ${y}H${CX(p.cikis.length - 1) + 24}`);
    p.cikis.forEach((c, m) => { if (c.t.includes(k)) lines.push(capraz(CX(m), y)); });
    texts.push({ x: xa + 46, y: y - 6, s: String(k + 1), a: "start", cls: "lb small" });
  });
  let yAlt = ORy + 44;
  p.cikis.forEach((c, m) => {
    const x = CX(m);
    lines.push(`M${x} ${Y(0) - 20}V${ORy + 6}`, { d: veyaAsagi(x, ORy), cls: "gate" });
    if (c.tc) {
      const XY = ORy + 76;
      lines.push(`M${x} ${ORy + 44}V${ORy + 56}H${x - 9}V${XY + 2}`, `M${x + 9} ${XY + 2}V${ORy + 56}H${x + 22}`,
        { d: xorEk(x, XY), cls: "w" }, { d: veyaAsagi(x, XY), cls: "gate" }, `M${x} ${XY + 44}V${XY + 62}`);
      texts.push({ x: x + 26, y: ORy + 61, s: c.tc === "C" ? "1 (C)" : "0 (T)", a: "start", cls: "lb small vurgu" });
      texts.push({ x, y: XY + 80, s: c.ad, cls: "lb" });
      yAlt = XY + 90;
    } else {
      lines.push(`M${x} ${ORy + 44}V${ORy + 62}`);
      texts.push({ x, y: ORy + 80, s: c.ad, cls: "lb" });
      yAlt = ORy + 90;
    }
  });
  texts.push({ x: (90 + xSonG) / 2, y: yb + 30, s: "VE DİZİSİ", cls: "lb small" }, { x: (CX(0) + CX(p.cikis.length - 1)) / 2, y: Y(0) - 28, s: "VEYA DİZİSİ", cls: "lb small" });
  return { w: CX(p.cikis.length - 1) + 90, h: yAlt, gates, lines, texts, dots, wires, terms };
}
function pal(p) {
  const lines = [], texts = [], dots = [], gates = [], wires = [], terms = [];
  const X = girisSutun(p.girdi, lines, texts, dots, 90, p.aralik || 70, 26, p.bolum.filter(b => b.geri).map(b => b.geri));
  const xSonG = X[p.girdi[p.girdi.length - 1]][1], xa = xSonG + 40;
  const satirlar = [];
  let y = 128;
  p.bolum.forEach((b, s) => { b.terim.forEach((t, k) => { satirlar.push({ s, k, t, y }); y += 30; }); y += 16; });
  const yb = y - 26;
  p.girdi.forEach(g => lines.push(`M${X[g][0]} 40V${yb}`, `M${X[g][1]} 74V${yb}`));
  satirlar.forEach(({ s, k, t, y }) => {
    lines.push(`M70 ${y}H${xa}`);
    texts.push({ x: 62, y: y + 5, s: t ? terimAd(t) : "boş", a: "end", cls: "lb small" });
    if (t) Object.entries(t).forEach(([v, b]) => lines.push(capraz(X[v][b ? 0 : 1], y)));
    gates.push({ id: `t${s}_${k}`, t: "and", n: 1, x: xa, y: y - 12 });
  });
  const xo = xa + 90, xc = xo + 90;
  p.bolum.forEach((b, s) => {
    const rs = satirlar.filter(r => r.s === s), n = rs.length, h = n === 2 ? 40 : 48, ym = (rs[0].y + rs[n - 1].y) / 2;
    gates.push({ id: "o" + s, t: "or", n, x: xo, y: ym - h / 2 });
    rs.forEach(r => wires.push([`t${s}_${r.k}.o`, `o${s}.i${r.k}`, { mx: xa + 64 }]));
    terms.push({ id: "c" + s, x: xc, y: ym, s: b.ad, a: "start", dx: 8 });
    wires.push([`o${s}.o`, "c" + s]);
    if (b.geri) {                                          // çıkış, VE dizisine giriş olarak geri döner
      const xg = X[b.geri][0], xr = xc - 20;
      lines.push({ d: `M${xr} ${ym}V8H${xg}V40`, cls: "w vurgu" });
      dots.push([xr, ym]);
      texts.push({ x: (xr + xg) / 2, y: 4, s: "GERİ BESLEME", cls: "lb small vurgu" });
    }
  });
  texts.push({ x: xo + 25, y: 112, s: "SABİT VEYA", cls: "lb small" });
  return { w: xc + 60, h: yb + 20, gates, lines, texts, dots, wires, terms };
}
D.plaF = () => pla({ girdi: ["A", "B", "C"], terim: [{ A: 1, B: 1 }, { A: 1, C: 1 }, { B: 1, C: 1 }, { A: 0, B: 0, C: 0 }],
  cikis: [{ ad: "F_1", t: [0, 1, 2], tc: "C" }, { ad: "F_2", t: [0, 1, 3], tc: "T" }] });
D.plaAdim = () => pla({ girdi: ["A", "B", "C"], terim: [{ A: 1, B: 0 }, { A: 1, C: 1 }, { B: 1, C: 1 }],
  cikis: [{ ad: "F_1", t: [0, 1], tc: "T" }, { ad: "F_2", t: [1, 2], tc: "T" }] });
D.plaG = () => pla({ girdi: ["A", "B", "C", "D"], aralik: 70, terim: [{ A: 0, C: 0 }, { B: 1, C: 0 }, { A: 0, B: 1 }],
  cikis: [{ ad: "G_1", t: [0, 1] }, { ad: "G_2", t: [1, 2] }] });
D.palG = () => pal({ girdi: ["A", "B", "C", "D"], bolum: [
  { ad: "G_1", terim: [{ A: 0, C: 0 }, { B: 1, C: 0 }] }, { ad: "G_2", terim: [{ A: 0, B: 1 }, { B: 1, C: 0 }] }] });
D.palWxyz = () => pal({ girdi: ["A", "B", "C", "D", "w"], aralik: 66, bolum: [
  { ad: "w", geri: "w", terim: [{ A: 1, B: 1, C: 0 }, { A: 0, B: 0, C: 1, D: 0 }, null] },
  { ad: "x", terim: [{ A: 1 }, { B: 1, C: 1, D: 1 }, null] },
  { ad: "y", terim: [{ A: 0, B: 1 }, { C: 1, D: 1 }, { B: 0, D: 0 }] },
  { ad: "z", terim: [{ w: 1 }, { A: 1, C: 0, D: 0 }, { A: 0, B: 0, C: 0, D: 1 }] }] });
})();

