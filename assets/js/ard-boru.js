/* =====================================================================
   SAYISAL TASARIM — Basit-RISC boru hattı ve skor tablosu (14. hafta, III. bölüm)
   Ek konu (Mano Digital Design'da yok). Kaynaklar: Patterson–Hennessy, COD Böl. 4;
   Hennessy–Patterson, CA:AQA Böl. 3 ve Ek C; Thornton 1964 (CDC 6600). Künyeler doğrulanmadı.

   Varsayımlar (slaytlarla aynı):
   - Beş aşama: F (getir) D (çöz, yazmaç oku) E (yürüt) M (bellek) W (geri yaz).
   - Yazmaç dosyası W'de saatin ilk yarısında yazar, D'de ikinci yarısında okur.
   - Bütün yazmaç işlenenleri E'nin başında gerekir (ST'nin verisi dahil).
   - Yönlendirme: E/M ve M/W'den ALU girişlerine. LD'nin sonucu M sonunda hazır → arkasındaki komut 1 saat bekler.
   - Bayraklar E sonunda yazılır; dallanma kararı E'de; "alınmaz" varsayılır, alınırsa F ve D'deki iki komut silinir.
   - Skor tablosu: iki ALU (1 saat) ve bir Bellek birimi (LD, ST; 3 saat); her saat en çok bir komut çıkar (sırayla).

   Kullanım:
     <div class="boru-tablo" data-prog="SUB R1, R2; ADD R3, R1" data-yon="1" data-alinir="1"></div>
     <div class="skor-tablo" data-prog="LD R1, (R2); ADD R3, R1; …"></div>
     Rastgele alıştırmalar: <div class="ard" data-tur="boru"></div>, <div class="ard" data-tur="skor"></div>
   ===================================================================== */

/* Türkçe ek: R0 "sıfır", R1 "bir", R2 "iki", R3 "üç" okunuşuna göre: yönelme (R0'a, R2'ye) ve belirtme (R0'ı, R2'yi) */
const brYon = r => "R" + r + ["'a", "'e", "'ye", "'e"][r];
const brBel = r => "R" + r + ["'ı", "'i", "'yi", "'ü"][r];

/* ---------- komut çözümleme: okunan / yazılan yazmaçlar ---------- */
const BR_ALU = ["ADD", "SUB", "AND", "OR", "XOR"], BR_UN = ["INC", "DEC", "SHL", "SHR"];
function brCoz(metin) {
  const s = metin.trim().toUpperCase().replace(/\s+/g, " ");
  const m = /^([A-Z]+)\s*(.*)$/.exec(s), ad = m[1], arg = m[2];
  const r = [...arg.matchAll(/R([0-3])/g)].map(x => +x[1]);
  const k = /(-?\d+)/.exec(arg.replace(/R[0-3]/g, ""));
  const I = { ad, metin: metin.trim(), oku: [], yaz: null, bayrak: false, birim: "ALU", lat: 1, ld: false, dal: false };
  if (BR_ALU.includes(ad)) { I.oku = [r[0], r[1]]; I.yaz = r[0]; I.bayrak = true; }
  else if (ad === "MOV") { I.oku = [r[1]]; I.yaz = r[0]; }
  else if (ad === "LD") { I.oku = [r[1]]; I.yaz = r[0]; I.ld = true; I.birim = "Bellek"; }
  else if (ad === "ST") { I.oku = [r[0], r[1]]; I.yaz = null; I.birim = "Bellek"; }   // Rd kaynaktır (yazılacak veri)
  else if (ad === "LI") { I.oku = []; I.yaz = 0; }                                       // hedef her zaman R0
  else if (BR_UN.includes(ad)) { I.oku = [r[0]]; I.yaz = r[0]; I.bayrak = true; }
  else if (ad === "BZ" || ad === "BNZ") { I.dal = true; I.uz = k ? +k[1] : 0; I.birim = null; }
  else if (ad === "NOP") { I.birim = null; }
  else throw new Error("boru: tanınmayan komut " + metin);
  I.oku = [...new Set(I.oku)];
  return I;
}
const brProg = s => s.split(";").map(x => x.trim()).filter(Boolean).map(brCoz);

