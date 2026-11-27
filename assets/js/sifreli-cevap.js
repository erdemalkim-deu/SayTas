/* =====================================================================
   DERS ORTAK TEMELİ — şifreli cevap ve hoca kilidi (yalnız yayın sürümünde)
   Asıl dosya: ~/.claude/ders-tasarim/yayin/sifreli-cevap.js
   Derslerdeki kopyaları uygula.py yazar; kopyada değişiklik yapmayın.
   (Derste .araclar/yayin-ek/ altında durur; yayinla.py yayına ekler.)

   Yöntem (Python tarafıyla birebir aynı):
     norm(x)      küçük harf (Türkçe), boşluklar silinir, ondalık virgül → nokta
     anahtar      PBKDF2-HMAC-SHA256(parçalar "␟" ile birleşik, tuz, YINELEME) → 64 bayt (32 şifre + 32 doğrulama)
     şifre        SHA-256(anahtar_şifre ‖ sayaç) akışıyla XOR
     etiket       HMAC-SHA256(anahtar_doğrulama, şifreli) ilk 16 bayt
     parça denetimi  PBKDF2(norm(parça), tuz ‖ sıra, PARCA_YINELEME) ilk 8 bayt (hangi parçanın yanlış olduğunu söylemek için)
   Doğru cevap girilmeden açıklama çözülemez; sayfa kaynağında cevap düz metin olarak yoktur.

   Hoca kilidi (data-hoca):
     KH           PBKDF2-HMAC-SHA256(parola, ders tuzu, i) → 32 bayt  (<meta name="hoca-anahtar" content='{"s","i","d"}'>)
     doğrulama    HMAC(KH, "ders-hoca-dogrulama") ilk 16 bayt = d
     kutu         kŞ = HMAC(KH, b‖01), kM = HMAC(KH, b‖02); içerik = akış(kŞ) XOR c; etiket = HMAC(kM, c) ilk 16 bayt
   Açma: hoca sayfayı adresin sonuna ?code=PAROLA ekleyerek açar (kod adres çubuğundan silinir). Kod yoksa ya da
   yanlışsa hoca içeriği hiç görünmez: <section data-hoca> slaytları desteden çıkarılır, öteki kutular gizlenir.
   Soru başına parola kutusu yoktur. Kod dersin ana sayfasına da verilebilir (yayinla.py meta etiketini
   her sayfaya koyar); anahtar sessionStorage'a yazılır ve o sekmede açılan bütün sunumlar açık gelir. KH sekme kapanana kadar sessionStorage'da tutulur (aynı dersin bütün
   sayfaları açılır); "Kilitle" düğmesi siler.
   Tarayıcının Web Crypto'su HTTPS gerektirdiği için SHA-256, HMAC ve PBKDF2 burada saf JavaScript'tir.
   Açılan içerik window.dersIsle(öğe) ile sayfanın geri kalanı gibi işlenir. Deste "new Reveal(...)" ile
   kuruluyorsa ders bu örneği window.dersReveal'e koyar (slayt çıkarılınca/açılınca deste yenilensin diye).
   ===================================================================== */

