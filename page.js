(function(){var t=document.documentElement.dataset.theme;if(t==="dark")document.querySelectorAll('meta[name="theme-color"]').forEach(function(m){m.content="#09090b"})})();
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
    roll();
  }
  // buttons: on hover the label rolls up and a copy rolls in from below
  function roll() {
    document.querySelectorAll(".btn").forEach(function (el) {
      if (el.children.length && !el.querySelector(".rl")) return;
      var t = el.textContent.trim(); if (!t) return;
      var cur = el.querySelector(".rl-i"); if (cur && cur.dataset.t === t) return;
      el.innerHTML = '<span class="rl"><span class="rl-i"></span></span>'; var i = el.querySelector(".rl-i"); i.textContent = t; i.dataset.t = t;
    });
  }
  var saved = "en"; try { saved = localStorage.getItem("zf-lang") || "en"; } catch (e) {}
  if (saved === "ar") lang("ar");
  roll();
  d.classList.remove("prear");
  document.getElementById("lang")?.addEventListener("click", function () { lang(d.lang === "ar" ? "en" : "ar"); });
  document.getElementById("theme")?.addEventListener("click", function () {
    var t = d.dataset.theme === "dark" ? "light" : "dark"; d.dataset.theme = t; document.querySelectorAll('meta[name="theme-color"]').forEach(function (m) { m.content = t === "dark" ? "#09090b" : "#f2f4fa"; });
    try { localStorage.setItem("zf-theme", t); } catch (e) {}
  });
})();

/* 3D arc carousel */
document.querySelectorAll(".arc").forEach(function (arc) {
  var stage = arc.querySelector(".arc-stage"), cards = [].slice.call(arc.querySelectorAll(".arc-card")), n = cards.length;
  var labels = arc.querySelector(".arc-labels"), cap = arc.querySelector(".arc-cap"), cur = 0, dragX = null, dragOff = 0, timer = null;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ar = function () { return document.documentElement.lang === "ar"; };
  cards.forEach(function (c, i) { var b = document.createElement("button"); b.type = "button"; b.addEventListener("click", function () { go(i); }); labels.appendChild(b);
    c.addEventListener("click", function () { if (Math.abs(dragOff) < 6 && i !== cur) go(i); }); });
  function wrap(d) { d = ((d % n) + n) % n; return d > n / 2 ? d - n : d; }
  function render() {
    var w = stage.clientWidth, cw = cards[0].offsetWidth, ch = cards[0].offsetHeight;
    var step = w < 700 ? 40 : 38, R = cw * (w < 700 ? 1.25 : 1.75), side = ar() ? -1 : 1, drag = dragOff / Math.max(1, cw) * step;
    cards.forEach(function (c, i) {
      var d = wrap(i - cur), deg = (d * step - drag * side) * side, a = Math.abs(d);
      c.style.transform = "translate(-50%,-50%) translateZ(" + R + "px) rotateY(" + (-deg) + "deg) translateZ(" + (-R) + "px)";
      c.style.filter = "brightness(" + Math.max(0.35, 1 - a * 0.28) + ") saturate(" + Math.max(0.4, 1 - a * 0.25) + ")";
      c.style.opacity = a > 2.4 ? 0 : 1; c.style.zIndex = String(10 - Math.round(a));
      c.setAttribute("aria-hidden", i === cur ? "false" : "true");
    });
    [].forEach.call(labels.children, function (b, i) { b.textContent = ar() ? cards[i].dataset.labelAr : cards[i].dataset.label; b.setAttribute("aria-current", i === cur ? "true" : "false"); });
    var fc = cards[cur].querySelector("figcaption"); cap.textContent = fc ? fc.textContent : "";
  }
  function go(i) { cur = ((i % n) + n) % n; render(); restart(); }
  function next(dir) { go(cur + dir); }
  arc.querySelectorAll(".arc-btn").forEach(function (b) { b.addEventListener("click", function () { next(+b.dataset.dir); }); });
  arc.addEventListener("keydown", function (e) { if (e.key === "ArrowRight") { next(ar() ? -1 : 1); e.preventDefault(); } if (e.key === "ArrowLeft") { next(ar() ? 1 : -1); e.preventDefault(); } });
  stage.addEventListener("pointerdown", function (e) { dragX = e.clientX; dragOff = 0; stage.classList.add("drag"); stage.setPointerCapture(e.pointerId); stop(); });
  stage.addEventListener("pointermove", function (e) { if (dragX === null) return; dragOff = e.clientX - dragX; render(); });
  function end() { if (dragX === null) return; var cw = cards[0].offsetWidth, k = Math.round(-dragOff / (cw * 0.45)); stage.classList.remove("drag"); dragX = null;
    if (k) { var o = dragOff; dragOff = 0; go(cur + k); dragOff = o; setTimeout(function () { dragOff = 0; }, 0); } else { dragOff = 0; render(); restart(); } }
  stage.addEventListener("pointerup", end); stage.addEventListener("pointercancel", end);
  // gentle auto-play while visible; stops on hover, focus or drag
  var visible = false;
  function stop() { clearInterval(timer); timer = null; }
  function restart() { stop(); if (!reduce && visible && !arc.matches(":hover") && !arc.contains(document.activeElement)) timer = setInterval(function () { next(1); }, 4200); }
  arc.addEventListener("mouseenter", stop); arc.addEventListener("mouseleave", restart); arc.addEventListener("focusin", stop); arc.addEventListener("focusout", restart);
  new IntersectionObserver(function (es) { visible = es[0].isIntersecting; visible ? restart() : stop(); }, { threshold: 0.35 }).observe(arc);
  addEventListener("resize", render);
  new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  render();
});

