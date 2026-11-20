/* Hafta 1–2 — Sayı sistemleri, kodlar, Boole cebri (Mano, Bölüm 1 ve 2.1–2.4)
   Alıştırmalar: vo-taban, vo-tumleyen, vo-kod, vo-bcd, vo-boole, vo-esdeger
   ders.js ve ardisil.js'ten sonra yüklenir. */
"use strict";

/* ===================== YARDIMCILAR ===================== */
const voNorm = s => String(s ?? "").trim().toUpperCase().replace(/\s+/g, "").replace(/,/g, ".").replace(/−/g, "-");
// sayı biçimi: baştaki sıfırlar ve kesirdeki sondaki sıfırlar önemsiz
function voSayi(s) {
  let x = voNorm(s);
  let neg = x.startsWith("-");
  if (neg || x.startsWith("+")) x = x.slice(1);
  let [a, b = ""] = x.split(".");
  a = a.replace(/^0+/, "") || "0";
  b = b.replace(/0+$/, "");
  return (neg ? "-" : "") + a + (b ? "." + b : "");
}
const VO_CMP = {
  exact: (a, w) => voNorm(a) === voNorm(w),
  sayi: (a, w) => voNorm(a) !== "" && voSayi(a) === voSayi(w),
  num: (a, w) => voNorm(a) !== "" && !isNaN(Number(voNorm(a))) && Math.abs(Number(voNorm(a)) - Number(w)) < 1e-9
};
const voPad = (x, w) => String(x).padStart(w, "0");
const voBits = (x, w) => (x >>> 0).toString(2).padStart(w, "0").slice(-w);

/* Tablo/form doldurma adımı.
   build(body, P, mk): mk.inp(key, want, {w, cmp, hex}) → <input>, mk.cyc(td, key, want, vals) → hücreyi tıklanır yapar */
function voStep(name, help, build, extra = {}) {
  return Object.assign({
    name, help,
    render(body, P, api) {
      P._cells = [];
      P.ans = P.ans || {};
      const mk = {
        inp(k, want, o = {}) {
          const i = numInput(() => P.ans[k], v => P.ans[k] = v, o.w || 6);
          if (o.hex || o.text) i.inputMode = "text";
          i.setAttribute("aria-label", o.label || k);
          P._cells.push({ k, want: String(want), node: i, cmp: o.cmp || "exact" });
          return i;
        },
        cyc(td, k, want, vals) {
          cycleCell(td, vals || ["0", "1"], () => P.ans[k], v => P.ans[k] = v);
          P._cells.push({ k, want: String(want), node: td, cmp: "exact" });
          return td;
        }
      };
      build(body, P, mk, api);
    },
    check(P) {
      let wrong = 0, empty = 0;
      P._cells.forEach(c => {
        const a = P.ans[c.k];
        if (a == null || voNorm(a) === "") empty++;
        const ok = VO_CMP[c.cmp](a, c.want);
        c.node.classList.toggle("bad", !ok);
        c.node.classList.toggle("okc", ok);
        if (!ok) wrong++;
      });
      if (!wrong) return { ok: true, msg: extra.okMsg ? extra.okMsg(P) : "Doğru." };
      return { ok: false, msg: (empty === wrong && empty ? `${empty} alan boş.` : `${wrong} alan yanlış ya da boş (kırmızı).`) + (extra.hint ? " " + extra.hint(P) : "") };
    },
    show(P) { P._cells.forEach(c => P.ans[c.k] = c.want); }
  }, extra.step || {});
}
function voTable(head, rows) {
  const t = el("table", "ard-t vo-t");
  if (head) {
    const hr = el("tr");
    head.forEach(h => { const th = el("th", h && h.cls ? h.cls : null); if (h && h.tex) tex(th, h.tex); else th.textContent = h && h.t != null ? h.t : (h ?? ""); hr.append(th); });
    t.append(hr);
  }
  rows.forEach(r => {
    const tr = el("tr");
    r.forEach(c => {
      if (c instanceof Node) { if (c.tagName === "TD") tr.append(c); else { const td = el("td"); td.append(c); tr.append(td); } }
      else if (c && typeof c === "object") { const td = el("td", c.cls || null); if (c.tex) tex(td, c.tex); else td.textContent = c.t; tr.append(td); }
      else tr.append(el("td", null, c ?? ""));
    });
    t.append(tr);
  });
  return t;
}
function voDesc(d, html) { const p = el("p"); p.innerHTML = html; d.append(p); renderMath(p); }
function voOpts(body, P, key, opts) {
  const box = el("div", "wz-opts");
  opts.forEach((o, i) => {
    const b = el("button", "opt");
    b.type = "button";
    b.setAttribute("aria-pressed", P[key] === i ? "true" : "false");
    if (o.t) b.append(el("span", "opt-t", o.t));
    if (o.tex) { const f = el("span", "opt-f"); tex(f, o.tex); b.append(f); }
    b.addEventListener("click", () => { P[key] = i; box.querySelectorAll(".opt").forEach(x => x.setAttribute("aria-pressed", "false")); b.setAttribute("aria-pressed", "true"); });
    box.append(b);
  });
  body.append(box);
}

/* ===================== 1. HAFTA: TABAN DÖNÜŞÜMÜ ===================== */
const VO_TABAN_AD = { 2: "ikili", 8: "sekizli", 10: "onluk", 16: "onaltılı" };
const voSub = (s, r) => `(${s})_{${r}}`;

