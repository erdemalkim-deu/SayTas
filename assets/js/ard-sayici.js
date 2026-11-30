/* Hafta 11 — Yazmaçlar ve sayıcılar (Mano, Bölüm 6)
   Alıştırmalar: sayici-tasarim, kaydirma, sayici-izle */
"use strict";

const A4N = ["A3", "A2", "A1", "A0"];
const toBits = (x, names) => { const o = {}; names.forEach((b, i) => o[b] = bitAt(x, names.length, i)); return o; };
const ofBits = (o, names) => names.reduce((a, b) => a * 2 + (o[b] ? 1 : 0), 0);
const MOD_ADI = ["değişmez", "sağa kaydır", "sola kaydır", "paralel yükle"];

/* ---------- Deneme panelleri ---------- */
ARD_SIMS.yazmac4 = {
  in: ["Load", "I3", "I2", "I1", "I0"], state: A4N,
  next: (v, s) => v.Load ? { A3: v.I3, A2: v.I2, A1: v.I1, A0: v.I0 } : Object.assign({}, s),
  note: v => v.Load ? "Load = 1: bir sonraki kenarda I girişleri yazmaca yüklenir." : "Load = 0: her flip-flopun D girişine kendi çıkışı geri verilir, içerik korunur."
};
ARD_SIMS.kaydir4 = {
  in: ["SI"], state: A4N, out: ["SO"], labels: { SI: "Seri giriş", SO: "Seri çıkış" },
  next: (v, s) => ({ A3: v.SI, A2: s.A3, A1: s.A2, A0: s.A1 }),
  outf: (v, s) => ({ SO: s.A0 }),
  note: (v, s) => `Kenarda: seri giriş ${v.SI} → A₃, her bit bir sağa kayar, A₀ = ${s.A0} dışarı çıkar.`
};
ARD_SIMS.evrensel = {
  in: ["S1", "S0", "SRI", "SLI", "I3", "I2", "I1", "I0"], state: A4N,
  labels: { SRI: "Sağa seri", SLI: "Sola seri" },
  next: (v, s) => {
    const m = v.S1 * 2 + v.S0;
    if (m === 0) return Object.assign({}, s);
    if (m === 1) return { A3: v.SRI, A2: s.A3, A1: s.A2, A0: s.A1 };
    if (m === 2) return { A3: s.A2, A2: s.A1, A1: s.A0, A0: v.SLI };
    return { A3: v.I3, A2: v.I2, A1: v.I1, A0: v.I0 };
  },
  note: v => `S₁S₀ = ${v.S1}${v.S0}: ${MOD_ADI[v.S1 * 2 + v.S0]}.`
};
ARD_SIMS.seritop = {
  in: [], state: ["A3", "A2", "A1", "A0", "B3", "B2", "B1", "B0", "Q"],
  labels: { Q: "Elde Q" },
  init: { A2: 1, A1: 1, B1: 1, B0: 1 },
  next: (v, s) => {
    const x = s.A0, y = s.B0, z = s.Q, S = x ^ y ^ z, C = (x & y) | (x & z) | (y & z);
    return { A3: S, A2: s.A3, A1: s.A2, A0: s.A1, B3: 0, B2: s.B3, B1: s.B2, B0: s.B1, Q: C };
  }
};
ARD_SIMS.seritop.note = (v, s) => {
  const x = s.A0, y = s.B0, z = s.Q, S = x ^ y ^ z, C = (x & y) | (x & z) | (y & z);
  return `Tam toplayıcı: x = A₀ = ${x}, y = B₀ = ${y}, z = Q = ${z} → S = ${S}, C = ${C}. Kenarda S, A'nın soluna kayar; C, Q'ya yazılır.`;
};
const sayac = (names, step, extra) => Object.assign({ state: names }, extra, { next: (v, s) => toBits(step(ofBits(s, names), v), names) });
ARD_SIMS.dalgali = sayac(A4N, x => (x + 1) & 15, {
  in: [],
  note: (v, s) => {
    const x = ofBits(s, A4N), ch = [];
    for (let i = 0; i < 4; i++) { ch.push("A" + subd(i)); if (!((x >> i) & 1)) break; }
    return `Sayı ${x}. Sonraki darbede ${ch.join(" → ")} sırayla tümlenir (her biri öncekinin 1→0 geçişiyle tetiklenir): ${(x + 1) & 15}.`;
  }
});
ARD_SIMS.senkron = sayac(A4N, (x, v) => v.Count ? (x + 1) & 15 : x, {
  in: ["Count"], initIn: { Count: 1 },
  note: (v, s) => { const x = ofBits(s, A4N); const t = [1, s.A0, s.A0 & s.A1, s.A0 & s.A1 & s.A2].map(b => b & v.Count);
    return `Sayı ${x}. T₀..T₃ = ${t.join("")}: T = 1 olan flip-floplar aynı kenarda birlikte tümlenir.`; }
});
ARD_SIMS.yukasa = sayac(A4N, (x, v) => v.Up ? (x + 1) & 15 : v.Down ? (x + 15) & 15 : x, {
  in: ["Up", "Down"], initIn: { Up: 1 },
  note: (v, s) => `Sayı ${ofBits(s, A4N)}. ` + (v.Up ? "Up = 1: yukarı sayar (Up önceliklidir)." : v.Down ? "Down = 1: aşağı sayar." : "Up = Down = 0: değişmez.")
});
ARD_SIMS.bcd = sayac(["Q8", "Q4", "Q2", "Q1"], x => x >= 9 ? 0 : x + 1, {
  in: [], out: ["y"],
  outf: (v, s) => ({ y: s.Q8 & s.Q1 }),
  note: (v, s) => { const x = ofBits(s, ["Q8", "Q4", "Q2", "Q1"]); return x === 9 ? "Sayı 9: y = Q₈Q₁ = 1, bir sonraki BCD basamağına elde; sonraki kenarda 0." : `Sayı ${x}.`; }
});
ARD_SIMS.yuklemeli = sayac(A4N, (x, v) => v.Clear ? 0 : v.Load ? ofBits(v, ["I3", "I2", "I1", "I0"]) : v.Count ? (x + 1) & 15 : x, {
  in: ["Clear", "Load", "Count", "I3", "I2", "I1", "I0"], initIn: { Count: 1 },
  note: v => v.Clear ? "Clear = 1: senkron sıfırlama (en yüksek öncelik)." : v.Load ? "Load = 1: I girişleri yüklenir." : v.Count ? "Count = 1: yukarı sayar." : "Hepsi 0: değişmez."
});
// Mano'nun kullanılmayan durumlu sayıcısı: 0,1,2,4,5,6; JA=KA=B, JB=C, KB=1, JC=B', KC=1
ARD_SIMS.keyfi = {
  in: [], state: ["A", "B", "C"],
  next: (v, s) => ({ A: ffNext("JK", { J: s.B, K: s.B }, s.A), B: ffNext("JK", { J: s.C, K: 1 }, s.B), C: ffNext("JK", { J: 1 - s.B, K: 1 }, s.C) }),
  note: (v, s) => { const x = ofBits(s, ["A", "B", "C"]); return x === 3 || x === 7 ? `${bstr(x, 3)} kullanılmayan bir durum; bir sonraki darbede sayma dizisine döner.` : `Durum ${bstr(x, 3)}.`; },
  dw: 420, dh: 330
};
ARD_SIMS.halka = sayac(A4N, x => (x >> 1) | ((x & 1) << 3), { in: [], init: { A3: 1 }, dongu: true, skip: c => popcount(c) !== 1,
  note: (v, s) => `Tek 1 dolaşır: T${subd(A4N.findIndex(b => s[b]))} zaman sinyali etkin.` });
