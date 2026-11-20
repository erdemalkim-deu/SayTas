/* Hafta 8 — Mandallar ve flip-floplar (Mano, Bölüm 5.1–5.4)
   Alıştırmalar: zamanlama, uyarma, donusum */
"use strict";

/* ---------- Deneme panelleri ---------- */
ARD_SIMS.srmandal = {
  live: true, in: ["S", "R"], state: ["Q"], out: ["Qn"], labels: { Qn: "Q'" },
  next: (v, s) => ({ Q: v.S && v.R ? 0 : v.S ? 1 : v.R ? 0 : s.Q }),
  outf: (v, s) => ({ Qn: v.S && v.R ? 0 : 1 - s.Q }),
  note: v => v.S && v.R ? "S = R = 1: VEYADEĞİL mandalda Q = Q' = 0 olur; ikisi birden 0'a dönünce sonuç belirsizdir. Bu giriş yasaktır."
    : v.S ? "S = 1: kur (set), Q = 1." : v.R ? "R = 1: sıfırla (reset), Q = 0." : "S = R = 0: durum korunur (bellek)."
};
ARD_SIMS.dmandal = {
  live: true, in: ["En", "D"], state: ["Q"], out: ["Qn"], labels: { Qn: "Q'", En: "En" },
  next: (v, s) => ({ Q: v.En ? v.D : s.Q }),
  outf: (v, s) => ({ Qn: 1 - (v.En ? v.D : s.Q) }),
  note: v => v.En ? "En = 1: mandal saydamdır, Q girişi izler (Q = D)." : "En = 0: mandal kilitli, D ne olursa olsun Q korunur."
};
const ffSim = type => ({
  in: FF_IN[type], state: ["Q"], out: ["Qn"], labels: { Qn: "Q'" },
  next: (v, s) => ({ Q: ffNext(type, v, s.Q) }),
  outf: (v, s) => ({ Qn: 1 - s.Q }),
  undefinedMsg: "S = R = 1 yasak: SR flip-flopta sonraki durum tanımsızdır.",
  note: (v, s, o, nx) => {
    if (nx.Q == null) return "S = R = 1 yasak giriş.";
    const act = nx.Q === s.Q ? "korunur" : (nx.Q ? "1 olur" : "0 olur");
    const why = { D: `D = ${v.D}`, T: v.T ? "T = 1: tümlenir" : "T = 0: değişmez",
      JK: v.J && v.K ? "J = K = 1: tümlenir" : v.J ? "J = 1: kurulur" : v.K ? "K = 1: sıfırlanır" : "J = K = 0: değişmez",
      SR: v.S ? "S = 1: kurulur" : v.R ? "R = 1: sıfırlanır" : "S = R = 0: değişmez" }[type];
    return `${why}. Bir sonraki yükselen kenarda Q ${act}.`;
  }
});
ARD_SIMS.dff = ffSim("D");
ARD_SIMS.jkff = ffSim("JK");
ARD_SIMS.tff = ffSim("T");
ARD_SIMS.srff = ffSim("SR");

/* ---------- Sabit dalga biçimi: D flip-flop ---------- */
(() => {
  const D = [0, 1, 1, 0, 0, 1, 0, 1, 1], Q = [0];
  for (let k = 1; k <= 8; k++) Q[k] = D[k];
  ARD_DALGA.dff = { N: 8, rows: [{ name: "Clk", kind: "clock" }, { name: "D", kind: "in", v: D }, { name: "Q", kind: "out", v: Q }] };
  const J = [0, 1, 0, 1, 0, 1, 0, 0, 1], K = [0, 0, 0, 1, 1, 1, 1, 0, 0], Q2 = [0];
  for (let k = 1; k <= 8; k++) Q2[k] = ffNext("JK", { J: J[k], K: K[k] }, Q2[k - 1]);
  ARD_DALGA.jkff = { N: 8, rows: [{ name: "Clk", kind: "clock" }, { name: "J", kind: "in", v: J }, { name: "K", kind: "in", v: K }, { name: "Q", kind: "out", v: Q2 }] };
})();

