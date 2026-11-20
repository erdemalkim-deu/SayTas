/* Hafta 9 — Saatli ardışıl devre analizi (Mano, Bölüm 5.5)
   Alıştırmalar: analiz, giris-dizisi
   Ayrıca: <table class="ard-t ard-tablo" data-sim="id"></table> → ARD_SIMS tanımından durum tablosu
   (def.ffin(v, s) verilirse flip-flop giriş sütunları da eklenir). Bu yardımcı ard-tasarim.js'te de kullanılır. */
"use strict";

/* ---------- Ortak yardımcılar (ard-tasarim.js de kullanır) ---------- */
const AV3 = ["A", "B", "x"];                       // bit sırası: A = 4, B = 2, x = 1
const sopEval = (sop, m) => sop.some(c => (m & c.mask) === c.value) ? 1 : 0;
const sopTex = (sop, vars) => sop.length ? sop.map(c => termTex(c, vars || AV3)).join(" + ") : "0";
function randCube(bits) {                          // bits: kullanılabilecek bit maskeleri, ör. [4, 2, 1]
  const k = Math.random() < 0.45 ? 1 : 2;
  const chosen = shuffle(bits.slice()).slice(0, Math.min(k, bits.length));
  const mask = chosen.reduce((a, b) => a | b, 0);
  const value = chosen.reduce((a, b) => a | (Math.random() < 0.5 ? b : 0), 0);
  return { mask, value };
}
function randSop(bits, maxTerms) {
  const n = 1 + (Math.random() < 0.4 && maxTerms > 1 ? 1 : 0);
  const out = [];
  for (let i = 0; i < n; i++) {
    const c = randCube(bits);
    if (!out.some(o => o.mask === c.mask && o.value === c.value)) out.push(c);
  }
  return out;
}
// Alt indisli başlık hücresi: "J_A" → J<sub>A</sub>
function thSub(cls, name) { const th = el("th", cls); th.innerHTML = String(name).replace(/_\{?(\w+)\}?/g, "<sub>$1</sub>"); return th; }
// En sade çarpımlar toplamı (tex)
function minTex(n, on, dc, vars) {
  const best = minimalCover(n, new Set(on), new Set(dc || []));
  return best.cover.length ? best.cover.map(c => termTex(c, vars)).join(" + ") : "0";
}
// Seçenek düğmeleri (Mealy/Moore gibi)
function optButtons(list, get, set) {
  const box = el("div", "wz-opts");
  list.forEach(([key, title, sub]) => {
    const b = el("button", "opt");
    b.type = "button";
    b.setAttribute("aria-pressed", get() === key ? "true" : "false");
    b.append(el("span", "opt-t", title));
    if (sub) b.append(el("span", null, sub));
    b.addEventListener("click", () => { set(key); box.querySelectorAll(".opt").forEach(o => o.setAttribute("aria-pressed", "false")); b.setAttribute("aria-pressed", "true"); });
    box.append(b);
  });
  return box;
}
// Durum tablosu: ARD_SIMS tanımından
function stateTableFromSim(t, def) {
  const k = def.state.length, ni = def.in.length, L = b => uni((def.labels && def.labels[b]) || b);
  const outs = def.out || [];
  const ffNames = def.ffin ? Object.keys(def.ffin(Object.fromEntries(def.in.map(b => [b, 0])), Object.fromEntries(def.state.map(b => [b, 0])))) : [];
  const g = (txt, n, cls) => { const th = el("th", "grp " + (cls || ""), txt); th.colSpan = n; return th; };
  const h1 = el("tr"), h2 = el("tr");
  h1.append(g("Şimdiki durum", k));
  if (ni) h1.append(g("Giriş", ni, "sep"));
  if (ffNames.length) h1.append(g("Flip-flop girişleri", ffNames.length, "sep"));
  h1.append(g("Sonraki durum", k, "sep"));
  if (outs.length) h1.append(g("Çıkış", outs.length, "sep"));
  def.state.forEach(b => h2.append(el("th", null, L(b))));
  def.in.forEach((b, i) => h2.append(el("th", i ? null : "sep", L(b))));
  ffNames.forEach((b, i) => h2.append(thSub(i ? null : "sep", b)));
  def.state.forEach((b, i) => h2.append(el("th", i ? null : "sep", L(b))));
  outs.forEach((b, i) => h2.append(el("th", i ? null : "sep", L(b))));
  t.append(h1, h2);
  const rows = [];
  range(1 << k).forEach(sc => {
    if (def.skip && def.skip(sc)) return;
    range(1 << ni).forEach(ic => {
      const s = {}, v = {};
      def.state.forEach((b, i) => s[b] = bitAt(sc, k, i));
      def.in.forEach((b, i) => v[b] = bitAt(ic, ni, i));
      const nx = def.next(v, s), o = def.outf ? def.outf(v, s) : {};
      const tr = el("tr");
      def.state.forEach(b => tr.append(el("td", null, s[b])));
      def.in.forEach((b, i) => tr.append(el("td", i ? null : "sep", v[b])));
      if (ffNames.length) { const f = def.ffin(v, s); ffNames.forEach((b, i) => tr.append(el("td", i ? null : "sep", f[b]))); }
      def.state.forEach((b, i) => tr.append(el("td", i ? null : "sep", nx[b] == null ? "?" : nx[b])));
      outs.forEach((b, i) => tr.append(el("td", i ? null : "sep", o[b] == null ? "X" : o[b])));
      t.append(tr);
      rows.push([sc, ic, tr]);
    });
  });
  // deneme paneliyle eşle: o anki durum ve giriş satırı vurgulanır
  const id = t.dataset.sim;
  (ardSimListeners[id] = ardSimListeners[id] || []).push((code, v) => {
    const ic = def.in.reduce((a, b) => a * 2 + (v[b] ? 1 : 0), 0);
    rows.forEach(([sc, i, tr]) => tr.classList.toggle("now", sc === code && i === ic));
  });
}
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("table.ard-tablo[data-sim]").forEach(t => { const d = ARD_SIMS[t.dataset.sim]; if (d) stateTableFromSim(t, d); });
});

