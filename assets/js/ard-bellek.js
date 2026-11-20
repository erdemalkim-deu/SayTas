/* Hafta 12 — Bellek ve programlanabilir mantık (Mano, Bölüm 7)
   Gösterimler: ram4, rom-kare.  Alıştırmalar: bellek-boyut, hamming, rom */
"use strict";

const bSize = x => x >= 10 ? (1 << (x - 10)) + "K" : String(1 << x);
const xorOf = (w, pos) => pos.reduce((a, p) => a ^ w[p], 0);          // w: 1..12 indeksli
const HAM_DATA = [3, 5, 6, 7, 9, 10, 11, 12];
const HAM_P = { 1: [3, 5, 7, 9, 11], 2: [3, 6, 7, 10, 11], 4: [5, 6, 7, 12], 8: [9, 10, 11, 12] };
const HAM_C = { 1: [1, 3, 5, 7, 9, 11], 2: [2, 3, 6, 7, 10, 11], 4: [4, 5, 6, 7, 12], 8: [8, 9, 10, 11, 12] };
function hamEncode(data) {                 // data: 8 bitlik dizi (soldan sağa D3..D12)
  const w = Array(13).fill(0);
  HAM_DATA.forEach((p, i) => w[p] = data[i]);
  [1, 2, 4, 8].forEach(p => w[p] = xorOf(w, HAM_P[p]));
  return w;
}
const hamSyndrome = w => [8, 4, 2, 1].reduce((a, p) => a * 2 + xorOf(w, HAM_C[p]), 0);
function checkNum(inp, ok) { inp.classList.toggle("bad", !ok); inp.classList.toggle("okc", ok); return ok; }

/* ---------- Gösterim: 4×4 RAM ---------- */
ARD_TUR.ram4 = host => {
  host.classList.add("ard-panel");
  keepTouch(host);
  host.addEventListener("keydown", e => { if (e.target.closest("button") && (e.key === " " || e.key === "Enter")) e.stopPropagation(); });
  const mem = range(4).map(() => rnd(16));
  const st = { A1: 0, A0: 0, D3: 1, D2: 0, D1: 1, D0: 0 };
  let out = null, msg = "Bir adres seçin; Yaz ya da Oku'ya basın.";
  function draw() {
    host.replaceChildren(el("div", "sim-t", "Deneyin: 4 sözcük × 4 bit RAM"));
    const row = (lbl, names) => {
      const r = el("div", "ard-prow"); r.append(el("span", "sim-l", lbl));
      names.forEach(b => { const w = el("span", "mx-bit"), bt = el("button", "bit", st[b]); bt.type = "button"; bt.setAttribute("aria-pressed", st[b] ? "true" : "false");
        bt.addEventListener("click", () => { st[b] ^= 1; draw(); }); w.append(el("span", null, uni(b.replace(/(\d)/, "_$1"))), bt); r.append(w); });
      return r;
    };
    host.append(row("Adres", ["A1", "A0"]), row("Veri girişi", ["D3", "D2", "D1", "D0"]));
    const bar = el("div", "km-bar");
    const a = st.A1 * 2 + st.A0, d = st.D3 * 8 + st.D2 * 4 + st.D1 * 2 + st.D0;
    const wb = el("button", "btn primary", "Yaz"), rb = el("button", "btn", "Oku");
    wb.addEventListener("click", () => { mem[a] = d; out = null; msg = `Yazma: ${bstr(d, 4)} sözcük ${a}'ya yazıldı. Eski içerik kayboldu.`; draw(); });
    rb.addEventListener("click", () => { out = mem[a]; msg = `Okuma: sözcük ${a} = ${bstr(mem[a], 4)} veri çıkışına verildi. İçerik değişmedi.`; draw(); });
    bar.append(wb, rb);
    host.append(bar);
    const t = el("table", "ard-t");
    const hr = el("tr"); hr.append(el("th", null, "Kod çözücü"), el("th", null, "Adres"), el("th", "sep", "İçerik"));
    t.append(hr);
    mem.forEach((m, i) => { const tr = el("tr", i === a ? "now" : ""); tr.append(el("td", null, "D" + subd(i) + " = " + (i === a ? 1 : 0)), el("td", null, bstr(i, 2)), el("td", "sep", bstr(m, 4))); t.append(tr); });
    host.append(t);
    const o = el("div", "ard-prow"); o.append(el("span", "sim-l out", "Veri çıkışı"), el("span", "ard-nx", out == null ? "—" : bstr(out, 4)));
    host.append(o, el("p", "sim-n", msg));
  }
  draw();
};

