/* Sayısal Tasarım — vize sonrası ortak betik (ardışıl devreler, bellek, ASM).
   ders.js'ten SONRA yüklenir; ders.js'teki el, tex, sv, svText, drawCircuit, setupWizard,
   setupKmap, minimalCover, termTex, shuffle, setEq, subd, uni gibi yardımcıları kullanır.

   SLAYT EKLEME
   ------------
   Rastgele alıştırma:      <div class="ard" data-tur="zamanlama"></div>
                            (tür adları ARD_TUR nesnesine modül dosyalarında eklenir)
   Saatli deneme paneli:    <div class="ard-sim" data-sim="dff"></div>     (ARD_SIMS içinde tanımlı)
   Durum diyagramı:         <svg class="ard-durum" data-sim="ornek"></svg> (aynı tanımdan üretilir,
                            panelde saat verildikçe o anki durum vurgulanır)
   Dalga biçimi:            <svg class="ard-dalga" data-dalga="ad"></svg>   (ARD_DALGA içinde tanımlı)
*/
"use strict";

const ARD_TUR = {};    // tür adı → function(host)
const ARD_SIMS = {};   // saatli devre tanımları
const ARD_DALGA = {};  // sabit dalga biçimi tanımları
const ardSimListeners = {};

/* ===================== KÜÇÜK YARDIMCILAR ===================== */
const rnd = n => Math.floor(Math.random() * n);
const pick = a => a[rnd(a.length)];
const bstr = (x, w) => x.toString(2).padStart(w, "0");
const bitAt = (x, w, i) => (x >> (w - 1 - i)) & 1;          // i = 0 en anlamlı bit
const range = n => [...Array(n).keys()];
// "J_A" → J<sub>A</sub> içeren öğe (metin kaçışlı)
const subHtml = t => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/_\{?(\w+)\}?/g, "<sub>$1</sub>");
function elSub(tag, cls, t) { const e = el(tag, cls); e.innerHTML = subHtml(t); return e; }
function renderMath(node) {
  if (window.renderMathInElement) renderMathInElement(node, { delimiters: [{ left: "$", right: "$", display: false }], throwOnError: false });
}
// Tıklandıkça değer döndüren tablo hücresi. vals: ["0","1"] ya da ["0","1","X"]; null = boş ("?")
function cycleCell(td, vals, get, set, onChange) {
  td.classList.add("tik");
  td.tabIndex = 0;
  td.setAttribute("role", "button");
  const paint = () => {
    const v = get();
    td.textContent = v == null ? "?" : v;
    td.classList.toggle("one", v === "1");
    td.classList.toggle("bos", v == null);
  };
  td.addEventListener("click", () => {
    const v = get();
    const i = v == null ? -1 : vals.indexOf(v);
    set(vals[(i + 1) % vals.length]);
    td.classList.remove("bad");
    paint();
    if (onChange) onChange();
  });
  td.addEventListener("keydown", e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); e.stopPropagation(); td.click(); } });
  paint();
  return paint;
}
// Bir sayı girişi (ör. adres biti sayısı)
function numInput(get, set, w) {
  const i = el("input", "ard-num");
  i.type = "text";
  i.inputMode = "numeric";
  i.size = w || 4;
  i.value = get() ?? "";
  i.addEventListener("input", () => { set(i.value.trim()); i.classList.remove("bad"); });
  i.addEventListener("keydown", e => e.stopPropagation());
  return i;
}

/* ===================== FLIP-FLOPLAR ===================== */
const FF_IN = { D: ["D"], T: ["T"], JK: ["J", "K"], SR: ["S", "R"] };
// Sonraki durum. inp: {D}|{T}|{J,K}|{S,R}. SR'de S=R=1 → null (tanımsız)
function ffNext(type, inp, q) {
  switch (type) {
    case "D": return inp.D;
    case "T": return q ^ inp.T;
    case "JK": return inp.J && inp.K ? 1 - q : inp.J ? 1 : inp.K ? 0 : q;
    case "SR": return inp.S && inp.R ? null : inp.S ? 1 : inp.R ? 0 : q;
  }
}
// Uyarma tablosu: q → q1 geçişi için gereken girişler ("0" | "1" | "X")
function ffExcite(type, q, q1) {
  switch (type) {
    case "D": return { D: String(q1) };
    case "T": return { T: String(q ^ q1) };
    case "JK": return q === 0 ? { J: String(q1), K: "X" } : { J: "X", K: String(1 - q1) };
    case "SR": return q === q1 ? (q ? { S: "X", R: "0" } : { S: "0", R: "X" }) : (q1 ? { S: "1", R: "0" } : { S: "0", R: "1" });
  }
}
const FF_CHAR = {
  D: "Q(t+1) = D",
  T: "Q(t+1) = T \\oplus Q",
  JK: "Q(t+1) = JQ' + K'Q",
  SR: "Q(t+1) = S + R'Q,\\; SR = 0"
};
const FF_CHAR_TEX = {
  D: "Q(t+1) = D",
  T: "Q(t+1) = T \\oplus Q",
  JK: "Q(t+1) = J\\overline{Q} + \\overline{K}Q",
  SR: "Q(t+1) = S + \\overline{R}Q \\quad (SR = 0)"
};