/* wait for the fonts this page really uses (or 3 s), then clear the skeleton */
window.__fontsIn = !document.fonts ? Promise.resolve() : Promise.race([Promise.all(['700 40px "Aref Ruqaa"', '400 16px "Schibsted Grotesk"', '700 18px "ZPix"', '700 18px "Pixelify Sans"'].map(function (f) { return document.fonts.load(f).catch(function () {}); })), new Promise(function (r) { setTimeout(r, 3000); })]);

/* line reveals for titles and section headings, image reveals for screenshots and photos */
(function () {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  function esc(w) { return w.replace(/[&<>]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]; }); }
  function reveal(el, delay) {
    if (el.dataset.lnDone || !el.offsetParent) return; el.dataset.lnDone = "1";
    var html = el.innerHTML, words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map(function (w) { return '<span class="ln-w">' + esc(w) + "</span>"; }).join(" ");
    var lines = [], top = null;
    [].forEach.call(el.querySelectorAll(".ln-w"), function (w) { var t = w.offsetTop; if (top === null || Math.abs(t - top) > 4) { lines.push([]); top = t; } lines[lines.length - 1].push(w.textContent); });
    el.innerHTML = lines.map(function (l, i) { return '<span class="ln-m"><span class="ln-i" style="transition-delay:' + (delay + i * 90) + 'ms">' + l.join(" ") + "</span></span>"; }).join("");
    el.style.opacity = "";
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add("ln-on"); }); });
    var lang = document.documentElement.lang;
    setTimeout(function () { if (document.documentElement.lang === lang) el.innerHTML = html; el.classList.remove("ln-on"); }, 1300 + delay + lines.length * 90);
  }
  var heads = [].slice.call(document.querySelectorAll("main h1, main .lead, main h2"));
  // headings below the screen wait hidden; the ones already on screen keep their skeleton until fonts arrive
  heads.forEach(function (el) { if (el.offsetParent && el.getBoundingClientRect().top > innerHeight) el.style.opacity = "0"; });
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); reveal(e.target, e.target.matches(".lead") ? 180 : 0); } }); }, { rootMargin: "0px 0px -10% 0px" });
  window.__fontsIn.then(function () {
    var d = document.documentElement, had = d.classList.contains("sk");
    heads.forEach(function (el) { if (el.getBoundingClientRect().top < innerHeight) reveal(el, el.matches(".lead") ? 180 : 0); else io.observe(el); });
    d.classList.add("skdone"); d.classList.remove("sk"); if (had) d.classList.add("skin");
  });
  // a language switch rewrites text: show anything still waiting so nothing stays hidden
  new MutationObserver(function () { heads.forEach(function (el) { if (!el.dataset.lnDone) { el.style.opacity = ""; el.dataset.lnDone = "1"; } }); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  var imgs = document.querySelectorAll("main figure.win, main .media, main article figure, main .shot");
  var io2 = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io2.unobserve(e.target); } }); }, { rootMargin: "0px 0px -8% 0px" });
  [].forEach.call(imgs, function (w) { w.classList.add("rvi"); io2.observe(w); });
})();

/* make sure the skeleton always clears, with or without motion */
window.__fontsIn.then(function () {
  var d = document.documentElement; if (d.classList.contains("skdone")) return;
  var had = d.classList.contains("sk"); d.classList.add("skdone"); d.classList.remove("sk");
  if (had && !matchMedia("(prefers-reduced-motion: reduce)").matches) d.classList.add("skin");
});