/* ---------- dinamik iz: dallanmalar (alınır/alınmaz) ve silinen komutlar ---------- */
function brIz(prog, alinir) {
  const iz = []; let pc = 0, g = 0;
  while (pc < prog.length && g++ < 20) {
    const I = prog[pc];
    iz.push({ I, adr: pc });
    if (I.dal && alinir) {
      [pc + 1, pc + 2].forEach(a => { if (a < prog.length) iz.push({ I: prog[a], adr: a, silinir: true }); });
      pc = pc + 1 + I.uz;
    } else pc++;
  }
  return iz;
}

/* ---------- 1. yol: formülle zamanlama ----------
   Bir komut, öncekisi D'ye geçtiği saatte getirilir (F); öncekisi E'ye geçtiği saatte D'ye girer;
   okuduğu yazmaçlar hazır olunca E'ye geçer. Beklerken aynı aşamada kalır (D D, F F).
   Hazır olma: yönlendirmesiz E ≥ E_p + 3 (üretici W'deyken D'de okunur); yönlendirmeli ALU sonucu E ≥ E_p + 1,
   LD sonucu E ≥ E_p + 2. Alınan dallanmanın arkasındaki iki komut dallanmanın E saatinin sonunda silinir. */
function brZaman(iz, yon) {
  let dal = null;                         // { E } : alınan dallanma
  iz.forEach((r, i) => {
    const o = iz[i - 1];
    r.neden = [];
    if (r.silinir) {                      // yanlış yoldan getirilen komut
      r.F = o.Dst != null && !o.silinir ? o.Dst : (o.silinir ? o.Dst : o.Dst);
      r.Dst = o.silinir ? null : Math.max(r.F + 1, o.E);
      r.kesim = dal.E;
      if (r.Dst != null && r.Dst > r.kesim) r.Dst = null;
      return;
    }
    if (i === 0) r.F = 1;
    else if (o.silinir || (o.I.dal && o.alinir)) r.F = dal ? dal.E + 1 : o.Dst;
    else r.F = o.Dst;
    if (dal && (o.silinir || (o.I.dal && o.alinir))) { r.F = dal.E + 1; dal = null; }
    r.Dst = i === 0 ? 2 : (o.silinir || r.F > o.E ? r.F + 1 : Math.max(r.F + 1, o.E));
    let E = r.Dst + 1;
    r.I.oku.forEach(reg => {
      const p = iz.slice(0, i).reverse().find(q => !q.silinir && q.I.yaz === reg);
      if (!p) return;
      const gerek = yon ? p.E + (p.I.ld ? 2 : 1) : p.E + 3;
      if (gerek > E) E = gerek;
      r.neden.push({ reg, p: iz.indexOf(p), gerek });
    });
    r.E = E; r.M = E + 1; r.W = E + 2;
    r.neden.forEach(n => { const p = iz[n.p]; n.yol = !yon || r.E >= p.E + 3 ? "yazmaç dosyası" : r.E === p.E + 1 ? "E/M → ALU" : "M/W → ALU"; });
    r.bekle = r.E - r.Dst - 1;
    if (r.I.dal && r.alinir) dal = { E: r.E };
  });
  return iz;
}

/* hücreler: satır başına { saat: aşama } */
function brHucre(r) {
  const h = {};
  if (r.silinir) {
    const fSon = r.Dst != null ? r.Dst - 1 : r.kesim;
    for (let c = r.F; c <= fSon; c++) h[c] = "F";
    if (r.Dst != null) for (let c = r.Dst; c <= r.kesim; c++) h[c] = "D";
    return h;
  }
  for (let c = r.F; c < r.Dst; c++) h[c] = "F";
  for (let c = r.Dst; c < r.E; c++) h[c] = "D";
  h[r.E] = "E"; h[r.M] = "M"; h[r.W] = "W";
  return h;
}

