/* Hafta 13–14 — Basit-8: indirgenmiş 8 bitlik akümülatörlü işlemci (özgün tasarım)
   Bileşenler:  <div class="cpu-sim" data-program="toplama" data-cevirici="1" data-bellek="1"></div>
                <svg class="cpu-asm"></svg>  (kontrol biriminin ASM diyagramı)
   Alıştırmalar: cpu-kodla, cpu-alu, cpu-izle, cpu-mikro */
"use strict";

/* ===================== KOMUT KÜMESİ ===================== */
const CPU_OPS = [
  { m: "LDA", arg: "a", rtl: "AC ← M[a]", tr: "bellekten AC'ye yükle" },
  { m: "STA", arg: "a", rtl: "M[a] ← AC", tr: "AC'yi belleğe yaz" },
  { m: "ADD", arg: "a", rtl: "AC ← AC + M[a]", tr: "topla" },
  { m: "SUB", arg: "a", rtl: "AC ← AC + M[a]' + 1", tr: "çıkar" },
  { m: "AND", arg: "a", rtl: "AC ← AC ∧ M[a]", tr: "bit bit VE" },
  { m: "OR", arg: "a", rtl: "AC ← AC ∨ M[a]", tr: "bit bit VEYA" },
  { m: "XOR", arg: "a", rtl: "AC ← AC ⊕ M[a]", tr: "bit bit XOR" },
  { m: "LDI", arg: "k", rtl: "AC ← 0000kkkk", tr: "sabit yükle" },
  { m: "JMP", arg: "a", rtl: "PC ← a", tr: "koşulsuz dallan" },
  { m: "JZ", arg: "a", rtl: "Z = 1 ise PC ← a", tr: "sıfırsa dallan" },
  { m: "JC", arg: "a", rtl: "C = 1 ise PC ← a", tr: "elde varsa dallan" },
  { m: "JN", arg: "a", rtl: "N = 1 ise PC ← a", tr: "negatifse dallan" },
  { m: "SHL", arg: "", rtl: "AC ← shl AC, C ← AC(7)", tr: "sola kaydır" },
  { m: "SHR", arg: "", rtl: "AC ← shr AC, C ← AC(0)", tr: "sağa kaydır" },
  { m: "OUT", arg: "", rtl: "OUT ← AC", tr: "çıkışa yaz" },
  { m: "HLT", arg: "", rtl: "dur", tr: "durdur" }
];
const CPU_SIGS = ["AR_LD", "PC_INC", "PC_LD", "IR_LD", "DR_LD", "AC_LD", "OKU", "YAZ", "OUT_LD", "SC_CLR", "DUR"];
const CPU_BUS = ["–", "AR", "PC", "AC", "IR", "M"];   // S2S1S0 = 000 … 101
const b8 = x => bstr(x & 255, 8), b4 = x => bstr(x & 15, 4);
const h2 = x => (x & 255).toString(16).toUpperCase().padStart(2, "0");
const isAluOp = op => op <= 7 && op !== 1;            // T3'te DR yüklenir, T4'te AC yüklenir
function cpuDis(byte) {
  const op = byte >> 4, a = byte & 15, d = CPU_OPS[op];
  return d.arg ? d.m + " " + a : d.m;
}
const cpuEnc = (op, a) => ((op & 15) << 4) | (CPU_OPS[op].arg ? a & 15 : 0);

/* ===================== ALU ===================== */
function cpuAlu(op, A, B) {
  switch (op) {
    case 0: case 7: return { r: B };
    case 2: { const s = A + B; return { r: s & 255, c: s >> 8 }; }
    case 3: { const s = A + ((~B) & 255) + 1; return { r: s & 255, c: s >> 8 }; }
    case 4: return { r: A & B };
    case 5: return { r: A | B };
    case 6: return { r: A ^ B };
    case 12: return { r: (A << 1) & 255, c: A >> 7 };
    case 13: return { r: A >> 1, c: A & 1 };
  }
  return { r: A };
}

