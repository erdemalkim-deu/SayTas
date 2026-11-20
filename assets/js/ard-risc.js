/* Hafta 13–14 — Basit-RISC: 8 bit komut, 8 bit veri, R0–R3 yazmaç dosyası, Harvard bellekleri.
   Bileşenler:
     <div class="rs-sim" data-mod="tam|yol" data-program="toplam"></div>   simülatör (tam: çevirici + tablolar)
     <svg class="rs-rf"></svg>        yazmaç dosyasının iç yapısı
     <svg class="rs-asm"></svg>       kontrol biriminin ASM diyagramı
     <table class="rs-list" data-program="dongu"></table>   örnek programın çevrilmiş listesi
   Alıştırmalar: risc-kodla, risc-alu, risc-izle, risc-asama */
"use strict";

/* ===================== KOMUT KÜMESİ ===================== */
const RS_OPS = ["ADD", "SUB", "AND", "OR", "XOR", "MOV", "LD", "ST", "LI", "LUI", "UN", "J", "BR", "BZ", "BNZ", "SYS"];
const RS_UN = ["SHL", "SHR", "INC", "DEC"];
const RS_J = ["J", "JZ", "JC", "JN"];
const RS_SYS = ["OUT", "IN", "NOP", "HLT"];
const RS_SIGS = ["PMOku", "IRYaz", "PCArt", "RegOku", "ALU", "DMOku", "DMYaz", "RegYaz", "BayrakYaz", "PCYükle", "OUTYaz", "Dur"];
const RS_STAGE_AD = { F: "Getir", D: "Çöz", E: "Yürüt", M: "Bellek", W: "Geri yaz" };
const rb8 = x => bstr(x & 255, 8);
const rh2 = x => (x & 255).toString(16).toUpperCase().padStart(2, "0");
const rsSx4 = k => (k & 8 ? k - 16 : k);
const rsSgn8 = x => (x & 128 ? x - 256 : x);
const rsBits = b => { const op = b >> 4; return [8, 9, 12, 13, 14].includes(op) ? bstr(op, 4) + " " + bstr(b & 15, 4) : bstr(op, 4) + " " + bstr((b >> 2) & 3, 2) + " " + bstr(b & 3, 2); };
const rsFields = b => ({ op: b >> 4, d: (b >> 2) & 3, s: b & 3, k: b & 15 });

function rsDis(b, addr) {
  const { op, d, s, k } = rsFields(b);
  if (op <= 5) return `${RS_OPS[op]} R${d}, R${s}`;
  if (op === 6) return `LD R${d}, (R${s})`;
  if (op === 7) return `ST R${d}, (R${s})`;
  if (op === 8 || op === 9) return `${RS_OPS[op]} ${k}`;
  if (op === 10) return `${RS_UN[s]} R${d}`;
  if (op === 11) return `${RS_J[d]} R${s}`;
  if (op <= 14) { const o = rsSx4(k); return `${RS_OPS[op]} ${o >= 0 ? "+" : ""}${o}` + (addr != null ? ` (→ ${(addr + 1 + o) & 255})` : ""); }
  return d <= 1 ? `${RS_SYS[d]} R${s}` : RS_SYS[d];
}
// Hangi aşamalar kullanılır
function rsStages(b) {
  const { op, d } = rsFields(b);
  if (op === 15) return d < 2 ? ["F", "D", "W"] : ["F", "D"];
  if (op === 6) return ["F", "D", "E", "M", "W"];
  if (op === 7) return ["F", "D", "E", "M"];
  return ["F", "D", "E", "W"];
}
const rsSetsFlags = op => op <= 4 || op === 10;
const rsWritesReg = (op, d) => op <= 6 || op === 8 || op === 9 || op === 10 || (op === 15 && d === 1);
const rsIsBranch = op => op >= 11 && op <= 14;
// Aşama başına etkin kontrol sinyalleri
function rsSignals(b, taken) {
  const { op, d } = rsFields(b);
  const st = rsStages(b), m = {};
  st.forEach(x => m[x] = []);
  m.F.push("PMOku", "IRYaz", "PCArt");
  m.D.push("RegOku");
  if (op === 15 && d === 3) m.D.push("Dur");
  if (m.E) m.E.push("ALU");
  if (op === 6) m.M.push("DMOku");
  if (op === 7) m.M.push("DMYaz");
  if (m.W) {
    if (rsWritesReg(op, d)) m.W.push("RegYaz");
    if (rsSetsFlags(op)) m.W.push("BayrakYaz");
    if (rsIsBranch(op) && taken) m.W.push("PCYükle");
    if (op === 15 && d === 0) m.W.push("OUTYaz");
  }
  return m;
}

/* ===================== İŞLEMCİ ===================== */
function rsNew(img) {
  return { pm: img.pm.slice(), plen: img.plen, dm: img.dm.slice(), R: [0, 0, 0, 0], pc: 0, ir: 0, A: 0, B: 0, Y: 0, MDR: 0,
    Z: 0, C: 0, N: 0, out: 0, inp: 0, outs: [], st: 0, stages: ["F"], halted: false, cycles: 0, instrs: 0, pend: null, taken: 0, ch: {}, fetchPc: 0 };
}
function rsTaken(s, b) {
  const { op, d } = rsFields(b);
  if (op === 11) return d === 0 ? 1 : d === 1 ? s.Z : d === 2 ? s.C : s.N;
  if (op === 12) return 1;
  if (op === 13) return s.Z;
  if (op === 14) return 1 - s.Z;
  return 0;
}
const rsFl = v => ({ Z: +((v & 255) === 0), N: (v >> 7) & 1 });
// Bir aşamayı yürütür; vurgulanacak yolları ve RTL'i döndürür
function rsStage(s) {
  if (s.halted) return null;
  const name = s.stages[s.st];
  const b = s.ir, { op, d, s: r, k } = rsFields(b);
  const I = { stage: name, rtl: "", w: [], src: [], dst: [], sigs: [] };
  s.ch = {};
  if (name === "F") {
    s.fetchPc = s.pc; s.ir = s.pm[s.pc]; s.pc = (s.pc + 1) & 255; s.stages = rsStages(s.ir);
    I.rtl = `IR ← PM[${s.fetchPc}] = ${rb8(s.ir)},  PC ← PC + 1 = ${s.pc}`;
    I.w = ["pc_pm", "pm_ir"]; I.src = ["PC", "PM"]; I.dst = ["IR", "PC"]; s.ch.IR = s.ch.PC = 1;
  } else if (name === "D") {
    const ra = op === 9 ? 0 : d;
    s.A = s.R[ra]; s.B = s.R[r];
    I.w = ["ir_ctl", "ir_rf", "rf_a", "rf_b"]; I.src = ["IR", "RF"]; I.dst = ["CTL", "A", "B"];
    I.rtl = `Çöz: ${rsDis(b, s.fetchPc)}  ·  A ← R${ra} = ${s.A},  B ← R${r} = ${s.B}`;
    if (op === 15 && d === 3) { s.halted = true; I.rtl = "Çöz: HLT  ·  işlemci durur"; }
  } else if (name === "E") {
    const A = s.A, B = s.B;
    s.pend = null; I.dst = ["Y"];
    if (op <= 4) {
      let t, C = s.C, sym;
      if (op === 0) { t = A + B; C = +(t > 255); sym = "+"; }
      else if (op === 1) { t = A + ((~B) & 255) + 1; C = +(t > 255); sym = "−"; }
      else if (op === 2) { t = A & B; sym = "∧"; } else if (op === 3) { t = A | B; sym = "∨"; } else { t = A ^ B; sym = "⊕"; }
      s.Y = t & 255; s.pend = Object.assign(rsFl(s.Y), { C });
      I.rtl = `Y ← A ${sym} B = ${A} ${sym} ${B} = ${s.Y}  (Z=${s.pend.Z}, C=${C}, N=${s.pend.N})`;
      I.w = ["a_alu", "b_alu", "alu_y"]; I.src = ["A", "B", "ALU"];
    } else if (op === 5 || op === 6 || op === 7) {
      s.Y = B; I.w = ["b_alu", "alu_y"]; I.src = ["B", "ALU"];
      I.rtl = op === 5 ? `Y ← B = ${B}` : `Y ← B = ${B}  (veri belleği adresi)`;
    } else if (op === 8) {
      s.Y = k; I.w = ["imm_alu", "alu_y"]; I.src = ["IR", "ALU"]; I.rtl = `Y ← 0000 ${bstr(k, 4)} = ${k}`;
    } else if (op === 9) {
      s.Y = (k << 4) | (A & 15); I.w = ["imm_alu", "a_alu", "alu_y"]; I.src = ["IR", "A", "ALU"];
      I.rtl = `Y ← ${bstr(k, 4)} ${bstr(A & 15, 4)} = ${s.Y}  (üst yarı sabit, alt yarı R0'dan)`;
    } else if (op === 10) {
      let t, C;
      if (r === 0) { t = A << 1; C = (A >> 7) & 1; } else if (r === 1) { t = A >> 1; C = A & 1; }
      else if (r === 2) { t = A + 1; C = +(t > 255); } else { t = A + 255; C = +(t > 255); }
      s.Y = t & 255; s.pend = Object.assign(rsFl(s.Y), { C });
      I.rtl = `Y ← ${RS_UN[r]}(A) = ${RS_UN[r]}(${A}) = ${s.Y}  (Z=${s.pend.Z}, C=${C}, N=${s.pend.N})`;
      I.w = ["a_alu", "alu_y"]; I.src = ["A", "ALU"];
    } else if (op === 11) {
      s.Y = B; s.taken = rsTaken(s, b); I.w = ["b_alu", "alu_y"]; I.src = ["B", "ALU"];
      I.rtl = `Y ← B = ${B}  (hedef);  koşul ${["her zaman", "Z = 1", "C = 1", "N = 1"][d]}: ${s.taken ? "sağlandı" : "sağlanmadı"}`;
    } else if (op <= 14) {
      const o = rsSx4(k);
      s.Y = (s.pc + o) & 255; s.taken = rsTaken(s, b); I.w = ["pc_alu", "imm_alu", "alu_y"]; I.src = ["PC", "IR", "ALU"];
      I.rtl = `Y ← PC + (${o}) = ${s.pc} + (${o}) = ${s.Y};  koşul ${["", "", "her zaman", "Z = 1", "Z = 0"][op - 10]}: ${s.taken ? "sağlandı" : "sağlanmadı"}`;
    }
    s.ch.Y = 1;
  } else if (name === "M") {
    if (op === 6) { s.MDR = s.dm[s.Y]; I.w = ["y_dm", "dm_mdr"]; I.src = ["Y", "DM"]; I.dst = ["MDR"]; I.rtl = `MDR ← DM[${s.Y}] = ${s.MDR}`; }
    else { s.dm[s.Y] = s.A; I.w = ["y_dm", "a_dm"]; I.src = ["Y", "A"]; I.dst = ["DM"]; I.rtl = `DM[${s.Y}] ← A = ${s.A}`; s.ch["dm" + s.Y] = 1; }
  } else if (name === "W") {
    if (op <= 5 || op === 10) {
      s.R[d] = s.Y; s.ch["R" + d] = 1; I.w = ["y_rf"]; I.src = ["Y"]; I.dst = ["RF"]; I.rtl = `R${d} ← Y = ${s.Y}`;
      if (s.pend) { Object.assign(s, s.pend); I.w.push("alu_f"); I.dst.push("FL"); I.rtl += `,  Z C N ← ${s.Z} ${s.C} ${s.N}`; s.ch.FL = 1; }
    } else if (op === 6) {
      s.R[d] = s.MDR; s.ch["R" + d] = 1; I.w = ["mdr_rf"]; I.src = ["MDR"]; I.dst = ["RF"]; I.rtl = `R${d} ← MDR = ${s.MDR}`;
    } else if (op === 8 || op === 9) {
      s.R[0] = s.Y; s.ch.R0 = 1; I.w = ["y_rf"]; I.src = ["Y"]; I.dst = ["RF"]; I.rtl = `R0 ← Y = ${s.Y}`;
    } else if (op >= 11 && op <= 14) {
      if (s.taken) { s.pc = s.Y; s.ch.PC = 1; I.w = ["y_pc"]; I.src = ["Y"]; I.dst = ["PC"]; I.rtl = `PC ← Y = ${s.Y}  (dallanma alındı)`; }
      else I.rtl = `Koşul sağlanmadı: PC değişmez (${s.pc})`;
    } else if (op === 15 && d === 0) {
      s.out = s.B; s.outs.push(s.B); I.w = ["b_out"]; I.src = ["B"]; I.dst = ["OUT"]; I.rtl = `OUT ← B = ${s.B}`; s.ch.OUT = 1;
    } else if (op === 15 && d === 1) {
      s.R[r] = s.inp; s.ch["R" + r] = 1; I.w = ["in_rf"]; I.src = ["IN"]; I.dst = ["RF"]; I.rtl = `R${r} ← IN = ${s.inp}`;
    }
  }
  const sg = rsSignals(name === "F" ? s.ir : b, s.taken);
  I.sigs = sg[name] || [];
  s.st++; s.cycles++;
  if (s.st >= s.stages.length) { s.st = 0; s.stages = ["F"]; s.instrs++; }
  return I;
}
function rsInstr(s) { let I = null; do { I = rsStage(s) || I; } while (s.st !== 0 && !s.halted); return I; }

