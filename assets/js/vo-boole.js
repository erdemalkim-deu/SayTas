/* Vize öncesi 3–4. haftalar — Boole fonksiyonları ve Karnaugh haritası (Mano 2.5–2.8, 3.1–3.5)
   ders.js ve ardisil.js'ten SONRA yüklenir.
   Alıştırmalar (ARD_TUR): vo-dogruluk, vo-kanonik, vo-asal, vo-pos
   Kombinasyonel deneme paneli: <div class="sim" data-sim="vo_kapi"></div> (VO_SIMS içinde)
   Kapı sembolleri: <svg class="devre" data-vo-devre="kapilar"></svg>
   16 fonksiyon tablosu: <table class="ard-t" data-vo-tablo="on-alti"></table>
   Minterm/maxterm tablosu: <table class="ard-t" data-vo-tablo="minmax"></table> */
"use strict";

/* ---------- yardımcılar ---------- */
const VO_VARS = ["A", "B", "C", "D"];
const voLit = (v, neg) => neg ? "\\overline{" + v + "}" : v;
const voIdx = s => [...s].sort((a, b) => a - b).join(",");

// Seçilebilir numaralı düğmeler (m0, m1 … ya da TeX etiketli)
function voChips(items, sel, onChange) {
  const box = el("div", "seg chips wz-chips vo-chips");
  items.forEach(it => {
    const b = el("button");
    b.type = "button";
    if (it.tex) tex(b, it.tex); else b.textContent = it.text;
    b.dataset.k = it.key;
    const paint = () => b.setAttribute("aria-pressed", sel.has(it.key) ? "true" : "false");
    b.addEventListener("click", () => {
      if (sel.has(it.key)) sel.delete(it.key); else sel.add(it.key);
      box.querySelectorAll(".bad").forEach(x => x.classList.remove("bad"));
      paint();
      if (onChange) onChange();
    });
    paint();
    box.append(b);
  });
  return box;
}
const voMarkChips = (box, wrong) => box.querySelectorAll("button").forEach(b => b.classList.toggle("bad", wrong.has(isNaN(+b.dataset.k) ? b.dataset.k : +b.dataset.k)));

// Tüm asal implikantlar (en az bir 1'i kapsayanlar)
function voPrimes(n, on, dc) {
  const allowed = new Set([...on, ...dc]), full = (1 << n) - 1, out = [];
  for (let mask = 0; mask <= full; mask++)
    for (let value = 0; value <= full; value++) {
      if (value & ~mask) continue;
      const c = { mask, value };
      if (isImplicant(c, n, allowed) && isPrime(c, n, allowed) && members(c, n).some(m => on.has(m))) out.push(c);
    }
  return out;
}
const cubeKey = c => c.mask + ":" + c.value;

// Salt okunur küçük Karnaugh haritası (gösterim için)
function voStaticMap(vars, on, dc, hi) {
  const n = vars.length, rb = Math.floor(n / 2), cb = n - rb;
  const R = GRAY[rb], C = GRAY[cb];
  const t = el("table", "ard-t vo-map");
  const hr = el("tr");
  const corner = el("th", "vo-corner");
  corner.textContent = vars.slice(0, rb).join("") + " \\ " + vars.slice(rb).join("");
  hr.append(corner);
  C.forEach(c => hr.append(el("th", null, bstr(c, cb))));
  t.append(hr);
  R.forEach(r => {
    const tr = el("tr");
    tr.append(el("th", null, bstr(r, rb)));
    C.forEach(c => {
      const m = (r << cb) | c;
      const td = el("td", "vo-cell" + (on.has(m) ? " one" : "") + (hi && hi.has(m) ? " hi" : ""), on.has(m) ? "1" : dc.has(m) ? "X" : "");
      const s = el("span", "vo-mi", m);
      td.append(s);
      tr.append(td);
    });
    t.append(tr);
  });
  return t;
}

