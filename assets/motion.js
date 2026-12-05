// Behind the page: app tiles drifting about, one now and then splitting into copies of itself.
(() => {
  const canvas = document.getElementById('motion');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w = 0, h = 0, tiles = [], running = false, last = 0, nextSplit = 0;

  const rand = (a, b) => a + Math.random() * (b - a);
  const LIFE = 16000;

  function tile(x, y, size, vx, vy, born) {
    return { x, y, size, vx, vy, born, life: rand(LIFE * 0.7, LIFE * 1.3), flash: 0, rot: rand(-0.25, 0.25), spin: rand(-0.00004, 0.00004) };
  }

  function seed(now) {
    const count = Math.round((w * h) / 52000);
    tiles = [];
    for (let i = 0; i < count; i++) {
      // Spread through their lives, so that they don't all come and go at once.
      tiles.push(tile(rand(0, w), rand(0, h), rand(24, 46), rand(-0.012, 0.012), rand(-0.012, 0.012), now - rand(0, LIFE)));
    }
  }

  function size() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function roundRect(x, y, s, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + s, y, x + s, y + s, r);
    ctx.arcTo(x + s, y + s, x, y + s, r);
    ctx.arcTo(x, y + s, x, y, r);
    ctx.arcTo(x, y, x + s, y, r);
    ctx.closePath();
  }

  // A tile splits: two copies of it slide out on either side, and it lights up as it does.
  function split(now) {
    const alive = tiles.filter(t => now - t.born > 1500 && now - t.born < t.life - 3000);
    if (!alive.length) return;
    const t = alive[Math.floor(Math.random() * alive.length)];
    t.flash = 1;
    const angle = rand(0, Math.PI * 2);
    for (const side of [-1, 1]) {
      const a = angle + side * rand(0.5, 1.1);
      const c = tile(t.x, t.y, t.size, Math.cos(a) * 0.05, Math.sin(a) * 0.05, now);
      c.flash = 1;
      c.rot = t.rot;
      tiles.push(c);
    }
  }

  function draw(now, dt) {
    ctx.clearRect(0, 0, w, h);
    tiles = tiles.filter(t => now - t.born < t.life);
    // Keep about as many as fit the screen: new ones come in as old ones go.
    const want = Math.round((w * h) / 52000);
    if (tiles.length < want) tiles.push(tile(rand(0, w), rand(0, h), rand(24, 46), rand(-0.012, 0.012), rand(-0.012, 0.012), now));

    for (const t of tiles) {
      t.x += t.vx * dt; t.y += t.vy * dt;
      // Copies slow down to a drift once they are out.
      t.vx *= 0.995 ** (dt / 16); t.vy *= 0.995 ** (dt / 16);
      if (Math.abs(t.vx) < 0.008) t.vx = Math.sign(t.vx || 1) * 0.008;
      t.rot += t.spin * dt;
      t.flash = Math.max(0, t.flash - dt / 1400);

      const age = now - t.born;
      const fade = Math.min(1, age / 2000, (t.life - age) / 2500);
      const s = t.size, r = s * 0.28;
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.rotate(t.rot);
      ctx.globalAlpha = Math.max(0, fade) * (0.55 + 0.45 * t.flash);
      roundRect(-s / 2, -s / 2, s, r);
      ctx.fillStyle = `rgba(238, 237, 254, ${0.55 + 0.4 * t.flash})`;
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = `rgba(83, 74, 183, ${0.22 + 0.4 * t.flash})`;
      ctx.stroke();
      // The app's mark inside: a smaller tile.
      const m = s * 0.38;
      roundRect(-m / 2, -m / 2, m, m * 0.3);
      ctx.fillStyle = `rgba(83, 74, 183, ${0.16 + 0.35 * t.flash})`;
      ctx.fill();
      ctx.restore();
    }
  }

  function frame(now) {
    if (!running) return;
    const dt = Math.min(64, now - (last || now));
    last = now;
    if (now > nextSplit) { split(now); nextSplit = now + rand(900, 1800); }
    draw(now, dt);
    requestAnimationFrame(frame);
  }

  function update() {
    const go = !still && !document.hidden;
    if (go && !running) { running = true; last = 0; requestAnimationFrame(frame); }
    if (!go) running = false;
  }

  size();
  seed(performance.now());
  draw(performance.now(), 0);
  addEventListener('resize', () => { size(); if (!running) draw(performance.now(), 0); });
  document.addEventListener('visibilitychange', update);
  update();
})();