ARD_TUR["vo-taban"] = host => {
  setupWizard(host, () => {
    const kind = pick(["d2r", "d2r", "frac", "r2d", "grp"]);
    const P = { kind, ans: {} };
    if (kind === "d2r") {
      P.r = pick([2, 8, 16]);
      P.n = P.r === 2 ? 20 + rnd(236) : P.r === 8 ? 70 + rnd(1900) : 200 + rnd(3800);
      P.rows = [];
      for (let q = P.n; q > 0; q = Math.floor(q / P.r)) P.rows.push({ a: q, q: Math.floor(q / P.r), rem: (q % P.r).toString(16).toUpperCase() });
      P.res = P.n.toString(P.r).toUpperCase();
      P.from = 10; P.to = P.r; P.src = String(P.n);
    } else if (kind === "frac") {
      P.r = Math.random() < 0.7 ? 2 : 8;
      const m = P.r === 2 ? 3 + rnd(3) : 2;
      const den = P.r === 2 ? 1 << m : 64;
      let k; do { k = 1 + rnd(den - 1); } while (P.r === 2 ? k % 2 === 0 : k % 8 === 0);
      P.f = k / den;
      P.i = P.r === 2 ? 5 + rnd(56) : 10 + rnd(200);
      P.drows = [];
      for (let q = P.i; q > 0; q = Math.floor(q / P.r)) P.drows.push({ a: q, q: Math.floor(q / P.r), rem: String(q % P.r) });
      P.mrows = [];
      for (let f = P.f; f > 0;) { const p = f * P.r; P.mrows.push({ f, p, d: String(Math.floor(p)) }); f = p - Math.floor(p); }
      P.res = P.i.toString(P.r) + "." + P.mrows.map(x => x.d).join("");
      P.from = 10; P.to = P.r; P.src = String(P.i + P.f);
    } else if (kind === "r2d") {
      P.r = pick([2, 2, 8, 16]);
      let digits, fr = [];
      if (P.r === 2) { digits = "1" + voBits(rnd(64), 5 + rnd(2)); if (Math.random() < 0.5) fr = voBits(1 + rnd(7), 3).replace(/0+$/, "").split(""); }
      else if (P.r === 8) digits = String(1 + rnd(7)) + rnd(8) + rnd(8);
      else digits = (1 + rnd(15)).toString(16).toUpperCase() + rnd(16).toString(16).toUpperCase() + rnd(16).toString(16).toUpperCase();
      P.digits = digits.split("");
      P.fr = fr;
      P.terms = [];
      const L = P.digits.length;
      P.digits.forEach((d, j) => { const e = L - 1 - j, w = Math.pow(P.r, e); P.terms.push({ d, e, w, v: parseInt(d, 16) * w }); });
      fr.forEach((d, j) => { const e = -(j + 1), w = Math.pow(P.r, e); P.terms.push({ d, e, w, v: parseInt(d, 16) * w }); });
      P.val = P.terms.reduce((a, t) => a + t.v, 0);
      P.res = String(P.val);
      P.from = P.r; P.to = 10; P.src = digits + (fr.length ? "." + fr.join("") : "");
    } else {
      P.r = pick([8, 16]);
      P.g = P.r === 8 ? 3 : 4;
      P.dir = Math.random() < 0.6 ? "b2r" : "r2b";
      if (P.dir === "b2r") {
        const ib = "1" + voBits(rnd(1 << 12), 7 + rnd(5));
        const fb = Math.random() < 0.4 ? voBits(1 + rnd(31), 2 + rnd(4)).replace(/0+$/, "") : "";
        P.ib = ib; P.fb = fb;
        const ip = ib.padStart(Math.ceil(ib.length / P.g) * P.g, "0"), fp = fb.padEnd(Math.ceil(fb.length / P.g) * P.g, "0");
        P.groups = [];
        for (let j = 0; j < ip.length; j += P.g) P.groups.push({ b: ip.slice(j, j + P.g), frac: false });
        for (let j = 0; j < fp.length; j += P.g) P.groups.push({ b: fp.slice(j, j + P.g), frac: true });
        P.groups.forEach(x => x.d = parseInt(x.b, 2).toString(16).toUpperCase());
        P.res = P.groups.filter(x => !x.frac).map(x => x.d).join("").replace(/^0+/, "") + (fb ? "." + P.groups.filter(x => x.frac).map(x => x.d).join("") : "");
        P.from = 2; P.to = P.r; P.src = ib + (fb ? "." + fb : "");
      } else {
        const nd = 3 + rnd(2);
        let s = (1 + rnd(P.r - 1)).toString(16).toUpperCase();
        for (let j = 1; j < nd; j++) s += rnd(P.r).toString(16).toUpperCase();
        P.groups = s.split("").map(d => ({ d, b: voBits(parseInt(d, 16), P.g) }));
        P.res = P.groups.map(x => x.b).join("").replace(/^0+/, "");
        P.from = P.r; P.to = 2; P.src = s;
      }
    }
    P.describe = d => voDesc(d, `$${voSub(P.src, P.from)}$ sayısını ${VO_TABAN_AD[P.to]} tabana ($r = ${P.to}$) çevirin.`);
    return P;
  }, [
    voStep("Yöntemi uygula",
      P => ({
        d2r: `Tamsayıyı art arda ${P.r}'ye bölün; her satırda bölümü ve kalanı yazın. Bölüm 0 olunca durun.${P.r === 16 ? " 10–15 kalanlarını A–F ile yazın." : ""}`,
        frac: `Tamsayı kısmı art arda bölmeyle, kesir kısmı art arda ${P.r} ile çarpmayla çevrilir. Çarpımın tam kısmı bir basamak verir; kesir 0 olunca durun.`,
        r2d: `Her basamak, tabanın kuvvetiyle çarpılıp toplanır: basamağın ağırlığını ($${P.r}^i$) ve katkısını (basamak × ağırlık) onluk olarak yazın.`,
        grp: P.dir === "b2r" ? `Ondalık noktadan başlayarak bitleri ${P.g}'erli gruplayın (gerekirse sıfırla tamamlanmış) ve her grubu bir ${VO_TABAN_AD[P.r]} basamağa çevirin.` : `Her ${VO_TABAN_AD[P.r]} basamağı ${P.g} bitlik ikili karşılığıyla yazın.`
      })[P.kind],
      (body, P, mk) => {
        if (P.kind === "d2r" || P.kind === "frac") {
          const rows = P.kind === "d2r" ? P.rows : P.drows;
          const t = voTable([{ t: "Bölünen" }, { t: "÷ " + P.r }, { t: "Bölüm" }, { t: "Kalan", cls: "sep" }],
            rows.map((x, j) => [j === 0 ? x.a : { t: "↑ bölüm", cls: "dim" }, P.r, mk.inp("q" + j, x.q, { w: 5, cmp: "num" }), (() => { const td = el("td", "sep"); td.append(mk.inp("r" + j, x.rem, { w: 2, hex: P.r === 16 })); return td; })()]));
          const col = el("div", "ard-col");
          col.append(el("div", "h-t", P.kind === "frac" ? `Tamsayı kısmı: ${P.i}` : "Art arda bölme"), t);
          if (P.kind === "frac") {
            const t2 = voTable([{ t: "Kesir" }, { t: "× " + P.r }, { t: "Çarpım" }, { t: "Tam kısım", cls: "sep" }],
              P.mrows.map((x, j) => [j === 0 ? String(x.f).replace(".", ",") : { t: "↑ kalan kesir", cls: "dim" }, P.r, mk.inp("p" + j, x.p, { w: 7, cmp: "num" }), (() => { const td = el("td", "sep"); td.append(mk.inp("d" + j, x.d, { w: 2 })); return td; })()]));
            col.append(el("div", "h-t", `Kesir kısmı: ${String(P.f).replace(".", ",")}`), t2);
          }
          body.append(col);
        } else if (P.kind === "r2d") {
          const t = voTable([{ t: "Basamak" }, { t: "Üs i" }, { t: "Ağırlık " + P.r + "ⁱ" }, { t: "Katkı", cls: "sep" }],
            P.terms.map((x, j) => [x.d, x.e, mk.inp("w" + j, x.w, { w: 7, cmp: "num" }), (() => { const td = el("td", "sep"); td.append(mk.inp("v" + j, x.v, { w: 8, cmp: "num" })); return td; })()]));
          body.append(t);
        } else {
          const t = voTable(null, [
            [{ t: P.dir === "b2r" ? "Grup" : "Basamak", cls: "dim" }, ...P.groups.map((x, j) => P.dir === "b2r" ? { t: (x.frac && (j === 0 || !P.groups[j - 1].frac) ? "." : "") + x.b } : { t: x.d })],
            [{ t: P.dir === "b2r" ? "Basamak" : "Bitler", cls: "dim" }, ...P.groups.map((x, j) => P.dir === "b2r" ? mk.inp("g" + j, x.d, { w: 2, hex: true }) : mk.inp("g" + j, x.b, { w: P.g + 1 }))]
          ]);
          body.append(t);
        }
      },
      { okMsg: () => "Doğru. Şimdi sonucu yazın.", hint: P => P.kind === "frac" ? "Çarpımı onluk yazın (ör. 1,375); tam kısmı basamaktır." : P.kind === "r2d" ? "Kesir basamaklarında üs negatiftir: 2⁻¹ = 0,5." : "" }),
    voStep("Sonucu yaz",
      P => P.kind === "d2r" || P.kind === "frac" ? "Kalanlar <b>aşağıdan yukarıya</b> (son kalan en anlamlı basamaktır), kesir basamakları ise <b>yukarıdan aşağıya</b> okunur." : P.kind === "r2d" ? "Katkıların toplamı sayının onluk değeridir." : "Grupları sırayla yan yana yazın; baştaki sıfırlar atılabilir.",
      (body, P, mk) => {
        const row = el("div", "ard-q");
        const l = el("span", "lbl"); tex(l, voSub(P.src, P.from) + " = (");
        const w = el("span"); w.append(mk.inp("res", P.res, { w: 16, cmp: P.to === 10 ? "num" : "sayi", hex: P.to === 16 }));
        const r = el("span"); tex(r, ")_{" + P.to + "}");
        w.append(r);
        row.append(l, w);
        body.append(row);
      },
      { okMsg: P => `Doğru: $${voSub(P.src, P.from)} = ${voSub(P.res, P.to)}$.`, hint: () => "Okuma sırasını kontrol edin." })
  ]);
};