// drawCircuit için flip-flop bloğu. pins: <id>.D / .J .K / .T / .S .R, <id>.clk, <id>.Q
function ffBlock(id, x, y, type, name, cikis) {   // cikis: "Q" (varsayılan) ya da "Qn" — yalnız kullanılan çıkış çizilir
  const ins = FF_IN[type];
  const pins = ins.map((n, i) => ({ n, side: "left", at: ins.length === 1 ? 0.3 : (i === 0 ? 0.22 : 0.78), lbl: n }));
  if (ins.length === 2) pins.push({ n: "clk", side: "left", at: 0.5 });
  else pins.push({ n: "clk", side: "left", at: 0.72 });
  // Yalnız kullanılan çıkış çizilir (hoca kararı 29/11/2026): yalnız Q' gerekiyorsa Q', aksi hâlde Q;
  // ikisi birden gerekiyorsa Q çizilir ve Q' ondan DEĞİL kapısıyla alınır.
  if (cikis === "Qn") pins.push({ n: "Qn", side: "right", at: 0.75, lbl: "Q'" });
  else pins.push({ n: "Q", side: "right", at: 0.25, lbl: "Q" });
  const h = 64, w = 56, cy = y + h * (ins.length === 2 ? 0.5 : 0.72);
  return {
    block: { id, x, y, w, h, label: name || "", small: true, pins },
    lines: [`M${x} ${cy - 6}L${x + 8} ${cy}L${x} ${cy + 6}`]   // saat üçgeni
  };
}

/* ===================== DALGA BİÇİMİ ===================== */
/* rows: [{ name, kind: "clock" | "in" | "out", v: [v0..vN] (0/1/null), edit, bad: Set(k) }]
   Zaman: N saat çevrimi. Yükselen kenar k = 1..N anındadır.
   "in"  satırının k. değeri kenar k'dan yarım çevrim önce başlar (kenarda kararlıdır),
   "out" satırının k. değeri kenar k'da başlar (flip-flop çıkışı). */
function drawWaves(svg, rows, N, opts = {}) {
  svg.replaceChildren();
  const LW = opts.labelW || 46, SW = opts.slotW || 34, RH = 34, top = 18;
  const W = LW + SW * (N + 1) + 10, H = top + RH * rows.length + 6;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.style.maxWidth = Math.round(W * 1.6) + "px";
  const g = sv("g", {}, svg);
  const X = t => LW + SW * t;
  for (let k = 1; k <= N; k++) {
    sv("line", { x1: X(k), y1: top - 4, x2: X(k), y2: H - 4, class: "edge" }, g);
    svText(g, X(k), top - 7, String(k), "middle", "lb tiny");
  }
  rows.forEach((r, ri) => {
    const y0 = top + RH * ri, hi = y0 + 6, lo = y0 + RH - 8, mid = (hi + lo) / 2;
    svText(g, 6, mid + 4, r.name, "start", "lb");
    let segs = [];
    if (r.kind === "clock") {
      segs.push([0, 1, 0]);
      for (let k = 1; k <= N; k++) segs.push([k, k + 0.5, 1], [k + 0.5, k + 1, 0]);
    } else {
      const sh = r.kind === "in" ? 0.5 : 0;
      r.v.forEach((v, k) => {
        const a = Math.max(0, k - sh), b = k === r.v.length - 1 ? N + 1 : k + 1 - sh;
        segs.push([a, b, v, k]);
      });
    }
    let d = "", prevY = null;
    segs.forEach(([a, b, v, k]) => {
      if (v == null) {
        if (prevY != null) d += `L${X(a)} ${prevY}`;
        sv("rect", { x: X(a) + 1, y: hi, width: X(b) - X(a) - 2, height: lo - hi, class: "w-unk" }, g);
        if (r.edit) svText(g, (X(a) + X(b)) / 2, mid + 4, "?", "middle", "lb small");
        prevY = null;
        return;
      }
      const yy = v ? hi : lo;
      if (prevY == null) d += `M${X(a)} ${yy}`; else d += `L${X(a)} ${yy}`;
      d += `L${X(b)} ${yy}`;
      prevY = yy;
    });
    if (d) sv("path", { d, class: "wave" + (r.kind === "out" ? " out" : "") }, g);
    if (r.edit) {
      segs.forEach(([a, b, v, k]) => {
        if (k == null || (r.fixed0 !== false && k === 0)) return;
        const rc = sv("rect", { x: X(a) + 1, y: y0 + 2, width: X(b) - X(a) - 2, height: RH - 4, class: "w-hit" + (r.bad && r.bad.has(k) ? " bad" : ""), tabindex: 0, role: "button",
          "aria-label": `${r.name}, ${k}. kenardan sonra: ${v == null ? "boş" : v}` }, g);
        const act = () => opts.onToggle && opts.onToggle(ri, k);
        rc.addEventListener("click", act);
        rc.addEventListener("keydown", e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); e.stopPropagation(); act(); } });
      });
    }
  });
}