/* ===================== ÇEVİRİCİ ===================== */
const RS_LBL = /^[A-Za-zÇĞİÖŞÜçğıöşü_][\wÇĞİÖŞÜçğıöşü]*$/;
function rsNum(t, labels) {
  t = String(t).trim();
  let neg = false;
  if (/^[-+]/.test(t)) { neg = t[0] === "-"; t = t.slice(1); }
  let v = null;
  if (/^0x[0-9a-f]+$/i.test(t)) v = parseInt(t.slice(2), 16);
  else if (/^0b[01]+$/i.test(t)) v = parseInt(t.slice(2), 2);
  else if (/^\d+$/.test(t)) v = parseInt(t, 10);
  else if (labels && RS_LBL.test(t) && labels[t.toUpperCase()] != null) v = labels[t.toUpperCase()];
  return v == null ? null : neg ? -v : v;
}
const rsReg = t => { const m = /^\(?\s*R([0-3])\s*\)?$/i.exec(String(t).trim()); return m ? +m[1] : null; };
// Kaynağı çevirir. Dönüş: { items, pm, plen, dm, errs, labels }
function rsAssemble(src) {
  const errs = [], items = [], dm = new Array(256).fill(0), labels = {}, dataLabels = {};
  let seg = "code", dptr = 0;
  src.split("\n").forEach((raw, i) => {
    const n = i + 1;
    let line = raw.replace(/;.*/, "").trim();
    if (!line) return;
    let label = null;
    const lm = /^([^\s:]+)\s*:\s*(.*)$/.exec(line);
    if (lm) {
      if (!RS_LBL.test(lm[1])) { errs.push(`Satır ${n}: geçersiz etiket “${lm[1]}”.`); return; }
      label = lm[1].toUpperCase(); line = lm[2].trim();
    }
    if (/^\.(data|veri)$/i.test(line)) { seg = "data"; if (label) errs.push(`Satır ${n}: yönergeye etiket verilmez.`); return; }
    if (/^\.(code|text|kod)$/i.test(line)) { seg = "code"; return; }
    const om = /^\.org\s+(\S+)$/i.exec(line);
    if (om) { const v = rsNum(om[1]); if (v == null || v < 0 || v > 255) errs.push(`Satır ${n}: .org adresi 0–255 olmalı.`); else dptr = v; return; }
    if (seg === "data") {
      if (label) { if (dataLabels[label] != null || labels[label] != null) errs.push(`Satır ${n}: “${label}” etiketi iki kez tanımlandı.`); dataLabels[label] = dptr; }
      if (!line) return;
      const dbm = /^DB\s+(.+)$/i.exec(line);
      if (!dbm) { errs.push(`Satır ${n}: veri bölümünde yalnızca “DB değer, değer, …” yazılabilir.`); return; }
      dbm[1].split(",").forEach(x => {
        const v = rsNum(x);
        if (v == null || v < -128 || v > 255) errs.push(`Satır ${n}: “${x.trim()}” 8 bitlik bir sayı değil.`);
        else { if (dptr > 255) errs.push(`Satır ${n}: veri belleği 256 baytı aştı.`); else dm[dptr] = v & 255; dptr++; }
      });
      return;
    }
    const parts = line ? line.split(/\s+/) : [];
    const mn = (parts.shift() || "").toUpperCase();
    const args = parts.join(" ").split(",").map(x => x.trim()).filter(x => x !== "");
    items.push({ n, src: raw.trim(), label, mn, args, size: mn === "LDI" ? 3 : mn ? 1 : 0 });
  });
  // kod etiketleri: LDI'nin boyu sabite bağlı olduğundan kararlı olana dek tekrarla
  let guard = 0, changed = true;
  while (changed && guard++ < 8) {
    changed = false;
    let a = 0;
    Object.keys(labels).forEach(k => delete labels[k]);
    Object.assign(labels, dataLabels);
    items.forEach(it => { it.addr = a; if (it.label) labels[it.label] = a; a += it.size; });
    // kod etiketleri veri etiketleriyle çakışırsa kod etiketi kazanır (aynı ad uyarısı aşağıda)
    items.forEach(it => {
      if (it.mn !== "LDI") return;
      const v = rsNum(it.args[1] || "", labels), rd = rsReg(it.args[0] || "");
      if (v == null || rd == null) return;
      const sz = 1 + (((v & 255) >> 4) ? 1 : 0) + (rd ? 1 : 0);
      if (sz !== it.size) { it.size = sz; changed = true; }
    });
  }
  items.forEach(it => { if (it.label && dataLabels[it.label] != null) errs.push(`Satır ${it.n}: “${it.label}” etiketi hem kodda hem veride tanımlı.`); });
  const seen = {};
  items.forEach(it => { if (it.label) { if (seen[it.label]) errs.push(`Satır ${it.n}: “${it.label}” etiketi iki kez tanımlandı.`); seen[it.label] = 1; } });
  const pm = new Array(256).fill(0xFF);   // boş bellek: HLT
  let plen = 0;
  items.forEach(it => {
    it.out = [];
    if (!it.mn) return;
    const E = m => { errs.push(`Satır ${it.n}: ${m}`); it.err = m; };
    const reg = (x, ad) => { const r = rsReg(x || ""); if (r == null) E(`${ad} için R0–R3 bekleniyordu, “${x || ""}” bulundu.`); return r; };
    const need = c => { if (it.args.length !== c) { E(`${it.mn} ${c === 0 ? "işlenen almaz" : c + " işlenen ister"} (${it.args.length} verildi).`); return false; } return true; };
    const push = (byte, fields, note) => it.out.push({ byte, fields, note });
    const opF = (op, nm) => ({ ad: "işlem kodu", metin: nm, bit: bstr(op, 4), cls: "op" });
    const rF = (ad, r) => ({ ad, metin: "R" + r, bit: bstr(r, 2), cls: ad === "Rd" ? "rd" : "rs" });
    const mn = it.mn, opi = RS_OPS.indexOf(mn);
    if (opi >= 0 && opi <= 5) {
      if (!need(2)) return;
      const d = reg(it.args[0], "Rd"), s = reg(it.args[1], "Rs");
      if (d == null || s == null) return;
      push((opi << 4) | (d << 2) | s, [opF(opi, mn), rF("Rd", d), rF("Rs", s)]);
    } else if (mn === "LD" || mn === "ST") {
      if (!need(2)) return;
      const op = mn === "LD" ? 6 : 7;
      const d = reg(it.args[0], "Rd"), s = reg(it.args[1], "adres yazmacı");
      if (d == null || s == null) return;
      push((op << 4) | (d << 2) | s, [opF(op, mn), rF("Rd", d), rF("Rs", s)], mn === "LD" ? `R${d} ← DM[R${s}]` : `DM[R${s}] ← R${d}`);
    } else if (mn === "LI" || mn === "LUI") {
      if (!need(1)) return;
      const v = rsNum(it.args[0], labels);
      if (v == null) return E(`“${it.args[0]}” sayı ya da tanımlı etiket değil.`);
      if (v < 0 || v > 15) return E(`${mn} için sabit 0–15 olmalı (${v} verildi). 8 bitlik sabit için LDI kullanın.`);
      const op = mn === "LI" ? 8 : 9;
      push((op << 4) | v, [opF(op, mn), { ad: "sabit k", metin: String(v), bit: bstr(v, 4), cls: "k" }], mn === "LI" ? `R0 ← 0000 ${bstr(v, 4)}` : `R0 ← ${bstr(v, 4)} R0[3:0]`);
    } else if (RS_UN.includes(mn)) {
      if (!need(1)) return;
      const d = reg(it.args[0], "Rd"), f = RS_UN.indexOf(mn);
      if (d == null) return;
      push((10 << 4) | (d << 2) | f, [opF(10, "tekli"), rF("Rd", d), { ad: "işlev", metin: mn, bit: bstr(f, 2), cls: "rs" }]);
    } else if (RS_J.includes(mn)) {
      if (!need(1)) return;
      const s = reg(it.args[0], "hedef yazmacı"), c = RS_J.indexOf(mn);
      if (s == null) return;
      push((11 << 4) | (c << 2) | s, [opF(11, "J"), { ad: "koşul", metin: ["her zaman", "Z", "C", "N"][c], bit: bstr(c, 2), cls: "rd" }, rF("Rs", s)], `koşul sağlanırsa PC ← R${s}`);
    } else if (mn === "BR" || mn === "BZ" || mn === "BNZ") {
      if (!need(1)) return;
      const op = RS_OPS.indexOf(mn), t = it.args[0];
      let off, note;
      if (/^[+-]\d+$/.test(t)) { off = parseInt(t, 10); note = `uzaklık doğrudan verildi: ${off}`; }
      else {
        const tgt = rsNum(t, labels);
        if (tgt == null) return E(`“${t}” etiketi tanımlı değil.`);
        off = tgt - (it.addr + 1);
        note = `hedef ${RS_LBL.test(t) ? t + " = " : ""}${tgt};  getirmeden sonra PC = ${it.addr} + 1 = ${it.addr + 1};  uzaklık = ${tgt} − ${it.addr + 1} = ${off}`;
      }
      if (off < -8 || off > 7) return E(`dallanma hedefi çok uzak: uzaklık −8…+7 olmalı, ${off} bulundu.`);
      push((op << 4) | (off & 15), [opF(op, mn), { ad: "uzaklık", metin: (off >= 0 ? "+" : "") + off, bit: bstr(off & 15, 4), cls: "k" }], note);
    } else if (mn === "OUT" || mn === "IN") {
      if (!need(1)) return;
      const s = reg(it.args[0], "yazmaç"), f = mn === "OUT" ? 0 : 1;
      if (s == null) return;
      push((15 << 4) | (f << 2) | s, [opF(15, "sistem"), { ad: "işlev", metin: mn, bit: bstr(f, 2), cls: "rd" }, rF("Rs", s)]);
    } else if (mn === "NOP" || mn === "HLT") {
      if (!need(0)) return;
      const f = mn === "NOP" ? 2 : 3;
      push((15 << 4) | (f << 2), [opF(15, "sistem"), { ad: "işlev", metin: mn, bit: bstr(f, 2), cls: "rd" }, { ad: "kullanılmaz", metin: "–", bit: "00", cls: "rs" }]);
    } else if (mn === "CLR") {
      if (!need(1)) return;
      const d = reg(it.args[0], "Rd");
      if (d == null) return;
      it.pseudo = `CLR R${d}  →  XOR R${d}, R${d}`;
      push((4 << 4) | (d << 2) | d, [opF(4, "XOR"), rF("Rd", d), rF("Rs", d)], `x ⊕ x = 0`);
    } else if (mn === "LDI") {
      if (!need(2)) return;
      const d = reg(it.args[0], "Rd"), v0 = rsNum(it.args[1], labels);
      if (d == null) return;
      if (v0 == null) return E(`“${it.args[1]}” sayı ya da tanımlı etiket değil.`);
      if (v0 < -128 || v0 > 255) return E(`LDI sabiti 8 bite sığmalı (−128…255).`);
      const v = v0 & 255, lo = v & 15, hi = v >> 4;
      const seq = [`LI ${lo}`];
      push((8 << 4) | lo, [opF(8, "LI"), { ad: "sabit k", metin: String(lo), bit: bstr(lo, 4), cls: "k" }], `alt yarı: R0 ← 0000 ${bstr(lo, 4)}`);
      if (hi) { seq.push(`LUI ${hi}`); push((9 << 4) | hi, [opF(9, "LUI"), { ad: "sabit k", metin: String(hi), bit: bstr(hi, 4), cls: "k" }], `üst yarı: R0 ← ${bstr(hi, 4)} ${bstr(lo, 4)} = ${v}`); }
      if (d) { seq.push(`MOV R${d}, R0`); push((5 << 4) | (d << 2), [opF(5, "MOV"), rF("Rd", d), rF("Rs", 0)], `R${d} ← R0 (R0'ın eski değeri kaybolur)`); }
      it.pseudo = `LDI R${d}, ${it.args[1]}  (= ${v} = ${rb8(v)})  →  ${seq.join(" ; ")}`;
    } else {
      E(`bilinmeyen komut “${it.mn}”.`);
    }
  });
  items.forEach(it => it.out.forEach((o, j) => { const a = it.addr + j; if (a > 255) { errs.push(`Satır ${it.n}: program 256 komutu aşıyor.`); return; } pm[a] = o.byte; plen = Math.max(plen, a + 1); }));
  return { items: items.filter(it => it.mn), pm, plen, dm, errs: [...new Set(errs)], labels };
}