/* ---------- Alıştırma: zamanlama diyagramı ---------- */
ARD_TUR.zamanlama = host => {
  const N = 8;
  setupWizard(host, () => {
    const type = pick(["D", "T", "JK", "SR"]);
    const names = FF_IN[type];
    const ins = {};
    names.forEach(n => ins[n] = [0]);
    for (let k = 1; k <= N; k++) {
      if (type === "SR") { const c = pick([[0, 0], [1, 0], [0, 1], [1, 0], [0, 1]]); ins.S[k] = c[0]; ins.R[k] = c[1]; }
      else names.forEach(n => ins[n][k] = rnd(2));
    }
    names.forEach(n => ins[n][0] = ins[n][1]);
    const q = [rnd(2)];
    for (let k = 1; k <= N; k++) { const iv = {}; names.forEach(n => iv[n] = ins[n][k]); q[k] = ffNext(type, iv, q[k - 1]); }
    const P = { type, names, ins, q, ans: [q[0], ...Array(N).fill(null)], bad: new Set() };
    P.describe = d => {
      const f = el("span", "km-func"); tex(f, FF_CHAR_TEX[type]);
      d.append(el("p", null, `Pozitif kenar tetiklemeli ${type === "SR" ? "SR" : type} flip-flop. Başlangıçta Q = ${q[0]}.`), f);
    };
    return P;
  }, [
    { name: "Q dalgasını çiz",
      help: P => "Her yükselen kenarda (kesikli çizgiler) girişlere bakın ve o kenardan sonraki $Q$ değerini seçin: Q satırındaki aralığa tıklayınca 0/1 değişir.",
      render(body, P, api) {
        const svg = sv("svg", { class: "ard-w", role: "img", "aria-label": "Zamanlama diyagramı" });
        const draw = () => drawWaves(svg, [
          { name: "Clk", kind: "clock" },
          ...P.names.map(n => ({ name: n, kind: "in", v: P.ins[n] })),
          { name: "Q", kind: "out", v: P.ans, edit: true, bad: P.bad }
        ], N, { onToggle: (ri, k) => { P.ans[k] = P.ans[k] === 1 ? 0 : 1; P.bad.delete(k); draw(); } });
        draw();
        P.redraw = draw;
        body.append(svg);
      },
      check(P) {
        P.bad = new Set(range(N + 1).filter(k => k > 0 && P.ans[k] !== P.q[k]));
        const empty = P.ans.filter(x => x == null).length;
        P.redraw();
        if (!P.bad.size) return { ok: true, msg: "Doğru! Q yalnızca saat kenarlarında değişir." };
        const first = Math.min(...P.bad);
        return { ok: false, msg: `${P.bad.size} aralık yanlış${empty ? " ya da boş" : ""}. İlk hata ${first}. kenardan sonra: o kenardaki girişlere ve bir önceki Q'ya bakın.` };
      },
      show(P) { P.ans = P.q.slice(); P.bad = new Set(); }
    },
    { name: "Kenar kenar açıklama", final: true,
      help: P => "Her kenarda flip-flopun ne yaptığı:",
      render(body, P) {
        const t = el("table", "ard-t");
        const hr = el("tr");
        hr.append(el("th", null, "Kenar"), ...P.names.map(n => el("th", null, n)), el("th", null, "Önceki Q"), el("th", null, "İşlem"), el("th", null, "Yeni Q"));
        t.append(hr);
        for (let k = 1; k <= N; k++) {
          const iv = {}; P.names.forEach(n => iv[n] = P.ins[n][k]);
          const q0 = P.q[k - 1], q1 = P.q[k];
          const op = { D: `Q ← D`, T: iv.T ? "tümle" : "değişmez", JK: iv.J && iv.K ? "tümle" : iv.J ? "kur" : iv.K ? "sıfırla" : "değişmez", SR: iv.S ? "kur" : iv.R ? "sıfırla" : "değişmez" }[P.type];
          const tr = el("tr");
          tr.append(el("td", null, k), ...P.names.map(n => el("td", null, iv[n])), el("td", null, q0), el("td", "dim", op), el("td", null, q1));
          t.append(tr);
        }
        const svg = sv("svg", { class: "ard-w", role: "img", "aria-label": "Doğru zamanlama diyagramı" });
        drawWaves(svg, [{ name: "Clk", kind: "clock" }, ...P.names.map(n => ({ name: n, kind: "in", v: P.ins[n] })), { name: "Q", kind: "out", v: P.q }], N);
        const row = el("div", "ard-row");
        row.append(t, svg);
        svg.style.flex = "1 1 22em";
        body.append(row);
      }
    }
  ]);
};

