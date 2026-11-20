/* 9. hafta başı — Rastgele bir sonlu durum makinesinden devreye, adım adım (gösterim)
   <div class="ard-fsm"></div>
   Adımlar: durum diyagramı → durum indirgeme → flip-flop seçimi → durum ataması → haritalar → devre → doğrulama
   ders.js (minimalCover, termTex, solvedMap, genCircuit, drawCircuit), ardisil.js (drawStateDiagram, ffBlock,
   ffExcite, ffNext, setupClocked) ve ard-analiz.js'ten (reachable, thSub) SONRA yüklenir. */
"use strict";

const FSM_HARF = "abcdef";
const FSM_V = ["A", "B", "x"];                       // minterm = (AB kodu)·2 + x

/* ---------- Bölümleme ile durum indirgeme: her adımın grupları ---------- */
function fsmBolumle(N, next, out) {
  const adimlar = [];
  const numarala = keyOf => { const k = {}, c = []; for (let s = 0; s < N; s++) { const key = keyOf(s); if (!(key in k)) k[key] = Object.keys(k).length; c[s] = k[key]; } return c; };
  let cls = numarala(s => out[s].join(""));
  adimlar.push(cls);
  for (;;) {
    const c2 = numarala(s => cls[s] + "|" + cls[next[s][0]] + "," + cls[next[s][1]]);
    if (new Set(c2).size === new Set(cls).size) break;
    cls = c2;
    adimlar.push(cls);
  }
  return adimlar;
}
const fsmGruplar = cls => { const g = []; cls.forEach((c, s) => { (g[c] = g[c] || []).push(s); }); return g; };

/* ---------- Rastgele makine: 4 durumlu en sade makineye 1–2 eşdeğer kopya eklenir ---------- */
function fsmUret() {
  for (let t = 0; t < 5000; t++) {
    const next = range(4).map(() => [rnd(4), rnd(4)]);
    const out = range(4).map(() => [rnd(2), rnd(2)]);
    if (reachable(next, 0).size < 4 || new Set(out.flat()).size < 2) continue;
    const b0 = fsmBolumle(4, next, out);
    if (new Set(b0[b0.length - 1]).size !== 4) continue;
    const k = Math.random() < 0.5 ? 1 : 2;
    const nx = next.map(r => r.slice()), ou = out.map(r => r.slice());
    shuffle(range(4)).slice(0, k).forEach(s => {
      const id = nx.length;
      nx.push(nx[s].slice()); ou.push(ou[s].slice());
      const gelen = [];
      for (let q = 0; q < id; q++) for (let x = 0; x < 2; x++) if (nx[q][x] === s) gelen.push([q, x]);
      shuffle(gelen).forEach(([q, x], i) => { if (i === 0 || Math.random() < 0.35) nx[q][x] = id; });
    });
    const N = nx.length;
    const sira = [0, ...shuffle(range(N - 1).map(i => i + 1))];            // yeni sıra → eski numara (başlangıç a kalır)
    const yeni = {}; sira.forEach((o, i) => yeni[o] = i);
    const n2 = sira.map(o => nx[o].map(q => yeni[q])), o2 = sira.map(o => ou[o].slice());
    if (reachable(n2, 0).size < N) continue;
    const adim = fsmBolumle(N, n2, o2);
    if (new Set(adim[adim.length - 1]).size !== 4) continue;
    if (adim.length < 2 && Math.random() < 0.7) continue;  // çoğunlukla en az bir iyileştirme turu olsun
    return { N, next: n2, out: o2, adim };
  }
  return null;
}

/* ---------- İndirgenmiş makine ---------- */
function fsmIndirge(M) {
  const son = M.adim[M.adim.length - 1];
  const gruplar = fsmGruplar(son).sort((a, b) => a[0] - b[0]);
  const sinif = {}; gruplar.forEach((g, i) => g.forEach(s => sinif[s] = i));
  return {
    gruplar,
    ad: gruplar.map(g => FSM_HARF[g[0]]),
    next: gruplar.map(g => M.next[g[0]].map(q => sinif[q])),
    out: gruplar.map(g => M.out[g[0]].slice())
  };
}

/* ---------- İndirgenmiş makinede giriş dizisi: her adımda şimdiki durum, y, sonraki durum ---------- */
function fsmDiziIzle(R, dizi) {
  let st = 0;
  return dizi.map(x => { const z = { x, s: st, y: R.out[st][x], n: R.next[st][x] }; st = z.n; return z; });
}

/* ---------- Bir flip-flop türü ve atama için tablo, haritalar ve maliyet ---------- */
function fsmMaliyet(R, tip, kod) {
  const tersi = {}; kod.forEach((c, i) => tersi[c] = i);
  const sut = ["A", "B"].flatMap((f, fi) => FF_IN[tip].map(i => ({ f, fi, i, ad: i + "_" + f })));
  const veri = {}; sut.forEach(c => veri[c.ad] = { on: [], dc: [] });
  veri.y = { on: [], dc: [] };
  const satir = [];
  for (let code = 0; code < 4; code++) for (let x = 0; x < 2; x++) {
    const m = code * 2 + x, s = tersi[code], n = kod[R.next[s][x]], gir = {};
    sut.forEach(c => {
      const e = ffExcite(tip, bitAt(code, 2, c.fi), bitAt(n, 2, c.fi))[c.i];
      gir[c.ad] = e;
      if (e === "1") veri[c.ad].on.push(m); else if (e === "X") veri[c.ad].dc.push(m);
    });
    if (R.out[s][x]) veri.y.on.push(m);
    satir.push({ m, code, x, s, n, y: R.out[s][x], gir });
  }
  let lits = 0, terim = 0;
  const denk = {};
  Object.entries(veri).forEach(([k, v]) => {
    const b = minimalCover(3, new Set(v.on), new Set(v.dc));
    denk[k] = Object.assign({ cover: b.cover }, v);
    lits += b.lits; terim += b.cover.filter(c => c.mask).length;
  });
  return { sut, denk, lits, terim, satir };
}
const fsmIfade = cover => cover.length ? cover.map(c => termTex(c, FSM_V)).join(" + ") : "0";
const fsmDeger = (cover, m) => cover.some(c => (m & c.mask) === c.value) ? 1 : 0;
const fsmAdTex = a => a === "y" ? "y" : a.replace("_", "_{") + "}";