/* ===================== ÖRNEK PROGRAMLAR ===================== */
const RS_PROGS = {
  toplam: { ad: "İki sayının toplamı", src:
`; 5 + 7 = 12 sonucunu çıkışa yaz
        LI  5         ; R0 ← 5
        MOV R1, R0    ; R1 ← 5
        LI  7         ; R0 ← 7
        ADD R1, R0    ; R1 ← R1 + R0
        OUT R1        ; OUT ← 12
        HLT` },
  dongu: { ad: "Geri sayım döngüsü", src:
`; 5'ten 0'a kadar sayıp her değeri çıkışa yaz
        LDI R1, 5
DONGU:  OUT R1
        DEC R1        ; R1 ← R1 − 1, Z güncellenir
        BNZ DONGU     ; R1 ≠ 0 ise başa dön
        OUT R1        ; son değer: 0
        HLT` },
  dizi: { ad: "Dizinin toplamı (bellek)", src:
`; DIZI'deki 4 sayının toplamını SONUC'a yaz
.data
DIZI:   DB 3, 8, 12, 6
SONUC:  DB 0
.code
        LDI R2, DIZI  ; R2: adres göstergesi
        LDI R3, 4     ; R3: sayaç
        CLR R1        ; R1: toplam
DONGU:  LD  R0, (R2)  ; R0 ← DM[R2]
        ADD R1, R0
        INC R2
        DEC R3
        BNZ DONGU
        ST  R1, (R2)  ; R2 artık SONUC'u gösteriyor
        OUT R1        ; 29
        HLT` },
  carpim: { ad: "Ardışık toplamayla çarpım", src:
`; SONUC ← X × Y  (6 × 7 = 42)
.data
X:      DB 6
Y:      DB 7
SONUC:  DB 0
.code
        LDI R2, X
        LD  R1, (R2)  ; R1 ← X (çarpılan)
        INC R2
        LD  R3, (R2)  ; R3 ← Y (sayaç)
        CLR R0        ; R0 ← 0 (toplam)
        OR  R3, R3    ; Y = 0 mı? (yalnız bayrakları günceller)
        BZ  BITTI
DONGU:  ADD R0, R1
        DEC R3
        BNZ DONGU
BITTI:  INC R2        ; R2 → SONUC
        ST  R0, (R2)
        OUT R0
        HLT` },
  buyuk: { ad: "İki sayıdan büyüğü", src:
`; X ile Y'den büyük olanı (işaretsiz) çıkışa yaz
.data
X:      DB 37
Y:      DB 58
.code
        LDI R2, X
        LD  R1, (R2)  ; R1 ← X
        INC R2
        LD  R3, (R2)  ; R3 ← Y
        MOV R0, R1
        SUB R0, R3    ; X − Y: C = 1 ise X ≥ Y
        LDI R2, XBUY  ; LI ve MOV bayrakları değiştirmez
        JC  R2        ; C = 1 ise XBUY'a atla
        OUT R3        ; Y büyük
        HLT
XBUY:   OUT R1        ; X büyük
        HLT` },
  kuvvet: { ad: "2'nin kuvvetleri (SHL)", src:
`; 1, 2, 4, …, 128 değerlerini çıkışa yaz
        LI  1
        MOV R1, R0
DONGU:  OUT R1
        SHL R1        ; C ← en anlamlı bit
        BNZ DONGU     ; 128'den sonra R1 = 0
        HLT` }
};

/* ===================== VERİ YOLU ÇİZİMİ ===================== */
const RS_BOX = {
  PC: [20, 40, 70, 44, "PC"], PM: [120, 20, 120, 90, "Program belleği"], IR: [270, 40, 100, 44, "IR"],
  CTL: [240, 130, 96, 70, "Kontrol"], RF: [400, 20, 150, 160, "Yazmaç dosyası"], A: [585, 35, 60, 40, "A"], B: [585, 115, 60, 40, "B"],
  Y: [770, 80, 60, 40, "Y"], FL: [660, 200, 100, 36, ""], DM: [760, 200, 120, 80, "Veri belleği"], MDR: [780, 310, 80, 36, "MDR"],
  IN: [380, 345, 70, 40, "IN"], OUT: [520, 345, 200, 56, "OUT"]
};
const RS_WIRE = {
  pc_pm: "M90 62H120", pm_ir: "M240 62H270", ir_ctl: "M300 84V130", ir_rf: "M370 62H400",
  rf_a: "M550 55H585", rf_b: "M550 135H585", a_alu: "M645 55H680", b_alu: "M645 135H680",
  pc_alu: "M55 40V12H710V47", imm_alu: "M355 84V190H710V153", alu_y: "M740 100H770", alu_f: "M730 141V200",
  y_dm: "M800 120V200", a_dm: "M615 75V95H655V250H760", dm_mdr: "M820 280V310",
  y_rf: "M830 100H885V420H460V180", mdr_rf: "M780 328H490V180", y_pc: "M800 80V4H35V40",
  b_out: "M615 155V345", in_rf: "M415 345V180"
};
function rsDraw(svg, s, I) {
  svg.replaceChildren();
  svg.setAttribute("viewBox", "0 0 900 430");
  const g = sv("g", {}, svg);
  const on = new Set(I ? I.w : []), src = new Set(I ? I.src : []), dst = new Set(I ? I.dst : []);
  Object.entries(RS_WIRE).forEach(([id, d]) => sv("path", { d, class: "rs-w" + (on.has(id) ? " on" : "") }, g));
  const cls = id => "rs-box" + (dst.has(id) ? " dst" : src.has(id) ? " src" : "") + (id === "CTL" ? " ctl" : "");
  Object.entries(RS_BOX).forEach(([id, [x, y, w, h, nm]]) => {
    sv("rect", { x, y, width: w, height: h, rx: 5, class: cls(id) }, g);
    if (nm) svText(g, x + 6, y + 15, nm, "start", "lb rs-n");
  });
  // ALU
  sv("path", { d: "M680 30L740 65V135L680 170V112L692 100L680 88Z", class: "rs-box" + (src.has("ALU") ? " src" : "") }, g);
  svText(g, 716, 104, "ALU", "middle", "lb rs-n");
  const T = (x, y, t, c, a) => svText(g, x, y, t, a || "middle", "lb " + (c || "rs-v"));
  T(55, 74, s.pc + "  ·  " + rh2(s.pc));
  T(180, 52, `PM[${s.pc}]`, "tiny");
  T(180, 72, rsBits(s.pm[s.pc]), "small");
  T(180, 94, s.pc < s.plen ? rsDis(s.pm[s.pc]) : "—", "small");
  T(320, 72, rsBits(s.ir), "small");
  const stName = s.halted ? "Durdu" : RS_STAGE_AD[s.stages[s.st]] + " sırada";
  T(288, 168, I ? RS_STAGE_AD[I.stage] : "—", "rs-v");
  T(288, 188, stName, "tiny");
  for (let i = 0; i < 4; i++) {
    const y = 52 + i * 32, ch = s.ch["R" + i];
    if (ch) sv("rect", { x: 404, y: y - 15, width: 142, height: 22, rx: 3, class: "rs-chg" }, g);
    T(412, y, `R${i}`, "rs-n", "start");
    T(442, y, rb8(s.R[i]), "rs-v", "start");
    T(540, y, String(s.R[i]), "small", "end");
  }
  T(615, 62, s.A); T(615, 142, s.B); T(800, 107, s.Y);
  T(710, 223, `Z=${s.Z} C=${s.C} N=${s.N}`, "small");
  T(820, 240, `DM[Y] = ${s.dm[s.Y]}`, "small");
  T(820, 262, `Y = ${s.Y}`, "tiny");
  T(820, 334, s.MDR);
  T(415, 375, s.inp, "small");
  T(560, 362, rb8(s.out) + " = " + s.out, "small", "start");
  for (let i = 0; i < 8; i++) sv("circle", { cx: 545 + i * 22, cy: 385, r: 7, class: "rs-led" + ((s.out >> (7 - i)) & 1 ? " on" : "") }, g);
}

/* ===================== CANLI İÇ YAPI: YAZMAÇ DOSYASI (D FLIP-FLOPLAR) ===================== */
// Okuma/yazma seçimleri, son yürütülen aşamaya göre
function rsRfUse(s, I) {
  const u = { read: false, ra: null, rb: null, write: false, wd: null, wsrc: null, val: null };
  if (!I) return u;
  const { op, d, s: r } = rsFields(s.ir);
  if (I.stage === "D") { u.read = true; u.ra = op === 9 ? 0 : d; u.rb = r; }
  if (I.stage === "W" && I.dst.includes("RF")) {
    u.write = true;
    u.wd = op === 8 || op === 9 ? 0 : op === 15 ? r : d;
    u.wsrc = I.src[0];
    u.val = s.R[u.wd];
  }
  return u;
}
function rsDrawRF(svg, s, I, prevR) {
  svg.replaceChildren();
  svg.setAttribute("viewBox", "0 0 900 440");
  const g = sv("g", {}, svg);
  const u = rsRfUse(s, I);
  const P = (d, on) => sv("path", { d, class: "rs-w" + (on ? " on" : "") }, g);
  const R = (x, y, w, h, c, rx) => sv("rect", { x, y, width: w, height: h, rx: rx ?? 4, class: "rs-box" + (c ? " " + c : "") }, g);
  const T = (x, y, t, c, a) => svText(g, x, y, t, a || "middle", "lb " + (c || "rs-v"));
  const FX = 214, FW = 40, FS = 50, rowY = i => 58 + i * 88;
  // yazılacak veri (W) ve ortak yol
  R(150, 6, 230, 34, u.write ? "src" : "");
  T(158, 20, "yazılacak veri", "tiny", "start");
  T(372, 33, u.write ? `${rb8(u.val)} = ${u.val}  (${u.wsrc})` : "—", "small", "end");
  P("M172 40V400", u.write);
  T(160, 418, "veri yolu: 4 yazmacın D girişlerine ortak", "tiny", "start");
  // RegYaz ve kod çözücü
  R(18, 120, 64, 200, u.write ? "src" : "");
  T(50, 205, "2×4", "rs-n"); T(50, 222, "kod", "rs-n"); T(50, 239, "çözücü", "rs-n");
  P("M50 320V352", u.write);
  T(8, 368, "hedef: " + (u.write ? "R" + u.wd + " (" + bstr(u.wd, 2) + ")" : "—"), "small", "start");
  P("M110 70V360", u.write);
  T(110, 62, "RegYaz = " + (u.write ? 1 : 0), "small");
  for (let i = 0; i < 4; i++) {
    const y0 = rowY(i), yl = y0 + 4, hot = u.write && u.wd === i;
    const oy = 140 + i * 45;
    P(`M82 ${oy}H96V${yl + 8}H120`, hot);
    P(`M110 ${yl + 18}H120`, u.write);
    sv("circle", { cx: 110, cy: yl + 18, r: 2.6, class: "dot" }, g);
    sv("path", { d: `M120 ${yl}H132A13 13 0 0 1 132 ${yl + 26}H120Z`, class: "rs-box" + (hot ? " src" : "") }, g);
    P(`M145 ${yl + 13}H${FX + 7 * FS + FW}`, hot);
    T(150, yl + 9, "yük" + i, "tiny", "start");
    T(195, y0 + 46, "R" + i, "rs-n", "end");
    P(`M172 ${y0 + 40}H${FX}`, hot);
    sv("circle", { cx: 172, cy: y0 + 40, r: 2.6, class: "dot" }, g);
    for (let k = 0; k < 8; k++) {
      const x = FX + k * FS, y = y0 + 18, bit = (s.R[i] >> (7 - k)) & 1;
      const was = prevR ? (prevR[i] >> (7 - k)) & 1 : bit;
      const c = hot ? "dst" : (u.read && (u.ra === i || u.rb === i)) ? "src" : "";
      P(`M${x + FW / 2} ${yl + 13}V${y}`, hot);
      R(x, y, FW, 44, c + (bit ? " bir" : ""), 3);
      if (hot && bit !== was) sv("rect", { x: x - 3, y: y - 3, width: FW + 6, height: 50, rx: 5, class: "rs-flip" }, g);
      sv("path", { d: `M${x} ${y + 30}L${x + 7} ${y + 35}L${x} ${y + 40}`, class: "w-ince" }, g);
      T(x + 5, y + 12, "D", "mini", "start"); T(x + FW - 4, y + 12, "Q", "mini", "end");
      T(x + FW / 2, y + 34, bit, "rs-v");
      if (i === 0) T(x + FW / 2, y0 - 6, "bit " + (7 - k), "mini");
    }
    // çıkış yolu → çoklayıcılar
    const ox = FX + 8 * FS, bx = 640 + i * 10, rd = u.read && (u.ra === i || u.rb === i);
    P(`M${ox - 10} ${y0 + 40}H${bx}`, rd);
    P(`M${bx} ${y0 + 40}V${80 + i * 34}H700`, u.read && u.ra === i);
    P(`M${bx} ${y0 + 40}V${250 + i * 34}H700`, u.read && u.rb === i);
    T(696, 76 + i * 34, String(i), "tiny", "end"); T(696, 246 + i * 34, String(i), "tiny", "end");
  }
  // saat
  P(`M${FX - 6} 425H${FX + 8 * FS}`, false);
  T(FX + 8 * FS, 437, "Clk: bütün flip-floplara ortak; yalnız yük = 1 olan satır yeni veriyi alır", "tiny", "end");
  // okuma çoklayıcıları
  sv("path", { d: "M700 52L760 72V188L700 208Z", class: "rs-box" + (u.read ? " src" : "") }, g);
  sv("path", { d: "M700 222L760 242V358L700 378Z", class: "rs-box" + (u.read ? " src" : "") }, g);
  T(730, 135, "MUX", "rs-n"); T(730, 152, "A", "rs-n"); T(730, 305, "MUX", "rs-n"); T(730, 322, "B", "rs-n");
  P("M730 22V62", u.read); T(730, 16, "seç = " + (u.read ? "R" + u.ra : "Rd"), "small");
  P("M730 368V392", u.read); T(730, 406, "seç = " + (u.read ? "R" + u.rb : "Rs"), "small");
  P("M760 130H800", u.read); P("M760 300H800", u.read);
  R(800, 108, 90, 44, u.read ? "dst" : ""); R(800, 278, 90, 44, u.read ? "dst" : "");
  T(808, 122, "A", "tiny", "start"); T(845, 143, s.A); T(808, 292, "B", "tiny", "start"); T(845, 313, s.B);
}

