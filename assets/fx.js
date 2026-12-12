/* Home page delight layer: network canvas, decrypt headline, living path cards, easter eggs.
   Loaded only on the home page. Everything degrades to static under prefers-reduced-motion. */
(function () {
  "use strict";
  var d = document, w = window, root = d.documentElement;
  var reduce = w.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePtr = w.matchMedia("(hover: hover) and (pointer: fine)").matches;
  function $(q, c) { return (c || d).querySelector(q); }
  function $$(q, c) { return Array.prototype.slice.call((c || d).querySelectorAll(q)); }
  function cssVar(n) { return getComputedStyle(root).getPropertyValue(n).trim(); }

  /* ---------------- 1. Network canvas in the hero ---------------- */
  var cv = $("#net"), hero = cv && cv.closest(".hero");
  if (cv && hero && cv.getContext) {
    var ctx = cv.getContext("2d"), dpr = Math.min(w.devicePixelRatio || 1, 2);
    var W = 0, H = 0, nodes = [], mouse = { x: -9999, y: -9999, on: false }, visible = true, pulse = 0;
    function hexToRgb(h) {
      h = h.replace("#", ""); if (h.length === 3) h = h.split("").map(function (c) { return c + c; }).join("");
      var n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    var acc = [255, 181, 71];
    function readColour() { try { acc = hexToRgb(cssVar("--accent") || "#ffb547"); } catch (e) {} }
    function size() {
      var r = hero.getBoundingClientRect();
      W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv.style.width = W + "px"; cv.style.height = H + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = Math.max(28, Math.min(90, Math.round(W * H / 15000)));
      nodes = [];
      for (var i = 0; i < count; i++) nodes.push({
        x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25,
        r: Math.random() * 1.6 + 0.8, hot: 0
      });
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      var link = Math.min(150, W / 8), a = acc, i, j, n, m, dx, dy, dist;
      pulse = (pulse + 1.2) % (W + 400);
      for (i = 0; i < nodes.length; i++) {
        n = nodes[i];
        if (!reduce) {
          n.x += n.vx; n.y += n.vy;
          if (n.x < 0 || n.x > W) n.vx *= -1;
          if (n.y < 0 || n.y > H) n.vy *= -1;
        }
        // scan sweep lights up nodes as it passes
        if (Math.abs(n.x - (pulse - 200)) < 30) n.hot = 1;
        n.hot *= 0.97;
        if (mouse.on) {
          dx = mouse.x - n.x; dy = mouse.y - n.y; dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 170) {
            n.hot = Math.max(n.hot, 1 - dist / 170);
            ctx.strokeStyle = "rgba(" + a[0] + "," + a[1] + "," + a[2] + "," + (0.5 * (1 - dist / 170)) + ")";
            ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
          }
        }
        for (j = i + 1; j < nodes.length; j++) {
          m = nodes[j]; dx = n.x - m.x; dy = n.y - m.y; dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < link) {
            ctx.strokeStyle = "rgba(" + a[0] + "," + a[1] + "," + a[2] + "," + (0.13 * (1 - dist / link) + 0.25 * Math.max(n.hot, m.hot) * (1 - dist / link)) + ")";
            ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(m.x, m.y); ctx.stroke();
          }
        }
      }
      for (i = 0; i < nodes.length; i++) {
        n = nodes[i];
        ctx.fillStyle = "rgba(" + a[0] + "," + a[1] + "," + a[2] + "," + (0.35 + 0.65 * n.hot) + ")";
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r + n.hot * 1.8, 0, Math.PI * 2); ctx.fill();
        if (n.hot > 0.4) {
          ctx.strokeStyle = "rgba(" + a[0] + "," + a[1] + "," + a[2] + "," + (n.hot * 0.35) + ")";
          ctx.beginPath(); ctx.arc(n.x, n.y, n.r + 6 + (1 - n.hot) * 10, 0, Math.PI * 2); ctx.stroke();
        }
      }
    }
    function loop() { if (visible && !d.hidden) draw(); if (!reduce) requestAnimationFrame(loop); }
    readColour(); size(); draw(); if (!reduce) requestAnimationFrame(loop);
    var rzT; w.addEventListener("resize", function () { clearTimeout(rzT); rzT = setTimeout(function () { size(); draw(); }, 150); });
    if ("IntersectionObserver" in w) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(hero);
    if (finePtr) {
      hero.addEventListener("pointermove", function (e) { var r = hero.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.on = true; });
      hero.addEventListener("pointerleave", function () { mouse.on = false; });
    }
    new MutationObserver(function () { readColour(); if (reduce) draw(); }).observe(root, { attributes: true, attributeFilter: ["data-theme", "class"] });
  }

  /* ---------------- 3. Living path cards: cursor glow ---------------- */
  if (finePtr && !reduce) {
    $$(".path").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
        card.style.setProperty("--gx", x + "px"); card.style.setProperty("--gy", y + "px");
      });
    });
  }

  /* ---------------- 4. Easter eggs ---------------- */
  // A note for the people who open DevTools on a security consultant's site.
  try {
    console.log("%c  PS  %c Looking at the source? Good instinct.", "background:#ffb547;color:#141109;font-weight:700;border-radius:4px;padding:2px 0", "color:inherit;font-weight:600");
    console.log("%cFound something interesting? Email me via the contact form.\nWant a second pair of eyes on your own app? → /pentest/\n\nPsst: try the Konami code.", "color:#a3a3a8");
  } catch (e) {}

  var toast;
  function say(msg) {
    if (!toast) { toast = d.createElement("div"); toast.className = "toast"; toast.setAttribute("role", "status"); d.body.appendChild(toast); }
    toast.textContent = msg; toast.classList.add("on");
    clearTimeout(toast._t); toast._t = setTimeout(function () { toast.classList.remove("on"); }, 3200);
  }
  var prevTheme = null;
  function setHacker(on) {
    // Hacker mode is always dark (green on light fails contrast); restore the visitor's theme on exit.
    if (on && !root.classList.contains("hacker")) { prevTheme = root.getAttribute("data-theme"); root.setAttribute("data-theme", "dark"); }
    else if (!on && root.classList.contains("hacker") && prevTheme) root.setAttribute("data-theme", prevTheme);
    root.classList.toggle("hacker", on);
    say(on ? "> hacker mode: ON  (press Esc to exit)" : "> hacker mode: OFF");
  }
  var seq = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"], pos = 0, typed = "";
  d.addEventListener("keydown", function (e) {
    var t = e.target; if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    pos = (k === seq[pos]) ? pos + 1 : (k === seq[0] ? 1 : 0);
    if (pos === seq.length) { pos = 0; setHacker(!root.classList.contains("hacker")); }
    if (k.length === 1) { typed = (typed + k).slice(-4); if (typed === "hack") { typed = ""; setHacker(!root.classList.contains("hacker")); } }
    if (e.key === "Escape" && root.classList.contains("hacker")) setHacker(false);
  });
})();