/* ===================== DURUM DİYAGRAMI ===================== */
/* spec: { states: [{ id, label, out }], edges: [{ from, to, label }], cur, start, w, h } */
let ardMarker = 0;
function drawStateDiagram(svg, spec) {
  svg.replaceChildren();
  const n = spec.states.length;
  const w = spec.w || (n <= 2 ? 360 : n <= 4 ? 400 : 460), h = spec.h || (n <= 2 ? 190 : n <= 4 ? 330 : 400);
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  svg.style.maxWidth = Math.round(w * 2) + "px";
  const mid = "ok" + (++ardMarker);
  const defs = sv("defs", {}, svg);
  const mk = sv("marker", { id: mid, viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 5.5, markerHeight: 5.5, orient: "auto-start-reverse" }, defs);
  sv("path", { d: "M0 0L10 5L0 10Z", class: "ok-uc" }, mk);
  const g = sv("g", {}, svg);
  const cx = w / 2, cy = h / 2, R = Math.min(w, h) / 2 - (n <= 2 ? 30 : 58), r = 22;
  const pos = {};
  const a0 = n === 2 ? 180 : -90 - (n % 2 === 0 ? 180 / n : 0);
  spec.states.forEach((s, i) => {
    const a = (a0 + 360 * i / n) * Math.PI / 180;
    pos[s.id] = spec.pos && spec.pos[s.id] ? { x: spec.pos[s.id][0], y: spec.pos[s.id][1] } : { x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) };
  });
  let sinirlar = [];
  if (spec.ayri !== false) sinirlar = ardAyriKenarlar(g, spec, pos, cx, cy, r, mid);   // varsayılan: her geçiş ayrı ok (ayri: false eski birleştirilmiş çizim)
  else {
    // aynı çiftteki kenarları birleştir
    const merged = new Map();
    spec.edges.forEach(e => {
      const k = e.from + "→" + e.to;
      if (!merged.has(k)) merged.set(k, { from: e.from, to: e.to, labels: [] });
      if (e.label != null && e.label !== "") merged.get(k).labels.push(e.label);
    });
    merged.forEach(e => {
      const A = pos[e.from], B = pos[e.to];
      if (!A || !B) return;
      const lab = e.labels.join(", ");
      const hot = spec.hotEdge && spec.hotEdge[0] === e.from && spec.hotEdge[1] === e.to;
      if (e.from === e.to) {
        let ux = A.x - cx, uy = A.y - cy, L = Math.hypot(ux, uy);
        if (L < 1) { ux = 0; uy = -1; L = 1; }
        ux /= L; uy /= L;
        const ang = Math.atan2(uy, ux), sp = 0.45;
        const p1 = { x: A.x + r * Math.cos(ang - sp), y: A.y + r * Math.sin(ang - sp) };
        const p2 = { x: A.x + r * Math.cos(ang + sp), y: A.y + r * Math.sin(ang + sp) };
        const far = r + 42;
        const c1 = { x: A.x + far * Math.cos(ang - 0.6), y: A.y + far * Math.sin(ang - 0.6) };
        const c2 = { x: A.x + far * Math.cos(ang + 0.6), y: A.y + far * Math.sin(ang + 0.6) };
        sv("path", { d: `M${p1.x} ${p1.y}C${c1.x} ${c1.y} ${c2.x} ${c2.y} ${p2.x} ${p2.y}`, class: "ok" + (hot ? " hot" : ""), "marker-end": `url(#${mid})` }, g);
        svText(g, A.x + (r + 40) * ux, A.y + (r + 40) * uy + 4 + (uy > 0.5 ? 6 : 0), lab, "middle", "lb halo");
        return;
      }
      const dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy);
      const nx = -dy / L, ny = dx / L;
      const both = merged.has(e.to + "→" + e.from);
      const bend = both ? 22 : 0;
      const C = { x: (A.x + B.x) / 2 + nx * bend * 2, y: (A.y + B.y) / 2 + ny * bend * 2 };
      const toward = (P, Q, rr) => { const ex = Q.x - P.x, ey = Q.y - P.y, l = Math.hypot(ex, ey); return { x: P.x + ex / l * rr, y: P.y + ey / l * rr }; };
      const s = toward(A, both ? C : B, r), t = toward(B, both ? C : A, r + 1);
      sv("path", { d: both ? `M${s.x} ${s.y}Q${C.x} ${C.y} ${t.x} ${t.y}` : `M${s.x} ${s.y}L${t.x} ${t.y}`, class: "ok" + (hot ? " hot" : ""), "marker-end": `url(#${mid})` }, g);
      const mx = 0.25 * A.x + 0.5 * C.x + 0.25 * B.x, my = 0.25 * A.y + 0.5 * C.y + 0.25 * B.y;
      const off = both ? 9 : 10;
      svText(g, mx + nx * off, my + ny * off + 4, lab, "middle", "lb halo");
    });
  }
  if (spec.start != null && pos[spec.start]) {
    const A = pos[spec.start];
    sv("path", { d: `M${A.x - r - 26} ${A.y - r - 14}L${A.x - r * 0.72} ${A.y - r * 0.72}`, class: "ok", "marker-end": `url(#${mid})` }, g);
  }
  // görünüm kutusu: durumlar, döngüler ve etiketler sığacak kadar genişler (yalnızca büyür)
  let x0 = 0, y0 = 0, x1 = w, y1 = h;
  Object.values(pos).forEach(P => { x0 = Math.min(x0, P.x - r - 6); y0 = Math.min(y0, P.y - r - 6); x1 = Math.max(x1, P.x + r + 6); y1 = Math.max(y1, P.y + r + 6); });
  sinirlar.forEach(q => { const yw = q.lab ? String(q.lab).length * 5.2 + 6 : 6; x0 = Math.min(x0, q.x - yw); x1 = Math.max(x1, q.x + yw); y0 = Math.min(y0, q.y - 12); y1 = Math.max(y1, q.y + 12); });
  if (spec.start != null && pos[spec.start]) { const A = pos[spec.start]; x0 = Math.min(x0, A.x - r - 30); y0 = Math.min(y0, A.y - r - 18); }
  if (x0 < 0 || y0 < 0 || x1 > w || y1 > h) {
    svg.setAttribute("viewBox", `${x0} ${y0} ${x1 - x0} ${y1 - y0}`);
    svg.style.maxWidth = Math.round((x1 - x0) * 2) + "px";
  }
  spec.states.forEach(s => {
    const P = pos[s.id];
    sv("circle", { cx: P.x, cy: P.y, r, class: "durum" + (spec.cur === s.id ? " cur" : "") }, g);
    if (s.out != null) {
      svText(g, P.x, P.y - 2, s.label, "middle", "lb" + (String(s.label).length >= 4 ? " uzun" : ""));
      svText(g, P.x, P.y + 13, s.out, "middle", "lb small");
    } else svText(g, P.x, P.y + 4, s.label, "middle", "lb" + (String(s.label).length >= 4 ? " uzun" : ""));   // 4+ karakter daireye sığsın
  });
  ardSigdirSonra(svg);
}