/* ===================== CANLI İÇ YAPI: VERİ BELLEĞİ (RAM) ===================== */
function rsDrawRAM(svg, s, I) {
  svg.replaceChildren();
  svg.setAttribute("viewBox", "0 0 900 470");
  const g = sv("g", {}, svg);
  const mem = I && I.stage === "M";
  const wr = mem && I.dst.includes("DM"), rd = mem && !wr;
  const adr = mem ? s.Y : 0, page = adr >> 4, row = adr & 15;
  const P = (d, on) => sv("path", { d, class: "rs-w" + (on ? " on" : "") }, g);
  const R = (x, y, w, h, c, rx) => sv("rect", { x, y, width: w, height: h, rx: rx ?? 4, class: "rs-box" + (c ? " " + c : "") }, g);
  const T = (x, y, t, c, a) => svText(g, x, y, t, a || "middle", "lb " + (c || "rs-v"));
  const CX = 250, CW = 38, CS = 44, RY = 50, RH = 20;
  // adres ve kod çözücü
  R(20, 60, 140, 40, mem ? "src" : "");
  T(28, 74, "adres (Y)", "tiny", "start"); T(152, 94, mem ? `${rb8(adr)} = ${adr}` : "—", "small", "end");
  T(28, 120, `üst 4 bit = sayfa ${page}`, "tiny", "start");
  T(28, 136, `alt 4 bit = satır ${row}`, "tiny", "start");
  P("M90 100V150", mem);
  R(60, 150, 70, 230, mem ? "src" : "");
  T(95, 255, "4×16", "rs-n"); T(95, 272, "kod", "rs-n"); T(95, 289, "çözücü", "rs-n");
  // kontrol
  T(20, 420, "DMOku = " + (rd ? 1 : 0), "small", "start");
  T(20, 438, "DMYaz = " + (wr ? 1 : 0), "small", "start");
  // yazılacak veri (A) üstte
  R(CX, 4, 8 * CS - 6, 30, wr ? "src" : "");
  T(CX + 6, 23, "yazılacak veri (A) = " + (wr ? `${rb8(s.A)} = ${s.A}` : "—"), "small", "start");
  for (let k = 0; k < 8; k++) P(`M${CX + k * CS + CW / 2} 34V${RY - 2}`, wr);
  for (let r = 0; r < 16; r++) {
    const a = page * 16 + r, y = RY + r * RH, hot = mem && r === row;
    P(`M130 ${160 + r * 13.6}H${CX - 30}V${y + RH / 2 - 2}H${CX}`, hot);
    T(CX - 8, y + RH / 2 + 2, String(a), "tiny", "end");
    for (let k = 0; k < 8; k++) {
      const bit = (s.dm[a] >> (7 - k)) & 1, x = CX + k * CS;
      R(x, y, CW, RH - 4, (hot ? (wr ? "dst" : "src") : "") + (bit ? " bir" : ""), 2);
      T(x + CW / 2, y + RH - 8, bit, hot ? "small" : "tiny");
    }
    T(CX + 8 * CS + 8, y + RH / 2 + 2, String(s.dm[a]), hot ? "small" : "tiny", "start");
  }
  // okunan veri → MDR
  const by = RY + 16 * RH;
  for (let k = 0; k < 8; k++) P(`M${CX + k * CS + CW / 2} ${by - 4}V${by + 10}`, rd);
  P(`M${CX} ${by + 10}H${CX + 8 * CS - 6}`, rd);
  P(`M${CX + 4 * CS} ${by + 10}V${by + 22}`, rd);
  R(CX + 4 * CS - 70, by + 22, 140, 30, rd ? "dst" : "");
  T(CX + 4 * CS, by + 42, "MDR = " + s.MDR, "small");
  T(CX + 8 * CS + 34, by + 32, `RAM 256×8 · sayfa ${page}: adres ${page * 16}–${page * 16 + 15}`, "tiny", "start");
  T(CX + 8 * CS + 34, by + 48, "her kare 1 bitlik bellek hücresi (BC)", "tiny", "start");
}

/* ===================== STİL ===================== */
(() => {
  if (document.getElementById("rs-css")) return;
  const st = document.createElement("style");
  st.id = "rs-css";
  st.textContent = `
  .rs { display: grid; gap: 0.5em 1.1em; flex: 1; min-height: 0; grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.25fr) minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr); grid-template-areas: "asm svg svg" "asm ctl tab"; }
  .rs.yol { grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); grid-template-areas: "svg svg" "ctl tab"; }
  .rs > .rs-a { grid-area: asm; } .rs > .rs-s { grid-area: svg; } .rs > .rs-c { grid-area: ctl; } .rs > .rs-tb { grid-area: tab; }
  .rs-col { display: flex; flex-direction: column; gap: 0.4em; min-width: 0; min-height: 0; overflow: auto; }
  svg.rs-svg { width: 100%; height: auto; max-height: 46vh; display: block; margin: 0 auto; }
  .rs-svg .lb { fill: var(--ink); font: 14px "Source Code Pro", Consolas, monospace; }
  .rs-svg .lb.rs-n { font: 600 14px "Source Sans 3", system-ui, sans-serif; fill: var(--muted); }
  .rs-svg .lb.rs-v { font-size: 15px; font-weight: 600; }
  .rs-svg .lb.small { font-size: 13px; }
  .rs-svg .lb.tiny { font-size: 11px; fill: var(--muted); }
  .rs-box { fill: var(--panel); stroke: var(--ink); stroke-width: 1.4; }
  .rs-box.ctl { stroke-dasharray: 5 3; }
  .rs-box.src { stroke: var(--accent); stroke-width: 3; fill: var(--sel); }
  .rs-box.dst { stroke: var(--ok); stroke-width: 3; fill: var(--ok-bg); }
  .rs-w { fill: none; stroke: var(--rule); stroke-width: 2.4; stroke-linejoin: round; }
  .rs-w.on { stroke: var(--accent); stroke-width: 4.5; }
  .rs-chg { fill: var(--ok-bg); stroke: var(--ok); stroke-width: 1.2; }
  .rs-svg .rs-box.bir { fill: var(--sel); }
  .rs-svg .rs-box.bir.dst { fill: var(--ok-bg); }
  .rs-svg .rs-flip { fill: none; stroke: var(--ok); stroke-width: 2.5; stroke-dasharray: 4 2; }
  .rs-svg .w-ince { fill: none; stroke: var(--ink); stroke-width: 1.2; }
  .rs-svg .lb.mini { font-size: 10px; fill: var(--muted); }
  .rs-svg .dot { fill: var(--ink); }
  .rs-gor { align-self: flex-start; }
  .rs-led { fill: var(--panel); stroke: var(--muted); stroke-width: 1.4; }
  .rs-led.on { fill: #e0443a; stroke: #a32c25; }
  .rs-stages { display: flex; gap: 0.3em; flex-wrap: wrap; align-items: center; font-size: 0.78em; }
  .rs-stages span { border: 1px solid var(--rule); border-radius: 5px; padding: 0.15em 0.55em; color: var(--muted); }
  .rs-stages span.var { color: var(--ink); }
  .rs-stages span.done { background: var(--ok-bg); color: var(--ok); border-color: var(--ok); }
  .rs-stages span.now { background: var(--accent); color: var(--accent-ink); border-color: var(--accent); font-weight: 600; }
  .rs-rtl { font: 600 0.9em "Source Code Pro", Consolas, monospace; color: var(--accent); min-height: 1.3em; }
  .rs-sigs { display: flex; gap: 0.3em; flex-wrap: wrap; font: 0.72em "Source Code Pro", Consolas, monospace; }
  .rs-sigs span { padding: 0.1em 0.45em; border-radius: 4px; border: 1px solid var(--rule); color: var(--muted); }
  .rs-sigs span.on { background: var(--accent); color: var(--accent-ink); border-color: var(--accent); }
  .rs-bar { align-items: center; }
  .reveal select.rs-selc { font: 0.78em "Source Sans 3", system-ui, sans-serif; padding: 0.3em 0.4em; border: 1px solid var(--rule); border-radius: 6px; background: var(--panel); color: var(--ink); }
  .reveal textarea.rs-ta { font: 0.72em/1.45 "Source Code Pro", Consolas, monospace; background: var(--panel); color: var(--ink); border: 1px solid var(--rule); border-radius: 6px; padding: 0.4em; resize: vertical; min-height: 12em; tab-size: 8; }
  .rs-tr { border: 1px solid var(--rule); border-radius: 6px; padding: 0.45em 0.6em; background: var(--panel); font-size: 0.76em; display: flex; flex-direction: column; gap: 0.35em; }
  .rs-tr .src { font: 600 1em "Source Code Pro", Consolas, monospace; }
  .rs-tr .ps { color: var(--muted); font-family: "Source Code Pro", Consolas, monospace; font-size: 0.92em; }
  .rs-tr .nt { color: var(--muted); font-size: 0.92em; }
  table.rs-bits { border-collapse: collapse; font: 1em "Source Code Pro", Consolas, monospace; }
  .rs-bits td { border: 1px solid var(--ink); padding: 0.15em 0.6em; text-align: center; }
  .rs-bits td.op { background: var(--sel); }
  .rs-bits td.rd { background: var(--ok-bg); }
  .rs-bits td.k { background: var(--sel); }
  .rs-bits tr.ad td { border: 0; font: 0.75em "Source Sans 3", system-ui, sans-serif; color: var(--muted); padding: 0 0.3em; }
  .rs-bits tr.mt td { border: 0; font-size: 0.8em; color: var(--accent); padding: 0 0.3em; }
  table.rs-t { border-collapse: collapse; font-size: 0.7em; }
  .rs-t th { color: var(--muted); font-weight: 600; padding: 0.1em 0.45em; border-bottom: 1px solid var(--rule); text-align: left; position: sticky; top: 0; background: var(--bg); }
  .rs-t td { padding: 0.04em 0.45em; font-family: "Source Code Pro", Consolas, monospace; white-space: nowrap; }
  .rs-t tr.pc td { background: var(--sel); }
  .rs-t tr.yeni td { color: var(--muted); }
  .rs-t td.chg { background: var(--ok-bg); color: var(--ok); font-weight: 600; }
  .rs-t td.adr { color: var(--muted); cursor: pointer; }
  .rs-t td.adr.bp::before { content: "● "; color: var(--err); }
  .rs-t td.dis { color: var(--accent); }
  .rs-out { font: 0.78em "Source Code Pro", Consolas, monospace; color: var(--muted); min-height: 1.2em; }
  .rs-in { display: flex; gap: 0.25em; align-items: center; font-size: 0.75em; color: var(--muted); }
  .rs-in .bit { width: 1.6em; height: 1.6em; }
  table.rs-isa { border-collapse: collapse; font-size: 0.72em; }
  .rs-isa th { color: var(--muted); font-weight: 600; text-align: left; padding: 0.12em 0.6em; border-bottom: 1px solid var(--rule); }
  .rs-isa td { padding: 0.06em 0.6em; font-family: "Source Code Pro", Consolas, monospace; white-space: nowrap; }
  .rs-isa td.kod { color: var(--accent); font-weight: 600; letter-spacing: 0.06em; }
  .rs-isa td.dim { font-family: "Source Sans 3", system-ui, sans-serif; color: var(--muted); }
  .rs-isa tr.ust td { border-top: 1px solid var(--rule); }
  table.rs-list { border-collapse: collapse; font-size: 0.74em; }
  .rs-list th { color: var(--muted); font-weight: 600; text-align: left; padding: 0.12em 0.6em; border-bottom: 1px solid var(--rule); }
  .rs-list td { padding: 0.05em 0.6em; font-family: "Source Code Pro", Consolas, monospace; white-space: nowrap; }
  .rs-list td.kod { color: var(--accent); letter-spacing: 0.06em; }
  .rs-list td.lbl { color: var(--ok); font-weight: 600; }
  .rs-list td.dim { color: var(--muted); font-family: "Source Sans 3", system-ui, sans-serif; }
  svg.rs-rf, svg.rs-asm { width: 100%; height: auto; max-height: 56vh; }
  .rs-rf .lb, .rs-asm .lb { fill: var(--ink); font: 13px "Source Code Pro", Consolas, monospace; }
  .rs-rf .lb.small, .rs-asm .lb.small { font-size: 11.5px; fill: var(--muted); }
  .rs-rf .w, .rs-asm .w { fill: none; stroke: var(--ink); stroke-width: 1.5; }
  .rs-rf .gate, .rs-asm .gate { fill: var(--panel); stroke: var(--ink); stroke-width: 1.6; }
  .rs-asm .gate.karar { fill: var(--sel); }
  .rs-rf .dot { fill: var(--ink); }
  .rs-asm .gate.kosul { fill: var(--ok-bg); }
  .wz .rs-ex td input.ard-num { width: 5.2em; }
  .wz .rs-ex td input.ard-num.gen { width: 10em; }
  table.rs-ex td.tik.sig { min-width: 1.4em; }
  table.rs-ex th.v { writing-mode: vertical-rl; transform: rotate(180deg); font-size: 0.85em; padding: 0.3em 0.1em; }
  table.rs-ex tr.yok td { background: var(--rule); opacity: 0.55; }
  .rs-opts { display: flex; gap: 0.4em; flex-wrap: wrap; }
  .reveal .rs-opts button { font: 600 0.8em "Source Code Pro", Consolas, monospace; padding: 0.35em 0.8em; border: 1px solid var(--rule); border-radius: 6px; background: var(--panel); color: var(--ink); cursor: pointer; }
  .reveal .rs-opts button[aria-pressed="true"] { background: var(--accent); color: var(--accent-ink); border-color: var(--accent); }
  .reveal .rs-opts button.bad { box-shadow: 0 0 0 2px var(--err); }
  `;
  document.head.append(st);
})();