/* ---------- ifade üreteci (vo-dogruluk) ---------- */
function voGenExpr(n) {
  const lit = i => ({ t: "v", i, neg: Math.random() < 0.35 });
  const op = () => pick(["and", "and", "or", "or", "xor"]);
  const pair = (i, j) => {
    const node = { t: op(), a: lit(i), b: lit(j) };
    if (Math.random() < 0.2) { node.a.neg = node.b.neg = false; return { t: "not", a: node }; }
    return node;
  };
  const [i, j, k] = shuffle(range(n));
  const left = pair(i, j);
  const right = Math.random() < 0.5 ? lit(k) : pair(k, pick([i, j]));
  return { t: op(), a: left, b: right };
}
function voEval(e, x) {
  switch (e.t) {
    case "v": return x[e.i] ^ (e.neg ? 1 : 0);
    case "not": return 1 - voEval(e.a, x);
    case "and": return voEval(e.a, x) & voEval(e.b, x);
    case "or": return voEval(e.a, x) | voEval(e.b, x);
    case "xor": return voEval(e.a, x) ^ voEval(e.b, x);
  }
}
function voTex(e, vars, parent) {
  switch (e.t) {
    case "v": return voLit(vars[e.i], e.neg);
    case "not": return "\\overline{" + voTex(e.a, vars, "not") + "}";
    case "and": {
      const s = voTex(e.a, vars, "and") + "\\," + voTex(e.b, vars, "and");
      return parent === "xor" ? "(" + s + ")" : s;
    }
    case "or": {
      const s = voTex(e.a, vars, "or") + " + " + voTex(e.b, vars, "or");
      return parent && parent !== "or" && parent !== "not" ? "(" + s + ")" : s;
    }
    case "xor": {
      const s = voTex(e.a, vars, "xor") + " \\oplus " + voTex(e.b, vars, "xor");
      return parent && parent !== "xor" && parent !== "not" ? "(" + s + ")" : s;
    }
  }
}
function voUsed(e, s = new Set()) { if (e.t === "v") s.add(e.i); else { voUsed(e.a, s); if (e.b) voUsed(e.b, s); } return s; }

/* ===================== ALIŞTIRMA: doğruluk tablosu ===================== */
ARD_TUR["vo-dogruluk"] = host => {
  setupWizard(host, () => {
    const n = 3, vars = VO_VARS.slice(0, n), N = 8;
    let e, on;
    for (let t = 0; t < 300; t++) {
      e = voGenExpr(n);
      on = new Set(range(N).filter(m => voEval(e, [bitAt(m, n, 0), bitAt(m, n, 1), bitAt(m, n, 2)])));
      if (on.size >= 2 && on.size <= 6) break;
    }
    const zeros = new Set(range(N).filter(m => !on.has(m)));
    const P = { n, vars, N, e, on, zeros, fill: {}, selM: new Set(), selMx: new Set(), selC: new Set() };
    P.src = "F(" + vars.join(",") + ") = " + voTex(e, vars);
    P.describe = d => { const f = el("div", "km-func"); tex(f, P.src); d.append(f, el("p", null, "Fonksiyonun doğruluk tablosunu ve kanonik biçimlerini bulun.")); };
    return P;
  }, [
    { name: "Doğruluk tablosu",
      help: P => "Her satırda değişkenlerin değerlerini ifadede yerine koyun ve $F$ sütununa tıklayarak 0 ya da 1 yazın.",
      render(body, P) {
        const t = el("table", "ard-t");
        const hr = el("tr");
        P.vars.forEach(v => hr.append(el("th", null, v)));
        hr.append(el("th", null, "m"), el("th", "sep", "F"));
        t.append(hr);
        range(P.N).forEach(m => {
          const tr = el("tr");
          P.vars.forEach((_, i) => tr.append(el("td", null, bitAt(m, P.n, i))));
          tr.append(el("td", "dim", m));
          const td = el("td", "sep"); td.dataset.k = m;
          cycleCell(td, ["0", "1"], () => P.fill[m], x => P.fill[m] = x);
          tr.append(td);
          t.append(tr);
        });
        body.append(t);
        P.table = t;
      },
      check(P) {
        let wrong = 0;
        range(P.N).forEach(m => {
          const ok = P.fill[m] === (P.on.has(m) ? "1" : "0");
          P.table.querySelector(`td[data-k="${m}"]`).classList.toggle("bad", !ok);
          if (!ok) wrong++;
        });
        return wrong ? { ok: false, msg: `${wrong} satır yanlış ya da boş (kırmızı). İfadeyi içten dışa doğru hesaplayın: önce parantezler ve tümleyenler.` }
          : { ok: true, msg: "Doğru. Şimdi mintermleri ve maxtermleri okuyun." };
      },
      show(P) { range(P.N).forEach(m => P.fill[m] = P.on.has(m) ? "1" : "0"); }
    },
    { name: "Σm ve ΠM",
      help: P => "Mintermlerin toplamı: $F = 1$ olan satırların numaraları. Maxtermlerin çarpımı: $F = 0$ olan satırların numaraları. İkisini de seçin.",
      render(body, P) {
        const col = el("div", "ard-col");
        const items = pre => range(P.N).map(m => ({ key: m, text: pre + subd(m) }));
        col.append(el("p", "vo-lbl", "F = Σm( … ): mintermler"));
        P.chM = voChips(items("m"), P.selM); col.append(P.chM);
        col.append(el("p", "vo-lbl", "F = ΠM( … ): maxtermler"));
        P.chMx = voChips(items("M"), P.selMx); col.append(P.chMx);
        body.append(col);
      },
      check(P) {
        const w1 = new Set(range(P.N).filter(m => P.selM.has(m) !== P.on.has(m)));
        const w2 = new Set(range(P.N).filter(m => P.selMx.has(m) !== P.zeros.has(m)));
        voMarkChips(P.chM, w1); voMarkChips(P.chMx, w2);
        if (!w1.size && !w2.size) return { ok: true, msg: `Doğru: F = Σm(${voIdx(P.on)}) = ΠM(${voIdx(P.zeros)}).` };
        return { ok: false, msg: `${w1.size} minterm, ${w2.size} maxterm seçimi yanlış. Bir numara ya mintermlerde ya maxtermlerde bulunur, ikisinde birden değil.` };
      },
      show(P) { P.selM = new Set(P.on); P.selMx = new Set(P.zeros); }
    },
    { name: "Tümleyen",
      help: P => "$\\overline{F}$, $F$'nin 0 olduğu satırlarda 1'dir. $\\overline{F}$'nin mintermlerini seçin.",
      render(body, P) {
        P.chC = voChips(range(P.N).map(m => ({ key: m, text: "m" + subd(m) })), P.selC);
        body.append(P.chC);
      },
      check(P) {
        const w = new Set(range(P.N).filter(m => P.selC.has(m) !== P.zeros.has(m)));
        voMarkChips(P.chC, w);
        return w.size ? { ok: false, msg: `${w.size} seçim yanlış. İpucu: F' fonksiyonunun mintermleri, F'nin maxtermleriyle aynı numaralardır.` }
          : { ok: true, msg: `Doğru: F' = Σm(${voIdx(P.zeros)}).` };
      },
      show(P) { P.selC = new Set(P.zeros); }
    },
    { name: "Özet", final: true,
      help: P => "Aynı fonksiyonun dört yazılışı:",
      render(body, P) {
        const col = el("div", "ard-col");
        const minT = [...P.on].sort((a, b) => a - b).map(m => termTex({ mask: 7, value: m }, P.vars));
        const maxT = [...P.zeros].sort((a, b) => a - b).map(m => "(" + P.vars.map((v, i) => voLit(v, bitAt(m, 3, i) === 1)).join(" + ") + ")");
        [P.src,
         `F = \\sum m(${voIdx(P.on)}) = ${minT.join(" + ")}`,
         `F = \\prod M(${voIdx(P.zeros)}) = ${maxT.join("")}`,
         `\\overline{F} = \\sum m(${voIdx(P.zeros)}) = \\prod M(${voIdx(P.on)})`].forEach(s => { const d = el("div", "ard-eq"); tex(d, s); col.append(d); });
        col.append(el("p", "not", "Maxtermde 0 olan değişken tümlenmemiş, 1 olan değişken tümlenmiş yazılır; mintermde tersi."));
        body.append(col);
      }
    }
  ]);
};