/* ---------- Alıştırma: uyarma tablosu (iki flip-flop, rastgele geçişler) ---------- */
ARD_TUR.uyarma = host => {
  setupWizard(host, () => {
    const type = pick(["JK", "T", "SR", "D", "JK", "T", "SR"]);
    const nxt = range(4).map(() => rnd(4));
    if (new Set(nxt).size < 3) nxt[rnd(4)] = (nxt[0] + 1) & 3;
    const cols = ["A", "B"].flatMap(f => FF_IN[type].map(i => ({ f, i, name: i + "_" + f })));
    const P = { type, nxt, cols, ans: {}, bad: new Set() };
    P.want = (row, c) => {
      const q = bitAt(row, 2, c.f === "A" ? 0 : 1), q1 = bitAt(nxt[row], 2, c.f === "A" ? 0 : 1);
      return ffExcite(type, q, q1)[c.i];
    };
    P.describe = d => d.append(el("p", null, `İki ${type} flip-flop (A ve B) verilen geçişleri yapacak. Her satır için flip-flop girişlerini bulun.`));
    return P;
  }, [
    { name: "Uyarma tablosunu hatırla",
      help: P => `${P.type} flip-flopun uyarma tablosu: $Q(t)$ ve $Q(t+1)$ verildiğinde gereken girişler. Hücrelere tıklayarak 0, 1 ya da X seçin.`,
      render(body, P) {
        P.ex = P.ex || {};
        const t = el("table", "ard-t");
        const hr = el("tr");
        hr.append(el("th", null, "Q(t)"), el("th", null, "Q(t+1)"), ...FF_IN[P.type].map(i => el("th", "sep", i)));
        t.append(hr);
        range(4).forEach(r => {
          const q = r >> 1, q1 = r & 1, tr = el("tr");
          tr.append(el("td", null, q), el("td", null, q1));
          FF_IN[P.type].forEach(i => {
            const td = el("td", "sep"); const key = r + i;
            cycleCell(td, ["0", "1", "X"], () => P.ex[key], x => P.ex[key] = x);
            td.dataset.k = key;
            tr.append(td);
          });
          t.append(tr);
        });
        body.append(t);
        P.exTable = t;
      },
      check(P) {
        let wrong = 0;
        range(4).forEach(r => FF_IN[P.type].forEach(i => {
          const ok = P.ex[r + i] === ffExcite(P.type, r >> 1, r & 1)[i];
          const td = P.exTable.querySelector(`td[data-k="${r + i}"]`);
          td.classList.toggle("bad", !ok);
          if (!ok) wrong++;
        }));
        return wrong ? { ok: false, msg: `${wrong} hücre yanlış. ${P.type === "JK" ? "İpucu: Q = 0 iken K'nin, Q = 1 iken J'nin önemi yoktur." : P.type === "SR" ? "İpucu: S = R = 1 kullanılamaz; değişmeyen durumda bir giriş X olabilir." : P.type === "D" ? "İpucu: D flip-flopta giriş her zaman Q(t+1)'e eşittir." : "İpucu: T = 1 yalnızca durum değişecekse."}` }
          : { ok: true, msg: "Doğru. Şimdi bu tabloyu iki flip-flop için kullanın." };
      },
      show(P) { range(4).forEach(r => FF_IN[P.type].forEach(i => P.ex[r + i] = ffExcite(P.type, r >> 1, r & 1)[i])); }
    },
    { name: "Girişleri doldur",
      help: P => "Her satırda önce A'nın, sonra B'nin geçişine bakın ($Q(t) \\to Q(t+1)$) ve uyarma tablosundan girişleri yazın.",
      render(body, P) {
        const t = el("table", "ard-t");
        const h1 = el("tr");
        const g = (txt, n, cls) => { const th = el("th", "grp " + (cls || ""), txt); th.colSpan = n; return th; };
        h1.append(g("Şimdiki", 2), g("Sonraki", 2, "sep"), g("Flip-flop girişleri", P.cols.length, "sep"));
        const h2 = el("tr");
        h2.append(el("th", null, "A"), el("th", null, "B"), el("th", "sep", "A"), el("th", null, "B"));
        P.cols.forEach((c, j) => h2.append(elSub("th", j === 0 ? "sep" : null, c.name)));
        t.append(h1, h2);
        range(4).forEach(r => {
          const tr = el("tr");
          tr.append(el("td", null, bitAt(r, 2, 0)), el("td", null, bitAt(r, 2, 1)), el("td", "sep", bitAt(P.nxt[r], 2, 0)), el("td", null, bitAt(P.nxt[r], 2, 1)));
          P.cols.forEach((c, j) => {
            const td = el("td", j === 0 ? "sep" : ""), key = r + c.name;
            td.dataset.k = key;
            cycleCell(td, ["0", "1", "X"], () => P.ans[key], x => P.ans[key] = x);
            tr.append(td);
          });
          t.append(tr);
        });
        body.append(t);
        P.table = t;
      },
      check(P) {
        let wrong = 0;
        range(4).forEach(r => P.cols.forEach(c => {
          const ok = P.ans[r + c.name] === P.want(r, c);
          P.table.querySelector(`td[data-k="${r + c.name}"]`).classList.toggle("bad", !ok);
          if (!ok) wrong++;
        }));
        return wrong ? { ok: false, msg: `${wrong} hücre yanlış (kırmızı). Her flip-flopu ayrı düşünün: yalnızca kendi Q(t) → Q(t+1) geçişine bakın.` }
          : { ok: true, msg: "Doğru! Bu sütunlar Karnaugh haritalarıyla sadeleştirilince flip-flop giriş denklemleri elde edilir (sayıcı tasarımı)." };
      },
      show(P) { range(4).forEach(r => P.cols.forEach(c => P.ans[r + c.name] = P.want(r, c))); }
    },
    { name: "Haritalar", final: true,
      help: P => "Her giriş sütunu $A, B$'nin bir fonksiyonudur (X'ler önemsiz). İsterseniz sadeleştirin:",
      render(body, P) {
        const box = el("div", "ard-kmaps");
        P.cols.forEach(c => {
          const on = [], dc = [];
          range(4).forEach(r => { const w = P.want(r, c); if (w === "1") on.push(r); else if (w === "X") dc.push(r); });
          const d = el("div", "kmap");
          d.dataset.vars = "A,B"; d.dataset.minterms = on.join(","); if (dc.length) d.dataset.dontcares = dc.join(",");
          box.append(d);
          setupKmap(d, { name: c.name.replace("_", "_{") + "}" });
        });
        body.append(box);
      }
    }
  ]);
};