/* ---------- 2. yol: saat saat benzetim (iç denetim) ---------- */
function brBenzet(iz, yon) {
  const occ = iz.map(() => ({}));
  let slot = { F: null, D: null, E: null, M: null, W: null }, sonraki = 0, c = 0;
  const bitti = i => occ[i] && Object.values(occ[i]).includes("W");
  while (c < 60) {
    c++;
    // bu saatin kayıtları
    if (sonraki < iz.length && slot.F == null) { slot.F = sonraki; sonraki++; }
    Object.entries(slot).forEach(([a, i]) => { if (i != null) occ[i][c] = a; });
    if (Object.values(slot).every(v => v == null) && sonraki >= iz.length) break;
    // sonraki saate geçiş
    const dI = slot.D;
    let durdur = false;
    if (dI != null && !iz[dI].silinir) {
      iz[dI].I.oku.forEach(reg => {
        const p = [...iz.slice(0, dI)].reverse().find(q => !q.silinir && q.I.yaz === reg);
        if (!p) return;
        const pi = iz.indexOf(p);
        if (slot.E === pi && (!yon || p.I.ld)) durdur = true;
        if (slot.M === pi && !yon) durdur = true;
      });
    }
    const eI = slot.E, alindi = eI != null && iz[eI].I.dal && iz[eI].alinir;
    const yeni = { W: slot.M, M: slot.E, E: null, D: null, F: null };
    if (alindi) {   // F ve D silinir; hedef bir sonraki saatte getirilir
      // silinen komutlar zaten izde işaretli; benzetim onları bırakır
    } else if (durdur) { yeni.E = null; yeni.D = slot.D; yeni.F = slot.F; }
    else { yeni.E = slot.D; yeni.D = slot.F; yeni.F = null; }
    if (yeni.E != null && iz[yeni.E].silinir) yeni.E = null;
    slot = yeni;
  }
  return occ;
}
function brDenetle(iz, yon) {
  const o = brBenzet(iz, yon);
  const hata = iz.some((r, i) => { const h = brHucre(r); const k1 = JSON.stringify(h), k2 = JSON.stringify(o[i]); return k1 !== k2; });
  if (hata) console.warn("iç denetim: boru hattı zamanlaması iki yoldan farklı", iz.map(r => r.I.metin), iz.map(brHucre), o);
  return !hata;
}

function brHesapla(prog, yon, alinir) {
  const iz = brIz(prog, alinir);
  iz.forEach(r => { if (r.I.dal) r.alinir = !!alinir; });
  brZaman(iz, yon);
  const gecerli = iz.filter(r => !r.silinir);
  const toplam = Math.max(...gecerli.map(r => r.W));
  return { iz, toplam, ideal: gecerli.length + 4, ok: brDenetle(iz, yon) };
}

/* ---------- tablo çizimi ---------- */
function brTablo(H, opt = {}) {
  const N = opt.sutun || H.toplam;
  const t = el("table", "ard-t boru");
  const hr = el("tr"); hr.append(el("th", null, "Komut"));
  for (let c = 1; c <= N; c++) hr.append(el("th", "v", String(c)));
  t.append(hr);
  H.iz.forEach((r, i) => {
    const tr = el("tr", r.silinir ? "silinir" : "");
    const ad = el("td", "komut", r.I.metin + (r.silinir ? "  (silinir)" : ""));
    tr.append(ad);
    const h = brHucre(r);
    for (let c = 1; c <= N; c++) {
      const td = el("td", "a");
      td.dataset.k = i + "_" + c;
      if (opt.girdi) opt.girdi(td, i, c);
      else if (h[c]) { td.textContent = h[c]; if ((h[c] === "D" && c > r.Dst) || (h[c] === "F" && c > r.F)) td.classList.add("bekle"); if (r.silinir) td.classList.add("sil"); }
      tr.append(td);
    }
    t.append(tr);
  });
  return t;
}
function brAciklama(H, yon) {
  const ul = el("ul", "boru-not");
  H.iz.forEach((r, i) => {
    if (r.silinir) return;
    const parca = r.neden.map(n => `R${n.reg} ← <code>${H.iz[n.p].I.metin}</code> (${n.yol})`);
    if (r.I.dal) parca.push(r.alinir ? "dallanma E'de alınır: arkadaki iki komut silinir (2 saat ceza)" : "dallanma alınmaz: ceza yok");
    if (r.bekle > 0) parca.push(`<b>${r.bekle} saat bekler</b>`);
    if (parca.length) { const li = el("li"); li.innerHTML = `<code>${r.I.metin}</code>: ${parca.join("; ")}`; ul.append(li); }
  });
  const li = el("li"); li.innerHTML = `Toplam <b>${H.toplam}</b> saat; bekleme olmasaydı ${H.ideal} saat.`; ul.append(li);
  return ul;
}