/* ===================== ALIŞTIRMA: kanonik biçime genişletme ===================== */
ARD_TUR["vo-kanonik"] = host => {
  setupWizard(host, () => {
    const n = Math.random() < 0.5 ? 3 : 4, vars = VO_VARS.slice(0, n), N = 1 << n, full = N - 1;
    let terms, on;
    for (let t = 0; t < 300; t++) {
      const k = 2 + rnd(2), seen = new Set();
      terms = [];
      while (terms.length < k) {
        const lits = 1 + rnd(n - 1);
        let mask = 0;
        while (popcount(mask) < lits) mask |= 1 << rnd(n);
        const c = { mask, value: rnd(N) & mask };
        if (seen.has(cubeKey(c))) continue;
        seen.add(cubeKey(c)); terms.push(c);
      }
      on = new Set(terms.flatMap(c => members(c, n)));
      const sub = terms.some((c, x) => terms.some((d, y) => x !== y && members(c, n).every(m => members(d, n).includes(m))));
      if (sub) continue;
      if (on.size >= 3 && on.size <= N - 2 && terms.some(c => popcount(c.mask) < n - 1 || n === 3)) break;
    }
    const zeros = new Set(range(N).filter(m => !on.has(m)));
    const P = { n, vars, N, full, terms, on, zeros, sel: terms.map(() => new Set()), selZ: new Set() };
    P.src = "F(" + vars.join(",") + ") = " + terms.map(c => termTex(c, vars)).join(" + ");
    P.describe = d => { const f = el("div", "km-func"); tex(f, P.src); d.append(f, el("p", null, "Fonksiyonu mintermlerin toplamı ve maxtermlerin çarpımı biçiminde yazın.")); };
    return P;
  }, [
    { name: "Terimleri genişlet",
      help: P => "Bir çarpım teriminde eksik olan her değişken için $(x + \\overline{x})$ ile çarpılır. Bu yüzden eksik değişkenleri olan bir terim, bu değişkenlerin her değeri için bir minterm verir. Her terimin kapsadığı mintermleri seçin.",
      render(body, P) {
        const col = el("div", "ard-col");
        P.boxes = P.terms.map((c, j) => {
          const row = el("div", "vo-trow");
          const lab = el("span", "vo-term"); tex(lab, termTex(c, P.vars));
          const miss = P.vars.filter((_, i) => !(c.mask & (1 << (P.n - 1 - i))));
          const ch = voChips(range(P.N).map(m => ({ key: m, text: "m" + subd(m) })), P.sel[j]);
          row.append(lab, el("span", "vo-miss", miss.length ? `eksik: ${miss.join(", ")} → ${1 << miss.length} minterm` : "zaten minterm"), ch);
          col.append(row);
          return ch;
        });
        body.append(col);
      },
      check(P) {
        let bad = 0;
        P.terms.forEach((c, j) => {
          const want = new Set(members(c, P.n));
          const w = new Set(range(P.N).filter(m => P.sel[j].has(m) !== want.has(m)));
          voMarkChips(P.boxes[j], w);
          if (w.size) bad++;
        });
        return bad ? { ok: false, msg: `${bad} terimde seçim yanlış. Terimdeki değişkenleri sabitleyin (tümlenmiş = 0, tümlenmemiş = 1), eksik olanları serbest bırakın.` }
          : { ok: true, msg: `Doğru. Birleşim: F = Σm(${voIdx(P.on)}). Ortak mintermler bir kez yazılır.` };
      },
      show(P) { P.terms.forEach((c, j) => P.sel[j] = new Set(members(c, P.n))); }
    },
    { name: "Maxtermler",
      help: P => `Mintermler ${voIdx(P.on)}. Maxtermlerin çarpımı, listede <b>olmayan</b> numaralardan oluşur. Onları seçin.`,
      render(body, P) {
        P.chZ = voChips(range(P.N).map(m => ({ key: m, text: "M" + subd(m) })), P.selZ);
        body.append(P.chZ);
      },
      check(P) {
        const w = new Set(range(P.N).filter(m => P.selZ.has(m) !== P.zeros.has(m)));
        voMarkChips(P.chZ, w);
        return w.size ? { ok: false, msg: `${w.size} seçim yanlış. Toplam ${P.N} numaranın her biri ya mintermdir ya maxterm.` }
          : { ok: true, msg: `Doğru: F = ΠM(${voIdx(P.zeros)}).` };
      },
      show(P) { P.selZ = new Set(P.zeros); }
    },
    { name: "Özet", final: true,
      help: P => "Genişletme adımları ve sonuç:",
      render(body, P) {
        const col = el("div", "ard-col");
        P.terms.forEach(c => {
          const miss = P.vars.filter((_, i) => !(c.mask & (1 << (P.n - 1 - i))));
          const d = el("div", "ard-eq");
          tex(d, termTex(c, P.vars) + (miss.length ? " = " + termTex(c, P.vars) + miss.map(v => "(" + v + " + \\overline{" + v + "})").join("") : "") +
            " \\;\\to\\; " + members(c, P.n).map(m => "m_{" + m + "}").join(" + "));
          col.append(d);
        });
        const s = el("div", "ard-eq");
        tex(s, `F = \\sum m(${voIdx(P.on)}) = \\prod M(${voIdx(P.zeros)})`);
        col.append(s, voStaticMap(P.vars, P.on, new Set()));
        body.append(col);
      }
    }
  ]);
};