function fsmAtamalar(R, tip) {
  const ikili = [0, 1, 2, 3], gray = [0, 1, 3, 2];
  let enIyi = null;
  (function perm(a, kalan) {
    if (!kalan.length) { const c = fsmMaliyet(R, tip, a); if (!enIyi || c.lits < enIyi.c.lits) enIyi = { kod: a.slice(), c }; return; }
    kalan.forEach((v, i) => { a.push(v); perm(a, kalan.filter((_, j) => j !== i)); a.pop(); });
  })([], [0, 1, 2, 3]);
  return { ikili: { kod: ikili, c: fsmMaliyet(R, tip, ikili) }, gray: { kod: gray, c: fsmMaliyet(R, tip, gray) }, enucuz: enIyi };
}

/* ---------- Blok şema: kombinasyonel lojik + iki flip-flop + geri besleme ---------- */
function fsmBlok(svg, tip) {
  const ins = FF_IN[tip];
  const bx = 110, by = 20, bw = 130, H = 210;
  const yer = ins.length === 1 ? { A: [0.15], B: [0.62] } : { A: [0.1, 0.24], B: [0.57, 0.72] };
  const sagPin = [];
  ["A", "B"].forEach(f => ins.forEach((i, j) => sagPin.push({ n: i + "_" + f, side: "right", at: yer[f][j], lbl: i + "_" + f })));
  sagPin.push({ n: "y", side: "right", at: 0.95, lbl: "y" });
  const blocks = [{ id: "k", x: bx, y: by, w: bw, h: H, label: "Kombinasyonel\nlojik", pins: [
    { n: "x", side: "left", at: 0.2, lbl: "x" }, { n: "A", side: "left", at: 0.55, lbl: "A" }, { n: "B", side: "left", at: 0.75, lbl: "B" }, ...sagPin] }];
  const fa = ffBlock("fa", 330, 20, tip, "A"), fb = ffBlock("fb", 330, 125, tip, "B");
  blocks.push(fa.block, fb.block);
  const lines = [...fa.lines, ...fb.lines];
  const wires = [], terms = [], texts = [];
  ["A", "B"].forEach((f, fi) => ins.forEach((i, j) => wires.push(["k." + i + "_" + f, (fi ? "fb." : "fa.") + i, { mx: 262 + (fi * ins.length + j) * 11 }])));
  terms.push({ id: "xin", x: 40, y: by + H * 0.2, s: "x", a: "end", dx: -6 }, { id: "yout", x: 530, y: by + H * 0.95, s: "y", a: "start", dx: 6 });
  wires.push(["xin", "k.x"], ["k.y", "yout"]);
  // geri besleme: Q → aşağı → sola → kombinasyonel lojik girişine
  const kA = by + H * 0.55, kB = by + H * 0.75;
  wires.push(["fa.Q", "k.A", { via: [[440, 36], [440, 250], [80, 250], [80, kA]] }]);
  wires.push(["fb.Q", "k.B", { via: [[455, 141], [455, 262], [92, 262], [92, kB]] }]);
  texts.push({ x: 448, y: 30, s: "A", cls: "lb" }, { x: 463, y: 135, s: "B", cls: "lb" });
  const buses = [{ name: "clk", x: 315, y1: 34, y2: 240, label: "Clk", lx: 315, ly: 280 }];
  wires.push(["bus:clk", "fa.clk"], ["bus:clk", "fb.clk"]);
  svg.replaceChildren();
  drawCircuit(svg, { w: 560, h: 290, blocks, lines, wires, terms, texts, buses });
}

