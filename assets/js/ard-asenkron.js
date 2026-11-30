/* Ek sunum — Asenkron ardışıl devreler
   Bileşenler:
     <div class="asn-tablo" data-devre="id" [data-akis="1"]></div>   geçiş (ya da akış) tablosu, kararlı durumlar daire içinde
     <div class="asn-sim" data-devre="id"></div>                      giriş değiştir → gecikme adımlarıyla kararlıya ilerle
     <svg class="devre" data-asn-cizim="id"></svg>                     geri beslemeli devre çizimi
     <svg class="asn-dalga" data-asn-dalga="id"></svg>                 tehlike dalga biçimi
     <div class="asn-harita" data-vars="x,y,z" data-on="1,3,6,7" data-terimler="0-1,11-" [data-cift="3,7"]></div>
   Alıştırmalar: asn-akis, asn-yaris, asn-tehlike */
"use strict";

const ASN_GRAY = [0, 1, 3, 2];
const asnGray = w => (w === 1 ? [0, 1] : ASN_GRAY);

/* ---------- Devre tanımları ----------
   giris: giriş adları (en anlamlı önce), durum: ikincil değişkenler, Y(g, y) → sonraki y kodu.
   g ve y tamsayı kodlardır (en anlamlı bit ilk ad). ad(y): akış tablosundaki durum adı (isteğe bağlı). */
const ASN_DEVRE = {
  // Y1 = x y1 + x' y2,  Y2 = x y1' + x' y2  (aynı zamanda "ikiye bölen" tasarım örneğinin devresi)
  analiz: { giris: ["x"], durum: ["y1", "y2"], cikis: { ad: "z", f: (g, y) => y >> 1 },
    Y: (g, y) => { const x = g, y1 = y >> 1, y2 = y & 1; return (((x & y1) | ((1 - x) & y2)) << 1) | ((x & (1 - y1)) | ((1 - x) & y2)); },
    ad: { 0: "a", 1: "b", 3: "c", 2: "d" } },
  // Y = x1 x2 + x1 y
  tahta1: { giris: ["x1", "x2"], durum: ["y"], Y: (g, y) => { const x1 = g >> 1, x2 = g & 1; return (x1 & x2) | (x1 & y); } },
  // VEYADEĞİL SR mandal, tek geri besleme: Y = S R' + R' y
  srmandal: { giris: ["S", "R"], durum: ["y"], Y: (g, y) => { const S = g >> 1, R = g & 1; return (S & (1 - R)) | ((1 - R) & y); } },
  // İki SR mandallı devre: S1 = x1 y2, R1 = x1' x2', S2 = x1 x2, R2 = x2' y1
  mandalli: { giris: ["x1", "x2"], durum: ["y1", "y2"],
    Y: (g, y) => {
      const x1 = g >> 1, x2 = g & 1, y1 = y >> 1, y2 = y & 1;
      const S1 = x1 & y2, R1 = (1 - x1) & (1 - x2), S2 = x1 & x2, R2 = (1 - x2) & y1;
      return ((S1 | ((1 - R1) & y1)) << 1) | (S2 | ((1 - R2) & y2));
    } },
  // Kapılı mandal (D, G): Y = DG + G'y + Dy  (tehlikesiz)
  kapili: { giris: ["D", "G"], durum: ["y"], cikis: { ad: "Q", f: (g, y) => y },
    Y: (g, y) => { const D = g >> 1, G = g & 1; return (D & G) | ((1 - G) & y) | (D & y); } },
  // Tablo ile verilen yarış örnekleri (satır y1y2, sütun x)
  yarisN: { giris: ["x"], durum: ["y1", "y2"], tablo: { 0: [0, 3], 1: [0, 3], 3: [1, 3], 2: [0, 3] } },
  yarisK: { giris: ["x"], durum: ["y1", "y2"], tablo: { 0: [0, 3], 1: [0, 1], 3: [1, 3], 2: [0, 3] } },
  dongu: { giris: ["x"], durum: ["y1", "y2"], tablo: { 0: [0, 1], 1: [0, 3], 3: [1, 2], 2: [0, 2] } }
};
function asnY(d, g, y) { return d.tablo ? d.tablo[y][g] : d.Y(g, y); }

/* Bir giriş değişiminden sonra izlenen yol. kural: "ayni" | "y1" | "y2" (iki bit birden değişmek istediğinde) */
function asnIzle(d, y, g, kural) {
  const w = d.durum.length, yol = [y];
  for (let i = 0; i < 12; i++) {
    const Y = asnY(d, g, y);
    if (Y === y) return { son: y, yol, kararli: true };
    let n = Y;
    if (w === 2 && (Y ^ y) === 3 && kural !== "ayni") n = y ^ (kural === "y1" ? 2 : 1);
    if (yol.includes(n)) { yol.push(n); return { son: null, yol, kararli: false }; }
    yol.push(n); y = n;
  }
  return { son: null, yol, kararli: false };
}
const asnKod = (d, y) => (d.ad && !d.__kod ? d.ad[y] : bstr(y, d.durum.length));