/* ---------- Gösterim: ROM ile kare alma (Mano, Örnek 7.1) ---------- */
ARD_TUR["rom-kare"] = host => {
  host.classList.add("ard-panel");
  keepTouch(host);
  host.addEventListener("keydown", e => { if (e.target.closest("button") && (e.key === " " || e.key === "Enter")) e.stopPropagation(); });
  const st = { A2: 0, A1: 1, A0: 1 };
  function draw() {
    host.replaceChildren(el("div", "sim-t", "Deneyin: 8 × 4 ROM, B₅..B₂ = ROM, B₁ = 0, B₀ = A₀"));
    const r = el("div", "ard-prow"); r.append(el("span", "sim-l", "Giriş"));
    ["A2", "A1", "A0"].forEach(b => { const w = el("span", "mx-bit"), bt = el("button", "bit", st[b]); bt.type = "button"; bt.setAttribute("aria-pressed", st[b] ? "true" : "false");
      bt.addEventListener("click", () => { st[b] ^= 1; draw(); }); w.append(el("span", null, uni(b.replace(/(\d)/, "_$1"))), bt); r.append(w); });
    host.append(r);
    const x = st.A2 * 4 + st.A1 * 2 + st.A0, sq = x * x;
    const t = el("table", "ard-t");
    const hr = el("tr"); hr.append(el("th", null, "Sözcük"), el("th", "sep", "B₅"), el("th", null, "B₄"), el("th", null, "B₃"), el("th", null, "B₂"), el("th", "sep", "x²"));
    t.append(hr);
    range(8).forEach(i => {
      const tr = el("tr", i === x ? "now" : ""), v = i * i;
      tr.append(el("td", null, bstr(i, 3)));
      [5, 4, 3, 2].forEach((b, j) => tr.append(el("td", j ? "" : "sep", (v >> b) & 1 ? "×" : "")));
      tr.append(el("td", "sep dim", v));
      t.append(tr);
    });
    host.append(t);
    const o = el("div", "ard-prow"); o.append(el("span", "sim-l out", "Çıkış B₅..B₀"), el("span", "ard-nx", bstr(sq, 6) + " = " + sq));
    host.append(o, el("p", "sim-n", `Kod çözücünün ${x}. çıkışı etkin; o satırda × (bağlantı) olan VEYA kapılarının çıkışı 1.`));
  }
  draw();
};

