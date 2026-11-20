/* Hafta 10 — Durum indirgeme, atama ve ardışıl devre tasarımı (Mano, Bölüm 5.7–5.8)
   ard-analiz.js'ten SONRA yüklenir (AV3, sopEval, minTex, optButtons, reachable, ard-tablo yardımcısını kullanır).
   Alıştırmalar: indirgeme, dizi-algilayici, jk-tasarim */
"use strict";

/* ---------- Deneme panelleri ---------- */
// Üç ya da daha fazla ardışık 1 algılayıcı (Moore): D_A = Ax + Bx, D_B = Ax + B'x, y = AB
ARD_SIMS.uc1 = {
  moore: true, in: ["x"], state: ["A", "B"], out: ["y"], names: c => "S" + c,
  ffin: (v, s) => ({ D_A: (s.A & v.x) | (s.B & v.x), D_B: (s.A & v.x) | ((1 - s.B) & v.x) }),
  next: (v, s) => ({ A: (s.A & v.x) | (s.B & v.x), B: (s.A & v.x) | ((1 - s.B) & v.x) }),
  outf: (v, s) => ({ y: s.A & s.B }),
  note: (v, s) => `S${2 * s.A + s.B}: art arda ${Math.min(2 * s.A + s.B, 3)}${2 * s.A + s.B === 3 ? " ya da daha fazla" : ""} tane 1 görüldü.`
};
// JK ile tasarım örneği: J_A = Bx', K_A = Bx, J_B = x, K_B = (A ⊕ x)'
const jkOrnIn = (v, s) => ({ J_A: s.B & (1 - v.x), K_A: s.B & v.x, J_B: v.x, K_B: 1 - (s.A ^ v.x) });
const jkOrnNext = [[0, 1], [2, 1], [2, 3], [3, 0]];   // AB → x = 0, 1
ARD_SIMS.jkOrnek = {
  in: ["x"], state: ["A", "B"],
  ffin: jkOrnIn,
  next: (v, s) => { const f = jkOrnIn(v, s); return { A: ffNext("JK", { J: f.J_A, K: f.K_A }, s.A), B: ffNext("JK", { J: f.J_B, K: f.K_B }, s.B) }; }
};
// 3 bitlik ikili sayıcı, T flip-floplarla: T_A2 = A1A0, T_A1 = A0, T_A0 = 1
ARD_SIMS.sayT = {
  in: [], state: ["A2", "A1", "A0"], labels: { A2: "A_2", A1: "A_1", A0: "A_0" },
  ffin: (v, s) => ({ T_A2: s.A1 & s.A0, T_A1: s.A0, T_A0: 1 }),
  next: (v, s) => ({ A2: s.A2 ^ (s.A1 & s.A0), A1: s.A1 ^ s.A0, A0: 1 - s.A0 }),
  note: (v, s) => `Sayı ${4 * s.A2 + 2 * s.A1 + s.A0}; sonraki ${(4 * s.A2 + 2 * s.A1 + s.A0 + 1) & 7}.`,
  dw: 440, dh: 380
};
// 101 algılayıcı (Mealy, örtüşmeli), 11 kullanılmayan durum: D_A = Bx', D_B = x, y = Ax
ARD_SIMS.dz101 = {
  in: ["x"], state: ["A", "B"], out: ["y"], names: c => ["S0", "S1", "S2", "11"][c],
  next: (v, s) => ({ A: s.B & (1 - v.x), B: v.x }),
  outf: (v, s) => ({ y: s.A & v.x }),
  note: (v, s) => (s.A && s.B ? "Kullanılmayan durum 11! " : "") + `x = ${v.x} → sonraki ${["S0", "S1", "S2", "11"][2 * (s.B & (1 - v.x)) + v.x]}`
};