/* ---------- Deneme panelleri (Mano'nun örnekleri) ---------- */
// D flip-floplu Mealy devresi: A(t+1) = Ax + Bx, B(t+1) = A'x, y = (A + B)x'
ARD_SIMS.manoD = {
  in: ["x"], state: ["A", "B"], out: ["y"],
  next: (v, s) => ({ A: (s.A & v.x) | (s.B & v.x), B: (1 - s.A) & v.x }),
  outf: (v, s) => ({ y: (s.A | s.B) & (1 - v.x) }),
  note: (v, s, o, nx) => `Şimdiki durum AB = ${s.A}${s.B}, x = ${v.x}: y = ${o.y}; kenardan sonra AB = ${nx.A}${nx.B}.`
};
// Tek D flip-flop, iki giriş: D_A = A ⊕ x ⊕ y
ARD_SIMS.dxor = {
  in: ["x", "y"], state: ["A"],
  ffin: (v, s) => ({ D_A: s.A ^ v.x ^ v.y }),
  next: (v, s) => ({ A: s.A ^ v.x ^ v.y }),
  note: (v, s) => `D_A = A ⊕ x ⊕ y = ${s.A} ⊕ ${v.x} ⊕ ${v.y} = ${s.A ^ v.x ^ v.y}`
};
// JK flip-floplu devre: J_A = B, K_A = Bx', J_B = x', K_B = A ⊕ x
const manoJKin = (v, s) => ({ J_A: s.B, K_A: s.B & (1 - v.x), J_B: 1 - v.x, K_B: s.A ^ v.x });
ARD_SIMS.manoJK = {
  in: ["x"], state: ["A", "B"],
  ffin: manoJKin,
  next: (v, s) => { const f = manoJKin(v, s); return { A: ffNext("JK", { J: f.J_A, K: f.K_A }, s.A), B: ffNext("JK", { J: f.J_B, K: f.K_B }, s.B) }; },
  note: (v, s) => { const f = manoJKin(v, s); return `J_A K_A = ${f.J_A}${f.K_A}, J_B K_B = ${f.J_B}${f.K_B}`; }
};
// T flip-floplu Moore devresi: T_A = Bx, T_B = x, y = AB
ARD_SIMS.manoT = {
  moore: true, in: ["x"], state: ["A", "B"], out: ["y"],
  ffin: (v, s) => ({ T_A: s.B & v.x, T_B: v.x }),
  next: (v, s) => ({ A: s.A ^ (s.B & v.x), B: s.B ^ v.x }),
  outf: (v, s) => ({ y: s.A & s.B }),
  note: (v, s) => v.x ? `x = 1: sayar. Şimdi ${2 * s.A + s.B}, sonra ${(2 * s.A + s.B + 1) & 3}.` : "x = 0: durum değişmez."
};