/* ---------- skor tablosu: iki ALU (ALU₁, ALU₂) ve bir Bellek birimi ---------- */
const SK_BIRIM = { ALU: ["ALU₁", "ALU₂"], Bellek: ["Bellek"] };
function skHesapla(prog, lat = { ALU: 1, Bellek: 3 }) {
  const S = prog.map(I => ({ I, lat: I.birim ? lat[I.birim] : 1 }));
  S.forEach((s, i) => {
    const once = S.slice(0, i), n = s.neden = { I: [], O: [], W: [] };
    let Ic = i ? once[i - 1].Is + 1 : 1;
    if (s.I.yaz != null) once.forEach((j, ji) => { if (j.I.yaz === s.I.yaz && j.Ws + 1 > Ic) { Ic = j.Ws + 1; n.I.push(`WAW: ${brYon(s.I.yaz)} ${ji + 1}. komut da yazıyor`); } });
    // birim: türündeki birimlerden en erken boşalan (eşitse ilki)
    const bos = u => { const son = [...once].reverse().find(j => j.birim === u); return son ? son.Ws + 1 : 1; };
    const adaylar = SK_BIRIM[s.I.birim];
    let u = adaylar.find(a => bos(a) <= Ic) || adaylar.reduce((a, b) => bos(b) < bos(a) ? b : a);
    if (bos(u) > Ic) { Ic = bos(u); n.I.push(adaylar.length > 1 ? "yapısal: iki ALU da meşgul" : `yapısal: ${u} birimi meşgul`); }
    s.birim = u; s.Is = Ic;
    let O = Ic + 1;
    s.I.oku.forEach(reg => {
      const p = [...once].reverse().find(j => j.I.yaz === reg);
      if (p && p.Ws + 1 > O) { O = p.Ws + 1; n.O.push(`RAW: R${reg}, ${once.indexOf(p) + 1}. komutun sonucu`); }
    });
    s.Os = O; s.Ys = O + s.lat;
    let W = s.Ys + 1;
    if (s.I.yaz != null) once.forEach((j, ji) => { if (j.I.oku.includes(s.I.yaz) && j.Os + 1 > W) { W = j.Os + 1; n.W.push(`WAR: ${ji + 1}. komut ${brBel(s.I.yaz)} henüz okumadı`); } });
    s.Ws = W;
  });
  return { S, ok: skDenetle(S) };
}
// iç denetim: saat saat tablo benzetimi
function skDenetle(S) {
  const n = S.length, I = [], O = [], Y = [], W = [], B = [];
  let sira = 0;
  for (let c = 1; c < 200 && W.filter(x => x != null).length < n; c++) {
    // yaz
    S.forEach((s, j) => {
      if (W[j] != null || Y[j] == null || Y[j] >= c) return;
      const war = s.I.yaz != null && S.some((t, k) => k < j && t.I.oku.includes(s.I.yaz) && !(O[k] != null && O[k] < c));
      if (!war) W[j] = c;
    });
    // oku
    S.forEach((s, j) => {
      if (O[j] != null || I[j] == null || I[j] >= c) return;
      const raw = s.I.oku.some(reg => { const p = [...Array(j).keys()].reverse().find(k => S[k].I.yaz === reg); return p != null && !(W[p] != null && W[p] < c); });
      if (!raw) { O[j] = c; Y[j] = c + s.lat; }
    });
    // çıkar
    if (sira < n && (sira === 0 || I[sira - 1] < c)) {
      const s = S[sira];
      const serbest = SK_BIRIM[s.I.birim].find(u => !S.some((t, k) => k < sira && B[k] === u && !(W[k] != null && W[k] < c)));
      const waw = s.I.yaz != null && S.some((t, k) => k < sira && t.I.yaz === s.I.yaz && !(W[k] != null && W[k] < c));
      if (serbest && !waw) { I[sira] = c; B[sira] = serbest; sira++; }
    }
  }
  const hata = S.some((s, j) => s.Is !== I[j] || s.Os !== O[j] || s.Ys !== Y[j] || s.Ws !== W[j] || s.birim !== B[j]);
  if (hata) console.warn("iç denetim: skor tablosu iki yoldan farklı", S.map(s => [s.birim, s.Is, s.Os, s.Ys, s.Ws]), [B, I, O, Y, W]);
  return !hata;
}
function skTablo(K, girdi) {
  const t = el("table", "ard-t skor");
  const hr = el("tr");
  ["#", "Komut", "Birim", "Çıkar", "Oku", "Yürüt (bitiş)", "Yaz"].forEach(h => hr.append(el("th", null, h)));
  t.append(hr);
  K.S.forEach((s, i) => {
    const tr = el("tr");
    tr.append(el("td", null, String(i + 1)), el("td", "komut", s.I.metin), el("td", null, (girdi ? s.I.birim : s.birim) + (s.lat > 1 ? ` (${s.lat} saat)` : "")));
    ["Is", "Os", "Ys", "Ws"].forEach(a => {
      const td = el("td", "a"); td.dataset.k = i + a;
      if (girdi) girdi(td, i, a); else td.textContent = s[a];
      tr.append(td);
    });
    t.append(tr);
  });
  return t;
}
function skAciklama(K) {
  const ul = el("ul", "boru-not");
  K.S.forEach((s, i) => {
    const p = [...s.neden.I.map(x => "Çıkar bekler: " + x), ...s.neden.O.map(x => "Oku bekler: " + x), ...s.neden.W.map(x => "Yaz bekler: " + x)];
    const li = el("li"); li.innerHTML = `<code>${i + 1}. ${s.I.metin}</code>: ` + (p.length ? p.join("; ") : "beklemeden ilerler");
    ul.append(li);
  });
  return ul;
}