/* ---------- Alıştırma: bellek boyutu ve genişletme ---------- */
ARD_TUR["bellek-boyut"] = host => {
  setupWizard(host, () => {
    const k = 8 + rnd(5), n = pick([4, 8]), d = 1 + rnd(3), K = k + d, N = pick([n, n, 2 * n]);
    const rows = 1 << d, cols = N / n;
    const addr = rnd(1 << K), hexW = Math.ceil(K / 4);
    const P = { k, n, K, N, d, rows, cols, addr, hexW, a: {} };
    P.describe = dd => dd.append(el("p", null, `Elinizde ${bSize(k)} × ${n} bellek yongaları var. Bunlarla ${bSize(K)} × ${N} bir bellek kurulacak.`));
    return P;
  }, [
    { name: "Tek yonga",
      help: P => `Bir ${bSize(P.k)} × ${P.n} yonga: $2^k \\times n$ bellekte $k$ adres hattı ve $n$ veri hattı vardır. ($1\\text{K} = 2^{10} = 1024$)`,
      render(body, P) {
        const q = el("div", "ard-q");
        P.inp1 = {};
        [["adr", "Adres hattı sayısı"], ["veri", "Veri hattı sayısı"], ["bit", "Toplam kapasite (bit)"]].forEach(([key, lbl]) => {
          q.append(el("span", "lbl", lbl)); const i = numInput(() => P.a[key], x => P.a[key] = x, 8); P.inp1[key] = i; q.append(i);
        });
        body.append(q);
      },
      check(P) {
        const ok = [checkNum(P.inp1.adr, +P.a.adr === P.k), checkNum(P.inp1.veri, +P.a.veri === P.n), checkNum(P.inp1.bit, +P.a.bit === (1 << P.k) * P.n)];
        return ok.every(Boolean) ? { ok: true, msg: `Doğru: ${P.k} adres hattı (2^${P.k} = ${1 << P.k} sözcük), ${P.n} veri hattı, ${(1 << P.k) * P.n} bit (${(1 << P.k) * P.n / 8} bayt).` }
          : { ok: false, msg: "Kırmızı kutular yanlış. Sözcük sayısı 2'nin kuvveti olarak yazılırsa üs, adres hattı sayısını verir." };
      },
      show(P) { P.a.adr = String(P.k); P.a.veri = String(P.n); P.a.bit = String((1 << P.k) * P.n); }
    },
    { name: "Genişletme",
      help: P => `Hedef ${bSize(P.K)} × ${P.N}. Sözcük sayısı için yongalar <b>satır satır</b> (aynı veri hatları, kod çözücüyle seçilir), bit genişliği için <b>yan yana</b> (aynı adres, farklı veri hatları) konur.`,
      render(body, P) {
        const q = el("div", "ard-q");
        P.inp2 = {};
        [["adrK", "Hedef bellekte adres hattı"], ["yonga", "Gereken yonga sayısı"], ["satir", "Yonga satırı sayısı"], ["kcg", "Kod çözücünün giriş sayısı"]].forEach(([key, lbl]) => {
          q.append(el("span", "lbl", lbl)); const i = numInput(() => P.a[key], x => P.a[key] = x, 6); P.inp2[key] = i; q.append(i);
        });
        body.append(q);
      },
      check(P) {
        const ok = [checkNum(P.inp2.adrK, +P.a.adrK === P.K), checkNum(P.inp2.yonga, +P.a.yonga === P.rows * P.cols),
          checkNum(P.inp2.satir, +P.a.satir === P.rows), checkNum(P.inp2.kcg, +P.a.kcg === P.d)];
        return ok.every(Boolean)
          ? { ok: true, msg: `Doğru: ${P.rows} satır × ${P.cols} sütun = ${P.rows * P.cols} yonga. En anlamlı ${P.d} adres biti ${P.d}×${P.rows} kod çözücüye gider; kalan ${P.k} bit bütün yongalara ortaktır.` }
          : { ok: false, msg: `Kırmızı kutular yanlış. Satır sayısı = hedef sözcük / yonga sözcük, sütun sayısı = hedef bit / yonga bit.` };
      },
      show(P) { P.a.adrK = String(P.K); P.a.yonga = String(P.rows * P.cols); P.a.satir = String(P.rows); P.a.kcg = String(P.d); }
    },
    { name: "Adres çözme",
      help: P => `Adres <b>${P.addr.toString(16).toUpperCase().padStart(P.hexW, "0")}</b>₁₆ (= ${bstr(P.addr, P.K)}₂) hangi satırdaki yongaları seçer? Satırlar 0'dan numaralanır; kod çözücü en anlamlı ${P.d} biti görür.`,
      render(body, P) {
        const q = el("div", "ard-q");
        q.append(el("span", "lbl", "Seçilen satır"));
        P.inp3 = numInput(() => P.a.row, x => P.a.row = x, 4); q.append(P.inp3);
        q.append(el("span", "lbl", "Yonga içindeki adres (onluk)"));
        P.inp4 = numInput(() => P.a.ic, x => P.a.ic = x, 8); q.append(P.inp4);
        body.append(q);
      },
      check(P) {
        const row = P.addr >> P.k, ic = P.addr & ((1 << P.k) - 1);
        const ok = [checkNum(P.inp3, +P.a.row === row), checkNum(P.inp4, P.a.ic !== "" && +P.a.ic === ic)];
        return ok.every(Boolean) ? { ok: true, msg: `Doğru: üst ${P.d} bit ${bstr(row, P.d)} → satır ${row}; alt ${P.k} bit yonga içi adres ${ic}.` }
          : { ok: false, msg: `Adresi ikili yazıp ilk ${P.d} bit ile kalan ${P.k} biti ayırın.` };
      },
      show(P) { P.a.row = String(P.addr >> P.k); P.a.ic = String(P.addr & ((1 << P.k) - 1)); }
    }
  ]);
};