/* ---------- Alıştırma: flip-flop dönüşümü ---------- */
ARD_TUR.donusum = host => {
  const pairs = [["JK", "D"], ["T", "D"], ["SR", "D"], ["D", "JK"], ["T", "JK"], ["D", "T"], ["JK", "T"], ["SR", "JK"], ["SR", "T"]];
  setupWizard(host, () => {
    const [want, have] = pick(pairs);
    const wi = FF_IN[want], hi = FF_IN[have];
    const vars = [...wi, "Q"], n = vars.length;
    const rows = range(1 << n).map(m => {
      const iv = {}; wi.forEach((x, i) => iv[x] = bitAt(m, n, i));
      const q = m & 1, q1 = ffNext(want, iv, q);
      const ex = q1 == null ? Object.fromEntries(hi.map(x => [x, "X"])) : ffExcite(have, q, q1);
      return { m, iv, q, q1, ex };
    });
    const P = { want, have, wi, hi, vars, n, rows, ans: {}, solved: {} };
    P.describe = d => d.append(el("p", null, `Elinizde yalnızca ${have} flip-flop var. Onu ve ek kapılarla bir ${want} flip-flop gerçekleyin.`));
    return P;
  }, [
    { name: "Tabloyu doldur",
      help: P => `Her satırda ${P.want} flip-flopun $Q(t+1)$ değerini bulun, sonra bu geçiş için ${P.have} flip-flopun girişini uyarma tablosundan yazın.${P.want === "SR" ? " $S = R = 1$ satırları hiç oluşmaz: hepsi X." : ""}`,
      render(body, P) {
        const t = el("table", "ard-t");
        const hr = el("tr");
        P.wi.forEach(x => hr.append(el("th", null, x)));
        hr.append(el("th", null, "Q(t)"), el("th", "sep", "Q(t+1)"), ...P.hi.map((x, j) => el("th", j ? null : "sep", x)));
        t.append(hr);
        P.rows.forEach(r => {
          const tr = el("tr");
          P.wi.forEach(x => tr.append(el("td", null, r.iv[x])));
          tr.append(el("td", null, r.q));
          const qc = el("td", "sep"); qc.dataset.k = r.m + "q";
          cycleCell(qc, ["0", "1", "X"], () => P.ans[r.m + "q"], x => P.ans[r.m + "q"] = x);
          tr.append(qc);
          P.hi.forEach((x, j) => {
            const td = el("td", j ? "" : "sep"); td.dataset.k = r.m + x;
            cycleCell(td, ["0", "1", "X"], () => P.ans[r.m + x], v => P.ans[r.m + x] = v);
            tr.append(td);
          });
          t.append(tr);
        });
        body.append(t);
        P.table = t;
      },
      check(P) {
        let wrong = 0;
        P.rows.forEach(r => {
          const wq = r.q1 == null ? "X" : String(r.q1);
          const mark = (k, ok) => { P.table.querySelector(`td[data-k="${k}"]`).classList.toggle("bad", !ok); if (!ok) wrong++; };
          mark(r.m + "q", P.ans[r.m + "q"] === wq);
          P.hi.forEach(x => mark(r.m + x, P.ans[r.m + x] === r.ex[x]));
        });
        return wrong ? { ok: false, msg: `${wrong} hücre yanlış. Önce ${P.want} için Q(t+1)'i, sonra ${P.have} uyarma tablosunu kullanın.` }
          : { ok: true, msg: "Doğru. Şimdi her giriş sütununu Karnaugh haritasıyla sadeleştirin." };
      },
      show(P) { P.rows.forEach(r => { P.ans[r.m + "q"] = r.q1 == null ? "X" : String(r.q1); P.hi.forEach(x => P.ans[r.m + x] = r.ex[x]); }); }
    },
    { name: "Sadeleştir",
      help: P => `${P.hi.length > 1 ? "Her" : "Bu"} giriş için haritayı doldurup gruplayın. Değişkenler: $${P.vars.join(", ")}$.`,
      render(body, P) {
        const box = el("div", "ard-kmaps");
        P.hi.forEach(x => {
          const on = P.rows.filter(r => r.ex[x] === "1").map(r => r.m), dc = P.rows.filter(r => r.ex[x] === "X").map(r => r.m);
          const d = el("div", "kmap");
          d.dataset.vars = P.vars.join(","); d.dataset.minterms = on.join(","); if (dc.length) d.dataset.dontcares = dc.join(",");
          box.append(d);
          setupKmap(d, { name: x, onSolved: () => { P.solved[x] = true; } });
        });
        body.append(box);
      },
      check(P) {
        const left = P.hi.filter(x => !P.solved[x]);
        return left.length ? { ok: false, msg: `${left.join(", ")} haritası henüz çözülmedi (haritadaki “Çözümü kontrol et” ile doğrulayın).` }
          : { ok: true, msg: "Doğru. Denklemler hazır." };
      },
      show(P) { P.hi.forEach(x => P.solved[x] = true); }
    },
    { name: "Sonuç", final: true,
      help: P => `${P.have} flip-flopun girişleri, ${P.want} girişleri ve $Q$'nun fonksiyonu olarak:`,
      render(body, P) {
        const col = el("div", "ard-col");
        P.hi.forEach(x => {
          const on = new Set(P.rows.filter(r => r.ex[x] === "1").map(r => r.m)), dc = new Set(P.rows.filter(r => r.ex[x] === "X").map(r => r.m));
          const best = minimalCover(P.n, on, dc);
          const e = el("div", "ard-eq");
          tex(e, x + " = " + (best.cover.length ? best.cover.map(c => termTex(c, P.vars)).join(" + ") : "0"));
          col.append(e);
        });
        col.append(el("p", "not", `Kontrol: karakteristik denklem ${P.want} için ${FF_CHAR[P.want]}. Bulduğunuz devre her saat kenarında bu denklemi sağlamalıdır.`));
        body.append(col);
      }
    }
  ]);
};