/* ---------- Dalga biçimi: Moore devresi (manoT) ---------- */
(() => {
  const N = 8, x = [0, 1, 1, 0, 1, 1, 1, 0, 1], A = [0], B = [0], y = [0];
  for (let k = 1; k <= N; k++) {
    A[k] = A[k - 1] ^ (B[k - 1] & x[k]); B[k] = B[k - 1] ^ x[k]; y[k] = A[k] & B[k];
  }
  ARD_DALGA.manoT = { N, rows: [{ name: "Clk", kind: "clock" }, { name: "x", kind: "in", v: x }, { name: "A", kind: "out", v: A }, { name: "B", kind: "out", v: B }, { name: "y", kind: "out", v: y }] };
})();

/* ---------- Rastgele makine üretimi ---------- */
function reachable(next, start) {
  const seen = new Set([start]), st = [start];
  while (st.length) { const s = st.pop(); next[s].forEach(t => { if (!seen.has(t)) { seen.add(t); st.push(t); } }); }
  return seen;
}

/* ---------- Alıştırma: devre analizi ---------- */
ARD_TUR.analiz = host => {
  setupWizard(host, () => {
    const type = pick(["D", "JK", "T", "SR"]);       // tür önce seçilir: her tür eşit olasılıklı
    for (let tries = 0; tries < 2000; tries++) {
      const mealy = Math.random() < 0.5;
      const eqs = {};
      ["A", "B"].forEach(f => FF_IN[type].forEach(i => eqs[i + "_" + f] = randSop([4, 2, 1], type === "D" ? 2 : 1)));
      const ysop = mealy ? [Object.assign(randCube([4, 2]), {}), null].filter(Boolean).map(c => ({ mask: c.mask | 1, value: c.value | (Math.random() < 0.5 ? 1 : 0) })) : randSop([4, 2], 2);
      const rows = range(8).map(m => {
        const A = (m >> 2) & 1, B = (m >> 1) & 1;
        const fin = {};
        Object.keys(eqs).forEach(k => fin[k] = sopEval(eqs[k], m));
        const g = f => { const o = {}; FF_IN[type].forEach(i => o[i] = fin[i + "_" + f]); return o; };
        return { m, A, B, x: m & 1, fin, nA: ffNext(type, g("A"), A), nB: ffNext(type, g("B"), B), y: sopEval(ysop, m) };
      });
      if (rows.some(r => r.nA == null || r.nB == null)) continue;   // SR: S = R = 1 olan satır kabul edilmez
      const next = range(4).map(s => [0, 1].map(x => { const r = rows[s * 2 + x]; return r.nA * 2 + r.nB; }));
      const reach = reachable(next, 0);
      if (reach.size < 3) continue;
      const ys = new Set(rows.filter(r => reach.has(r.A * 2 + r.B)).map(r => r.y));
      if (ys.size < 2) continue;
      if (new Set(rows.map(r => r.nA)).size < 2 || new Set(rows.map(r => r.nB)).size < 2) continue;
      const P = { type, mealy, eqs, ysop, rows, next, ins: {}, ns: {}, model: null };
      P.inNames = Object.keys(eqs);
      P.describe = d => {
        d.append(el("p", null, `${type} flip-floplu bir devre: durum değişkenleri A, B; giriş x; çıkış y.`));
        [...P.inNames.map(k => [k, eqs[k]]), ["y", ysop]].forEach(([k, s]) => {
          const f = el("span", "km-func"); tex(f, k.replace(/_(\w)/, "_{$1}") + " = " + sopTex(s)); d.append(f);
        });
      };
      return P;
    }
  }, [
    { name: "Flip-flop girişleri",
      help: P => "Her satırda giriş denklemlerini hesaplayın. Hücreye tıklayınca 0/1 değişir.",
      render(body, P) {
        const t = el("table", "ard-t");
        const hr = el("tr");
        hr.append(el("th", null, "A"), el("th", null, "B"), el("th", null, "x"), ...P.inNames.map((k, i) => thSub(i ? null : "sep", k)));
        t.append(hr);
        P.rows.forEach(r => {
          const tr = el("tr");
          tr.append(el("td", null, r.A), el("td", null, r.B), el("td", null, r.x));
          P.inNames.forEach((k, i) => {
            const td = el("td", i ? "" : "sep"); td.dataset.k = r.m + k;
            cycleCell(td, ["0", "1"], () => P.ins[r.m + k], v => P.ins[r.m + k] = v);
            tr.append(td);
          });
          t.append(tr);
        });
        body.append(t); P.t1 = t;
      },
      check(P) {
        let wrong = 0;
        P.rows.forEach(r => P.inNames.forEach(k => {
          const ok = P.ins[r.m + k] === String(r.fin[k]);
          P.t1.querySelector(`td[data-k="${r.m + k}"]`).classList.toggle("bad", !ok); if (!ok) wrong++;
        }));
        return wrong ? { ok: false, msg: `${wrong} hücre yanlış ya da boş. Her çarpım terimi, değişkenleri doğru değerdeyken 1'dir.` } : { ok: true, msg: "Doğru. Şimdi bu girişlerle sonraki durumu bulun." };
      },
      show(P) { P.rows.forEach(r => P.inNames.forEach(k => P.ins[r.m + k] = String(r.fin[k]))); }
    },
    { name: "Durum tablosu",
      help: P => `Her satırda flip-flopların karakteristik tablosunu uygulayın (${P.type}: $${FF_CHAR_TEX[P.type]}$) ve çıkışı hesaplayın.`,
      render(body, P) {
        const t = el("table", "ard-t");
        const hr = el("tr");
        hr.append(el("th", null, "A"), el("th", null, "B"), el("th", null, "x"), ...P.inNames.map((k, i) => thSub(i ? "dim" : "sep dim", k)),
          el("th", "sep", "A(t+1)"), el("th", null, "B(t+1)"), el("th", "sep", "y"));
        t.append(hr);
        P.rows.forEach(r => {
          const tr = el("tr");
          tr.append(el("td", null, r.A), el("td", null, r.B), el("td", null, r.x), ...P.inNames.map((k, i) => el("td", i ? "dim" : "sep dim", r.fin[k])));
          ["nA", "nB", "y"].forEach(c => {
            const td = el("td", c === "nB" ? "" : "sep"); td.dataset.k = r.m + c;
            cycleCell(td, ["0", "1"], () => P.ns[r.m + c], v => P.ns[r.m + c] = v);
            tr.append(td);
          });
          t.append(tr);
        });
        body.append(t); P.t2 = t;
      },
      check(P) {
        let wrong = 0;
        P.rows.forEach(r => ["nA", "nB", "y"].forEach(c => {
          const ok = P.ns[r.m + c] === String(r[c]);
          P.t2.querySelector(`td[data-k="${r.m + c}"]`).classList.toggle("bad", !ok); if (!ok) wrong++;
        }));
        return wrong ? { ok: false, msg: `${wrong} hücre yanlış ya da boş.${P.type === "JK" ? " JK: 00 korur, 01 sıfırlar, 10 kurar, 11 tümler." : P.type === "T" ? " T = 1 ise durum tümlenir." : P.type === "SR" ? " SR: 00 korur, 01 sıfırlar, 10 kurar (11 bu devrede hiç oluşmaz)." : " D flip-flopta sonraki durum D'ye eşittir."}` }
          : { ok: true, msg: "Doğru, durum tablosu tamam." };
      },
      show(P) { P.rows.forEach(r => ["nA", "nB", "y"].forEach(c => P.ns[r.m + c] = String(r[c]))); }
    },
    { name: "Model",
      help: P => "Bu devre Mealy mi, Moore mu? Çıkış denklemine bakın.",
      render(body, P) { body.append(optButtons([["mealy", "Mealy", "Çıkış, şimdiki duruma ve girişe bağlı"], ["moore", "Moore", "Çıkış yalnızca şimdiki duruma bağlı"]], () => P.model, k => P.model = k)); },
      check(P) {
        if (!P.model) return { ok: false, msg: "Bir seçenek işaretleyin." };
        const want = P.mealy ? "mealy" : "moore";
        return P.model === want ? { ok: true, msg: P.mealy ? "Doğru: y denkleminde x var, Mealy. Diyagramda çıkış oklara yazılır (x/y)." : "Doğru: y yalnızca A ve B'ye bağlı, Moore. Diyagramda çıkış durumun içine yazılır." }
          : { ok: false, msg: "Tekrar bakın: y denkleminde x geçiyor mu?" };
      },
      show(P) { P.model = P.mealy ? "mealy" : "moore"; }
    },
    { name: "Durum diyagramı", final: true,
      help: P => "Tablodaki her satır diyagramda bir oktur. Durum denklemleri haritalarla sadeleştirilmiş hâlde:",
      render(body, P) {
        const row = el("div", "ard-row");
        const svg = sv("svg", { class: "ard-d", role: "img", "aria-label": "Durum diyagramı" });
        const states = range(4).map(c => ({ id: c, label: bstr(c, 2), out: P.mealy ? null : String(P.rows[c * 2].y) }));
        const edges = [];
        range(4).forEach(s => [0, 1].forEach(x => edges.push({ from: s, to: P.next[s][x], label: P.mealy ? `${x}/${P.rows[s * 2 + x].y}` : String(x) })));
        drawStateDiagram(svg, { states, edges, start: 0 });
        svg.style.flex = "1 1 20em";
        const col = el("div", "ard-col");
        const eq = (lhs, on) => { const e = el("div", "ard-eq"); tex(e, lhs + " = " + minTex(3, on, [], AV3)); col.append(e); };
        eq("A(t+1)", P.rows.filter(r => r.nA).map(r => r.m));
        eq("B(t+1)", P.rows.filter(r => r.nB).map(r => r.m));
        col.append(el("p", "not", P.mealy ? "Mealy: okların üzerinde giriş/çıkış (x/y)." : "Moore: daire içinde durum ve altında çıkış; oklarda yalnızca giriş."));
        row.append(svg, col);
        body.append(row);
      }
    }
  ]);
};