/* ---------- slaytlardaki sabit tablolar ---------- */
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".boru-tablo[data-prog]").forEach(host => {
    const H = brHesapla(brProg(host.dataset.prog), host.dataset.yon === "1", host.dataset.alinir === "1");
    host.replaceChildren(brTablo(H, { sutun: +(host.dataset.sutun || 0) || H.toplam }));
    if (host.dataset.aciklama !== "0") host.append(brAciklama(H, host.dataset.yon === "1"));
  });
  document.querySelectorAll(".skor-tablo[data-prog]").forEach(host => {
    const K = skHesapla(brProg(host.dataset.prog));
    host.replaceChildren(skTablo(K));
    if (host.dataset.aciklama !== "0") host.append(skAciklama(K));
  });
});

/* ---------- rastgele program üretimi ---------- */
function brRastgeleKomut(yazilan, kumeler) {
  const tur = pick(kumeler);
  const kaynak = () => yazilan.length && Math.random() < 0.65 ? pick(yazilan.slice(-2)) : rnd(4);
  const rr = () => rnd(4);
  if (tur === "alu") { const d = kaynak(), s = Math.random() < 0.5 ? kaynak() : rr(); return `${pick(BR_ALU)} R${d}, R${s}`; }
  if (tur === "mov") return `MOV R${rr()}, R${kaynak()}`;
  if (tur === "ld") return `LD R${rr()}, (R${kaynak()})`;
  if (tur === "st") return `ST R${kaynak()}, (R${rr()})`;
  if (tur === "li") return `LI ${rnd(16)}`;
  return `${pick(["INC", "DEC"])} R${kaynak()}`;
}
function brRastgeleProg(n, kumeler) {
  const satir = [], yazilan = [];
  for (let i = 0; i < n; i++) {
    const m = brRastgeleKomut(yazilan, kumeler), I = brCoz(m);
    satir.push(m); if (I.yaz != null) yazilan.push(I.yaz);
  }
  return satir;
}