/* ---------- Sabit diyagramlar (indirgeme örneği) ---------- */
const TAS_SABIT = {
  ilk: { rows: { a: ["a", "b", 0, 0], b: ["c", "d", 0, 0], c: ["a", "d", 0, 0], d: ["e", "f", 0, 1], e: ["a", "f", 0, 1], f: ["g", "f", 0, 1], g: ["a", "f", 0, 1] } },
  son: { rows: { a: ["a", "b", 0, 0], b: ["c", "d", 0, 0], c: ["a", "d", 0, 0], d: ["e", "d", 0, 1], e: ["a", "d", 0, 1] } }
};
function sabitDiagram(svg, rows, extra) {
  const ids = Object.keys(rows);
  const edges = [];
  ids.forEach(s => [0, 1].forEach(x => edges.push({ from: s, to: rows[s][x], label: `${x}/${rows[s][2 + x]}` })));
  drawStateDiagram(svg, Object.assign({ states: ids.map(s => ({ id: s, label: s })), edges, start: ids[0] }, extra || {}));
}
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("svg[data-sabit]").forEach(svg => {
    const d = TAS_SABIT[svg.dataset.sabit]; if (!d) return;
    svg.setAttribute("role", "img");
    sabitDiagram(svg, d.rows);
  });
});

/* ---------- Durum eşdeğerliği ---------- */
// rows: [{n:[s0,s1], o:[y0,y1]}]; dönen: her durumun sınıf numarası
function equivClasses(rows) {
  let cls = rows.map(r => r.o.join(""));
  for (;;) {
    const sig = rows.map((r, i) => cls[i] + "|" + r.n.map(t => cls[t]).join(","));
    const map = new Map(); const nc = sig.map(s => { if (!map.has(s)) map.set(s, map.size); return map.get(s); });
    const same = new Set(nc).size === new Set(cls).size;
    cls = nc.map(String);
    if (same) return nc;
  }
}
// Mano'nun yöntemi: aynı satırları bul, sonrakini sil ve yerine öncekini yaz
function identicalRowSteps(rows, names) {
  const alive = rows.map((r, i) => ({ i, n: r.n.slice(), o: r.o.slice() }));
  const rep = rows.map((_, i) => i), steps = [];
  for (;;) {
    let found = null;
    for (let a = 0; a < alive.length && !found; a++) for (let b = a + 1; b < alive.length && !found; b++) {
      const A = alive[a], B = alive[b];
      if (A.o.join() === B.o.join() && A.n.join() === B.n.join()) found = [A.i, B.i, b];
    }
    if (!found) break;
    const [keep, drop, idx] = found;
    steps.push(`${names[drop]} ile ${names[keep]} satırları aynı: ${names[drop]} silinir, her yerde ${names[keep]} yazılır.`);
    alive.splice(idx, 1);
    alive.forEach(r => r.n = r.n.map(t => t === drop ? keep : t));
    rep.forEach((r, i) => { if (r === drop) rep[i] = keep; });
  }
  return { steps, rep, alive };
}

