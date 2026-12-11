// Animated dot-topography background shared by the site and the docs.
// Usage: Topography.mount(canvas, { variant: 'home' | 'docs' })
(() => {
  const VARIANTS = {
    home: {
      gap: [16, 18], alpha: [.018, .19], radius: [.7, .95], speed: 1,
      band: [-.48, -.24, .23, .5], centerHole: true, ripples: 1, pointer: 1, buttons: true
    },
    docs: {
      gap: [18, 18], alpha: [.006, .07], radius: [.65, .8], speed: .45,
      band: [-.52, -.18, .28, .55], centerHole: false, ripples: .45, pointer: .5, buttons: false
    }
  };
  const BUCKETS = 24, MAX_ALPHA = .34;
  const hash = (x, y) => { const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return value - Math.floor(value); };
  const smoothstep = (lo, hi, value) => { const n = Math.max(0, Math.min(1, (value - lo) / (hi - lo))); return n * n * (3 - 2 * n); };
  // Gentle overshoot for dots popping in (React Bits Dot Grid's backOut, softened).
  const backOut = (t, s = 1.2) => { const x = t - 1; return 1 + x * x * ((s + 1) * x + s); };
  const GLOW_TARGETS = '.download-button, .quick-links';

  function mount(canvas, options = {}) {
    const cfg = VARIANTS[options.variant] || VARIANTS.home;
    const context = canvas.getContext('2d');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lowPower = matchMedia('(pointer: coarse)').matches || innerWidth <= 760;
    let width = 0, height = 0, dots = [], frame = 0, lastDraw = 0, started = null, visible = true, previous = null;
    // Mobile starts at 30fps; desktop drops to 30fps automatically if frames run slow.
    let minFrameGap = lowPower ? 1000 / 30 : 0, slowFrames = 0;
    const pointer = { x: -1e4, y: -1e4, tx: -1e4, ty: -1e4, power: 0, target: 0 };
    const hover = { el: null, power: 0, rect: null };
    const ripples = [];
    const paths = new Array(BUCKETS);

    const layout = () => {
      const bounds = canvas.getBoundingClientRect();
      const ratio = Math.min(devicePixelRatio || 1, lowPower ? 1.5 : 2);
      width = bounds.width; height = bounds.height;
      canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const gap = width <= 560 ? cfg.gap[0] : cfg.gap[1], cols = Math.ceil(width / gap), rows = Math.ceil(height / gap);
      const cx = width / 2, cy = height / 2, diag = Math.hypot(cx, cy);
      dots = [];
      for (let rr = 0; rr <= rows; rr++) for (let cc = 0; cc <= cols; cc++) {
        const x = cc * gap + (hash(cc, rr) - .5) * 2.2, y = rr * gap + (hash(rr + 91, cc + 43) - .5) * 2.2;
        const dx = (x - cx) / (width / 2), dy = (y - cy) / (height / 2);
        const pr = cfg.centerHole ? smoothstep(.18, .5, Math.sqrt(dx * dx + dy * dy)) : 1;
        dots.push({
          x, y, nx: (x - cx) / width, ny: (y - cy) / height,
          seed: hash(cc + 7, rr + 13) * Math.PI * 2, mask: .28 + pr * .72,
          reveal: Math.hypot(x - cx, y - cy) / diag
        });
      }
    };

    const distToRect = (x, y, r) => {
      const dx = Math.max(r.left - x, 0, x - r.right), dy = Math.max(r.top - y, 0, y - r.bottom);
      return Math.hypot(dx, dy);
    };

    const draw = now => {
      if (started === null) started = now;
      const t = (reduced ? 0 : now / 1000) * cfg.speed;
      const age = (now - started) / 1000;
      context.clearRect(0, 0, width, height);

      // Time-based smoothing, tuned to match the original per-frame feel at 60fps,
      // so the follow and glow keep the same speed when the loop drops to 30fps.
      const dt = Math.min(.05, (now - (previous ?? now - 16.7)) / 1000) || 1 / 60; previous = now;
      const ease = rate => 1 - Math.pow(1 - rate, dt * 60);
      pointer.x += (pointer.tx - pointer.x) * ease(.08); pointer.y += (pointer.ty - pointer.y) * ease(.08);
      pointer.power += (pointer.target - pointer.power) * ease(.05);
      hover.power += ((hover.el ? 1 : 0) - hover.power) * ease(.1);
      if (hover.el) hover.rect = hover.el.getBoundingClientRect();
      const canvasBox = canvas.getBoundingClientRect();
      const offX = canvasBox.left, offY = canvasBox.top;

      const nowS = now / 1000;
      for (let i = ripples.length - 1; i >= 0; i--) if (nowS - ripples[i].t0 > 1.8) ripples.splice(i, 1);

      const sway = Math.sin(t * .35) * .06;
      const [b0, b1, b2, b3] = cfg.band;
      for (let i = 0; i < BUCKETS; i++) paths[i] = new Path2D();

      for (const d of dots) {
        // load-in: dots appear in a wave travelling outward from the centre
        const intro = reduced ? 1 : smoothstep(0, .35, age * 1.1 - d.reveal * .75);
        if (intro <= 0) continue;
        const nx = d.nx + t * .045, ny = d.ny - t * .012;
        const terrain = Math.sin(nx * 13 + ny * 3.8 + t * .55) * .48 + Math.sin(nx * 6.7 - ny * 12.5 - t * .42) * .32;
        const rg = .5 + .5 * Math.sin(ny * 28 + terrain * 5.7 + Math.sin(nx * 8.5 + t * .3) * 1.4 - t * 1.6);
        const density = smoothstep(.28, .79, Math.max(0, Math.min(1, terrain + .86))) * rg;
        const fade = smoothstep(b0 + sway, b1 + sway, d.ny) * (1 - smoothstep(b2 + sway, b3 + sway, d.ny));
        let x = d.x, y = d.y, glow = 0;
        if (!reduced) { x += Math.sin(t * 1.4 + d.seed) * .9; y += Math.cos(t * 1.1 + d.seed) * .9; }
        const sx = x + offX, sy = y + offY;

        if (pointer.power > .01) {
          const px = sx - pointer.x, py = sy - pointer.y, dist = Math.hypot(px, py);
          if (dist < 170) {
            const f = (1 - dist / 170) ** 2 * pointer.power * cfg.pointer; glow += f;
            const push = f * 9 / (dist || 1); x += px * push; y += py * push;
          }
        }
        for (const r of ripples) {
          const rage = nowS - r.t0, front = rage * 620, px = sx - r.x, py = sy - r.y, dist = Math.hypot(px, py);
          const band = Math.exp(-(((dist - front) / 38) ** 2)) * (1 - rage / 1.8) ** 2 * cfg.ripples;
          if (band > .01) { glow += band * .9; const push = band * 7 / (dist || 1); x += px * push; y += py * push; }
        }
        if (hover.power > .01 && hover.rect) {
          const dist = distToRect(sx, sy, hover.rect);
          if (dist < 110) glow += (1 - dist / 110) ** 2 * hover.power * 1.3;
        }
        // A faint crest of light rides the load-in wave; masked so it never lights the centre hole.
        if (intro < 1) glow += Math.sin(intro * Math.PI) * .45 * (.35 + .65 * fade) * d.mask * cfg.pointer;

        const alpha = Math.min(MAX_ALPHA, ((cfg.alpha[0] + density * cfg.alpha[1]) * fade * d.mask + glow * .17) * intro);
        if (alpha <= .012) continue;
        const radius = (cfg.radius[0] + density * cfg.radius[1] + glow * .55) * (.4 + backOut(intro) * .6);
        const path = paths[Math.min(BUCKETS - 1, Math.floor(alpha / MAX_ALPHA * BUCKETS))];
        path.moveTo(x + radius, y); path.arc(x, y, radius, 0, Math.PI * 2);
      }
      for (let i = 0; i < BUCKETS; i++) {
        context.fillStyle = `rgb(225 225 225 / ${(i + .5) / BUCKETS * MAX_ALPHA})`;
        context.fill(paths[i]);
      }
    };

    const loop = now => {
      frame = requestAnimationFrame(loop);
      if (!visible || now - lastDraw < minFrameGap - 1) return;
      const spent = performance.now();
      draw(now); lastDraw = now;
      if (!minFrameGap && performance.now() - spent > 12 && ++slowFrames > 30) minFrameGap = 1000 / 30;
    };

    const onResize = () => { layout(); if (reduced) draw(performance.now()); };
    const onMove = event => {
      pointer.tx = event.clientX; pointer.ty = event.clientY; pointer.target = 1;
      if (pointer.x < -1e3) { pointer.x = pointer.tx; pointer.y = pointer.ty; }
    };
    const onLeave = () => { pointer.target = 0; };
    // Touch has no hover: let the push and glow fade once the finger lifts.
    const onUp = event => { if (event.pointerType !== 'mouse') { pointer.target = 0; hover.el = null; } };
    const onDown = event => {
      if (ripples.length > 5) ripples.shift();
      ripples.push({ x: event.clientX, y: event.clientY, t0: performance.now() / 1000 });
    };
    const onOver = event => {
      const target = event.target.closest?.(GLOW_TARGETS);
      hover.el = target || null;
    };
    // Keyboard users get the same glow around the focused button or social pill.
    // Only keyboard focus: programmatic focus after Back must not leave a halo for mouse/touch users.
    const onFocusIn = event => {
      const target = event.target.closest?.(GLOW_TARGETS) || null;
      let keyboard = true;
      try { keyboard = event.target.matches(':focus-visible'); } catch (_) { /* older browsers */ }
      if (target && !keyboard) return;
      hover.el = target;
    };
    const onFocusOut = event => { if (!event.relatedTarget?.closest?.(GLOW_TARGETS)) hover.el = null; };

    layout();
    addEventListener('resize', onResize);
    if (reduced) { draw(performance.now()); return; }
    addEventListener('pointermove', onMove, { passive: true });
    addEventListener('pointerdown', onDown, { passive: true });
    addEventListener('pointerup', onUp, { passive: true });
    addEventListener('pointercancel', onUp, { passive: true });
    addEventListener('blur', onLeave);
    document.addEventListener('pointerleave', onLeave);
    if (cfg.buttons) {
      document.addEventListener('pointerover', onOver);
      document.addEventListener('focusin', onFocusIn);
      document.addEventListener('focusout', onFocusOut);
    }
    // Skip drawing whenever the canvas itself is scrolled off screen.
    if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }).observe(canvas);
    frame = requestAnimationFrame(loop);
  }

  window.Topography = { mount };
})();