/* ===================== MİKRO İŞLEMLER ===================== */
function cpuNew(mem) {
  return { M: mem.slice(), PC: 0, AR: 0, IR: 0, DR: 0, AC: 0, OUT: 0, Z: 0, C: 0, N: 0, T: 0, S: 1 };
}
// Şimdiki T için: { rtl, sig:Set, bus, dest:[], apply(s) }
function cpuPlan(s) {
  const T = s.T, op = s.IR >> 4, sig = new Set();
  let bus = "–", rtl = "", dest = [], apply = () => {};
  const done = () => sig.add("SC_CLR");
  if (T === 0) { bus = "PC"; sig.add("AR_LD"); dest = ["AR"]; rtl = "T0: AR ← PC"; apply = s => { s.AR = s.PC; }; }
  else if (T === 1) {
    bus = "M"; ["OKU", "IR_LD", "PC_INC"].forEach(x => sig.add(x)); dest = ["IR", "PC"];
    rtl = "T1: IR ← M[AR], PC ← PC + 1"; apply = s => { s.IR = s.M[s.AR]; s.PC = (s.PC + 1) & 15; };
  } else if (T === 2) {
    bus = "IR"; sig.add("AR_LD"); dest = ["AR"];
    rtl = `T2: AR ← IR(0–3), kod çöz: D${op} (${CPU_OPS[op].m})`; apply = s => { s.AR = s.IR & 15; };
  } else if (T === 3) {
    if (isAluOp(op)) {
      sig.add("DR_LD"); dest = ["DR"];
      if (op === 7) { bus = "IR"; rtl = "T3: DR ← IR(0–3)"; apply = s => { s.DR = s.IR & 15; }; }
      else { bus = "M"; sig.add("OKU"); rtl = "T3: DR ← M[AR]"; apply = s => { s.DR = s.M[s.AR]; }; }
    } else if (op === 1) {
      bus = "AC"; sig.add("YAZ"); done(); dest = ["M"]; rtl = "T3: M[AR] ← AC, SC ← 0"; apply = s => { s.M[s.AR] = s.AC; };
    } else if (op >= 8 && op <= 11) {
      bus = "AR"; done();
      const cond = [1, s.Z, s.C, s.N][op - 8];
      if (cond) { sig.add("PC_LD"); dest = ["PC"]; }
      const cn = ["", "Z = 1 ise ", "C = 1 ise ", "N = 1 ise "][op - 8];
      rtl = `T3: ${cn}PC ← AR, SC ← 0` + (op > 8 ? (cond ? "  (koşul sağlandı: dallanılır)" : "  (koşul sağlanmadı: devam)") : "");
      apply = s => { if (cond) s.PC = s.AR; };
    } else if (op === 12 || op === 13) {
      sig.add("AC_LD"); done(); dest = ["AC"];
      rtl = op === 12 ? "T3: AC ← shl AC, C ← AC(7), SC ← 0" : "T3: AC ← shr AC, C ← AC(0), SC ← 0";
      apply = s => { const r = cpuAlu(op, s.AC, 0); s.AC = r.r; s.C = r.c; s.Z = +(r.r === 0); s.N = r.r >> 7; };
    } else if (op === 14) {
      bus = "AC"; sig.add("OUT_LD"); done(); dest = ["OUT"]; rtl = "T3: OUT ← AC, SC ← 0"; apply = s => { s.OUT = s.AC; };
    } else {
      sig.add("DUR"); done(); rtl = "T3: S ← 0 (saat durdurulur), SC ← 0"; apply = s => { s.S = 0; };
    }
  } else {
    sig.add("AC_LD"); done(); dest = ["AC"];
    const txt = { 0: "AC ← DR", 7: "AC ← DR", 2: "AC ← AC + DR, C ← Cout", 3: "AC ← AC + DR' + 1, C ← Cout", 4: "AC ← AC ∧ DR", 5: "AC ← AC ∨ DR", 6: "AC ← AC ⊕ DR" }[op];
    rtl = "T4: " + txt + ", SC ← 0";
    apply = s => { const r = cpuAlu(op, s.AC, s.DR); s.AC = r.r; if (r.c != null) s.C = r.c; s.Z = +(r.r === 0); s.N = r.r >> 7; };
  }
  return { T, rtl, sig, bus, dest, apply };
}
function cpuStep(s) {
  if (!s.S) return null;
  const p = cpuPlan(s);
  p.apply(s);
  s.T = p.sig.has("SC_CLR") ? 0 : s.T + 1;
  s.last = p;
  return p;
}
function cpuInstr(s) {            // bir komutun tamamı
  const out = [];
  do { const p = cpuStep(s); if (!p) break; out.push(p); } while (s.T !== 0 && s.S);
  return out;
}
const cpuCycles = op => isAluOp(op) ? 5 : 4;

/* ===================== ÇEVİRİCİ ===================== */
function cpuParseNum(t) {
  t = String(t).trim().toLowerCase();
  if (/^-?\d+$/.test(t)) return parseInt(t, 10);
  if (/^0x[0-9a-f]+$/.test(t)) return parseInt(t.slice(2), 16);
  if (/^0b[01]+$/.test(t)) return parseInt(t.slice(2), 2);
  if (/^[0-9a-f]+h$/.test(t)) return parseInt(t.slice(0, -1), 16);
  if (/^[01]+b$/.test(t)) return parseInt(t.slice(0, -1), 2);
  return null;
}
function cpuAssemble(src) {
  const lines = src.split("\n"), items = [], labels = {}, errs = [];
  let pend = [];
  const ID = /^[A-Za-zÇĞİÖŞÜçğıöşü_][\wÇĞİÖŞÜçğıöşü]*$/;
  lines.forEach((raw, i) => {
    let t = raw.replace(/;.*/, "").trim();
    if (!t) return;
    const m = /^([^\s:]+)\s*:\s*(.*)$/.exec(t);
    if (m) {
      const lb = m[1].toUpperCase();
      if (!ID.test(m[1])) errs.push(`${i + 1}. satır: geçersiz etiket “${m[1]}”.`);
      else if (lb in labels) errs.push(`${i + 1}. satır: “${m[1]}” etiketi iki kez tanımlanmış.`);
      else { labels[lb] = items.length; pend.push(m[1]); }
      t = m[2].trim();
      if (!t) return;
    }
    const [mn, ...rest] = t.split(/\s+/);
    items.push({ line: i + 1, mn: mn.toUpperCase(), arg: rest.join(" "), lbl: pend.join(", "), cmt: (raw.split(";")[1] || "").trim() });
    pend = [];
  });
  if (items.length > 16) errs.push(`Program ${items.length} bayt; bellek yalnızca 16 bayt.`);
  const mem = Array(16).fill(0);
  const val = (it, a, lo, hi) => {
    let v = cpuParseNum(a);
    if (v == null) {
      if (labels[a.toUpperCase()] != null) v = labels[a.toUpperCase()];
      else { errs.push(`${it.line}. satır: “${a}” ne sayı ne de tanımlı bir etiket.`); return 0; }
    }
    if (v < lo || v > hi) { errs.push(`${it.line}. satır: ${v} değeri ${lo}…${hi} aralığında olmalı.`); return 0; }
    return v;
  };
  items.slice(0, 16).forEach((it, addr) => {
    if (it.mn === "DB") {
      if (!it.arg) { errs.push(`${it.line}. satır: DB bir değer ister.`); return; }
      mem[addr] = val(it, it.arg, -128, 255) & 255;
      return;
    }
    const op = CPU_OPS.findIndex(o => o.m === it.mn);
    if (op < 0) { errs.push(`${it.line}. satır: bilinmeyen komut “${it.mn}”.`); return; }
    if (CPU_OPS[op].arg) {
      if (!it.arg) { errs.push(`${it.line}. satır: ${it.mn} bir ${op === 7 ? "sabit" : "adres"} ister.`); return; }
      mem[addr] = cpuEnc(op, val(it, it.arg, 0, 15));
    } else {
      if (it.arg) { errs.push(`${it.line}. satır: ${it.mn} işlenen almaz.`); return; }
      mem[addr] = cpuEnc(op, 0);
    }
  });
  return { mem, errs, size: items.length, labels, items };
}