/* ---------- alıştırma: boru (zaman–aşama tablosu) ---------- */
ARD_TUR.boru = host => {
  setupWizard(host, () => {
    const kip = pick(["yonsuz", "yon", "yon", "dal"]);
    const yon = kip !== "yonsuz";
    let satir, alinir = false;
    for (let g = 0; g < 50; g++) {
      if (kip === "dal") {
        const once = brRastgeleProg(1 + rnd(2), ["alu", "alu", "un"]);
        const sonra = brRastgeleProg(3, ["alu", "mov", "li", "un"]);
        alinir = Math.random() < 0.6;
        satir = [...once, `${pick(["BZ", "BNZ"])} ${1 + rnd(2)}`, ...sonra];
      } else satir = brRastgeleProg(4 + (Math.random() < 0.4 ? 1 : 0), ["alu", "alu", "ld", "ld", "st", "mov", "li", "un"]);
      const H = brHesapla(satir.map(brCoz), yon, alinir);
      const bekleme = H.toplam - H.ideal;
      // öğretici olsun: yönlendirmesizde en az bir, yönlendirmelide bir LD bekleme ya da en az bir yönlendirme; tabloya sığsın
      const yonlendirme = H.iz.some(r => (r.neden || []).some(n => n.yol !== "yazmaç dosyası"));
      if (H.ok && H.toplam <= 14 && H.iz.length <= 7 && (kip === "dal" || bekleme > 0 || (yon && yonlendirme))) { satir = satir; break; }
    }
    const P = { satir, yon, alinir, kip, H: brHesapla(satir.map(brCoz), yon, alinir), ans: {}, top: "" };
    P.describe = d => {
      d.append(el("p", null, `Program: ${satir.map((s, i) => `${i}: ${s}`).join(" · ")}`));
      d.append(el("p", "kucuk", (yon ? "Yönlendirme VAR (E/M ve M/W → ALU)." : "Yönlendirme YOK: sonuç yazmaç dosyasından okunur (W'de yazılır, aynı saatte D'de okunabilir).")
        + (kip === "dal" ? ` Dallanma E'de karar verir; bu soruda dallanma ${alinir ? "ALINIR" : "alınmaz"}.` : "")));
    };
    return P;
  }, [
    { name: "Zaman–aşama tablosu",
      help: P => "Her satıra komutun her saatteki aşamasını yazın (hücreye tıkladıkça · F D E M W). Bekleyen komut aynı aşamada kalır (ör. D D); arkasındaki de F'de bekler." + (P.kip === "dal" && P.alinir ? " Silinen komutların yalnız silinene kadarki aşamalarını yazın." : ""),
      render(body, P) {
        P.tbl = brTablo(P.H, { sutun: P.H.toplam + 2, girdi: (td, i, c) => { const k = i + "_" + c; cycleCell(td, ["·", "F", "D", "E", "M", "W"], () => P.ans[k] || "·", v => P.ans[k] = v); } });
        body.append(P.tbl);
      },
      check(P) {
        let w = 0;
        P.H.iz.forEach((r, i) => { const h = brHucre(r); for (let c = 1; c <= P.H.toplam + 2; c++) { const want = h[c] || "·", got = P.ans[i + "_" + c] || "·"; const td = P.tbl.querySelector(`td[data-k="${i}_${c}"]`); td.classList.toggle("bad", want !== got); if (want !== got) w++; } });
        return w ? { ok: false, msg: `${w} hücre yanlış. Önce her komutun hangi yazmacı okuduğunu ve en yakın hangi komutun onu yazdığını bulun.` } : { ok: true, msg: "Doğru!" };
      },
      show(P) { P.ans = {}; P.H.iz.forEach((r, i) => { const h = brHucre(r); Object.entries(h).forEach(([c, a]) => P.ans[i + "_" + c] = a); }); }
    },
    { name: "Toplam süre",
      help: () => "Son komutun W aşamasını bitirdiği saat kaçtır? (İlk komutun F'si 1. saat.)",
      render(body, P) {
        const inp = el("input", "ard-num"); inp.type = "text"; inp.inputMode = "numeric"; inp.value = P.top; inp.addEventListener("input", () => P.top = inp.value.trim());
        body.append(el("span", null, "Toplam saat: "), inp); P.inp = inp;
      },
      check(P) { const ok = +P.top === P.H.toplam; P.inp.classList.toggle("bad", !ok); return ok ? { ok: true, msg: `Doğru: ${P.H.toplam} saat (bekleme olmasaydı ${P.H.ideal}).` } : { ok: false, msg: "Yanlış. Tablonuzdaki son W'nin sütun numarasına bakın." }; },
      show(P) { P.top = String(P.H.toplam); }
    },
    { name: "Açıklama", final: true,
      help: () => "Her bekleme ve yönlendirmenin nedeni:",
      render(body, P) { body.append(brTablo(P.H), brAciklama(P.H, P.yon)); }
    }
  ]);
};

