/* 5. hafta — VEDEĞİL/VEYADEĞİL gerçekleme, XOR, eşlik, Quine–McCluskey (Mano 3.6–3.8)
   ders.js ve ardisil.js'ten SONRA yüklenir.
   Bu dosya ayrıca şunları işler (ders.js'e dokunmadan):
     <div class="vo-ifade" data-vo="ad">         VE–VEYA / VEDEĞİL / VEYADEĞİL karşılaştırmalı devre (setupView)
     <div class="vo-haritalar" data-vo="ad">     çözülmüş haritalar (setupMaps)
     <svg class="devre" data-vo-devre="ad">      sabit devre çizimi (VO_DEVRE)
     <div class="sim" data-sim="vo_...">         deneme paneli (SIMS'e buradan eklenir)
     <table class="dt" data-sim="vo_...">        doğruluk tablosu
   Alıştırmalar: <div class="ard" data-tur="vo-nand | vo-xor | vo-parite"></div> */
"use strict";

/* ---------- Fonksiyonlar (setupView / setupMaps için) ---------- */
Object.assign(FUNCS, {
  vo_nand: { vars: ["x", "y", "z"], outs: [{ name: "F", on: [1, 2, 3, 4, 5, 7] }] },
  vo_nor: { vars: ["A", "B", "C", "D"], outs: [{ name: "F", on: [0, 1, 2, 5, 8, 9, 10] }] },
  vo_xor: { title: "Tek fonksiyon", vars: ["A", "B", "C"], outs: [{ name: "F", on: [1, 2, 4, 7] }] },
  vo_xnor: { title: "Çift fonksiyon", vars: ["A", "B", "C"], outs: [{ name: "F", on: [0, 3, 5, 6] }] },
  vo_pos2: { vars: ["A", "B", "C", "D"], outs: [{ name: "F", on: [0, 2, 4, 5, 6, 7, 8, 10, 13, 15] }] }
});

/* ---------- Deneme panelleri ---------- */
Object.assign(SIMS, {
  vo_univ: { in: ["x", "y"], out: ["DEĞİL", "VE", "VEYA"],
    f: v => { const nand = (a, b) => 1 - (a & b); const nx = nand(v.x, v.x), ny = nand(v.y, v.y);
      return { "DEĞİL": nx, "VE": nand(nand(v.x, v.y), nand(v.x, v.y)), "VEYA": nand(nx, ny) }; },
    note: v => `x' = ${1 - v.x}, xy = ${v.x & v.y}, x + y = ${v.x | v.y}: yalnız VEDEĞİL kapılarıyla.` },
  vo_par: { in: ["x", "y", "z"], out: ["P"], f: v => ({ P: v.x ^ v.y ^ v.z }),
    note: (v, o) => { const k = v.x + v.y + v.z; return `Mesajda ${k} tane 1 var; P = ${o.P} ile toplam ${k + o.P}: çift.`; } },
  vo_chk: { in: ["x", "y", "z", "P"], out: ["C"], f: v => ({ C: v.x ^ v.y ^ v.z ^ v.P }),
    note: (v, o) => { const k = v.x + v.y + v.z + v.P; return o.C ? `Dört bitte ${k} tane 1 var (tek): C = 1, hata algılandı.` : `Dört bitte ${k} tane 1 var (çift): C = 0, hata yok ya da çift sayıda hata.`; },
    init: { x: 1, P: 1 } }
});