/* ---------- Alıştırma: durum indirgeme ---------- */
ARD_TUR.indirgeme = host => {
  setupWizard(host, () => {
    for (let tries = 0; tries < 2000; tries++) {
      const k = pick([4, 4, 5]);
      const base = range(k).map(() => ({ n: [rnd(k), rnd(k)], o: [rnd(2), rnd(2)] }));
      if (reachable(base.map(r => r.n), 0).size < k) continue;
      if (new Set(equivClasses(base)).size < k) continue;
      const nd = Math.random() < 0.6 ? 2 : 1;
      const rows = base.map(r => ({ n: r.n.slice(), o: r.o.slice() }));
      const orig = [];
      for (let d = 0; d < nd; d++) {
        const s = rnd(k);
        if (orig.includes(s)) continue;
        orig.push(s);
        const id = rows.length;
        rows.push({ n: rows[s].n.slice(), o: rows[s].o.slice() });
        rows.forEach((r, i) => { if (i !== s) r.n = r.n.map(t => t === s && Math.random() < 0.45 ? id : t); });
      }
      if (rows.length === k) continue;
      // tüm kopyalar gerçekten kullanılsın (bir yerden ok gelsin)
      if (range(rows.length).slice(k).some(id => !rows.some((r, i) => i !== id && r.n.includes(id)))) continue;
      // harf ata (karışık sırada); ilk durum a olsun
      const order = [0, ...shuffle(range(rows.length).slice(1))];
      const letter = []; order.forEach((s, i) => letter[s] = "abcdefg"[i]);
      const byL = order.map(s => rows[s]).map(r => ({ n: r.n.map(t => order.indexOf(t)), o: r.o }));
      const names = range(byL.length).map(i => "abcdefg"[i]);
      const cls = equivClasses(byL);
      const ir = identicalRowSteps(byL, names);
      const irCls = ir.rep.map(String);
      // Mano'nun "aynı satır" yöntemi gerçek eşdeğerliği bulmalı
      const sameP = range(byL.length).every(i => range(byL.length).every(j => (cls[i] === cls[j]) === (irCls[i] === irCls[j])));
      if (!sameP || new Set(cls).size !== k) continue;
      const repOf = i => names[Math.min(...range(byL.length).filter(j => cls[j] === cls[i]))];
      const P = { rows: byL, names, cls, ir, repOf, ans: names.slice(), k };
      P.describe = d => d.append(el("p", null, `${byL.length} durumlu bir Mealy makinesi (giriş x, çıkış y). Eşdeğer durumları bulup tabloyu indirgeyin.`));
      return P;
    }
  }, [
    { name: "Eşdeğer durumları bul",
      help: P => "İki durum, her giriş için <b>aynı çıkışı</b> veriyor ve <b>aynı (ya da eşdeğer) durumlara</b> gidiyorsa eşdeğerdir. Her satırın “Yerine” hücresine, o durumun yerine kullanılacak durumu yazın (tıklayarak seçin). Eşdeğer bir grupta alfabede ilk olan durum kalır; diğerleri ona dönüşür.",
      render(body, P) {
        const t = el("table", "ard-t");
        const g = (txt, n, cls) => { const th = el("th", "grp " + (cls || ""), txt); th.colSpan = n; return th; };
        const h1 = el("tr"); h1.append(el("th"), g("Sonraki durum", 2, "sep"), g("Çıkış y", 2, "sep"), el("th", "sep"));
        const h2 = el("tr"); h2.append(el("th", null, "Şimdiki"), el("th", "sep", "x = 0"), el("th", null, "x = 1"), el("th", "sep", "x = 0"), el("th", null, "x = 1"), el("th", "sep", "Yerine"));
        t.append(h1, h2);
        P.rows.forEach((r, i) => {
          const tr = el("tr");
          tr.append(el("td", null, P.names[i]), el("td", "sep", P.names[r.n[0]]), el("td", null, P.names[r.n[1]]), el("td", "sep", r.o[0]), el("td", null, r.o[1]));
          const td = el("td", "sep"); td.dataset.k = i;
          cycleCell(td, P.names, () => P.ans[i], v => P.ans[i] = v);
          tr.append(td); t.append(tr);
        });
        body.append(t); P.t = t;
      },
      check(P) {
        let wrong = 0;
        P.rows.forEach((_, i) => { const ok = P.ans[i] === P.repOf(i); P.t.querySelector(`td[data-k="${i}"]`).classList.toggle("bad", !ok); if (!ok) wrong++; });
        return wrong ? { ok: false, msg: `${wrong} satır yanlış. Önce satırları tamamen aynı olan durumları arayın; birini silip yerine diğerini yazınca yeni aynı satırlar ortaya çıkabilir.` }
          : { ok: true, msg: `Doğru! ${P.rows.length} durum ${P.k} duruma indi.` };
      },
      show(P) { P.rows.forEach((_, i) => P.ans[i] = P.repOf(i)); }
    },
    { name: "İndirgenmiş tablo", final: true,
      help: P => "Adım adım (Mano'nun yöntemi):",
      render(body, P) {
        const row = el("div", "ard-row");
        const col = el("div", "ard-col");
        const ol = el("ol", "adim"); P.ir.steps.forEach(s => ol.append(el("li", null, s))); col.append(ol);
        const keep = range(P.rows.length).filter(i => P.repOf(i) === P.names[i]);
        const t = el("table", "ard-t");
        const hr = el("tr"); hr.append(el("th", null, "Şimdiki"), el("th", "sep", "x=0"), el("th", null, "x=1"), el("th", "sep", "y (x=0)"), el("th", null, "y (x=1)")); t.append(hr);
        const red = {};
        keep.forEach(i => {
          const r = P.rows[i], tr = el("tr");
          const n0 = P.repOf(r.n[0]), n1 = P.repOf(r.n[1]);
          red[P.names[i]] = [n0, n1, r.o[0], r.o[1]];
          tr.append(el("td", null, P.names[i]), el("td", "sep", n0), el("td", null, n1), el("td", "sep", r.o[0]), el("td", null, r.o[1]));
          t.append(tr);
        });
        col.append(t, el("p", "not", `${P.k} durum için ${Math.ceil(Math.log2(P.k))} flip-flop yeterli (önce ${Math.ceil(Math.log2(P.rows.length))} gerekiyordu).`));
        const svg = sv("svg", { class: "ard-d", "aria-label": "İndirgenmiş durum diyagramı" });
        sabitDiagram(svg, red);
        svg.style.flex = "1 1 18em";
        row.append(col, svg); body.append(row);
      }
    }
  ]);
};