/* Durum diyagramlarının yüksekliği slayta göre (29/11/2026, projeksiyonda okunurluk için):
   diyagram en çok ekranın %62'si kadar büyür (ardisil.css); slayt ya da içindeki bir kutu taşarsa adım adım küçülür.
   Alt sınır %40: yazılar 14'ten 17 birime büyüdüğü için %40'taki yazı eski %48'deki yazıyla aynı boydadır.
   Slayt değişince, pencere boyu değişince ve diyagram yeniden çizilince çalışır. */
const ARD_EN_COK = 62, ARD_EN_AZ = 40;
function ardSigdir(section) {
  if (!section) return;
  // yalnız varsayılan boyuttaki diyagramlar: destenin kendi sınırı olanlara (ör. .kucuk) dokunulmaz
  const varsayilan = innerHeight * ARD_EN_COK / 100;
  const svgs = [...section.querySelectorAll("svg.ard-durum, svg.ard-d")].filter(s => {
    s.style.maxHeight = "";
    return Math.abs(parseFloat(getComputedStyle(s).maxHeight) - varsayilan) < 1;
  });
  if (!svgs.length) return;
  // slayt ya da içindeki kaydırılabilir bir kutu (ör. .yan sütunu) taşıyor mu?
  const kutular = [section, ...[...section.querySelectorAll("*")].filter(e => /(auto|scroll)/.test(getComputedStyle(e).overflowY))];
  const tasiyor = () => kutular.some(k => k.scrollHeight > k.clientHeight + 1);
  let vh = ARD_EN_COK;
  svgs.forEach(s => { s.style.maxHeight = vh + "vh"; });
  while (tasiyor() && vh > ARD_EN_AZ) {
    vh -= 2;
    svgs.forEach(s => { s.style.maxHeight = vh + "vh"; });
  }
}
let ardSigdirBekleyen = false;
function ardSigdirSonra(svg) {
  if (ardSigdirBekleyen || !window.Reveal || !Reveal.isReady || !Reveal.isReady()) return;
  const sec = svg.closest(".slides > section, .slides > section > section");
  if (!sec || sec !== Reveal.getCurrentSlide()) return;
  ardSigdirBekleyen = true;
  requestAnimationFrame(() => { ardSigdirBekleyen = false; ardSigdir(Reveal.getCurrentSlide()); });
}
if (window.Reveal && Reveal.on) {
  const simdiki = () => ardSigdir(Reveal.getCurrentSlide());
  Reveal.on("ready", simdiki);
  Reveal.on("slidechanged", simdiki);
  Reveal.on("resize", simdiki);
}