(function () {
  "use strict";
  /* ---------- SHA-256 ---------- */
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);
  function sha256(veri) {
    const n = veri.length, toplam = ((n + 9 + 63) >> 6) << 6, m = new Uint8Array(toplam);
    m.set(veri); m[n] = 0x80;
    const bit = n * 8, dv = new DataView(m.buffer);
    dv.setUint32(toplam - 4, bit >>> 0); dv.setUint32(toplam - 8, Math.floor(bit / 0x100000000));
    const H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
    const W = new Uint32Array(64);
    for (let o = 0; o < toplam; o += 64) {
      for (let i = 0; i < 16; i++) W[i] = dv.getUint32(o + i * 4);
      for (let i = 16; i < 64; i++) {
        const a = W[i - 15], b = W[i - 2];
        const s0 = ((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3);
        const s1 = ((b >>> 17) | (b << 15)) ^ ((b >>> 19) | (b << 13)) ^ (b >>> 10);
        W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        const t1 = (h + S1 + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0;
        const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        const t2 = (S0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] += a; H[1] += b; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h;
    }
    const out = new Uint8Array(32), ov = new DataView(out.buffer);
    for (let i = 0; i < 8; i++) ov.setUint32(i * 4, H[i]);
    return out;
  }
  const birlestir = (...p) => { const t = p.reduce((s, x) => s + x.length, 0), o = new Uint8Array(t); let k = 0; p.forEach(x => { o.set(x, k); k += x.length; }); return o; };
  function hmac(anahtar, veri) {
    if (anahtar.length > 64) anahtar = sha256(anahtar);
    const ip = new Uint8Array(64), op = new Uint8Array(64);
    for (let i = 0; i < 64; i++) { const b = anahtar[i] || 0; ip[i] = b ^ 0x36; op[i] = b ^ 0x5c; }
    return sha256(birlestir(op, sha256(birlestir(ip, veri))));
  }
  function pbkdf2(parola, tuz, yineleme, uzunluk) {
    const out = new Uint8Array(uzunluk);
    for (let blok = 1, k = 0; k < uzunluk; blok++) {
      let u = hmac(parola, birlestir(tuz, new Uint8Array([blok >>> 24, (blok >>> 16) & 255, (blok >>> 8) & 255, blok & 255])));
      const t = u.slice();
      for (let i = 1; i < yineleme; i++) { u = hmac(parola, u); for (let j = 0; j < 32; j++) t[j] ^= u[j]; }
      out.set(t.subarray(0, Math.min(32, uzunluk - k)), k); k += 32;
    }
    return out;
  }
  const kod = new TextEncoder(), coz = new TextDecoder();
  const hex = b => [...b].map(x => x.toString(16).padStart(2, "0")).join("");
  const ikili = h => new Uint8Array(h.match(/../g).map(x => parseInt(x, 16)));
  const norm = s => String(s).normalize("NFC").toLocaleLowerCase("tr").replace(/\s+/g, "").replace(/,/g, ".");

  function akis(anahtar, veri) {
    const out = new Uint8Array(veri.length);
    for (let i = 0, sayac = 0; i < veri.length; sayac++) {
      const blok = sha256(birlestir(anahtar, new Uint8Array([sayac >>> 24, (sayac >>> 16) & 255, (sayac >>> 8) & 255, sayac & 255])));
      for (let j = 0; j < 32 && i < veri.length; j++, i++) out[i] = veri[i] ^ blok[j];
    }
    return out;
  }
  // Doğruysa açıklama HTML'i, değilse null
  function ac(kayit, parcalar) {
    const tuz = ikili(kayit.s);
    const parola = kod.encode(parcalar.map(norm).join("␟"));
    const k = pbkdf2(parola, tuz, kayit.i, 64);
    const sifreli = ikili(kayit.c);
    if (hex(hmac(k.subarray(32), sifreli).subarray(0, 16)) !== kayit.t) return null;
    return coz.decode(akis(k.subarray(0, 32), sifreli));
  }
  const parcaDogru = (kayit, i, deger) => hex(pbkdf2(kod.encode(norm(deger)), birlestir(ikili(kayit.s), new Uint8Array([i])), kayit.pi, 8)) === kayit.p[i].v;

  /* Açılan içerik sayfanın geri kalanıyla AYNI biçimde işlenir: dersin ders.js'i window.dersIsle(öğe)
     sağlıyorsa o kullanılır (matematik, kod editörleri, dersin bileşenleri); yoksa ortak matematik yazımı. */
  const ORTAK_MATEMATIK = [{ left: "$$", right: "$$", display: true }, { left: "\\[", right: "\\]", display: true },
                           { left: "\\(", right: "\\)", display: false }, { left: "$", right: "$", display: false }];
  function isle(oge) {
    if (typeof window.dersIsle === "function") { window.dersIsle(oge); return; }
    if (window.renderMathInElement) renderMathInElement(oge, { delimiters: ORTAK_MATEMATIK, throwOnError: false });
  }

  /* ---------- Bileşen ---------- */
  function kur(kutu) {
    const kayit = JSON.parse(kutu.dataset.kayit);
    const girdiler = [...kutu.querySelectorAll("input.sf-girdi")];
    const dugme = kutu.querySelector(".sf-dugme"), mesaj = kutu.querySelector(".sf-mesaj"), cozum = kutu.querySelector(".sf-cozum");
    const dene = () => {
      const degerler = girdiler.map(g => g.value);
      if (degerler.some(v => !v.trim())) { mesaj.textContent = "Bütün kutuları doldurun."; mesaj.className = "sf-mesaj err"; return; }
      mesaj.textContent = "Denetleniyor…"; mesaj.className = "sf-mesaj"; dugme.disabled = true;
      setTimeout(() => { dugme.disabled = false; denetle(degerler); }, 20);   // yazı ekrana çıksın, sonra hesapla
    };
    const denetle = degerler => {
      const sonuc = ac(kayit, degerler);
      girdiler.forEach((g, i) => { const ok = parcaDogru(kayit, i, g.value); g.classList.toggle("bad", !ok); g.classList.toggle("okc", ok); });
      if (sonuc == null) {
        const yanlis = girdiler.filter(g => g.classList.contains("bad")).length;
        mesaj.textContent = girdiler.length > 1 ? `${yanlis} cevap yanlış (kırmızı). Tekrar deneyin.` : "Yanlış. Tekrar deneyin.";
        mesaj.className = "sf-mesaj err";
        return;
      }
      mesaj.textContent = "Doğru!"; mesaj.className = "sf-mesaj ok";
      cozum.innerHTML = sonuc; cozum.hidden = false;
      girdiler.forEach(g => { g.readOnly = true; });
      dugme.disabled = true;
      isle(cozum);
    };
    dugme.addEventListener("click", dene);
    girdiler.forEach(g => g.addEventListener("keydown", e => { e.stopPropagation(); if (e.key === "Enter") { e.preventDefault(); dene(); } }));
    kutu.addEventListener("keydown", e => { if (e.target.closest("button")) e.stopPropagation(); });
  }

  /* ---------- Hoca kilidi ---------- */
  async function pbkdf2Hizli(parola, tuz, yineleme) {
    if (window.crypto && crypto.subtle) {
      try {
        const k = await crypto.subtle.importKey("raw", parola, "PBKDF2", false, ["deriveBits"]);
        return new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: tuz, iterations: yineleme }, k, 256));
      } catch (e) { /* saf JS'e düş */ }
    }
    return pbkdf2(parola, tuz, yineleme, 32);
  }
  const hocaMetaEl = document.querySelector('meta[name="hoca-anahtar"]');
  const hocaMeta = hocaMetaEl ? JSON.parse(hocaMetaEl.content) : null;
  const hocaSakla = hocaMeta ? "ders:hoca:" + hocaMeta.s : "";
  const hocaDogrula = kh => hex(hmac(kh, kod.encode("ders-hoca-dogrulama")).subarray(0, 16)) === hocaMeta.d;
  function hocaAc(kh, kutu) {
    const k = JSON.parse(kutu.dataset.hocaKayit), b = ikili(k.b), c = ikili(k.c);
    const kM = hmac(kh, birlestir(b, new Uint8Array([2])));
    if (hex(hmac(kM, c).subarray(0, 16)) !== k.t) return false;
    const icerik = coz.decode(akis(hmac(kh, birlestir(b, new Uint8Array([1]))), c));
    const yer = document.createElement("div");
    yer.className = "hoca-acik";
    yer.innerHTML = icerik;
    kutu.replaceChildren(yer);
    kutu.classList.add("acildi");
    isle(yer);
    return true;
  }
  function hocaHepsi(kh) {
    document.querySelectorAll(".hoca-kilit[data-hoca-kayit]:not(.acildi)").forEach(k => hocaAc(kh, k));
    revealYenile();
    const kilitle = document.querySelector(".hoca-kilitle");
    if (kilitle) kilitle.hidden = false;
  }
  /* Kilitliyken hoca içeriği hiç görünmez: <section data-hoca> slaytları desteden çıkarılır, diğer kutular gizlenir.
     Hoca sunumu adresin sonuna ?code=PAROLA ekleyerek açar; kod adres çubuğundan hemen silinir ve anahtar
     sekme kapanana kadar sessionStorage'da tutulur (aynı dersin öteki sayfaları da açık gelir). */
  /* Deste örneği: ders kendi örneğini (new Reveal(...)) window.dersReveal'e koyar; yoksa genel Reveal. */
  function revealYenile() {
    const R = window.dersReveal || window.Reveal;
    if (!R || !R.sync) return;
    const yap = () => {
      R.sync(); R.layout();
      const s = R.getIndices ? R.getIndices() : null;          // geçerli slayt silindiyse en yakın slayta git
      if (s && R.getTotalSlides && s.h >= R.getTotalSlides()) R.slide(R.getTotalSlides() - 1);
      else if (s) R.slide(s.h, s.v);
    };
    if (R.isReady && R.isReady()) yap(); else if (R.on) R.on("ready", yap);
  }
  function hocaGizle() {
    document.querySelectorAll(".hoca-kilit[data-hoca-kayit]:not(.acildi)").forEach(k => {
      const slayt = k.classList.contains("hoca-slayt") ? k.closest("section") : null;
      if (slayt) slayt.remove(); else k.remove();
    });
    revealYenile();
  }
  function duyuru(metin, tur) {
    const d = document.createElement("div");
    d.className = "hoca-duyuru" + (tur === "ok" ? " ok" : ""); d.setAttribute("role", "status"); d.textContent = metin;
    document.body.append(d);
    setTimeout(() => d.remove(), 4000);
  }
  async function hocaBaslat() {
    const kutular = document.querySelectorAll(".hoca-kilit[data-hoca-kayit]");
    if (!hocaMeta) return;                    // ana sayfa gibi hoca içeriği olmayan sayfalar da ?code= alır
    let verilen = null;
    try {
      const adres = new URL(location.href);
      verilen = adres.searchParams.get("code");
      if (verilen !== null) {
        adres.searchParams.delete("code");
        history.replaceState(history.state, "", adres.pathname + adres.search + adres.hash);
      }
    } catch (e) { /* yok say */ }
    let kh = null;
    try { const sakli = sessionStorage.getItem(hocaSakla); if (sakli && hocaDogrula(ikili(sakli))) kh = ikili(sakli); } catch (e) { /* yok say */ }
    if (!kh && verilen) {
      const aday = await pbkdf2Hizli(kod.encode(verilen.trim().normalize("NFC")), ikili(hocaMeta.s), hocaMeta.i);
      if (hocaDogrula(aday)) {
        kh = aday;
        try { sessionStorage.setItem(hocaSakla, hex(kh)); } catch (e) { /* yok say */ }
      } else duyuru("Kod yanlış: çözümler kapalı.");
    }
    if (!kh) { if (kutular.length) hocaGizle(); return; }
    const kilitle = document.createElement("button");
    kilitle.type = "button"; kilitle.className = "hoca-kilitle"; kilitle.textContent = "🔒 Kilitle"; kilitle.hidden = true;
    kilitle.title = "Hoca çözümlerini yeniden kilitle (bu sekmede)";
    kilitle.addEventListener("click", () => { try { sessionStorage.removeItem(hocaSakla); } catch (e) { } location.reload(); });
    document.body.append(kilitle);
    if (kutular.length) hocaHepsi(kh);
    else { kilitle.hidden = false; if (verilen) duyuru("Çözümler bu sekmede açık.", "ok"); }
  }
  const stil = document.createElement("style");
  stil.textContent = `
    .sifreli { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0.35em 0.6em; margin: 0.25em 0 0.15em; font-size: 0.92em; }
    .sifreli label { display: inline-flex; align-items: center; gap: 0.3em; color: var(--muted); }
    .sifreli input.sf-girdi { font: 600 0.95em "Source Code Pro", Consolas, monospace; width: 8.5em; padding: 0.15em 0.4em;
      border: 2px solid var(--ink); border-radius: 4px; background: var(--panel); color: var(--ink); }
    .sifreli input.sf-girdi.bad { border-color: var(--err); background: var(--err-bg, #fde8e6); }
    .sifreli input.sf-girdi.okc { border-color: var(--ok); background: var(--ok-bg, #e3f4ea); }
    .reveal .sifreli button.sf-dugme { font: 600 0.8em "Source Sans 3", system-ui, sans-serif; border: 2px solid var(--accent); background: var(--accent);
      color: var(--accent-ink, #fff); border-radius: 6px; padding: 0.25em 0.8em; cursor: pointer; }
    .reveal .sifreli button.sf-dugme:disabled { opacity: 0.5; cursor: default; }
    .sifreli .sf-mesaj { font-size: 0.85em; font-weight: 600; }
    .sifreli .sf-mesaj.err { color: var(--err); } .sifreli .sf-mesaj.ok { color: var(--ok); }
    .sifreli .sf-cozum { flex-basis: 100%; color: var(--ok); }
    .hoca-kilit:not(.acildi) { display: none; }
    .hoca-duyuru { position: fixed; left: 50%; top: 12px; transform: translateX(-50%); z-index: 50; font: 600 14px system-ui, sans-serif;
      background: var(--panel, #fff); color: var(--err, #b3261e); border: 2px solid var(--err, #b3261e); border-radius: 6px; padding: 6px 12px; }
    .hoca-duyuru.ok { color: var(--ok, #157f5c); border-color: var(--ok, #157f5c); }
    .hoca-kilitle { position: fixed; right: 8px; top: 8px; z-index: 40; font: 600 12px system-ui, sans-serif; opacity: 0.6;
      border: 1px solid var(--rule); background: var(--panel); color: var(--ink); border-radius: 5px; padding: 3px 8px; cursor: pointer; }
    .hoca-kilitle:hover { opacity: 1; }`;
  document.head.append(stil);
  const baslat = () => { document.querySelectorAll(".sifreli[data-kayit]").forEach(kur); hocaBaslat(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", baslat); else baslat();
})();
