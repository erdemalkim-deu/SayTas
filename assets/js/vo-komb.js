/* 6–7. hafta — kombinasyonel devreler: ek örnekler ve alıştırmalar
   ders.js ve ardisil.js'ten SONRA yüklenir; ders.js'e dokunmaz.
     <svg class="devre" data-vk-devre="ad">     sabit devre çizimi (VK_DEVRE)
     <div class="vk-ifade" data-vk="ad">         VE–VEYA / VEDEĞİL / VEYADEĞİL görünümleri (setupView, FUNCS)
     <div class="vk-haritalar" data-vk="ad">     çözülmüş haritalar (setupMaps, FUNCS)
     <div class="sim" data-sim="vk_..."> / <table class="dt" data-sim="vk_...">   deneme paneli ve doğruluk tablosu
   Alıştırmalar: <div class="ard" data-tur="vo-toplama | vo-genislet"></div> */
"use strict";

/* ---------- Fonksiyonlar ---------- */
Object.assign(FUNCS, {
  vk_analiz2: { vars: ["A", "B", "C"], outs: [{ name: "F", on: [0, 1, 3, 4, 5] }] },
  vk_karsi2: { vars: ["A_1", "A_0", "B_1", "B_0"], outs: [
    { name: "G", on: [4, 8, 9, 12, 13, 14] }, { name: "E", on: [0, 5, 10, 15] }, { name: "L", on: [1, 2, 3, 6, 7, 11] }] },
  vk_seg_a: { vars: ["A", "B", "C", "D"], outs: [{ name: "a", on: [0, 2, 3, 5, 6, 7, 8, 9], dc: [10, 11, 12, 13, 14, 15] }] },
  vk_cikarici: { vars: ["x", "y", "z"], outs: [{ name: "D", on: [1, 2, 4, 7] }, { name: "B", on: [1, 2, 3, 7] }] },
  vk_mux16: { vars: ["A", "B", "C", "D"], outs: [{ name: "F", on: [2, 3, 5, 6, 8, 9, 14, 15] }] }
});