/* ---------- alıştırma: skor (skor tablosu izleme) ---------- */
ARD_TUR.skor = host => {
  setupWizard(host, () => {
    let satir, K;
    for (let g = 0; g < 80; g++) {
      satir = ["LD R" + rnd(4) + ", (R" + rnd(4) + ")", ...brRastgeleProg(3 + (Math.random() < 0.5 ? 1 : 0), ["alu", "alu", "ld", "st", "mov", "li", "un"])];
      K = skHesapla(satir.map(brCoz));
      const turler = new Set(K.S.flatMap(s => [...s.neden.I, ...s.neden.O, ...s.neden.W].map(x => x.split(":")[0])));
      if (K.ok && turler.size >= 2 && K.S[K.S.length - 1].Ws <= 16) break;
    }
    const P = { satir, K, ans: {} };
    P.describe = d => {
      d.append(el("p", null, `Program: ${satir.map((s, i) => `${i + 1}: ${s}`).join(" · ")}`));
      d.append(el("p", "kucuk", "İki ALU (1 saat) ve bir Bellek birimi (LD, ST; 3 saat). Her saat en çok bir komut sırayla çıkar; boş ALU varsa ilki seçilir. Her adım ayrı bir saattir; birim, komut Yaz'ı bitirince boşalır. İlk komut 1. saatte çıkar."));
    };
    return P;
  }, [
    { name: "Skor tablosu",
      help: () => "Her komut için Çıkar, Oku, Yürüt'ün bittiği ve Yaz saatlerini yazın. Çıkar: birim boş ve aynı hedefe yazan etkin komut yok (WAW). Oku: işlenenleri yazan komutlar yazmış (RAW). Yaz: önceki komutlar bu hedefi okumuş (WAR).",
      render(body, P) {
        P.tbl = skTablo(P.K, (td, i, a) => { const inp = el("input", "ard-num"); inp.type = "text"; inp.inputMode = "numeric"; inp.value = P.ans[i + a] || ""; inp.addEventListener("input", () => { P.ans[i + a] = inp.value.trim(); td.classList.remove("bad"); }); td.append(inp); });
        body.append(P.tbl);
      },
      check(P) {
        let w = 0;
        P.K.S.forEach((s, i) => ["Is", "Os", "Ys", "Ws"].forEach(a => { const ok = +P.ans[i + a] === s[a]; P.tbl.querySelector(`td[data-k="${i + a}"]`).classList.toggle("bad", !ok); if (!ok) w++; }));
        return w ? { ok: false, msg: `${w} hücre yanlış. Her adımı sırayla düşünün: önce çıkabiliyor mu, sonra işlenenleri hazır mı, sonra yazabilir mi?` } : { ok: true, msg: "Doğru!" };
      },
      show(P) { P.K.S.forEach((s, i) => ["Is", "Os", "Ys", "Ws"].forEach(a => P.ans[i + a] = String(s[a]))); }
    },
    { name: "Açıklama", final: true,
      help: () => "Her beklemenin nedeni:",
      render(body, P) { body.append(skTablo(P.K), skAciklama(P.K)); }
    }
  ]);
};

/* toplu deneme (konsoldan): BORU_TEST(300) */
window.BORU_TEST = function (n = 300) {
  let hata = 0;
  for (let t = 1; t <= n; t++) TOHUM.ile(t, () => {
    [false, true].forEach(yon => { const s = brRastgeleProg(5, ["alu", "ld", "st", "mov", "li", "un"]); if (!brHesapla(s.map(brCoz), yon, false).ok) hata++; });
    const d = [...brRastgeleProg(2, ["alu"]), "BZ " + (1 + rnd(2)), ...brRastgeleProg(3, ["alu", "mov", "li"])];
    [true, false].forEach(al => { if (!brHesapla(d.map(brCoz), true, al).ok) hata++; if (!brHesapla(d.map(brCoz), false, al).ok) hata++; });
    const k = ["LD R1, (R2)", ...brRastgeleProg(4, ["alu", "ld", "st", "mov", "li", "un"])];
    if (!skHesapla(k.map(brCoz)).ok) hata++;
  });
  return hata;
};