/* ---------- Alıştırma: RAM'de okuma ve yazma (8 × 4) ---------- */
ARD_TUR["ram-islem"] = host => {
  const W = 4, A = 3;
  // uygun olmayan rastgele dizi (en az iki yazma ve iki okuma yoksa) yeniden üretilir
  const uret = () => { for (;;) { const P = gen(); if (P) return P; } };
  const gen = () => {
    const ilk = range(8).map(() => rnd(16));
    const ops = [];
    for (let i = 0; i < 6; i++) {
      const yaz = i === 0 || (i > 1 && Math.random() < 0.5);
      if (yaz) ops.push({ yaz: 1, adr: rnd(8), veri: rnd(16) });
      else {
        const yazilan = ops.filter(o => o.yaz).map(o => o.adr);
        ops.push({ yaz: 0, adr: yazilan.length && Math.random() < 0.6 ? pick(yazilan) : rnd(8) });
      }
    }
    if (ops.filter(o => o.yaz).length < 2 || ops.filter(o => !o.yaz).length < 2) return null;
    const mem = ilk.slice();
    ops.forEach(o => { if (o.yaz) mem[o.adr] = o.veri; else o.cikis = mem[o.adr]; });
    const P = { ilk, ops, son: mem, a: {} };
    P.describe = d => d.append(el("p", null, "8 × 4 bir RAM: 3 adres biti, 4 veri biti. İşlemler tablodaki sırayla, her biri bir çevrimde yapılıyor."));
    return P;
  };
  setupWizard(host, uret, [
    { name: "İşlemler",
      help: P => "Her işlem için: 3×8 adres kod çözücüsünün hangi çıkışı (kelime satırı) 1 olur, Oku/Yaz kontrol girişleri ne olur, okumada veri çıkışında ne görünür? Veri çıkışını 4 bit ikili yazın; yazma işlemlerinde çıkış yoktur.",
      render(body, P) {
        const row = el("div", "ard-row");
        const t0 = el("table", "ard-t");
        const h0 = el("tr"); h0.append(el("th", null, "Adres"), el("th", null, "İlk içerik")); t0.append(h0);
        P.ilk.forEach((v, a) => { const tr = el("tr"); tr.append(el("td", null, bstr(a, A)), el("td", null, bstr(v, W))); t0.append(tr); });
        const t = el("table", "ard-t");
        const hr = el("tr");
        ["#", "İşlem", "Adres", "Veri girişi"].forEach(x => hr.append(el("th", null, x)));
        hr.append(el("th", "sep", "Seçilen satır (D₀–D₇)"), el("th", null, "Oku"), el("th", null, "Yaz"), el("th", null, "Veri çıkışı"));
        t.append(hr);
        P.inp = [];
        P.ops.forEach((o, i) => {
          const tr = el("tr");
          tr.append(el("td", "dim", i + 1), el("td", null, o.yaz ? "Yaz" : "Oku"), el("td", null, bstr(o.adr, A)), el("td", null, o.yaz ? bstr(o.veri, W) : "—"));
          const s = numInput(() => P.a["s" + i], x => P.a["s" + i] = x, 3); const ts = el("td", "sep"); ts.append(s); tr.append(ts);
          const tr_ = el("td"); tr_.dataset.k = "r" + i; cycleCell(tr_, ["0", "1"], () => P.a["r" + i], x => P.a["r" + i] = x); tr.append(tr_);
          const tw = el("td"); tw.dataset.k = "w" + i; cycleCell(tw, ["0", "1"], () => P.a["w" + i], x => P.a["w" + i] = x); tr.append(tw);
          const tc = el("td");
          let c = null;
          if (o.yaz) tc.append(el("span", "dim", "—")); else { c = numInput(() => P.a["c" + i], x => P.a["c" + i] = x, 5); tc.append(c); }
          tr.append(tc);
          P.inp.push({ s, c, tr_, tw });
          t.append(tr);
        });
        row.append(t0, t);
        body.append(row);
      },
      check(P) {
        let wrong = 0;
        P.ops.forEach((o, i) => {
          const q = P.inp[i];
          if (!checkNum(q.s, P.a["s" + i] !== undefined && P.a["s" + i] !== "" && +P.a["s" + i] === o.adr)) wrong++;
          const okR = P.a["r" + i] === String(1 - o.yaz), okW = P.a["w" + i] === String(o.yaz);
          q.tr_.classList.toggle("bad", !okR); q.tw.classList.toggle("bad", !okW); if (!okR) wrong++; if (!okW) wrong++;
          if (q.c && !checkNum(q.c, (P.a["c" + i] || "").replace(/\s/g, "") === bstr(o.cikis, W))) wrong++;
        });
        return wrong ? { ok: false, msg: `${wrong} giriş yanlış. Okuma, o anki içeriği verir: daha önce aynı adrese yazma yapıldıysa yeni değer okunur.` }
          : { ok: true, msg: "Doğru. Şimdi işlemlerden sonra belleğin son içeriğini yazın." };
      },
      show(P) { P.ops.forEach((o, i) => { P.a["s" + i] = String(o.adr); P.a["r" + i] = String(1 - o.yaz); P.a["w" + i] = String(o.yaz); if (!o.yaz) P.a["c" + i] = bstr(o.cikis, W); }); }
    },
    { name: "Son içerik",
      help: P => "Altı işlemden sonra her adreste ne var? 4 bit ikili yazın. Okuma işlemleri içeriği değiştirmez; yalnızca yazılan satırlar değişir.",
      render(body, P) {
        const t = el("table", "ard-t");
        const hr = el("tr"); hr.append(el("th", null, "Adres"), el("th", null, "İlk içerik"), el("th", "sep", "Son içerik")); t.append(hr);
        P.inpS = [];
        P.ilk.forEach((v, a) => {
          const tr = el("tr"); tr.append(el("td", null, bstr(a, A)), el("td", "dim", bstr(v, W)));
          const i = numInput(() => P.a["m" + a], x => P.a["m" + a] = x, 5); const td = el("td", "sep"); td.append(i); tr.append(td);
          P.inpS.push(i); t.append(tr);
        });
        body.append(t);
      },
      check(P) {
        const wrong = P.son.filter((v, a) => !checkNum(P.inpS[a], (P.a["m" + a] || "").replace(/\s/g, "") === bstr(v, W))).length;
        return wrong ? { ok: false, msg: `${wrong} satır yanlış. Aynı adrese iki kez yazıldıysa son yazılan kalır.` } : { ok: true, msg: "Doğru, bellek içeriği tamam." };
      },
      show(P) { P.son.forEach((v, a) => P.a["m" + a] = bstr(v, W)); }
    },
    { name: "Özet", final: true,
      help: P => "İşlem işlem bellek içeriği (değişen hücre yeşil):",
      render(body, P) {
        const t = el("table", "ard-t");
        const hr = el("tr"); hr.append(el("th", null, "Adres"), el("th", null, "Başta"));
        P.ops.forEach((o, i) => hr.append(el("th", "sep", `${i + 1}. ${o.yaz ? "Yaz" : "Oku"} ${bstr(o.adr, A)}`)));
        t.append(hr);
        const mem = P.ilk.slice(), cols = P.ops.map(o => { if (o.yaz) mem[o.adr] = o.veri; return mem.slice(); });
        range(8).forEach(a => {
          const tr = el("tr"); tr.append(el("td", null, bstr(a, A)), el("td", null, bstr(P.ilk[a], W)));
          P.ops.forEach((o, i) => {
            const td = el("td", "sep" + (o.yaz && o.adr === a ? " okc" : ""), bstr(cols[i][a], W));
            if (!o.yaz && o.adr === a) td.style.fontWeight = "600";
            tr.append(td);
          });
          t.append(tr);
        });
        body.append(t, el("p", "not", "Kalın hücreler okunan sözcükler. Bir RAM hücresi, yazılana kadar değerini korur (her biri bir flip-flop gibi davranan ikili hücre)."));
      }
    }
  ]);
};

