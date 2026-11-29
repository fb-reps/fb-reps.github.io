/* Static background motif: a faint stack of offset video-frame outlines in the
   top-right corner, with a dashed query box inside the front frame (a nod to
   finding a target in video). Drawn once; redrawn on resize and theme change.
   It scrolls away with the top of the page and fades out toward the bottom. */
(function () {
  var canvas = document.createElement("canvas");
  canvas.className = "bg-tracks";
  canvas.setAttribute("aria-hidden", "true");
  document.body.insertBefore(canvas, document.body.firstChild);
  var ctx = canvas.getContext("2d");
  if (!ctx) return;

  var W = 0, H = 0;

  function cssColor(name, fallback) {
    var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  }
  function isDark() {
    return (getComputedStyle(document.documentElement).getPropertyValue("color-scheme") || "").indexOf("dark") >= 0;
  }
  function rrect(x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) { ctx.roundRect(x, y, w, h, r); return; }
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function draw() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = document.documentElement.clientWidth; H = Math.max(window.innerHeight, 560);
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = W + "px"; canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    var dark = isDark(), small = W < 700;
    var accent = cssColor("--accent", "#2a5a8f");
    var teal = dark ? "#8fcfc4" : "#3f8f86";
    var k = small ? 0.75 : 1;                        // a bit fainter on phones
    var bw = Math.min(260, W * (small ? 0.42 : 0.3)), bh = bw * 0.6;
    var right = Math.min(80, W * 0.06), x0 = W - bw - right, y0 = small ? 40 : 76;
    var step = small ? 16 : 26, n = 5;

    ctx.lineWidth = 1.2;
    ctx.strokeStyle = accent;
    for (var i = n - 1; i >= 0; i--) {
      ctx.globalAlpha = (0.05 + (n - 1 - i) * 0.03) * k;
      rrect(x0 - i * step, y0 + i * step * 0.77, bw, bh, 10);
      ctx.stroke();
    }
    // dashed query box inside the front frame
    ctx.globalAlpha = 0.16 * k;
    ctx.strokeStyle = teal;
    ctx.setLineDash([5, 4]);
    rrect(x0 + bw * 0.52, y0 + bh * 0.3, bw * 0.24, bh * 0.38, 6);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    // fade out toward the bottom
    ctx.globalCompositeOperation = "destination-in";
    var m = ctx.createLinearGradient(0, 0, 0, H * 0.7);
    m.addColorStop(0, "rgba(0,0,0,1)");
    m.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = m;
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = "source-over";
  }

  var tid = 0;
  function later() { clearTimeout(tid); tid = setTimeout(draw, 60); }
  window.addEventListener("resize", later);
  if (window.matchMedia) {
    var mq = window.matchMedia("(prefers-color-scheme: dark)");
    if (mq.addEventListener) mq.addEventListener("change", later);
  }
  new MutationObserver(later).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  draw();
})();