/* ---------- Geçiş / akış tablosu ---------- */
function asnTablo(d, opt = {}) {
  const wi = d.giris.length, wy = d.durum.length;
  const t = el("table", "ard-t asn-t");
  const hr = el("tr");
  const kose = el("th", null); kose.innerHTML = subHtml(d.durum.join("")) + " \\ " + subHtml(d.giris.join(""));
  hr.append(kose);
  asnGray(wi).forEach(g => hr.append(el("th", "sep", bstr(g, wi))));
  if (d.cikis && opt.cikis !== false) hr.append(elSub("th", "sep", d.cikis.ad));
  t.append(hr);
  asnGray(wy).forEach(y => {
    const tr = el("tr");
    tr.append(el("th", null, opt.akis && d.ad ? d.ad[y] + "  (" + bstr(y, wy) + ")" : bstr(y, wy)));
    asnGray(wi).forEach(g => {
      const Y = asnY(d, g, y), td = el("td", "sep");
      const metin = opt.akis && d.ad ? d.ad[Y] : bstr(Y, wy);
      if (Y === y) td.append(el("span", "asn-k", metin)); else td.textContent = metin;
      if (opt.vurgu && opt.vurgu.y === y && opt.vurgu.g === g) td.classList.add("asn-simdi");
      tr.append(td);
    });
    if (d.cikis && opt.cikis !== false) tr.append(el("td", "sep", d.cikis.f(0, y)));
    t.append(tr);
  });
  return t;
}

/* ---------- Deneme paneli ---------- */
function setupAsnSim(host) {
  const d = ASN_DEVRE[host.dataset.devre];
  if (!d) return;
  keepTouch(host);
  host.addEventListener("keydown", e => { if (e.target.closest("button, select")) e.stopPropagation(); });
  const wi = d.giris.length, wy = d.durum.length;
  let g = 0, y = +(host.dataset.baslangic || 0), gecmis = [];
  // başlangıçta kararlı bir duruma otur
  for (let i = 0; i < 6 && asnY(d, g, y) !== y; i++) y = asnY(d, g, y);
  host.classList.add("asn-panel");
  const ust = el("div", "sim-t", "Deneyin: girişi değiştirin, sonra geri besleme gecikmesini adım adım geçirin");
  const satirG = el("div", "ard-prow");
  satirG.append(el("span", "sim-l", "Giriş"));
  const gBtn = d.giris.map((ad, i) => {
    const w = el("span", "mx-bit"), b = el("button", "bit"); b.type = "button";
    b.addEventListener("click", () => { g ^= 1 << (wi - 1 - i); gecmis.push(`giriş ${d.giris.join("")} = ${bstr(g, wi)}`); boya(); });
    w.append(elSub("span", null, ad), b); satirG.append(w); return b;
  });
  const durumP = el("div", "ard-prow asn-durum");
  const bar = el("div", "km-bar");
  const adimB = el("button", "btn primary", "Gecikme adımı: y ← Y"); adimB.type = "button";
  const sonB = el("button", "btn", "Kararlı hâle gelene kadar"); sonB.type = "button";
  bar.append(adimB, sonB);
  let kural = "ayni", kSec = null;
  if (wy === 2) {
    kSec = el("select", "rs-selc");
    [["ayni", "iki bit birlikte değişirse: aynı anda"], ["y1", "önce y₁ değişsin"], ["y2", "önce y₂ değişsin"]].forEach(([v, t]) => { const o = el("option", null, t); o.value = v; kSec.append(o); });
    kSec.addEventListener("change", () => { kural = kSec.value; });
    bar.append(kSec);
  }
  const not = el("p", "sim-n");
  const tKutu = el("div", "asn-tkutu");
  const gec = el("p", "sim-n asn-gecmis");
  host.append(ust, satirG, durumP, bar, not, tKutu, gec);
  function adim() {
    const Y = asnY(d, g, y);
    if (Y === y) return false;
    let n = Y;
    if (wy === 2 && (Y ^ y) === 3 && kural !== "ayni") n = y ^ (kural === "y1" ? 2 : 1);
    gecmis.push(`${bstr(y, wy)} → ${bstr(n, wy)}`);
    y = n;
    return true;
  }
  adimB.addEventListener("click", () => { adim(); boya(); });
  sonB.addEventListener("click", () => {
    const gorulen = new Set([y]);
    for (let i = 0; i < 12; i++) {
      if (!adim()) break;
      if (gorulen.has(y)) { gecmis.push("salınım: devre hiçbir zaman kararlı olmuyor"); break; }
      gorulen.add(y);
    }
    boya();
  });
  function boya() {
    gBtn.forEach((b, i) => { const v = (g >> (wi - 1 - i)) & 1; b.textContent = v; b.setAttribute("aria-pressed", v ? "true" : "false"); });
    const Y = asnY(d, g, y), kararli = Y === y;
    durumP.replaceChildren(el("span", "sim-l", "Durum"),
      elSub("span", "ard-nx", `y = ${d.durum.join("")} = ${bstr(y, wy)}${d.ad ? " (" + d.ad[y] + ")" : ""}`),
      elSub("span", "ard-nx", `Y = ${bstr(Y, wy)}`),
      el("span", "asn-rozet " + (kararli ? "evet" : "hayir"), kararli ? "kararlı" : "kararsız"));
    if (d.cikis) durumP.append(elSub("span", "ard-nx", `${d.cikis.ad} = ${d.cikis.f(g, y)}`));
    not.textContent = kararli ? "y = Y: devre kararlı; giriş değişmedikçe hiçbir şey olmaz."
      : (wy === 2 && (Y ^ y) === 3 ? "Y ile y iki bitte farklı: yarış var. Hangi bitin önce değişeceği gecikmelere bağlı." : "Y ≠ y: gecikme geçince y, Y değerini alacak.");
    adimB.disabled = kararli; sonB.disabled = kararli;
    tKutu.replaceChildren(asnTablo(d, { vurgu: { y, g } }));
    gec.textContent = gecmis.length ? "Geçmiş: " + gecmis.slice(-8).join(" · ") : "";
  }
  boya();
}