/* Varsayılan (spec.ayri !== false): her geçiş kendi okuyla çizilir (etiketler virgülle birleştirilmez).
   Aynı iki durum arasındaki oklar (iki yönde de) farklı bükülür; etiket kendi yayının dış tarafına yazılır.
   Aynı durumdaki birden çok döngü farklı açılara yayılır. */
function ardAyriKenarlar(g, spec, pos, cx, cy, r, mid) {
  const dongu = new Map(), cift = new Map();
  spec.edges.forEach(e => {
    if (!pos[e.from] || !pos[e.to]) return;
    if (e.from === e.to) { if (!dongu.has(e.from)) dongu.set(e.from, []); dongu.get(e.from).push(e); return; }
    const [u, v] = [e.from, e.to].sort((p, q) => String(p).localeCompare(String(q), undefined, { numeric: true }));
    const k = u + "|" + v;
    if (!cift.has(k)) cift.set(k, { u, v, list: [] });
    cift.get(k).list.push(e);
  });
  const sinif = e => "ok" + (spec.hotEdge && spec.hotEdge[0] === e.from && spec.hotEdge[1] === e.to ? " hot" : "");
  // etiket yerleşimi: durum daireleri ve önceki etiketlerle çakışmayan ilk aday konum seçilir
  const engel = Object.values(pos).map(P => ({ x: P.x - r, y: P.y - r, w: 2 * r, h: 2 * r }));
  const kutu = (x, y, lab) => { const w = String(lab).length * 10.4 + 8, h = 21; /* ok etiketi 17px kalın (ardisil.css .okta) */ return { x: x - w / 2, y: y - h / 2 - 1, w, h }; };
  const cakisir = (k, o) => Math.min(k.x + k.w, o.x + o.w) - Math.max(k.x, o.x) > 1 && Math.min(k.y + k.h, o.y + o.h) - Math.max(k.y, o.y) > 1;
  const etiket = (adaylar, lab) => {
    let sec = adaylar[0];
    for (const c of adaylar) { if (!engel.some(o => cakisir(kutu(c.x, c.y, lab), o))) { sec = c; break; } }
    engel.push(kutu(sec.x, sec.y, lab));
    svText(g, sec.x, sec.y + 5, lab, "middle", "lb halo okta");
  };
  const sinirlar = [];                                    // çizim alanını genişletmek için
  dongu.forEach((list, sid) => {
    const A = pos[sid];
    let ux = A.x - cx, uy = A.y - cy, L = Math.hypot(ux, uy);
    if (L < 1) { ux = 0; uy = -1; L = 1; }
    const taban = Math.atan2(uy / L, ux / L);
    list.forEach((e, i) => {
      const ang = taban + (i - (list.length - 1) / 2) * 1.05, sp = 0.42, far = r + 40;
      const p1 = { x: A.x + r * Math.cos(ang - sp), y: A.y + r * Math.sin(ang - sp) };
      const p2 = { x: A.x + r * Math.cos(ang + sp), y: A.y + r * Math.sin(ang + sp) };
      const c1 = { x: A.x + far * Math.cos(ang - 0.6), y: A.y + far * Math.sin(ang - 0.6) };
      const c2 = { x: A.x + far * Math.cos(ang + 0.6), y: A.y + far * Math.sin(ang + 0.6) };
      sv("path", { d: `M${p1.x} ${p1.y}C${c1.x} ${c1.y} ${c2.x} ${c2.y} ${p2.x} ${p2.y}`, class: sinif(e), "marker-end": `url(#${mid})` }, g);
      // döngü etiketi döngü çizgisinin tepesinde (üstünde): t = 0,5 noktası
      const lx = 0.125 * p1.x + 0.375 * c1.x + 0.375 * c2.x + 0.125 * p2.x, ly = 0.125 * p1.y + 0.375 * c1.y + 0.375 * c2.y + 0.125 * p2.y;
      etiket([{ x: lx, y: ly }, { x: lx + 16 * Math.cos(ang), y: ly + 16 * Math.sin(ang) }], e.label);
      sinirlar.push({ x: lx, y: ly, lab: e.label }, { x: A.x + (r + 36) * Math.cos(ang), y: A.y + (r + 36) * Math.sin(ang) });
    });
  });
  const toward = (P, Q, rr) => { const ex = Q.x - P.x, ey = Q.y - P.y, l = Math.hypot(ex, ey); return { x: P.x + ex / l * rr, y: P.y + ey / l * rr }; };
  cift.forEach(({ u, v, list }) => {
    const U = pos[u], V = pos[v];
    const dx = V.x - U.x, dy = V.y - U.y, L = Math.hypot(dx, dy);
    const nx = -dy / L, ny = dx / L;                      // u → v yönüne göre sabit normal
    list.sort((p, q) => (p.from === u ? 0 : 1) - (q.from === u ? 0 : 1) || String(p.label).localeCompare(String(q.label)));
    const m = list.length, adim = 30;
    list.forEach((e, i) => {
      const b = m === 1 ? 0 : (i - (m - 1) / 2) * adim; // tepe noktasının doğrudan uzaklığı
      const A = pos[e.from], B = pos[e.to];
      const C = { x: (U.x + V.x) / 2 + nx * b * 2, y: (U.y + V.y) / 2 + ny * b * 2 };
      const s = toward(A, b ? C : B, r), t = toward(B, b ? C : A, r + 1);
      sv("path", { d: b ? `M${s.x} ${s.y}Q${C.x} ${C.y} ${t.x} ${t.y}` : `M${s.x} ${s.y}L${t.x} ${t.y}`, class: sinif(e), "marker-end": `url(#${mid})` }, g);
      // etiket okun kaynağa yakın kısmında (t = 0,38); çakışırsa okun başka noktaları ya da öbür yanı denenir
      const Q = b ? C : { x: (s.x + t.x) / 2, y: (s.y + t.y) / 2 }, yon = b === 0 ? 1 : Math.sign(b);
      const nokta = T => ({ x: (1 - T) * (1 - T) * s.x + 2 * (1 - T) * T * Q.x + T * T * t.x, y: (1 - T) * (1 - T) * s.y + 2 * (1 - T) * T * Q.y + T * T * t.y });
      // etiket okun ÜSTÜNE yazılır (arkası zemin rengiyle örtülür): hangi oka ait olduğu karışmaz
      const adaylar = [0.4, 0.3, 0.5, 0.6, 0.22, 0.7].map(T => nokta(T));
      void yon;
      etiket(adaylar, e.label);
    });
  });
  return sinirlar;
}