/* ---------- Sabit devre çizimleri ---------- */
const VO_DEVRE = {
  // VEDEĞİL ile DEĞİL, VE, VEYA
  evrensel: () => {
    const spec = { w: 300, h: 275, gates: [], terms: [], wires: [], lines: [], dots: [], texts: [] };
    spec.terms.push({ id: "x1", x: 30, y: 40, s: "x", a: "end", dx: -6 });
    tieInputs(spec, { x: 30, y: 40 }, "nand", 90, 20, 40);
    spec.gates.push({ id: "n1", t: "nand", n: 2, h: 40, x: 90, y: 20 });
    spec.terms.push({ id: "o1", x: 200, y: 40, s: "x'", a: "start", dx: 6 });
    spec.wires.push(["n1.o", "o1"]);
    spec.texts.push({ x: 250, y: 44, s: "DEĞİL" });

    spec.terms.push({ id: "x2", x: 30, y: 105, s: "x", a: "end", dx: -6 }, { id: "y2", x: 30, y: 125, s: "y", a: "end", dx: -6 });
    spec.gates.push({ id: "n2", t: "nand", n: 2, h: 40, x: 70, y: 95 });
    spec.wires.push(["x2", "n2.i0"], ["y2", "n2.i1"]);
    tieInputs(spec, { x: 123, y: 115 }, "nand", 150, 95, 40);
    spec.gates.push({ id: "n3", t: "nand", n: 2, h: 40, x: 150, y: 95 });
    spec.terms.push({ id: "o2", x: 230, y: 115, s: "xy", a: "start", dx: 6 });
    spec.wires.push(["n3.o", "o2"]);
    spec.texts.push({ x: 270, y: 119, s: "VE" });

    spec.terms.push({ id: "x3", x: 30, y: 185, s: "x", a: "end", dx: -6 }, { id: "y3", x: 30, y: 245, s: "y", a: "end", dx: -6 });
    tieInputs(spec, { x: 30, y: 185 }, "nand", 80, 170, 30);
    spec.gates.push({ id: "n4", t: "nand", n: 2, h: 30, x: 80, y: 170 });
    tieInputs(spec, { x: 30, y: 245 }, "nand", 80, 230, 30);
    spec.gates.push({ id: "n5", t: "nand", n: 2, h: 30, x: 80, y: 230 });
    spec.gates.push({ id: "n6", t: "nand", n: 2, h: 40, x: 170, y: 195 });
    spec.wires.push(["n4.o", "n6.i0", { mx: 150 }], ["n5.o", "n6.i1", { mx: 150 }]);
    spec.terms.push({ id: "o3", x: 250, y: 215, s: "x+y", a: "start", dx: 6 });
    spec.wires.push(["n6.o", "o3"]);
    spec.texts.push({ x: 285, y: 240, s: "VEYA" });
    return spec;
  },
  // F = A(CD + B) + BC' : çok seviyeli VEDEĞİL
  coklu: () => ({
    w: 560, h: 250,
    buses: [
      { name: "A", x: 30, y1: 22, y2: 240 }, { name: "B", x: 52, y1: 22, y2: 240 }, { name: "C", x: 74, y1: 22, y2: 240 },
      { name: "D", x: 96, y1: 22, y2: 240 }, { name: "Bn", label: "B'", x: 118, y1: 22, y2: 240 }, { name: "Cn", label: "C'", x: 140, y1: 22, y2: 240 }
    ],
    gates: [
      { id: "g1", t: "nand", x: 180, y: 30, label: "(CD)'" },
      { id: "g2", t: "nand", x: 280, y: 50, label: "CD+B" },
      { id: "g3", t: "nand", x: 380, y: 75 },
      { id: "g4", t: "nand", x: 280, y: 165, label: "(BC')'" },
      { id: "g5", t: "nand", x: 460, y: 115 }
    ],
    terms: [{ id: "F", x: 535, y: 135, s: "F", a: "start", dx: 6 }],
    wires: [
      ["bus:C", "g1.i0"], ["bus:D", "g1.i1"],
      ["g1.o", "g2.i0", { mx: 250 }], ["bus:Bn", "g2.i1"],
      ["g2.o", "g3.i0", { mx: 355 }], ["bus:A", "g3.i1"],
      ["bus:B", "g4.i0"], ["bus:Cn", "g4.i1"],
      ["g3.o", "g5.i0", { mx: 440 }], ["g4.o", "g5.i1", { mx: 440 }],
      ["g5.o", "F"]
    ]
  }),
  // VEDEĞİL ve VEYADEĞİL'in iki grafik sembolü
  semboller: () => ({
    w: 450, h: 200,
    gates: [
      { id: "a", t: "nand", x: 50, y: 25 }, { id: "b", t: "or", x: 290, y: 25 },
      { id: "c", t: "nor", x: 50, y: 125 }, { id: "d", t: "and", x: 290, y: 125 }
    ],
    terms: [
      { id: "ax", x: 20, y: 35, s: "x", a: "end", dx: -4 }, { id: "ay", x: 20, y: 55, s: "y", a: "end", dx: -4 },
      { id: "ao", x: 150, y: 45, s: "(xy)'", a: "start", dx: 4 },
      { id: "bo", x: 370, y: 45, s: "x'+y'", a: "start", dx: 4 },
      { id: "cx", x: 20, y: 135, s: "x", a: "end", dx: -4 }, { id: "cy", x: 20, y: 155, s: "y", a: "end", dx: -4 },
      { id: "co", x: 150, y: 145, s: "(x+y)'", a: "start", dx: 4 },
      { id: "do", x: 370, y: 145, s: "x'y'", a: "start", dx: 4 }
    ],
    wires: [["ax", "a.i0"], ["ay", "a.i1"], ["a.o", "ao"], ["b.o", "bo"], ["cx", "c.i0"], ["cy", "c.i1"], ["c.o", "co"], ["d.o", "do"]],
    texts: [
      { x: 228, y: 50, s: "=", cls: "lb" }, { x: 228, y: 150, s: "=", cls: "lb" },
      { x: 95, y: 92, s: "VE-DEĞİL" }, { x: 320, y: 92, s: "DEĞİL-VEYA" },
      { x: 95, y: 192, s: "VEYA-DEĞİL" }, { x: 320, y: 192, s: "DEĞİL-VE" }
    ],
    // girişleri tümlenmiş kapılar: giriş kabarcıkları sonradan eklenir
    bubbles: [["or", 290, 25], ["and", 290, 125]]
  })
};
// F = AB + C(D + E): dört VEDEĞİL ve iki tümleyen
VO_DEVRE.cokseviye2 = () => ({
  w: 470, h: 235,
  terms: [
    { id: "A", x: 30, y: 30, s: "A", a: "end", dx: -6 }, { id: "B", x: 30, y: 50, s: "B", a: "end", dx: -6 },
    { id: "C", x: 30, y: 120, s: "C", a: "end", dx: -6 }, { id: "D", x: 30, y: 170, s: "D", a: "end", dx: -6 },
    { id: "E", x: 30, y: 210, s: "E", a: "end", dx: -6 }, { id: "F", x: 440, y: 80, s: "F", dx: 12 }
  ],
  gates: [
    { id: "nD", t: "not", x: 70, y: 158 }, { id: "nE", t: "not", x: 70, y: 198 },
    { id: "n1", t: "nand", x: 150, y: 170, label: "G_1" },
    { id: "n2", t: "nand", x: 250, y: 110, label: "G_2" },
    { id: "n3", t: "nand", x: 150, y: 20, label: "G_3" },
    { id: "n4", t: "nand", x: 350, y: 60 }
  ],
  wires: [
    ["D", "nD.i0"], ["E", "nE.i0"], ["nD.o", "n1.i0", { mx: 128 }], ["nE.o", "n1.i1", { mx: 128 }],
    ["C", "n2.i0"], ["n1.o", "n2.i1", { mx: 228 }],
    ["A", "n3.i0"], ["B", "n3.i1"],
    ["n3.o", "n4.i0", { mx: 330 }], ["n2.o", "n4.i1", { mx: 330 }], ["n4.o", "F"]
  ]
});
// x ⊕ y: dört VEDEĞİL
VO_DEVRE.xor4 = () => ({
  w: 450, h: 165,
  terms: [{ id: "x", x: 30, y: 40, s: "x", a: "end", dx: -6 }, { id: "y", x: 30, y: 130, s: "y", a: "end", dx: -6 }, { id: "F", x: 420, y: 80, s: "x⊕y", a: "start", dx: 6 }],
  gates: [
    { id: "n1", t: "nand", x: 110, y: 60, label: "a" },
    { id: "n2", t: "nand", x: 220, y: 20, label: "b" },
    { id: "n3", t: "nand", x: 220, y: 100, label: "c" },
    { id: "n4", t: "nand", x: 320, y: 60 }
  ],
  wires: [
    ["x", "n1.i0", { mx: 70 }], ["y", "n1.i1", { mx: 85 }], ["x", "n2.i0", { mx: 70 }], ["y", "n3.i1", { mx: 85 }],
    ["n1.o", "n2.i1", { mx: 192 }], ["n1.o", "n3.i0", { mx: 192 }],
    ["n2.o", "n4.i0", { mx: 296 }], ["n3.o", "n4.i1", { mx: 296 }], ["n4.o", "F"]
  ],
  dots: [[70, 40], [85, 130], [192, 80]]
});
function voDrawFixed(svg) {
  const spec = VO_DEVRE[svg.dataset.voDevre]();
  drawCircuit(svg, spec);
  (spec.bubbles || []).forEach(([t, x, y]) => {
    [0, 1].forEach(k => {
      const p = pinPos(t, x, y, 40, 2, k);
      sv("circle", { cx: p.x - 4, cy: p.y, r: 4, class: "gate" }, svg.firstChild);
      sv("line", { x1: x - 34, y1: p.y, x2: p.x - 8, y2: p.y, class: "w" }, svg.firstChild);
      svText(svg.firstChild, x - 38, p.y + 4, k ? "y" : "x", "end", "lb");
    });
  });
}