/* =====================================================================
   GENİŞLETME (8. hafta): serbest zamanlı dalga biçimleri ve ek paneller
   <svg class="ard-dalga ff-serbest" data-serbest="ad"></svg>  → FF_SERBEST[ad]
   ===================================================================== */
const FF_SERBEST = {};
// pts: [[t, v], ...] (v: 0, 1 ya da null = belirsiz); t anındaki değer (sağdan sürekli)
const ffDeger = (pts, t) => { let v = pts[0][1]; for (const [u, w] of pts) { if (u <= t + 1e-9) v = w; else break; } return v; };
// saat: yükselen kenarlar k = 1..N, yüksek seviye [k, k + 0.5)
const ffSaat = (N, dusuk) => { const p = [[0, dusuk ? 1 : 0]]; for (let k = 1; k <= N; k++) p.push([k, 1], [k + 0.5, 0]); if (dusuk) p.splice(1, 0, [0.5, 0]); return p; };
// Bir çıkışın parçalı değerini, verilen değişim anlarında kural(t, önceki) ile hesaplar
function ffHesapla(anlar, kural, ilk) {
  const ts = [...new Set(anlar.map(t => +t.toFixed(4)))].sort((a, b) => a - b);
  const pts = [[0, ilk]]; let q = ilk;
  ts.forEach(t => { const y = kural(t, q); if (y !== q) { pts.push([t, y]); q = y; } });
  return pts;
}
function ffSerbestCiz(svg, spec) {
  svg.replaceChildren();
  const LW = 64, U = spec.U || 52, RH = 38, top = 20, T = spec.T;
  const W = LW + U * T + 12, H = top + RH * spec.rows.length + 8;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.style.maxWidth = Math.round(W * 1.6) + "px";
  const g = sv("g", {}, svg), X = t => LW + U * t;
  (spec.edges || []).forEach((t, i) => {
    sv("line", { x1: X(t), y1: top - 6, x2: X(t), y2: H - 4, class: "edge" }, g);
    if (spec.edgeLabels !== false) svText(g, X(t), top - 8, String(i + 1), "middle", "lb tiny");
  });
  spec.rows.forEach((r, ri) => {
    const y0 = top + RH * ri, hi = y0 + 7, lo = y0 + RH - 9, mid = (hi + lo) / 2;
    (r.bands || []).forEach(([a, b]) => sv("rect", { x: X(a), y: y0 + 2, width: X(b) - X(a), height: RH - 4, class: "w-unk" }, g));
    svText(g, 6, mid + 4, r.name, "start", "lb");
    let d = "", prevY = null;
    const pts = r.pts.concat([[T, null]]);
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, v] = pts[i], b = pts[i + 1][0];
      if (b <= a) continue;
      if (v == null) {
        sv("rect", { x: X(a), y: hi, width: X(b) - X(a), height: lo - hi, class: "w-unk" }, g);
        svText(g, (X(a) + X(b)) / 2, mid + 4, "?", "middle", "lb small");
        if (d) { sv("path", { d, class: "wave" + (r.out ? " out" : "") }, g); d = ""; }
        prevY = null; continue;
      }
      const yy = v ? hi : lo;
      d += prevY == null ? `M${X(a)} ${yy}` : `L${X(a)} ${yy}`;
      d += `L${X(b)} ${yy}`;
      prevY = yy;
    }
    if (d) sv("path", { d, class: "wave" + (r.out ? " out" : "") }, g);
  });
  (spec.marks || []).forEach(m => svText(g, X(m.t), top + RH * m.row + RH - 1, m.text, "middle", "lb tiny"));
}