/* ===================== 1. HAFTA: TÜMLEYENLER ===================== */
const voSigned = x => x >= 128 ? x - 256 : x;
ARD_TUR["vo-tumleyen"] = host => {
  setupWizard(host, () => {
    const P = { ans: {} };
    P.N = 10000 + rnd(90000);
    P.y = 1 + rnd(254);
    do { P.X = 1 + rnd(255); P.Y = 1 + rnd(255); } while (P.X === P.Y);
    const ov = Math.random() < 0.5;
    do { P.A = rnd(256); P.B = rnd(256); } while (((voSigned(P.A) + voSigned(P.B) > 127 || voSigned(P.A) + voSigned(P.B) < -128) !== ov));
    P.describe = d => voDesc(d, "Tümleyenler, tümleyenle çıkarma ve işaretli toplamada taşma.");
    return P;
  }, [
    voStep("Tümleyenler",
      () => "$(r-1)$ tümleyeni: her basamak $r-1$'den çıkarılır (ikilide bitler tersine çevrilir). $r$ tümleyeni = $(r-1)$ tümleyeni + 1.",
      (body, P, mk) => {
        body.append(voTable([{ t: "Sayı" }, { t: "(r−1) tümleyeni", cls: "sep" }, { t: "r tümleyeni", cls: "sep" }], [
          [{ tex: voSub(P.N, 10) }, (() => { const td = el("td", "sep"); td.append(mk.inp("n9", voPad(99999 - P.N, 5), { w: 7 })); return td; })(), (() => { const td = el("td", "sep"); td.append(mk.inp("n10", voPad(100000 - P.N, 5), { w: 7 })); return td; })()],
          [{ tex: voSub(voBits(P.y, 8), 2) }, (() => { const td = el("td", "sep"); td.append(mk.inp("y1", voBits(~P.y, 8), { w: 10 })); return td; })(), (() => { const td = el("td", "sep"); td.append(mk.inp("y2", voBits(-P.y, 8), { w: 10 })); return td; })()]
        ]));
        body.append(el("p", "not", "Onlukta 9'a ve 10'a tümleyen, ikilide 1'e ve 2'ye tümleyen (8 bit, baştaki sıfırlarla)."));
      },
      { okMsg: () => "Doğru. İpucu: 2'ye tümleyen, sağdaki ilk 1'e kadar (o dahil) bitleri aynen bırakıp kalanını tersine çevirerek de bulunur." }),
    voStep("Tümleyenle çıkarma",
      P => `İşaretsiz 8 bitlik sayılar: $X - Y$ işlemini $X$ + ($Y$'nin 2'ye tümleyeni) ile yapın. Son elde 1 ise atılır ve sonuç pozitiftir; 0 ise sonuç negatiftir ve büyüklüğü toplamın 2'ye tümleyenidir.`,
      (body, P, mk) => {
        const sum = P.X + ((256 - P.Y) & 255), carry = sum >> 8;
        const q = el("div", "ard-q");
        const row = (lab, node) => { const l = el("span", "lbl"); l.innerHTML = lab; renderMath(l); q.append(l, node); };
        row(`$X = ${voBits(P.X, 8)}$, $Y = ${voBits(P.Y, 8)}$`, el("span"));
        row("$Y$'nin 2'ye tümleyeni", mk.inp("t", voBits(-P.Y, 8), { w: 10 }));
        row("Toplamın 8 biti", mk.inp("s", voBits(sum, 8), { w: 10 }));
        const cbox = el("table", "ard-t"); const tr = el("tr"); const td = el("td"); mk.cyc(td, "c", String(carry)); tr.append(td); cbox.append(tr);
        row("Son elde", cbox);
        row("Sonuç (onluk, işaretli)", mk.inp("r", P.X - P.Y, { w: 6, cmp: "num" }));
        body.append(q);
      },
      { okMsg: P => `Doğru: ${P.X} − ${P.Y} = ${P.X - P.Y}.`, hint: () => "Elde yoksa sonuç negatiftir." }),
    voStep("İşaretli toplama ve taşma",
      () => "Sayılar 8 bitlik 2'ye tümleyen gösterimindedir. Bitleri toplayın (son elde atılır). İki pozitifin toplamı negatif ya da iki negatifin toplamı pozitif çıkarsa <b>taşma</b> vardır ($V = 1$).",
      (body, P, mk) => {
        const q = el("div", "ard-q");
        const row = (lab, node) => { const l = el("span", "lbl"); l.innerHTML = lab; renderMath(l); q.append(l, node); };
        row(`$A = ${voBits(P.A, 8)}$ (onluk)`, mk.inp("a", voSigned(P.A), { w: 6, cmp: "num" }));
        row(`$B = ${voBits(P.B, 8)}$ (onluk)`, mk.inp("b", voSigned(P.B), { w: 6, cmp: "num" }));
        row("$A + B$ (8 bit)", mk.inp("s", voBits(P.A + P.B, 8), { w: 10 }));
        const sa = voSigned(P.A) + voSigned(P.B), V = sa > 127 || sa < -128 ? 1 : 0;
        const cbox = el("table", "ard-t"); const tr = el("tr"); const td = el("td"); mk.cyc(td, "v", String(V)); tr.append(td); cbox.append(tr);
        row("Taşma $V$", cbox);
        body.append(q);
      },
      { okMsg: P => { const sa = voSigned(P.A) + voSigned(P.B); return sa > 127 || sa < -128 ? `Doğru: ${voSigned(P.A)} + ${voSigned(P.B)} = ${sa}, 8 bite sığmaz (−128…+127); sonuç ${voSigned((P.A + P.B) & 255)} gibi görünür.` : `Doğru: ${voSigned(P.A)} + ${voSigned(P.B)} = ${sa}, taşma yok.`; }, hint: () => "Taşma: son iki eldenin farklı olması." })
  ]);
};