/* ---------- Geri beslemeli devre çizimi: Y1 = x y1 + x'y2, Y2 = x y1' + x'y2 ---------- */
const ASN_CIZIM = {
  analiz: (() => {
    const W = 560, H = 340;
    const buses = [
      { name: "x", x: 30, y1: 40, y2: 312, lx: 30, ly: 326 },
      { name: "y1", label: "y_1", x: 55, y1: 10, y2: 312, lx: 55, ly: 326 },
      { name: "y2", label: "y_2", x: 80, y1: 18, y2: 312, lx: 80, ly: 326 },
      { name: "xn", label: "x'", x: 175, y1: 52, y2: 312, lx: 175, ly: 326 },
      { name: "y1n", label: "y_1'", x: 200, y1: 92, y2: 312, lx: 200, ly: 326 }
    ];
    const gates = [
      { id: "n1", t: "not", x: 110, y: 40 },
      { id: "n2", t: "not", x: 110, y: 80 },
      { id: "g1", t: "and", x: 250, y: 60 },
      { id: "g2", t: "and", x: 250, y: 120 },
      { id: "g3", t: "and", x: 250, y: 190 },
      { id: "g4", t: "and", x: 250, y: 250 },
      { id: "o1", t: "or", x: 340, y: 90 },
      { id: "o2", t: "or", x: 340, y: 220 }
    ];
    const blocks = [
      { id: "d1", x: 420, y: 95, w: 40, h: 30, label: "Δ", pins: [{ n: "i", side: "left", at: 0.5 }, { n: "o", side: "right", at: 0.5 }] },
      { id: "d2", x: 420, y: 225, w: 40, h: 30, label: "Δ", pins: [{ n: "i", side: "left", at: 0.5 }, { n: "o", side: "right", at: 0.5 }] }
    ];
    const terms = [
      { id: "tn1", x: 175, y: 52 }, { id: "tn2", x: 200, y: 92 },
      { id: "Y1", x: 405, y: 110, s: "Y_1", dy: -8 }, { id: "Y2", x: 405, y: 240, s: "Y_2", dy: -8 }
    ];
    const wires = [
      ["bus:x", "n1.i0"], ["n1.o", "tn1"], ["bus:y1", "n2.i0"], ["n2.o", "tn2"],
      ["bus:x", "g1.i0"], ["bus:y1", "g1.i1"], ["bus:xn", "g2.i0"], ["bus:y2", "g2.i1"],
      ["bus:x", "g3.i0"], ["bus:y1n", "g3.i1"], ["bus:xn", "g4.i0"], ["bus:y2", "g4.i1"],
      ["g1.o", "o1.i0", { mx: 320 }], ["g2.o", "o1.i1", { mx: 320 }], ["g3.o", "o2.i0", { mx: 320 }], ["g4.o", "o2.i1", { mx: 320 }],
      ["o1.o", "d1.i"], ["o2.o", "d2.i"]
    ];
    const lines = ["M460 110H520V10H55", "M460 240H540V18H80"];
    const texts = [{ x: 470, y: 128, s: "y_1", cls: "lb small" }, { x: 470, y: 258, s: "y_2", cls: "lb small" },
      { x: 440, y: 290, s: "Δ: geri besleme gecikmesi", cls: "lb small" }];
    return { w: W, h: H, buses, gates, blocks, terms, wires, lines, texts };
  })()
};

/* ---------- Serbest zamanlı dalga biçimi (tehlike) ---------- */
// Birim gecikmeli kapılarla F = x'z + xy (yz'siz ve yz'li); y = z = 1, x 1 → 0 (t = 2'de)
function asnTehlikeDalga(ekli) {
  const T = 9, x = [], xn = [], a = [], b = [], c = [], F = [];
  for (let t = 0; t < T; t++) {
    x[t] = t < 2 ? 1 : 0;
    xn[t] = t === 0 ? 0 : 1 - x[t - 1];
    a[t] = t === 0 ? 0 : xn[t - 1] & 1;      // x'z, z = 1
    b[t] = t === 0 ? 1 : x[t - 1] & 1;       // xy, y = 1
    c[t] = 1;                                // yz
    F[t] = t === 0 ? 1 : (a[t - 1] | b[t - 1] | (ekli ? c[t - 1] : 0));
  }
  const rows = [["x", x], ["x'", xn], ["x'z", a], ["xy", b]];
  if (ekli) rows.push(["yz", c]);
  rows.push(["F", F]);
  return rows;
}
const ASN_DALGA = {
  tehlike: () => asnTehlikeDalga(false),
  giderilmis: () => asnTehlikeDalga(true)
};
function asnDalgaCiz(svg, rows) {
  svg.replaceChildren();
  const T = rows[0][1].length, LW = 54, SW = 40, RH = 34, top = 18;
  const W = LW + SW * T + 8, H = top + RH * rows.length + 4;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  const g = sv("g", {}, svg);
  for (let t = 0; t <= T; t++) {
    sv("line", { x1: LW + SW * t, y1: top - 4, x2: LW + SW * t, y2: H - 2, class: "edge" }, g);
    if (t < T) svText(g, LW + SW * t + SW / 2, top - 6, String(t), "middle", "lb tiny");
  }
  rows.forEach(([ad, v], ri) => {
    const y0 = top + RH * ri, hi = y0 + 6, lo = y0 + RH - 8;
    svText(g, 4, (hi + lo) / 2 + 4, ad, "start", "lb");
    let d = "";
    v.forEach((b, t) => { const yy = b ? hi : lo, x1 = LW + SW * t, x2 = x1 + SW; d += (t === 0 ? `M${x1} ${yy}` : `L${x1} ${yy}`) + `L${x2} ${yy}`; });
    sv("path", { d, class: "wave" + (ad === "F" ? " out" : "") }, g);
    if (ad === "F") v.forEach((b, t) => { if (!b && v[t - 1] && v[t + 1]) sv("rect", { x: LW + SW * t + 2, y: y0 + 2, width: SW - 4, height: RH - 6, class: "asn-glitch" }, g); });
  });
}