/* ===================== SİMÜLATÖR ===================== */
function setupRiscSim(host) {
  keepTouch(host);
  host.addEventListener("keydown", e => { if (e.target.closest("input, textarea, select, button, td.adr")) e.stopPropagation(); });
  const full = host.dataset.mod !== "yol";
  let key = host.dataset.program || "toplam";
  let asm = rsAssemble(RS_PROGS[key].src), shown = full ? 0 : asm.items.length;
  let s = rsNew(asm), I = null, timer = null, bps = new Set(), limitHit = false;
  host.classList.add("rs");
  if (!full) host.classList.add("yol");
  // --- sol: çevirici
  const colA = el("div", "rs-col rs-a"), colS = el("div", "rs-col rs-s"), colM = el("div", "rs-col rs-c"), colT = el("div", "rs-col rs-tb");
  const sel = el("select", "rs-selc");
  Object.entries(RS_PROGS).forEach(([k, v]) => { const o = el("option", null, v.ad); o.value = k; sel.append(o); });
  const ownOpt = el("option", null, "Kendi programım"); ownOpt.value = "__"; sel.append(ownOpt);
  sel.value = key;
  let ta = null, amsg = null, trBox = null, bNext = null, bAll = null;
  if (full) {
    ta = el("textarea", "rs-ta");
    ta.value = RS_PROGS[key].src; ta.rows = 14; ta.spellcheck = false;
    ta.setAttribute("aria-label", "Assembly programı");
    ta.addEventListener("input", () => { sel.value = "__"; });
    const abar = el("div", "km-bar");
    const bAsm = el("button", "btn primary", "Çevir"); bAsm.type = "button";
    bNext = el("button", "btn", "Sonraki satır"); bNext.type = "button";
    bAll = el("button", "btn", "Hepsini çevir"); bAll.type = "button";
    abar.append(bAsm, bNext, bAll);
    amsg = el("p", "msg");
    trBox = el("div", "rs-tr");
    colA.append(sel, ta, abar, amsg, trBox);
    bAsm.addEventListener("click", () => assemble(false));
    bNext.addEventListener("click", () => { if (shown < asm.items.length) { shown++; paint(); } });
    bAll.addEventListener("click", () => { shown = asm.items.length; paint(); });
  }
  sel.addEventListener("change", () => {
    if (sel.value === "__") return;
    key = sel.value;
    if (ta) ta.value = RS_PROGS[key].src;
    assemble(!full);
  });
  // --- orta: veri yolu
  const svg = sv("svg", { class: "rs-svg", role: "img", "aria-label": "Basit-RISC veri yolu" });
  const stg = el("div", "rs-stages");
  const rtl = el("div", "rs-rtl");
  const sigs = el("div", "rs-sigs");
  const bar = el("div", "km-bar rs-bar");
  const B = (t, f, c) => { const b = el("button", "btn" + (c ? " " + c : ""), t); b.type = "button"; b.addEventListener("click", f); bar.append(b); return b; };
  B("Aşama", () => { stop(); stage(); paint(); }, "primary");
  B("Komut", () => { stop(); if (!ready()) return; if (s.halted) return; do { stage(); } while (s.st !== 0 && !s.halted && !limitHit); paint(); });
  const bRun = B("Çalıştır", () => run());
  const spd = el("select", "rs-selc");
  [["2", "yavaş (2 aşama/sn)"], ["8", "orta (8 aşama/sn)"], ["40", "hızlı"], ["0", "anında"]].forEach(([v, t]) => { const o = el("option", null, t); o.value = v; spd.append(o); });
  spd.value = "8";
  bar.append(spd);
  B("Sıfırla", () => { stop(); s = rsNew(asm); I = null; limitHit = false; paint(); });
  if (!full) bar.prepend(sel);
  const inRow = el("div", "rs-in");
  inRow.append(el("span", null, "IN anahtarları:"));
  const inBits = range(8).map(i => {
    const b = el("button", "bit", "0"); b.type = "button";
    b.addEventListener("click", () => { s.inp ^= 1 << (7 - i); paint(); });
    inRow.append(b); return b;
  });
  const outLog = el("div", "rs-out");
  // görünüm seçimi: veri yolu / yazmaç dosyasının flip-flopları / veri belleğinin RAM hücreleri
  let view = "yol", prevR = null;
  const seg = el("div", "seg rs-gor");
  [["yol", "Veri yolu"], ["rf", "Yazmaç dosyası (D flip-floplar)"], ["ram", "Veri belleği (RAM hücreleri)"]].forEach(([v, t]) => {
    const b = el("button", null, t); b.type = "button";
    b.setAttribute("aria-pressed", v === view ? "true" : "false");
    b.addEventListener("click", () => { view = v; seg.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b ? "true" : "false")); paint(); });
    seg.append(b);
  });
  colS.append(seg, svg);
  colM.append(stg, rtl, sigs, bar);
  if (full) colM.append(inRow);
  colM.append(outLog);
  // --- sağ: tablolar
  const regT = el("table", "rs-t"), pmT = el("table", "rs-t"), dmT = el("table", "rs-t");
  colT.append(el("div", "sim-t", "Yazmaçlar"), regT);
  if (full) colT.append(el("div", "sim-t", "Program belleği (adrese tıklayınca kesme noktası)"), pmT, el("div", "sim-t", "Veri belleği"), dmT);
  host.append(...(full ? [colA, colS, colM, colT] : [colS, colM, colT]));

  function assemble(silent) {
    const r = rsAssemble(full ? ta.value : RS_PROGS[key].src);
    if (r.errs.length) {
      if (amsg) { amsg.textContent = r.errs.slice(0, 4).join("  "); amsg.className = "msg err"; }
      return false;
    }
    stop();
    asm = r; shown = full ? 0 : asm.items.length; s = rsNew(asm); I = null; limitHit = false; bps.clear();
    if (amsg && !silent) { amsg.textContent = `Çevrildi: ${r.plen} komut, ${r.items.length} satır. “Sonraki satır” ile satır satır inceleyin.`; amsg.className = "msg ok"; }
    paint();
    return true;
  }
  function ready() {
    if (shown < asm.items.length) { shown = asm.items.length; if (amsg) { amsg.textContent = "Çeviri tamamlandı, program belleğe yüklendi."; amsg.className = "msg info"; } }
    return true;
  }
  function stage() {
    ready();
    if (s.halted) return;
    if (s.cycles > 20000) { limitHit = true; return; }
    prevR = s.R.slice();
    I = rsStage(s) || I;
  }
  function stop() { if (timer) clearInterval(timer); timer = null; bRun.textContent = "Çalıştır"; }
  function atBp() { return s.st === 0 && bps.has(s.pc); }
  function run() {
    if (timer) { stop(); return; }
    ready();
    if (s.halted) return;
    const v = +spd.value;
    if (!v) {
      let first = true;
      while (!s.halted && !limitHit && (first || !atBp())) { stage(); first = false; }
      paint(); return;
    }
    bRun.textContent = "Durdur";
    let first = true;
    timer = setInterval(() => {
      if (s.halted || limitHit || (!first && atBp())) { stop(); paint(); return; }
      first = false; stage(); paint();
    }, 1000 / v);
  }
  function paintTr() {
    if (!trBox) return;
    trBox.replaceChildren();
    if (!shown) { trBox.append(el("div", "nt", "Çeviriyi satır satır görmek için “Sonraki satır”a basın.")); return; }
    const it = asm.items[shown - 1];
    trBox.append(el("div", "nt", `Satır ${it.n}  ·  adres ${it.addr}${it.label ? "  ·  etiket " + it.label + " = " + it.addr : ""}`), el("div", "src", it.src.replace(/;.*/, "").trim()));
    if (it.pseudo) trBox.append(el("div", "ps", "Sözde komut: " + it.pseudo));
    it.out.forEach((o, j) => {
      const t = el("table", "rs-bits");
      const mt = el("tr", "mt"), r1 = el("tr"), ad = el("tr", "ad");
      o.fields.forEach(f => { mt.append(el("td", null, f.metin)); const c = el("td", f.cls, f.bit); c.colSpan = 1; r1.append(c); ad.append(el("td", null, f.ad)); });
      t.append(mt, r1, ad);
      trBox.append(el("div", "nt", `PM[${it.addr + j}] = ${rb8(o.byte)} = ${rh2(o.byte)}h  ·  ${rsDis(o.byte, it.addr + j)}`), t);
      if (o.note) trBox.append(el("div", "nt", o.note));
    });
  }
  function paint() {
    const visible = full ? (shown ? asm.items[shown - 1].addr + asm.items[shown - 1].out.length : 0) : asm.plen;
    if (view === "rf") rsDrawRF(svg, s, I, prevR);
    else if (view === "ram") rsDrawRAM(svg, s, I);
    else rsDraw(svg, s, I);
    stg.replaceChildren(el("span", "dim", "Aşamalar:"));
    const cur = I ? I.stage : null;
    const list = s.st === 0 ? (I ? rsStages(s.ir) : []) : s.stages;
    const ci = cur ? list.indexOf(cur) : -1;
    ["F", "D", "E", "M", "W"].forEach(x => {
      const sp = el("span", null, RS_STAGE_AD[x]);
      const xi = list.indexOf(x);
      if (xi >= 0) sp.classList.add("var");
      if (xi >= 0 && xi < ci) sp.classList.add("done");
      if (x === cur) sp.classList.add("now");
      stg.append(sp);
    });
    if (I && list.length) stg.append(el("span", "dim", `bu komut ${list.length} aşama`));
    rtl.textContent = limitHit ? "Adım sınırı aşıldı (20 000 aşama): programda sonsuz döngü olabilir." :
      s.halted ? (I ? I.rtl + "  ·  " : "") + "Program bitti (HLT)." : I ? I.rtl : "Başlangıç: PC = 0. “Aşama” ile getirme aşamasını yürütün.";
    sigs.replaceChildren(...RS_SIGS.map(n => el("span", I && I.sigs.includes(n) ? "on" : null, n)));
    inBits.forEach((b, i) => { const v = (s.inp >> (7 - i)) & 1; b.textContent = v; b.setAttribute("aria-pressed", v ? "true" : "false"); });
    outLog.textContent = (s.outs.length ? "OUT dizisi: " + (s.outs.length > 20 ? "… " + s.outs.slice(-20).join(", ") + ` (toplam ${s.outs.length} değer)` : s.outs.join(", ")) : "OUT dizisi: —") + `  ·  ${s.instrs} komut, ${s.cycles} saat`;
    // yazmaçlar
    regT.replaceChildren();
    const hr = el("tr"); ["", "İkili", "Onluk", "İşaretli"].forEach(t => hr.append(el("th", null, t))); regT.append(hr);
    [0, 1, 2, 3].forEach(i => {
      const tr = el("tr"), c = s.ch["R" + i] ? "chg" : null;
      tr.append(el("td", null, "R" + i), el("td", c, rb8(s.R[i])), el("td", c, s.R[i]), el("td", c, rsSgn8(s.R[i])));
      regT.append(tr);
    });
    const tr2 = el("tr"); tr2.append(el("td", null, "PC"), el("td", s.ch.PC ? "chg" : null, rb8(s.pc)), el("td", s.ch.PC ? "chg" : null, s.pc), el("td", null, "")); regT.append(tr2);
    const tr3 = el("tr"); tr3.append(el("td", null, "IR"), el("td", s.ch.IR ? "chg" : null, rb8(s.ir)), el("td", "dis", rsDis(s.ir, s.fetchPc)), el("td")); tr3.lastChild.colSpan = 1; regT.append(tr3);
    const tr4 = el("tr"); tr4.append(el("td", null, "ZCN"), el("td", s.ch.FL ? "chg" : null, `${s.Z} ${s.C} ${s.N}`), el("td", null, ""), el("td", null, "")); regT.append(tr4);
    if (!full) return;
    paintTr();
    // program belleği
    pmT.replaceChildren();
    const ph = el("tr"); ["Adr", "İkili", "Hex", "Komut"].forEach(t => ph.append(el("th", null, t))); pmT.append(ph);
    const rows = Math.max(asm.plen + 2, 6);
    for (let a = 0; a < Math.min(rows, 256); a++) {
      const tr = el("tr");
      const exec = s.st !== 0 ? s.fetchPc : s.pc;
      if (a === exec && !s.halted) tr.classList.add("pc");
      const td = el("td", "adr" + (bps.has(a) ? " bp" : ""), a + (a === s.pc ? " ←PC" : ""));
      td.tabIndex = 0;
      td.addEventListener("click", () => { if (bps.has(a)) bps.delete(a); else bps.add(a); paint(); });
      td.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); td.click(); } });
      tr.append(td);
      if (a < visible) tr.append(el("td", null, rb8(asm.pm[a])), el("td", null, rh2(asm.pm[a])), el("td", "dis", rsDis(asm.pm[a], a)));
      else { tr.classList.add("yeni"); tr.append(el("td", null, a < asm.plen ? "· · · ·" : "—"), el("td"), el("td")); }
      pmT.append(tr);
    }
    // veri belleği
    dmT.replaceChildren();
    const dh = el("tr"); ["Adr", "İkili", "Onluk"].forEach(t => dh.append(el("th", null, t))); dmT.append(dh);
    const addrs = new Set(range(16));
    range(256).forEach(a => { if (s.dm[a] || asm.dm[a]) addrs.add(a); });
    if (I && I.stage === "M") addrs.add(s.Y);
    const lbl = {}; Object.entries(asm.labels).forEach(([k, v]) => { if (!asm.items.some(it => it.label === k)) lbl[v] = (lbl[v] ? lbl[v] + "," : "") + k; });
    [...addrs].sort((x, y) => x - y).forEach(a => {
      const tr = el("tr"), c = s.ch["dm" + a] ? "chg" : null;
      if (I && I.stage === "M" && a === s.Y) tr.classList.add("pc");
      tr.append(el("td", null, a + (lbl[a] ? " " + lbl[a] : "")), el("td", c, rb8(s.dm[a])), el("td", c, s.dm[a]));
      dmT.append(tr);
    });
  }
  paint();
  // simulator.html?kod=… : rehberdeki "Simülatörde dene" bağlantılarıyla gelen programı yükle
  if (full && host.dataset.url === "1") {
    const kod = new URLSearchParams(location.search).get("kod");
    if (kod) { ta.value = kod; sel.value = "__"; assemble(false); }
  }
}

