// Draws an imagined forest seen from above: tree crowns, a stream, beat boundaries and one
// cleared patch being watched. It is an illustration, not a real place or real data.
// The hero and the before and after pictures are all drawn by paintForest.
(() => {
  const canvas = document.getElementById("canopy");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  // w, h, dpr, patch and stream describe the picture being drawn; useScene switches between them.
  let base, hero, w, h, dpr, patch, stream, frame = 0, seen = true;
  const useScene = (s) => ({ w, h, dpr, patch, stream } = s);

  const hash = (x, y) => {
    let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const noise = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), s = (t) => t * t * (3 - 2 * t);
    const u = s(x - i), v = s(y - j);
    const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
    return a + (b - a) * u + (c - a + (a - b - c + d) * u) * v;
  };
  const fbm = (x, y) => noise(x, y) * 0.6 + noise(x * 2.3 + 9, y * 2.3 + 4) * 0.28 + noise(x * 5 + 2, y * 5 + 7) * 0.12;

  const streamX = (y) => w * stream + Math.sin(y / 120) * 46 + Math.sin(y / 47 + 2) * 15 + y * 0.12;
  // The patch's edge: a rough outline around its centre.
  const edge = (a) => patch.r * (0.82 + 0.2 * Math.sin(a * 2 + 1) + 0.12 * Math.sin(a * 5) + 0.06 * Math.sin(a * 9 + 2));
  const outline = (c, grow) => {
    c.beginPath();
    for (let i = 0; i <= 72; i++) {
      const a = (i / 72) * Math.PI * 2, r = edge(a) + grow;
      c.lineTo(patch.x + Math.cos(a) * r, patch.y + Math.sin(a) * r);
    }
    c.closePath();
  };

  function paintForest(target, cleared) {
    target.width = Math.round(w * dpr); target.height = Math.round(h * dpr);
    const c = target.getContext("2d");
    c.scale(dpr, dpr);
    c.fillStyle = "#1b3022"; c.fillRect(0, 0, w, h);
    c.lineWidth = 15; c.strokeStyle = "#8d8463"; c.beginPath();
    for (let y = -10; y <= h + 10; y += 8) c.lineTo(streamX(y), y);
    c.stroke(); c.lineWidth = 7; c.strokeStyle = "#3c6a70"; c.stroke();
    if (cleared) { outline(c, 4); c.fillStyle = "#a58a5f"; c.fill(); }

    const step = 8.5;
    for (let j = -1; j * step < h + step; j++) for (let i = -1; i * step < w + step; i++) {
      const x = (i + hash(i, j)) * step, y = (j + hash(i + 91, j + 17)) * step;
      const k = hash(i + 7, j + 53);
      const dx = x - patch.x, dy = y - patch.y;
      if (cleared && Math.hypot(dx, dy) < edge(Math.atan2(dy, dx)) + 3 && k > 0.035) continue;
      if (Math.abs(x - streamX(y)) < 9 + k * 5) continue;
      const n = fbm(x / 170, y / 170);
      if (n < 0.33 && k > n * 1.5) continue;
      const r = 3.6 + k * 4.6 + n * 1.6;
      const dry = Math.max(0, Math.min(1, (fbm(x / 120 + 40, y / 120 + 40) - 0.46) * 3.2)) * 0.75 + (k > 0.94 ? 0.3 : 0);
      const hue = 138 - dry * 74, sat = 27 + dry * 7, lum = 20 + n * 13 + k * 9 + dry * 5;
      c.fillStyle = "rgb(8 20 13 / .5)";
      c.beginPath(); c.arc(x + r * 0.42, y + r * 0.5, r, 0, 7); c.fill();
      c.fillStyle = `hsl(${hue} ${sat}% ${lum}%)`;
      c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
      c.fillStyle = `hsl(${hue} ${sat + 4}% ${lum + 8}%)`;
      c.beginPath(); c.arc(x - r * 0.28, y - r * 0.3, r * 0.5, 0, 7); c.fill();
    }

    // Beat boundaries: a jittered grid, so neighbours share their edges.
    const cell = Math.max(190, Math.min(290, w / 5));
    const node = (i, j) => [(i + (hash(i + 3, j + 5) - 0.5) * 0.6) * cell, (j + (hash(i + 13, j + 29) - 0.5) * 0.6) * cell];
    c.strokeStyle = "rgb(255 255 255 / .5)"; c.lineWidth = 1.25; c.setLineDash([9, 5]);
    for (let j = -1; j * cell < h + cell; j++) for (let i = -1; i * cell < w + cell; i++)
      for (const [p, q] of [[i + 1, j], [i, j + 1]]) {
        const a = node(i, j), b = node(p, q);
        c.beginPath(); c.moveTo(...a);
        for (let s = 1; s < 8; s++) {
          const t = s / 8;
          c.lineTo(a[0] + (b[0] - a[0]) * t + (hash(i * 31 + s, j * 17 + p) - 0.5) * 18, a[1] + (b[1] - a[1]) * t + (hash(i * 13 + q, j * 41 + s) - 0.5) * 18);
        }
        c.lineTo(...b); c.stroke();
      }
  }

  function draw(time) {
    useScene(hero);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(base, 0, 0);
    ctx.scale(dpr, dpr);
    ctx.strokeStyle = "#ffc24a"; ctx.lineWidth = 2.5;
    outline(ctx, 9); ctx.stroke();
    if (!still.matches) {
      const t = (time % 3600) / 3600;
      ctx.globalAlpha = (1 - t) * 0.7; ctx.lineWidth = 1.5;
      outline(ctx, 9 + t * 46); ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
  function loop(time) { draw(time); frame = seen && !still.matches ? requestAnimationFrame(loop) : 0; }
  function wake() { if (!frame) frame = requestAnimationFrame(loop); }

  function resize() {
    const box = canvas.getBoundingClientRect();
    if (hero && box.width === hero.w && box.height === hero.h) return;
    const W = box.width, H = box.height, small = W < 820;
    hero = { w: W, h: H, dpr: Math.min(devicePixelRatio || 1, 2), stream: small ? 0.3 : 0.6,
      patch: small ? { x: W * 0.68, y: H * 0.25, r: Math.min(58, W * 0.14) } : { x: W * 0.78, y: H * 0.46, r: Math.min(105, W * 0.075) } };
    useScene(hero);
    base = document.createElement("canvas");
    paintForest(base, true);
    canvas.width = base.width; canvas.height = base.height;
    draw(0);
  }

  // Before and after: the same forest twice, with and without the cleared patch.
  const swipe = document.getElementById("swipe"), slider = swipe.querySelector("input");
  let swipeW = 0;
  function paintSwipe() {
    const W = swipe.clientWidth, H = swipe.clientHeight;
    if (!W || W === swipeW) return;
    swipeW = W;
    useScene({ w: W, h: H, dpr: Math.min(devicePixelRatio || 1, 2), stream: 0.1, patch: { x: W * 0.54, y: H * 0.5, r: W * 0.2 } });
    paintForest(document.getElementById("before"), false);
    paintForest(document.getElementById("after"), true);
  }
  // The line sits under the middle of the slider's 44px thumb, so it stays under the finger.
  const cut = () => swipe.style.setProperty("--cut", `calc(22px + (100% - 44px) * ${slider.value / 100})`);
  slider.addEventListener("input", cut);
  cut();
  new ResizeObserver(paintSwipe).observe(swipe);

  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }).observe(canvas);
  still.addEventListener("change", wake);
  resize(); wake();
})();