const CPU_PROGS = {
  toplama: { ad: "İki sayının toplamı", src:
`; X + Y → TOP, sonuç çıkışta
      LDA X
      ADD Y
      STA TOP
      OUT
      HLT
X:    DB 23
Y:    DB 19
TOP:  DB 0`, beklenen: s => s.OUT === 42, not: "OUT = 42" },
  geri: { ad: "Geri sayım (döngü)", src:
`; 5'ten 0'a kadar çıkışa yaz
      LDI 5
DON:  OUT
      SUB BIR
      JZ SON
      JMP DON
SON:  OUT
      HLT
BIR:  DB 1`, beklenen: s => s.OUT === 0 && s.AC === 0, not: "OUT sırayla 5, 4, 3, 2, 1, 0" },
  carpim: { ad: "Çarpım (ardışık toplama)", src:
`; P = A × B  (B kez A ekle)
DONGU: LDA B
       JZ BITTI
       SUB BIR
       STA B
       LDA P
       ADD A
       STA P
       JMP DONGU
BITTI: LDA P
       OUT
       HLT
A:     DB 6
B:     DB 7
P:     DB 0
BIR:   DB 1`, beklenen: s => s.OUT === 42, not: "OUT = 6 × 7 = 42" },
  buyuk: { ad: "İki sayıdan büyüğü", src:
`; X ≥ Y ise X, değilse Y çıkışa
      LDA X
      SUB Y      ; ödünç yoksa C = 1
      JC XBUY
      LDA Y
      JMP YAZ
XBUY: LDA X
YAZ:  OUT
      HLT
X:    DB 37
Y:    DB 58`, beklenen: s => s.OUT === 58, not: "OUT = 58" },
  kuvvet: { ad: "2'nin kuvvetleri (kaydırma)", src:
`; 1, 2, 4, …, 128 çıkışa; taşan bit C'ye düşünce dur
      LDI 1
DON:  OUT
      SHL
      JC SON
      JMP DON
SON:  HLT`, beklenen: s => s.OUT === 128 && s.AC === 0, not: "OUT son değeri 128" }
};

/* ===================== VERİ YOLU ÇİZİMİ ===================== */
const CPU_BOX = {
  M: { x: 14, y: 14, w: 190, h: 74, side: "L", t: "Bellek 16×8" },
  AR: { x: 14, y: 116, w: 190, h: 46, side: "L", t: "AR" },
  PC: { x: 14, y: 182, w: 190, h: 46, side: "L", t: "PC" },
  IR: { x: 14, y: 248, w: 190, h: 46, side: "L", t: "IR" },
  DR: { x: 336, y: 14, w: 190, h: 46, side: "R", t: "DR" },
  AC: { x: 336, y: 182, w: 190, h: 46, side: "R", t: "AC" },
  OUT: { x: 336, y: 314, w: 190, h: 74, side: "R", t: "OUT" }
};
function cpuDrawPath(svg, s, p) {
  svg.replaceChildren();
  svg.setAttribute("viewBox", "0 0 540 400");
  const g = sv("g", {}, svg);
  const busOn = p && p.bus !== "–";
  sv("line", { x1: 270, y1: 10, x2: 270, y2: 392, class: "cpu-bus" + (busOn ? " on" : "") }, g);
  const tx = (x, y, t, cls, a) => svText(g, x, y, t, a || "start", cls || "lb");
  Object.entries(CPU_BOX).forEach(([k, b]) => {
    const isSrc = p && p.bus === k, isDst = p && p.dest.includes(k);
    const ly = b.y + 23, x0 = b.side === "L" ? b.x + b.w : 270, x1 = b.side === "L" ? 270 : b.x;
    sv("line", { x1: x0, y1: ly, x2: x1, y2: ly, class: "cpu-l" + (isSrc ? " src" : isDst ? " dst" : "") }, g);
    sv("rect", { x: b.x, y: b.y, width: b.w, height: b.h, rx: 6, class: "cpu-box" + (isSrc ? " src" : isDst ? " dst" : "") }, g);
    tx(b.x + 10, b.y + 19, b.t, "lb cpu-n");
    let v1 = "", v2 = "";
    if (k === "M") { v1 = `M[AR] = ${b8(s.M[s.AR])}`; v2 = `AR = ${s.AR}: ${cpuDis(s.M[s.AR])}`; }
    else if (k === "AR" || k === "PC") { v1 = b4(s[k]); v2 = `= ${s[k]}`; }
    else if (k === "IR") { v1 = b4(s.IR >> 4) + " " + b4(s.IR); v2 = cpuDis(s.IR); }
    else { v1 = b8(s[k]); v2 = `= ${s[k]} (${h2(s[k])}h)`; }
    if (k === "M") { tx(b.x + 10, b.y + 41, v1, "lb cpu-v"); tx(b.x + 10, b.y + 61, v2, "lb small"); }
    else { tx(b.x + 52, b.y + 19, v1, "lb cpu-v"); tx(b.x + 52, b.y + 37, v2, "lb small"); }
  });
  // OUT LED'leri
  const o = CPU_BOX.OUT;
  for (let i = 0; i < 8; i++) {
    const on = (s.OUT >> (7 - i)) & 1;
    sv("circle", { cx: o.x + 22 + i * 21, cy: o.y + 56, r: 7, class: "cpu-led" + (on ? " on" : "") }, g);
  }
  // ALU ve bağlantıları
  const ax = 360, ay = 84;
  const aluOn = p && p.dest.includes("AC");
  sv("path", { d: `M${ax} ${ay}H${ax + 140}L${ax + 116} ${ay + 54}H${ax + 24}Z`, class: "cpu-box alu" + (aluOn ? " dst" : "") }, g);
  tx(ax + 70, ay + 24, "ALU", "lb cpu-n", "middle");
  tx(ax + 70, ay + 41, "+ − ∧ ∨ ⊕ shl shr", "lb tiny", "middle");
  sv("path", { d: `M${ax + 105} ${CPU_BOX.DR.y + 46}V${ay}`, class: "cpu-l" + (aluOn ? " dst" : "") }, g);
  sv("path", { d: `M${ax + 70} ${ay + 54}V${CPU_BOX.AC.y}`, class: "cpu-l" + (aluOn ? " dst" : "") }, g);
  sv("path", { d: `M${CPU_BOX.AC.x + CPU_BOX.AC.w} ${CPU_BOX.AC.y + 23}H${532}V${ay - 8}H${ax + 35}V${ay}`, class: "cpu-l" + (aluOn ? " dst" : "") }, g);
  // bayraklar
  const fy = 246;
  ["Z", "C", "N"].forEach((f, i) => {
    sv("rect", { x: 336 + i * 64, y: fy, width: 56, height: 32, rx: 5, class: "cpu-box" + (aluOn ? " dst" : "") }, g);
    tx(336 + i * 64 + 28, fy + 21, `${f} = ${s[f]}`, "lb", "middle");
  });
  // kontrol birimi
  sv("rect", { x: 14, y: 314, width: 190, height: 74, rx: 6, class: "cpu-box ctl" }, g);
  tx(24, 333, "Kontrol birimi", "lb cpu-n");
  tx(24, 353, s.S ? `SC → T${s.T}   D${s.IR >> 4}` : "Durdu (S = 0)", "lb");
  tx(24, 372, p ? [...p.sig].join(" ") : "", "lb tiny");
  tx(270, 398, busOn ? `veri yolu: ${p.bus}` : "veri yolu boşta", "lb tiny", "middle");
}