/* ===================== ALIŞTIRMA: asal ve temel asal implikantlar ===================== */
ARD_TUR["vo-asal"] = host => {
  setupWizard(host, () => {
    const n = 4, vars = VO_VARS, N = 16;
    let on, dc, primes, ess;
    for (let t = 0; t < 500; t++) {
      on = new Set(); dc = new Set();
      const useDc = Math.random() < 0.35;
      range(N).forEach(m => { const r = Math.random(); if (r < 0.45) on.add(m); else if (useDc && r < 0.55) dc.add(m); });
      if (on.size < 5 || on.size > 11) continue;
      primes = voPrimes(n, on, dc);
      if (primes.length < 4 || primes.length > 7) continue;
      ess = primes.filter(p => [...on].some(m => (m & p.mask) === p.value && primes.filter(q => (m & q.mask) === q.value).length === 1));
      if (ess.length >= 1 && ess.length < primes.length) break;
    }
    // asal olmayan birkaç implikant ekle (bir asalın içindeki daha küçük gruplar)
    const decoys = [], keys = new Set(primes.map(cubeKey)), allowed = new Set([...on, ...dc]);
    for (const p of shuffle(primes.slice())) {
      const free = range(n).filter(i => !(p.mask & (1 << i)));
      if (!free.length) continue;
      const b = 1 << pick(free);
      const c = { mask: p.mask | b, value: p.value | (Math.random() < 0.5 ? b : 0) };
      if (!keys.has(cubeKey(c)) && members(c, n).some(m => on.has(m)) && isImplicant(c, n, allowed)) { keys.add(cubeKey(c)); decoys.push(c); }
      if (decoys.length >= 3) break;
    }
    const cands = shuffle([...primes, ...decoys]);
    const P = { n, vars, N, on, dc, primes, ess, cands, selP: new Set(), selE: new Set(), pk: new Set(primes.map(cubeKey)), ek: new Set(ess.map(cubeKey)) };
    P.describe = d => {
      const f = el("div", "km-func");
      tex(f, `F(A,B,C,D) = \\sum m(${voIdx(on)})` + (dc.size ? ` + \\sum d(${voIdx(dc)})` : ""));
      d.append(f);
    };
    return P;
  }, [
    { name: "Asal implikantlar",
      help: P => "Aşağıdaki terimlerin hepsi implikanttır (yalnızca 1 ve X içeren gruplar). Hangileri <b>asal</b>? Asal implikant, haritada daha büyük bir gruba genişletilemeyen gruptur.",
      render(body, P) {
        const row = el("div", "ard-row");
        P.ch1 = voChips(P.cands.map(c => ({ key: cubeKey(c), tex: termTex(c, P.vars) })), P.selP);
        row.append(voStaticMap(P.vars, P.on, P.dc), P.ch1);
        body.append(row);
      },
      check(P) {
        const w = new Set(P.cands.map(cubeKey).filter(k => P.selP.has(k) !== P.pk.has(k)));
        voMarkChips(P.ch1, w);
        return w.size ? { ok: false, msg: `${w.size} seçim yanlış. Her terim için haritada aynı grubu iki katına çıkarmayı deneyin: çıkabiliyorsa asal değildir.` }
          : { ok: true, msg: `Doğru: ${P.primes.length} asal implikant var.` };
      },
      show(P) { P.selP = new Set(P.pk); }
    },
    { name: "Temel asal implikantlar",
      help: P => "Bir 1'i yalnızca tek bir asal implikant kapsıyorsa o asal implikant <b>temeldir</b> ve her çözümde bulunur. Temel olanları seçin.",
      render(body, P) {
        const row = el("div", "ard-row");
        P.ch2 = voChips(P.primes.map(c => ({ key: cubeKey(c), tex: termTex(c, P.vars) })), P.selE);
        row.append(voStaticMap(P.vars, P.on, P.dc), P.ch2);
        body.append(row);
      },
      check(P) {
        const w = new Set(P.primes.map(cubeKey).filter(k => P.selE.has(k) !== P.ek.has(k)));
        voMarkChips(P.ch2, w);
        return w.size ? { ok: false, msg: `${w.size} seçim yanlış. Her 1 hücresi için onu kapsayan asal implikantları sayın; sayı 1 ise o implikant temeldir. X hücreleri sayılmaz.` }
          : { ok: true, msg: `Doğru: ${P.ess.length} temel asal implikant.` };
      },
      show(P) { P.selE = new Set(P.ek); }
    },
    { name: "Sonuç", final: true,
      help: P => "Temel asal implikantlar önce alınır; kalan 1'ler en az sayıda (ve en kısa) asal implikantla kapsanır.",
      render(body, P) {
        const col = el("div", "ard-col");
        const covered = new Set(P.ess.flatMap(c => members(c, P.n)).filter(m => P.on.has(m)));
        const rest = [...P.on].filter(m => !covered.has(m));
        const best = minimalCover(P.n, P.on, P.dc);
        const rows = [
          "\\text{Temel: } " + P.ess.map(c => termTex(c, P.vars)).join(",\\; "),
          rest.length ? `\\text{Kapsanmayan 1'ler: } ${rest.sort((a, b) => a - b).join(", ")}` : "\\text{Temel implikantlar bütün 1'leri kapsıyor.}",
          "F = " + best.cover.map(c => termTex(c, P.vars)).join(" + ")
        ];
        rows.forEach(s => { const d = el("div", "ard-eq"); tex(d, s); col.append(d); });
        col.append(voStaticMap(P.vars, P.on, P.dc, new Set(rest)), el("p", "not", "Vurgulu hücreler temel implikantlarca kapsanmayan 1'lerdir. Bazen bunlar için birden fazla eşit maliyetli seçim vardır."));
        body.append(col);
      }
    }
  ]);
};