/* ===================== SAATLİ DENEME PANELİ ===================== */
/* ARD_SIMS[id] = {
     in: ["x"], state: ["A","B"], out: ["y"],         (out isteğe bağlı)
     next: (v, s) => ({A, B}),  outf: (v, s) => ({y}), (Mealy: girişe bağlı; Moore: moore: true)
     init: {A:0, B:0}, note: (v, s, o) => "...", labels: {A: "Q_A"} , names: code => "S0"
   } */
function simCode(def, s) { return def.state.reduce((a, b) => a * 2 + (s[b] ? 1 : 0), 0); }
function simDiagram(def) {
  const k = def.state.length, ni = def.in.length;
  const name = c => def.names ? def.names(c) : bstr(c, k);
  const states = range(1 << k).filter(c => !def.skip || !def.skip(c)).map(c => {
    const s = {}; def.state.forEach((b, i) => s[b] = bitAt(c, k, i));
    const st = { id: c, label: name(c) };
    if (def.moore && def.outf) st.out = def.out.map(o => def.outf({}, s)[o]).join("");
    return st;
  });
  // dongu: girişsiz sayıcılarda durumlar çember üzerine sayma sırasıyla dizilir (oklar çaprazlanmaz)
  if (def.dongu && !ni) {
    const sira = [], kalan = new Map(states.map(st => [st.id, st]));
    let c = simCode(def, def.init || {});
    if (!kalan.has(c)) c = states[0].id;
    while (kalan.has(c)) {
      sira.push(kalan.get(c)); kalan.delete(c);
      const s = {}; def.state.forEach((b, i) => s[b] = bitAt(c, k, i));
      c = simCode(def, def.next({}, s));
    }
    states.splice(0, states.length, ...sira, ...kalan.values());
  }
  const edges = [];
  states.forEach(st => {
    const s = {}; def.state.forEach((b, i) => s[b] = bitAt(st.id, k, i));
    range(1 << ni).forEach(ic => {
      const v = {}; def.in.forEach((b, i) => v[b] = bitAt(ic, ni, i));
      const nx = def.next(v, s);
      const to = simCode(def, nx);
      let lab = ni ? bstr(ic, ni) : "";
      if (def.outf && !def.moore) lab += "/" + def.out.map(o => def.outf(v, s)[o]).join("");
      edges.push({ from: st.id, to, label: lab });
    });
  });
  return { states, edges };
}