/* ===================== ÖRNEK LİSTESİ ===================== */
function setupRiscList(t) {
  const r = rsAssemble(RS_PROGS[t.dataset.program].src);
  t.classList.add("rs-list");
  const hr = el("tr"); ["Adr", "Etiket", "Assembly", "Makine kodu", "Not"].forEach(x => hr.append(el("th", null, x))); t.append(hr);
  r.items.forEach(it => it.out.forEach((o, j) => {
    const tr = el("tr");
    const asmTxt = it.pseudo ? rsDis(o.byte, it.addr + j) + (j === 0 ? "   ← " + it.src.replace(/;.*/, "").trim().replace(/^\S+:\s*/, "") : "") : it.src.replace(/;.*/, "").trim().replace(/^\S+:\s*/, "");
    tr.append(el("td", "dim", it.addr + j), el("td", "lbl", j === 0 && it.label ? it.label : ""), el("td", null, asmTxt),
      el("td", "kod", rsBits(o.byte)), el("td", "dim", (it.src.split(";")[1] || "").trim()));
    t.append(tr);
  }));
}

/* ===================== YAZMAÇ DOSYASI İÇ YAPISI ===================== */
function drawRiscRF(svg) {
  svg.setAttribute("viewBox", "0 0 640 340");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Yazmaç dosyası: yazma kod çözücüsü, dört yazmaç, iki okuma çoklayıcısı");
  const g = sv("g", {}, svg);
  const box = (x, y, w, h, t) => { sv("rect", { x, y, width: w, height: h, rx: 4, class: "gate" }, g); t.split("\n").forEach((ln, i, a) => svText(g, x + w / 2, y + h / 2 + 4 + (i - (a.length - 1) / 2) * 15, ln, "middle", "lb")); };
  const ln = d => sv("path", { d, class: "w" }, g);
  const dot = (x, y) => sv("circle", { cx: x, cy: y, r: 2.8, class: "dot" }, g);
  const tx = (x, y, t, a) => svText(g, x, y, t, a || "middle", "lb small");
  box(40, 70, 80, 160, "2×4\nkod\nçözücü");
  ln("M80 260V230"); tx(80, 274, "Rd (hedef)");
  ln("M8 150H40"); tx(8, 142, "RegYaz", "start");
  const ys = [40, 110, 180, 250];
  const muxA = [72, 92, 112, 132], muxB = [212, 232, 252, 272];
  ys.forEach((y, i) => {
    box(200, y, 100, 40, "R" + i);
    ln(`M120 ${95 + i * 37}H160V${y + 20}H200`); tx(140, 90 + i * 37, "yük" + i);
    const x = 340 + i * 18;
    ln(`M300 ${y + 20}H${x}`); dot(x, y + 20);
    ln(`M${x} ${Math.min(y + 20, muxA[i])}V${Math.max(y + 20, muxB[i])}`);
    ln(`M${x} ${muxA[i]}H460`); ln(`M${x} ${muxB[i]}H460`);
    dot(x, muxA[i]); dot(x, muxB[i]);
    tx(455, muxA[i] - 3, String(i), "end"); tx(455, muxB[i] - 3, String(i), "end");
  });
  box(460, 60, 66, 86, "MUX\nA");
  box(460, 200, 66, 86, "MUX\nB");
  ln("M526 103H580"); svText(g, 596, 107, "A", "middle", "lb");
  ln("M526 243H580"); svText(g, 596, 247, "B", "middle", "lb");
  ln("M493 40V60"); tx(493, 32, "Rd (okuma)");
  ln("M493 306V286"); tx(493, 322, "Rs");
  ln("M150 320H185V72"); ys.forEach(y => { ln(`M185 ${y + 32}H200`); dot(185, y + 32); });
  tx(140, 334, "yazılacak veri (dört yazmaca ortak)", "start");
}

/* ===================== KONTROL BİRİMİNİN ASM DİYAGRAMI ===================== */
function drawRiscAsm(svg) {
  svg.setAttribute("viewBox", "0 0 640 470");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Kontrol biriminin ASM diyagramı: Getir, Çöz, Yürüt, Bellek, Geri yaz");
  const g = sv("g", {}, svg);
  const st = (x, y, w, nm, t) => { sv("rect", { x, y, width: w, height: 40, class: "gate" }, g); svText(g, x + 6, y - 5, nm, "start", "lb small"); svText(g, x + w / 2, y + 25, t, "middle", "lb"); };
  const dec = (cx, cy, t) => { sv("path", { d: `M${cx - 70} ${cy}L${cx} ${cy - 24}L${cx + 70} ${cy}L${cx} ${cy + 24}Z`, class: "gate karar" }, g); svText(g, cx, cy + 4, t, "middle", "lb"); };
  const ln = d => sv("path", { d, class: "w" }, g);
  const tx = (x, y, t, a) => svText(g, x, y, t, a || "middle", "lb small");
  st(220, 20, 200, "F (Getir)", "IR ← PM[PC], PC ← PC+1");
  ln("M320 60V80");
  st(220, 80, 200, "D (Çöz)", "A ← R[Rd], B ← R[Rs]");
  ln("M320 120V140");
  dec(320, 164, "q15");
  tx(400, 158, "1", "start"); tx(310, 205, "0", "end");
  ln("M390 164H520V250");
  dec(520, 274, "IR3");
  tx(618, 262, "1: NOP/HLT", "end"); ln("M590 274H625V10H320V20");
  tx(512, 315, "0: OUT/IN", "end");
  ln("M520 298V400H420");
  ln("M320 188V220");
  st(220, 220, 200, "E (Yürüt)", "Y ← ALU(…)");
  ln("M320 260V280");
  dec(320, 304, "q6 + q7");
  tx(240, 298, "1", "end"); tx(310, 345, "0", "end");
  ln("M250 304H120V330");
  st(40, 330, 160, "M (Bellek)", "MDR ← DM[Y] | DM[Y] ← A");
  ln("M120 370V385");
  dec(120, 409, "q6");
  tx(195, 403, "1", "start"); tx(110, 448, "0: ST", "end");
  ln("M190 409H220"); ln("M120 433V460H8V10H320");
  ln("M320 328V380");
  st(220, 380, 200, "W (Geri yaz)", "R[Rd] | PC | OUT ← …");
  ln("M420 400H420"); ln("M320 420V440H630V10");
}