/* ===================== SİMÜLATÖR BİLEŞENİ ===================== */
function setupCpuSim(host) {
  keepTouch(host);
  host.addEventListener("keydown", e => { if (e.target.closest("input, textarea, select, button")) e.stopPropagation(); });
  const withAsm = host.dataset.cevirici === "1", withMem = host.dataset.bellek !== "0";
  let progKey = host.dataset.program || "toplama";
  let image = cpuAssemble(CPU_PROGS[progKey].src).mem;
  let s = cpuNew(image), p = null, timer = null, outs = [];
  host.classList.add("cpu");
  if (!withAsm && !withMem) host.classList.add("cpu-tek");
  const left = el("div", "cpu-left"), right = el("div", "cpu-right");
  const svg = sv("svg", { class: "cpu-svg", role: "img", "aria-label": "Basit-8 veri yolu" });
  const rtl = el("div", "cpu-rtl");
  const bar = el("div", "km-bar cpu-bar");
  const B = (t, f, cls) => { const b = el("button", "btn" + (cls ? " " + cls : ""), t); b.type = "button"; b.addEventListener("click", f); bar.append(b); return b; };
  const bMicro = B("Saat (mikro adım)", () => { stop(); micro(); }, "primary");
  B("Komut adımı", () => { stop(); if (!s.S) return; do { micro(); } while (s.T !== 0 && s.S); });
  const bRun = B("Çalıştır", () => { if (timer) { stop(); return; } bRun.textContent = "Durdur"; timer = setInterval(() => { if (!s.S) { stop(); return; } micro(); }, 140); });
  B("Sıfırla", () => { stop(); s = cpuNew(image); p = null; outs = []; paint(); });
  const sel = el("select", "cpu-sel");
  Object.entries(CPU_PROGS).filter(([k]) => !k.startsWith("__") || k === progKey).forEach(([k, v]) => { const o = el("option", null, v.ad); o.value = k; sel.append(o); });
  sel.value = progKey;
  sel.addEventListener("change", () => { progKey = sel.value; if (ta) ta.value = CPU_PROGS[progKey].src; load(cpuAssemble(CPU_PROGS[progKey].src)); });
  bar.prepend(sel);
  const outLog = el("div", "cpu-outlog");
  left.append(svg, rtl, bar, outLog);
  let ta = null, amsg = null;
  if (withAsm) {
    const box = el("div", "cpu-asmbox");
    ta = el("textarea", "cpu-ta");
    ta.value = CPU_PROGS[progKey].src; ta.rows = 9; ta.spellcheck = false;
    ta.setAttribute("aria-label", "Assembly programı");
    const ab = el("button", "btn", "Çevir ve belleğe yükle"); ab.type = "button";
    amsg = el("p", "msg");
    ab.addEventListener("click", () => {
      const r = cpuAssemble(ta.value);
      if (r.errs.length) { amsg.textContent = r.errs.slice(0, 3).join(" "); amsg.className = "msg err"; return; }
      load(r); amsg.textContent = `Çevrildi: ${r.size} bayt belleğe yüklendi.`; amsg.className = "msg ok";
    });
    box.append(ta, ab, amsg);
    right.append(box);
  }
  const mt = el("table", "cpu-mem");
  if (withMem) right.append(mt);
  host.append(left, right);
  function load(r) { stop(); image = r.mem.slice(); s = cpuNew(image); p = null; outs = []; paint(); }
  function stop() { if (timer) clearInterval(timer); timer = null; bRun.textContent = "Çalıştır"; }
  function micro() {
    const before = s.OUT, wasOut = s.T === 3 && (s.IR >> 4) === 14;
    const q = cpuStep(s);
    if (q) p = q;
    if (q && wasOut) outs.push(s.OUT);
    void before;
    paint();
  }
  function paintMem() {
    mt.replaceChildren();
    const hr = el("tr");
    ["Adr", "İkili", "Hex", "Komut", "Onluk"].forEach(t => hr.append(el("th", null, t)));
    mt.append(hr);
    for (let a = 0; a < 16; a++) {
      const tr = el("tr");
      if (a === s.PC) tr.classList.add("pc");
      if (p && (p.bus === "M" || p.dest.includes("M")) && a === s.AR) tr.classList.add("ar");
      tr.append(el("td", "adr", (a === s.PC ? "▶ " : "") + a + " · " + b4(a)));
      const td = el("td");
      const inp = el("input", "cpu-in");
      inp.value = b8(s.M[a]); inp.size = 8; inp.maxLength = 10; inp.spellcheck = false;
      inp.setAttribute("aria-label", `Bellek ${a}`);
      inp.addEventListener("change", () => {
        const t = inp.value.replace(/\s/g, "");
        const v = /^[01]{1,8}$/.test(t) ? parseInt(t, 2) : cpuParseNum(t);
        if (v == null || v < 0 || v > 255) { inp.classList.add("bad"); return; }
        s.M[a] = v; image[a] = v; inp.classList.remove("bad"); paint();
      });
      td.append(inp);
      tr.append(td, el("td", null, h2(s.M[a])), el("td", "dis", cpuDis(s.M[a])), el("td", "dim", s.M[a]));
      mt.append(tr);
    }
  }
  function paint() {
    cpuDrawPath(svg, s, p);
    rtl.textContent = p ? p.rtl : "Başlangıç: PC = 0, SC = 0. “Saat” ile ilk mikro adımı (T0) yürütün.";
    if (!s.S) rtl.textContent += "  ·  Program bitti.";
    outLog.textContent = outs.length ? "OUT dizisi: " + outs.join(", ") : "";
    if (withMem) paintMem();
  }
  paint();
}