/* ---------- Karnaugh haritası (salt okunur): hücrede değer ve kapsayan terim numaraları ---------- */
// terim: "0-1" biçiminde desen (değişken sırasıyla, - = yok)
const asnDesen = (p, n) => {
  let mask = 0, value = 0;
  p.split("").forEach((ch, i) => { const bit = 1 << (n - 1 - i); if (ch !== "-") { mask |= bit; if (ch === "1") value |= bit; } });
  return { mask, value };
};
function asnHarita(vars, on, terimler, cift) {
  const n = vars.length, rb = n >> 1, cb = n - rb;
  const R = rb === 1 ? [0, 1] : ASN_GRAY, C = cb === 1 ? [0, 1] : ASN_GRAY;
  const t = el("table", "ard-t asn-harita-t");
  const hr = el("tr");
  const k = el("th", null); k.innerHTML = vars.slice(0, rb).join("") + " \\ " + vars.slice(rb).join(""); hr.append(k);
  C.forEach(c => hr.append(el("th", null, bstr(c, cb))));
  t.append(hr);
  R.forEach(r => {
    const tr = el("tr"); tr.append(el("th", null, bstr(r, rb)));
    C.forEach(c => {
      const m = (r << cb) | c, td = el("td");
      const birMi = on.has(m);
      td.append(el("span", "asn-hv", birMi ? "1" : "0"));
      if (!birMi) td.classList.add("dim");
      const kaps = terimler.map((q, i) => (m & q.mask) === q.value ? i + 1 : 0).filter(Boolean);
      if (birMi && kaps.length) td.append(el("span", "asn-etiket", kaps.join(",")));
      if (cift && cift.includes(m)) td.classList.add("asn-cift");
      td.append(el("span", "asn-mt", m));
      tr.append(td);
    });
    t.append(tr);
  });
  return t;
}

/* ===================== ALIŞTIRMALAR ===================== */
function asnRastgeleSop(n, maxTerim) {
  const terimler = [], adet = 1 + rnd(maxTerim);
  for (let i = 0; i < adet; i++) {
    const k = 2 + rnd(2), bitler = shuffle(range(n)).slice(0, Math.min(k, n));
    let mask = 0, value = 0;
    bitler.forEach(b => { mask |= 1 << b; if (rnd(2)) value |= 1 << b; });
    terimler.push({ mask, value });
  }
  return terimler;
}
const asnSopDeger = (sop, m) => sop.some(c => (m & c.mask) === c.value) ? 1 : 0;