/* ---------- Alıştırma: VEDEĞİL / VEYADEĞİL ile gerçekleme ---------- */
ARD_TUR["vo-nand"] = host => {
  setupWizard(host, () => {
    let P;
    for (let t = 0; t < 200; t++) {
      P = randomFunc();
      P.style = Math.random() < 0.6 ? "nand" : "nor";
      const all = new Set(range(1 << P.n));
      P.zeros = new Set([...all].filter(m => !P.on.has(m)));
      P.cov = P.style === "nand" ? minimalCover(P.n, P.on, new Set()).cover : posCover(P.n, P.on, new Set());
      if (P.cov.length >= 2 && P.cov.length <= 4) break;
    }
    P.F = { vars: P.vars, outs: [{ name: "F", on: [...P.on] }] };
    P.g = genCircuit(P.F, 0, P.style);
    const ids = P.g.spec.gates.map(g => g.id);
    P.want = {
      l1: ids.filter(i => i.startsWith("t")).length,
      fin: P.cov.length,
      inv: ids.filter(i => i.startsWith("inv")).length,
      tot: P.g.gates
    };
    P.ans = {};
    P.solved = false;
    P.describe = d => {
      const f = el("span", "km-func");
      tex(f, "F(" + P.vars.join(",") + ") = \\textstyle\\sum m(" + [...P.on].sort((a, b) => a - b).join(",") + ")");
      d.append(f, el("p", null, P.style === "nand" ? "Bu fonksiyonu yalnız VEDEĞİL kapılarıyla, iki seviyede gerçekleyin." : "Bu fonksiyonu yalnız VEYADEĞİL kapılarıyla, iki seviyede gerçekleyin."));
    };
    return P;
  }, [
    { name: "Sadeleştir",
      help: P => P.style === "nand"
        ? "VEDEĞİL–VEDEĞİL devre çarpımlar toplamından çıkar: önce $F$'nin 1'lerini gruplayıp en sade çarpımlar toplamını bulun."
        : "VEYADEĞİL–VEYADEĞİL devre toplamlar çarpımından çıkar. $F$'nin 0'larını gruplamak, $\\overline{F}$'nin 1'lerini gruplamakla aynıdır: önce $\\overline{F}$'yi sadeleştirin.",
      render(body, P) {
        const d = el("div", "kmap");
        const ms = P.style === "nand" ? P.on : P.zeros;
        d.dataset.vars = P.vars.join(","); d.dataset.minterms = [...ms].join(",");
        body.append(d);
        setupKmap(d, { name: P.style === "nand" ? "F" : "\\overline{F}", onSolved: () => { P.solved = true; } });
      },
      check(P) { return P.solved ? { ok: true, msg: "Doğru. Şimdi devreyi kurun." } : { ok: false, msg: "Harita henüz çözülmedi: haritadaki “Çözümü kontrol et” ile doğrulayın." }; },
      show(P) { P.solved = true; }
    },
    { name: "Kapıları say",
      help: P => {
        const e = P.style === "nand"
          ? `$F = ${P.cov.map(c => termTex(c, P.vars)).join(" + ")}$. Çift tümleyen ve De Morgan: her çarpım terimi bir VEDEĞİL, çıkış da bir VEDEĞİL. Tek değişkenli bir terim çıkış kapısına <b>tümlenmiş</b> girer.`
          : `$F = ${P.cov.map(c => { const t = litsOf(c, P.n, true); return sumTex(P, t); }).join("")}$. Her toplam terimi bir VEYADEĞİL, çıkış da bir VEYADEĞİL. Tek değişkenli bir terim çıkış kapısına <b>tümlenmiş</b> girer.`;
        return e + " Tümleyen gereken her değişken için girişleri birleştirilmiş bir kapı kullanılır (değişkenlerin yalnızca kendileri mevcut).";
      },
      render(body, P) {
        const g = P.style === "nand" ? "VEDEĞİL" : "VEYADEĞİL";
        const q = el("div", "ard-q");
        const rows = [
          ["l1", `Birinci seviyede kaç ${g} kapısı var? (iki ya da daha çok değişkenli terimler)`],
          ["fin", "Çıkış kapısının kaç girişi var?"],
          ["inv", `Tümleyen üretmek için kaç ${g} kapısı gerekir?`],
          ["tot", "Toplam kapı sayısı?"]
        ];
        P.inputs = {};
        rows.forEach(([k, t]) => {
          const inp = numInput(() => P.ans[k], v => P.ans[k] = v, 3);
          P.inputs[k] = inp;
          q.append(el("span", "lbl", t), inp);
        });
        body.append(q);
      },
      check(P) {
        let wrong = [];
        Object.keys(P.want).forEach(k => {
          const ok = String(P.ans[k] ?? "").trim() === String(P.want[k]);
          P.inputs[k].classList.toggle("bad", !ok);
          P.inputs[k].classList.toggle("okc", ok);
          if (!ok) wrong.push(k);
        });
        if (!wrong.length) return { ok: true, msg: "Doğru. Son adımda devreyi inceleyin." };
        const hint = wrong.includes("inv") ? " Tümlenmiş giren değişkenleri sayın: terimlerdeki tümlenmiş değişkenler ve (tek değişkenli terimlerde) çıkışa tümlenerek girmesi gereken değişkenler." : "";
        return { ok: false, msg: `${wrong.length} cevap yanlış.${hint}` };
      },
      show(P) { Object.assign(P.ans, P.want); }
    },
    { name: "Devre", final: true,
      help: P => "Bulduğunuz devre ve aynı fonksiyonun VE–VEYA karşılığı:",
      render(body, P) {
        const col = el("div", "ard-row");
        [[P.style, P.g], ["andor", genCircuit(P.F, 0, "andor")]].forEach(([s, g]) => {
          const c = el("div", "ard-col");
          c.style.flex = "1 1 18em";
          c.append(el("div", "h-t", STYLE_NAMES[s] + ` (${g.gates} kapı)`));
          const svg = sv("svg", { class: "devre", role: "img", "aria-label": STYLE_NAMES[s] + " devresi" });
          drawCircuit(svg, g.spec);
          const f = el("div", "g-cap"); tex(f, g.formula);
          c.append(svg, f);
          col.append(c);
        });
        body.append(col);
      }
    }
  ]);
};