/* ===================== ALIŞTIRMA: toplamlar çarpımı ===================== */
ARD_TUR["vo-pos"] = host => {
  setupWizard(host, () => {
    let pr, pos, sop;
    for (let t = 0; t < 200; t++) {
      pr = randomProblem([3, 4]);
      pr.dc = Math.random() < 0.6 ? new Set() : pr.dc;
      pos = posCover(pr.vars.length, pr.on, pr.dc);
      sop = minimalCover(pr.vars.length, pr.on, pr.dc).cover;
      if (pos.length >= 2 && pos.length <= 4) break;
    }
    const n = pr.vars.length, N = 1 << n;
    const zeros = new Set(range(N).filter(m => !pr.on.has(m) && !pr.dc.has(m)));
    const F = { vars: pr.vars };
    const posTex = flip => pos.map(c => sumTex(F, litsOf(c, n, flip))).join("");
    const opts = shuffle([
      { ok: true, s: "F = " + posTex(true) },
      { ok: false, s: "F = " + posTex(false), why: "Tümleme sırasında değişkenlerin de tümlenmesi gerekir (De Morgan)." },
      { ok: false, s: "F = " + pos.map(c => termTex(c, pr.vars)).join(" + "), why: "Bu, F' için bulduğunuz ifade; F değil." },
      { ok: false, s: "F = " + pos.map(c => "(" + litsOf(c, n, true).map(l => litTex(F, l)).join("") + ")").join(" + "), why: "De Morgan: çarpımın tümleyeni toplam, toplamın tümleyeni çarpım olur." }
    ]);
    const P = { ...pr, n, zeros, pos, sop, opts, choice: null, solved: false };
    P.describe = d => {
      const f = el("div", "km-func");
      tex(f, `F(${pr.vars.join(",")}) = \\sum m(${voIdx(pr.on)})` + (pr.dc.size ? ` + \\sum d(${voIdx(pr.dc)})` : ""));
      d.append(f, el("p", null, "Toplamlar çarpımı biçiminde en sade ifadeyi bulun."));
    };
    return P;
  }, [
    { name: "0'ları grupla",
      help: P => "$\\overline{F}$'nin 1'leri, $F$'nin 0'larıdır. Bu haritayı doldurup gruplayın: $\\overline{F}$ için en sade çarpımlar toplamı.",
      render(body, P) {
        const d = el("div", "kmap");
        d.dataset.vars = P.vars.join(","); d.dataset.minterms = [...P.zeros].join(",");
        if (P.dc.size) d.dataset.dontcares = [...P.dc].join(",");
        body.append(d);
        setupKmap(d, { name: "\\overline{F}", onSolved: () => { P.solved = true; } });
      },
      check(P) { return P.solved ? { ok: true, msg: "Doğru. Şimdi tümleyen alın." } : { ok: false, msg: "Harita henüz çözülmedi: haritadaki “Çözümü kontrol et” ile doğrulayın." }; },
      show(P) { P.solved = true; }
    },
    { name: "De Morgan",
      help: P => "$F = \\overline{\\overline{F}}$. Bulduğunuz ifadenin tümleyenini alın. Hangisi doğru?",
      render(body, P) {
        const box = el("div", "wz-opts");
        const fx = el("div", "ard-eq"); tex(fx, "\\overline{F} = " + P.pos.map(c => termTex(c, P.vars)).join(" + "));
        box.append(fx);
        P.opts.forEach((o, i) => {
          const b = el("button", "opt"); b.type = "button";
          b.setAttribute("aria-pressed", P.choice === i ? "true" : "false");
          const s = el("span", "opt-f"); tex(s, o.s); b.append(s);
          b.addEventListener("click", () => { P.choice = i; box.querySelectorAll(".opt").forEach(x => x.setAttribute("aria-pressed", "false")); b.setAttribute("aria-pressed", "true"); });
          box.append(b);
        });
        body.append(box);
      },
      check(P) {
        if (P.choice == null) return { ok: false, msg: "Önce bir seçenek seçin." };
        const o = P.opts[P.choice];
        return o.ok ? { ok: true, msg: "Doğru: her çarpım terimi, değişkenleri tümlenmiş bir toplam terimine dönüşür." } : { ok: false, msg: o.why };
      },
      show(P) { P.choice = P.opts.findIndex(o => o.ok); }
    },
    { name: "Karşılaştır", final: true,
      help: P => "Aynı fonksiyonun iki sade biçimi. Hangisinin daha az değişken kullandığına bakın:",
      render(body, P) {
        const col = el("div", "ard-col");
        const F = { vars: P.vars };
        const sopL = P.sop.reduce((a, c) => a + popcount(c.mask), 0), posL = P.pos.reduce((a, c) => a + popcount(c.mask), 0);
        [["Çarpımlar toplamı (1'ler)", "F = " + (P.sop.length ? P.sop.map(c => termTex(c, P.vars)).join(" + ") : "0"), sopL],
         ["Toplamlar çarpımı (0'lar)", "F = " + P.pos.map(c => sumTex(F, litsOf(c, P.n, true))).join(""), posL]].forEach(([t, s, l]) => {
          const d = el("div", "ard-eq"); tex(d, s);
          col.append(el("p", "vo-lbl", `${t}: ${l} değişken`), d);
        });
        col.append(el("p", "not", sopL === posL ? "İkisi eşit maliyetli." : sopL < posL ? "Bu fonksiyonda çarpımlar toplamı daha ucuz." : "Bu fonksiyonda toplamlar çarpımı daha ucuz."));
        body.append(col);
      }
    }
  ]);
};