/* ===================== 2. HAFTA: KODLAR ===================== */
const VO_2421 = ["0000", "0001", "0010", "0011", "0100", "1011", "1100", "1101", "1110", "1111"];
const VO_8421N = ["0000", "0111", "0110", "0101", "0100", "1011", "1010", "1001", "1000", "1111"];
const voGray = b => b ^ (b >> 1);
const voFromGray = g => { let b = 0; for (; g; g >>= 1) b ^= g; return b; };

ARD_TUR["vo-kod"] = host => {
  setupWizard(host, () => {
    const P = { ans: {} };
    P.n = 100 + rnd(900);
    P.ds = String(P.n).split("").map(Number);
    P.b = 8 + rnd(24); P.g = rnd(32);
    P.ch = pick("ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789".split(""));
    P.code = P.ch.charCodeAt(0);
    P.describe = d => voDesc(d, `Ondalık kodlar, Gray kodu ve eşlik biti.`);
    return P;
  }, [
    voStep("Ondalık kodlar",
      P => `$${P.n}$ sayısının her basamağını dört kodda yazın. BCD (8421) ve excess-3 ($d+3$) ağırlıklıdır/aritmetiktir; 2421 ve 84-2-1 tablosu konu slaytındadır.`,
      (body, P, mk) => {
        const codes = [["BCD (8421)", d => voBits(d, 4)], ["Excess-3", d => voBits(d + 3, 4)], ["2421", d => VO_2421[d]], ["84-2-1", d => VO_8421N[d]]];
        body.append(voTable([{ t: "Kod" }, ...P.ds.map(d => ({ t: String(d), cls: "sep" }))],
          codes.map(([nm, f], ci) => [nm, ...P.ds.map((d, j) => { const td = el("td", "sep"); td.append(mk.inp(ci + "_" + j, f(d), { w: 5 })); return td; })])));
      },
      { okMsg: P => `Doğru. Excess-3 ve 2421 kendini tümleyen kodlardır: bitleri tersine çevirmek 9'a tümleyeni verir (${P.n} → ${999 - P.n}).` }),
    voStep("Gray kodu",
      () => "İkiliden Gray'e: en anlamlı bit aynen, diğer her bit $g_i = b_i \\oplus b_{i+1}$ (solundaki bitle XOR). Gray'den ikiliye: $b_i = g_i \\oplus b_{i+1}$ (soldan sağa, bulunan ikili bitle XOR).",
      (body, P, mk) => {
        const q = el("div", "ard-q");
        const row = (lab, node) => { const l = el("span", "lbl"); l.innerHTML = lab; renderMath(l); q.append(l, node); };
        row(`İkili $${voBits(P.b, 5)}$ → Gray`, mk.inp("g1", voBits(voGray(P.b), 5), { w: 7 }));
        row(`Gray $${voBits(P.g, 5)}$ → ikili`, mk.inp("g2", voBits(voFromGray(P.g), 5), { w: 7 }));
        row(`İkili $${voBits(P.b, 5)}$ + 1'in Gray karşılığı`, mk.inp("g3", voBits(voGray((P.b + 1) & 31), 5), { w: 7 }));
        body.append(q);
      },
      { okMsg: P => `Doğru. ${voBits(voGray(P.b), 5)} ile ${voBits(voGray((P.b + 1) & 31), 5)} yalnızca bir bitte farklıdır: Gray kodunun özelliği.` }),
    voStep("ASCII ve eşlik biti",
      P => `“${P.ch}” karakterinin ASCII kodu onaltılı $${P.code.toString(16).toUpperCase()}$'dir. 7 bitlik kodu yazın, sonra eşlik bitini en sola ekleyerek 8 bitlik kelimeleri bulun. Çift eşlikte toplam 1 sayısı çift, tek eşlikte tek olur.`,
      (body, P, mk) => {
        const ones = voBits(P.code, 7).split("").filter(x => x === "1").length;
        const q = el("div", "ard-q");
        const row = (lab, node) => { const l = el("span", "lbl"); l.innerHTML = lab; renderMath(l); q.append(l, node); };
        row("7 bitlik ASCII", mk.inp("a", voBits(P.code, 7), { w: 9 }));
        row("Çift eşlikli 8 bit", mk.inp("e", (ones % 2 ? "1" : "0") + voBits(P.code, 7), { w: 10 }));
        row("Tek eşlikli 8 bit", mk.inp("o", (ones % 2 ? "0" : "1") + voBits(P.code, 7), { w: 10 }));
        body.append(q);
      },
      { okMsg: P => `Doğru. Kodda ${voBits(P.code, 7).split("").filter(x => x === "1").length} tane 1 var.` })
  ]);
};