/* ---------- Alıştırma: Hamming kodu ---------- */
ARD_TUR.hamming = host => {
  setupWizard(host, () => {
    const data = range(8).map(() => rnd(2));
    const code = hamEncode(data);
    const err = rnd(10) < 2 ? 0 : 1 + rnd(12);
    const recv = code.slice(); if (err) recv[err] ^= 1;
    const P = { data, code, err, recv, ans: {}, cAns: {}, pos: "" };
    P.describe = d => d.append(el("p", null, `8 bitlik veri ${data.join("")} tek hata düzeltme yapan 12 bitlik Hamming koduna çevrilecek (çift eşlik).`));
    return P;
  }, [
    { name: "Eşlik bitleri",
      help: () => "Konumlar 1–12; 2'nin kuvvetleri (1, 2, 4, 8) eşlik bitleridir. $P_1 = 3\\oplus5\\oplus7\\oplus9\\oplus11$, $P_2 = 3\\oplus6\\oplus7\\oplus10\\oplus11$, $P_4 = 5\\oplus6\\oplus7\\oplus12$, $P_8 = 9\\oplus10\\oplus11\\oplus12$ (konumlardaki bitler).",
      render(body, P) {
        const t = el("table", "ard-t");
        const h1 = el("tr"), h2 = el("tr"), r = el("tr");
        h1.append(el("th", null, "Konum")); h2.append(el("th", null, "Bit")); r.append(el("td", "dim", "Değer"));
        for (let p = 1; p <= 12; p++) {
          h1.append(el("th", null, p));
          const isP = [1, 2, 4, 8].includes(p);
          h2.append(el("th", null, (isP ? "P" : "D") + subd(p)));
          const td = el("td");
          if (isP) { td.dataset.k = "p" + p; cycleCell(td, ["0", "1"], () => P.ans[p], x => P.ans[p] = x); }
          else td.textContent = P.code[p];
          r.append(td);
        }
        t.append(h1, h2, r);
        body.append(t);
        P.t1 = t;
      },
      check(P) {
        let w = 0;
        [1, 2, 4, 8].forEach(p => { const ok = P.ans[p] === String(P.code[p]); P.t1.querySelector(`td[data-k="p${p}"]`).classList.toggle("bad", !ok); if (!ok) w++; });
        return w ? { ok: false, msg: `${w} eşlik biti yanlış. Her eşlik biti, kapsadığı konumlardaki 1 sayısını çift yapar.` }
          : { ok: true, msg: `Doğru. Kod sözcüğü: ${P.code.slice(1).join("")}.` };
      },
      show(P) { [1, 2, 4, 8].forEach(p => P.ans[p] = String(P.code[p])); }
    },
    { name: "Hatayı bul",
      help: () => "Okunan sözcük aşağıda (en çok bir bit hatalı olabilir). Kontrol bitlerini hesaplayın: $C_1 = 1\\oplus3\\oplus5\\oplus7\\oplus9\\oplus11$, $C_2 = 2\\oplus3\\oplus6\\oplus7\\oplus10\\oplus11$, $C_4 = 4\\oplus5\\oplus6\\oplus7\\oplus12$, $C_8 = 8\\oplus9\\oplus10\\oplus11\\oplus12$. $C = C_8C_4C_2C_1$ hatalı bitin konumudur ($C = 0$: hata yok).",
      render(body, P) {
        const t = el("table", "ard-t");
        const h1 = el("tr"), r = el("tr");
        h1.append(el("th", null, "Konum")); r.append(el("td", "dim", "Okunan"));
        for (let p = 1; p <= 12; p++) { h1.append(el("th", null, p)); r.append(el("td", null, P.recv[p])); }
        t.append(h1, r);
        const t2 = el("table", "ard-t");
        const hh = el("tr"), rr = el("tr");
        [8, 4, 2, 1].forEach(c => { hh.append(el("th", null, "C" + subd(c))); const td = el("td"); td.dataset.k = "c" + c; cycleCell(td, ["0", "1"], () => P.cAns[c], x => P.cAns[c] = x); rr.append(td); });
        t2.append(hh, rr);
        const q = el("div", "ard-q");
        q.append(el("span", "lbl", "Hatalı bitin konumu (yoksa 0)"));
        P.inp = numInput(() => P.pos, x => P.pos = x, 4); q.append(P.inp);
        const col = el("div", "ard-col"); col.append(t, t2, q);
        body.append(col);
        P.t2 = t2;
      },
      check(P) {
        let w = 0;
        [8, 4, 2, 1].forEach(c => { const ok = P.cAns[c] === String(xorOf(P.recv, HAM_C[c])); P.t2.querySelector(`td[data-k="c${c}"]`).classList.toggle("bad", !ok); if (!ok) w++; });
        const okPos = checkNum(P.inp, P.pos !== "" && +P.pos === P.err);
        if (w) return { ok: false, msg: `${w} kontrol biti yanlış. Her C, ilgili konumlardaki okunan bitlerin XOR'udur (eşlik bitinin kendisi dahil).` };
        if (!okPos) return { ok: false, msg: "Kontrol bitleri doğru; C₈C₄C₂C₁'i ikili sayı olarak okuyun." };
        return { ok: true, msg: P.err ? `Doğru: C = ${bstr(P.err, 4)} = ${P.err}. ${P.err}. bit tümlenerek düzeltilir.` : "Doğru: C = 0000, hata yok." };
      },
      show(P) { [8, 4, 2, 1].forEach(c => P.cAns[c] = String(xorOf(P.recv, HAM_C[c]))); P.pos = String(P.err); }
    },
    { name: "Düzeltme", final: true,
      help: () => "Düzeltilmiş sözcük ve veri:",
      render(body, P) {
        const fixed = P.recv.slice(); if (P.err) fixed[P.err] ^= 1;
        const t = el("table", "ard-t");
        const h = el("tr"), r1 = el("tr"), r2 = el("tr");
        h.append(el("th", null, "Konum")); r1.append(el("td", "dim", "Okunan")); r2.append(el("td", "dim", "Düzeltilmiş"));
        for (let p = 1; p <= 12; p++) { h.append(el("th", null, p)); r1.append(el("td", p === P.err ? "bad" : "", P.recv[p])); r2.append(el("td", p === P.err ? "okc" : "", fixed[p])); }
        t.append(h, r1, r2);
        const col = el("div", "ard-col");
        col.append(t, el("p", "not", `Veri bitleri (3, 5, 6, 7, 9, 10, 11, 12): ${HAM_DATA.map(p => fixed[p]).join("")}. Çift hataları da algılamak için 13. bit olarak bütün sözcüğün eşliği (P₁₃) eklenir.`));
        body.append(col);
      }
    }
  ]);
};