ARD_SIMS.johnson = {
  in: [], state: ["A", "B", "C", "E"],
  next: (v, s) => ({ A: 1 - s.E, B: s.A, C: s.B, E: s.C }),
  skip: c => ![0, 8, 12, 14, 15, 7, 3, 1].includes(c), dongu: true,
  note: (v, s) => `E' sola geri beslenir. 4 flip-flop, 8 durum; her durum iki girişli bir VE kapısıyla çözülür.`
};

/* ---------- Dalga biçimi: senkron ikili sayıcı ---------- */
(() => {
  const N = 9, a = [[0], [0], [0]];
  for (let k = 1; k <= N; k++) for (let i = 0; i < 3; i++) a[i][k] = (k >> i) & 1;
  ARD_DALGA.sayac3 = { N, rows: [{ name: "Clk", kind: "clock" }, { name: "A0", kind: "out", v: a[0] }, { name: "A1", kind: "out", v: a[1] }, { name: "A2", kind: "out", v: a[2] }] };
})();

/* ---------- Ortak: tablo hücresi işaretleme ---------- */
function markCells(table, list) {        // list: [[key, ok], ...] → yanlış sayısı
  let wrong = 0;
  list.forEach(([k, ok]) => { const td = table.querySelector(`td[data-k="${k}"]`); if (td) td.classList.toggle("bad", !ok); if (!ok) wrong++; });
  return wrong;
}