/* ---------- Alıştırma: XOR / XNOR ifadesi ---------- */
ARD_TUR["vo-xor"] = host => {
  setupWizard(host, () => {
    const n = Math.random() < 0.5 ? 3 : 4, vars = ["A", "B", "C", "D"].slice(0, n);
    const neg = vars.map(() => Math.random() < 0.3);
    const ops = range(n - 1).map(() => Math.random() < 0.35 ? "xnor" : "xor");
    let c = (neg.filter(Boolean).length + ops.filter(o => o === "xnor").length) & 1;
    const val = m => { let p = 0; for (let i = 0; i < n; i++) p ^= bitAt(m, n, i); return p ^ c; };
    const on = range(1 << n).filter(m => val(m));
    const lit = i => neg[i] ? "\\overline{" + vars[i] + "}" : vars[i];
    let src = lit(0);
    for (let i = 1; i < n; i++) src = (i > 1 ? "(" + src + ")" : src) + (ops[i - 1] === "xor" ? " \\oplus " : " \\odot ") + lit(i);
    const P = { n, vars, on: new Set(on), src, odd: c === 0, ans: {}, kind: null };
    P.describe = d => {
      const f = el("span", "km-func"); tex(f, "F = " + src);
      d.append(f, el("p", null, "$\\odot$: dışlamalı VEYADEĞİL (XNOR), $x \\odot y = \\overline{x \\oplus y}$."));
      renderMath(d);
    };
    return P;
  }, [
    { name: "Doğruluk tablosu",
      help: P => "Her satırda ifadeyi hesaplayıp $F$ sütununa tıklayın. İpucu: $\\overline{x} \\oplus y = \\overline{x \\oplus y}$ ve XNOR, XOR'un tümleyenidir; yani her tümleme sonucu tersler.",
      render(body, P) {
        const N = 1 << P.n, per = 8;
        P.tds = {};
        for (let s = 0; s < N / per; s++) {
          const t = el("table", "ard-t");
          const hr = el("tr");
          P.vars.forEach(v => hr.append(el("th", null, v)));
          hr.append(el("th", "sep", "1 sayısı"), el("th", "sep", "F"));
          t.append(hr);
          for (let m = s * per; m < (s + 1) * per; m++) {
            const tr = el("tr");
            P.vars.forEach((_, i) => tr.append(el("td", null, bitAt(m, P.n, i))));
            tr.append(el("td", "sep dim", range(P.n).reduce((a, i) => a + bitAt(m, P.n, i), 0)));
            const td = el("td", "sep");
            cycleCell(td, ["0", "1"], () => P.ans[m], x => P.ans[m] = x);
            P.tds[m] = td;
            tr.append(td);
            t.append(tr);
          }
          body.append(t);
        }
      },
      check(P) {
        let wrong = 0;
        range(1 << P.n).forEach(m => {
          const ok = P.ans[m] === (P.on.has(m) ? "1" : "0");
          P.tds[m].classList.toggle("bad", !ok);
          if (!ok) wrong++;
        });
        return wrong ? { ok: false, msg: `${wrong} satır yanlış. Soldan sağa adım adım hesaplayın ya da 1 sayısı sütununa bakın.` } : { ok: true, msg: "Doğru." };
      },
      show(P) { range(1 << P.n).forEach(m => P.ans[m] = P.on.has(m) ? "1" : "0"); }
    },
    { name: "Tek mi çift mi?",
      help: P => "<b>Tek fonksiyon:</b> girişlerdeki 1 sayısı tek olduğunda 1. <b>Çift fonksiyon:</b> 1 sayısı çift olduğunda 1. Değişkenlerin XOR'u tek fonksiyondur, tümleyeni çift fonksiyondur.",
      render(body, P) {
        const box = el("div", "wz-opts");
        [["tek", "Tek fonksiyon", "F = " + P.vars.join(" \\oplus ")], ["cift", "Çift fonksiyon", "F = \\overline{" + P.vars.join(" \\oplus ") + "}"]].forEach(([k, t, f]) => {
          const b = el("button", "opt");
          b.type = "button";
          b.setAttribute("aria-pressed", P.kind === k ? "true" : "false");
          b.append(el("span", "opt-t", t));
          const fx = el("span", "opt-f"); tex(fx, f); b.append(fx);
          b.addEventListener("click", () => { P.kind = k; box.querySelectorAll(".opt").forEach(o => o.setAttribute("aria-pressed", "false")); b.setAttribute("aria-pressed", "true"); });
          box.append(b);
        });
        body.append(box);
      },
      check(P) {
        if (!P.kind) return { ok: false, msg: "Bir seçenek seçin." };
        const ok = (P.kind === "tek") === P.odd;
        return ok ? { ok: true, msg: `Doğru: ifadede tümleme sayısı (tümlenmiş değişkenler + XNOR'lar) ${P.odd ? "çift, tümlemeler birbirini götürür" : "tek, sonuç bir kez terslenir"}.` }
          : { ok: false, msg: "Tablodaki 1'lerin satırlarına bakın: 1 sayısı tek mi, çift mi?" };
      },
      show(P) { P.kind = P.odd ? "tek" : "cift"; }
    },
    { name: "Harita", final: true,
      help: P => "XOR fonksiyonunun haritası satranç tahtasıdır: hiçbir iki 1 komşu değil, sadeleşme olmaz. Bu yüzden XOR ayrı bir kapı olarak kullanılır.",
      render(body, P) {
        const F = { vars: P.vars, outs: [{ name: "F", on: [...P.on] }] };
        body.append(solvedMap(F, 0, "sop"));
        const e = el("div", "ard-eq");
        tex(e, "F = " + P.src + " = " + (P.odd ? "" : "\\overline{") + P.vars.join(" \\oplus ") + (P.odd ? "" : "}"));
        body.append(e);
      }
    }
  ]);
};