/* ---------- Gösterim bileşeni ---------- */
let fsmSay = 0;
function setupFsm(host) {
  keepTouch(host);
  host.classList.add("fsm");
  host.addEventListener("keydown", e => { if (e.target.closest("button") && (e.key === " " || e.key === "Enter")) e.stopPropagation(); });
  const ADIM = ["Durum diyagramı", "Durum indirgeme", "İndirgenmiş makine", "Durum ataması", "Haritalar", "Devre", "Doğrulama"];
  let M, R, tip = "D", atama = "enucuz", adim = 0, cache = {}, gor = 0;
  let A = {}, durum = [], ilerleme = 0, cozumAcik = false, dizi = [];   // öğrenci cevapları, adım durumları
  const ust = el("div", "wz-top"), ac = el("div", "wz-desc");
  const bar = el("div", "km-bar");
  const bYeni = el("button", "btn", "Yeni makine"), bGeri = el("button", "btn", "← Önceki"), bIleri = el("button", "btn primary", "Sonraki adım →");
  [bYeni, bGeri, bIleri].forEach(b => b.type = "button");
  bar.append(bGeri, bIleri, bYeni);
  ust.append(ac, bar);
  const seritler = el("ol", "steps"), yardim = el("p", "km-help wz-help"), govde = el("div", "wz-body fsm-govde");
  const kbar = el("div", "km-bar fsm-kbar"), msg = el("p", "msg");
  msg.setAttribute("aria-live", "polite");
  host.append(ust, seritler, yardim, govde, kbar);

  const ad = s => FSM_HARF[s];
  const atamalar = () => (cache[tip] = cache[tip] || fsmAtamalar(R, tip));
  const secili = () => atamalar()[atama];

  function yeni() {
    do { M = fsmUret(); } while (!M || M.N <= 4 || new Set(M.adim[M.adim.length - 1]).size >= M.N);   // en az bir eşdeğer durum şart
    R = fsmIndirge(M); cache = {}; adim = 0; gor = 0;
    A = {}; durum = []; ilerleme = 0; cozumAcik = false;
    dizi = range(6).map(() => rnd(2));
    ciz();
  }
  function tabloMakine(names, next, out, vurgu) {
    const t = el("table", "ard-t");
    const g = (s, n, c) => { const th = el("th", "grp " + (c || ""), s); th.colSpan = n; return th; };
    const h1 = el("tr"); h1.append(g("", 1), g("Sonraki durum", 2, "sep"), g("Çıkış y", 2, "sep"));
    const h2 = el("tr"); h2.append(el("th", null, "Şimdiki"), el("th", "sep", "x = 0"), el("th", null, "x = 1"), el("th", "sep", "x = 0"), el("th", null, "x = 1"));
    t.append(h1, h2);
    next.forEach((r, s) => {
      const tr = el("tr");
      if (vurgu && vurgu(s)) tr.classList.add("now");
      tr.append(el("td", null, names[s]), el("td", "sep", names[r[0]]), el("td", null, names[r[1]]), el("td", "sep", out[s][0]), el("td", null, out[s][1]));
      t.append(tr);
    });
    return t;
  }
  function diyagram(names, next, out) {
    const svg = sv("svg", { class: "ard-d", role: "img", "aria-label": "Durum diyagramı" });
    const edges = [];
    next.forEach((r, s) => [0, 1].forEach(x => edges.push({ from: s, to: r[x], label: `${x}/${out[s][x]}` })));
    // durumlar geniş bir elips üzerinde: köşegenler ayrılır, etiketler sıkışmaz
    // kenar boşluğu, dışa doğru çizilen döngüler ve etiketleri sığsın diye ~85 birim
    const n = names.length, w = 660, h = n > 4 ? 450 : 390, pos = {};
    names.forEach((_, i) => { const a = (-90 + 360 * i / n) * Math.PI / 180; pos[i] = [w / 2 + (w / 2 - 92) * Math.cos(a), h / 2 + (h / 2 - 86) * Math.sin(a)]; });
    drawStateDiagram(svg, { states: names.map((nm, i) => ({ id: i, label: nm })), edges, start: 0, ayri: true, w, h, pos });
    return svg;
  }
  function seg(liste, aktif, sec) {
    const s = el("div", "seg chips");
    liste.forEach(([k, t]) => { const b = el("button", null, t); b.type = "button"; b.setAttribute("aria-pressed", k === aktif ? "true" : "false"); b.addEventListener("click", () => sec(k)); s.append(b); });
    return s;
  }
  function denklemler(c) {
    const kutu = el("div", "ard-col");
    [...c.sut.map(s => s.ad), "y"].forEach(k => { const e = el("div", "ard-eq"); tex(e, fsmAdTex(k) + " = " + fsmIfade(c.denk[k].cover)); kutu.append(e); });
    return kutu;
  }

  /* ---------- Durum ataması ekranının kenar sütunları (soru ve çözümde ortak) ---------- */
  function ffSutunu(karsilastir) {
    const col = el("div", "ard-col fsm-dar");
    col.append(el("p", "not", "Flip-flop türü:"), seg([["D", "D"], ["JK", "JK"], ["T", "T"], ["SR", "SR"]], tip, k => tipSec(k)));
    const t = el("table", "ard-t");
    const h = el("tr"); h.append(el("th", null, "Q(t)"), el("th", null, "Q(t+1)"), ...FF_IN[tip].map((i, j) => el("th", j ? null : "sep", i))); t.append(h);
    range(4).forEach(rw => { const e = ffExcite(tip, rw >> 1, rw & 1), tr = el("tr"); tr.append(el("td", null, rw >> 1), el("td", null, rw & 1), ...FF_IN[tip].map((i, j) => el("td", j ? null : "sep", e[i]))); t.append(tr); });
    col.append(el("p", "not", `${tip} uyarma tablosu:`), t);
    if (karsilastir) {
      const k = el("table", "ard-t");
      const kh = el("tr"); kh.append(el("th", null, "Tür"), el("th", "sep", "Literal"), el("th", null, "(en ucuz)")); k.append(kh);
      const tum = ["D", "JK", "T", "SR"].map(tt => [tt, cache[tt] = cache[tt] || fsmAtamalar(R, tt)]);
      const enAz = Math.min(...tum.map(([, a]) => a.enucuz.c.lits));
      tum.forEach(([tt, a]) => { const tr = el("tr"); if (tt === tip) tr.classList.add("now"); tr.append(el("td", null, tt), el("td", "sep", a[atama].c.lits), el("td", a.enucuz.c.lits === enAz ? "okc" : null, a.enucuz.c.lits)); k.append(tr); });
      col.append(el("p", "not", "Maliyet (bu atamayla / en ucuz atamayla):"), k);
    }
    return col;
  }
  function atamaSutunu(karsilastir) {
    const col = el("div", "ard-col fsm-dar");
    const kod = secili().kod;
    col.append(el("p", "not", "Durum ataması:"), seg([["ikili", "İkili"], ["gray", "Gray"], ["enucuz", "En ucuz"]], atama, k => atamaSec(k)));
    const kk = s => `${R.ad[s]} (${bstr(kod[s], 2)})`;
    const t = el("table", "ard-t");
    const g = (x, n, c) => { const th = el("th", "grp " + (c || ""), x); th.colSpan = n; return th; };
    const h1 = el("tr"); h1.append(g("", 2), g("Sonraki durum", 2, "sep"), g("y", 2, "sep"));
    const h2 = el("tr"); h2.append(el("th", null, "Durum"), el("th", null, "AB"), el("th", "sep", "x = 0"), el("th", null, "x = 1"), el("th", "sep", "x = 0"), el("th", null, "x = 1"));
    t.append(h1, h2);
    R.ad.forEach((n, st) => { const tr = el("tr"); tr.append(el("td", null, n), el("td", null, bstr(kod[st], 2)), el("td", "sep", kk(R.next[st][0])), el("td", null, kk(R.next[st][1])), el("td", "sep", R.out[st][0]), el("td", null, R.out[st][1])); t.append(tr); });
    col.append(el("p", "not", "İndirgenmiş tablo, kodlarıyla:"), t);
    if (karsilastir) { const at = atamalar(); col.append(el("p", "not", `${tip} ile toplam literal: ikili ${at.ikili.c.lits}, Gray ${at.gray.c.lits}, en ucuz ${at.enucuz.c.lits} (24 atamanın hepsi denendi).`)); }
    return col;
  }
  function kodluTablo(doldur) {
    const c = secili().c;
    const e = el("table", "ard-t fsm-kodlu");
    const eh = el("tr"); eh.append(el("th", null, "Durum"), el("th", "sep", "A"), el("th", null, "B"), el("th", null, "x"), el("th", "sep", "A(t+1)"), el("th", null, "B(t+1)"), ...c.sut.map((x, j) => thSub(j ? null : "sep", x.ad)), el("th", "sep", "y")); e.append(eh);
    c.satir.forEach(z => {
      const tr = el("tr");
      tr.append(el("td", null, z.x ? "" : R.ad[z.s]), el("td", "sep", z.code >> 1), el("td", null, z.code & 1), el("td", null, z.x));
      if (doldur) {
        tr.append(hucre(el("td", "sep"), ["0", "1"], `5${z.m}A`), hucre(el("td"), ["0", "1"], `5${z.m}B`));
        c.sut.forEach((x, j) => tr.append(hucre(el("td", j ? null : "sep"), ["0", "1", "X"], `5${z.m}${x.ad}`)));
        tr.append(hucre(el("td", "sep"), ["0", "1"], `5${z.m}y`));
      } else {
        tr.append(el("td", "sep", z.n >> 1), el("td", null, z.n & 1), ...c.sut.map((x, j) => el("td", j ? null : "sep", z.gir[x.ad])), el("td", "sep", z.y));
      }
      e.append(tr);
    });
    return e;
  }

  const CIZ = [
    // 1. durum diyagramı
    b => {
      yardim.innerHTML = `Rastgele üretilmiş bir Mealy makinesi: ${M.N} durum (a–${ad(M.N - 1)}), giriş x, çıkış y; oklarda x/y. Bu hâliyle ⌈log₂ ${M.N}⌉ = 3 flip-flop gerekirdi. Bu makinede <b>en az bir gereksiz (eşdeğer) durum</b> var; ilk iş onları bulmak.`;
      const r = el("div", "ard-row");
      const d = diyagram(range(M.N).map(ad), M.next, M.out); d.style.flex = "1 1 30em";
      r.append(tabloMakine(range(M.N).map(ad), M.next, M.out), d);
      b.append(r);
    },
    // 2. durum indirgeme
    b => {
      yardim.innerHTML = "İki durum <b>eşdeğer</b>dir: her giriş için aynı çıkışı verirler ve sonraki durumları da eşdeğerdir. Önce çıkışlara göre gruplanır, sonra her grup, sonraki durumların düştüğü gruplara göre bölünür; gruplar değişmeyince durulur.";
      const sol = el("div", "ard-col");
      const adla = (cls, s) => "G" + subd(cls[s] + 1);
      M.adim.forEach((cls, k) => {
        const g = fsmGruplar(cls);
        const neden = k === 0 ? "çıkışlara (x = 0, x = 1) göre" : `sonraki durumların P${subd(k - 1)} gruplarına göre`;
        if (k > 0) {
          const once = M.adim[k - 1];
          const d = el("p", "fsm-neden");
          d.textContent = "Sonraki durumların grupları (x = 0, x = 1):  " + range(M.N).map(s => `${ad(s)} → (${adla(once, M.next[s][0])}, ${adla(once, M.next[s][1])})`).join("   ");
          sol.append(d);
        }
        const p = el("p", "fsm-bolum");
        p.append(el("b", null, `P${subd(k)} (${neden}): `), document.createTextNode(g.map((s, i) => "G" + subd(i + 1) + " = {" + s.map(ad).join(", ") + "}").join("   ")));
        sol.append(p);
      });
      sol.append(el("p", "fsm-sonuc", "Gruplar artık bölünmüyor: aynı gruptaki durumlar eşdeğerdir."));
      const r = el("div", "ard-row"); r.append(sol, tabloMakine(range(M.N).map(ad), M.next, M.out));
      b.append(r);
    },
    // 3. indirgenmiş makine
    b => {
      const es = R.gruplar.filter(g => g.length > 1).map(g => g.slice(1).map(s => `${ad(s)} ≡ ${ad(g[0])}`).join(", ")).join(";  ");
      yardim.innerHTML = `Eşdeğer durumlar: <b>${es}</b>. Her grupta alfabede ilk gelen durum kalır; silinen durumlara giden oklar ona yönlendirilir. ${M.N} durum → 4 durum, yani 2 flip-flop.`;
      const d = diyagram(R.ad, R.next, R.out); d.style.flex = "1 1 30em";
      const r = el("div", "ard-row"); r.append(tabloMakine(R.ad, R.next, R.out), d);
      b.append(r);
    },
    // 4. durum ataması (flip-flop seçimi kenarda)
    b => {
      yardim.innerHTML = `Sonraki durumun kodu ortadaki tablodan okunur; her bitin Q(t) → Q(t+1) geçişi soldaki uyarma tablosuyla flip-flop girişine çevrilir. Kenardaki sayılar, türlerin ve atamaların literal maliyetini karşılaştırır.`;
      const r = el("div", "ard-row fsm-uclu");
      r.append(ffSutunu(true), atamaSutunu(true), kodluTablo(false));
      b.append(r);
    },
    // 5. haritalar
    b => {
      const c = secili().c;
      yardim.innerHTML = `Her flip-flop girişi ve y çıkışı A, B, x'in fonksiyonudur; X'ler önemsiz terimdir. Haritalar en sade çarpımlar toplamını verir (${tip}, ${{ ikili: "ikili", gray: "Gray", enucuz: "en ucuz" }[atama]} atama).`;
      const F = { vars: FSM_V, outs: [...c.sut.map(s => s.ad), "y"].map(k => ({ name: k, on: c.denk[k].on, dc: c.denk[k].dc })) };
      const box = el("div", "haritalar"), grid = el("div", "h-grid");
      F.outs.forEach((_, oi) => grid.append(solvedMap(F, oi, "sop")));
      grid.querySelectorAll(".h-t").forEach(e => { e.innerHTML = subHtml(e.textContent); });
      box.append(grid);
      b.append(box);
    },
    // 6. devre
    b => {
      const c = secili().c;
      yardim.innerHTML = "Devre: kombinasyonel lojik, şimdiki durum (A, B) ve x'ten flip-flop girişlerini ve y'yi üretir; flip-flopların çıkışları geri beslenir. Bir denklemin kapı devresini görmek için düğmesine basın.";
      const r = el("div", "ard-row");
      const sol = el("div", "ard-col");
      sol.append(denklemler(c));
      const blok = sv("svg", { class: "devre", role: "img", "aria-label": "Blok şema" });
      fsmBlok(blok, tip);
      sol.append(blok);
      const sag = el("div", "ard-col");
      const adlar = [...c.sut.map(s => s.ad), "y"];
      gor = Math.min(gor, adlar.length - 1);
      sag.append(seg(adlar.map((a, i) => [i, a.replace("_", "")]), gor, k => { gor = k; ciz(); }));
      const k = adlar[gor], cov = c.denk[k].cover;
      if (!cov.length || cov.some(q => !q.mask)) {
        sag.append(el("p", "not", `${k.replace("_", "")} = ${cov.length ? "1" : "0"}: sabit, kapı gerekmez.`));
      } else {
        const F = { vars: FSM_V, outs: [{ name: fsmAdTex(k), on: c.denk[k].on, dc: c.denk[k].dc }] };
        const g = genCircuit(F, 0, "andor");
        const svg = sv("svg", { class: "devre", role: "img", "aria-label": k + " devresi" });
        drawCircuit(svg, g.spec);
        const f = el("div", "km-func"); tex(f, g.formula);
        sag.append(f, svg, el("p", "not", `${g.gates} kapı.`));
      }
      blok.style.flex = "1 1 20em";
      r.append(sol, sag);
      b.append(r);
    },
    // 7. doğrulama
    b => {
      const c = secili().c, kod = secili().kod;
      const tersi = {}; kod.forEach((cd, i) => tersi[cd] = i);
      const devreSonraki = (code, x) => {
        const m = code * 2 + x;
        return ["A", "B"].reduce((a, f, fi) => {
          const iv = {}; FF_IN[tip].forEach(i => iv[i] = fsmDeger(c.denk[i + "_" + f].cover, m));
          return a * 2 + ffNext(tip, iv, bitAt(code, 2, fi));
        }, 0);
      };
      let uyum = 0;
      for (let code = 0; code < 4; code++) for (let x = 0; x < 2; x++) {
        const s = tersi[code];
        if (devreSonraki(code, x) === kod[R.next[s][x]] && fsmDeger(c.denk.y.cover, code * 2 + x) === R.out[s][x]) uyum++;
      }
      yardim.innerHTML = `Devreyi saatle çalıştırıp indirgenmiş makineyle karşılaştırın. Devrenin denklemlerden hesaplanan davranışı, tablonun 8 satırından <b>${uyum}</b>'inde makineyle aynı${uyum === 8 ? " ✓" : ""}.`;
      const id = "fsm_dyn_" + (++fsmSay);
      ARD_SIMS[id] = {
        in: ["x"], state: ["A", "B"], out: ["y"], init: { A: kod[0] >> 1, B: kod[0] & 1 },
        names: code => R.ad[tersi[code]] + " (" + bstr(code, 2) + ")",
        next: (v, s) => { const n = devreSonraki(s.A * 2 + s.B, v.x); return { A: n >> 1, B: n & 1 }; },
        outf: (v, s) => ({ y: fsmDeger(c.denk.y.cover, (s.A * 2 + s.B) * 2 + v.x) }),
        note: (v, s) => `Şimdiki durum ${R.ad[tersi[s.A * 2 + s.B]]} (AB = ${s.A}${s.B}), x = ${v.x}.`
      };
      ARD_SIMS[id].diagram = () => {
        const d = simDiagram(ARD_SIMS[id]);
        d.states.forEach(st => { st.label = R.ad[tersi[st.id]]; st.out = bstr(st.id, 2); });
        d.ayri = true;
        return d;
      };
      const r = el("div", "ard-row");
      const panel = el("div", "ard-sim"); panel.dataset.sim = id;
      const svg = sv("svg", { class: "ard-durum", "data-sim": id });
      svg.style.flex = "1 1 20em";
      r.append(panel, svg);
      const yol = fsmDiziIzle(R, dizi);
      const dt = el("table", "ard-t");
      const dh = el("tr"); dh.append(el("th", null, "Kenar"), el("th", "sep", "x"), el("th", null, "Şimdiki"), el("th", null, "y"), el("th", null, "Sonraki")); dt.append(dh);
      yol.forEach((z, k) => { const tr = el("tr"); tr.append(el("td", null, k + 1), el("td", "sep", z.x), el("td", null, R.ad[z.s]), el("td", null, z.y), el("td", null, R.ad[z.n])); dt.append(tr); });
      const sag = el("div", "ard-col"); sag.append(el("p", "not", `Giriş dizisi x = ${dizi.join(" ")} için doğru cevap:`), dt);
      r.append(sag);
      b.append(r);
      setupClocked(panel);
      setupSimDiagram(svg);
    }
  ];

  /* ---------- Öğrenci soruları: her adımda önce kendisi çözer ---------- */
  const tumAd = () => range(M.N).map(ad);
  const hucre = (td, vals, key) => { td.dataset.k = key; cycleCell(td, vals, () => A[key], v => { A[key] = v; }); return td; };
  const isaretle = (key, ok) => { const td = govde.querySelector(`[data-k="${key}"]`); if (td) td.classList.toggle("bad", !ok); return ok; };
  const say = list => list.filter(ok => !ok).length;
  function sifirla() {
    Object.keys(A).forEach(x => { if (/^([568]|k6)/.test(x)) delete A[x]; });
    durum.length = Math.min(durum.length, 3); ilerleme = Math.min(ilerleme, 3);
    msg.textContent = ""; msg.className = "msg"; ciz();
  }
  function tipSec(k) { if (k !== tip) { tip = k; sifirla(); } }
  function atamaSec(k) { if (k !== atama) { atama = k; sifirla(); } }
  const SORU = [
    { // 1. diyagramdan tablo
      yard: () => `Diyagramdaki ${M.N} durumlu Mealy makinesinin durum tablosunu doldurun (oklarda x/y). Sonraki durum hücresine tıklayınca harf, çıkış hücresine tıklayınca 0/1 değişir.`,
      ciz(b) {
        const t = el("table", "ard-t");
        const g = (x, n, c) => { const th = el("th", "grp " + (c || ""), x); th.colSpan = n; return th; };
        const h1 = el("tr"); h1.append(g("", 1), g("Sonraki durum", 2, "sep"), g("Çıkış y", 2, "sep"));
        const h2 = el("tr"); h2.append(el("th", null, "Şimdiki"), el("th", "sep", "x = 0"), el("th", null, "x = 1"), el("th", "sep", "x = 0"), el("th", null, "x = 1"));
        t.append(h1, h2);
        range(M.N).forEach(st => {
          const tr = el("tr"); tr.append(el("td", null, ad(st)));
          [0, 1].forEach(x => tr.append(hucre(el("td", x ? null : "sep"), tumAd(), `1n${st}${x}`)));
          [0, 1].forEach(x => tr.append(hucre(el("td", x ? null : "sep"), ["0", "1"], `1y${st}${x}`)));
          t.append(tr);
        });
        const d = diyagram(tumAd(), M.next, M.out); d.style.flex = "1 1 30em";
        const r = el("div", "ard-row"); r.append(t, d); b.append(r);
      },
      kontrol() {
        const n = say(range(M.N).flatMap(st => [0, 1].flatMap(x => [isaretle(`1n${st}${x}`, A[`1n${st}${x}`] === ad(M.next[st][x])), isaretle(`1y${st}${x}`, A[`1y${st}${x}`] === String(M.out[st][x]))])));
        return n ? { ok: false, msg: `${n} hücre yanlış ya da boş. Bir durumdan çıkan iki oka bakın: okun ucu sonraki durum, etiketin sağı (/'dan sonra) çıkış.` } : { ok: true, msg: "Doğru, tablo diyagramla aynı." };
      }
    },
    { // 2. eşdeğer durumlar
      yard: () => "Eşdeğer durumları bulun: her duruma bir grup verin (G1, G2, …). Eşdeğer durumlar aynı grupta, diğerleri farklı gruplarda olmalı; grup numaraları önemli değil. İpucu: önce çıkışları aynı olanları gruplayın, sonra sonraki durumları farklı gruplara düşenleri ayırın.",
      ciz(b) {
        const t = tabloMakine(tumAd(), M.next, M.out);
        t.querySelector("tr").append(el("th", "grp sep", ""));
        t.querySelectorAll("tr")[1].append(el("th", "sep", "Grup"));
        [...t.querySelectorAll("tr")].slice(2).forEach((tr, st) => tr.append(hucre(el("td", "sep"), range(M.N).map(i => "G" + (i + 1)), `2g${st}`)));
        const d = diyagram(tumAd(), M.next, M.out); d.style.flex = "1 1 28em";
        const r = el("div", "ard-row"); r.append(t, d); b.append(r);
      },
      kontrol() {
        const cls = M.adim[M.adim.length - 1];
        if (range(M.N).some(st => !A[`2g${st}`])) return { ok: false, msg: "Her duruma bir grup verin." };
        const yanlis = new Set();
        range(M.N).forEach(p => range(M.N).forEach(q => { if (p < q && (A[`2g${p}`] === A[`2g${q}`]) !== (cls[p] === cls[q])) { yanlis.add(p); yanlis.add(q); } }));
        range(M.N).forEach(st => isaretle(`2g${st}`, !yanlis.has(st)));
        return yanlis.size ? { ok: false, msg: `Gruplama doğru değil (kırmızı durumlar). Aynı gruptaki iki durumun hem çıkışları hem de sonraki durumlarının grupları aynı olmalı.` }
          : { ok: true, msg: "Doğru: eşdeğer durumlar bunlar." };
      }
    },
    { // 3. indirgenmiş tablo
      yard: () => `Her grupta alfabede ilk gelen durum kalır: ${R.ad.join(", ")}. Silinen durumlara giden okları gruptaki kalan duruma yönlendirerek indirgenmiş tabloyu doldurun.`,
      ciz(b) {
        const t = tabloMakine(R.ad, R.next, R.out);
        [...t.querySelectorAll("tr")].slice(2).forEach((tr, st) => {
          const td = [...tr.children];
          [0, 1].forEach(x => { const c = td[1 + x]; c.textContent = ""; hucre(c, R.ad, `3n${st}${x}`); });
          [0, 1].forEach(x => { const c = td[3 + x]; c.textContent = ""; hucre(c, ["0", "1"], `3y${st}${x}`); });
        });
        const ozg = tabloMakine(tumAd(), M.next, M.out);
        const r = el("div", "ard-row");
        const s1 = el("div", "ard-col"); s1.append(el("p", "not", "Özgün tablo:"), ozg);
        const s2 = el("div", "ard-col"); s2.append(el("p", "not", "İndirgenmiş tablo (doldurun):"), t);
        r.append(s1, s2); b.append(r);
      },
      kontrol() {
        const n = say(range(4).flatMap(st => [0, 1].flatMap(x => [isaretle(`3n${st}${x}`, A[`3n${st}${x}`] === R.ad[R.next[st][x]]), isaretle(`3y${st}${x}`, A[`3y${st}${x}`] === String(R.out[st][x]))])));
        return n ? { ok: false, msg: `${n} hücre yanlış ya da boş. Silinen bir duruma giden ok, o durumun grubunda kalan harfe gider.` } : { ok: true, msg: `Doğru: ${M.N} durum → 4 durum, 2 flip-flop yeter.` };
      }
    },
    { // 4. durum ataması: flip-flop türü ve atama kenardan seçilir, kodlanmış tablo doldurulur
      yard: () => "Kenardan flip-flop türünü ve atamayı seçin (hepsi geçerli); uyarma tablosu ve sütunlar seçime göre değişir. Sonra kodlanmış tabloyu doldurun: sonraki durumun kodu (orta tablodan), flip-flop girişleri (soldaki uyarma tablosundan) ve y.",
      ciz(b) {
        const r = el("div", "ard-row fsm-uclu");
        r.append(ffSutunu(false), atamaSutunu(false), kodluTablo(true));
        b.append(r);
      },
      kontrol() {
        const c = secili().c;
        const n = say(c.satir.flatMap(z => [
          isaretle(`5${z.m}A`, A[`5${z.m}A`] === String(z.n >> 1)), isaretle(`5${z.m}B`, A[`5${z.m}B`] === String(z.n & 1)),
          ...c.sut.map(x => isaretle(`5${z.m}${x.ad}`, A[`5${z.m}${x.ad}`] === z.gir[x.ad])),
          isaretle(`5${z.m}y`, A[`5${z.m}y`] === String(z.y))]));
        return n ? { ok: false, msg: `${n} hücre yanlış ya da boş. Satırdaki durumun sonraki durumunu ve kodunu ortadaki tablodan okuyun; her bit için Q(t) → Q(t+1) geçişini soldaki uyarma tablosunda bulun.` }
          : { ok: true, msg: "Doğru, kodlanmış tablo tamam." };
      }
    },
    { // 5. haritalar
      yard: () => "Her flip-flop girişi ve y için haritayı doldurup gruplayın (haritanın kendi düğmeleriyle). Hepsi çözülünce aşağıdaki “Kontrol et” adımı tamamlar.",
      ciz(b) {
        const c = secili().c, adlar = [...c.sut.map(x => x.ad), "y"];
        if (A.k6 == null || A.k6 >= adlar.length) A.k6 = 0;
        const col = el("div", "ard-col");
        col.append(seg(adlar.map((k, i) => [i, k.replace("_", "") + (A["6" + k] ? " ✓" : "")]), A.k6, i => { A.k6 = i; ciz(); }));
        const k = adlar[A.k6];
        if (A["6" + k]) {
          // çözülmüş harita: gruplu hâliyle
          const F = { vars: FSM_V, outs: [{ name: k, on: c.denk[k].on, dc: c.denk[k].dc }] };
          const box = el("div", "haritalar"), grid = el("div", "h-grid"); grid.append(solvedMap(F, 0, "sop")); box.append(grid);
          grid.querySelectorAll(".h-t").forEach(e => { e.innerHTML = subHtml(e.textContent); });
          col.append(box, el("p", "not", "Bu harita çözüldü. Üstten bir sonrakini seçin."));
        } else {
          const d = el("div", "kmap");
          d.dataset.vars = "A,B,x"; d.dataset.minterms = c.denk[k].on.join(","); if (c.denk[k].dc.length) d.dataset.dontcares = c.denk[k].dc.join(",");
          col.append(d);
          setupKmap(d, { name: fsmAdTex(k), onSolved: () => {
            A["6" + k] = true;
            const sonraki = adlar.findIndex(x => !A["6" + x]);
            msg.textContent = sonraki < 0 ? "Bütün haritalar çözüldü; “Kontrol et” ile adımı tamamlayın." : `${k.replace("_", "")} tamam. Sıradaki: ${adlar[sonraki].replace("_", "")} (üstteki düğmeyle açın).`;
            msg.className = "msg ok";
            col.querySelector(".seg").replaceWith(seg(adlar.map((x, i) => [i, x.replace("_", "") + (A["6" + x] ? " ✓" : "")]), A.k6, i => { A.k6 = i; ciz(); }));
          } });
        }
        b.append(col);
      },
      kontrol() {
        const c = secili().c, kalan = [...c.sut.map(x => x.ad), "y"].filter(k => !A["6" + k]);
        return kalan.length ? { ok: false, msg: `${kalan.length} harita henüz çözülmedi (${kalan.map(k => k.replace("_", "")).join(", ")}). Her haritada önce “Haritayı kontrol et”, sonra grupları ekleyip “Çözümü kontrol et”.` }
          : { ok: true, msg: "Bütün haritalar çözüldü; denklemler hazır." };
      }
    },
    { bilgi: true },   // 6. devre: gösterim
    { // 7. doğrulama: giriş dizisini izleme
      yard: () => `Başlangıç durumu ${R.ad[0]}. Giriş dizisi x = ${dizi.join(" ")} uygulanırsa her saat kenarında şimdiki durum, y ve sonraki durum ne olur? (Mealy: y, kenardan önce, şimdiki durum ve x'ten hesaplanır.)`,
      ciz(b) {
        const t = el("table", "ard-t");
        const h = el("tr"); h.append(el("th", null, "Kenar"), el("th", "sep", "x"), el("th", null, "Şimdiki"), el("th", null, "y"), el("th", null, "Sonraki")); t.append(h);
        dizi.forEach((x, k) => {
          const tr = el("tr"); tr.append(el("td", null, k + 1), el("td", "sep", x));
          tr.append(hucre(el("td"), R.ad, `8s${k}`), hucre(el("td"), ["0", "1"], `8y${k}`), hucre(el("td"), R.ad, `8n${k}`));
          t.append(tr);
        });
        const d = diyagram(R.ad, R.next, R.out); d.style.flex = "1 1 26em";
        const r = el("div", "ard-row"); r.append(t, d); b.append(r);
      },
      kontrol() {
        const yol = fsmDiziIzle(R, dizi);
        const n = say(yol.flatMap((z, k) => [isaretle(`8s${k}`, A[`8s${k}`] === R.ad[z.s]), isaretle(`8y${k}`, A[`8y${k}`] === String(z.y)), isaretle(`8n${k}`, A[`8n${k}`] === R.ad[z.n])]));
        return n ? { ok: false, msg: `${n} hücre yanlış ya da boş. Her satırın sonraki durumu, bir alttaki satırın şimdiki durumudur.` } : { ok: true, msg: "Doğru! Çözümde devreyi saatle çalıştırıp aynı diziyi deneyebilirsiniz." };
      }
    }
  ];

  function ciz() {
    ac.replaceChildren(el("p", null, `${M.N} durumlu Mealy makinesi → ${tip} flip-floplu devre`));
    seritler.replaceChildren();
    ADIM.forEach((a, i) => {
      const tamam = durum[i] || SORU[i].bilgi && i < ilerleme;
      const li = el("li", (i === adim ? "now" : tamam ? "done" : "") + (i <= ilerleme ? " git" : ""));
      li.append(el("span", "n", durum[i] === "cozum" ? "👁" : tamam ? "✓" : i + 1), document.createTextNode(a));
      if (i <= ilerleme) {
        li.tabIndex = 0;
        li.addEventListener("click", () => { adim = i; cozumAcik = false; msg.textContent = ""; msg.className = "msg"; ciz(); });
        li.addEventListener("keydown", e => { if (e.key === "Enter") li.click(); });
      }
      seritler.append(li);
    });
    govde.replaceChildren(); kbar.replaceChildren();
    const msgEkle = () => kbar.append(msg);
    const S = SORU[adim];
    if (S.bilgi || cozumAcik) {
      CIZ[adim](govde);
      if (!S.bilgi) {
        const geri = el("button", "btn", "↺ Kendim çözeyim"); geri.type = "button";
        geri.addEventListener("click", () => { cozumAcik = false; msg.textContent = ""; msg.className = "msg"; ciz(); });
        kbar.append(geri);
      }
      msgEkle();
    } else {
      yardim.innerHTML = S.yard();
      S.ciz(govde);
      const k = el("button", "btn primary", "Kontrol et"), c = el("button", "link", "Adım adım çözümü göster");
      [k, c].forEach(x => x.type = "button");
      k.addEventListener("click", () => {
        const r = S.kontrol();
        msg.textContent = r.msg; msg.className = "msg " + (r.ok ? "ok" : "err");
        if (r.ok) { durum[adim] = durum[adim] || "dogru"; ilerleme = Math.max(ilerleme, adim + 1); guncelle(); }
      });
      c.addEventListener("click", () => { durum[adim] = durum[adim] || "cozum"; ilerleme = Math.max(ilerleme, adim + 1); cozumAcik = true; msg.textContent = ""; msg.className = "msg"; ciz(); });
      kbar.append(k, c);
      msgEkle();
    }
    guncelle();
    renderMath(host);
  }
  function guncelle() {
    const S = SORU[adim];
    if (S.bilgi) ilerleme = Math.max(ilerleme, adim + 1);
    bGeri.disabled = adim === 0;
    bIleri.disabled = adim === ADIM.length - 1 || !(S.bilgi || durum[adim]);
    seritler.querySelectorAll("li").forEach((li, i) => {
      if (i <= ilerleme && !li.classList.contains("git")) {
        li.classList.add("git"); li.tabIndex = 0;
        li.addEventListener("click", () => { adim = i; cozumAcik = false; msg.textContent = ""; msg.className = "msg"; ciz(); });
      }
      if (durum[i] && i !== adim) { li.classList.add("done"); li.querySelector(".n").textContent = durum[i] === "cozum" ? "👁" : "✓"; }
    });
  }
  bYeni.addEventListener("click", () => { msg.textContent = ""; msg.className = "msg"; yeni(); });
  bGeri.addEventListener("click", () => { if (adim) { adim--; cozumAcik = false; msg.textContent = ""; msg.className = "msg"; ciz(); } });
  bIleri.addEventListener("click", () => { if (adim < ADIM.length - 1) { adim++; cozumAcik = false; msg.textContent = ""; msg.className = "msg"; ciz(); } });
  yeni();
}