/* ---------- Alıştırma: sayıcı tasarımı ---------- */
ARD_TUR["sayici-tasarim"] = host => {
  const V = ["A", "B", "C"];
  const yeni = () => {
    let seq;
    for (;;) {
      const L = 5 + rnd(3);
      seq = shuffle(range(8)).slice(0, L);
      const binary = seq.every((x, i) => seq[(i + 1) % L] === ((x + 1) & 7));
      if (!binary) break;
    }
    const type = pick(["JK", "T", "D", "JK", "SR"]);
    const nxt = {};
    seq.forEach((x, i) => nxt[x] = seq[(i + 1) % seq.length]);
    const unused = range(8).filter(m => !(m in nxt));
    const cols = V.flatMap(f => FF_IN[type].map(i => ({ f, i, fi: V.indexOf(f), name: i + "_" + f })));
    const want = (m, c) => m in nxt ? ffExcite(type, bitAt(m, 3, c.fi), bitAt(nxt[m], 3, c.fi))[c.i] : "X";
    const P = { seq, type, nxt, unused, cols, want, ansN: {}, ansI: {}, ansU: {}, solved: {} };
    P.eq = {};
    cols.forEach(c => {
      const on = new Set(range(8).filter(m => want(m, c) === "1")), dc = new Set(range(8).filter(m => want(m, c) === "X"));
      P.eq[c.name] = { on, dc, cover: minimalCover(3, on, dc).cover };
    });
    P.val = (c, m) => P.eq[c.name].cover.some(q => (m & q.mask) === q.value) ? 1 : 0;
    P.next = m => V.reduce((a, f, fi) => {
      const iv = {}; FF_IN[type].forEach(i => iv[i] = P.val(cols.find(c => c.f === f && c.i === i), m));
      const q = ffNext(type, iv, bitAt(m, 3, fi));
      return q == null ? NaN : a * 2 + q;   // SR'de S = R = 1 → tanımsız
    }, 0);
    if (range(8).some(m => Number.isNaN(P.next(m)))) return yeni();   // SR: S = R = 1 oluşan kullanılmayan durum
    P.describe = d => d.append(el("p", null, `Sayma dizisi: ${seq.map(x => bstr(x, 3)).join(" → ")} → ${bstr(seq[0], 3)} … ${type} flip-floplarla (A en anlamlı bit) tasarlayın.`));
    return P;
  };
  setupWizard(host, yeni, [
    { name: "Sonraki durum",
      help: P => "Dizide bulunan her durum için sonraki durumu yazın (hücreye tıklayın). Kullanılmayan durumlar (" + P.unused.map(m => bstr(m, 3)).join(", ") + ") hiç oluşmaz; sonraki durumları X olarak verildi.",
      render(body, P) {
        const t = el("table", "ard-t");
        const hr = el("tr");
        hr.append(el("th", null, "A"), el("th", null, "B"), el("th", null, "C"), el("th", "sep", "A(t+1)"), el("th", null, "B(t+1)"), el("th", null, "C(t+1)"));
        t.append(hr);
        range(8).forEach(m => {
          const tr = el("tr");
          V.forEach((_, i) => tr.append(el("td", null, bitAt(m, 3, i))));
          V.forEach((f, i) => {
            const td = el("td", i ? "" : "sep");
            if (m in P.nxt) { td.dataset.k = m + f; cycleCell(td, ["0", "1"], () => P.ansN[m + f], x => P.ansN[m + f] = x); }
            else { td.textContent = "X"; td.classList.add("dim"); }
            tr.append(td);
          });
          t.append(tr);
        });
        body.append(t);
        P.t1 = t;
      },
      check(P) {
        const w = markCells(P.t1, Object.keys(P.nxt).flatMap(m => V.map((f, i) => [m + f, P.ansN[m + f] === String(bitAt(P.nxt[m], 3, i))])));
        return w ? { ok: false, msg: `${w} hücre yanlış. Dizide her durumun ardından gelen durumu yazın; son durum ilk duruma döner.` } : { ok: true, msg: "Doğru." };
      },
      show(P) { Object.keys(P.nxt).forEach(m => V.forEach((f, i) => P.ansN[m + f] = String(bitAt(P.nxt[m], 3, i)))); }
    },
    { name: "Flip-flop girişleri",
      help: P => `Uyarma tablosunu kullanarak her flip-flop için gereken ${P.type} girişlerini yazın (0, 1 ya da X). Kullanılmayan durumların satırları X.`,
      render(body, P) {
        const t = el("table", "ard-t");
        const hr = el("tr");
        hr.append(el("th", null, "ABC"), el("th", "sep", "Sonraki"), ...P.cols.map((c, j) => el("th", j ? null : "sep", uni(c.name))));
        t.append(hr);
        range(8).forEach(m => {
          const tr = el("tr");
          tr.append(el("td", null, bstr(m, 3)), el("td", "sep" + (m in P.nxt ? "" : " dim"), m in P.nxt ? bstr(P.nxt[m], 3) : "XXX"));
          P.cols.forEach((c, j) => {
            const td = el("td", j ? "" : "sep");
            if (m in P.nxt) { td.dataset.k = m + c.name; cycleCell(td, ["0", "1", "X"], () => P.ansI[m + c.name], x => P.ansI[m + c.name] = x); }
            else { td.textContent = "X"; td.classList.add("dim"); }
            tr.append(td);
          });
          t.append(tr);
        });
        body.append(t);
        P.t2 = t;
      },
      check(P) {
        const w = markCells(P.t2, Object.keys(P.nxt).flatMap(m => P.cols.map(c => [m + c.name, P.ansI[m + c.name] === P.want(+m, c)])));
        return w ? { ok: false, msg: `${w} hücre yanlış. Her flip-flop için yalnızca kendi bitinin geçişine bakın (ör. A: şimdiki A → sonraki A).` }
          : { ok: true, msg: "Doğru. Şimdi her sütunu Karnaugh haritasıyla sadeleştirin." };
      },
      show(P) { Object.keys(P.nxt).forEach(m => P.cols.forEach(c => P.ansI[m + c.name] = P.want(+m, c))); }
    },
    { name: "Haritalar",
      help: P => "Her giriş için haritayı doldurup gruplayın. Kullanılmayan durumlar önemsizdir (X) ve gruplara katılabilir.",
      render(body, P) {
        // haritalar tek tek: üstteki düğmelerle seçilir
        const col = el("div", "ard-col");
        col.style.flex = "1 1 100%";
        const chips = el("div", "seg chips");
        const box = el("div", "ard-kmaps");
        const panes = [], btns = [];
        const mark = () => btns.forEach((b, j) => b.textContent = uni(P.cols[j].name) + (P.solved[P.cols[j].name] ? " ✓" : ""));
        const showPane = j => { panes.forEach((p, i) => p.style.display = i === j ? "" : "none"); btns.forEach((b, i) => b.setAttribute("aria-pressed", i === j ? "true" : "false")); };
        P.cols.forEach((c, j) => {
          const e = P.eq[c.name], nm = c.i + "_{" + c.f + "}";
          const b = el("button"); b.type = "button"; b.addEventListener("click", () => showPane(j)); chips.append(b); btns.push(b);
          const pane = el("div"); pane.style.flex = "1 1 100%"; panes.push(pane); box.append(pane);
          if (!e.on.size) {
            const d = el("div", "ard-box"); tex(d, nm + " = 0 \\quad\\text{(hiç 1 yok)}"); pane.append(d); P.solved[c.name] = true; return;
          }
          const d = el("div", "kmap");
          d.dataset.vars = "A,B,C"; d.dataset.minterms = [...e.on].join(","); if (e.dc.size) d.dataset.dontcares = [...e.dc].join(",");
          pane.append(d);
          setupKmap(d, { name: nm, onSolved: () => { P.solved[c.name] = true; mark(); } });
        });
        mark();
        showPane(0);
        col.append(chips, box);
        body.append(col);
      },
      check(P) {
        const left = P.cols.filter(c => !P.solved[c.name]).map(c => uni(c.name));
        return left.length ? { ok: false, msg: `Henüz çözülmeyen haritalar: ${left.join(", ")}.` } : { ok: true, msg: "Bütün giriş denklemleri hazır." };
      },
      show(P) { P.cols.forEach(c => P.solved[c.name] = true); }
    },
    { name: "Kullanılmayan durumlar",
      help: P => "Aşağıdaki denklemlerle devre kullanılmayan bir durumdan başlarsa (ör. açılışta) ilk saat kenarında nereye gider? Denklemleri bu durumda hesaplayın.",
      render(body, P) {
        const col = el("div", "ard-col");
        P.cols.forEach(c => { const e = el("div", "ard-eq"); tex(e, c.i + "_{" + c.f + "} = " + (P.eq[c.name].cover.length ? P.eq[c.name].cover.map(q => termTex(q, V)).join(" + ") : "0")); col.append(e); });
        const t = el("table", "ard-t");
        const hr = el("tr");
        hr.append(el("th", null, "ABC"), el("th", "sep", "A(t+1)"), el("th", null, "B(t+1)"), el("th", null, "C(t+1)"));
        t.append(hr);
        P.unused.forEach(m => {
          const tr = el("tr");
          tr.append(el("td", null, bstr(m, 3)));
          V.forEach((f, i) => { const td = el("td", i ? "" : "sep"); td.dataset.k = m + f; cycleCell(td, ["0", "1"], () => P.ansU[m + f], x => P.ansU[m + f] = x); tr.append(td); });
          t.append(tr);
        });
        const row = el("div", "ard-row");
        row.append(col, t);
        body.append(row);
        P.t4 = t;
      },
      check(P) {
        const w = markCells(P.t4, P.unused.flatMap(m => V.map((f, i) => [m + f, P.ansU[m + f] === String(bitAt(P.next(m), 3, i))])));
        return w ? { ok: false, msg: `${w} hücre yanlış. Denklemlere A, B, C değerlerini koyup her flip-flopun girişini, sonra karakteristik tablosundan sonraki değerini bulun.` }
          : { ok: true, msg: "Doğru. Son adımda tam durum diyagramına bakın." };
      },
      show(P) { P.unused.forEach(m => V.forEach((f, i) => P.ansU[m + f] = String(bitAt(P.next(m), 3, i)))); }
    },
    { name: "Durum diyagramı", final: true,
      help: P => "Kullanılmayan durumlar da çizildi. Her biri birkaç kenar sonra sayma dizisine giriyorsa sayıcı <b>kendi kendini başlatır</b> (self-starting).",
      render(body, P) {
        const inSeq = new Set(P.seq);
        const bad = P.unused.filter(m => { let x = m; for (let i = 0; i < 9; i++) { if (inSeq.has(x)) return false; x = P.next(x); } return true; });
        const svg = sv("svg", { class: "ard-d", role: "img", "aria-label": "Tam durum diyagramı" });
        drawStateDiagram(svg, {
          states: range(8).map(m => ({ id: m, label: bstr(m, 3) + (inSeq.has(m) ? "" : "*") })),
          edges: range(8).map(m => ({ from: m, to: inSeq.has(m) ? P.nxt[m] : P.next(m), label: "" })),
          start: P.seq[0], w: 440, h: 360
        });
        const p = el("p", "msg " + (bad.length ? "err" : "ok"), bad.length
          ? `Kendini başlatmıyor: ${bad.map(m => bstr(m, 3)).join(", ")} durumundan sayma dizisine dönülemiyor. Bu durumlar için X yerine belirli bir sonraki durum seçilerek tasarım düzeltilmelidir.`
          : "Kendini başlatıyor: kullanılmayan her durum (*) birkaç kenar sonra sayma dizisine giriyor.");
        const col = el("div", "ard-col"); svg.style.maxWidth = "28em";
        col.append(p, svg);
        body.append(col);
      }
    }
  ]);
};