/* ===================== ALIŞTIRMA YARDIMCILARI ===================== */
const rsNorm = t => String(t).toUpperCase().replace(/[()\s,]/g, "").replace(/−/g, "-");
function rsParseVal(t) {
  t = String(t).trim().replace(/\s/g, "");
  if (/^[01]{8}$/.test(t)) return parseInt(t, 2);
  const v = rsNum(t);
  return v == null ? null : v;
}
// Rastgele tek komut (bağlamlı). kinds: hangi türler
function rsRandInstr(kinds) {
  const kind = pick(kinds || ["r", "r", "mem", "imm", "un", "j", "br", "sys"]);
  const d = rnd(4), s = rnd(4);
  if (kind === "r") { const op = rnd(6); return { byte: (op << 4) | (d << 2) | s }; }
  if (kind === "mem") { const op = 6 + rnd(2); return { byte: (op << 4) | (d << 2) | s }; }
  if (kind === "imm") { const op = 8 + rnd(2); return { byte: (op << 4) | rnd(16) }; }
  if (kind === "un") return { byte: (10 << 4) | (d << 2) | rnd(4) };
  if (kind === "j") return { byte: (11 << 4) | (rnd(4) << 2) | s };
  if (kind === "br") {
    const op = 12 + rnd(3), addr = 3 + rnd(10);
    let off = rnd(16) - 8; if (off === 0) off = -3;
    return { byte: (op << 4) | (off & 15), addr, target: addr + 1 + off, label: pick(["DONGU", "BASA", "ATLA", "SON", "TEKRAR"]) };
  }
  const f = pick([0, 0, 1, 3]);
  return { byte: (15 << 4) | (f << 2) | (f >= 2 ? 0 : s) };
}
function rsAsmText(q) {
  const { op } = rsFields(q.byte);
  if (op >= 12 && op <= 14) return `${RS_OPS[op]} ${q.label}`;
  const t = rsDis(q.byte);
  return /^(NOP|HLT)$/.test(t) ? t : t;
}
function rsAccepts(q, ans) {
  const a = rsNorm(ans), { op, k } = rsFields(q.byte);
  if (!a) return false;
  const c = [rsNorm(rsDis(q.byte))];
  if (op >= 12 && op <= 14) { const o = rsSx4(k); c.push(rsNorm(`${RS_OPS[op]} ${q.addr + 1 + o}`), rsNorm(`${RS_OPS[op]} ${o >= 0 ? "+" : ""}${o}`)); }
  if (op === 4 && ((q.byte >> 2) & 3) === (q.byte & 3)) c.push(rsNorm(`CLR R${q.byte & 3}`));
  return c.includes(a);
}
function rsFieldTable(rows) {
  const t = el("table", "ard-t");
  const hr = el("tr"); ["Komut", "İşlem kodu", "Rd / koşul / işlev", "Rs / sabit / uzaklık", "Makine kodu"].forEach(x => hr.append(el("th", null, x))); t.append(hr);
  rows.forEach(q => {
    const { op, d, s, k } = rsFields(q.byte);
    const tr = el("tr");
    const two = op === 8 || op === 9 || (op >= 12 && op <= 14);
    const mid = two ? "—" : op === 11 ? `${bstr(d, 2)} (${["her zaman", "Z", "C", "N"][d]})` : op === 15 ? `${bstr(d, 2)} (${RS_SYS[d]})` : `${bstr(d, 2)} (R${d})`;
    const last = two ? `${bstr(k, 4)} (${op >= 12 ? (rsSx4(k) >= 0 ? "+" : "") + rsSx4(k) : k})` : op === 10 ? `${bstr(s, 2)} (${RS_UN[s]})` : `${bstr(s, 2)} (R${s})`;
    tr.append(el("td", null, q.text || rsDis(q.byte)), el("td", null, `${bstr(op, 4)} (${RS_OPS[op]})`), el("td", null, mid), el("td", null, last), el("td", null, rb8(q.byte)));
    t.append(tr);
  });
  return t;
}

/* ===================== ALIŞTIRMA: KODLA ===================== */
ARD_TUR["risc-kodla"] = host => {
  setupWizard(host, () => {
    const enc = shuffle([rsRandInstr(["r", "mem"]), rsRandInstr(["imm", "un"]), rsRandInstr(["br"]), rsRandInstr(["j", "sys", "r"])]);
    const dec = shuffle([rsRandInstr(["r", "mem", "un"]), rsRandInstr(["br"]), rsRandInstr(["imm", "j", "sys"])]);
    dec.forEach(q => { if (q.addr == null) q.addr = rnd(12); });
    enc.forEach(q => q.text = rsAsmText(q));
    const P = { enc, dec, a1: [], a2: [], bad1: new Set(), bad2: new Set() };
    P.describe = d => d.append(el("p", null, "Basit-RISC: 8 bitlik komut = işlem kodu (4) | Rd (2) | Rs (2). Dallanmada uzaklık = hedef − (komutun adresi + 1)."));
    return P;
  }, [
    { name: "Assembly → ikili",
      help: () => "Her komutun 8 bitlik makine kodunu yazın (ör. 0001 01 10). Dallanmalarda önce uzaklığı hesaplayıp 4 bitlik ikiye tümleyen olarak yazın.",
      render(body, P) {
        const t = el("table", "ard-t rs-ex");
        const hr = el("tr"); ["Komut", "Bağlam", "Makine kodu"].forEach(x => hr.append(el("th", null, x))); t.append(hr);
        P.enc.forEach((q, i) => {
          const tr = el("tr");
          const ctx = q.label ? `komut adresi ${q.addr}, ${q.label} = ${q.target}` : "—";
          const td = el("td");
          const inp = numInput(() => P.a1[i], v => P.a1[i] = v, 11); inp.classList.add("gen");
          if (P.bad1.has(i)) inp.classList.add("bad");
          td.append(inp);
          tr.append(el("td", null, q.text), el("td", "dim", ctx), td);
          t.append(tr);
        });
        body.append(t);
      },
      check(P) {
        P.bad1 = new Set();
        P.enc.forEach((q, i) => { const t = String(P.a1[i] || "").replace(/\s/g, ""); if (t !== rb8(q.byte)) P.bad1.add(i); });
        host.querySelectorAll(".wz-body input.ard-num").forEach((inp, i) => inp.classList.toggle("bad", P.bad1.has(i)));
        return P.bad1.size ? { ok: false, msg: `${P.bad1.size} komut yanlış. Alanları ayrı ayrı yazın: işlem kodu tablosu, sonra Rd ve Rs (ya da sabit/uzaklık).` } : { ok: true, msg: "Doğru! Şimdi tersini yapın." };
      },
      show(P) { P.a1 = P.enc.map(q => rb8(q.byte)); P.bad1 = new Set(); }
    },
    { name: "İkili → assembly",
      help: () => "Makine kodunu çözün. Dallanmalarda hedef adresi (ör. BZ 7) ya da işaretli uzaklığı (ör. BZ -3) yazabilirsiniz. LD/ST için (R2) ya da R2 yazılabilir.",
      render(body, P) {
        const t = el("table", "ard-t rs-ex");
        const hr = el("tr"); ["Adres", "Makine kodu", "Assembly"].forEach(x => hr.append(el("th", null, x))); t.append(hr);
        P.dec.forEach((q, i) => {
          const tr = el("tr");
          const td = el("td");
          const inp = numInput(() => P.a2[i], v => P.a2[i] = v, 14); inp.classList.add("gen");
          if (P.bad2.has(i)) inp.classList.add("bad");
          td.append(inp);
          tr.append(el("td", null, q.addr), el("td", null, bstr(q.byte >> 4, 4) + " " + bstr((q.byte >> 2) & 3, 2) + " " + bstr(q.byte & 3, 2)), td);
          t.append(tr);
        });
        body.append(t);
      },
      check(P) {
        P.bad2 = new Set();
        P.dec.forEach((q, i) => { if (!rsAccepts(q, P.a2[i])) P.bad2.add(i); });
        host.querySelectorAll(".wz-body input.ard-num").forEach((inp, i) => inp.classList.toggle("bad", P.bad2.has(i)));
        return P.bad2.size ? { ok: false, msg: `${P.bad2.size} komut yanlış. Önce ilk 4 biti işlem kodu tablosunda bulun; kalan dört bitin anlamı işlem koduna göre değişir.` } : { ok: true, msg: "Doğru! Son adımda alanların dökümü var." };
      },
      show(P) { P.a2 = P.dec.map(q => rsDis(q.byte, q.addr).replace(/\s*\(→.*\)$/, "")); P.bad2 = new Set(); }
    },
    { name: "Alanlar", final: true,
      help: () => "Her komutun alanları:",
      render(body, P) {
        const col = el("div", "ard-col");
        col.append(rsFieldTable(P.enc), rsFieldTable(P.dec.map(q => Object.assign({ text: rsDis(q.byte, q.addr) }, q))));
        body.append(col);
      }
    }
  ]);
};

/* ===================== ALIŞTIRMA: ALU ===================== */
ARD_TUR["risc-alu"] = host => {
  const OPS = ["ADD", "SUB", "AND", "OR", "XOR", "SHL", "SHR", "INC", "DEC"];
  setupWizard(host, () => {
    const opn = pick(OPS), unary = ["SHL", "SHR", "INC", "DEC"].includes(opn);
    let A = rnd(256), Bv = rnd(256);
    if (opn === "SUB" && rnd(3) === 0) Bv = A;                  // bazen Z = 1
    if (opn === "INC" && rnd(3) === 0) A = 255;
    if (opn === "DEC" && rnd(3) === 0) A = rnd(2);
    const C0 = rnd(2);
    const s = rsNew({ pm: [], plen: 0, dm: new Array(256).fill(0) });
    s.R[1] = A; s.R[2] = Bv; s.C = C0;
    const byte = unary ? (10 << 4) | (1 << 2) | ["SHL", "SHR", "INC", "DEC"].indexOf(opn) : (RS_OPS.indexOf(opn) << 4) | (1 << 2) | 2;
    s.pm = [byte]; s.plen = 1;
    rsInstr(s);
    const P = { opn, unary, A, B: Bv, C0, byte, res: s.R[1], Z: s.Z, C: s.C, N: s.N, ans: {} };
    P.describe = d => d.append(el("p", null, `${unary ? `${opn} R1` : `${opn} R1, R2`}  ·  R1 = ${rb8(A)} (${A})${unary ? "" : `, R2 = ${rb8(Bv)} (${Bv})`}  ·  işlemden önce C = ${C0}`));
    return P;
  }, [
    { name: "Sonuç ve bayraklar",
      help: P => `R1'in yeni değerini 8 bit ikili yazın, sonra Z, C, N bayraklarını seçin. ${P.opn === "SUB" ? "Çıkarma: R1 + R2' + 1; C = 1 ödünç olmadığını gösterir." : ["AND", "OR", "XOR"].includes(P.opn) ? "Mantık işlemleri C'yi değiştirmez." : P.unary ? "Kaydırmada C, dışarı çıkan bittir; INC/DEC'de toplamanın eldesidir." : ""}`,
      render(body, P) {
        const t = el("table", "ard-t rs-ex");
        const hr = el("tr"); ["R1 (yeni)", "Z", "C", "N"].forEach(x => hr.append(el("th", null, x))); t.append(hr);
        const tr = el("tr");
        const td = el("td");
        const inp = numInput(() => P.ans.r, v => P.ans.r = v, 11); inp.classList.add("gen");
        td.append(inp); tr.append(td);
        ["Z", "C", "N"].forEach(f => { const c = el("td"); c.dataset.k = f; cycleCell(c, ["0", "1"], () => P.ans[f], v => P.ans[f] = v); tr.append(c); });
        t.append(tr);
        body.append(t);
        P.tbl = t;
      },
      check(P) {
        let w = 0;
        const r = rsParseVal(P.ans.r || "");
        const inp = P.tbl.querySelector("input");
        inp.classList.toggle("bad", r !== P.res); if (r !== P.res) w++;
        ["Z", "C", "N"].forEach(f => { const ok = P.ans[f] === String(P[f]); P.tbl.querySelector(`td[data-k="${f}"]`).classList.toggle("bad", !ok); if (!ok) w++; });
        return w ? { ok: false, msg: `${w} alan yanlış. Z: sonuç sıfır mı? N: sonucun en anlamlı biti. C: elde / ödünç yok / dışarı çıkan bit.` } : { ok: true, msg: "Doğru!" };
      },
      show(P) { P.ans = { r: rb8(P.res), Z: String(P.Z), C: String(P.C), N: String(P.N) }; }
    },
    { name: "Açıklama", final: true,
      help: () => "Bit bit:",
      render(body, P) {
        const t = el("table", "hesap");
        const row = (h, v, c) => { const tr = el("tr", c); tr.append(el("th", null, h)); [...v].forEach(ch => tr.append(el("td", null, ch))); t.append(tr); };
        row("R1", rb8(P.A));
        if (P.opn === "SUB") { row("R2'", rb8(~P.B)); row("+1", "00000001"); }
        else if (!P.unary) row("R2", rb8(P.B));
        row("sonuç", rb8(P.res), "ust vurgu");
        const n = el("p", "not", `${P.opn}: sonuç ${P.res} (işaretli ${rsSgn8(P.res)}). Z = ${P.Z}, C = ${P.C}, N = ${P.N}.`);
        const col = el("div", "ard-col"); col.append(t, n); body.append(col);
      }
    }
  ]);
};