/* ---------- Dizi algılayıcı makinesi ---------- */
function seqMachine(p, mealy) {
  const L = p.length, S = mealy ? L : L + 1;
  const best = (s, cap) => { for (let k = Math.min(s.length, cap); k >= 0; k--) if (s.endsWith(p.slice(0, k))) return k; return 0; };
  const next = [], out = [];
  range(S).forEach(i => {
    next.push([]); out.push(mealy ? [] : (i === L ? 1 : 0));
    ["0", "1"].forEach((x, xi) => {
      const s = p.slice(0, Math.min(i, L)) + x;
      if (mealy) {
        const hit = s.endsWith(p) ? 1 : 0;
        next[i][xi] = best(s, L - 1);
        out[i][xi] = hit;
      } else next[i][xi] = best(s, L);
    });
  });
  return { S, next, out };
}

ARD_TUR["dizi-algilayici"] = host => {
  setupWizard(host, () => {
    const mode = pick(["mealy3", "mealy4", "moore3"]);
    const mealy = mode !== "moore3", L = mode === "mealy4" ? 4 : 3;
    let p;
    do { p = range(L).map(() => rnd(2)).join(""); } while (/^(0+|1+)$/.test(p));
    const M = seqMachine(p, mealy);
    const names = range(M.S).map(i => "S" + i);
    const P = { p, mealy, L, M, names, nx: {}, y: {}, solved: {} };
    // kodlanmış satırlar: m = A B x
    P.rows = range(8).map(m => {
      const s = m >> 1, x = m & 1, used = s < M.S;
      return { m, s, x, used, n: used ? M.next[s][x] : null, y: used ? (mealy ? M.out[s][x] : M.out[s]) : null };
    });
    P.describe = d => d.append(el("p", null, `Giriş x'te ${p} dizisini (örtüşmeli) algılayan bir ${mealy ? "Mealy" : "Moore"} makinesi tasarlayın: dizi tamamlandığında${mealy ? " aynı çevrimde" : " bir sonraki durumda"} y = 1. D flip-flop kullanın.`));
    return P;
  }, [
    { name: "Durum tablosu",
      help: P => `$S_i$: dizinin ilk $i$ bitinin görüldüğü durum (${P.names.map((n, i) => n + " = “" + (P.p.slice(0, Math.min(i, P.L)) || "hiç") + "”").join(", ")}). Bir bit gelince, son gelen bitlerin dizinin en uzun hangi başlangıcıyla bittiğine bakın.${P.mealy ? " Dizi tamamlanınca y = 1 ve eşleşen en uzun ön ek durumuna dönülür." : ""}`,
      render(body, P) {
        const t = el("table", "ard-t");
        const hr = el("tr");
        hr.append(el("th", null, "Şimdiki"));
        if (!P.mealy) hr.append(el("th", null, "y"));
        hr.append(el("th", "sep", "x"), el("th", "sep", "Sonraki"));
        if (P.mealy) hr.append(el("th", null, "y"));
        t.append(hr);
        range(P.M.S).forEach(s => [0, 1].forEach(x => {
          const tr = el("tr");
          const sc = el("td", null, P.names[s]);
          tr.append(sc);
          if (!P.mealy) {
            if (x === 0) { const yc = el("td"); yc.rowSpan = 2; yc.dataset.k = "y" + s; cycleCell(yc, ["0", "1"], () => P.y[s], v => P.y[s] = v); tr.append(yc); }
          } else sc.rowSpan = 1;
          tr.append(el("td", "sep", x));
          const nc = el("td", "sep"); nc.dataset.k = "n" + s + x;
          cycleCell(nc, P.names, () => P.nx[s + "" + x], v => P.nx[s + "" + x] = v);
          tr.append(nc);
          if (P.mealy) { const yc = el("td"); yc.dataset.k = "y" + s + x; cycleCell(yc, ["0", "1"], () => P.y[s + "" + x], v => P.y[s + "" + x] = v); tr.append(yc); }
          t.append(tr);
        }));
        body.append(t); P.t = t;
      },
      check(P) {
        let wrong = 0;
        const mark = (k, ok) => { P.t.querySelector(`td[data-k="${k}"]`).classList.toggle("bad", !ok); if (!ok) wrong++; };
        range(P.M.S).forEach(s => {
          if (!P.mealy) mark("y" + s, P.y[s] === String(P.M.out[s]));
          [0, 1].forEach(x => {
            mark("n" + s + x, P.nx[s + "" + x] === P.names[P.M.next[s][x]]);
            if (P.mealy) mark("y" + s + x, P.y[s + "" + x] === String(P.M.out[s][x]));
          });
        });
        return wrong ? { ok: false, msg: `${wrong} hücre yanlış. Yanlış bit geldiğinde hep S0'a dönülmez: örtüşmeyi unutmayın.` } : { ok: true, msg: "Doğru, durum tablosu tamam." };
      },
      show(P) { range(P.M.S).forEach(s => { if (!P.mealy) P.y[s] = String(P.M.out[s]); [0, 1].forEach(x => { P.nx[s + "" + x] = P.names[P.M.next[s][x]]; if (P.mealy) P.y[s + "" + x] = String(P.M.out[s][x]); }); }); }
    },
    { name: "Atama ve haritalar",
      help: P => `İkili atama: $S_i$ → $AB$ = $i$'nin ikili karşılığı.${P.M.S < 4 ? " 11 kodu kullanılmıyor: o satırlar önemsiz (X)." : ""} D flip-flopta $D_A = A(t+1)$, $D_B = B(t+1)$. Haritaları doldurup gruplayın.`,
      render(body, P) {
        const row = el("div", "ard-row");
        const t = el("table", "ard-t");
        const hr = el("tr"); hr.append(el("th", null, "A"), el("th", null, "B"), el("th", null, "x"), el("th", "sep", "A(t+1)"), el("th", null, "B(t+1)"));
        t.append(hr);
        P.rows.forEach(r => {
          const tr = el("tr");
          tr.append(el("td", null, r.s >> 1), el("td", null, r.s & 1), el("td", null, r.x),
            el("td", "sep", r.used ? r.n >> 1 : "X"), el("td", null, r.used ? r.n & 1 : "X"));
          t.append(tr);
        });
        const maps = el("div", "ard-kmaps");
        [["D_A", 1], ["D_B", 0]].forEach(([nm, bit]) => {
          const on = P.rows.filter(r => r.used && ((r.n >> bit) & 1)).map(r => r.m);
          const dc = P.rows.filter(r => !r.used).map(r => r.m);
          const d = el("div", "kmap");
          d.dataset.vars = "A,B,x"; d.dataset.minterms = on.join(","); if (dc.length) d.dataset.dontcares = dc.join(",");
          maps.append(d);
          setupKmap(d, { name: nm.replace("_", "_{") + "}", onSolved: () => P.solved[nm] = true });
        });
        row.append(t, maps); body.append(row);
      },
      check(P) {
        const left = ["D_A", "D_B"].filter(x => !P.solved[x]);
        return left.length ? { ok: false, msg: `${left.join(", ")} haritası henüz çözülmedi.` } : { ok: true, msg: "Doğru. Şimdi çıkış denklemi." };
      },
      show(P) { P.solved.D_A = P.solved.D_B = true; }
    },
    { name: "Çıkış",
      help: P => P.mealy ? "Mealy: y, şimdiki durum ve girişin fonksiyonu ($A, B, x$)." : "Moore: y yalnızca durumun fonksiyonu ($A, B$).",
      render(body, P) {
        const d = el("div", "kmap");
        if (P.mealy) {
          d.dataset.vars = "A,B,x";
          d.dataset.minterms = P.rows.filter(r => r.used && r.y).map(r => r.m).join(",");
          const dc = P.rows.filter(r => !r.used).map(r => r.m); if (dc.length) d.dataset.dontcares = dc.join(",");
        } else {
          d.dataset.vars = "A,B";
          d.dataset.minterms = range(P.M.S).filter(s => P.M.out[s]).join(",");
          const dc = range(4).filter(s => s >= P.M.S); if (dc.length) d.dataset.dontcares = dc.join(",");
        }
        body.append(d);
        setupKmap(d, { name: "y", onSolved: () => P.solved.y = true });
      },
      check(P) { return P.solved.y ? { ok: true, msg: "Doğru. Devre tamam: son adımda deneyin." } : { ok: false, msg: "Haritayı çözüp “Çözümü kontrol et” ile doğrulayın." }; },
      show(P) { P.solved.y = true; }
    },
    { name: "Deneyin", final: true,
      help: P => "Denklemler ve devre. x'e diziyi bit bit verip her bitten sonra saat verin:",
      render(body, P) {
        const dc = P.rows.filter(r => !r.used).map(r => r.m);
        const eA = minTex(3, P.rows.filter(r => r.used && (r.n >> 1)).map(r => r.m), dc, AV3);
        const eB = minTex(3, P.rows.filter(r => r.used && (r.n & 1)).map(r => r.m), dc, AV3);
        const eY = P.mealy ? minTex(3, P.rows.filter(r => r.used && r.y).map(r => r.m), dc, AV3)
          : minTex(2, range(P.M.S).filter(s => P.M.out[s]), range(4).filter(s => s >= P.M.S), ["A", "B"]);
        const row = el("div", "ard-row");
        const col = el("div", "ard-col");
        [["D_A", eA], ["D_B", eB], ["y", eY]].forEach(([l, e]) => { const q = el("div", "ard-eq"); tex(q, l + " = " + e); col.append(q); });
        const key = "_dizi" + (++ardMarker);
        const M = P.M, mealy = P.mealy;
        ARD_SIMS[key] = {
          in: ["x"], state: ["A", "B"], out: ["y"], moore: !mealy,
          names: c => c < M.S ? "S" + c : "11",
          skip: c => c >= M.S,
          next: (v, s) => { const c = 2 * s.A + s.B; if (c >= M.S) return { A: 0, B: 0 }; const n = M.next[c][v.x]; return { A: n >> 1, B: n & 1 }; },
          outf: (v, s) => { const c = 2 * s.A + s.B; if (c >= M.S) return { y: 0 }; return { y: mealy ? M.out[c][v.x] : M.out[c] }; },
          note: (v, s) => `Durum S${2 * s.A + s.B}: “${P.p.slice(0, Math.min(2 * s.A + s.B, P.L))}” görüldü.`
        };
        const sim = el("div", "ard-sim"); sim.dataset.sim = key;
        col.append(sim);
        const svg = sv("svg", { class: "ard-durum", "data-sim": key });
        svg.style.flex = "1 1 18em";
        row.append(col, svg); body.append(row);
        setupClocked(sim); setupSimDiagram(svg);
      }
    }
  ]);
};