/* --- asn-akis: geri beslemeli devreden geçiş tablosu, kararlı durumlar, giriş değişimi --- */
ARD_TUR["asn-akis"] = host => {
  const uret = () => {
    for (let deneme = 0; deneme < 3000; deneme++) {
      const wi = rnd(2) ? 2 : 1, n = wi + 2;
      const vars = (wi === 2 ? ["x_1", "x_2"] : ["x"]).concat(["y_1", "y_2"]);
      const s1 = asnRastgeleSop(n, 3), s2 = asnRastgeleSop(n, 3);
      const d = { giris: wi === 2 ? ["x1", "x2"] : ["x"], durum: ["y1", "y2"], Y: (g, y) => { const m = (g << 2) | y; return (asnSopDeger(s1, m) << 1) | asnSopDeger(s2, m); } };
      const G = asnGray(wi);
      const kararli = []; G.forEach(g => ASN_GRAY.forEach(y => { if (d.Y(g, y) === y) kararli.push([y, g]); }));
      if (kararli.length < 3 || kararli.length > 6) continue;
      if (!G.every(g => ASN_GRAY.some(y => d.Y(g, y) === y))) continue;
      // senaryo: kararlı (y, g), tek giriş biti değişir; yol yarışsız, en az bir kararsız adım, sonunda kararlı
      const sen = [];
      kararli.forEach(([y, g]) => range(wi).forEach(b => {
        const g2 = g ^ (1 << b), iz = asnIzle(d, y, g2, "ayni");
        if (!iz.kararli || iz.yol.length < 2) return;
        if (iz.yol.some((v, i) => i && popcount(v ^ iz.yol[i - 1]) > 1)) return;
        sen.push({ y, g, g2, iz });
      }));
      if (!sen.length) continue;
      const S = pick(sen);
      return { wi, n, vars, s1, s2, d, kararli, S, ans: {}, isaret: new Set(), son: null };
    }
  };
  setupWizard(host, () => {
    const P = uret();
    P.describe = dd => {
      dd.append(el("p", null, "Geri beslemeli bir asenkron devre (y₁, y₂ ikincil değişkenler):"));
      [["Y_1", P.s1], ["Y_2", P.s2]].forEach(([ad, s]) => { const f = el("span", "km-func"); tex(f, ad + " = " + s.map(c => termTex(c, P.vars)).join(" + ")); dd.append(f); });
    };
    return P;
  }, [
    { name: "Geçiş tablosu",
      help: P => "Her hücrede $Y_1Y_2$'yi hesaplayın (tıkladıkça 00 → 01 → 11 → 10). Satırlar $y_1y_2$, sütunlar giriş; ikisi de Gray sırasında.",
      render(body, P) {
        const t = el("table", "ard-t asn-t");
        const hr = el("tr"); const k = el("th"); k.innerHTML = "y<sub>1</sub>y<sub>2</sub> \\ " + subHtml(P.d.giris.join("")); hr.append(k);
        asnGray(P.wi).forEach(g => hr.append(el("th", "sep", bstr(g, P.wi)))); t.append(hr);
        ASN_GRAY.forEach(y => {
          const tr = el("tr"); tr.append(el("th", null, bstr(y, 2)));
          asnGray(P.wi).forEach(g => { const td = el("td", "sep"); td.dataset.k = y + "_" + g; cycleCell(td, ["00", "01", "11", "10"], () => P.ans[y + "_" + g], v => P.ans[y + "_" + g] = v); tr.append(td); });
          t.append(tr);
        });
        body.append(t); P.t1 = t;
      },
      check(P) {
        let yanlis = 0;
        ASN_GRAY.forEach(y => asnGray(P.wi).forEach(g => { const ok = P.ans[y + "_" + g] === bstr(P.d.Y(g, y), 2); P.t1.querySelector(`td[data-k="${y}_${g}"]`).classList.toggle("bad", !ok); if (!ok) yanlis++; }));
        return yanlis ? { ok: false, msg: `${yanlis} hücre yanlış ya da boş. Her hücrede o satırın y değerleri ve o sütunun girişleriyle iki denklemi hesaplayın.` } : { ok: true, msg: "Doğru. Şimdi kararlı durumları işaretleyin." };
      },
      show(P) { ASN_GRAY.forEach(y => asnGray(P.wi).forEach(g => P.ans[y + "_" + g] = bstr(P.d.Y(g, y), 2))); }
    },
    { name: "Kararlı durumlar",
      help: P => "Kararlı hücreler: $Y = y$ (hücredeki değer satırın kendi koduna eşit). Bunlara tıklayıp daire içine alın.",
      render(body, P) {
        const t = el("table", "ard-t asn-t");
        const hr = el("tr"); const k = el("th"); k.innerHTML = "y<sub>1</sub>y<sub>2</sub> \\ " + subHtml(P.d.giris.join("")); hr.append(k);
        asnGray(P.wi).forEach(g => hr.append(el("th", "sep", bstr(g, P.wi)))); t.append(hr);
        ASN_GRAY.forEach(y => {
          const tr = el("tr"); tr.append(el("th", null, bstr(y, 2)));
          asnGray(P.wi).forEach(g => {
            const key = y + "_" + g, td = el("td", "sep tik"); td.dataset.k = key; td.tabIndex = 0;
            const ciz = () => { td.replaceChildren(); const m = bstr(P.d.Y(g, y), 2); if (P.isaret.has(key)) td.append(el("span", "asn-k", m)); else td.textContent = m; };
            td.addEventListener("click", () => { if (P.isaret.has(key)) P.isaret.delete(key); else P.isaret.add(key); td.classList.remove("bad"); ciz(); });
            td.addEventListener("keydown", e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); e.stopPropagation(); td.click(); } });
            ciz(); tr.append(td);
          });
          t.append(tr);
        });
        body.append(t); P.t2 = t;
      },
      check(P) {
        const dogru = new Set(P.kararli.map(([y, g]) => y + "_" + g));
        let yanlis = 0;
        ASN_GRAY.forEach(y => asnGray(P.wi).forEach(g => { const k = y + "_" + g, ok = P.isaret.has(k) === dogru.has(k); P.t2.querySelector(`td[data-k="${k}"]`).classList.toggle("bad", !ok); if (!ok) yanlis++; }));
        return yanlis ? { ok: false, msg: `${yanlis} hücre yanlış işaretli. Kararlı hücrede Y değeri satır başındaki y koduyla aynıdır.` } : { ok: true, msg: `Doğru: ${dogru.size} kararlı durum.` };
      },
      show(P) { P.isaret = new Set(P.kararli.map(([y, g]) => y + "_" + g)); }
    },
    { name: "Giriş değişimi",
      help: P => `Devre $y_1y_2 = ${bstr(P.S.y, 2)}$ durumunda, giriş ${bstr(P.S.g, P.wi)} iken kararlı. Giriş ${bstr(P.S.g2, P.wi)} olur. Tabloda yeni sütunda ilerleyin: devre hangi kararlı duruma ulaşır?`,
      render(body, P) {
        body.append(asnTablo(P.d, { vurgu: { y: P.S.y, g: P.S.g } }));
        const s = el("div", "seg chips");
        ASN_GRAY.forEach(y => { const b = el("button", null, bstr(y, 2)); b.type = "button"; b.setAttribute("aria-pressed", P.son === y ? "true" : "false");
          b.addEventListener("click", () => { P.son = y; s.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b ? "true" : "false")); }); s.append(b); });
        const kol = el("div", "ard-col"); kol.append(el("span", "sim-l", "Varılan kararlı durum:"), s); body.append(kol);
      },
      check(P) {
        if (P.son == null) return { ok: false, msg: "Önce bir durum seçin." };
        const yol = P.S.iz.yol.map(v => bstr(v, 2)).join(" → ");
        return P.son === P.S.iz.son ? { ok: true, msg: `Doğru: ${yol}. Her adımda yalnızca bir bit değiştiği için yarış yok.` }
          : { ok: false, msg: "Yanlış. Yeni sütunda başlangıç satırından başlayın; hücredeki değer bir sonraki satırdır. Değer satırın koduna eşit olunca durun." };
      },
      show(P) { P.son = P.S.iz.son; },
      after: P => "Yol: " + P.S.iz.yol.map(v => bstr(v, 2)).join(" → ")
    },
    { name: "Akış tablosu", final: true,
      help: P => "Durum kodlarına harf verilince geçiş tablosu akış tablosuna dönüşür (a = 00, b = 01, c = 11, d = 10):",
      render(body, P) {
        const d2 = Object.assign({}, P.d, { ad: { 0: "a", 1: "b", 3: "c", 2: "d" } });
        const row = el("div", "ard-row"); row.append(asnTablo(P.d), asnTablo(d2, { akis: true })); body.append(row);
      }
    }
  ]);
};