/* ---------- VEDEĞİL'li S'R' mandal (aktif-düşük girişler) ---------- */
ARD_SIMS.srnand = {
  live: true, in: ["Sn", "Rn"], state: ["Q"], out: ["Qn"], labels: { Sn: "S'", Rn: "R'", Qn: "Q'" }, initIn: { Sn: 1, Rn: 1 },
  next: (v, s) => ({ Q: !v.Sn && !v.Rn ? 1 : !v.Sn ? 1 : !v.Rn ? 0 : s.Q }),
  outf: (v, s) => ({ Qn: !v.Sn && !v.Rn ? 1 : 1 - s.Q }),
  note: v => !v.Sn && !v.Rn ? "S' = R' = 0: iki çıkış da 1 olur (Q = Q' = 1). Bu giriş yasaktır."
    : !v.Sn ? "S' = 0: kur, Q = 1." : !v.Rn ? "R' = 0: sıfırla, Q = 0." : "S' = R' = 1: durum korunur."
};

/* ---------- Serbest zamanlı örnekler ---------- */
(() => {
  // 1) SR (VEYADEĞİL) mandal: S ve R darbeleri, Q hemen tepki verir
  const S = [[0, 0], [0.6, 1], [1.1, 0], [3.4, 1], [3.7, 0], [4.6, 1], [5.0, 0]];
  const R = [[0, 0], [2.0, 1], [2.5, 0], [5.6, 1], [6.1, 0]];
  const anlar = [...S, ...R].map(p => p[0]);
  const Q = ffHesapla(anlar, (t, q) => { const s = ffDeger(S, t), r = ffDeger(R, t); return s ? 1 : r ? 0 : q; }, 0);
  FF_SERBEST.srSoru = { T: 7, U: 56, edgeLabels: false, rows: [{ name: "S", pts: S }, { name: "R", pts: R }, { name: "Q", pts: [[0, 0], [0.6, null]], out: true }] };
  FF_SERBEST.srCevap = { T: 7, U: 56, edgeLabels: false, rows: [{ name: "S", pts: S }, { name: "R", pts: R }, { name: "Q", pts: Q, out: true }] };

  // 2) D mandal ile kenar tetiklemeli D flip-flop
  const N = 4, C = ffSaat(N);
  const D = [[0, 0], [0.6, 1], [1.25, 0], [1.75, 1], [2.2, 0], [3.7, 1], [4.2, 0], [4.35, 1]];
  const an = [...C, ...D].map(p => p[0]);
  const QL = ffHesapla(an, (t, q) => ffDeger(C, t) ? ffDeger(D, t) : q, 0);
  const QF = ffHesapla(an, (t, q) => range(N).some(k => Math.abs(t - (k + 1)) < 1e-6) ? ffDeger(D, t - 1e-3) : q, 0);
  const edges = range(N).map(k => k + 1);
  FF_SERBEST.mandalFF = { T: 5, edges, rows: [{ name: "Clk", pts: C }, { name: "D", pts: D }, { name: "Q mandal", pts: QL, out: true }, { name: "Q ff", pts: QF, out: true }] };

  // 3) Ana-uydu: ana mandal Clk = 0 iken, uydu Clk = 1 iken saydam
  const Y = ffHesapla(an, (t, q) => ffDeger(C, t) ? q : ffDeger(D, t), 0);
  const QA = ffHesapla(an, (t, q) => ffDeger(C, t) ? ffDeger(Y, t) : q, 0);
  FF_SERBEST.anaUydu = { T: 5, edges, rows: [{ name: "Clk", pts: C }, { name: "D", pts: D }, { name: "Y (ana)", pts: Y }, { name: "Q (uydu)", pts: QA, out: true }] };

  // 4) Düşen kenar tetiklemeli: D, Clk'ın düşen kenarlarında (k + 0.5) örneklenir
  const QD = ffHesapla(an, (t, q) => range(N).some(k => Math.abs(t - (k + 1.5)) < 1e-6) ? ffDeger(D, t - 1e-3) : q, 0);
  FF_SERBEST.dusen = { T: 5, edges, rows: [{ name: "Clk", pts: C }, { name: "D", pts: D }, { name: "Q (↑)", pts: QF, out: true }, { name: "Q (↓)", pts: QD, out: true }] };

  // 5) Kurulma/tutma penceresi ve ihlal: 3. kenarda D kenara çok yakın değişiyor
  const D2 = [[0, 0], [0.5, 1], [1.5, 0], [2.97, 1], [3.6, 0]];
  const Q2 = [[0, 0], [1, 1], [2, 0], [3, null], [3.35, 1], [4, 0]];
  const pencere = edges.map(k => [k - 0.18, k + 0.08]);
  FF_SERBEST.kurulma = { T: 5, edges, rows: [{ name: "Clk", pts: C }, { name: "D", pts: D2, bands: pencere }, { name: "Q", pts: Q2, out: true }] };

  // 6) Asenkron sıfırlama: CLR' = 0 olduğu anda Q = 0, saat beklenmez; CLR' = 0 sürdükçe kenarlar etkisiz
  const N2 = 6, C2 = ffSaat(N2);
  const D3 = [[0, 1], [3.6, 0], [4.6, 1]];
  const CL = [[0, 1], [2.25, 0], [2.85, 1], [5.2, 0], [5.3, 1]];
  const an2 = [...C2, ...D3, ...CL].map(p => p[0]);
  const Q3 = ffHesapla(an2, (t, q) => !ffDeger(CL, t) ? 0 : range(N2).some(k => Math.abs(t - (k + 1)) < 1e-6) ? ffDeger(D3, t - 1e-3) : q, 0);
  FF_SERBEST.asenkron = { T: 7, edges: range(N2).map(k => k + 1), rows: [{ name: "Clk", pts: C2 }, { name: "D", pts: D3 }, { name: "CLR'", pts: CL }, { name: "Q", pts: Q3, out: true }] };
})();