/* ---------- Alıştırma: evrensel kaydırmalı yazmaç ---------- */
ARD_TUR.kaydirma = host => {
  const N = 6;
  setupWizard(host, () => {
    const a = [rnd(16)], rows = [];
    for (let k = 1; k <= N; k++) {
      const mode = k === 1 ? 1 + rnd(2) : rnd(10) < 1 ? 0 : rnd(10) < 2 ? 3 : 1 + rnd(2);
      const r = { mode, sr: rnd(2), sl: rnd(2), I: rnd(16) };
      const x = a[k - 1];
      a[k] = mode === 0 ? x : mode === 1 ? (r.sr << 3) | (x >> 1) : mode === 2 ? ((x << 1) & 15) | r.sl : r.I;
      rows.push(r);
    }
    const P = { a, rows, ans: {} };
    P.describe = d => d.append(el("p", null, `4 bitlik evrensel kaydırmalı yazmaç, başlangıç içeriği A₃A₂A₁A₀ = ${bstr(a[0], 4)}. Her saat kenarından sonraki içeriği bulun.`));
    return P;
  }, [
    { name: "İçeriği izle",
      help: () => "Mod: $S_1S_0$ = 00 değişmez, 01 sağa kaydır (sağa seri giriş $A_3$'e girer), 10 sola kaydır (sola seri giriş $A_0$'a girer), 11 paralel yükle. Kullanılmayan girişler soluk gösterilir.",
      render(body, P) {
        const t = el("table", "ard-t");
        const hr = el("tr");
        hr.append(el("th", null, "Kenar"), el("th", null, "S₁S₀"), el("th", null, "Sağa seri"), el("th", null, "Sola seri"), el("th", null, "I₃..I₀"), ...A4N.map((b, j) => el("th", j ? null : "sep", uni(b.replace("A", "A_")))));
        t.append(hr);
        const r0 = el("tr");
        r0.append(el("td", "dim", "başta"), el("td"), el("td"), el("td"), el("td"), ...range(4).map(i => el("td", i ? "" : "sep", bitAt(P.a[0], 4, i))));
        t.append(r0);
        P.rows.forEach((r, j) => {
          const k = j + 1, tr = el("tr");
          tr.append(el("td", null, k), el("td", null, bstr(r.mode, 2)), el("td", r.mode === 1 ? "" : "dim", r.sr), el("td", r.mode === 2 ? "" : "dim", r.sl), el("td", r.mode === 3 ? "" : "dim", bstr(r.I, 4)));
          range(4).forEach(i => { const td = el("td", i ? "" : "sep"), key = k + "_" + i; td.dataset.k = key; cycleCell(td, ["0", "1"], () => P.ans[key], x => P.ans[key] = x); tr.append(td); });
          t.append(tr);
        });
        body.append(t);
        P.t = t;
      },
      check(P) {
        const w = markCells(P.t, range(N).flatMap(j => range(4).map(i => [(j + 1) + "_" + i, P.ans[(j + 1) + "_" + i] === String(bitAt(P.a[j + 1], 4, i))])));
        return w ? { ok: false, msg: `${w} bit yanlış. Her satırda bir önceki satırın içeriğinden başlayın ve yalnızca o satırın moduna bakın.` } : { ok: true, msg: "Doğru!" };
      },
      show(P) { range(N).forEach(j => range(4).forEach(i => P.ans[(j + 1) + "_" + i] = String(bitAt(P.a[j + 1], 4, i)))); }
    },
    { name: "Açıklama", final: true,
      help: () => "Her kenarda yapılan işlem:",
      render(body, P) {
        const t = el("table", "ard-t");
        const hr = el("tr"); hr.append(el("th", null, "Kenar"), el("th", null, "Mod"), el("th", null, "Önce"), el("th", null, "Sonra"));
        t.append(hr);
        P.rows.forEach((r, j) => {
          const tr = el("tr");
          const ek = r.mode === 1 ? ` (A₃ ← ${r.sr})` : r.mode === 2 ? ` (A₀ ← ${r.sl})` : r.mode === 3 ? ` (I = ${bstr(r.I, 4)})` : "";
          tr.append(el("td", null, j + 1), el("td", "dim", MOD_ADI[r.mode] + ek), el("td", null, bstr(P.a[j], 4)), el("td", null, bstr(P.a[j + 1], 4)));
          t.append(tr);
        });
        body.append(t);
      }
    }
  ]);
};