/* --- asn-yaris: iki bitlik değişimde yarış kritik mi? --- */
ARD_TUR["asn-yaris"] = host => {
  const uret = () => {
    const hedef = rnd(2) ? "kritik" : "degil";
    for (let deneme = 0; deneme < 5000; deneme++) {
      const tablo = {}; ASN_GRAY.forEach(y => tablo[y] = [rnd(4), rnd(4)]);
      const d = { giris: ["x"], durum: ["y1", "y2"], tablo };
      const adaylar = [];
      ASN_GRAY.forEach(y => [0, 1].forEach(x => {
        if (tablo[y][x] !== y) return;
        const Y = tablo[y][1 - x]; if ((Y ^ y) !== 3) return;
        const s = ["ayni", "y1", "y2"].map(k => asnIzle(d, y, 1 - x, k));
        if (!s.every(r => r.kararli)) return;
        const tur = new Set(s.map(r => r.son)).size > 1 ? "kritik" : "degil";
        adaylar.push({ y, x, s, tur });
      }));
      const uy = adaylar.filter(a => a.tur === hedef);
      if (!uy.length) continue;
      if (![0, 1].every(x => ASN_GRAY.some(y => tablo[y][x] === y))) continue;
      const S = pick(uy);
      return { d, S, sec: {}, tur: null };
    }
  };
  setupWizard(host, () => {
    const P = uret();
    P.describe = dd => dd.append(el("p", null, `Devre y₁y₂ = ${bstr(P.S.y, 2)} durumunda x = ${P.S.x} iken kararlı. Giriş x = ${1 - P.S.x} olur ve Y = ${bstr(P.d.tablo[P.S.y][1 - P.S.x], 2)}: iki bit birden değişmek istiyor.`));
    return P;
  }, [
    { name: "Üç olasılık",
      help: P => "Gecikmelere göre üç durum olabilir. Her biri için devrenin sonunda vardığı kararlı durumu seçin (yolda yeniden iki bit değişirse aynı kural geçerli).",
      render(body, P) {
        const row = el("div", "ard-row");
        row.append(asnTablo(P.d, { vurgu: { y: P.S.y, g: 1 - P.S.x } }));
        const kol = el("div", "ard-col");
        [["ayni", "Aynı anda değişirse"], ["y1", "Önce y₁ değişirse"], ["y2", "Önce y₂ değişirse"]].forEach(([k, ad]) => {
          const s = el("div", "seg chips"); s.dataset.k = k;
          ASN_GRAY.forEach(y => { const b = el("button", null, bstr(y, 2)); b.type = "button"; b.setAttribute("aria-pressed", P.sec[k] === y ? "true" : "false");
            b.addEventListener("click", () => { P.sec[k] = y; s.classList.remove("bad"); s.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b ? "true" : "false")); }); s.append(b); });
          kol.append(el("span", "sim-l", ad), s);
        });
        row.append(kol); body.append(row); P.kol = kol;
      },
      check(P) {
        let yanlis = 0;
        ["ayni", "y1", "y2"].forEach((k, i) => { const ok = P.sec[k] === P.S.s[i].son; P.kol.querySelector(`[data-k="${k}"]`).classList.toggle("asn-yanlis", !ok); if (!ok) yanlis++; });
        return yanlis ? { ok: false, msg: `${yanlis} seçim yanlış. Önce değişen bitle oluşan ara durumun satırına gidin ve aynı sütunda devam edin.` } : { ok: true, msg: "Doğru. Şimdi yarışı sınıflandırın." };
      },
      show(P) { ["ayni", "y1", "y2"].forEach((k, i) => P.sec[k] = P.S.s[i].son); }
    },
    { name: "Kritik mi?",
      help: P => "Varılan durum gecikmelere bağlıysa yarış <b>kritik</b>tir; her durumda aynı kararlı duruma varılıyorsa kritik değildir.",
      render(body, P) {
        const s = el("div", "seg chips");
        [["kritik", "Kritik yarış"], ["degil", "Kritik olmayan yarış"]].forEach(([k, ad]) => { const b = el("button", null, ad); b.type = "button"; b.setAttribute("aria-pressed", P.tur === k ? "true" : "false");
          b.addEventListener("click", () => { P.tur = k; s.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b ? "true" : "false")); }); s.append(b); });
        body.append(s);
      },
      check(P) {
        if (!P.tur) return { ok: false, msg: "Bir seçenek seçin." };
        return P.tur === P.S.tur ? { ok: true, msg: P.S.tur === "kritik" ? "Doğru: sonuç gecikmelere bağlı, bu kabul edilemez. Durum ataması değiştirilmelidir." : "Doğru: hangi bit önce değişirse değişsin aynı kararlı duruma varılıyor." }
          : { ok: false, msg: "Üç yolun son durumlarını karşılaştırın." };
      },
      show(P) { P.tur = P.S.tur; }
    },
    { name: "Yollar", final: true,
      help: P => "Üç olasılığın yolları:",
      render(body, P) {
        const t = el("table", "ard-t");
        const hr = el("tr"); hr.append(el("th", null, "Olasılık"), el("th", "sep", "Yol"), el("th", "sep", "Son")); t.append(hr);
        [["Aynı anda", 0], ["Önce y₁", 1], ["Önce y₂", 2]].forEach(([ad, i]) => { const r = P.S.s[i], tr = el("tr");
          tr.append(el("td", null, ad), el("td", "sep", r.yol.map(v => bstr(v, 2)).join(" → ")), el("td", "sep", bstr(r.son, 2))); t.append(tr); });
        body.append(t, el("p", "not", P.S.tur === "kritik" ? "Sonuçlar farklı: kritik yarış." : "Sonuçlar aynı: kritik olmayan yarış."));
      }
    }
  ]);
};