function setupClocked(host) {
  const id = host.dataset.sim, def = ARD_SIMS[id];
  if (!def) return;
  keepTouch(host);
  host.addEventListener("keydown", e => { if (e.target.closest("button") && (e.key === " " || e.key === "Enter")) e.stopPropagation(); });
  const L = b => (def.labels && def.labels[b]) || b;
  const v = {}, s = {};
  const reset = () => {
    def.in.forEach(b => v[b] = (def.initIn && def.initIn[b]) || 0);
    def.state.forEach(b => s[b] = (def.init && def.init[b]) || 0);
  };
  reset();
  let hist = [];
  host.classList.add("ard-panel");
  host.append(el("div", "sim-t", "Deneyin: girişleri ayarlayıp saat verin"));
  const grid = el("div", "ard-pgrid");
  const inBtns = {};
  const inRow = el("div", "ard-prow");
  inRow.append(el("span", "sim-l", "Giriş"));
  def.in.forEach(b => {
    const w = el("span", "mx-bit");
    const bt = el("button", "bit");
    bt.type = "button";
    bt.addEventListener("click", () => {
      v[b] ^= 1;
      if (def.live) {            // mandal: saat yok, durum girişle hemen değişir
        const nx = def.next(v, s);
        if (def.state.every(x => nx[x] != null) && def.state.some(x => nx[x] !== s[x])) {
          hist.push({ k: hist.length + 1, i: def.in.map(x => v[x]).join(""), s: def.state.map(x => s[x]).join(""), n: def.state.map(x => nx[x]).join(""), o: "" });
          Object.assign(s, nx);
        }
      }
      paint();
    });
    w.append(elSub("span", null, L(b)), bt);
    inRow.append(w);
    inBtns[b] = bt;
  });
  const stRow = el("div", "ard-prow");
  stRow.append(el("span", "sim-l", "Durum"));
  const stCells = {};
  def.state.forEach(b => { const w = el("span", "mx-bit"); const c = el("span", "bit o"); w.append(elSub("span", null, L(b)), c); stRow.append(w); stCells[b] = c; });
  const outRow = el("div", "ard-prow");
  const outCells = {};
  if (def.out && def.out.length) {
    outRow.append(el("span", "sim-l out", "Çıkış"));
    def.out.forEach(b => { const w = el("span", "mx-bit"); const c = el("span", "bit o"); w.append(elSub("span", null, L(b)), c); outRow.append(w); outCells[b] = c; });
  }
  const nextRow = el("div", "ard-prow ard-next");
  const bar = el("div", "km-bar");
  const clk = el("button", "btn primary", "Saat ↑");
  const rst = el("button", "btn", "Sıfırla");
  if (!def.live) bar.append(clk);
  bar.append(rst);
  if (def.live) host.querySelector(".sim-t").textContent = "Deneyin: girişler değişince durum hemen güncellenir (saat yok)";
  grid.append(inRow, stRow, outRow);
  if (!def.live) grid.append(nextRow);
  const note = el("p", "sim-n");
  const ht = el("table", "ard-hist");
  host.append(grid, bar, note, ht);
  function outs() { return def.outf ? def.outf(v, s) : {}; }
  function paint() {
    def.in.forEach(b => { inBtns[b].textContent = v[b]; inBtns[b].setAttribute("aria-pressed", v[b] ? "true" : "false"); });
    def.state.forEach(b => { stCells[b].textContent = s[b]; stCells[b].classList.toggle("one", s[b] === 1); });
    const o = outs();
    (def.out || []).forEach(b => { const x = o[b]; outCells[b].textContent = x == null ? "X" : x; outCells[b].classList.toggle("one", x === 1); });
    const nx = def.next(v, s);
    nextRow.replaceChildren(el("span", "sim-l", "Sonraki"), elSub("span", "ard-nx", def.state.map(b => L(b) + "=" + (nx[b] == null ? "?" : nx[b])).join("  ")));
    note.textContent = def.note ? def.note(v, s, o, nx) : "";
    ht.replaceChildren();
    if (hist.length) {
      const hr = el("tr");
      hr.append(el("th", null, def.live ? "Değişim" : "Kenar"), elSub("th", null, def.in.map(L).join("")), el("th", null, "Durum"), el("th", null, "Sonraki"));
      if (def.out && def.out.length && !def.live) hr.append(elSub("th", null, def.out.map(L).join("")));
      ht.append(hr);
      hist.slice(-6).forEach(h => {
        const tr = el("tr");
        tr.append(el("td", null, h.k), el("td", null, h.i), el("td", null, h.s), el("td", null, h.n));
        if (def.out && def.out.length && !def.live) tr.append(el("td", null, h.o));
        ht.append(tr);
      });
    }
    (ardSimListeners[id] || []).forEach(f => f(simCode(def, s), v, s));
  }
  clk.addEventListener("click", () => {
    const nx = def.next(v, s), o = outs();
    if (def.state.some(b => nx[b] == null)) { note.textContent = def.undefinedMsg || "Bu girişlerle sonraki durum tanımsız (yasak giriş)."; return; }
    hist.push({ k: hist.length + 1, i: def.in.map(b => v[b]).join(""), s: def.state.map(b => s[b]).join(""), n: def.state.map(b => nx[b]).join(""), o: (def.out || []).map(b => o[b] == null ? "X" : o[b]).join("") });
    Object.assign(s, nx);
    paint();
  });
  rst.addEventListener("click", () => { reset(); hist = []; paint(); });
  paint();
}