/* ---------- Alıştırma: giriş dizisi izleme ---------- */
ARD_TUR["giris-dizisi"] = host => {
  const N = 8;
  setupWizard(host, () => {
    for (let tries = 0; tries < 500; tries++) {
      const mealy = Math.random() < 0.5;
      const next = range(4).map(() => [rnd(4), rnd(4)]);
      if (reachable(next, 0).size < 4) continue;
      const out = mealy ? range(4).map(() => [rnd(2), rnd(2)]) : range(4).map(() => rnd(2));
      const flat = mealy ? out.flat() : out;
      if (new Set(flat).size < 2) continue;
      const xs = range(N).map(() => rnd(2));
      const path = [0];
      const ys = [];
      xs.forEach((x, k) => { const s = path[k]; ys.push(mealy ? out[s][x] : out[s]); path.push(next[s][x]); });
      if (new Set(path).size < 3) continue;
      const names = ["00", "01", "10", "11"];
      const P = { mealy, next, out, xs, path, ys, names, nx: [], y: [] };
      P.describe = d => d.append(el("p", null, `${mealy ? "Mealy" : "Moore"} makinesi, başlangıç durumu 00. Giriş dizisi x = ${xs.join(" ")}.`));
      return P;
    }
  }, [
    { name: "Dizi boyunca izle",
      help: P => "Her saat çevriminde: şimdiki durumdan x okunu izleyin, çıkışı ve sonraki durumu yazın. Bir satırın sonraki durumu, bir alt satırın şimdiki durumu olur." + (P.mealy ? "" : " Moore'da çıkış, şimdiki durumun içinde yazandır."),
      render(body, P) {
        const row = el("div", "ard-row");
        const svg = sv("svg", { class: "ard-d", role: "img", "aria-label": "Durum diyagramı" });
        const states = range(4).map(c => ({ id: c, label: P.names[c], out: P.mealy ? null : String(P.out[c]) }));
        const edges = [];
        range(4).forEach(s => [0, 1].forEach(x => edges.push({ from: s, to: P.next[s][x], label: P.mealy ? `${x}/${P.out[s][x]}` : String(x) })));
        drawStateDiagram(svg, { states, edges, start: 0 });
        svg.style.flex = "1 1 18em";
        const t = el("table", "ard-t");
        const hr = el("tr");
        hr.append(el("th", null, "Çevrim"), el("th", null, "Şimdiki"), el("th", null, "x"), el("th", "sep", "y"), el("th", null, "Sonraki"));
        t.append(hr);
        const pres = [];
        const sync = () => range(N).forEach(k => { if (k) pres[k].textContent = P.nx[k - 1] ?? "?"; });
        range(N).forEach(k => {
          const tr = el("tr");
          const pc = el("td", null, k ? (P.nx[k - 1] ?? "?") : "00");
          pres.push(pc);
          const yc = el("td", "sep"), nc = el("td");
          yc.dataset.k = "y" + k; nc.dataset.k = "n" + k;
          cycleCell(yc, ["0", "1"], () => P.y[k], v => P.y[k] = v);
          cycleCell(nc, P.names, () => P.nx[k], v => P.nx[k] = v, sync);
          tr.append(el("td", "dim", k + 1), pc, el("td", null, P.xs[k]), yc, nc);
          t.append(tr);
        });
        P.t = t;
        row.append(t, svg);
        body.append(row);
      },
      check(P) {
        let wrong = 0, first = null;
        range(N).forEach(k => {
          const okY = P.y[k] === String(P.ys[k]), okN = P.nx[k] === P.names[P.path[k + 1]];
          P.t.querySelector(`td[data-k="y${k}"]`).classList.toggle("bad", !okY);
          P.t.querySelector(`td[data-k="n${k}"]`).classList.toggle("bad", !okN);
          if (!okY || !okN) { wrong++; if (first == null) first = k + 1; }
        });
        return wrong ? { ok: false, msg: `${wrong} çevrimde hata var; ilki ${first}. çevrimde. O satırın şimdiki durumundan çıkan x = ${P.xs[first - 1]} okunu bulun.` }
          : { ok: true, msg: "Doğru! Çıkış dizisi tamam." };
      },
      show(P) { range(N).forEach(k => { P.y[k] = String(P.ys[k]); P.nx[k] = P.names[P.path[k + 1]]; }); }
    },
    { name: "Özet", final: true,
      help: P => "Durum ve çıkış dizileri:",
      render(body, P) {
        const col = el("div", "ard-col");
        const t = el("table", "ard-t");
        const r = (h, a) => { const tr = el("tr"); tr.append(el("th", null, h), ...a.map(v => el("td", null, v))); t.append(tr); };
        r("x", P.xs); r("Durum", P.path.slice(0, N).map(s => P.names[s])); r("y", P.ys); r("Sonraki", P.path.slice(1).map(s => P.names[s]));
        col.append(t, el("p", "not", P.mealy
          ? "Mealy makinesinde çıkış, girişe de bağlı olduğu için x değişince çevrimin ortasında değişebilir; doğru değer saat kenarından hemen önce okunur."
          : "Moore makinesinde çıkış yalnızca duruma bağlıdır; yalnızca saat kenarlarında değişir ve çevrim boyunca sabittir."));
        body.append(col);
      }
    }
  ]);
};