/* ===================== ASM DİYAGRAMI (kontrol birimi) ===================== */
function drawCpuAsm(svg) {
  svg.replaceChildren();
  svg.setAttribute("viewBox", "0 0 640 470");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Basit-8 kontrol biriminin ASM diyagramı");
  const g = sv("g", {}, svg);
  const st = (x, y, w, name, txt) => {
    sv("rect", { x, y, width: w, height: 34, class: "asm-st" }, g);
    svText(g, x - 6, y + 14, name, "end", "lb small");
    svText(g, x + w / 2, y + 22, txt, "middle", "lb");
  };
  const dia = (cx, cy, txt) => {
    sv("path", { d: `M${cx} ${cy - 20}L${cx + 46} ${cy}L${cx} ${cy + 20}L${cx - 46} ${cy}Z`, class: "asm-st" }, g);
    svText(g, cx, cy + 4, txt, "middle", "lb small");
  };
  const cb = (x, y, w, txt) => {
    sv("rect", { x, y, width: w, height: 30, rx: 15, class: "asm-st" }, g);
    svText(g, x + w / 2, y + 20, txt, "middle", "lb small");
  };
  const ln = d => sv("path", { d, class: "asm-ln" }, g);
  const lab = (x, y, t) => svText(g, x, y, t, "middle", "lb tiny");
  st(250, 10, 140, "T0", "AR ← PC");
  ln("M320 44V60");
  st(220, 60, 200, "T1", "IR ← M[AR], PC ← PC+1");
  ln("M320 94V110");
  st(250, 110, 140, "T2", "AR ← IR(0–3)");
  ln("M320 144V170");
  sv("rect", { x: 10, y: 166, width: 620, height: 296, rx: 8, class: "asm-blk" }, g);
  svText(g, 20, 182, "T3 bloğu (işlem koduna göre)", "start", "lb tiny");
  dia(320, 200, "IR7");
  lab(262, 196, "0"); lab(378, 196, "1");
  // IR7 = 0
  ln("M274 200H170V226");
  dia(170, 246, "op = 0001?");
  lab(116, 242, "1"); lab(224, 242, "0");
  ln("M124 246H70V276");
  cb(14, 276, 112, "M[AR] ← AC");
  ln("M216 246H270V276");
  cb(196, 276, 150, "DR ← M[AR] / IR(0–3)");
  ln("M271 306V330");
  st(196, 330, 150, "T4", "AC ← ALU(AC, DR)");
  lab(271, 380, "işlev = IR(4–6)");
  // IR7 = 1
  ln("M366 200H480V226");
  dia(480, 246, "IR6");
  lab(426, 242, "0"); lab(534, 242, "1");
  ln("M434 246H427V276");
  cb(352, 276, 150, "koşul ise PC ← AR");
  lab(427, 322, "koşul = IR(4–5)");
  lab(427, 336, "1, Z, C, N");
  ln("M526 246H572V276");
  cb(510, 276, 124, "SHL/SHR/OUT/HLT");
  lab(572, 322, "IR(4–5) seçer");
  // dönüş
  ln("M70 306V440H630");
  ln("M271 364V440");
  ln("M427 306V440");
  ln("M572 306V440");
  ln("M630 440V27H390");
  lab(500, 456, "SC ← 0, T0'a dön");
}

/* ===================== ZAMANLAMA DALGASI ===================== */
(() => {
  const seq = [0, 1, 2, 3, 4, 0, 1, 2, 3, 0, 1, 2, 3];   // LDA, STA, JMP
  const N = seq.length;
  const rows = [{ name: "Clk", kind: "clock" }];
  for (let t = 0; t <= 4; t++) rows.push({ name: "T" + t, kind: "out", v: [...seq.map(x => +(x === t)), +(t === 0)] });
  ARD_DALGA.cpuT = { N, rows, opts: { slotW: 30 } };
})();

/* ===================== ALIŞTIRMA YARDIMCILARI ===================== */
function parseByte(t) {
  t = String(t || "").replace(/\s/g, "");
  if (/^[01]{8}$/.test(t)) return parseInt(t, 2);
  const v = cpuParseNum(t);
  return v == null ? null : v;
}
function inCell(get, set, w, ph) {
  const td = el("td");
  const i = numInput(get, set, w || 9);
  if (ph) i.placeholder = ph;
  td.append(i);
  return { td, i };
}
const asmNorm = t => {
  const r = cpuAssemble(String(t || "").trim());
  return r.errs.length || r.size !== 1 ? null : r.mem[0];
};