/* ---------- Saat kenarlı örnekler (ARD_DALGA) ---------- */
(() => {
  // Tahtada: JK zamanlaması (Q başlangıçta 0)
  const J = [0, 1, 0, 1, 1, 0, 1, 1, 0], K = [0, 0, 1, 1, 0, 1, 1, 0, 0], Q = [0];
  for (let k = 1; k <= 8; k++) Q[k] = ffNext("JK", { J: J[k], K: K[k] }, Q[k - 1]);
  ARD_DALGA.jkSoru = { N: 8, rows: [{ name: "Clk", kind: "clock" }, { name: "J", kind: "in", v: J }, { name: "K", kind: "in", v: K }, { name: "Q", kind: "out", v: [0, ...Array(8).fill(null)] }] };
  ARD_DALGA.jkCevap = { N: 8, rows: [{ name: "Clk", kind: "clock" }, { name: "J", kind: "in", v: J }, { name: "K", kind: "in", v: K }, { name: "Q", kind: "out", v: Q }] };
  // T flip-floplarla frekans bölme: T0 = 1, T1 = Q0
  const Q0 = [0], Q1 = [0];
  for (let k = 1; k <= 8; k++) { Q1[k] = Q1[k - 1] ^ Q0[k - 1]; Q0[k] = 1 - Q0[k - 1]; }
  ARD_DALGA.tBolme = { N: 8, rows: [{ name: "Clk", kind: "clock" }, { name: "Q0", kind: "out", v: Q0 }, { name: "Q1", kind: "out", v: Q1 }] };
})();

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("svg[data-serbest]").forEach(svg => {
    const d = FF_SERBEST[svg.dataset.serbest];
    if (d) { svg.setAttribute("role", "img"); ffSerbestCiz(svg, d); }
  });
});