/* =====================================================================
   GENİŞLETME (9. hafta): ek analiz örnekleri ve serbest zamanlı dalgalar
   <svg class="ard-dalga" data-anserbest="ad"></svg> → AN_SERBEST[ad]
   ===================================================================== */
// İkinci JK örneği (Moore): J_A = x, K_A = B', J_B = A, K_B = x', y = A'B
const anJK2in = (v, s) => ({ J_A: v.x, K_A: 1 - s.B, J_B: s.A, K_B: 1 - v.x });
ARD_SIMS.jk2 = {
  moore: true, in: ["x"], state: ["A", "B"], out: ["y"], ffin: anJK2in,
  next: (v, s) => { const f = anJK2in(v, s); return { A: ffNext("JK", { J: f.J_A, K: f.K_A }, s.A), B: ffNext("JK", { J: f.J_B, K: f.K_B }, s.B) }; },
  outf: (v, s) => ({ y: (1 - s.A) & s.B })
};
// T flip-floplu Mealy örneği: T_A = x', T_B = A + x, y = ABx
const anT2in = (v, s) => ({ T_A: 1 - v.x, T_B: s.A | v.x });
ARD_SIMS.t2 = {
  in: ["x"], state: ["A", "B"], out: ["y"], ffin: anT2in,
  next: (v, s) => { const f = anT2in(v, s); return { A: s.A ^ f.T_A, B: s.B ^ f.T_B }; },
  outf: (v, s) => ({ y: s.A & s.B & v.x })
};
// SR flip-floplu örnek (Moore): S_A = Bx, R_A = x', S_B = A'x, R_B = A, y = AB
const anSR2in = (v, s) => ({ S_A: s.B & v.x, R_A: 1 - v.x, S_B: (1 - s.A) & v.x, R_B: s.A });
ARD_SIMS.sr2 = {
  moore: true, in: ["x"], state: ["A", "B"], out: ["y"], ffin: anSR2in,
  next: (v, s) => { const f = anSR2in(v, s); return { A: ffNext("SR", { S: f.S_A, R: f.R_A }, s.A), B: ffNext("SR", { S: f.S_B, R: f.R_B }, s.B) }; },
  outf: (v, s) => ({ y: s.A & s.B })
};
// "Ne yapıyor?" örneği: D_A = Bx, D_B = x, y = A (Moore)
ARD_SIMS.d11 = {
  moore: true, in: ["x"], state: ["A", "B"], out: ["y"],
  ffin: (v, s) => ({ D_A: s.B & v.x, D_B: v.x }),
  next: (v, s) => ({ A: s.B & v.x, B: v.x }),
  outf: (v, s) => ({ y: s.A }),
  note: (v, s) => `B = son gelen giriş (${s.B}); A = son iki giriş de 1 miydi? (${s.A})`
};
// Tahtada D örneği (Mealy): D_A = A ⊕ B, D_B = A' + x, y = A'Bx'
ARD_SIMS.dtah = {
  in: ["x"], state: ["A", "B"], out: ["y"],
  ffin: (v, s) => ({ D_A: s.A ^ s.B, D_B: (1 - s.A) | v.x }),
  next: (v, s) => ({ A: s.A ^ s.B, B: (1 - s.A) | v.x }),
  outf: (v, s) => ({ y: (1 - s.A) & s.B & (1 - v.x) })
};