/* ---------- Alıştırma: eşlik üreteci ve denetleyicisi ---------- */
ARD_TUR["vo-parite"] = host => {
  setupWizard(host, () => {
    const n = Math.random() < 0.5 ? 3 : 4, even = Math.random() < 0.6;
    const names = ["x", "y", "z", "w"].slice(0, n);
    const msg = range(n).map(() => rnd(2));
    const ones = msg.reduce((a, b) => a + b, 0);
    const p = even ? ones & 1 : 1 - (ones & 1);
    const word = [...msg, p];
    // alınan kelimeler: hatasız, tek hata, eşlik bitinde hata, iki hata
    const flip = (w, ks) => w.map((b, i) => ks.includes(i) ? 1 - b : b);
    const i1 = rnd(n), i2 = (i1 + 1 + rnd(n - 1)) % n;
    const cases = shuffle([
      { w: word.slice(), err: 0 },
      { w: flip(word, [rnd(n)]), err: 1 },
      { w: flip(word, [n]), err: 1 },
      { w: flip(word, [i1, i2]), err: 2 }
    ]);
    cases.forEach(c => {
      c.C = c.w.reduce((a, b) => a ^ b, 0);
      c.alarm = even ? c.C : 1 - c.C;
    });
    const P = { n, even, names, msg, p, cases, ans: {}, bit: null };
    P.describe = d => d.append(el("p", null, `${n} bitlik mesaj ${names.join("")} = ${msg.join("")}, ${even ? "çift" : "tek"} eşlik kullanılıyor: gönderilen ${n + 1} bitteki 1 sayısı ${even ? "çift" : "tek"} olmalı.`));
    return P;
  }, [
    { name: "Eşlik biti",
      help: P => `Gönderici, eşlik biti $P$'yi mesaja ekler. ${P.even ? "Çift eşlikte $P = " + P.names.join(" \\oplus ") + "$." : "Tek eşlikte $P = \\overline{" + P.names.join(" \\oplus ") + "}$."}`,
      render(body, P) {
        const t = el("table", "ard-t");
        const hr = el("tr");
        P.names.forEach(v => hr.append(el("th", null, v)));
        hr.append(el("th", "sep", "P"));
        const tr = el("tr");
        P.msg.forEach(b => tr.append(el("td", null, b)));
        const td = el("td", "sep");
        cycleCell(td, ["0", "1"], () => P.bit, x => P.bit = x);
        P.td = td;
        tr.append(td);
        t.append(hr, tr);
        body.append(t);
      },
      check(P) {
        const ok = P.bit === String(P.p);
        P.td.classList.toggle("bad", !ok);
        return ok ? { ok: true, msg: `Doğru: gönderilen kelime ${P.msg.join("")}${P.p}.` } : { ok: false, msg: `Mesajdaki 1'leri sayın; ${P.even ? "toplam çift" : "toplam tek"} olmalı.` };
      },
      show(P) { P.bit = String(P.p); }
    },
    { name: "Denetleyici",
      help: P => `Alıcıdaki denetleyici, gelen ${P.n + 1} bitin XOR'unu alır: $C = ${[...P.names, "P"].join(" \\oplus ")}$. ${P.even ? "Çift eşlikte $C = 1$" : "Tek eşlikte $C = 0$"} hata demektir. Her alınan kelime için $C$'yi ve denetleyicinin hata bildirip bildirmediğini doldurun.`,
      render(body, P) {
        const t = el("table", "ard-t");
        const hr = el("tr");
        hr.append(el("th", null, "Alınan"), el("th", "sep", "C"), el("th", "sep", "Hata bildirir mi?"));
        t.append(hr);
        P.tds = [];
        P.cases.forEach((c, i) => {
          const tr = el("tr");
          tr.append(el("td", null, c.w.slice(0, P.n).join("") + " " + c.w[P.n]));
          const a = el("td", "sep"), b = el("td", "sep");
          cycleCell(a, ["0", "1"], () => P.ans["c" + i], x => P.ans["c" + i] = x);
          cycleCell(b, ["Evet", "Hayır"], () => P.ans["a" + i], x => P.ans["a" + i] = x);
          P.tds.push([a, b]);
          tr.append(a, b);
          t.append(tr);
        });
        body.append(t);
      },
      check(P) {
        let wrong = 0;
        P.cases.forEach((c, i) => {
          const okC = P.ans["c" + i] === String(c.C), okA = P.ans["a" + i] === (c.alarm ? "Evet" : "Hayır");
          P.tds[i][0].classList.toggle("bad", !okC);
          P.tds[i][1].classList.toggle("bad", !okA);
          wrong += !okC + !okA;
        });
        return wrong ? { ok: false, msg: `${wrong} hücre yanlış. C, alınan kelimedeki 1 sayısı tekse 1'dir.` } : { ok: true, msg: "Doğru. Son adımda hangi hataların yakalandığına bakın." };
      },
      show(P) { P.cases.forEach((c, i) => { P.ans["c" + i] = String(c.C); P.ans["a" + i] = c.alarm ? "Evet" : "Hayır"; }); }
    },
    { name: "Sonuç", final: true,
      help: P => "Gönderilen kelimeyle karşılaştırınca:",
      render(body, P) {
        const t = el("table", "ard-t");
        const hr = el("tr");
        hr.append(el("th", null, "Alınan"), el("th", "sep", "Gerçek hata"), el("th", "sep", "Denetleyici"), el("th", "sep", "Sonuç"));
        t.append(hr);
        P.cases.forEach(c => {
          const tr = el("tr");
          const real = c.err === 0 ? "yok" : c.err === 1 ? "1 bit" : "2 bit";
          const res = c.err === 0 ? "doğru kabul" : c.alarm ? "hata yakalandı" : "hata kaçtı!";
          tr.append(el("td", null, c.w.slice(0, P.n).join("") + " " + c.w[P.n]), el("td", "sep", real), el("td", "sep", c.alarm ? "hata" : "tamam"), el("td", "sep" + (c.err && !c.alarm ? " bad" : ""), res));
          t.append(tr);
        });
        body.append(t, el("p", "not", "Tek eşlik biti, tek sayıda bit hatasını (eşlik bitinin kendisi dahil) yakalar; çift sayıda hata eşliği değiştirmediği için fark edilmez. Hatanın yerini bulmak için Hamming kodu gerekir (12. hafta)."));
      }
    }
  ]);
};

/* ---------- Başlat (ders.js çoktan çalıştı; DOM hazır) ---------- */
document.querySelectorAll("svg.devre[data-vo-devre]").forEach(voDrawFixed);
document.querySelectorAll(".vo-ifade[data-vo]").forEach(h => { h.dataset.ifade = h.dataset.vo; setupView(h); });
document.querySelectorAll(".vo-haritalar[data-vo]").forEach(h => { h.dataset.ifade = h.dataset.vo; setupMaps(h); });
document.querySelectorAll("table.dt[data-sim^='vo_']").forEach(setupTable);
document.querySelectorAll(".sim[data-sim^='vo_']").forEach(setupSim);