/* ---------- Deneme panelleri ---------- */
const VK_D16 = [...Array(16).keys()].map(k => "D" + k);
Object.assign(SIMS, {
  vk_analiz2: { in: ["A", "B", "C"], out: ["T1", "T2", "T3", "F"],
    f: v => { const T1 = 1 - (v.A & v.B), T2 = 1 - (v.B | v.C), T3 = T1 & v.C; return { T1, T2, T3, F: T3 | T2 }; },
    note: v => "minterm " + (4 * v.A + 2 * v.B + v.C) + "; sadeleştirilmiş biçim F = B' + A'C" },
  vk_cikarici: { in: ["x", "y", "z"], out: ["B", "D"],
    f: v => { const r = v.x - v.y - v.z; return { D: r & 1, B: r < 0 ? 1 : 0 }; },
    note: v => { const r = v.x - v.y - v.z; return `${v.x} − ${v.y} − ${v.z} = ${r}` + (r < 0 ? ` → ödünç 1, fark ${r + 2}` : ""); }, init: { y: 1 } },
  vk_karsi2: { in: [{ name: "A", bits: ["A1", "A0"], dec: 1 }, { name: "B", bits: ["B1", "B0"], dec: 1 }], out: ["G", "E", "L"],
    f: v => { const a = 2 * v.A1 + v.A0, b = 2 * v.B1 + v.B0; return { G: +(a > b), E: +(a === b), L: +(a < b) }; },
    init: { A1: 1, B0: 1 } },
  vk_dec416: { in: ["w", "x", "y", "z"], out: [{ name: "D", label: "D₀…D₁₅", bits: VK_D16, idx: 1 }],
    f: v => { const n = 8 * v.w + 4 * v.x + 2 * v.y + v.z, o = {}; VK_D16.forEach((d, k) => o[d] = k === n ? 1 : 0); return o; },
    note: v => { const n = 8 * v.w + 4 * v.x + 2 * v.y + v.z; return `w = ${v.w}: ${v.w ? "alttaki" : "üstteki"} 3×8 etkin; onun ${n & 7}. çıkışı = D${n}`; }, init: { w: 1, y: 1, z: 1 } },
  vk_demux: { in: ["E", "A", "B"], out: [{ name: "D", label: "D₀…D₃", bits: ["D0", "D1", "D2", "D3"], idx: 1 }],
    f: v => { const n = 2 * v.A + v.B, o = {}; [0, 1, 2, 3].forEach(k => o["D" + k] = k === n ? v.E : 0); return o; },
    note: v => `Veri (E) = ${v.E}, seçme AB = ${v.A}${v.B}: veri D${2 * v.A + v.B} çıkışına gider; diğerleri 0.`, init: { E: 1, A: 1 } },
  vk_kod83: { in: [{ name: "D", label: "D₇…D₀", bits: ["D7", "D6", "D5", "D4", "D3", "D2", "D1", "D0"] }], out: ["x", "y", "z"],
    f: v => ({ x: v.D4 | v.D5 | v.D6 | v.D7, y: v.D2 | v.D3 | v.D6 | v.D7, z: v.D1 | v.D3 | v.D5 | v.D7 }),
    note: v => { const k = [0, 1, 2, 3, 4, 5, 6, 7].filter(i => v["D" + i]);
      return k.length === 1 ? `Tek giriş D${k[0]}: çıkış ${k[0].toString(2).padStart(3, "0")}` : k.length ? `${k.length} giriş birden 1: çıkış anlamsız (öncelikli kodlayıcı gerekir)` : "Hiç giriş yok: çıkış 000, D0 ile karışır"; },
    init: { D5: 1 } },
  vk_mux8: { in: [{ name: "S", label: "S₂S₁S₀", bits: ["S2", "S1", "S0"] }, { name: "I", label: "I₀…I₇", bits: ["I0", "I1", "I2", "I3", "I4", "I5", "I6", "I7"], idx: 1 }], out: ["Ya", "Yb", "Y"],
    f: v => { const k = 2 * v.S1 + v.S0, Ya = v["I" + k], Yb = v["I" + (4 + k)]; return { Ya, Yb, Y: v.S2 ? Yb : Ya }; },
    note: v => { const k = 2 * v.S1 + v.S0; return `S₁S₀ = ${v.S1}${v.S0}: üstteki 4×1 I${k}'yı, alttaki I${4 + k}'yı seçer; S₂ = ${v.S2} ile 2×1 ${v.S2 ? "alttakini" : "üsttekini"} geçirir → Y = I${4 * v.S2 + k}`; },
    init: { S2: 1, S1: 1, I6: 1 } },
  vk_ucdurum: { in: ["A", "B", "S"], out: ["Y"],
    f: v => ({ Y: v.S ? v.B : v.A }),
    note: v => v.S ? "S = 1: B'nin tamponu etkin, A'nınki yüksek empedansta (Z); hat B'yi taşır." : "S = 0: A'nın tamponu etkin, B'ninki yüksek empedansta (Z); hat A'yı taşır." }
});

/* ---------- Sabit devre çizimleri ---------- */
const VK_DEVRE = {
  analiz2: {
    w: 470, h: 235,
    buses: [{ name: "A", x: 30, y1: 18, y2: 225 }, { name: "B", x: 55, y1: 18, y2: 225 }, { name: "C", x: 80, y1: 18, y2: 225 }],
    gates: [
      { id: "g1", t: "nand", x: 140, y: 28, label: "T_1" },
      { id: "g2", t: "nor", x: 140, y: 168, label: "T_2" },
      { id: "g3", t: "and", x: 250, y: 58, label: "T_3" },
      { id: "g4", t: "or", x: 350, y: 112 }
    ],
    terms: [{ id: "F", x: 440, y: 132, s: "F", dx: 12 }],
    wires: [
      ["bus:A", "g1.i0"], ["bus:B", "g1.i1"], ["bus:B", "g2.i0"], ["bus:C", "g2.i1"],
      ["g1.o", "g3.i0", { mx: 222 }], ["bus:C", "g3.i1"],
      ["g3.o", "g4.i0", { mx: 322 }], ["g2.o", "g4.i1", { mx: 322 }], ["g4.o", "F"]
    ]
  }
};
document.querySelectorAll("svg.devre[data-vk-devre]").forEach(s => { const sp = VK_DEVRE[s.dataset.vkDevre]; if (sp) drawCircuit(s, sp); });
document.querySelectorAll(".vk-ifade[data-vk]").forEach(h => { h.dataset.ifade = h.dataset.vk; setupView(h); });
document.querySelectorAll(".vk-haritalar[data-vk]").forEach(h => { h.dataset.ifade = h.dataset.vk; setupMaps(h); });
document.querySelectorAll("table.dt[data-sim^='vk_']").forEach(setupTable);
document.querySelectorAll(".sim[data-sim^='vk_']").forEach(setupSim);