function setupSimDiagram(svg) {
  const id = svg.dataset.sim, def = ARD_SIMS[id];
  if (!def) return;
  const d = def.diagram ? def.diagram() : simDiagram(def);
  const draw = cur => drawStateDiagram(svg, Object.assign({}, d, { cur, w: def.dw, h: def.dh, pos: def.pos }));
  svg.setAttribute("role", "img");
  if (!svg.getAttribute("aria-label")) svg.setAttribute("aria-label", "Durum diyagramı");
  draw(simCode(def, def.init || {}));
  (ardSimListeners[id] = ardSimListeners[id] || []).push(code => draw(code));
}

/* ===================== BAŞLAT ===================== */
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".ard-dalga[data-dalga]").forEach(svg => {
    const d = ARD_DALGA[svg.dataset.dalga];
    if (d) { svg.setAttribute("role", "img"); drawWaves(svg, d.rows, d.N, d.opts); }
  });
  document.querySelectorAll(".ard-sim[data-sim]").forEach(setupClocked);
  document.querySelectorAll("svg.ard-durum[data-sim]").forEach(setupSimDiagram);
  document.querySelectorAll(".ard[data-tur]").forEach(h => {
    const f = ARD_TUR[h.dataset.tur];
    if (f) f(h); else h.textContent = "Bilinmeyen alıştırma türü: " + h.dataset.tur;
  });
});

/* ===================== DURUM DİYAGRAMI: TAM EKRAN (29/11/2026) =====================
   Diyagrama çift tıklayın ya da D tuşuna basın: slayttaki (ilk) durum diyagramı ekranı kaplar.
   Esc, D ya da tıklama kapatır. Diyagram kopyalanmaz, katmana TAŞINIR; deneme paneli durumu
   değiştirdiğinde açık görünüm de güncellenir. Kapanınca yerine döner. */
const ARD_DIYAGRAM = "svg.ard-durum, svg.ard-d, svg.devre[data-ard-devre]";   // durum diyagramları ve ardışıl devre şemaları
let ardTam = null;   // { katman, svg, yer }
function ardTamAc(svg) {
  if (ardTam || !svg || !svg.querySelector("circle, path")) return;
  const yer = document.createComment("diyagram yeri");
  svg.parentNode.insertBefore(yer, svg);
  const katman = document.createElement("div");
  katman.className = "ard-tam";
  katman.setAttribute("role", "dialog");
  katman.setAttribute("aria-label", "Diyagram, tam ekran");
  const ust = document.createElement("div");
  ust.className = "ard-tam-ust";
  const bas = svg.closest("section")?.querySelector("h2");
  ust.append(Object.assign(document.createElement("span"), { textContent: bas ? bas.textContent : "Durum diyagramı" }),
             Object.assign(document.createElement("span"), { className: "ard-tam-kapat", textContent: "Kapatmak için Esc, D ya da tıklayın" }));
  katman.append(ust, svg);
  document.body.append(katman);
  katman.addEventListener("click", ardTamKapat);
  ardTam = { katman, svg, yer };
}
function ardTamKapat() {
  if (!ardTam) return;
  const { katman, svg, yer } = ardTam;
  yer.parentNode.insertBefore(svg, yer); yer.remove(); katman.remove();
  ardTam = null;
  if (window.Reveal && Reveal.getCurrentSlide) ardSigdir(Reveal.getCurrentSlide());
}
document.addEventListener("dblclick", e => {
  const svg = e.target.closest && e.target.closest(ARD_DIYAGRAM);
  if (svg && !ardTam) { e.preventDefault(); ardTamAc(svg); }
});
// açıkken bütün tuşlar katmana aittir (reveal.js slayt değiştirmesin); Esc / D kapatır
window.addEventListener("keydown", e => {
  const yazi = e.target.closest && e.target.closest("input, textarea, select, [contenteditable]:not([contenteditable=\"false\"])");
  if (ardTam) {
    e.stopImmediatePropagation(); e.preventDefault();
    if (e.key === "Escape" || e.key === "d" || e.key === "D") ardTamKapat();
    return;
  }
  if (yazi || e.ctrlKey || e.metaKey || e.altKey || (e.key !== "d" && e.key !== "D")) return;
  const sec = window.Reveal && Reveal.getCurrentSlide ? Reveal.getCurrentSlide() : null;
  const svg = sec && [...sec.querySelectorAll(ARD_DIYAGRAM)].find(s => s.querySelector("circle, path"));
  if (svg) { e.stopImmediatePropagation(); e.preventDefault(); ardTamAc(svg); }
}, true);