/* ===================== KONU SLAYTLARI: kombinasyonel paneller ===================== */
const VO_SIMS = {
  vo_f1: { in: ["x", "y", "z"], out: ["F1", "F2"],
    f: v => ({ F1: v.x | ((1 - v.y) & v.z), F2: ((1 - v.x) & (1 - v.y) & v.z) | ((1 - v.x) & v.y & v.z) | (v.x & (1 - v.y)) }),
    note: v => "minterm " + bv(v, ["x", "y", "z"]), init: { z: 1 } },
  vo_kapi: { in: ["x", "y"], out: ["VE", "VEYA", "VEDEĞİL", "VEYADEĞİL", "XOR", "XNOR", "x'", "tampon"],
    f: v => ({ VE: v.x & v.y, VEYA: v.x | v.y, "VEDEĞİL": 1 - (v.x & v.y), "VEYADEĞİL": 1 - (v.x | v.y), XOR: v.x ^ v.y, XNOR: 1 - (v.x ^ v.y), "x'": 1 - v.x, tampon: v.x }),
    note: v => `x = ${v.x}, y = ${v.y}`, init: { x: 1 } },
  vo_cok: { in: ["x", "y", "z"], out: ["x⊕y⊕z", "(xyz)'", "(x↑y)↑z", "x↑(y↑z)"],
    f: v => { const nand = (a, b) => 1 - (a & b); return { "x⊕y⊕z": v.x ^ v.y ^ v.z, "(xyz)'": 1 - (v.x & v.y & v.z), "(x↑y)↑z": nand(nand(v.x, v.y), v.z), "x↑(y↑z)": nand(v.x, nand(v.y, v.z)) }; },
    note: v => { const k = v.x + v.y + v.z; return `${k} tane 1: ${k % 2 ? "tek" : "çift"} sayıda, XOR = ${k % 2}`; } },
  vo_tum: { in: ["x", "y", "z"], out: ["F1", "F1'"],
    f: v => { const F = ((1 - v.x) & v.y & (1 - v.z)) | ((1 - v.x) & (1 - v.y) & v.z); return { F1: F, "F1'": 1 - F }; },
    note: v => "minterm " + bv(v, ["x", "y", "z"]) }
};

