// shared behaviour for the inner pages: language + theme (same saved choices as the main site)
(function () {
  var d = document.documentElement;
  function lang(l) {
    d.lang = l; d.dir = l === "ar" ? "rtl" : "ltr";
    document.querySelectorAll("[data-ar]").forEach(function (e) {
      if (!e.dataset.en) e.dataset.en = e.innerHTML;
      e.innerHTML = l === "ar" ? e.dataset.ar : e.dataset.en;
    });
    document.querySelectorAll("[data-lsrc]").forEach(function (e) {
      ["src", "poster"].forEach(function (k) { var v = e.getAttribute(k); if (v) e.setAttribute(k, l === "ar" ? v.replace("-en", "-ar") : v.replace("-ar", "-en")); });
    });
    document.querySelectorAll("[data-lhref]").forEach(function (a) { a.setAttribute("href", a.getAttribute("href").replace(/lang=(en|ar)/, "lang=" + l)); });
    var b = document.getElementById("lang"); if (b) b.textContent = l === "ar" ? "EN" : "عربي";
    try { localStorage.setItem("zf-lang", l); } catch (e) {}
  }
  var saved = "en"; try { saved = localStorage.getItem("zf-lang") || "en"; } catch (e) {}
  if (saved === "ar") lang("ar");
  document.getElementById("lang")?.addEventListener("click", function () { lang(d.lang === "ar" ? "en" : "ar"); });
  document.getElementById("theme")?.addEventListener("click", function () {
    var t = d.dataset.theme === "dark" ? "light" : "dark"; d.dataset.theme = t;
    try { localStorage.setItem("zf-theme", t); } catch (e) {}
  });
})();