/* ---------- BCD toplama ---------- */
ARD_TUR["vo-bcd"] = host => {
  setupWizard(host, () => {
    const P = { ans: {} };
    P.a = 100 + rnd(900); P.b = 100 + rnd(900);
    const A = String(P.a).split("").map(Number).reverse(), B = String(P.b).split("").map(Number).reverse();
    P.cols = [];
    let c = 0;
    for (let i = 0; i < 3; i++) {
      const s = A[i] + B[i] + c, fix = s > 9 ? 1 : 0, dig = fix ? (s + 6) & 15 : s, co = fix;
      P.cols.push({ a: A[i], b: B[i], ci: c, s, fix, dig, co });
      c = co;
    }
    P.sum = P.a + P.b;
    P.describe = d => voDesc(d, `$${P.a} + ${P.b}$ işlemini BCD'de yapın.`);
    return P;
  }, [
    voStep("Basamak basamak topla",
      () => "Her basamakta (sağdan sola): 4 bitlik ikili toplam (gelen elde dahil, 5 bite kadar). Toplam 9'dan büyükse 0110 eklenir; düzeltilmiş toplamın düşük 4 biti BCD basamağıdır, eldesi sonraki basamağa gider.",
      (body, P, mk) => {
        const cols = [...P.cols].reverse(), idx = j => 2 - j;
        const cell = (key, want, o) => { const td = el("td", "sep"); td.append(mk.inp(key, want, o)); return td; };
        const cyc = (key, want) => { const td = el("td", "sep"); mk.cyc(td, key, want); return td; };
        body.append(voTable([{ t: "" }, ...cols.map((x, j) => ({ t: (idx(j) === 0 ? "birler" : idx(j) === 1 ? "onlar" : "yüzler"), cls: "sep" }))], [
          ["A basamağı", ...cols.map(x => ({ t: voBits(x.a, 4), cls: "sep" }))],
          ["B basamağı", ...cols.map(x => ({ t: voBits(x.b, 4), cls: "sep" }))],
          ["Gelen elde", ...cols.map((x, j) => idx(j) === 0 ? { t: "0", cls: "sep dim" } : { t: "↙ sağdan", cls: "sep dim" })],
          ["İkili toplam", ...cols.map((x, j) => cell("s" + idx(j), x.s.toString(2), { w: 6, cmp: "sayi" }))],
          ["Düzeltme (+0110)?", ...cols.map((x, j) => cyc("f" + idx(j), String(x.fix)))],
          ["BCD basamağı", ...cols.map((x, j) => cell("d" + idx(j), voBits(x.dig, 4), { w: 5 }))],
          ["Çıkan elde", ...cols.map((x, j) => cyc("c" + idx(j), String(x.co)))]
        ]));
      },
      { okMsg: P => `Doğru: ${P.a} + ${P.b} = ${P.sum}.`, hint: () => "10–19 arası toplamlarda 0110 eklenir; 16 ve üstünde ikili toplamın kendisi zaten elde üretir." }),
    { name: "Sonuç", final: true,
      help: () => "BCD sonucu:",
      render(body, P) {
        const top = P.cols[2].co;
        const s = (top ? "0001 " : "") + [...P.cols].reverse().map(x => voBits(x.dig, 4)).join(" ");
        const e = el("div", "ard-eq"); tex(e, `${P.a} + ${P.b} = ${P.sum} \\;\\to\\; \\texttt{${s}}`);
        body.append(e, el("p", "not", "Her 4 bitlik grup bir ondalık basamaktır. Aynı toplam ikili olarak " + P.sum.toString(2) + " olurdu."));
      } }
  ]);
};