/* ---------- kapı sembolleri ---------- */
function voGatesSpec() {
  const list = [["and", "VE", 2], ["or", "VEYA", 2], ["not", "DEĞİL", 1], ["buf", "tampon", 1], ["nand", "VEDEĞİL", 2], ["nor", "VEYADEĞİL", 2], ["xor", "XOR", 2], ["xnor", "XNOR", 2]];
  const gates = [], wires = [], terms = [], texts = [];
  list.forEach(([t, name, n], i) => {
    const col = i % 4, row = Math.floor(i / 4), x = 40 + col * 125, y = 20 + row * 95, h = n === 1 ? 24 : 40;
    const gy = y + (40 - h) / 2;
    gates.push({ id: "g" + i, t, n, x, y: gy, h });
    for (let k = 0; k < n; k++) {
      const py = gy + h * (2 * k + 1) / (2 * n);
      wires.push([{ x: x - 22, y: py, o: "h" }, "g" + i + ".i" + k]);
      texts.push({ x: x - 28, y: py + 4, s: n === 1 ? "x" : (k ? "y" : "x"), a: "end", cls: "lb small" });
    }
    const ox = t === "buf" ? x + 28 : outXOf(t, x, h);
    wires.push(["g" + i + ".o", { x: ox + 18, y: gy + h / 2, o: "h" }]);
    texts.push({ x: x + 30, y: y + 64, s: name, cls: "lb" });
  });
  return { w: 520, h: 205, gates, wires, terms, texts };
}