/* ---------- cpu-kodla ---------- */
ARD_TUR["cpu-kodla"] = host => {
  setupWizard(host, () => {
    const mk = () => { const op = rnd(16); return cpuEnc(op, rnd(16)); };
    const enc = range(4).map(mk), dec = range(4).map(mk);
    const P = { enc, dec, a1: [], a2: [] };
    P.describe = d => d.append(el("p", null, "Komut biçimi: IR(7–4) işlem kodu, IR(3–0) adres ya da sabit. İşlenensiz komutlarda alt dört bit 0000."));
    return P;
  }, [
    { name: "Makine koduna çevir",
      help: () => "Her komutun 8 bitlik makine kodunu yazın (ör. <code>0010 1001</code>; boşluk serbest). Komut kümesi tablosu önceki slaytta.",
      render(body, P) {
        const t = el("table", "ard-t cpu-ex");
        const hr = el("tr"); hr.append(el("th", null, "Assembly"), el("th", null, "Makine kodu (ikili)")); t.append(hr);
        P.enc.forEach((b, i) => { const tr = el("tr"); tr.append(el("td", null, cpuDis(b))); const c = inCell(() => P.a1[i], v => P.a1[i] = v, 10, "xxxx xxxx"); tr.append(c.td); t.append(tr); });
        body.append(t); P.t1 = t;
      },
      check(P) {
        let w = 0;
        P.enc.forEach((b, i) => { const ok = /^[01]{8}$/.test((P.a1[i] || "").replace(/\s/g, "")) && parseInt(P.a1[i].replace(/\s/g, ""), 2) === b; P.t1.rows[i + 1].querySelector("input").classList.toggle("bad", !ok); if (!ok) w++; });
        return w ? { ok: false, msg: `${w} kod yanlış ya da boş. Önce işlem kodunu (ilk dört bit), sonra adresi/sabiti dört bit ikili yazın.` } : { ok: true, msg: "Doğru." };
      },
      show(P) { P.enc.forEach((b, i) => P.a1[i] = b4(b >> 4) + " " + b4(b)); }
    },
    { name: "Assembly'ye çevir",
      help: () => "Her makine kodunun assembly karşılığını yazın (ör. <code>ADD 9</code>, <code>SHL</code>). Adres onluk ya da 0x ile onaltılı yazılabilir.",
      render(body, P) {
        const t = el("table", "ard-t cpu-ex");
        const hr = el("tr"); hr.append(el("th", null, "Makine kodu"), el("th", null, "Assembly")); t.append(hr);
        P.dec.forEach((b, i) => { const tr = el("tr"); tr.append(el("td", null, b4(b >> 4) + " " + b4(b))); const c = inCell(() => P.a2[i], v => P.a2[i] = v, 10, "ör. LDA 5"); tr.append(c.td); t.append(tr); });
        body.append(t); P.t2 = t;
      },
      check(P) {
        let w = 0;
        P.dec.forEach((b, i) => { const ok = asmNorm(P.a2[i]) === b; P.t2.rows[i + 1].querySelector("input").classList.toggle("bad", !ok); if (!ok) w++; });
        return w ? { ok: false, msg: `${w} satır yanlış ya da boş. İlk dört bit komutu seçer; 11xx komutlarında işlenen yazılmaz.` } : { ok: true, msg: "Doğru." };
      },
      show(P) { P.dec.forEach((b, i) => P.a2[i] = cpuDis(b)); }
    },
    { name: "Alanlar", final: true,
      help: () => "Bitlerin anlamı: ilk bit grubu ayırır (0: AC işlemleri, 10: dallanma, 11: işlenensiz), kalan bitler ALU işlevini, koşulu ya da işlemi seçer.",
      render(body, P) {
        const t = el("table", "ard-t");
        const hr = el("tr"); ["Kod", "IR7", "IR6–4", "IR3–0", "Assembly", "Grup"].forEach(x => hr.append(el("th", null, x))); t.append(hr);
        [...P.enc, ...P.dec].forEach(b => {
          const op = b >> 4, tr = el("tr");
          const grp = op < 8 ? "AC işlemi (IR6–4 = ALU işlevi)" : op < 12 ? "dallanma (IR5–4 = koşul)" : "işlenensiz (IR5–4 = işlem)";
          tr.append(el("td", null, b8(b)), el("td", null, op >> 3), el("td", null, bstr(op & 7, 3)), el("td", null, b4(b)), el("td", null, cpuDis(b)), el("td", "dim", grp));
          t.append(tr);
        });
        body.append(t);
      }
    }
  ]);
};

/* ---------- cpu-alu ---------- */
ARD_TUR["cpu-alu"] = host => {
  setupWizard(host, () => {
    const op = pick([2, 3, 2, 3, 4, 5, 6, 12, 13]);
    const A = rnd(256), Bv = rnd(256);
    const r = cpuAlu(op, A, Bv);
    const P = { op, A, B: Bv, r: r.r, c: r.c, Z: +(r.r === 0), N: r.r >> 7, ans: {} };
    P.unary = op >= 12;
    P.hasC = r.c != null;
    P.describe = d => d.append(el("p", null, `${CPU_OPS[op].m}: ${CPU_OPS[op].rtl.replace("M[a]", "DR")}.  AC = ${b8(A)} (${A})` + (P.unary ? "" : `,  DR = ${b8(Bv)} (${Bv})`) + (P.hasC ? "" : ".  Mantık işlemlerinde C değişmez.")));
    return P;
  }, [
    { name: "Sonuç ve bayraklar",
      help: P => "Sonucu 8 bit ikili yazın; bayrak hücrelerine tıklayarak 0/1 seçin. $Z = 1$: sonuç sıfır; $N$: sonucun en anlamlı biti; $C$: toplamada elde, çıkarmada ödünç yokluğu, kaydırmada dışarı çıkan bit.",
      render(body, P) {
        const t = el("table", "ard-t cpu-ex");
        const hr = el("tr"); hr.append(el("th", null, "AC (sonuç)"), el("th", null, "Z"), el("th", null, "N")); if (P.hasC) hr.append(el("th", null, "C")); t.append(hr);
        const tr = el("tr");
        const c = inCell(() => P.ans.r, v => P.ans.r = v, 10, "xxxxxxxx"); tr.append(c.td); P.inp = c.i;
        const flags = ["Z", "N"].concat(P.hasC ? ["C"] : []);
        P.cells = {};
        flags.forEach(f => { const td = el("td"); cycleCell(td, ["0", "1"], () => P.ans[f], v => P.ans[f] = v); tr.append(td); P.cells[f] = td; });
        t.append(tr); body.append(t);
      },
      check(P) {
        const rv = (P.ans.r || "").replace(/\s/g, "");
        const okR = /^[01]{8}$/.test(rv) && parseInt(rv, 2) === P.r;
        P.inp.classList.toggle("bad", !okR);
        let w = okR ? 0 : 1;
        Object.keys(P.cells).forEach(f => { const ok = P.ans[f] === String(P[f === "C" ? "c" : f]); P.cells[f].classList.toggle("bad", !ok); if (!ok) w++; });
        return w ? { ok: false, msg: `${w} alan yanlış ya da boş.` + (P.op === 3 ? " Çıkarma: AC + DR' + 1; son elde C olur." : "") } : { ok: true, msg: `Doğru: ${b8(P.r)} = ${P.r}.` };
      },
      show(P) { P.ans.r = b8(P.r); P.ans.Z = String(P.Z); P.ans.N = String(P.N); if (P.hasC) P.ans.C = String(P.c); }
    },
    { name: "Açıklama", final: true,
      help: () => "Bit bit hesap:",
      render(body, P) {
        const t = el("table", "hesap");
        const row = (lbl, v, cls) => { const tr = el("tr", cls || ""); tr.append(el("th", null, lbl)); [...v].forEach(ch => tr.append(el("td", null, ch))); t.append(tr); };
        if (P.op === 3) { row("AC", " " + b8(P.A)); row("DR' + 1", " " + b8(((~P.B) + 1) & 255)); row("sonuç (C AC)", String(P.c) + b8(P.r), "ust vurgu"); }
        else if (P.op === 2) { row("AC", " " + b8(P.A)); row("DR", " " + b8(P.B)); row("sonuç (C AC)", String(P.c) + b8(P.r), "ust vurgu"); }
        else if (P.unary) { row("AC", b8(P.A)); row(P.op === 12 ? "shl" : "shr", b8(P.r), "ust vurgu"); }
        else { row("AC", b8(P.A)); row("DR", b8(P.B)); row(CPU_OPS[P.op].m, b8(P.r), "ust vurgu"); }
        const p = el("p", "not", `Z = ${P.Z}, N = ${P.N}` + (P.hasC ? `, C = ${P.c}` : "") + `. İşaretli yorum: sonuç ${P.r > 127 ? P.r - 256 : P.r}.` + (P.op === 3 ? ` C = ${P.c}: ${P.c ? "ödünç yok, AC ≥ DR (işaretsiz)" : "ödünç var, AC < DR (işaretsiz)"}.` : ""));
        body.append(t, p);
      }
    }
  ]);
};

