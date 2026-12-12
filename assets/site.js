/* Prashant Singh — site interactions (v11)
   Principles: motion only where it helps; nothing that looks clickable unless it is;
   every interaction works by keyboard and touch; respects prefers-reduced-motion. */
(function () {
  "use strict";
  var d = document, root = d.documentElement, w = window;
  root.classList.add("js");
  var reduce = w.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasIO = "IntersectionObserver" in w;
  if (reduce) root.classList.add("rm");
  function $(q, c) { return (c || d).querySelector(q); }
  function $$(q, c) { return Array.prototype.slice.call((c || d).querySelectorAll(q)); }

  /* ---------- Theme ---------- */
  var tb = $("#theme-btn");
  function syncThemeLabel() {
    if (tb) tb.setAttribute("aria-label", root.getAttribute("data-theme") === "light" ? "Switch to dark theme" : "Switch to light theme");
  }
  syncThemeLabel();
  if (tb) tb.addEventListener("click", function () {
    var n = root.getAttribute("data-theme") === "light" ? "dark" : "light";
    root.setAttribute("data-theme", n); syncThemeLabel();
    try { localStorage.setItem("theme", n); } catch (e) {}
  });

  /* ---------- Mobile menu ---------- */
  var mb = $("#menu-btn"), links = $("#nav-links"), nav = $("#nav");
  function menuOpen() { return links && links.classList.contains("open"); }
  function setMenu(open) {
    if (!links || !mb) return;
    links.classList.toggle("open", open);
    mb.setAttribute("aria-expanded", open ? "true" : "false");
    mb.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }
  if (mb) mb.addEventListener("click", function (e) { e.stopPropagation(); setMenu(!menuOpen()); });
  if (links) links.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  d.addEventListener("click", function (e) { if (menuOpen() && !e.target.closest("#nav")) setMenu(false); });
  d.addEventListener("keydown", function (e) { if (e.key === "Escape" && menuOpen()) { setMenu(false); mb.focus(); } });
  var menuScrollY = 0;
  w.addEventListener("scroll", function () {
    if (menuOpen() && Math.abs(w.scrollY - menuScrollY) > 30) setMenu(false);
    if (!menuOpen()) menuScrollY = w.scrollY;
  }, { passive: true });

  /* ---------- Headings: word reveal ---------- */
  function split(el) {
    var i = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = d.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(d.createTextNode(p)); return; }
            var o = d.createElement("span"); o.className = "w";
            var x = d.createElement("span"); x.textContent = p; x.style.setProperty("--i", i++);
            o.appendChild(x); frag.appendChild(o);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1) walk(n);
      });
    })(el);
    el.classList.add("split");
  }
  if (!reduce) $$(".sec-head h2,.about-h,.contact h2,.wall-title").forEach(split);

  /* ---------- Reveal on scroll (fast, short stagger) ---------- */
  $$(".reveal").forEach(function (el) {
    var sib = Array.prototype.filter.call(el.parentNode.children, function (c) { return c.classList.contains("reveal"); });
    el.style.setProperty("--d", Math.min(sib.indexOf(el), 4) * 60 + "ms");
  });
  function countUp(el) {
    var n = +el.getAttribute("data-count"), suf = el.getAttribute("data-suffix") || "";
    if (reduce || !n) { el.textContent = n + suf; return; }
    var t0 = null, dur = 900;
    (function step(t) {
      if (!t0) t0 = t;
      var k = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(n * e) + suf;
      if (k < 1) requestAnimationFrame(step);
    })(performance.now());
  }
  function show(el) {
    el.classList.add("in");
    $$("[data-count]", el).concat(el.hasAttribute("data-count") ? [el] : []).forEach(function (c) {
      if (!c._done) { c._done = 1; countUp(c); }
    });
  }
  var rv = $$(".reveal");
  if (reduce || !hasIO) rv.forEach(show);
  else {
    // Anything already on screen at load shows immediately, without waiting for an animation.
    var vh0 = w.innerHeight;
    rv.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < vh0 && r.bottom > 0 && w.scrollY > 0) { el.classList.add("instant"); show(el); }
    });
    var ro = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { show(e.target); ro.unobserve(e.target); } });
    }, { threshold: 0.1, rootMargin: "0px 0px -40px 0px" });
    rv.forEach(function (el) { if (!el.classList.contains("in")) ro.observe(el); });
  }
  function revealNow(scope) { $$(".reveal", scope).forEach(function (el) { el.classList.add("instant"); show(el); }); }

  /* ---------- Rotating word in the home headline ---------- */
  var rot = $("#rot");
  if (rot && !reduce && !rot.hasAttribute("data-fx")) {
    var words = (rot.getAttribute("data-words") || "").split("|").filter(Boolean), wi = Math.max(0, words.indexOf(rot.textContent)), txt = rot.textContent, del = false;
    if (words.length > 1) setTimeout(function tick() {
      var wd = words[wi];
      if (!del) { txt = wd.slice(0, txt.length + 1); if (txt === wd) { rot.textContent = txt; del = true; return setTimeout(tick, 2400); } }
      else { txt = wd.slice(0, txt.length - 1); if (txt === "") { del = false; wi = (wi + 1) % words.length; } }
      rot.textContent = txt; setTimeout(tick, del ? 35 : 75);
    }, 2400);
  }

  /* ---------- Logo wall: steady marquee, pausable by hover, focus, tap or button ---------- */
  var rows = $$(".marquee").map(function (m) {
    var t = $(".track", m);
    return { m: m, t: t, orig: t.innerHTML, n: t.children.length, dir: +m.getAttribute("data-dir") || 1, x: 0, unit: 1 };
  });
  function buildRows() {
    rows.forEach(function (r) {
      r.t.innerHTML = r.orig;
      if (reduce) return;
      r.unit = r.t.scrollWidth + 14;
      var copies = Math.max(2, Math.ceil((r.m.offsetWidth * 2) / r.unit) + 1);
      for (var i = 1; i < copies; i++) r.t.insertAdjacentHTML("beforeend", r.orig);
      Array.prototype.slice.call(r.t.children, r.n).forEach(function (li) { li.setAttribute("aria-hidden", "true"); });
    });
  }
  var mq = $("#marquees"), pb = $("#wall-pause"), userPause = false, hoverPause = false, wallVisible = false;
  function setPaused(p) {
    userPause = p;
    if (pb) { pb.setAttribute("aria-pressed", p ? "true" : "false"); pb.textContent = p ? "Play" : "Pause"; }
  }
  if (rows.length) {
    buildRows();
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(buildRows);
    var rz; w.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(buildRows, 200); });
    if (reduce && pb) pb.hidden = true;
    if (pb) pb.addEventListener("click", function () { setPaused(!userPause); });
    if (mq) {
      mq.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") hoverPause = true; });
      mq.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") hoverPause = false; });
      mq.addEventListener("click", function () { if (matchMedia("(hover: none)").matches) setPaused(!userPause); });
      mq.addEventListener("focusin", function () { hoverPause = true; });
      mq.addEventListener("focusout", function () { hoverPause = false; });
      if (hasIO) new IntersectionObserver(function (es) { wallVisible = es[0].isIntersecting; }).observe(mq);
      else wallVisible = true;
    }
    if (!reduce) {
      var speed = 0, last = 0;
      (function loop(t) {
        var dt = last ? Math.min(t - last, 50) : 16; last = t;
        var target = (hoverPause || userPause || d.hidden) ? 0 : 0.035; // px per ms (~35px/s)
        speed += (target - speed) * 0.08;
        if (wallVisible && Math.abs(speed) > 0.0005) rows.forEach(function (r) {
          r.x -= speed * dt * r.dir;
          r.x = ((r.x % r.unit) + r.unit) % r.unit - r.unit;
          r.t.style.transform = "translate3d(" + r.x.toFixed(2) + "px,0,0)";
        });
        requestAnimationFrame(loop);
      })(0);
    }
  }

  /* ---------- Scroll-linked: progress bar, nav border, sticky CTA, process line ---------- */
  var prog = $("#prog"), sc = $("#sticky-cta"), contact = $("#contact"), hero = $("#top"),
      steps = $("#steps"), stepLis = steps ? $$("li", steps) : [];
  function onScroll() {
    var y = w.scrollY, vh = w.innerHeight, max = root.scrollHeight - vh;
    if (prog) prog.style.transform = "scaleX(" + (max > 0 ? y / max : 0) + ")";
    if (nav) nav.classList.toggle("scrolled", y > 8);
    if (sc && hero) {
      var showCta = y > hero.offsetHeight * 0.7 && (!contact || contact.getBoundingClientRect().top > vh * 0.9) && !menuOpen();
      sc.classList.toggle("show", showCta);
      sc.setAttribute("aria-hidden", showCta ? "false" : "true");
      var a = $("a", sc); if (a) a.tabIndex = showCta ? 0 : -1;
    }
    if (steps && !reduce) {
      var r = steps.getBoundingClientRect(), vertical = w.innerWidth <= 980;
      var p = vertical ? (vh * 0.7 - r.top) / r.height : (vh * 0.85 - r.top) / (vh * 0.4);
      p = Math.max(0, Math.min(1, p));
      steps.style.setProperty("--p", p.toFixed(3));
      stepLis.forEach(function (li, i) { li.classList.toggle("on", p > 0 && p >= (stepLis.length > 1 ? i / (stepLis.length - 1) : 0) - 0.001); });
    }
  }
  w.addEventListener("scroll", onScroll, { passive: true });
  w.addEventListener("resize", onScroll);
  onScroll();
  if (reduce) stepLis.forEach(function (li) { li.classList.add("on"); });

  /* Smooth scrolling only for clicks, never for the initial jump to a #hash on load. */
  w.addEventListener("load", function () {
    // Re-align a #hash target after fonts/images settle, instantly, then enable smooth scrolling for clicks.
    if (location.hash.length > 1) {
      var tgt = d.getElementById(location.hash.slice(1));
      if (tgt) { revealNow(tgt); tgt.scrollIntoView({ block: "start", behavior: "instant" }); }
    }
    setTimeout(function () { root.classList.add("smooth"); }, 50);
  });

  /* ---------- Offer buttons: preselect, reveal the form instantly, move focus ---------- */
  var sel = $("#offer-select"), hint = $("#offer-hint");
  function syncHint() { if (sel && hint) hint.hidden = sel.value.indexOf("Free") !== 0; }
  if (sel) sel.addEventListener("change", syncHint);
  $$('a[href="#contact"], a[href$="#contact"]').forEach(function (a) {
    if (a.pathname !== location.pathname && a.getAttribute("href").charAt(0) !== "#") return;
    a.addEventListener("click", function () {
      if (sel && a.hasAttribute("data-offer")) { sel.value = a.getAttribute("data-offer"); syncHint(); }
      if (contact) revealNow(contact);
      var first = contact && $("form input:not([type=hidden]):not([tabindex='-1'])", contact);
      if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, reduce ? 0 : 650);
    });
  });
  syncHint();

  /* ---------- Email: assembled at runtime; then a real mailto link plus copy ---------- */
  var eb = $("#email-btn"), et = $("#email-text");
  if (eb && et) {
    var addr = ["psr.cybersec", "gmail.com"].join("@");
    eb.addEventListener("click", function () {
      var wrap = d.createElement("div"); wrap.className = "email-open";
      var lnk = d.createElement("a"); lnk.href = "mailto:" + addr; lnk.textContent = addr; lnk.className = "email-link";
      var cp = d.createElement("button"); cp.type = "button"; cp.className = "email-copy"; cp.textContent = "Copy";
      cp.addEventListener("click", function () {
        if (!navigator.clipboard) return;
        navigator.clipboard.writeText(addr).then(function () { cp.textContent = "Copied ✓"; setTimeout(function () { cp.textContent = "Copy"; }, 1600); }, function () {});
      });
      var lab = d.createElement("span"); lab.className = "mono"; lab.textContent = "Email";
      wrap.appendChild(lab); wrap.appendChild(lnk); wrap.appendChild(cp);
      eb.replaceWith(wrap); lnk.focus();
    });
  }

  /* ---------- Contact form: submit in place, show success on the page ---------- */
  $$("form[data-ajax]").forEach(function (f) {
    var ok = $(".form-ok", f.parentNode), err = $(".form-err", f), btn = $("button[type=submit]", f);
    f.addEventListener("submit", function (e) {
      if (!f.checkValidity()) return; // browser shows the messages
      if (/YOUR_FORM_ID/.test(f.action)) return; // not configured yet: let the browser handle it
      e.preventDefault();
      btn.disabled = true; var label = btn.textContent; btn.textContent = "Sending…";
      if (err) err.hidden = true;
      fetch(f.action, { method: "POST", body: new FormData(f), headers: { Accept: "application/json" } })
        .then(function (r) { if (!r.ok) throw 0; f.hidden = true; if (ok) { ok.hidden = false; ok.focus(); } })
        .catch(function () { btn.disabled = false; btn.textContent = label; if (err) err.hidden = false; });
    });
  });

  /* ---------- Testimonials: show all ---------- */
  $$("[data-more]").forEach(function (b) {
    var grid = d.getElementById(b.getAttribute("aria-controls"));
    if (!grid) return;
    b.addEventListener("click", function () {
      var open = grid.classList.toggle("expanded");
      b.setAttribute("aria-expanded", open ? "true" : "false");
      b.querySelector("span").textContent = open ? "Show fewer" : b.getAttribute("data-more");
      if (open) revealNow(grid);
    });
  });

  $$(".yr").forEach(function (e) { e.textContent = new Date().getFullYear(); });
})();