/* ---------- Serbest zamanlı dalga çizici ---------- */
const AN_SERBEST = {};
const anDeger = (pts, t) => { let v = pts[0][1]; for (const [u, w] of pts) { if (u <= t + 1e-9) v = w; else break; } return v; };
function anDalgaCiz(svg, spec) {
  svg.replaceChildren();
  const LW = 40, U = spec.U || 50, RH = 36, top = 20, T = spec.T;
  const W = LW + U * T + 12, H = top + RH * spec.rows.length + 18;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.style.maxWidth = Math.round(W * 1.6) + "px";
  const g = sv("g", {}, svg), X = t => LW + U * t;
  (spec.edges || []).forEach((t, i) => { sv("line", { x1: X(t), y1: top - 6, x2: X(t), y2: H - 14, class: "edge" }, g); svText(g, X(t), top - 8, String(i + 1), "middle", "lb tiny"); });
  (spec.bands || []).forEach(b => sv("rect", { x: X(b.t1), y: top + RH * b.row + 2, width: X(b.t2) - X(b.t1), height: RH - 4, class: "w-unk" }, g));
  spec.rows.forEach((r, ri) => {
    const y0 = top + RH * ri, hi = y0 + 7, lo = y0 + RH - 9;
    svText(g, 6, (hi + lo) / 2 + 4, r.name, "start", "lb");
    const pts = r.pts.concat([[T, 0]]);
    let d = "";
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, v] = pts[i], b = pts[i + 1][0]; if (b <= a) continue;
      const yy = v ? hi : lo;
      d += (d ? "L" : "M") + `${X(a)} ${yy}L${X(b)} ${yy}`;
    }
    sv("path", { d, class: "wave" + (r.out ? " out" : "") }, g);
  });
  (spec.marks || []).forEach(m => svText(g, X(m.t), H - 4, m.text, "middle", "lb tiny"));
}
// Bir ARD_SIMS tanımını, verilen x dalgasıyla N kenar boyunca çalıştırıp dalgaları üretir
function anSimDalga(def, xPts, N) {
  const clk = [[0, 0]]; for (let k = 1; k <= N; k++) clk.push([k, 1], [k + 0.5, 0]);
  const st = [{ A: 0, B: 0 }];
  for (let k = 1; k <= N; k++) st.push(def.next({ x: anDeger(xPts, k - 1e-3) }, st[k - 1]));
  const stAt = t => st[Math.min(N, Math.floor(t + 1e-9))];
  const kes = [...new Set([0, ...xPts.map(p => p[0]), ...range(N).map(k => k + 1)])].sort((a, b) => a - b);
  const seri = f => { const p = []; kes.forEach(t => { const v = f(t); if (!p.length || p[p.length - 1][1] !== v) p.push([t, v]); }); return p; };
  return {
    clk, st,
    A: seri(t => stAt(t).A), B: seri(t => stAt(t).B),
    y: seri(t => def.outf({ x: anDeger(xPts, t) }, stAt(t)).y)
  };
}
(() => {
  const N = 8, edges = range(N).map(k => k + 1);
  // x her çevrimin ortasında değişir: kenar k'da görülen değer xs[k - 1]
  const xs = [1, 1, 0, 1, 1, 1, 0, 0];
  const xPts = [[0, xs[0]]]; for (let k = 1; k < N; k++) if (xs[k] !== xs[k - 1]) xPts.push([k + 0.5, xs[k]]);
  const m = anSimDalga(ARD_SIMS.manoD, xPts, N);
  AN_SERBEST.mealyDizi = { T: N + 1, edges, rows: [{ name: "Clk", pts: m.clk }, { name: "x", pts: xPts }, { name: "A", pts: m.A, out: true }, { name: "B", pts: m.B, out: true }, { name: "y", pts: m.y, out: true }] };
  const d = anSimDalga(ARD_SIMS.d11, xPts, N);
  AN_SERBEST.mooreDizi = { T: N + 1, edges, rows: [{ name: "Clk", pts: d.clk }, { name: "x", pts: xPts }, { name: "A", pts: d.A, out: true }, { name: "B", pts: d.B, out: true }, { name: "y", pts: d.y, out: true }] };
  // Geçici değer: 01 durumunda x kısa süre 0'a düşüyor
  const gPts = [[0, 1], [1.6, 0], [1.75, 1], [3.5, 0]];
  const gN = 4, g = anSimDalga(ARD_SIMS.manoD, gPts, gN);
  AN_SERBEST.glitch = { T: gN + 1, U: 70, edges: range(gN).map(k => k + 1), rows: [{ name: "Clk", pts: g.clk }, { name: "x", pts: gPts }, { name: "A", pts: g.A, out: true }, { name: "B", pts: g.B, out: true }, { name: "y", pts: g.y, out: true }],
    bands: [{ row: 4, t1: 1.6, t2: 1.75 }], marks: [{ t: 1.68, text: "geçici" }, { t: 3.75, text: "geçerli" }] };
})();
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("svg[data-anserbest]").forEach(svg => { const d = AN_SERBEST[svg.dataset.anserbest]; if (d) { svg.setAttribute("role", "img"); anDalgaCiz(svg, d); } });
});