/* ===================== 2. HAFTA: BOOLE CEBRİ ===================== */
const VO_V = ["A", "B", "C"];
const voLit = (v, n) => ({ t: "v", v, n });
function voEval(e, a) {
  if (e.t === "v") return a[e.v] ^ (e.n ? 1 : 0);
  if (e.t === "and") return e.c.every(x => voEval(x, a)) ? 1 : 0;
  return e.c.some(x => voEval(x, a)) ? 1 : 0;
}
function voTex(e, parent) {
  if (e.t === "v") return e.n ? "\\overline{" + e.v + "}" : e.v;
  if (e.t === "and") {
    const parts = e.c.map(x => voTex(x, "and"));
    return parts.reduce((s, p, i) => s + (i && (p.startsWith("\\") || parts[i - 1].endsWith("}") || p.startsWith("(")) ? "\\," : "") + p, "");
  }
  const s = e.c.map(x => voTex(x, "or")).join(" + ");
  return parent === "and" ? "(" + s + ")" : s;
}
const voDual = e => e.t === "v" ? e : { t: e.t === "and" ? "or" : "and", c: e.c.map(voDual) };
const voComp = e => e.t === "v" ? voLit(e.v, !e.n) : { t: e.t === "and" ? "or" : "and", c: e.c.map(voComp) };
const voFlip = e => e.t === "v" ? voLit(e.v, !e.n) : { t: e.t, c: e.c.map(voFlip) };
const voTT = e => range(8).map(m => voEval(e, { A: bitAt(m, 3, 0), B: bitAt(m, 3, 1), C: bitAt(m, 3, 2) }));
function voRandExpr() {
  for (let t = 0; t < 200; t++) {
    const k = 2 + rnd(2), terms = [];
    for (let i = 0; i < k; i++) {
      const vs = shuffle(VO_V.slice()).slice(0, 1 + rnd(3)).sort();
      let fac = vs.map(v => voLit(v, Math.random() < 0.45));
      const other = VO_V.filter(v => !vs.includes(v));
      if (fac.length === 2 && other.length && Math.random() < 0.4) {
        const last = fac[1];
        fac[1] = { t: "or", c: [last, voLit(pick(other), Math.random() < 0.4)] };
      }
      terms.push(fac.length === 1 ? fac[0] : { t: "and", c: fac });
    }
    const e = { t: "or", c: terms };
    const tts = terms.map(x => voTT(x).join(""));
    if (new Set(tts).size < tts.length) continue;                       // aynı terim iki kez
    if (tts.some((a, i) => tts.some((b, j) => i !== j && [...a].every((x, k) => x === "0" || b[k] === "1")))) continue;  // bir terim diğerini yutuyor
    const tt = voTT(e), ones = tt.filter(x => x).length;
    const texs = new Set([voTex(e), voTex(voDual(e)), voTex(voFlip(e)), voTex(voComp(e))]);
    const lits = JSON.stringify(e).split('"t":"v"').length - 1;
    if (ones >= 2 && ones <= 6 && texs.size === 4 && lits >= 5 && terms.some(x => x.t === "and")) return e;
  }
  return { t: "or", c: [{ t: "and", c: [voLit("A", true), voLit("B")] }, { t: "and", c: [voLit("A"), voLit("C", true)] }] };
}

function voTTStep(name, help, cols) {
  return voStep(name, help, (body, P, mk) => {
    const head = [{ t: "A" }, { t: "B" }, { t: "C" }, ...cols(P).map((c, j) => ({ tex: c.head, cls: j === 0 ? "sep" : "" }))];
    body.append(voTable(head, range(8).map(m => [bitAt(m, 3, 0), bitAt(m, 3, 1), bitAt(m, 3, 2), ...cols(P).map((c, j) => {
      const td = el("td", j === 0 ? "sep" : ""); if (c.edit) mk.cyc(td, c.key + m, String(c.tt[m])); else td.textContent = c.tt[m]; return td;
    })])));
  }, { hint: () => "Önce VE terimlerini, sonra VEYA'yı hesaplayın. Üstü çizili değişken, değişken 0 iken 1'dir." });
}