/* v16/v18 — step-by-step workflow playback (vertical and horizontal) */
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  [].forEach.call(document.querySelectorAll("[data-flow]"), function (flow) {
    var sec = flow.closest("section") || document;
    var steps = [].slice.call(flow.querySelectorAll(".fstep"));
    var txt = sec.querySelector(".fs-txt"), bar = sec.querySelector(".fs-bar");
    var track = flow.closest(".hflow-track");
    var n = steps.length, timer = null, horiz = flow.classList.contains("hflow");
    function title(i) { return steps[i].querySelector("h3").textContent; }
    function follow(i) {
      if (!track || track.scrollWidth <= track.clientWidth + 2) return;
      var el = steps[i], left = el.offsetLeft - (track.clientWidth - el.offsetWidth) / 2;
      track.scrollTo({ left: Math.max(0, left), behavior: reduce ? "auto" : "smooth" });
    }
    function set(i) {
      steps.forEach(function (s, k) { s.classList.toggle("on", k <= i); s.classList.toggle("cur", k === i && i < n - 1); });
      var fp = i < 0 ? 0 : (horiz ? i / (n - 1) : Math.min(1, (i + 0.5) / (n - 0.5)));
      flow.style.setProperty("--fp", fp.toFixed(3));
      if (bar) bar.style.setProperty("--fp", ((i + 1) / n).toFixed(3));
      if (txt) txt.textContent = i < 0 ? "Ready" : (i < n - 1 ? (horiz ? "Stage " : "Step ") + (i + 1) + " of " + n + " · " + title(i) : (horiz ? "All " + n + " stages done · program running" : "All " + n + " steps done · fix verified"));
      if (i >= 0) follow(i);
    }
    var btn = document.createElement("button");
    btn.type = "button"; btn.className = "fs-replay"; btn.textContent = "Replay"; btn.hidden = true;
    if (txt) txt.parentNode.appendChild(btn);
    function play() {
      clearTimeout(timer); btn.hidden = true;
      flow.classList.add("armed"); flow.classList.remove("done");
      var i = -1; set(-1);
      (function next() {
        i++; set(i);
        if (i < n - 1) timer = setTimeout(next, horiz ? 1500 : 1150);
        else { flow.classList.add("done"); btn.hidden = false; }
      })();
    }
    btn.addEventListener("click", play);
    if (reduce || !("IntersectionObserver" in window)) { set(n - 1); flow.classList.add("done"); return; }
    flow.classList.add("armed"); set(-1);
    var io = new IntersectionObserver(function (es) {
      if (es[0].isIntersecting) { io.disconnect(); setTimeout(play, 250); }
    }, { threshold: 0.3 });
    io.observe(track || flow);
  });
})();