/* ---------- cpu-izle ---------- */
function cpuRandomProgram() {
  const want = Math.random() < 0.5;            // dallanma alınsın mı
  for (let tries = 0; tries < 2000; tries++) {
    const data = range(4).map(() => Math.random() < 0.6 ? rnd(24) : rnd(256));
    const n = 5 + rnd(3);                     // HLT dahil komut sayısı
    const prog = [];
    prog.push(Math.random() < 0.5 ? cpuEnc(0, 12 + rnd(4)) : cpuEnc(7, 1 + rnd(15)));
    const jAt = 1 + rnd(n - 3);               // koşullu dallanmanın yeri
    for (let i = 1; i < n - 1; i++) {
      if (i === jAt) { prog.push(-1); continue; }
      const op = pick([2, 3, 2, 3, 4, 5, 6, 12, 13, 1, 14, 0]);
      prog.push(cpuEnc(op, 12 + rnd(4)));
    }
    prog.push(cpuEnc(15, 0));
    const target = Math.min(jAt + 2, n - 1);
    prog[jAt] = cpuEnc(pick([9, 10, 11]), target);
    const mem = Array(16).fill(0);
    prog.forEach((b, i) => mem[i] = b);
    data.forEach((v, i) => mem[12 + i] = v);
    const s = cpuNew(mem), trace = [];
    let guard = 0;
    while (s.S && guard++ < 20) {
      const pc = s.PC, ins = s.M[pc];
      cpuInstr(s);
      trace.push({ pc, ins, AC: s.AC, Z: s.Z, C: s.C, N: s.N, PC: s.PC });
    }
    if (s.S || trace.length < 4 || trace.length > 8) continue;
    if ((trace.length < n) !== want && tries < 1500) continue;
    return { mem, trace, n };
  }
  return null;
}
ARD_TUR["cpu-izle"] = host => {
  setupWizard(host, () => {
    const P = cpuRandomProgram();
    P.ans = P.trace.map(() => ({}));
    P.describe = d => {
      const t = el("table", "ard-t cpu-prog");
      const hr = el("tr"); ["Adr", "İçerik", "Anlamı"].forEach(x => hr.append(el("th", null, x))); t.append(hr);
      for (let a = 0; a < 16; a++) {
        if (a >= P.n && a < 12) continue;
        const tr = el("tr");
        tr.append(el("td", null, a), el("td", null, b8(P.mem[a])), el("td", a < 12 ? null : "dim", a < 12 ? cpuDis(P.mem[a]) : `veri = ${P.mem[a]}`));
        t.append(tr);
      }
      d.append(t, el("p", null, "Başlangıçta PC = 0, AC = 0, Z = C = N = 0. 12–15 numaralı adresler veridir."));
    };
    return P;
  }, [
    { name: "Programı izle",
      help: () => "Her satır yürütülen bir komut. Komut bittikten sonraki AC'yi (onluk; ya da 8 bit ikili, ya da 0x ile onaltılı), bayrakları (tıklayarak) ve PC'yi yazın.",
      render(body, P) {
        const t = el("table", "ard-t cpu-ex");
        const hr = el("tr"); ["Adım", "Komut", "AC", "Z", "C", "N", "PC"].forEach(x => hr.append(el("th", null, x))); t.append(hr);
        P.cells = [];
        P.trace.forEach((r, i) => {
          const tr = el("tr"), a = P.ans[i], c = {};
          tr.append(el("td", "dim", i + 1), el("td", null, `${r.pc}: ${cpuDis(r.ins)}`));
          const ac = inCell(() => a.AC, v => a.AC = v, 9); tr.append(ac.td); c.AC = ac.i;
          ["Z", "C", "N"].forEach(f => { const td = el("td"); cycleCell(td, ["0", "1"], () => a[f], v => a[f] = v); tr.append(td); c[f] = td; });
          const pc = inCell(() => a.PC, v => a.PC = v, 4); tr.append(pc.td); c.PC = pc.i;
          P.cells.push(c); t.append(tr);
        });
        body.append(t);
      },
      check(P) {
        let w = 0, first = null;
        P.trace.forEach((r, i) => {
          const a = P.ans[i], c = P.cells[i];
          const okAC = parseByte(a.AC) === r.AC; c.AC.classList.toggle("bad", !okAC);
          const okPC = cpuParseNum(a.PC || "") === r.PC; c.PC.classList.toggle("bad", !okPC);
          let bad = !okAC + !okPC;
          ["Z", "C", "N"].forEach(f => { const ok = a[f] === String(r[f]); c[f].classList.toggle("bad", !ok); bad += !ok; });
          if (bad && first == null) first = i + 1;
          w += bad;
        });
        return w ? { ok: false, msg: `${w} alan yanlış ya da boş. İlk hata ${first}. adımda. C yalnız ADD, SUB, SHL, SHR'de; Z ve N AC'yi değiştiren her komutta güncellenir.` } : { ok: true, msg: "Doğru! Program izlendi." };
      },
      show(P) { P.trace.forEach((r, i) => Object.assign(P.ans[i], { AC: String(r.AC), Z: String(r.Z), C: String(r.C), N: String(r.N), PC: String(r.PC) })); }
    },
    { name: "Simülatörde gör", final: true,
      help: () => "Aynı program simülatöre yüklendi; “Komut adımı” ile karşılaştırın.",
      render(body, P) {
        const d = el("div", "cpu-sim cpu-mini");
        d.dataset.bellek = "1";
        body.append(d);
        CPU_PROGS.__izle = { ad: "Bu alıştırmanın programı", src: P.mem.map((b, a) => a < P.n ? cpuDis(b) : `DB ${b}`).join("\n") };
        d.dataset.program = "__izle";
        setupCpuSim(d);
      }
    }
  ]);
};