/* ---------- Alıştırma: sayıcı izleme ---------- */
ARD_TUR["sayici-izle"] = host => {
  const N = 8;
  const TYPES = {
    yukari: { ad: "4 bitlik ikili yukarı sayıcı", mod: 16, start: () => rnd(16), step: x => (x + 1) & 15 },
    asagi: { ad: "4 bitlik ikili aşağı sayıcı", mod: 16, start: () => rnd(16), step: x => (x + 15) & 15 },
    bcd: { ad: "BCD sayıcı (Q₈Q₄Q₂Q₁)", mod: 10, start: () => 4 + rnd(6), step: x => x >= 9 ? 0 : x + 1 },
    halka: { ad: "4 bitlik halka sayıcı (sağa döner)", mod: 4, start: () => 1 << rnd(4), step: x => (x >> 1) | ((x & 1) << 3) },
    johnson: { ad: "4 bitlik Johnson sayıcı (A₃ ← A₀')", mod: 8, start: () => pick([0, 8, 12, 14, 15, 7, 3, 1]), step: x => (x >> 1) | ((1 - (x & 1)) << 3) },
    yukle: { ad: "paralel yüklemeli ikili sayıcı (öncelik: Clear > Load > Count)", mod: 16, start: () => rnd(16), ctl: true,
      step: (x, c) => c.clr ? 0 : c.load ? c.I : c.count ? (x + 1) & 15 : x }
  };
  setupWizard(host, () => {
    const key = pick(Object.keys(TYPES)), T = TYPES[key];
    const a = [T.start()], ctl = [];
    for (let k = 1; k <= N; k++) {
      const c = T.ctl ? { clr: rnd(10) < 1 ? 1 : 0, load: rnd(10) < 2 ? 1 : 0, count: rnd(10) < 7 ? 1 : 0, I: rnd(16) } : null;
      ctl.push(c);
      a[k] = T.step(a[k - 1], c);
    }
    const P = { key, T, a, ctl, ans: {}, modAns: "" };
    P.describe = d => d.append(el("p", null, `${T.ad}. Başlangıç durumu ${bstr(a[0], 4)}. Her saat kenarından sonraki durumu yazın.`));
    return P;
  }, [
    { name: "Durumları yaz",
      help: P => P.T.ctl ? "Her satırda kontrol girişlerine bakın: Clear = 1 ise 0000; değilse Load = 1 ise I yüklenir; değilse Count = 1 ise bir artar; hepsi 0 ise değişmez." : "Her satırda bir önceki durumdan başlayıp sayıcının bir adımını uygulayın.",
      render(body, P) {
        const t = el("table", "ard-t");
        const hr = el("tr");
        hr.append(el("th", null, "Kenar"));
        if (P.T.ctl) hr.append(el("th", null, "Clear"), el("th", null, "Load"), el("th", null, "Count"), el("th", null, "I"));
        range(4).forEach(i => hr.append(el("th", i ? null : "sep", "b" + subd(3 - i))));
        t.append(hr);
        const r0 = el("tr"); r0.append(el("td", "dim", "başta"));
        if (P.T.ctl) r0.append(el("td"), el("td"), el("td"), el("td"));
        range(4).forEach(i => r0.append(el("td", i ? "" : "sep", bitAt(P.a[0], 4, i))));
        t.append(r0);
        for (let k = 1; k <= N; k++) {
          const tr = el("tr"); tr.append(el("td", null, k));
          const c = P.ctl[k - 1];
          if (c) tr.append(el("td", null, c.clr), el("td", c.clr ? "dim" : "", c.load), el("td", c.clr || c.load ? "dim" : "", c.count), el("td", !c.clr && c.load ? "" : "dim", bstr(c.I, 4)));
          range(4).forEach(i => { const td = el("td", i ? "" : "sep"), key = k + "_" + i; td.dataset.k = key; cycleCell(td, ["0", "1"], () => P.ans[key], x => P.ans[key] = x); tr.append(td); });
          t.append(tr);
        }
        body.append(t);
        P.t = t;
      },
      check(P) {
        const w = markCells(P.t, range(N).flatMap(j => range(4).map(i => [(j + 1) + "_" + i, P.ans[(j + 1) + "_" + i] === String(bitAt(P.a[j + 1], 4, i))])));
        return w ? { ok: false, msg: `${w} bit yanlış (kırmızı).` } : { ok: true, msg: "Doğru!" };
      },
      show(P) { range(N).forEach(j => range(4).forEach(i => P.ans[(j + 1) + "_" + i] = String(bitAt(P.a[j + 1], 4, i)))); }
    },
    { name: "Durum sayısı",
      help: P => P.T.ctl ? "Bu sayıcı yalnızca sayarsa (Clear = Load = 0, Count = 1) başa dönmeden önce kaç farklı durumdan geçer?" : "Bu sayıcı başa dönmeden önce kaç farklı durumdan geçer (sayıcının modu)?",
      render(body, P) {
        const row = el("div", "ard-q");
        row.append(el("span", "lbl", "Durum sayısı:"));
        P.inp = numInput(() => P.modAns, x => P.modAns = x);
        row.append(P.inp);
        body.append(row);
      },
      check(P) {
        const ok = +P.modAns === P.T.mod;
        P.inp.classList.toggle("bad", !ok); P.inp.classList.toggle("okc", ok);
        const why = { yukari: "4 bit, 0–15", asagi: "4 bit, 15'ten 0'a", bcd: "0–9", halka: "n flip-flop, n durum", johnson: "n flip-flop, 2n durum", yukle: "4 bit, 0–15" }[P.key];
        return ok ? { ok: true, msg: `Doğru: ${P.T.mod} (${why}).` } : { ok: false, msg: "Yanlış. Bir durumdan başlayıp aynı duruma dönene kadar sayın." };
      },
      show(P) { P.modAns = String(P.T.mod); }
    }
  ]);
};