/* --- asn-tehlike: statik-1 tehlikeyi bul, fazlalık terimiyle gider --- */
ARD_TUR["asn-tehlike"] = host => {
  const uret = () => {
    for (let deneme = 0; deneme < 4000; deneme++) {
      const n = rnd(2) ? 4 : 3, N = 1 << n, on = new Set();
      range(N).forEach(m => { if (Math.random() < (n === 3 ? 0.5 : 0.45)) on.add(m); });
      if (on.size < 3 || on.size > N - 2) continue;
      const best = minimalCover(n, on, new Set());
      const kapsar = (q, m) => (m & q.mask) === q.value;
      const ciftler = [];
      [...on].forEach(m => range(n).forEach(b => { const m2 = m ^ (1 << b); if (m2 > m && on.has(m2)) ciftler.push([m, m2]); }));
      const tehlikeli = ciftler.filter(([a, c]) => !best.cover.some(q => kapsar(q, a) && kapsar(q, c)));
      if (!tehlikeli.length || tehlikeli.length > 3 || ciftler.length > 12) continue;
      // tüm asal implikantlar
      const asal = [];
      for (let mask = 0; mask < N; mask++) for (let value = 0; value < N; value++) {
        if (value & ~mask) continue;
        const q = { mask, value };
        if (isImplicant(q, n, on) && isPrime(q, n, on)) asal.push(q);
      }
      const aday = asal.filter(q => !best.cover.some(c => c.mask === q.mask && c.value === q.value));
      // en az kaç ek terim gerekir
      let enAz = null;
      for (let k = 1; k <= aday.length && enAz == null; k++) {
        const dene = (i, sec) => { if (sec.length === k) return tehlikeli.every(([a, c]) => sec.some(q => kapsar(q, a) && kapsar(q, c))); for (let j = i; j < aday.length; j++) { if (dene(j + 1, [...sec, aday[j]])) return true; } return false; };
        if (dene(0, [])) enAz = k;
      }
      if (enAz == null) continue;
      const vars = n === 3 ? ["x", "y", "z"] : ["A", "B", "C", "D"];
      return { n, vars, on, cover: best.cover, ciftler, tehlikeli, aday, enAz, kapsar, secC: new Set(), secT: new Set() };
    }
  };
  const cad = c => `${c[0]}–${c[1]}`;
  setupWizard(host, () => {
    const P = uret();
    P.describe = dd => { const f = el("span", "km-func"); tex(f, "F = " + P.cover.map(c => termTex(c, P.vars)).join(" + ")); dd.append(el("p", null, `En sade çarpımlar toplamı (F = Σm(${[...P.on].sort((a, b) => a - b).join(",")})):`), f); };
    return P;
  }, [
    { name: "Tehlikeli geçişler",
      help: P => "Haritada tek bir değişkenin değişmesiyle birbirine geçilen iki 1 hücresi, ortak bir terimle kapsanmıyorsa geçiş sırasında çıkış bir an 0 olabilir: <b>statik-1 tehlike</b>. Hücrelerdeki küçük sayılar onları kapsayan terimlerin numarasıdır. Tehlikeli komşu çiftleri seçin.",
      render(body, P) {
        const row = el("div", "ard-row");
        row.append(asnHarita(P.vars, P.on, P.cover));
        const kol = el("div", "ard-col");
        const ter = el("ol", "asn-terimler"); P.cover.forEach(c => { const li = el("li"); tex(li, termTex(c, P.vars)); ter.append(li); });
        const s = el("div", "seg chips asn-ciftler");
        P.ciftler.forEach(c => { const k = cad(c), b = el("button", null, k); b.type = "button"; b.setAttribute("aria-pressed", P.secC.has(k) ? "true" : "false");
          b.addEventListener("click", () => { if (P.secC.has(k)) P.secC.delete(k); else P.secC.add(k); b.setAttribute("aria-pressed", P.secC.has(k) ? "true" : "false"); }); s.append(b); });
        kol.append(el("span", "sim-l", "Terimler:"), ter, el("span", "sim-l", "Komşu 1 çiftleri (minterm numaraları):"), s);
        row.append(kol); body.append(row);
      },
      check(P) {
        const dogru = new Set(P.tehlikeli.map(cad));
        if (setEq(P.secC, dogru)) return { ok: true, msg: `Doğru: ${[...dogru].join(", ")}. Bu geçişlerde bir terim 0'a inerken diğeri henüz 1'e çıkmamış olabilir.` };
        return { ok: false, msg: "Her çift için: iki hücreyi birlikte kapsayan tek bir terim var mı? Yoksa çift tehlikelidir." };
      },
      show(P) { P.secC = new Set(P.tehlikeli.map(cad)); }
    },
    { name: "Fazlalık terimi",
      help: P => `Tehlikeyi gidermek için her tehlikeli çifti birlikte kapsayan bir terim (uzlaşma terimi) eklenir. Gereken en az sayıda terimi seçin (${P.enAz} tane yeter).`,
      render(body, P) {
        const row = el("div", "ard-row");
        row.append(asnHarita(P.vars, P.on, P.cover, P.tehlikeli.flat()));
        const s = el("div", "wz-opts asn-adaylar");
        P.aday.forEach((q, i) => { const b = el("button", "opt"); b.type = "button"; const f = el("span", "opt-f"); tex(f, termTex(q, P.vars)); b.append(f);
          b.setAttribute("aria-pressed", P.secT.has(i) ? "true" : "false");
          b.addEventListener("click", () => { if (P.secT.has(i)) P.secT.delete(i); else P.secT.add(i); b.setAttribute("aria-pressed", P.secT.has(i) ? "true" : "false"); }); s.append(b); });
        const kol = el("div", "ard-col"); kol.append(el("span", "sim-l", "Eklenebilecek asal implikantlar:"), s);
        row.append(kol); body.append(row);
      },
      check(P) {
        const sec = [...P.secT].map(i => P.aday[i]);
        if (!sec.length) return { ok: false, msg: "En az bir terim seçin." };
        const ortu = P.tehlikeli.every(([a, c]) => sec.some(q => P.kapsar(q, a) && P.kapsar(q, c)));
        if (!ortu) return { ok: false, msg: "Seçilen terimler tehlikeli çiftlerin hepsini kapsamıyor (çiftin iki hücresi de aynı terimin içinde olmalı)." };
        if (sec.length > P.enAz) return { ok: false, msg: `Tehlikeler gideriliyor ama ${sec.length} terim fazla: ${P.enAz} terim yeter.` };
        return { ok: true, msg: "Doğru: fonksiyon değişmedi (eklenen terim fazlalıktır), ama artık tehlike yok." };
      },
      show(P) {
        const k = P.enAz; let bul = null;
        const dene = (i, sec) => { if (bul) return; if (sec.length === k) { if (P.tehlikeli.every(([a, c]) => sec.some(j => P.kapsar(P.aday[j], a) && P.kapsar(P.aday[j], c)))) bul = sec; return; } for (let j = i; j < P.aday.length; j++) dene(j + 1, [...sec, j]); };
        dene(0, []); P.secT = new Set(bul || []);
      }
    },
    { name: "Sonuç", final: true,
      help: P => "Tehlikesiz ifade:",
      render(body, P) {
        const ek = [...P.secT].map(i => P.aday[i]);
        const f = el("div", "ard-eq");
        tex(f, "F = " + P.cover.map(c => termTex(c, P.vars)).join(" + ") + (ek.length ? " + \\underline{" + ek.map(c => termTex(c, P.vars)).join(" + ") + "}" : ""));
        body.append(f, el("p", "not", "Altı çizili terimler fazlalıktır: fonksiyona yeni 1 eklemez, yalnızca komşu 1'ler arasındaki geçişi sürekli 1'de tutar. Asenkron devrelerde bu, yanlış bir kararlı duruma düşmeyi önler."));
      }
    }
  ]);
};