/* ---------- Alıştırma: JK ya da T flip-floplarla tasarım ---------- */
ARD_TUR["jk-tasarim"] = host => {
  setupWizard(host, () => {
    let next;
    do { next = range(4).map(() => [rnd(4), rnd(4)]); } while (reachable(next, 0).size < 4 || new Set(next.flat()).size < 3);
    const type = pick(["JK", "JK", "T", "D", "SR"]);
    const cols = ["A", "B"].flatMap(f => FF_IN[type].map(i => ({ f, i, name: i + "_" + f })));
    const rows = range(8).map(m => {
      const s = m >> 1, x = m & 1, n = next[s][x];
      const ex = {};
      cols.forEach(c => { const b = c.f === "A" ? 1 : 0; ex[c.name] = ffExcite(type, (s >> b) & 1, (n >> b) & 1)[c.i]; });
      return { m, s, x, n, ex };
    });
    const P = { next, type, cols, rows, ans: {}, solved: {} };
    P.describe = d => d.append(el("p", null, `Verilen durum tablosunu ${type} flip-floplarla gerçekleyin (durumlar AB, giriş x).`));
    return P;
  }, [
    { name: "Uyarma sütunları",
      help: P => `Her satırda A'nın ve B'nin geçişine bakın, ${P.type} uyarma tablosundan girişleri yazın (0, 1 ya da X).`,
      render(body, P) {
        const t = el("table", "ard-t");
        const hr = el("tr");
        hr.append(el("th", null, "A"), el("th", null, "B"), el("th", null, "x"), el("th", "sep", "A(t+1)"), el("th", null, "B(t+1)"), ...P.cols.map((c, j) => thSub(j ? null : "sep", c.name)));
        t.append(hr);
        P.rows.forEach(r => {
          const tr = el("tr");
          tr.append(el("td", null, r.s >> 1), el("td", null, r.s & 1), el("td", null, r.x), el("td", "sep", r.n >> 1), el("td", null, r.n & 1));
          P.cols.forEach((c, j) => {
            const td = el("td", j ? "" : "sep"); td.dataset.k = r.m + c.name;
            cycleCell(td, ["0", "1", "X"], () => P.ans[r.m + c.name], v => P.ans[r.m + c.name] = v);
            tr.append(td);
          });
          t.append(tr);
        });
        body.append(t); P.t = t;
      },
      check(P) {
        let wrong = 0;
        P.rows.forEach(r => P.cols.forEach(c => { const ok = P.ans[r.m + c.name] === r.ex[c.name]; P.t.querySelector(`td[data-k="${r.m + c.name}"]`).classList.toggle("bad", !ok); if (!ok) wrong++; }));
        return wrong ? { ok: false, msg: `${wrong} hücre yanlış.${P.type === "JK" ? " Q = 0 iken K = X, Q = 1 iken J = X." : P.type === "SR" ? " SR: 0→0: S=0 R=X, 0→1: S=1 R=0, 1→0: S=0 R=1, 1→1: S=X R=0." : P.type === "D" ? " D = Q(t+1)." : " T = 1 yalnızca bit değişiyorsa."}` } : { ok: true, msg: "Doğru. Şimdi sütunları sadeleştirin." };
      },
      show(P) { P.rows.forEach(r => P.cols.forEach(c => P.ans[r.m + c.name] = r.ex[c.name])); }
    },
    { name: "Haritalar",
      help: P => "Her flip-flop girişi $A, B, x$'in fonksiyonu; X'ler önemsiz terimdir.",
      render(body, P) {
        const box = el("div", "ard-kmaps");
        P.cols.forEach(c => {
          const d = el("div", "kmap");
          d.dataset.vars = "A,B,x";
          d.dataset.minterms = P.rows.filter(r => r.ex[c.name] === "1").map(r => r.m).join(",");
          const dc = P.rows.filter(r => r.ex[c.name] === "X").map(r => r.m); if (dc.length) d.dataset.dontcares = dc.join(",");
          box.append(d);
          setupKmap(d, { name: c.name.replace("_", "_{") + "}", onSolved: () => P.solved[c.name] = true });
        });
        body.append(box);
      },
      check(P) { const left = P.cols.filter(c => !P.solved[c.name]); return left.length ? { ok: false, msg: `${left.length} harita henüz çözülmedi.` } : { ok: true, msg: "Doğru." }; },
      show(P) { P.cols.forEach(c => P.solved[c.name] = true); }
    },
    { name: "Sonuç", final: true,
      help: P => "Flip-flop giriş denklemleri:",
      render(body, P) {
        const row = el("div", "ard-row"), col = el("div", "ard-col");
        P.cols.forEach(c => {
          const e = el("div", "ard-eq");
          tex(e, c.name.replace("_", "_{") + "} = " + minTex(3, P.rows.filter(r => r.ex[c.name] === "1").map(r => r.m), P.rows.filter(r => r.ex[c.name] === "X").map(r => r.m), AV3));
          col.append(e);
        });
        const svg = sv("svg", { class: "ard-d", "aria-label": "Durum diyagramı" });
        const edges = [];
        range(4).forEach(s => [0, 1].forEach(x => edges.push({ from: s, to: P.next[s][x], label: String(x) })));
        drawStateDiagram(svg, { states: range(4).map(c => ({ id: c, label: bstr(c, 2) })), edges, start: 0 });
        svg.style.flex = "1 1 18em";
        row.append(col, svg); body.append(row);
      }
    }
  ]);
};