/* ---------- 11. hafta ekleri: mod-6 dalgalı sayıcı ---------- */
ARD_SIMS.mod6 = sayac(["A2", "A1", "A0"], x => (x + 1) % 6, {
  in: [],
  note: (v, s) => {
    const x = ofBits(s, ["A2", "A1", "A0"]);
    return x === 5
      ? "Sayı 5 (101). Sonraki darbede sayıcı bir an 110'a gelir; A₂A₁ = 11 olunca VEDEĞİL çıkışı 0 olur ve CLR' bütün flip-flopları sıfırlar: 000. 110 durumu yalnızca birkaç nanosaniye görünür."
      : `Sayı ${x}. Sonraki darbede ${x + 1}. Temizleme devresi yalnızca 110 durumunda (A₂ = A₁ = 1) çalışır.`;
  }
});

/* ---------- Alıştırma: dalgalı sayıcıda yayılma gecikmesi ---------- */
// Yukarı sayan dalgalı sayıcıda s → s+1 geçişinde sırayla oluşan ara değerler
function dgGecis(s, n) {
  const out = [];
  let x = s;
  for (let i = 0; i < n; i++) { const bit = (x >> i) & 1; x ^= 1 << i; out.push(x); if (!bit) break; }
  return out;
}
function dgIsaret(inp, ok) { inp.classList.toggle("bad", !ok); inp.classList.toggle("okc", ok); return ok; }
ARD_TUR["dalgali-gecikme"] = host => {
  setupWizard(host, () => {
    let n, s, ara;
    do { n = pick([3, 4, 4, 5]); s = rnd(1 << n); ara = dgGecis(s, n); } while (ara.length < 3);
    const tpd = pick([5, 8, 10, 12, 15, 20, 25]);
    const P = { n, s, ara, tpd, a: {} };
    P.describe = d => d.append(el("p", null, `${n} bitlik yukarı sayan dalgalı sayıcı. Her flip-flopun yayılma gecikmesi tpd = ${tpd} ns. Sayıcı ${bstr(s, n)} (${s}) durumundayken saat darbesi geliyor.`));
    return P;
  }, [
    { name: "Ara değerler",
      help: P => "Darbeden sonra flip-floplar sırayla, birer gecikme arayla tümlenir. Her an sayıcının çıkışında görünen değeri ikili yazın. Bir bit 0'dan 1'e geçince dalga durur.",
      render(body, P) {
        const t = el("table", "ard-t");
        const hr = el("tr"); hr.append(el("th", null, "Zaman"), el("th", "sep", `Çıkış (${P.n} bit, ikili)`)); t.append(hr);
        const tr0 = el("tr"); tr0.append(el("td", null, "0 ns"), el("td", "sep", bstr(P.s, P.n))); t.append(tr0);
        P.inp = P.ara.map((v, k) => {
          const tr = el("tr"); tr.append(el("td", null, `${(k + 1) * P.tpd} ns`));
          const i = numInput(() => P.a["v" + k], x => P.a["v" + k] = x, P.n + 1);
          const td = el("td", "sep"); td.append(i); tr.append(td); t.append(tr); return i;
        });
        body.append(t);
      },
      check(P) {
        const bad = P.ara.filter((v, k) => !dgIsaret(P.inp[k], (P.a["v" + k] || "").replace(/\s/g, "") === bstr(v, P.n))).length;
        return bad ? { ok: false, msg: `${bad} satır yanlış. Önce A₀ tümlenir; A₀ 1'den 0'a geçtiyse bir gecikme sonra A₁ tümlenir, ve böyle sürer.` }
          : { ok: true, msg: `Doğru. Kararlı değer ${bstr((P.s + 1) % (1 << P.n), P.n)}; aradaki ${P.ara.length - 1} değer yalnızca birkaç nanosaniye görünür.` };
      },
      show(P) { P.ara.forEach((v, k) => P.a["v" + k] = bstr(v, P.n)); }
    },
    { name: "Süreler",
      help: P => "Bu geçiş ne kadar sürdü? En kötü durumda (bütün bitler değişirken) ne kadar sürer? Saat periyodu en kötü durum süresinden kısa olamaz.",
      render(body, P) {
        const q = el("div", "ard-q");
        P.inp2 = {};
        [["bu", "Bu geçişin süresi (ns)"], ["kotu", "En kötü durum süresi (ns)"], ["f", "En yüksek saat frekansı (MHz, bir ondalık)"]].forEach(([k, lbl]) => {
          q.append(el("span", "lbl", lbl)); const i = numInput(() => P.a[k], x => P.a[k] = x, 8); P.inp2[k] = i; q.append(i);
        });
        body.append(q);
      },
      check(P) {
        const kotu = P.n * P.tpd, f = 1000 / kotu, fa = parseFloat(String(P.a.f || "").replace(",", "."));
        const ok = [dgIsaret(P.inp2.bu, +P.a.bu === P.ara.length * P.tpd), dgIsaret(P.inp2.kotu, +P.a.kotu === kotu), dgIsaret(P.inp2.f, Math.abs(fa - f) < 0.06)];
        return ok.every(Boolean) ? { ok: true, msg: `Doğru: bu geçiş ${P.ara.length} × ${P.tpd} = ${P.ara.length * P.tpd} ns; en kötü durum ${P.n} × ${P.tpd} = ${kotu} ns; f en çok 1000 / ${kotu} ≈ ${f.toFixed(1)} MHz.` }
          : { ok: false, msg: "Kırmızı kutular yanlış. Süre = tümlenen flip-flop sayısı × tpd; en kötü durumda n flip-flopun hepsi tümlenir. f = 1 / T." };
      },
      show(P) { const kotu = P.n * P.tpd; P.a.bu = String(P.ara.length * P.tpd); P.a.kotu = String(kotu); P.a.f = (1000 / kotu).toFixed(1); }
    },
    { name: "Özet", final: true,
      help: P => "Geçişin zaman çizelgesi:",
      render(body, P) {
        const t = el("table", "ard-t");
        const hr = el("tr"); hr.append(el("th", null, "Zaman"), el("th", "sep", "Çıkış"), el("th", "sep", "Onluk"), el("th", "sep", "Ne oldu?")); t.append(hr);
        const satir = (z, v, ne) => { const tr = el("tr"); tr.append(el("td", null, z), el("td", "sep", bstr(v, P.n)), el("td", "sep", v), el("td", "sep dim", ne)); t.append(tr); };
        satir("0 ns", P.s, "darbe geldi");
        P.ara.forEach((v, k) => satir(`${(k + 1) * P.tpd} ns`, v, `A${subd(k)} tümlendi` + (k === P.ara.length - 1 ? " → kararlı" : " (geçici değer)")));
        body.append(t, el("p", "not", "Bu geçici değerleri çözen bir kod çözücü kısa süreli yanlış darbeler (glitch) üretir. Senkron sayıcıda bütün bitler aynı kenarda değiştiği için bu sorun yoktur."));
      }
    }
  ]);
};