/* ===================== BAŞLAT ===================== */
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".asn-tablo[data-devre]").forEach(h => { const d = ASN_DEVRE[h.dataset.devre]; if (d) h.append(asnTablo(d, { akis: h.dataset.akis === "1", cikis: h.dataset.cikis !== "0" })); });
  document.querySelectorAll(".asn-sim[data-devre]").forEach(setupAsnSim);
  document.querySelectorAll("svg[data-asn-cizim]").forEach(s => { const spec = ASN_CIZIM[s.dataset.asnCizim]; if (spec) { s.setAttribute("role", "img"); drawCircuit(s, spec); } });
  document.querySelectorAll("svg[data-asn-dalga]").forEach(s => { const f = ASN_DALGA[s.dataset.asnDalga]; if (f) { s.setAttribute("role", "img"); asnDalgaCiz(s, f()); } });
  document.querySelectorAll(".asn-harita[data-vars]").forEach(h => {
    const vars = h.dataset.vars.split(","), n = vars.length;
    const on = new Set(h.dataset.on.split(",").map(Number));
    const ter = (h.dataset.terimler || "").split(",").filter(Boolean).map(p => asnDesen(p, n));
    const cift = (h.dataset.cift || "").split(",").filter(Boolean).map(Number);
    h.append(asnHarita(vars, on, ter, cift));
  });
});