/* =====================================================================
   GENİŞLETME (10. hafta): implikasyon tablosu, atama, Mealy tasarımı,
   JK yukarı/aşağı sayıcı, kendini başlatma
   ===================================================================== */
// İmplikasyon tablosu örneği: 6 durum; b, c, e döngüsel olarak birbirine bağlı ve eşdeğer
TAS_SABIT.imp6 = { rows: { a: ["f", "b", 0, 1], b: ["c", "c", 0, 1], c: ["e", "b", 0, 1], d: ["a", "c", 1, 0], e: ["c", "e", 0, 1], f: ["d", "f", 0, 0] } };
TAS_SABIT.imp4 = { rows: { a: ["f", "b", 0, 1], b: ["b", "b", 0, 1], d: ["a", "b", 1, 0], f: ["d", "f", 0, 0] } };

// 110 algılayıcı (Mealy, örtüşmeli): S0 = 00, S1 = 01 (“1”), S2 = 10 (“11”), 11 kullanılmaz
// D_A = Ax + Bx, D_B = A'B'x, y = Ax'
ARD_SIMS.m110 = {
  in: ["x"], state: ["A", "B"], out: ["y"], names: c => ["S0", "S1", "S2", "11"][c],
  ffin: (v, s) => ({ D_A: (s.A & v.x) | (s.B & v.x), D_B: (1 - s.A) & (1 - s.B) & v.x }),
  next: (v, s) => ({ A: (s.A & v.x) | (s.B & v.x), B: (1 - s.A) & (1 - s.B) & v.x }),
  outf: (v, s) => ({ y: s.A & (1 - v.x) }),
  note: (v, s) => (s.A && s.B ? "Kullanılmayan durum 11! " : "") + ["S0: henüz 1 yok", "S1: son bit 1", "S2: son iki bit 11", ""][2 * s.A + s.B]
};