/* ---------- küçük yardımcılar ---------- */
function vkNum(inp, ok) { inp.classList.toggle("bad", !ok); inp.classList.toggle("okc", ok); return ok; }
function vkSec(list, get, set) {
  const box = el("div", "seg chips");
  list.forEach(([k, t]) => {
    const b = el("button", null, t); b.type = "button";
    b.setAttribute("aria-pressed", get() === k ? "true" : "false");
    b.addEventListener("click", () => { set(k); box.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b ? "true" : "false")); });
    box.append(b);
  });
  return box;
}
const vkSg4 = v => (v & 8 ? v - 16 : v);

/* ---------- Alıştırma: 4 bitlik toplayıcı-çıkarıcı ---------- */
ARD_TUR["vo-toplama"] = host => {
  setupWizard(host, () => {
    const M = rnd(2), A = rnd(16), B = rnd(16), Bx = M ? (~B) & 15 : B;
    const C = [M], S = [];
    for (let i = 0; i < 4; i++) { const t = ((A >> i) & 1) + ((Bx >> i) & 1) + C[i]; S[i] = t & 1; C[i + 1] = t >> 1; }
    const Sv = S.reduce((a, b, i) => a | (b << i), 0);
    const P = { M, A, B, Bx, C, S, Sv, V: C[4] ^ C[3], a: {} };
    P.describe = d => d.append(el("p", null, `4 bitlik toplayıcı-çıkarıcı, M = ${M}: ${bstr(A, 4)} ${M ? "−" : "+"} ${bstr(B, 4)}. ${M ? "Çıkarmada B'nin bitleri XOR'larla tümlenir ve C₀ = 1 olur." : "Toplamada B olduğu gibi girer ve C₀ = 0."}`));
    return P;
  }, [
    { name: "Elde ve toplam",
      help: P => "Sağdan sola, her bit için A + B (çıkarmada tümlenmiş B) + gelen elde. Elde satırına bir sonraki basamağa giden eldeyi, S satırına toplam bitini yazın (hücreye tıklayın).",
      render(body, P) {
        const t = el("table", "ard-t");
        const hr = el("tr"); hr.append(el("th", null, ""), el("th", null, "bit 3"), el("th", null, "bit 2"), el("th", null, "bit 1"), el("th", null, "bit 0")); t.append(hr);
        const satir = (ad, f) => { const tr = el("tr"); tr.append(el("th", null, ad)); [3, 2, 1, 0].forEach(i => tr.append(f(i))); t.append(tr); };
        satir("Gelen elde Cᵢ", i => i === 0 ? el("td", "dim", P.C[0]) : (() => { const td = el("td"); td.dataset.k = "c" + i; cycleCell(td, ["0", "1"], () => P.a["c" + i], x => P.a["c" + i] = x); return td; })());
        satir("A", i => el("td", null, (P.A >> i) & 1));
        satir(P.M ? "B' (tümlenmiş)" : "B", i => el("td", null, (P.Bx >> i) & 1));
        satir("S", i => { const td = el("td"); td.dataset.k = "s" + i; cycleCell(td, ["0", "1"], () => P.a["s" + i], x => P.a["s" + i] = x); return td; });
        const tr = el("tr"); tr.append(el("th", null, "Çıkan elde C₄"));
        const td = el("td"); td.dataset.k = "c4"; cycleCell(td, ["0", "1"], () => P.a.c4, x => P.a.c4 = x); tr.append(td); t.append(tr);
        body.append(t); P.t = t;
      },
      check(P) {
        let w = 0;
        const mark = (k, ok) => { P.t.querySelector(`td[data-k="${k}"]`).classList.toggle("bad", !ok); if (!ok) w++; };
        [1, 2, 3].forEach(i => mark("c" + i, P.a["c" + i] === String(P.C[i])));
        [0, 1, 2, 3].forEach(i => mark("s" + i, P.a["s" + i] === String(P.S[i])));
        mark("c4", P.a.c4 === String(P.C[4]));
        return w ? { ok: false, msg: `${w} hücre yanlış. Her basamakta üç bit toplanır: 0+0+1 = 1 (elde 0), 1+1+0 = 10 (elde 1), 1+1+1 = 11 (elde 1).` }
          : { ok: true, msg: `Doğru: S = ${bstr(P.Sv, 4)}, C₄ = ${P.C[4]}.` };
      },
      show(P) { [1, 2, 3].forEach(i => P.a["c" + i] = String(P.C[i])); [0, 1, 2, 3].forEach(i => P.a["s" + i] = String(P.S[i])); P.a.c4 = String(P.C[4]); }
    },
    { name: "Sonucu yorumla",
      help: P => `S = ${bstr(P.Sv, 4)}, C₃ = ${P.C[3]}, C₄ = ${P.C[4]}. İşaretli (ikiye tümleyen) yorumda sonuç nedir ve taşma var mı? $V = C_4 \\oplus C_3$.`,
      render(body, P) {
        const q = el("div", "ard-q");
        q.append(el("span", "lbl", "İşaretli sonuç (onluk, −8…7)"));
        P.i1 = numInput(() => P.a.isr, x => P.a.isr = x, 5); q.append(P.i1);
        q.append(el("span", "lbl", "Taşma V"));
        q.append(vkSec([["0", "V = 0"], ["1", "V = 1"]], () => P.a.v, x => P.a.v = x));
        body.append(q);
      },
      check(P) {
        const ok1 = vkNum(P.i1, P.a.isr !== undefined && P.a.isr !== "" && +P.a.isr === vkSg4(P.Sv));
        const ok2 = P.a.v === String(P.V);
        if (ok1 && ok2) return { ok: true, msg: P.V ? `Doğru: V = 1, taşma var. Gerçek sonuç ${vkSg4(P.A)} ${P.M ? "−" : "+"} ${vkSg4(P.B)} = ${P.M ? vkSg4(P.A) - vkSg4(P.B) : vkSg4(P.A) + vkSg4(P.B)} 4 bitlik işaretli aralığa (−8…7) sığmıyor.` : "Doğru: V = 0, işaretli sonuç geçerli." };
        return { ok: false, msg: !ok1 ? "İşaretli sonuç yanlış: en anlamlı bit 1 ise sayı negatiftir, değeri S − 16." : "V yanlış: son iki elde (C₄ ve C₃) farklıysa taşma vardır." };
      },
      show(P) { P.a.isr = String(vkSg4(P.Sv)); P.a.v = String(P.V); }
    },
    { name: "Özet", final: true,
      help: P => "İki yorum yan yana:",
      render(body, P) {
        const t = el("table", "ard-t");
        const hr = el("tr"); hr.append(el("th", null, ""), el("th", null, "İşaretsiz"), el("th", null, "İşaretli")); t.append(hr);
        const r = (a, b, c) => { const tr = el("tr"); tr.append(el("th", null, a), el("td", null, b), el("td", null, c)); t.append(tr); };
        r("A", P.A, vkSg4(P.A)); r("B", P.B, vkSg4(P.B));
        r("S", P.Sv, vkSg4(P.Sv));
        r("Ne gösterir?", P.M ? (P.C[4] ? "C₄ = 1: A ≥ B" : "C₄ = 0: A < B") : (P.C[4] ? "C₄ = 1: sonuç 4 bite sığmadı" : "C₄ = 0: sonuç 4 bite sığdı"), P.V ? "V = 1: taşma" : "V = 0: geçerli");
        body.append(t);
      }
    }
  ]);
};