(() => {
  const st = document.createElement("style");
  st.textContent = `
  .fsm { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 0.5em; }
  .fsm .fsm-govde { flex: 1; min-height: 0; overflow: auto; }
  .fsm .fsm-bolum { margin: 0; font: 0.82em "Source Code Pro", Consolas, monospace; }
  .fsm .fsm-sonuc { margin: 0.3em 0; font-size: 0.85em; max-width: 46ch; color: var(--ok); }
  .fsm .steps { flex-wrap: wrap; row-gap: 0.4em; }
  .fsm .steps li.git { cursor: pointer; }
  .fsm svg.ard-d, .fsm svg.ard-durum { max-height: 46vh; }
  .fsm .wz-help { margin: 0; }
  .fsm > .msg { margin: 0; }
  .fsm svg.ard-d .lb.halo, .fsm svg.ard-durum .lb.halo { font-size: 14px; font-weight: 700; }
  .fsm svg.ard-d .lb, .fsm svg.ard-durum .lb { font-size: 16px; }
  .fsm svg.devre { max-height: 36vh; }
  .fsm .ard-eq { font-size: 0.86em; }
  .fsm .ard-row > .ard-col { flex: 1 1 18em; }
  .fsm .ard-col > .seg, .fsm .ard-col > table.ard-t { align-self: flex-start; }
  .fsm .fsm-kbar:empty { display: none; }
  .fsm .fsm-kbar { align-items: center; flex-wrap: nowrap; }
  .fsm .fsm-kbar .msg { flex: 1; max-width: none; font-size: 0.8em; padding: 0.35em 0.7em; }
  .fsm .fsm-kbar .btn { flex: none; }
  .fsm .ard-row > table.ard-t { align-self: flex-start; }
  .fsm .fsm-uclu { flex-wrap: nowrap; gap: 1.2em; }
  .fsm .fsm-uclu > .fsm-dar { flex: 0 1 auto; }
  .fsm .fsm-uclu table.ard-t { font-size: 0.82em; }
  .fsm .fsm-uclu .not { margin: 0; }
  .fsm .fsm-neden { margin: 0.1em 0 0.1em 1em; font: 0.78em "Source Code Pro", Consolas, monospace; color: var(--muted); }
  `;
  document.head.append(st);
})();

document.addEventListener("DOMContentLoaded", () => document.querySelectorAll(".ard-fsm").forEach(setupFsm));