// 2 bitlik yukarı/aşağı sayıcı (x = 0 yukarı, x = 1 aşağı), JK ile: J_A = K_A = B ⊕ x, J_B = K_B = 1
const tasUDin = (v, s) => ({ J_A: s.B ^ v.x, K_A: s.B ^ v.x, J_B: 1, K_B: 1 });
ARD_SIMS.jkUD = {
  in: ["x"], state: ["A", "B"], ffin: tasUDin,
  next: (v, s) => { const f = tasUDin(v, s); return { A: ffNext("JK", { J: f.J_A, K: f.K_A }, s.A), B: ffNext("JK", { J: f.J_B, K: f.K_B }, s.B) }; },
  note: (v, s) => `Sayı ${2 * s.A + s.B}; ${v.x ? "aşağı" : "yukarı"} sayılıyor → ${(2 * s.A + s.B + (v.x ? 3 : 1)) & 3}`
};

// 3 bitlik Johnson sayıcı 000 → 001 → 011 → 111 → 110 → 100; 010 ve 101 kullanılmaz
ARD_SIMS.johnson3 = {
  in: [], state: ["A", "B", "C"],
  ffin: (v, s) => ({ D_A: s.B, D_B: s.C, D_C: 1 - s.A }),
  next: (v, s) => ({ A: s.B, B: s.C, C: 1 - s.A }),
  note: (v, s) => ([2, 5].includes(4 * s.A + 2 * s.B + s.C) ? "Kullanılmayan durum! " : "") + `Durum ${s.A}${s.B}${s.C}`,
  dw: 460, dh: 400
};
// Düzeltilmiş: D_C = A' + B'C → 010 → 101 → 011 (ana döngüye girer)
ARD_SIMS.johnson3d = {
  in: [], state: ["A", "B", "C"],
  ffin: (v, s) => ({ D_A: s.B, D_B: s.C, D_C: (1 - s.A) | ((1 - s.B) & s.C) }),
  next: (v, s) => ({ A: s.B, B: s.C, C: (1 - s.A) | ((1 - s.B) & s.C) }),
  note: (v, s) => ([2, 5].includes(4 * s.A + 2 * s.B + s.C) ? "Kullanılmayan durum: bir iki saatte ana döngüye döner. " : "") + `Durum ${s.A}${s.B}${s.C}`,
  dw: 460, dh: 400
};
// Johnson diyagramları: ana döngü altıgen üzerinde, kullanılmayan 010 ve 101 ortada
(() => {
  const pos = {}, dongu = [0, 1, 3, 7, 6, 4];
  dongu.forEach((c, i) => { const a = (-90 + 60 * i) * Math.PI / 180; pos[c] = [230 + 160 * Math.cos(a), 200 + 160 * Math.sin(a)]; });
  pos[2] = [180, 200]; pos[5] = [280, 200];
  ARD_SIMS.johnson3.pos = pos; ARD_SIMS.johnson3d.pos = pos;
})();

