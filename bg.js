/* Faint background motif: a visual query finding its match.
   One soft glow (the query) appears; a thin gradient arc slowly travels to another
   place, where a softer glow of a second hue blooms (the matched occurrence /
   the other view). No hard edges, one event at a time, very low contrast.
   Paused when the tab is hidden; slower still for reduced motion. */
(function () {
  var still = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  var canvas = document.createElement("canvas");
  canvas.className = "bg-tracks";
  canvas.setAttribute("aria-hidden", "true");
  document.body.insertBefore(canvas, document.body.firstChild);
  var ctx = canvas.getContext("2d");
  if (!ctx) return;

  var W = 0, H = 0, dpr = 1, events = [], last = 0, running = true, frame = 0, nextSpawn = 0;
  var c1 = [42, 90, 143], c2 = [63, 143, 134], dark = false;
  var SLOW = still ? 1.6 : 1;
  var LIFE = 16000 * SLOW;               // one calm event at a time

  function hex(v, fb) {
    var m = /^#?([0-9a-f]{6})$/i.exec((v || "").trim());
    if (!m) return fb;
    var n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function readTheme() {
    var cs = getComputedStyle(document.documentElement);
    dark = (cs.getPropertyValue("color-scheme") || "").indexOf("dark") >= 0;
    c1 = hex(cs.getPropertyValue("--accent"), c1);
    c2 = dark ? [143, 207, 196] : [63, 143, 134];
  }
  function rgba(c, a) { return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + Math.max(0, a).toFixed(3) + ")"; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function ease(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }

  function spawn(t) {
    var small = W < 700;
    var q = { x: rnd(0.1, 0.9) * W, y: rnd(0.15, 0.85) * H, r: small ? rnd(50, 70) : rnd(80, 120) };
    var ang = Math.random() * Math.PI * 2, dist = rnd(0.25, 0.42) * Math.max(W, H);
    var m = {
      x: Math.min(W - 30, Math.max(30, q.x + Math.cos(ang) * dist)),
      y: Math.min(H - 30, Math.max(30, q.y + Math.sin(ang) * dist)),
      r: q.r * rnd(0.8, 1.05),
      delay: 2500 * SLOW,
      bend: rnd(-0.25, 0.25)
    };
    events.push({ q: q, m: m, t0: t });
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = W + "px"; canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function glow(x, y, r, c, a) {
    if (a <= 0.002) return;
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(c, a));
    g.addColorStop(0.45, rgba(c, a * 0.45));
    g.addColorStop(1, rgba(c, 0));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }

  function bez(a, m, b, u) { var v = 1 - u; return v * v * a + 2 * v * u * m + u * u * b; }

  function draw(ts) {
    ctx.clearRect(0, 0, W, H);
    var G = dark ? 0.08 : 0.055;          // glow strength at centre
    var A = dark ? 0.15 : 0.1;            // arc strength

    for (var e = events.length - 1; e >= 0; e--) {
      var ev = events[e], age = ts - ev.t0, m = ev.m;
      if (age > LIFE) { events.splice(e, 1); continue; }
      var fade = ease(age / (2500 * SLOW)) * ease((LIFE - age) / (3500 * SLOW));
      glow(ev.q.x, ev.q.y, ev.q.r, c1, G * fade);

      var p = ease((age - m.delay) / (4000 * SLOW));
      if (p <= 0) continue;
      var mx = (ev.q.x + m.x) / 2 - (m.y - ev.q.y) * m.bend;
      var my = (ev.q.y + m.y) / 2 + (m.x - ev.q.x) * m.bend;
      var grad = ctx.createLinearGradient(ev.q.x, ev.q.y, m.x, m.y);
      grad.addColorStop(0, rgba(c1, A * fade));
      grad.addColorStop(1, rgba(c2, A * fade));
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ev.q.x, ev.q.y);
      var N = 48, end = Math.ceil(N * p);
      for (var k = 1; k <= end; k++) {
        var u = Math.min(k / N, p);
        ctx.lineTo(bez(ev.q.x, mx, m.x, u), bez(ev.q.y, my, m.y, u));
      }
      ctx.stroke();

      var bloom = ease((age - m.delay - 3200 * SLOW) / (2500 * SLOW)) * fade;
      glow(m.x, m.y, m.r, c2, G * bloom);
    }
  }

  function step(ts) {
    if (!running) return;
    requestAnimationFrame(step);
    if (ts - last < 50) return;          // ~20 fps is enough for slow motion
    last = ts;
    if (frame++ % 40 === 0) readTheme();
    if (ts >= nextSpawn && events.length < 1) { spawn(ts); nextSpawn = ts + LIFE + rnd(1500, 3000); }
    draw(ts);
  }

  document.addEventListener("visibilitychange", function () {
    running = !document.hidden;
    if (running) { last = 0; requestAnimationFrame(step); }
  });
  window.addEventListener("resize", resize);
  readTheme(); resize();
  requestAnimationFrame(function (ts) { nextSpawn = ts + 300; step(ts); });
})();