/* ---------- cpu-mikro ---------- */
ARD_TUR["cpu-mikro"] = host => {
  setupWizard(host, () => {
    const op = rnd(16), a = rnd(16), fl = { Z: rnd(2), C: rnd(2), N: rnd(2) };
    const s = cpuNew(Array(16).fill(0));
    s.M[0] = cpuEnc(op, a);
    Object.assign(s, fl);
    const rows = [];
    for (let t = 0; t < cpuCycles(op); t++) { const p = cpuStep(s); rows.push(p); }
    const P = { op, a, fl, rows, ans: rows.map(() => { const o = {}; CPU_SIGS.forEach(x => o[x] = "0"); o.bus = "–"; return o; }) };
    P.describe = d => d.append(el("p", null, `Komut: ${cpuDis(cpuEnc(op, a))} (${b8(cpuEnc(op, a))})` + (op >= 9 && op <= 11 ? `.  Bayraklar: Z = ${fl.Z}, C = ${fl.C}, N = ${fl.N}` : "") + ". Her zaman adımında etkin kontrol sinyallerini işaretleyin."));
    return P;
  }, [
    { name: "Kontrol sinyalleri",
      help: () => "Hücreye tıklayınca 0/1 değişir; “Yol” sütunu veri yoluna bilgi koyan kaynağı seçer (– boş). LD = yükle, INC = artır, SC_CLR = dizi sayacını sıfırla, DUR = saati durdur.",
      render(body, P) {
        const t = el("table", "ard-t cpu-ex cpu-sig");
        const hr = el("tr"); hr.append(el("th", null, "T")); CPU_SIGS.forEach(x => hr.append(elSub("th", null, x))); hr.append(el("th", "sep", "Yol")); t.append(hr);
        P.cells = [];
        P.rows.forEach((r, i) => {
          const tr = el("tr"), c = {};
          tr.append(el("td", null, "T" + i));
          CPU_SIGS.forEach(x => { const td = el("td"); cycleCell(td, ["0", "1"], () => P.ans[i][x], v => P.ans[i][x] = v); tr.append(td); c[x] = td; });
          const bt = el("td", "sep"); cycleCell(bt, CPU_BUS, () => P.ans[i].bus, v => P.ans[i].bus = v); tr.append(bt); c.bus = bt;
          P.cells.push(c); t.append(tr);
        });
        body.append(t);
      },
      check(P) {
        let w = 0;
        P.rows.forEach((r, i) => {
          CPU_SIGS.forEach(x => { const ok = P.ans[i][x] === (r.sig.has(x) ? "1" : "0"); P.cells[i][x].classList.toggle("bad", !ok); w += !ok; });
          const ok = P.ans[i].bus === r.bus; P.cells[i].bus.classList.toggle("bad", !ok); w += !ok;
        });
        return w ? { ok: false, msg: `${w} hücre yanlış. T0–T2 her komutta aynıdır (getir ve çöz); fark T3 ve T4'te.` } : { ok: true, msg: "Doğru." };
      },
      show(P) { P.rows.forEach((r, i) => { CPU_SIGS.forEach(x => P.ans[i][x] = r.sig.has(x) ? "1" : "0"); P.ans[i].bus = r.bus; }); }
    },
    { name: "RTL", final: true,
      help: () => "Her adımda yapılan aktarım:",
      render(body, P) {
        const ol = el("ol", "cpu-rtllist");
        P.rows.forEach(r => ol.append(el("li", null, r.rtl + (r.bus !== "–" ? `   [yol: ${r.bus}]` : ""))));
        body.append(ol);
      }
    }
  ]);
};

/* ===================== PROGRAM LİSTESİ ===================== */
function setupCpuList(t) {
  const pr = CPU_PROGS[t.dataset.program];
  if (!pr) return;
  const r = cpuAssemble(pr.src);
  const hr = el("tr"); ["Adr", "Etiket", "Assembly", "İkili", "Açıklama"].forEach(x => hr.append(el("th", null, x))); t.append(hr);
  r.items.forEach((it, a) => {
    const tr = el("tr");
    tr.append(el("td", "dim", a), el("td", "lbl", it.lbl), el("td", null, it.mn + (it.arg ? " " + it.arg : "")),
      el("td", "kod", b4(r.mem[a] >> 4) + " " + b4(r.mem[a])), el("td", "dim", it.mn === "DB" ? "veri" + (it.cmt ? ": " + it.cmt : "") : (it.cmt || ((r.mem[a] >> 4) === 7 ? "AC ← " + it.arg : CPU_OPS[r.mem[a] >> 4].rtl.replace("a", it.arg)))));
    t.append(tr);
  });
}

/* ===================== BAŞLAT ===================== */
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".cpu-sim").forEach(setupCpuSim);
  document.querySelectorAll("svg.cpu-asm").forEach(drawCpuAsm);
  document.querySelectorAll("table.cpu-list[data-program]").forEach(setupCpuList);
  // komut kümesi tabloları
  document.querySelectorAll("table.cpu-isa").forEach(t => {
    const hr = el("tr"); ["İşlem kodu", "Assembly", "RTL", "Açıklama", "Çevrim"].forEach(x => hr.append(el("th", null, x))); t.append(hr);
    CPU_OPS.forEach((o, op) => {
      const tr = el("tr", op === 8 || op === 12 ? "grp-ust" : "");
      tr.append(el("td", "kod", b4(op)), el("td", null, o.m + (o.arg ? " " + o.arg : "")), el("td", null, o.rtl), el("td", "dim", o.tr), el("td", null, cpuCycles(op)));
      t.append(tr);
    });
  });
});