ARD_TUR["vo-boole"] = host => {
  setupWizard(host, () => {
    const e = voRandExpr();
    const P = { e, tt: voTT(e), ans: {} };
    P.opts = shuffle([{ k: "dual", e: voDual(e) }, { k: "flip", e: voFlip(e) }, { k: "comp", e: voComp(e) }]);
    P.describe = d => { const f = el("span", "km-func"); tex(f, "F = " + voTex(e)); d.append(f); };
    return P;
  }, [
    voTTStep("Doğruluk tablosu", () => "$F$'nin her satırdaki değerini bulun (hücreye tıklayınca 0/1 değişir).", P => [{ head: "F", key: "f", tt: P.tt, edit: true }]),
    { name: "Tümleyen (De Morgan)",
      help: () => "$\\overline{F}$ hangisi? Genelleştirilmiş De Morgan: VE ↔ VEYA değiştirilir <b>ve</b> her değişken tümlenir (yani ikiliğini alıp değişkenleri tümlemek).",
      render(body, P) { voOpts(body, P, "selC", P.opts.map(o => ({ tex: voTex(o.e) }))); },
      check(P) {
        if (P.selC == null) return { ok: false, msg: "Bir seçenek seçin." };
        const ok = voTT(P.opts[P.selC].e).every((x, m) => x === 1 - P.tt[m]);
        return ok ? { ok: true, msg: "Doğru: her satırda F'nin tersini veriyor." } : { ok: false, msg: P.opts[P.selC].k === "dual" ? "Bu ikilik (dual): işlemler değişti ama değişkenler tümlenmedi." : "Bu yalnızca değişkenleri tümlüyor; VE ve VEYA da yer değiştirmeli." };
      },
      show(P) { P.selC = P.opts.findIndex(o => o.k === "comp"); } },
    { name: "İkilik (dual)",
      help: () => "$F$'nin ikiliği hangisi? İkilik: VE ↔ VEYA ve 0 ↔ 1 değiştirilir; değişkenler <b>olduğu gibi</b> kalır. (Ayraçlara dikkat: işlem önceliği korunmalı.)",
      render(body, P) { voOpts(body, P, "selD", P.opts.map(o => ({ tex: voTex(o.e) }))); },
      check(P) {
        if (P.selD == null) return { ok: false, msg: "Bir seçenek seçin." };
        return P.opts[P.selD].k === "dual" ? { ok: true, msg: "Doğru. Bir özdeşlik doğruysa ikiliği de doğrudur; ancak F'nin ikiliği F'ye eşit olmak zorunda değildir." }
          : { ok: false, msg: P.opts[P.selD].k === "comp" ? "Bu tümleyen: ikilikte değişkenler tümlenmez." : "Bu seçenekte VE ve VEYA yer değiştirmemiş." };
      },
      show(P) { P.selD = P.opts.findIndex(o => o.k === "dual"); } },
    { name: "Sağlama", final: true,
      help: () => "$F$ ve $\\overline{F}$ her satırda birbirinin tersidir:",
      render(body, P) {
        const comp = voComp(P.e), dual = voDual(P.e);
        body.append(voTable([{ t: "A" }, { t: "B" }, { t: "C" }, { tex: "F", cls: "sep" }, { tex: "\\overline{F}" }, { tex: "F^D", cls: "sep" }],
          range(8).map(m => [bitAt(m, 3, 0), bitAt(m, 3, 1), bitAt(m, 3, 2), { t: P.tt[m], cls: "sep" }, voTT(comp)[m], { t: voTT(dual)[m], cls: "sep" }])));
        const e1 = el("div", "ard-eq"); tex(e1, "\\overline{F} = " + voTex(comp));
        const e2 = el("div", "ard-eq"); tex(e2, "F^D = " + voTex(dual));
        const col = el("div", "ard-col"); col.append(e1, e2); body.append(col);
      } }
  ]);
};

/* ---------- İki ifade eşdeğer mi? ---------- */
function voCubesTT(cubes) { const s = new Set(cubes.flatMap(c => members(c, 3))); return range(8).map(m => s.has(m) ? 1 : 0); }
const voCubesTex = cubes => cubes.length ? cubes.map(c => termTex(c, VO_V)).join(" + ") : "0";
ARD_TUR["vo-esdeger"] = host => {
  setupWizard(host, () => {
    let on, cover1, best;
    for (let t = 0; t < 200; t++) {
      on = new Set(range(8).filter(() => Math.random() < 0.5));
      if (on.size < 3 || on.size > 6) continue;
      // tüm implikantlar
      const imps = [];
      for (let mask = 1; mask < 8; mask++) for (let value = 0; value < 8; value++) {
        if (value & ~mask) continue; const c = { mask, value };
        if (members(c, 3).every(m => on.has(m))) imps.push(c);
      }
      cover1 = []; const cov = new Set();
      shuffle([...on]).forEach(m => { if (cov.has(m)) return; const c = pick(imps.filter(c => members(c, 3).includes(m))); cover1.push(c); members(c, 3).forEach(x => cov.add(x)); });
      if (Math.random() < 0.5) { const extra = pick(imps); if (!cover1.some(c => c.mask === extra.mask && c.value === extra.value)) cover1.push(extra); }
      best = minimalCover(3, on, new Set()).cover;
      const sub1 = cover1.some((a, x) => cover1.some((b, y) => x !== y && members(a, 3).every(m => members(b, 3).includes(m))));
      if (!sub1 && cover1.length >= 2 && cover1.length <= 4 && voCubesTex(cover1) !== voCubesTex(best)) break;
    }
    const same = Math.random() < 0.5;
    let cover2 = best;
    if (!same) {
      for (let t = 0; t < 50; t++) {
        const c2 = best.map(c => ({ ...c })), i = rnd(c2.length), bits = [0, 1, 2].filter(b => c2[i].mask & (1 << b));
        if (!bits.length) continue;
        const b = 1 << pick(bits);
        if (Math.random() < 0.5 || bits.length === 1) c2[i].value ^= b; else { c2[i].mask &= ~b; c2[i].value &= ~b; }
        const sub = c2.some((a, x) => c2.some((b, y) => x !== y && members(a, 3).every(m => members(b, 3).includes(m))));
        if (!sub && voCubesTT(c2).join("") !== voCubesTT(cover1).join("")) { cover2 = c2; break; }
      }
    }
    const P = { c1: cover1, c2: cover2, t1: voCubesTT(cover1), t2: voCubesTT(cover2), ans: {} };
    P.same = P.t1.join("") === P.t2.join("");
    P.describe = d => {
      const a = el("span", "km-func"); tex(a, "F_1 = " + voCubesTex(P.c1));
      const b = el("span", "km-func"); tex(b, "F_2 = " + voCubesTex(P.c2));
      d.append(a, b);
    };
    return P;
  }, [
    voTTStep("Doğruluk tablosu", () => "İki ifadenin doğruluk tablosunu doldurun.", P => [{ head: "F_1", key: "a", tt: P.t1, edit: true }, { head: "F_2", key: "b", tt: P.t2, edit: true }]),
    { name: "Karar",
      help: () => "İki fonksiyon eşdeğer mi? (Doğruluk tablosu, iki ifadenin eşitliğini göstermenin kesin yoludur.)",
      render(body, P) { voOpts(body, P, "sel", [{ t: "Eşdeğer: F₁ = F₂" }, { t: "Eşdeğer değil" }]); },
      check(P) {
        if (P.sel == null) return { ok: false, msg: "Bir seçenek seçin." };
        const ok = (P.sel === 0) === P.same;
        const diff = range(8).filter(m => P.t1[m] !== P.t2[m]);
        return ok ? { ok: true, msg: P.same ? "Doğru: tüm satırlar aynı. F₂, F₁'in sadeleştirilmiş biçimidir." : `Doğru: ${diff.map(m => "m" + m).join(", ")} satırlarında farklılar.` }
          : { ok: false, msg: "Tablodaki iki sütunu satır satır karşılaştırın." };
      },
      show(P) { P.sel = P.same ? 0 : 1; } }
  ]);
};