/* ---------- 16 fonksiyon tablosu ---------- */
const VO_16 = [
  ["F_0 = 0", "Sıfır", ""], ["F_1 = xy", "VE", "x · y"], ["F_2 = xy'", "Engelleme", "x/y"], ["F_3 = x", "Aktarma", ""],
  ["F_4 = x'y", "Engelleme", "y/x"], ["F_5 = y", "Aktarma", ""], ["F_6 = xy' + x'y", "XOR", "x ⊕ y"], ["F_7 = x + y", "VEYA", "x + y"],
  ["F_8 = (x + y)'", "VEYADEĞİL", "x ↓ y"], ["F_9 = xy + x'y'", "Eşdeğerlik (XNOR)", "(x ⊕ y)'"], ["F_10 = y'", "Tümleme", "y'"], ["F_11 = x + y'", "Gerektirme", "x ⊂ y"],
  ["F_12 = x'", "Tümleme", "x'"], ["F_13 = x' + y", "Gerektirme", "x ⊃ y"], ["F_14 = (xy)'", "VEDEĞİL", "x ↑ y"], ["F_15 = 1", "Bir", ""]
];
function voFill16(t) {
  const hr = el("tr");
  hr.append(el("th", null, "Fonksiyon"), el("th", "sep", "00"), el("th", null, "01"), el("th", null, "10"), el("th", null, "11"), el("th", "sep", "Adı"), el("th", null, "Simge"));
  t.append(hr);
  VO_16.forEach(([f, name, sym], i) => {
    const tr = el("tr");
    const fd = el("td"); fd.textContent = uni(f.replace(/_(\d+)/, "_$1")); tr.append(fd);
    range(4).forEach(r => tr.append(el("td", (r === 0 ? "sep " : "") + (bitAt(i, 4, r) ? "one" : "dim"), bitAt(i, 4, r))));
    tr.append(el("td", "sep vo-name", name), el("td", "dim", sym));
    t.append(tr);
  });
}
function voFillMinMax(t) {
  const hr = el("tr");
  hr.append(el("th", null, "x"), el("th", null, "y"), el("th", null, "z"), el("th", "sep", "Minterm"), el("th", null, ""), el("th", "sep", "Maxterm"), el("th", null, ""));
  t.append(hr);
  range(8).forEach(m => {
    const tr = el("tr");
    ["x", "y", "z"].forEach((_, i) => tr.append(el("td", null, bitAt(m, 3, i))));
    const mt = el("td", "sep"), Mt = el("td", "sep");
    tex(mt, termTex({ mask: 7, value: m }, ["x", "y", "z"]));
    tex(Mt, ["x", "y", "z"].map((v, i) => voLit(v, bitAt(m, 3, i) === 1)).join(" + "));
    tr.append(mt, el("td", "dim", "m" + subd(m)), Mt, el("td", "dim", "M" + subd(m)));
    t.append(tr);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  Object.assign(SIMS, VO_SIMS);
  document.querySelectorAll("table.dt[data-sim^='vo_']").forEach(setupTable);
  document.querySelectorAll(".sim[data-sim^='vo_']").forEach(setupSim);
  document.querySelectorAll("svg[data-vo-devre='kapilar']").forEach(s => drawCircuit(s, voGatesSpec()));
  document.querySelectorAll("table[data-vo-tablo='on-alti']").forEach(voFill16);
  document.querySelectorAll("table[data-vo-tablo='minmax']").forEach(voFillMinMax);
  // Salt okunur harita: data-vo-harita="A,B,C|1,3,5|dc|vurgulu"
  document.querySelectorAll("[data-vo-harita]").forEach(h => {
    const [v, o, d, hi] = h.dataset.voHarita.split("|");
    h.append(voStaticMap(v.split(","), new Set(nums(o)), new Set(nums(d)), hi ? new Set(nums(hi)) : null));
  });
});