/* ---------- Alıştırma: kod çözücü ve çoklayıcı genişletme ---------- */
ARD_TUR["vo-genislet"] = host => {
  setupWizard(host, () => {
    const w = rnd(16), s = rnd(8), I = [...Array(8)].map(() => rnd(2));
    const P = { w, s, I, a: {} };
    P.describe = d => d.append(el("p", null, `İki 3×8 kod çözücüden bir 4×16 kod çözücü (w, üstteki için etkinleştirme girişine tümlenerek, alttaki için doğrudan bağlı); iki 4×1 çoklayıcı ve bir 2×1 çoklayıcıdan bir 8×1 çoklayıcı.`));
    return P;
  }, [
    { name: "4×16 kod çözücü",
      help: P => `Giriş wxyz = <b>${bstr(P.w, 4)}</b>. w hangi 3×8 kod çözücüyü etkinleştirir, o kod çözücünün hangi çıkışı 1 olur ve bu, 4×16 kod çözücünün kaçıncı çıkışıdır?`,
      render(body, P) {
        const q = el("div", "ard-q");
        q.append(el("span", "lbl", "Etkin kod çözücü"));
        q.append(vkSec([["ust", "üstteki (D₀–D₇)"], ["alt", "alttaki (D₈–D₁₅)"]], () => P.a.dec, x => P.a.dec = x));
        q.append(el("span", "lbl", "O kod çözücünün çıkışı (0–7)"));
        P.i1 = numInput(() => P.a.ic, x => P.a.ic = x, 3); q.append(P.i1);
        q.append(el("span", "lbl", "4×16'nın çıkışı Dₖ, k ="));
        P.i2 = numInput(() => P.a.gn, x => P.a.gn = x, 3); q.append(P.i2);
        body.append(q);
      },
      check(P) {
        const okd = P.a.dec === (P.w >> 3 ? "alt" : "ust");
        const ok1 = vkNum(P.i1, P.a.ic !== undefined && P.a.ic !== "" && +P.a.ic === (P.w & 7));
        const ok2 = vkNum(P.i2, P.a.gn !== undefined && P.a.gn !== "" && +P.a.gn === P.w);
        return okd && ok1 && ok2 ? { ok: true, msg: `Doğru: w = ${P.w >> 3} → ${P.w >> 3 ? "alttaki" : "üstteki"}; xyz = ${bstr(P.w & 7, 3)} → ${P.w & 7}. çıkış; toplam D${P.w}.` }
          : { ok: false, msg: !okd ? "Etkin kod çözücü yanlış: w = 0 iken üstteki, w = 1 iken alttaki çalışır." : "xyz üç biti, etkin kod çözücünün içindeki çıkışı seçer; genel numara 8w + xyz." };
      },
      show(P) { P.a.dec = P.w >> 3 ? "alt" : "ust"; P.a.ic = String(P.w & 7); P.a.gn = String(P.w); }
    },
    { name: "8×1 çoklayıcı",
      help: P => `Seçme S₂S₁S₀ = <b>${bstr(P.s, 3)}</b>, veri I₀…I₇ = <b>${P.I.join(" ")}</b>. S₁S₀ iki 4×1 çoklayıcıya ortak; S₂, 2×1 çoklayıcıyla hangisinin çıkışa gideceğini seçer.`,
      render(body, P) {
        const q = el("div", "ard-q");
        q.append(el("span", "lbl", "Çıkışa geçen 4×1"));
        q.append(vkSec([["ust", "üstteki (I₀–I₃)"], ["alt", "alttaki (I₄–I₇)"]], () => P.a.mx, x => P.a.mx = x));
        q.append(el("span", "lbl", "Seçilen veri girişi Iₖ, k ="));
        P.i3 = numInput(() => P.a.k, x => P.a.k = x, 3); q.append(P.i3);
        q.append(el("span", "lbl", "Çıkış Y"));
        q.append(vkSec([["0", "Y = 0"], ["1", "Y = 1"]], () => P.a.y, x => P.a.y = x));
        body.append(q);
      },
      check(P) {
        const okm = P.a.mx === (P.s >> 2 ? "alt" : "ust");
        const okk = vkNum(P.i3, P.a.k !== undefined && P.a.k !== "" && +P.a.k === P.s);
        const oky = P.a.y === String(P.I[P.s]);
        return okm && okk && oky ? { ok: true, msg: `Doğru: S₂ = ${P.s >> 2} → ${P.s >> 2 ? "alttaki" : "üstteki"} 4×1; S₁S₀ = ${bstr(P.s & 3, 2)} → I${P.s}; Y = ${P.I[P.s]}.` }
          : { ok: false, msg: !okm ? "S₂ = 0 ise üstteki, S₂ = 1 ise alttaki 4×1 çıkışa geçer." : !okk ? "Seçilen giriş numarası 4·S₂ + S₁S₀'dır." : "Y, seçilen veri girişinin değeridir." };
      },
      show(P) { P.a.mx = P.s >> 2 ? "alt" : "ust"; P.a.k = String(P.s); P.a.y = String(P.I[P.s]); }
    },
    { name: "Özet", final: true,
      help: P => "Genişletmenin ortak fikri:",
      render(body, P) {
        body.append(el("p", "not", `Kod çözücüde en anlamlı bit (w) hangi küçük kod çözücünün etkin olacağını, kalan bitler onun içindeki çıkışı seçer: ${bstr(P.w, 4)} → D${P.w}. Çoklayıcıda da en anlamlı seçme biti (S₂) hangi küçük çoklayıcının çıkışının geçeceğini, kalan bitler onun içindeki girişi seçer: ${bstr(P.s, 3)} → I${P.s} = ${P.I[P.s]}.`));
      }
    }
  ]);
};