/* ===================== DENEME PANELLERİ (ders.js SIMS'e eklenir) ===================== */
Object.assign(SIMS, {
  vodemorgan: { in: ["x", "y"], out: ["dmA", "dmB", "dmC", "dmD"],
    f: v => ({ dmA: 1 - (v.x | v.y), dmB: (1 - v.x) & (1 - v.y), dmC: 1 - (v.x & v.y), dmD: (1 - v.x) | (1 - v.y) }),
    note: (v, o) => `(x+y)' = ${o.dmA}, x'y' = ${o.dmB}  |  (xy)' = ${o.dmC}, x'+y' = ${o.dmD}` },
  vokapi: { in: ["x", "y"], out: ["AND", "OR", "NOTx", "XOR"],
    f: v => ({ AND: v.x & v.y, OR: v.x | v.y, NOTx: 1 - v.x, XOR: v.x ^ v.y }) },
  vogray: { in: [{ name: "B", bits: ["B3", "B2", "B1", "B0"], dec: 1 }], out: [{ name: "G", bits: ["G3", "G2", "G1", "G0"] }],
    f: v => { const b = bv(v, ["B3", "B2", "B1", "B0"]), g = voGray(b), o = {}; setBits(o, ["G3", "G2", "G1", "G0"], g); return o; },
    note: v => { const b = bv(v, ["B3", "B2", "B1", "B0"]); return `${b} → Gray ${voBits(voGray(b), 4)}; ${(b + 1) & 15} → ${voBits(voGray((b + 1) & 15), 4)} (tek bit farkı)`; }, init: { B2: 1, B1: 1, B0: 1 } },
  voparite: { in: [{ name: "ASCII", bits: ["b6", "b5", "b4", "b3", "b2", "b1", "b0"] }], out: ["Pcift", "Ptek"],
    f: v => { let p = 0; ["b6", "b5", "b4", "b3", "b2", "b1", "b0"].forEach(b => p ^= v[b]); return { Pcift: p, Ptek: 1 - p }; },
    note: v => { const c = bv(v, ["b6", "b5", "b4", "b3", "b2", "b1", "b0"]); return `Kod ${c.toString(16).toUpperCase()}₁₆ = “${c >= 32 && c < 127 ? String.fromCharCode(c) : "kontrol karakteri"}”`; }, init: { b6: 1, b0: 1 } },
  voyutma: { in: ["x", "y"], out: ["yF", "yG"], f: v => ({ yF: v.x | (v.x & v.y), yG: v.x & (v.x | v.y) }),
    note: (v, o) => `x + xy = ${o.yF}, x(x + y) = ${o.yG}; ikisi de x = ${v.x}` }
});
Object.assign(LBL, { NOTx: "x'", Pcift: "P çift", Ptek: "P tek", dmA: "(x+y)'", dmB: "x'y'", dmC: "(xy)'", dmD: "x'+y'", yF: "x+xy", yG: "x(x+y)" });

document.addEventListener("DOMContentLoaded", () => {
  const mine = id => id && id.startsWith("vo");
  document.querySelectorAll("table.dt[data-sim]").forEach(t => { if (mine(t.dataset.sim) && !t.rows.length) setupTable(t); });
  document.querySelectorAll(".sim[data-sim]").forEach(h => { if (mine(h.dataset.sim) && !h.children.length) setupSim(h); });
  // temel kapılar çizimi
  document.querySelectorAll("svg.vo-kapilar").forEach(svg => drawCircuit(svg, {
    w: 600, h: 120,
    gates: [{ id: "a", t: "and", x: 40, y: 30 }, { id: "o", t: "or", x: 200, y: 30 }, { id: "n", t: "not", x: 365, y: 38 }, { id: "x", t: "xor", x: 500, y: 30 }],
    terms: [
      { id: "ax", x: 14, y: 40, s: "x", a: "end", dx: -4 }, { id: "ay", x: 14, y: 60, s: "y", a: "end", dx: -4 }, { id: "af", x: 100, y: 50, s: "xy", a: "start", dx: 6 },
      { id: "ox", x: 174, y: 40, s: "x", a: "end", dx: -4 }, { id: "oy", x: 174, y: 60, s: "y", a: "end", dx: -4 }, { id: "of", x: 266, y: 50, s: "x+y", a: "start", dx: 6 },
      { id: "nx", x: 340, y: 50, s: "x", a: "end", dx: -4 }, { id: "nf", x: 415, y: 50, s: "x'", a: "start", dx: 6 },
      { id: "xx", x: 474, y: 40, s: "x", a: "end", dx: -4 }, { id: "xy", x: 474, y: 60, s: "y", a: "end", dx: -4 }, { id: "xf", x: 562, y: 50, s: "x⊕y", a: "start", dx: 4 }
    ],
    wires: [["ax", "a.i0"], ["ay", "a.i1"], ["a.o", "af"], ["ox", "o.i0"], ["oy", "o.i1"], ["o.o", "of"], ["nx", "n.i0"], ["n.o", "nf"], ["xx", "x.i0"], ["xy", "x.i1"], ["x.o", "xf"]],
    texts: [{ x: 65, y: 110, s: "VE" }, { x: 225, y: 110, s: "VEYA" }, { x: 380, y: 110, s: "DEĞİL" }, { x: 525, y: 110, s: "XOR" }]
  }));
});

