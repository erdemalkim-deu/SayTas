/* =====================================================================
   DERS ORTAK TEMELİ — yüksek kontrast modu (K tuşu)
   Asıl dosya: ~/.claude/ders-tasarim/ortak.js
   Derslerdeki kopyaları uygula.py yazar; kopyada değişiklik yapmayın.
   Seçim tarayıcıda hatırlanır. window.dersKontrast() ile de değiştirilir.
   ===================================================================== */
(function () {
  var ANAHTAR = "ders:kontrast";
  var kok = document.documentElement;
  var eskiTema = kok.getAttribute("data-theme");

  function oku() { try { return localStorage.getItem(ANAHTAR) === "1"; } catch (e) { return false; } }
  function yaz(acik) {
    try { if (acik) localStorage.setItem(ANAHTAR, "1"); else localStorage.removeItem(ANAHTAR); } catch (e) { /* yok say */ }
  }

  function uygula(acik) {
    kok.classList.toggle("yuksek-kontrast", acik);
    // Koyu işletim sistemi temasında da önce açık tema çizilsin, sonra çevrilsin
    if (acik) kok.setAttribute("data-theme", "light");
    else if (eskiTema === null) kok.removeAttribute("data-theme");
    else kok.setAttribute("data-theme", eskiTema);
    yaz(acik);
  }
  function degistir() { uygula(!kok.classList.contains("yuksek-kontrast")); }
  window.dersKontrast = degistir;

  // K: reveal.js'in K (yukarı) tuşundan önce yakala; yazı alanlarında devre dışı
  var YAZI_ALANI = "input, textarea, select, [contenteditable]:not([contenteditable=\"false\"]), .CodeMirror, .cm-editor";
  window.addEventListener("keydown", function (e) {
    if (e.key !== "k" && e.key !== "K") return;
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    var h = e.target;
    if (h && h.closest && h.closest(YAZI_ALANI)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    degistir();
  }, true);

  uygula(oku());
})();