/* ---------- Alıştırma: ROM ile aritmetik fonksiyon ---------- */
ARD_TUR.rom = host => {
  const FUNCS = [
    { ad: "x^2", f: x => x * x, w: 6 }, { ad: "x^2 + 1", f: x => x * x + 1, w: 6 }, { ad: "3x", f: x => 3 * x, w: 5 },
    { ad: "2x + 1", f: x => 2 * x + 1, w: 4 }, { ad: "x + 5", f: x => x + 5, w: 4 }, { ad: "x(x+1)/2", f: x => x * (x + 1) / 2, w: 5 },
    { ad: "x + 3", f: x => x + 3, w: 4 }, { ad: "5x", f: x => 5 * x, w: 6 }
  ];
  const IN = ["A_2", "A_1", "A_0"];
  const OPTS = ["ROM", "0", "1", "A_2", "A_1", "A_0", "A_2'", "A_1'", "A_0'"];
  setupWizard(host, () => {
    const F = pick(FUNCS);
    const val = range(8).map(F.f);
    const colOf = b => range(8).map(x => (val[x] >> b) & 1);
    const kind = b => {
      const c = colOf(b).join("");
      if (c === "00000000") return "0";
      if (c === "11111111") return "1";
      for (let i = 0; i < 3; i++) { const a = range(8).map(x => bitAt(x, 3, i)).join(""); if (c === a) return IN[i]; if (c === a.replace(/./g, ch => 1 - ch)) return IN[i] + "'"; }
      return "ROM";
    };
    const bits = range(F.w).map(i => F.w - 1 - i);
    const P = { F, val, bits, kind, ans: {}, sel: {}, a: {} };
    P.romBits = bits.filter(b => kind(b) === "ROM");
    P.describe = d => { const f = el("span", "km-func"); tex(f, "B = " + F.ad); d.append(el("p", null, `3 bitlik giriş x = A₂A₁A₀, çıkış ${F.w} bit (B${subd(F.w - 1)}..B₀). Fonksiyonu bir ROM ile gerçekleyin.`), f); };
    return P;
  }, [
    { name: "Doğruluk tablosu",
      help: P => `Her giriş için $B$'yi hesaplayıp ${P.F.w} bitlik ikili olarak yazın.`,
      render(body, P) {
        const t = el("table", "ard-t");
        const hr = el("tr");
        hr.append(el("th", null, "A₂A₁A₀"), el("th", null, "x"), ...P.bits.map((b, j) => el("th", j ? null : "sep", "B" + subd(b))));
        t.append(hr);
        range(8).forEach(x => {
          const tr = el("tr"); tr.append(el("td", null, bstr(x, 3)), el("td", "dim", x));
          P.bits.forEach((b, j) => { const td = el("td", j ? "" : "sep"), k = x + "_" + b; td.dataset.k = k; cycleCell(td, ["0", "1"], () => P.ans[k], v => P.ans[k] = v); tr.append(td); });
          t.append(tr);
        });
        body.append(t);
        P.t = t;
      },
      check(P) {
        let w = 0;
        range(8).forEach(x => P.bits.forEach(b => { const k = x + "_" + b, ok = P.ans[k] === String((P.val[x] >> b) & 1); P.t.querySelector(`td[data-k="${k}"]`).classList.toggle("bad", !ok); if (!ok) w++; }));
        return w ? { ok: false, msg: `${w} bit yanlış.` } : { ok: true, msg: "Doğru. Şimdi hangi çıkışların ROM'a gerek duymadığına bakın." };
      },
      show(P) { range(8).forEach(x => P.bits.forEach(b => P.ans[x + "_" + b] = String((P.val[x] >> b) & 1))); }
    },
    { name: "ROM'suz çıkışlar",
      help: () => "Bazı çıkış sütunları sabittir ya da bir girişin aynısıdır (veya tümleyenidir); bunlar ROM'a konmaz, doğrudan bağlanır. Her çıkış için seçin.",
      render(body, P) {
        const t = el("table", "ard-t");
        const hr = el("tr"); hr.append(el("th", null, "Çıkış"), el("th", "sep", "Sütun (x = 0..7)"), el("th", "sep", "Gerçekleme"));
        t.append(hr);
        P.selEls = {};
        P.bits.forEach(b => {
          const tr = el("tr");
          tr.append(el("td", null, "B" + subd(b)), el("td", "sep", range(8).map(x => (P.val[x] >> b) & 1).join("")));
          const td = el("td", "sep"), s = document.createElement("select");
          s.className = "ard-num";
          [["", "seçin"], ...OPTS.map(o => [o, uni(o)])].forEach(([v, txt]) => { const op = document.createElement("option"); op.value = v; op.textContent = txt; s.append(op); });
          s.value = P.sel[b] || "";
          s.addEventListener("change", () => { P.sel[b] = s.value; td.classList.remove("bad"); });
          s.addEventListener("keydown", e => e.stopPropagation());
          td.append(s); tr.append(td); t.append(tr);
          P.selEls[b] = td;
        });
        body.append(t);
      },
      check(P) {
        let w = 0;
        P.bits.forEach(b => { const ok = P.sel[b] === P.kind(b); P.selEls[b].classList.toggle("bad", !ok); if (!ok) w++; });
        return w ? { ok: false, msg: `${w} seçim yanlış. Sütunu A₀ = 01010101, A₁ = 00110011, A₂ = 00001111 desenleriyle karşılaştırın.` }
          : { ok: true, msg: `Doğru: ${P.romBits.length} çıkış ROM'dan gelecek.` };
      },
      show(P) { P.bits.forEach(b => P.sel[b] = P.kind(b)); }
    },
    { name: "ROM boyutu",
      help: () => "ROM'un boyutu sözcük sayısı × sözcük genişliğidir (yalnızca ROM'dan gelen çıkışlar).",
      render(body, P) {
        const q = el("div", "ard-q");
        q.append(el("span", "lbl", "Sözcük sayısı")); P.i1 = numInput(() => P.a.w, x => P.a.w = x, 4); q.append(P.i1);
        q.append(el("span", "lbl", "Sözcük genişliği (bit)")); P.i2 = numInput(() => P.a.b, x => P.a.b = x, 4); q.append(P.i2);
        body.append(q);
      },
      check(P) {
        const ok = [checkNum(P.i1, +P.a.w === 8), checkNum(P.i2, +P.a.b === P.romBits.length)];
        return ok.every(Boolean) ? { ok: true, msg: `Doğru: 8 × ${P.romBits.length} ROM (3 adres girişi).` } : { ok: false, msg: "3 adres girişi 2³ sözcük demektir; genişlik ROM'dan gelen çıkış sayısıdır." };
      },
      show(P) { P.a.w = "8"; P.a.b = String(P.romBits.length); }
    },
    { name: "Program tablosu", final: true,
      help: () => "ROM'a yazılacak içerik (her sözcük bir satır) ve doğrudan bağlanan çıkışlar:",
      render(body, P) {
        const t = el("table", "ard-t");
        const hr = el("tr"); hr.append(el("th", null, "Adres"), ...P.romBits.map((b, j) => el("th", j ? null : "sep", "B" + subd(b))));
        t.append(hr);
        range(8).forEach(x => { const tr = el("tr"); tr.append(el("td", null, bstr(x, 3))); P.romBits.forEach((b, j) => tr.append(el("td", j ? "" : "sep", (P.val[x] >> b) & 1))); t.append(tr); });
        const other = P.bits.filter(b => P.kind(b) !== "ROM").map(b => "B" + subd(b) + " = " + uni(P.kind(b))).join(", ");
        const col = el("div", "ard-col"); col.append(t, el("p", "not", other ? "Doğrudan: " + other + "." : "Bütün çıkışlar ROM'dan gelir."));
        body.append(col);
      }
    }
  ]);
};