/* ===================== ALIŞTIRMA: PROGRAMI İZLE ===================== */
function rsRandProgram() {
  for (let tries = 0; tries < 50; tries++) {
    const lines = [];
    const R = [rnd(10), 1 + rnd(9), rnd(4), 2 + rnd(8)];
    const dm = new Array(256).fill(0);
    range(4).forEach(a => dm[a] = 1 + rnd(20));
    const n = 4 + rnd(3);
    const brAt = rnd(2) ? 1 + rnd(n - 2) : -1;
    for (let i = 0; i < n; i++) {
      if (i === brAt) { lines.push({ br: pick(["BZ", "BNZ"]) }); continue; }
      const k = pick(["r", "r", "r", "un", "un", "li", "mem"]);
      const d = rnd(4), s = rnd(4);
      if (k === "r") lines.push({ t: `${pick(["ADD", "SUB", "AND", "OR", "XOR", "MOV", "ADD", "SUB"])} R${d}, R${s}` });
      else if (k === "un") lines.push({ t: `${pick(["INC", "DEC", "SHL", "SHR", "DEC"])} R${d}` });
      else if (k === "li") lines.push({ t: `LI ${rnd(16)}` });
      else lines.push({ t: `${pick(["LD", "ST"])} R${d}, (R2)` });
    }
    // dallanma: bir sonraki komutu atlar
    let src = "", addr = 0;
    lines.forEach((l, i) => {
      if (l.br) { l.t = `${l.br} ATLA`; }
      src += (i === brAt + 2 && brAt >= 0 ? "ATLA: " : "") + l.t + "\n";
      addr++;
    });
    if (brAt >= 0 && brAt + 2 >= lines.length) src += "ATLA: ";
    src += "HLT\n";
    const asm = rsAssemble(src);
    if (asm.errs.length) continue;
    const s = rsNew(asm);
    s.R = R.slice();
    // başlangıç bayrakları: Z = 0
    s.dm = dm.slice();
    const st0 = { R: R.slice(), dm: dm.slice() };
    const rows = [];
    while (!s.halted && rows.length < 10) {
      const pc0 = s.pc, dmBefore = s.dm.slice();
      rsInstr(s);
      if (s.halted) break;
      const chg = range(256).filter(a => s.dm[a] !== dmBefore[a]);
      rows.push({ at: pc0, dis: rsDis(asm.pm[pc0], pc0), pc: s.pc, R: s.R.slice(), Z: s.Z, mem: chg.length ? `${chg[0]}=${s.dm[chg[0]]}` : "-" });
    }
    if (rows.length < 3) continue;
    return { asm, st0, rows };
  }
  return null;
}
ARD_TUR["risc-izle"] = host => {
  setupWizard(host, () => {
    const G = rsRandProgram();
    const P = Object.assign(G, { ans: G.rows.map(() => ({})), bad: new Set() });
    P.describe = d => {
      const t = el("table", "ard-t");
      const hr = el("tr"); ["Adr", "Komut"].forEach(x => hr.append(el("th", null, x))); t.append(hr);
      for (let a = 0; a < P.asm.plen; a++) { const tr = el("tr"); tr.append(el("td", "dim", a), el("td", null, rsDis(P.asm.pm[a], a))); t.append(tr); }
      const info = el("p", null, `Başlangıç: R0 = ${P.st0.R[0]}, R1 = ${P.st0.R[1]}, R2 = ${P.st0.R[2]}, R3 = ${P.st0.R[3]}; Z = C = N = 0; DM[0..3] = ${P.st0.dm.slice(0, 4).join(", ")} (diğerleri 0).`);
      d.append(t, info);
    };
    return P;
  }, [
    { name: "Komut komut izle",
      help: () => "Her satır yürütülen bir komuttur (HLT hariç). Komuttan sonraki PC'yi, R0–R3'ü (onluk), Z'yi ve değişen bellek hücresini (ör. 3=17, yoksa -) yazın. Hangi komutun yürütüleceğini PC'den bulun.",
      render(body, P) {
        const t = el("table", "ard-t rs-ex");
        const hr = el("tr"); ["Adım", "PC", "R0", "R1", "R2", "R3", "Z", "Bellek"].forEach(x => hr.append(el("th", null, x))); t.append(hr);
        P.rows.forEach((r, i) => {
          const tr = el("tr");
          tr.append(el("td", "dim", i + 1));
          ["pc", "R0", "R1", "R2", "R3"].forEach(f => { const td = el("td"); const inp = numInput(() => P.ans[i][f], v => P.ans[i][f] = v, 4); inp.dataset.k = i + f; td.append(inp); tr.append(td); });
          const z = el("td"); z.dataset.k = i + "Z"; cycleCell(z, ["0", "1"], () => P.ans[i].Z, v => P.ans[i].Z = v); tr.append(z);
          const mtd = el("td"); const mi = numInput(() => P.ans[i].mem, v => P.ans[i].mem = v, 6); mi.dataset.k = i + "mem"; mtd.append(mi); tr.append(mtd);
          t.append(tr);
        });
        body.append(t);
        P.tbl = t;
      },
      check(P) {
        let w = 0, first = -1;
        P.rows.forEach((r, i) => {
          const a = P.ans[i];
          const mark = (k, ok) => { const e = P.tbl.querySelector(`[data-k="${i + k}"]`); (e.tagName === "TD" ? e : e).classList.toggle("bad", !ok); if (!ok) { w++; if (first < 0) first = i; } };
          mark("pc", rsParseVal(a.pc || "") === r.pc);
          [0, 1, 2, 3].forEach(j => mark("R" + j, rsParseVal(a["R" + j] || "") === r.R[j]));
          mark("Z", a.Z === String(r.Z));
          const m = String(a.mem || "").replace(/\s|\[|\]|DM/gi, "").replace(":", "=");
          mark("mem", r.mem === "-" ? (m === "-" || m === "") && a.mem != null && a.mem !== "" : m === r.mem);
        });
        return w ? { ok: false, msg: `${w} alan yanlış; ilk hata ${first + 1}. adımda. Önceki satırın değerlerinden başlayıp yalnızca o komutun değiştirdiklerini güncelleyin.` } : { ok: true, msg: "Doğru! Programı izlediniz." };
      },
      show(P) { P.rows.forEach((r, i) => { P.ans[i] = { pc: String(r.pc), R0: String(r.R[0]), R1: String(r.R[1]), R2: String(r.R[2]), R3: String(r.R[3]), Z: String(r.Z), mem: r.mem }; }); }
    },
    { name: "Çözüm", final: true,
      help: () => "Yürütülen komutlar ve sonuçları:",
      render(body, P) {
        const t = el("table", "ard-t");
        const hr = el("tr"); ["Adım", "Adr", "Komut", "PC", "R0", "R1", "R2", "R3", "Z", "Bellek"].forEach(x => hr.append(el("th", null, x))); t.append(hr);
        P.rows.forEach((r, i) => { const tr = el("tr"); [i + 1, r.at, r.dis, r.pc, ...r.R, r.Z, r.mem].forEach((v, j) => tr.append(el("td", j === 2 ? "dis" : null, v))); t.append(tr); });
        body.append(t);
      }
    }
  ]);
};

/* ===================== ALIŞTIRMA: AŞAMALAR VE KONTROL SİNYALLERİ ===================== */
ARD_TUR["risc-asama"] = host => {
  const CH = ["R0", "R1", "R2", "R3", "Bayraklar", "Veri belleği", "PC (dallanma)", "OUT"];
  setupWizard(host, () => {
    const q = rsRandInstr(["r", "r", "mem", "mem", "imm", "un", "j", "br", "sys"]);
    const b = q.byte, { op, d, s: r } = rsFields(b);
    const s = rsNew({ pm: [b], plen: 1, dm: new Array(256).fill(0) });
    s.R = [rnd(16), 1 + rnd(30), 4 + rnd(10), rnd(256)];
    s.Z = rnd(2); s.C = rnd(2); s.N = rnd(2);
    const pre = { R: s.R.slice(), Z: s.Z, C: s.C, N: s.N };
    const taken = rsTaken(s, b);
    const sig = rsSignals(b, taken);
    const rtl = [];
    let guard = 0;
    do { const I = rsStage(s); if (!I) break; rtl.push([I.stage, I.rtl]); } while (s.st !== 0 && !s.halted && guard++ < 8);
    const chg = new Set();
    if (rsWritesReg(op, d)) chg.add(op === 8 || op === 9 ? "R0" : op === 15 ? "R" + r : "R" + d);
    if (rsSetsFlags(op)) chg.add("Bayraklar");
    if (op === 7) chg.add("Veri belleği");
    if (rsIsBranch(op) && taken) chg.add("PC (dallanma)");
    if (op === 15 && d === 0) chg.add("OUT");
    const P = { b, op, sig, rtl, chg, pre, ans: {}, pick: new Set() };
    P.describe = dd => dd.append(el("p", null, `Komut: ${rsDis(b)}  ·  ${rb8(b)}  ·  önce R0–R3 = ${pre.R.join(", ")}, Z = ${pre.Z}, C = ${pre.C}, N = ${pre.N}`));
    return P;
  }, [
    { name: "Kontrol sinyalleri",
      help: () => "Her aşama satırında etkin olan kontrol sinyallerini işaretleyin (hücreye tıklayın). Komutun kullanmadığı aşamaların satırları boş kalmalı.",
      render(body, P) {
        const t = el("table", "ard-t rs-ex");
        const hr = el("tr"); hr.append(el("th", null, "Aşama"));
        RS_SIGS.forEach(n => hr.append(el("th", "v", n)));
        t.append(hr);
        ["F", "D", "E", "M", "W"].forEach(x => {
          const tr = el("tr");
          tr.append(el("td", null, RS_STAGE_AD[x]));
          RS_SIGS.forEach(n => {
            const td = el("td", "sig"); const k = x + n; td.dataset.k = k;
            cycleCell(td, ["·", "●"], () => P.ans[k] || "·", v => P.ans[k] = v);
            tr.append(td);
          });
          t.append(tr);
        });
        body.append(t);
        P.tbl = t;
      },
      check(P) {
        let w = 0;
        ["F", "D", "E", "M", "W"].forEach(x => RS_SIGS.forEach(n => {
          const want = !!(P.sig[x] && P.sig[x].includes(n)), got = P.ans[x + n] === "●";
          P.tbl.querySelector(`td[data-k="${x + n}"]`).classList.toggle("bad", want !== got);
          if (want !== got) w++;
        }));
        return w ? { ok: false, msg: `${w} hücre yanlış. Önce komutun hangi aşamaları kullandığını belirleyin (ST'nin geri yazması, OUT'un yürütmesi yok), sonra her aşamada ne yazıldığına bakın.` } : { ok: true, msg: "Doğru!" };
      },
      show(P) { P.ans = {}; ["F", "D", "E", "M", "W"].forEach(x => RS_SIGS.forEach(n => P.ans[x + n] = P.sig[x] && P.sig[x].includes(n) ? "●" : "·")); }
    },
    { name: "Ne değişti?",
      help: () => "Getirme dışında, komutun sonunda kalıcı olarak değişen birimleri seçin (getirmedeki IR ve PC+1 sayılmaz; değeri aynı kalsa bile yazılan birimi seçin).",
      render(body, P) {
        const box = el("div", "rs-opts");
        CH.forEach(c => {
          const bt = el("button", null, c); bt.type = "button";
          bt.setAttribute("aria-pressed", P.pick.has(c) ? "true" : "false");
          bt.addEventListener("click", () => { if (P.pick.has(c)) P.pick.delete(c); else P.pick.add(c); bt.setAttribute("aria-pressed", P.pick.has(c) ? "true" : "false"); bt.classList.remove("bad"); });
          box.append(bt);
        });
        body.append(box);
        P.box = box;
      },
      check(P) {
        let w = 0;
        [...P.box.children].forEach(bt => { const c = bt.textContent, ok = P.pick.has(c) === P.chg.has(c); bt.classList.toggle("bad", !ok); if (!ok) w++; });
        return w ? { ok: false, msg: `${w} seçim yanlış.` } : { ok: true, msg: P.chg.size ? "Doğru!" : "Doğru: bu komut kalıcı bir birimi değiştirmez." };
      },
      show(P) { P.pick = new Set(P.chg); }
    },
    { name: "RTL", final: true,
      help: () => "Aşama aşama yazmaç aktarımları:",
      render(body, P) {
        const t = el("table", "ard-t");
        P.rtl.forEach(([x, r]) => { const tr = el("tr"); tr.append(el("td", null, RS_STAGE_AD[x]), el("td", "dis", r), el("td", "dim", (P.sig[x] || []).join(", "))); t.append(tr); });
        body.append(t);
      }
    }
  ]);
};

/* ===================== BAŞLAT ===================== */
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".rs-sim").forEach(setupRiscSim);
  document.querySelectorAll("table.rs-list[data-program]").forEach(setupRiscList);
  document.querySelectorAll("svg.rs-rf").forEach(drawRiscRF);
  document.querySelectorAll("svg.rs-asm").forEach(drawRiscAsm);
});

