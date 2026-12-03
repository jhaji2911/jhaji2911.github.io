(() => {
  'use strict';

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;

  /* ---------- theme ---------- */

  const palette = {};
  function readPalette() {
    const cs = getComputedStyle(root);
    for (const k of ['paper', 'paper-2', 'paper-3', 'ink', 'ink-2', 'muted', 'line', 'line-major', 'route', 'forest']) {
      palette[k] = cs.getPropertyValue('--' + k).trim();
    }
    document.dispatchEvent(new Event('palette'));
  }
  const isDark = () => {
    const t = root.dataset.theme;
    return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  };
  $('.theme').addEventListener('click', () => {
    const next = isDark() ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('survey-theme', next); } catch (e) {}
    requestAnimationFrame(readPalette);
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', readPalette);
  readPalette();

  /* ---------- noise (improved Perlin, 3D) ---------- */

  const perm = new Uint8Array(512);
  {
    const p = new Uint8Array(256).map((_, i) => i);
    let seed = 2911;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
    for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  }
  const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
  function grad(h, x, y, z) {
    h &= 15;
    const u = h < 8 ? x : y, v = h < 4 ? y : (h === 12 || h === 14 ? x : z);
    return ((h & 1) ? -u : u) + ((h & 2) ? -v : v);
  }
  function noise(x, y, z) {
    const X = Math.floor(x) & 255, Y = Math.floor(y) & 255, Z = Math.floor(z) & 255;
    x -= Math.floor(x); y -= Math.floor(y); z -= Math.floor(z);
    const u = fade(x), v = fade(y), w = fade(z);
    const A = perm[X] + Y, AA = perm[A] + Z, AB = perm[A + 1] + Z;
    const B = perm[X + 1] + Y, BA = perm[B] + Z, BB = perm[B + 1] + Z;
    return lerp(
      lerp(lerp(grad(perm[AA], x, y, z), grad(perm[BA], x - 1, y, z), u),
           lerp(grad(perm[AB], x, y - 1, z), grad(perm[BB], x - 1, y - 1, z), u), v),
      lerp(lerp(grad(perm[AA + 1], x, y, z - 1), grad(perm[BA + 1], x - 1, y, z - 1), u),
           lerp(grad(perm[AB + 1], x, y - 1, z - 1), grad(perm[BB + 1], x - 1, y - 1, z - 1), u), v),
      w);
  }

  /* ---------- hero terrain: live marching-squares contours ---------- */

  const terrain = (() => {
    const cv = $('#terrain');
    const ctx = cv.getContext('2d');
    const hero = $('.hero');
    const LEVELS = [];
    for (let l = -0.84; l <= 0.84; l += 0.06) LEVELS.push(l);
    // edges: 0 top, 1 right, 2 bottom, 3 left
    const SEG = [[], [3, 2], [2, 1], [3, 1], [0, 1], [3, 0, 2, 1], [0, 2], [3, 0], [3, 0], [0, 2], [0, 1, 3, 2], [0, 1], [3, 1], [2, 1], [3, 2], []];

    let W = 0, H = 0, dpr = 1, cell = 12, cols = 0, rows = 0, field;
    const m = { x: 0, y: 0, tx: 0, ty: 0, a: 0, ta: 0 };
    let t = 0, running = false, visible = true, last = 0, dirty = true;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cell = W < 700 ? 13 : 11;
      cols = Math.ceil(W / cell) + 1; rows = Math.ceil(H / cell) + 1;
      field = new Float32Array(cols * rows);
      if (!m.tx) { m.x = m.tx = W * 0.68; m.y = m.ty = H * 0.42; }
      dirty = true;
    }

    function sample(x, y) {
      const s = 0.0022;
      let v = noise(x * s, y * s, t) * 0.78 + noise(x * s * 2.6 + 31, y * s * 2.6, t * 1.4) * 0.26;
      v += 0.18 * Math.sin((x * 0.6 + y) * 0.0019 + t * 0.7);
      const dx = x - m.x, dy = y - m.y;
      v += m.a * 0.62 * Math.exp(-(dx * dx + dy * dy) / (2 * 120 * 120));
      return v;
    }

    function draw() {
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) field[j * cols + i] = sample(i * cell, j * cell);

      const minor = new Path2D(), major = new Path2D();
      const pts = [0, 0, 0, 0, 0, 0, 0, 0];
      for (let j = 0; j < rows - 1; j++) {
        for (let i = 0; i < cols - 1; i++) {
          const a = field[j * cols + i], b = field[j * cols + i + 1];
          const c = field[(j + 1) * cols + i + 1], d = field[(j + 1) * cols + i];
          const lo = Math.min(a, b, c, d), hi = Math.max(a, b, c, d);
          const x0 = i * cell, y0 = j * cell;
          for (let k = 0; k < LEVELS.length; k++) {
            const L = LEVELS[k];
            if (L < lo || L > hi) continue;
            const idx = (a > L ? 8 : 0) | (b > L ? 4 : 0) | (c > L ? 2 : 0) | (d > L ? 1 : 0);
            const seg = SEG[idx];
            if (!seg.length) continue;
            pts[0] = x0 + cell * (L - a) / (b - a); pts[1] = y0;
            pts[2] = x0 + cell; pts[3] = y0 + cell * (L - b) / (c - b);
            pts[4] = x0 + cell * (L - d) / (c - d); pts[5] = y0 + cell;
            pts[6] = x0; pts[7] = y0 + cell * (L - a) / (d - a);
            const p = k % 5 === 0 ? major : minor;
            for (let s = 0; s < seg.length; s += 2) {
              p.moveTo(pts[seg[s] * 2], pts[seg[s] * 2 + 1]);
              p.lineTo(pts[seg[s + 1] * 2], pts[seg[s + 1] * 2 + 1]);
            }
          }
        }
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.lineCap = 'round';
      ctx.strokeStyle = palette.line; ctx.lineWidth = 1; ctx.stroke(minor);
      ctx.strokeStyle = palette['line-major']; ctx.lineWidth = 1.4; ctx.stroke(major);

      // cursor survey mark
      if (m.a > 0.02) {
        ctx.globalAlpha = m.a;
        ctx.strokeStyle = palette.route; ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(m.x - 16, m.y); ctx.lineTo(m.x - 5, m.y); ctx.moveTo(m.x + 5, m.y); ctx.lineTo(m.x + 16, m.y);
        ctx.moveTo(m.x, m.y - 16); ctx.lineTo(m.x, m.y - 5); ctx.moveTo(m.x, m.y + 5); ctx.lineTo(m.x, m.y + 16);
        ctx.stroke();
        ctx.fillStyle = palette.route;
        ctx.beginPath(); ctx.moveTo(m.x, m.y - 3.5); ctx.lineTo(m.x + 3.5, m.y + 2.5); ctx.lineTo(m.x - 3.5, m.y + 2.5); ctx.fill();
        ctx.globalAlpha = 1;
      }
    }

    // readout + compass
    const roLat = $('#ro-lat'), roLon = $('#ro-lon'), roElev = $('#ro-elev');
    const needle = $('#needle');
    const ticks = $('.c-ticks');
    for (let i = 0; i < 36; i++) {
      const a = i * 10 * Math.PI / 180, r1 = 34, r2 = i % 9 === 0 ? 29 : 31.5;
      const l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      l.setAttribute('x1', 40 + Math.sin(a) * r1); l.setAttribute('y1', 40 - Math.cos(a) * r1);
      l.setAttribute('x2', 40 + Math.sin(a) * r2); l.setAttribute('y2', 40 - Math.cos(a) * r2);
      ticks.appendChild(l);
    }
    let needleAngle = 0, needleTarget = 0;
    function updateReadout() {
      const lat = 19.12 - (m.y / H) * 0.86, lon = 73.18 + (m.x / W) * 1.14;
      const elev = Math.round(620 + sample(m.x, m.y) * 640);
      roLat.textContent = lat.toFixed(4) + '° N';
      roLon.textContent = lon.toFixed(4) + '° E';
      roElev.textContent = 'elev ' + elev.toLocaleString('en-IN') + ' m';
      const r = $('.compass').getBoundingClientRect(), hr = hero.getBoundingClientRect();
      const cx = r.left - hr.left + r.width / 2, cy = r.top - hr.top + r.height / 2;
      needleTarget = Math.atan2(m.x - cx, -(m.y - cy)) * 180 / Math.PI;
      let d = needleTarget - needleAngle;
      d = ((d + 540) % 360) - 180;
      needleAngle += d * 0.12;
      needle.setAttribute('transform', `rotate(${needleAngle.toFixed(2)} 40 40)`);
    }

    function frame(now) {
      if (!running) return;
      requestAnimationFrame(frame);
      const dt = Math.min(64, now - (last || now));
      if (now - last < 33 && !dirty) return; // ~30fps is plenty for a map
      last = now;
      if (!reduced) t += dt * 0.000045;
      m.x = lerp(m.x, m.tx, 0.12); m.y = lerp(m.y, m.ty, 0.12); m.a = lerp(m.a, m.ta, 0.06);
      draw();
      updateReadout();
      dirty = false;
    }
    function start() { if (!running && visible) { running = true; last = 0; requestAnimationFrame(frame); } }
    function stop() { running = false; }

    function point(e) {
      const r = cv.getBoundingClientRect();
      m.tx = e.clientX - r.left; m.ty = e.clientY - r.top; m.ta = 1;
      if (reduced) { m.x = m.tx; m.y = m.ty; m.a = 1; dirty = true; draw(); updateReadout(); }
    }
    hero.addEventListener('pointermove', point);
    hero.addEventListener('pointerdown', point);
    hero.addEventListener('pointerleave', () => { m.ta = 0; });

    new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      if (visible && !reduced) start(); else stop();
    }).observe(hero);
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : !reduced && start()));
    document.addEventListener('palette', () => { dirty = true; if (reduced) draw(); });
    addEventListener('resize', () => { resize(); if (reduced) draw(); });

    resize();
    if (reduced) { draw(); updateReadout(); } else start();
  })();

  /* ---------- header state + nav highlight ---------- */

  const bar = $('.bar');
  const navLinks = $$('.bar nav a');
  const sections = navLinks.map(a => $(a.getAttribute('href')));
  function onScrollHeader() {
    bar.classList.toggle('scrolled', scrollY > 40);
    const mid = innerHeight * 0.4;
    let active = -1;
    sections.forEach((s, i) => { if (s.getBoundingClientRect().top < mid) active = i; });
    navLinks.forEach((a, i) => a.classList.toggle('active', i === active));
  }

  /* ---------- motto: words light up as you scroll ---------- */

  const mottoWords = $$('#motto span');
  function onScrollMotto() {
    const r = $('#motto').getBoundingClientRect();
    const p = clamp((innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.35), 0, 1);
    const n = Math.round(p * mottoWords.length);
    mottoWords.forEach((w, i) => w.classList.toggle('lit', i < n));
  }

  /* ---------- reveal on enter ---------- */

  const revealer = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); revealer.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -10% 0px' });
  $$('.exp, .logbook li, .lg-group, .cv, .camp-main, .margin-notes, .sec-head:not(.ride-intro)').forEach((el, i) => {
    el.classList.add('reveal');
    if (el.matches('.logbook li, .lg-group')) el.style.transitionDelay = (i % 6) * 60 + 'ms';
    revealer.observe(el);
  });

  let ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { onScrollHeader(); onScrollMotto(); ticking = false; });
  }, { passive: true });
  onScrollHeader(); onScrollMotto();

  /* ---------- email copy ---------- */

  const toast = $('.toast');
  let toastTimer;
  function say(msg) {
    toast.textContent = msg; toast.classList.add('on');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('on'), 2400);
  }
  $('.email').addEventListener('click', async e => {
    const addr = e.currentTarget.dataset.email;
    try { await navigator.clipboard.writeText(addr); say('Email copied'); }
    catch (err) { location.href = 'mailto:' + addr; }
  });

  /* ---------- plates: tiny live illustrations, one per expedition ---------- */

  const labels = Object.fromEntries($$('[data-label]').map(el => [el.dataset.label, el]));

  function hexToRgb(c) {
    c = c.trim();
    if (c.startsWith('rgb')) return c.match(/[\d.]+/g).slice(0, 3).map(Number);
    if (c.length === 4) c = '#' + [...c.slice(1)].map(h => h + h).join('');
    const n = parseInt(c.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const mix = (a, b, t) => a.map((v, i) => Math.round(lerp(v, b[i], t)));
  const rgb = c => `rgb(${c[0]},${c[1]},${c[2]})`;

  function plate(canvas, make) {
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, dpr = 1, on = false, last = 0, inst;
    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      inst.resize && inst.resize(W, H);
    }
    function loop(now) {
      if (!on) return;
      requestAnimationFrame(loop);
      const dt = Math.min(50, now - (last || now)); last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      inst.step(ctx, W, H, dt, now);
    }
    inst = make();
    size();
    inst.step(ctx, W, H, 16, 0);
    addEventListener('resize', size);
    document.addEventListener('palette', () => { inst.palette && inst.palette(); if (!on) inst.step(ctx, W, H, 0, 0); });
    if (reduced) return;
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !on) { on = true; last = 0; requestAnimationFrame(loop); }
      else if (!e.isIntersecting) on = false;
    }, { rootMargin: '80px' }).observe(canvas);
  }

  const mono = (px, w = 500) => `${w} ${px}px "IBM Plex Mono", ui-monospace, monospace`;

  // 01 Multiverse: a cyclic cellular automaton. Random matter organises into spirals;
  // every so often the universe buds a child with one law nudged.
  function multiverse() {
    const cols = 112, rows = 90;
    let a = new Uint8Array(cols * rows), b = new Uint8Array(cols * rows);
    let k = 12, thresh = 1, gen = 0, uni = 1, acc = 0, ramp = [], changed = 1, frozen = 0;
    const off = document.createElement('canvas'); off.width = cols; off.height = rows;
    const octx = off.getContext('2d'); const img = octx.createImageData(cols, rows);
    function paletteRamp() {
      const paper = hexToRgb(palette['paper-2']), ink = hexToRgb(palette.ink), route = hexToRgb(palette.route), forest = hexToRgb(palette.forest);
      ramp = [];
      for (let s = 0; s < k; s++) {
        const t = s / (k - 1);
        ramp.push(s === 0 ? route : t < 0.6 ? mix(paper, forest, 0.08 + (t / 0.6) * 0.62) : mix(mix(paper, forest, 0.7), ink, (t - 0.6) / 0.4 * 0.85));
      }
    }
    function seed() {
      // most universes spiral, some churn, a few are born cold and freeze
      const r = Math.random();
      if (r < 0.65) { thresh = 1; k = 8 + Math.floor(Math.random() * 7); }
      else if (r < 0.9) { thresh = 2; k = 5 + Math.floor(Math.random() * 2); }
      else { thresh = 2; k = 11; }
      frozen = 0;
      for (let i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * k);
      gen = 0; paletteRamp();
      for (let i = 0; i < 260; i++) step(); // skip the noisy birth, show it once it has organised
    }
    function step() {
      for (let y = 0; y < rows; y++) {
        const ym = ((y - 1 + rows) % rows) * cols, y0 = y * cols, yp = ((y + 1) % rows) * cols;
        for (let x = 0; x < cols; x++) {
          const xm = (x - 1 + cols) % cols, xp = (x + 1) % cols;
          const s = a[y0 + x], nx = (s + 1) % k;
          let c = 0;
          if (a[ym + xm] === nx) c++; if (a[ym + x] === nx) c++; if (a[ym + xp] === nx) c++;
          if (a[y0 + xm] === nx) c++; if (a[y0 + xp] === nx) c++;
          if (a[yp + xm] === nx) c++; if (a[yp + x] === nx) c++; if (a[yp + xp] === nx) c++;
          b[y0 + x] = c >= thresh ? nx : s;
        }
      }
      changed = 0;
      for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) { changed++; if (changed > 8) break; }
      [a, b] = [b, a]; gen++;
    }
    seed();
    return {
      palette: paletteRamp,
      step(ctx, W, H, dt) {
        acc += dt;
        while (acc > 90) { step(); acc -= 90; }
        if (changed <= 8) frozen += dt; // a cold universe: let it sit a moment, then bud a new one
        if (gen > 800 || frozen > 2500) { uni++; seed(); }
        for (let i = 0; i < a.length; i++) {
          const c = ramp[a[i]];
          img.data[i * 4] = c[0]; img.data[i * 4 + 1] = c[1]; img.data[i * 4 + 2] = c[2]; img.data[i * 4 + 3] = 255;
        }
        octx.putImageData(img, 0, 0);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(off, 0, 0, W, H);
        labels.multiverse.textContent = frozen > 0 ? `universe #${uni} · froze at gen ${gen}` : `universe #${uni} · ${k} states · gen ${gen}`;
      }
    };
  }

  // 02 Town: residents wander between buildings; when two meet, they talk.
  function town() {
    const names = ['A', 'B', 'C', 'D', 'E', 'F'];
    let W = 0, H = 0, clock = 6 * 60, homes = [], people = [];
    function layout(w, h) {
      W = w; H = h;
      homes = [
        [0.12, 0.16, 0.2, 0.16], [0.42, 0.1, 0.16, 0.2], [0.7, 0.18, 0.2, 0.14],
        [0.1, 0.62, 0.18, 0.2], [0.44, 0.66, 0.2, 0.16], [0.74, 0.6, 0.16, 0.22]
      ].map(([x, y, w2, h2]) => ({ x: x * W, y: y * H, w: w2 * W, h: h2 * H }));
      if (!people.length) {
        people = names.map((n, i) => {
          const h = homes[i];
          return { n, x: h.x + h.w / 2, y: h.y + h.h + 8, tx: 0, ty: 0, wait: Math.random() * 1500, sp: 0.03 + Math.random() * 0.02 };
        });
        people.forEach(pick);
      }
    }
    function pick(p) {
      const h = homes[Math.floor(Math.random() * homes.length)];
      p.tx = h.x + h.w / 2 + (Math.random() - 0.5) * h.w * 0.6;
      p.ty = h.y + h.h + 10;
      if (Math.random() < 0.45) { p.tx = W * (0.25 + Math.random() * 0.5); p.ty = H * (0.44 + Math.random() * 0.12); }
    }
    return {
      resize: layout,
      step(ctx, w, h, dt) {
        clock = (clock + dt * 0.012) % 1440;
        const hr = clock / 60;
        const night = clamp(Math.cos(((hr - 13) / 24) * Math.PI * 2) * -0.9 + 0.35, 0, 1);
        ctx.fillStyle = palette['paper-2']; ctx.fillRect(0, 0, w, h);
        // the square
        ctx.strokeStyle = palette['line-major']; ctx.setLineDash([3, 5]); ctx.lineWidth = 1;
        ctx.strokeRect(w * 0.22, h * 0.42, w * 0.56, h * 0.16);
        ctx.setLineDash([]);
        // buildings
        homes.forEach((b, i) => {
          ctx.fillStyle = palette.paper; ctx.fillRect(b.x, b.y, b.w, b.h);
          ctx.strokeStyle = palette.ink; ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w, b.h);
          // hatching on the roof edge
          ctx.beginPath();
          for (let x = b.x + 4; x < b.x + b.w; x += 5) { ctx.moveTo(x, b.y); ctx.lineTo(x - 4, b.y + 4); }
          ctx.strokeStyle = palette['line-major']; ctx.stroke();
          // lit windows at night
          if (night > 0.3) {
            ctx.fillStyle = palette.route; ctx.globalAlpha = (night - 0.3) * 1.2;
            ctx.fillRect(b.x + b.w * 0.25, b.y + b.h * 0.45, 4, 4); ctx.fillRect(b.x + b.w * 0.65, b.y + b.h * 0.45, 4, 4);
            ctx.globalAlpha = 1;
          }
        });
        // residents
        people.forEach(p => {
          if (p.wait > 0) { p.wait -= dt; return; }
          const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy);
          if (d < 1.5) { p.wait = 800 + Math.random() * 2400; pick(p); return; }
          p.x += (dx / d) * p.sp * dt; p.y += (dy / d) * p.sp * dt;
        });
        ctx.font = mono(10);
        for (let i = 0; i < people.length; i++) for (let j = i + 1; j < people.length; j++) {
          const A = people[i], B = people[j], d = Math.hypot(A.x - B.x, A.y - B.y);
          if (d < 46) {
            ctx.strokeStyle = palette.route; ctx.setLineDash([2, 3]);
            ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke(); ctx.setLineDash([]);
            const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2 - 14;
            ctx.fillStyle = palette.ink; ctx.fillText('…', mx - 4, my);
          }
        }
        people.forEach(p => {
          ctx.fillStyle = palette.ink; ctx.beginPath(); ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = palette.muted; ctx.fillText(p.n, p.x + 7, p.y + 3);
        });
        // dusk/night wash
        if (night > 0) { ctx.fillStyle = 'rgba(20,40,70,' + (night * 0.12).toFixed(3) + ')'; ctx.fillRect(0, 0, w, h); }
        const hh = Math.floor(hr), mm = Math.floor(clock % 60);
        const phase = hr < 5 ? 'night' : hr < 8 ? 'dawn' : hr < 17 ? 'day' : hr < 20 ? 'dusk' : 'night';
        labels.town.textContent = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')} · ${phase}`;
      }
    };
  }

  // 03 Mesh: requests go to the best online node; when a node drops, traffic reroutes.
  function mesh() {
    const nodes = [
      { id: 'laptop', m: '8B', x: 0.24, y: 0.3, cap: 3 },
      { id: 'pixel', m: 'on-device', x: 0.76, y: 0.24, cap: 1 },
      { id: 'tablet', m: 'no model', x: 0.22, y: 0.76, cap: 0 },
      { id: 'studio', m: '14B', x: 0.74, y: 0.72, cap: 4 }
    ].map(n => ({ ...n, up: true, flash: 0 }));
    const packets = [];
    let spawn = 0, chaos = 4000, down = null, reroutes = 0;
    const best = from => nodes.filter(n => n.up && n !== from && n.cap > 0).sort((a, b) => b.cap - a.cap)[0];
    return {
      step(ctx, W, H, dt) {
        ctx.fillStyle = palette['paper-2']; ctx.fillRect(0, 0, W, H);
        const P = n => [n.x * W, n.y * H];
        spawn -= dt; chaos -= dt;
        if (chaos < 0) {
          if (down) { down.up = true; down = null; chaos = 3500; }
          else { down = nodes.filter(n => n.cap > 0)[Math.floor(Math.random() * 3)]; down.up = false; chaos = 3200; }
        }
        if (spawn < 0) {
          spawn = 520;
          const from = nodes.filter(n => n.up)[Math.floor(Math.random() * nodes.filter(n => n.up).length)];
          const to = best(from);
          if (from && to) packets.push({ from, to, t: 0 });
        }
        // links
        ctx.lineWidth = 1;
        for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
          const [x1, y1] = P(nodes[i]), [x2, y2] = P(nodes[j]);
          ctx.strokeStyle = nodes[i].up && nodes[j].up ? palette['line-major'] : palette.line;
          ctx.setLineDash([3, 5]); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        }
        ctx.setLineDash([]);
        // packets
        for (let i = packets.length - 1; i >= 0; i--) {
          const k = packets[i];
          k.t += dt / 900;
          if (!k.to.up && k.t > 0.35) { // destination died mid-flight: reroute from current spot
            const [x1, y1] = P(k.from), [x2, y2] = P(k.to);
            const nx = lerp(x1, x2, k.t), ny = lerp(y1, y2, k.t);
            const alt = best(k.to);
            k.to.flash = 1; reroutes++;
            if (!alt) { packets.splice(i, 1); continue; }
            k.from = { x: nx / W, y: ny / H }; k.to = alt; k.t = 0; k.re = true;
          }
          if (k.t >= 1) { k.to.flash = Math.max(k.to.flash, 0.6); packets.splice(i, 1); continue; }
          const [x1, y1] = P(k.from), [x2, y2] = P(k.to);
          const e = k.t < 0.5 ? 2 * k.t * k.t : 1 - Math.pow(-2 * k.t + 2, 2) / 2;
          const x = lerp(x1, x2, e), y = lerp(y1, y2, e);
          ctx.strokeStyle = palette.route; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(lerp(x1, x2, Math.max(0, e - 0.12)), lerp(y1, y2, Math.max(0, e - 0.12))); ctx.lineTo(x, y); ctx.stroke();
          ctx.fillStyle = k.re ? palette.ink : palette.route;
          ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2); ctx.fill();
        }
        // nodes
        ctx.font = mono(10.5);
        nodes.forEach(n => {
          const [x, y] = P(n);
          n.flash = Math.max(0, n.flash - dt / 600);
          if (n.flash > 0) { ctx.strokeStyle = palette.route; ctx.globalAlpha = n.flash; ctx.beginPath(); ctx.arc(x, y, 18 + (1 - n.flash) * 16, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; }
          ctx.lineWidth = 1.4;
          ctx.fillStyle = n.up ? palette.paper : palette['paper-2'];
          ctx.strokeStyle = n.up ? palette.ink : palette.muted;
          ctx.setLineDash(n.up ? [] : [3, 3]);
          ctx.beginPath(); ctx.rect(x - 14, y - 14, 28, 28); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
          if (!n.up) {
            ctx.strokeStyle = palette.route; ctx.beginPath(); ctx.moveTo(x - 6, y - 6); ctx.lineTo(x + 6, y + 6); ctx.moveTo(x + 6, y - 6); ctx.lineTo(x - 6, y + 6); ctx.stroke();
          } else { ctx.fillStyle = n.cap ? palette.ink : palette.muted; ctx.fillRect(x - 4, y - 4, 8, 8); }
          ctx.fillStyle = palette.ink; ctx.fillText(n.id, x - 14, y + 30);
          ctx.fillStyle = palette.muted; ctx.fillText(n.up ? n.m : 'offline', x - 14, y + 43);
        });
        const online = nodes.filter(n => n.up).length;
        labels.mesh.textContent = `${online} of 4 online · ${reroutes} reroutes`;
      }
    };
  }

  // 04 GhostKey: placeholders cross the proxy and become real keys, out of the agent's sight.
  function ghost() {
    const lanes = [
      ['GHOST::openai-prod', 'sk-proj-••••••7f3a'],
      ['GHOST::stripe-live', 'sk_live_••••••91cd'],
      ['GHOST::github-ci', 'ghp_••••••••e20b']
    ];
    const tokens = [];
    let spawn = 0, swapped = 0;
    return {
      step(ctx, W, H, dt) {
        ctx.fillStyle = palette['paper-2']; ctx.fillRect(0, 0, W, H);
        const mid = W * 0.52;
        // zones
        ctx.font = mono(10.5);
        ctx.fillStyle = palette.muted;
        ctx.fillText('AGENT · sees ghosts', 14, 22);
        ctx.fillText('API · gets keys', W - 14 - ctx.measureText('API · gets keys').width, 22);
        ctx.fillStyle = palette.route; ctx.globalAlpha = 0.08; ctx.fillRect(mid, 0, W - mid, H); ctx.globalAlpha = 1;
        ctx.strokeStyle = palette.ink; ctx.lineWidth = 1.5; ctx.setLineDash([6, 4]);
        ctx.beginPath(); ctx.moveTo(mid, 34); ctx.lineTo(mid, H - 14); ctx.stroke(); ctx.setLineDash([]);
        ctx.save(); ctx.translate(mid - 6, H / 2); ctx.rotate(-Math.PI / 2);
        ctx.fillStyle = palette.ink; ctx.textAlign = 'center'; ctx.fillText('GHOSTKEY PROXY · TLS', 0, 0); ctx.restore();

        const laneY = i => H * (0.3 + i * 0.22);
        lanes.forEach((_, i) => {
          ctx.strokeStyle = palette.line; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(14, laneY(i) + 8); ctx.lineTo(W - 14, laneY(i) + 8); ctx.stroke();
        });
        spawn -= dt;
        if (spawn < 0) { spawn = 1100 + Math.random() * 600; tokens.push({ lane: Math.floor(Math.random() * 3), x: -160, done: false }); }
        ctx.font = mono(W < 420 ? 9.5 : 11.5);
        for (let i = tokens.length - 1; i >= 0; i--) {
          const t = tokens[i];
          t.x += dt * 0.07;
          if (t.x > W + 20) { tokens.splice(i, 1); continue; }
          const [g, real] = lanes[t.lane];
          const crossed = t.x > mid;
          if (crossed && !t.done) { t.done = true; swapped++; }
          const text = crossed ? real : g;
          const w = ctx.measureText(text).width;
          const x = crossed ? t.x : Math.min(t.x, mid - 4) - w;
          const y = laneY(t.lane);
          ctx.fillStyle = crossed ? palette.route : palette.paper;
          ctx.strokeStyle = crossed ? palette.route : palette.ink;
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.rect(x - 6, y - 12, w + 12, 20); crossed ? ctx.fill() : (ctx.fill(), ctx.stroke());
          ctx.fillStyle = crossed ? palette.paper : palette.ink;
          ctx.fillText(text, x, y + 2);
          if (!crossed && t.x > mid - 4) t.x = mid + 1; // hand over at the line
        }
        ctx.font = mono(10);
        ctx.fillStyle = palette.muted;
        ctx.fillText('agent.log  → Authorization: Bearer GHOST::…', 14, H - 16);
        labels.ghost.textContent = `${swapped} swapped · 0 secrets seen by agent`;
      }
    };
  }

  const makers = { multiverse, town, mesh, ghost };
  $$('canvas[data-plate]').forEach(c => plate(c, makers[c.dataset.plate]));
  /* ---------- the ride: a scroll-driven side-scroller, Mumbai to Bengaluru ---------- */

  (() => {
    const sec = $('#ride');
    if (!sec) return;
    const cv = $('#ride-canvas'), ctx = cv.getContext('2d');
    const cards = $$('.chapter', sec), stripBtns = $$('.strip button', sec);
    const stripFill = $('.strip-fill', sec), hint = $('.ride-hint', sec);
    const gSpeed = $('#g-speed'), gDate = $('#g-date'), gPlace = $('#g-place'), gTrip = $('#g-trip');
    const gNeedle = $('#g-needle'), gmDot = $('#gm-dot'), leg1 = $('#gm-leg1'), leg2 = $('#gm-leg2');

    const WORLD = 15000;
    const CH = [0, 0.15, 0.47, 0.61, 0.73, 1]; // Mumbai, Ghats, Pune, the drive south, Bengaluru
    const X = f => f * WORLD;
    const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    const hash = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
    const n1 = (x, seed) => noise(x, seed * 1.37, 0.5);
    const font = (px, w = 500, fam = '"IBM Plex Mono", ui-monospace, monospace') => `${w} ${px.toFixed(1)}px ${fam}`;
    const SANS = '"IBM Plex Sans", system-ui, sans-serif', SERIF = '"Instrument Serif", Georgia, serif';
    const piecewise = (pts, f) => {
      for (let i = 1; i < pts.length; i++) if (f <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], (f - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]));
      return pts[pts.length - 1][1];
    };
    const NIGHT = [[0, 0.78], [0.05, 0.6], [0.13, 0.04], [0.56, 0], [0.64, 0.22], [0.71, 0.58], [0.76, 0.82], [0.9, 0.9], [1, 0.9]];
    const DATES = [[0, 2020.5], [0.15, 2021.37], [0.47, 2024.99], [0.61, 2026.25], [0.73, 2026.37], [0.9, 2026.92], [1, 2026.92]];
    const MONTHS = 'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' ');
    const SIGN_GREEN = '#1d5a43', SIGN_YELLOW = '#e6b417', SIGN_WHITE = '#f6f3ea', WARM = '#ffc865';

    // which landscape we're in: home coast, ghats, city, highway, garden city
    const BLEND = 460;
    function env(x) {
      const w = [];
      for (let i = 0; i < 5; i++) {
        const a = X(CH[i]), b = X(CH[i + 1]);
        w.push((i === 0 ? 1 : smooth(a - BLEND, a + BLEND, x)) - (i === 4 ? 0 : smooth(b - BLEND, b + BLEND, x)));
      }
      return w;
    }
    // Sahyadri mesas: quantise the noise into flat tops with steep scarps
    function terrace(v) { const t = v * 3, f = Math.floor(t), r = t - f; return (f + smooth(0.55, 0.95, r)) / 3; }
    function ridgeH(lx, ex, seed) {
      const w = env(ex);
      const a = n1(lx * 0.0024, seed), b = n1(lx * 0.0008, seed + 7);
      const ghats = 0.18 + 0.82 * terrace(clamp(0.5 + b * 1.6 + a * 0.35, 0, 0.999));
      return w[0] * (0.05 + 0.05 * a) + w[1] * ghats + w[2] * (0.2 + 0.14 * b) +
        w[3] * (0.3 + 0.24 * b + 0.06 * a) + w[4] * (0.15 + 0.1 * b);
    }
    const bump = x => 1.6 * Math.sin(x * 0.011) + 1.1 * Math.sin(x * 0.037 + 1.3) + 1.4 * n1(x * 0.02, 9);

    // ---- roadside objects, in journey order ----
    const objs = [];
    const add = (f, type, d = {}) => objs.push({ x: X(f), type, ...d });
    add(-0.012, 'garage');
    add(0.035, 'stake', { t: 'COVID-19 TRACKER', s: 'PWA · 2020' });
    add(0.065, 'stake', { t: 'FACE LANDMARKS', s: 'TensorFlow.js' });
    add(0.095, 'stake', { t: 'MERN-G SOCIAL', s: 'React · GraphQL' });
    add(0.152, 'city', { t: 'PUNE', s: 'पुणे' });
    add(0.195, 'board', { t: 'LOGITECH', l1: 'Telemetry dashboards and', l2: 'distributed caching', s: 'VUE · MOLECULER · NODE' });
    add(0.243, 'trophy', { t: '2022', s: 'EMPLOYEE OF THE YEAR' });
    add(0.285, 'board', { t: 'BENTLEY SYSTEMS', l1: 'Offshore team for a', l2: 'multi-instance LMS', s: 'NEXT.JS · REACT' });
    add(0.333, 'board', { t: 'ARTHFC', l1: 'Lending app with', l2: 'end-to-end encryption', s: 'REACT NATIVE · .NET' });
    add(0.378, 'trophy', { t: '2023', s: 'TEAM PLAYER OF THE YEAR' });
    add(0.42, 'board', { t: 'RESUME ANALYZER', l1: 'Local LLMs at', l2: 'zero API cost', s: 'LANGCHAIN · NODE' });
    add(0.5, 'clinic');
    add(0.552, 'board', { t: 'HEALTHMACHINE', l1: 'React on the web, RN on', l2: 'phones, Rails underneath', s: 'KOTLIN · SWIFT BRIDGES' });
    add(0.588, 'board', { t: 'CLAUDE + GEMINI', l1: 'in the build loop:', l2: 'scaffolds, tests, refactors', s: 'AI-ASSISTED DELIVERY' });
    add(0.618, 'nh');
    for (let f = 0.638; f < 0.722; f += 0.0125) add(f, 'mile', { km: Math.round(840 * (1 - (f - 0.618) / (0.732 - 0.618))) });
    add(0.737, 'city', { t: 'BENGALURU', s: 'ಬೆಂಗಳೂರು' });
    add(0.768, 'board', { t: 'KIMBERLY-CLARK', l1: 'formerly Kenvue', l2: 'Agentic App Development', s: 'SENIOR ANALYST' });
    add(0.805, 'wraps');
    add(0.845, 'board', { t: '+25% VELOCITY', l1: 'on top of', l2: 'GitHub Copilot', s: 'MASTRA · LANGGRAPH · MCP' });

    const CONST = [
      { n: 'PANTHEON', fx: 0.42, fy: 0.17 }, { n: 'MULTIVERSE', fx: 0.6, fy: 0.11 },
      { n: 'INFERN', fx: 0.68, fy: 0.36 }, { n: 'GHOSTKEY', fx: 0.49, fy: 0.36 },
      { n: 'OUROBOROS', fx: 0.63, fy: 0.52 }, { n: 'STILL', fx: 0.4, fy: 0.5 }, { n: 'BRAINBYTE', fx: 0.71, fy: 0.21 }
    ].map((c, i) => ({ ...c, at: 0.904 + i * 0.011, pts: Array.from({ length: 4 + (i % 3) }, (_, j) => [(hash(i * 9 + j) - 0.5) * 120, (hash(i * 7 + j + 0.5) - 0.5) * 60]) }));

    let W = 0, H = 0, dpr = 1, u = 1, bs = 1, gy = 0, bx = 0, stars = [];
    const WF_STOP = 0.9; // the ride ends here, in Bengaluru
    const wfOf = p => p < P_MOUNT ? 0 : p < P_STOP ? (p - P_MOUNT) / (P_STOP - P_MOUNT) * WF_STOP : WF_STOP;
    let pT = 0, pS = 0, dist = 0, speed = 0, wheelA = 0, last = 0, running = false, puffT = 0;
    const body = { y: 0, vy: 0, a: 0, va: 0, init: false };
    const puffs = [];
    let C = {}; // per-frame colours

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      const narrow = W < 820;
      u = clamp(Math.min(W / 1300, H / 820), 0.62, 1.25);
      bs = u * (narrow ? 1.35 : 1.6);
      gy = H * (narrow ? 0.7 : 0.75);
      bx = W * (narrow ? 0.26 : 0.36);
      stars = Array.from({ length: 140 }, (_, i) => ({ x: hash(i + 0.1) * W, y: hash(i + 0.2) * gy * 0.85, r: 0.5 + hash(i + 0.3) * 1.3, t: hash(i + 0.4) * 6 }));
      body.init = false;
    }

    // ---- colours: the stage keeps its own clock, so day turns to night as you ride ----
    function colours(f) {
      const n = piecewise(NIGHT, f);
      const dark = isDark();
      const bgD = hexToRgb(palette.paper), lnD = hexToRgb(palette.ink);
      const bgN = dark ? [7, 10, 14] : [17, 22, 32], lnN = dark ? lnD : [232, 228, 214];
      const bg = mix(bgD, bgN, n), ln = mix(lnD, lnN, n);
      const dusk = Math.max(smooth(0.6, 0.67, f) * (1 - smooth(0.71, 0.76, f)), smooth(0.02, 0.07, f) * (1 - smooth(0.1, 0.14, f)) * 0.7);
      C = {
        n, dusk, bg, ln,
        BG: rgb(bg), L: a => `rgba(${ln[0]},${ln[1]},${ln[2]},${a})`,
        T: t => rgb(mix(bg, ln, t)), route: palette.route, forest: palette.forest
      };
    }

    // ---- physics: critically-ish damped follow of the scroll, spring-damper suspension ----
    function physics(dt) {
      pS = reduced ? pT : pS + (pT - pS) * (1 - Math.exp(-dt / 260));
      if (Math.abs(pT - pS) * WORLD < 1.5) pS = pT;
      const prev = dist;
      dist = wfOf(pS) * WORLD;
      const v = (dist - prev) / dt * 1000;
      const accel = (v - speed) / dt;
      speed = lerp(speed, v, 1 - Math.exp(-dt / 140));
      const R = 21 * bs;
      wheelA += (dist - prev) * u / R;

      const wb = 96 * bs;
      const yr = laneY(dist) - R, yf = laneY(dist + wb / u) - R;
      const ty = yr, ta = Math.atan2(yf - yr, wb) - clamp(accel * 0.002, -0.05, 0.05);
      if (!body.init) { body.y = ty; body.a = ta; body.vy = body.va = 0; body.init = true; }
      for (let t = 0; t < dt; t += 4) { // substeps keep the explicit integrator stable
        const h = Math.min(4, dt - t);
        body.vy += (0.0016 * (ty - body.y) - 0.04 * body.vy) * h; body.y += body.vy * h;
        body.va += (0.0016 * (ta - body.a) - 0.04 * body.va) * h; body.a += body.va * h;
      }
      return { yr, yf, wb };
    }
    const laneY = x => gy + 19 * u + bump(x) * u * 0.7;

    // ---- drawing helpers ----
    const sxOf = (wx, k = 1) => bx + (wx - dist * k) * u;
    function line(x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
    function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }

    function drawSky(f, now) {
      ctx.fillStyle = C.BG; ctx.fillRect(0, 0, W, H);
      if (C.dusk > 0.01) {
        const g = ctx.createLinearGradient(0, gy * 0.2, 0, gy);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(1, `rgba(232,110,60,${(0.32 * C.dusk).toFixed(3)})`);
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, gy);
      }
      if (C.n > 0.25) {
        const a = (C.n - 0.25) / 0.75;
        const drift = (dist * 0.01) % W;
        stars.forEach(s => {
          const tw = 0.55 + 0.45 * Math.sin(now * 0.002 + s.t);
          ctx.fillStyle = C.L((a * tw * 0.85).toFixed(3));
          ctx.fillRect(((s.x - drift + W) % W), s.y, s.r, s.r);
        });
      }
      // sun by day, moon by night
      const sf = clamp(f / 0.74, 0, 1);
      const elev = piecewise([[0, -0.25], [0.15, 0.55], [0.45, 0.95], [0.75, 0.6], [0.9, 0.12], [1, -0.3]], sf);
      if (elev > -0.2 && C.n < 0.7) {
        const sx = W * (0.18 + sf * 0.62), sy = gy - elev * gy * 0.62, r = 30 * u;
        ctx.fillStyle = C.dusk > 0.2 ? `rgba(232,96,50,${0.85})` : C.T(0.06);
        ctx.strokeStyle = C.L(0.5); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      if (C.n > 0.45) {
        const a = (C.n - 0.45) / 0.55, mx = W * 0.54, my = gy * 0.13, r = 18 * u;
        ctx.globalAlpha = a;
        ctx.fillStyle = C.L(0.9); ctx.beginPath(); ctx.arc(mx, my, r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = C.BG; ctx.beginPath(); ctx.arc(mx + r * 0.45, my - r * 0.2, r * 0.92, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }
    }

    function drawConstellations(now) {
      CONST.forEach((c, i) => {
        const a = smooth(c.at - 0.004, c.at + 0.012, pS);
        if (a <= 0) return;
        const cx = W * c.fx, cy = gy * c.fy * 1.4;
        ctx.strokeStyle = C.L((0.35 * a).toFixed(3)); ctx.lineWidth = 1;
        ctx.setLineDash([2, 3]);
        ctx.beginPath();
        c.pts.forEach(([x, y], j) => { const px = cx + x * u, py = cy + y * u; j ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
        ctx.stroke(); ctx.setLineDash([]);
        c.pts.forEach(([x, y], j) => {
          const tw = 0.7 + 0.3 * Math.sin(now * 0.003 + i + j);
          ctx.fillStyle = j === 0 ? C.route : C.L((a * tw).toFixed(3));
          ctx.beginPath(); ctx.arc(cx + x * u, cy + y * u, (j === 0 ? 2.6 : 1.8) * u, 0, Math.PI * 2); ctx.fill();
        });
        ctx.font = font(9.5 * u); ctx.fillStyle = C.L((0.75 * a).toFixed(3));
        ctx.fillText(c.n, cx + c.pts[0][0] * u + 7 * u, cy + c.pts[0][1] * u - 6 * u);
      });
    }

    function drawRidge(k, seed, base, amp, fillT, lineA, contours) {
      const step = 5, pts = [];
      for (let sx = -step; sx <= W + step; sx += step) {
        const lx = dist * k + (sx - bx) / u;
        pts.push(sx, base - ridgeH(lx, dist + (sx - bx) / u * 0.5, seed) * amp);
      }
      ctx.beginPath(); ctx.moveTo(-step, H);
      for (let i = 0; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
      ctx.lineTo(W + step, H); ctx.closePath();
      ctx.fillStyle = C.T(fillT); ctx.fill();
      for (let c = 0; c <= contours; c++) {
        ctx.strokeStyle = C.L((lineA * (c ? 0.45 / c : 1)).toFixed(3)); ctx.lineWidth = c ? 0.8 : 1.3;
        ctx.beginPath();
        for (let i = 0; i < pts.length; i += 2) { const y = pts[i + 1] + c * 9 * u; i ? ctx.lineTo(pts[i], y) : ctx.moveTo(pts[i], y); }
        ctx.stroke();
      }
    }

    function drawSea() {
      const w = env(dist)[0];
      if (w < 0.02) return;
      ctx.strokeStyle = C.L((0.28 * w).toFixed(3)); ctx.lineWidth = 1;
      for (let i = 0; i < 5; i++) {
        const y = gy - 40 * u + i * 8 * u, off = (dist * 0.15 * (1 + i * 0.3)) % (40 * u);
        ctx.setLineDash([10 * u + i * 3 * u, 22 * u]); ctx.lineDashOffset = off;
        line(0, y, W, y);
      }
      ctx.setLineDash([]); ctx.lineDashOffset = 0;
    }

    function drawSkyline(now) {
      const k = 0.55, cell = 44;
      const left = dist * k + (-bx) / u, right = dist * k + (W - bx) / u;
      for (let c = Math.floor(left / cell) - 3; c <= Math.ceil(right / cell); c++) {
        const sx = bx + (c * cell - dist * k) * u;
        const w = env(dist + (sx - bx) / u * 0.5);
        const city = w[0] * 0.9 + w[2] + w[4] * 0.85;
        if (city < 0.05) continue;
        const r = hash(c);
        if (r > 0.25 + city * 0.6) continue;
        const base = gy - 2 * u;
        if (w[4] > 0.5 && hash(c + 0.9) < 0.45) { // garden city: rain trees between the glass
          const th = (22 + hash(c + 0.2) * 18) * u;
          ctx.strokeStyle = C.L(0.6); ctx.lineWidth = 1.5 * u; line(sx, base, sx, base - th);
          ctx.fillStyle = C.T(0.1); ctx.strokeStyle = C.L(0.55); ctx.lineWidth = 1;
          for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.ellipse(sx + (j - 1) * 11 * u, base - th - (j === 1 ? 8 : 0) * u, 15 * u, 10 * u, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
          continue;
        }
        const tall = w[0] > 0.5 ? 1.6 : w[4] > 0.5 ? 1.25 : 1;
        const bw = (24 + hash(c + 0.3) * 26) * u, bh = (34 + hash(c + 0.7) * 96 * tall) * u * Math.min(1, city * 1.3);
        ctx.fillStyle = C.T(0.05); ctx.strokeStyle = C.L(0.5); ctx.lineWidth = 1;
        ctx.fillRect(sx, base - bh, bw, bh); ctx.strokeRect(sx + 0.5, base - bh + 0.5, bw, bh);
        for (let wy = base - bh + 7 * u; wy < base - 8 * u; wy += 10 * u) {
          for (let wx = sx + 5 * u; wx < sx + bw - 5 * u; wx += 7 * u) {
            const lit = hash(wx * 0.37 + wy * 0.11 + c) < 0.42;
            if (C.n > 0.35 && lit) { ctx.fillStyle = `rgba(255,200,101,${(0.85 * (C.n - 0.35) / 0.65).toFixed(3)})`; ctx.fillRect(wx, wy, 2.6 * u, 3.6 * u); }
            else if (C.n < 0.5 && hash(wx + wy) < 0.3) { ctx.fillStyle = C.L(0.18); ctx.fillRect(wx, wy, 2.6 * u, 3.6 * u); }
          }
        }
      }
    }

    // ---- roadside objects ----
    const G = () => gy + 1 * u;
    function posts(sx, half, h) { ctx.strokeStyle = C.L(0.85); ctx.lineWidth = 2 * u; line(sx - half, G(), sx - half, G() - h); line(sx + half, G(), sx + half, G() - h); }
    const draw = {
      garage(o, sx) {
        const w = 180 * u, h = 84 * u, x = sx - w * 0.75, b = G();
        ctx.fillStyle = C.T(0.06); ctx.strokeStyle = C.L(0.9); ctx.lineWidth = 1.3 * u;
        ctx.beginPath(); ctx.moveTo(x, b); ctx.lineTo(x, b - h); ctx.lineTo(x + w / 2, b - h - 26 * u); ctx.lineTo(x + w, b - h); ctx.lineTo(x + w, b); ctx.closePath(); ctx.fill(); ctx.stroke();
        const dx = x + 26 * u, dw = 92 * u, dh = 64 * u;
        ctx.fillStyle = C.T(0.16); ctx.fillRect(dx, b - dh, dw, dh); ctx.strokeRect(dx, b - dh, dw, dh);
        ctx.strokeStyle = C.L(0.5); ctx.lineWidth = 1;
        for (let i = 1; i < 5; i++) line(dx, b - dh + i * 4 * u, dx + dw, b - dh + i * 4 * u);
        // bulb
        const lx = dx + dw * 0.55, ly = b - dh + 30 * u;
        line(lx, b - dh + 18 * u, lx, ly - 4 * u);
        if (C.n > 0.2) {
          const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, 46 * u);
          g.addColorStop(0, `rgba(255,200,101,${(0.55 * C.n).toFixed(3)})`); g.addColorStop(1, 'rgba(255,200,101,0)');
          ctx.fillStyle = g; ctx.fillRect(lx - 46 * u, ly - 46 * u, 92 * u, 92 * u);
        }
        ctx.fillStyle = C.n > 0.2 ? WARM : C.L(0.8); ctx.beginPath(); ctx.arc(lx, ly, 3.4 * u, 0, Math.PI * 2); ctx.fill();
        // workbench with a laptop
        ctx.strokeStyle = C.L(0.8); ctx.lineWidth = 1.4 * u;
        line(dx + 8 * u, b - 18 * u, dx + 44 * u, b - 18 * u); line(dx + 12 * u, b - 18 * u, dx + 12 * u, b); line(dx + 40 * u, b - 18 * u, dx + 40 * u, b);
        ctx.fillStyle = C.n > 0.2 ? 'rgba(140,200,255,0.8)' : C.L(0.5);
        ctx.beginPath(); ctx.moveTo(dx + 18 * u, b - 18 * u); ctx.lineTo(dx + 22 * u, b - 30 * u); ctx.lineTo(dx + 34 * u, b - 30 * u); ctx.lineTo(dx + 32 * u, b - 18 * u); ctx.fill();
        ctx.font = font(9 * u, 500); ctx.fillStyle = C.L(0.75);
        ctx.fillText('MUMBAI · 2020', dx, b - dh - 8 * u);
      },
      stake(o, sx) {
        const h = 50 * u;
        ctx.strokeStyle = C.L(0.85); ctx.lineWidth = 1.6 * u; line(sx, G(), sx, G() - h);
        ctx.font = font(10 * u, 600); const tw = ctx.measureText(o.t).width;
        ctx.font = font(8.5 * u); const sw = ctx.measureText(o.s).width;
        const w = Math.max(tw, sw) + 16 * u, top = G() - h - 32 * u;
        ctx.fillStyle = SIGN_WHITE; ctx.strokeStyle = C.L(0.9); ctx.lineWidth = 1.2 * u;
        rr(sx - w / 2, top, w, 32 * u, 3 * u); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#1c1b17'; ctx.font = font(10 * u, 600); ctx.fillText(o.t, sx - w / 2 + 8 * u, top + 14 * u);
        ctx.fillStyle = '#b8401c'; ctx.font = font(8.5 * u); ctx.fillText(o.s, sx - w / 2 + 8 * u, top + 26 * u);
      },
      city(o, sx) {
        ctx.font = font(28 * u, 400, SERIF); const tw = ctx.measureText(o.t).width;
        const w = tw + 40 * u, h = 58 * u, top = G() - 52 * u - h;
        posts(sx, w * 0.3, 52 * u);
        ctx.fillStyle = SIGN_YELLOW; ctx.strokeStyle = '#1c1b17'; ctx.lineWidth = 1.4 * u;
        rr(sx - w / 2, top, w, h, 4 * u); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#1c1b17'; ctx.fillText(o.t, sx - tw / 2, top + 30 * u);
        ctx.font = font(15 * u, 500, 'system-ui, sans-serif'); const sw = ctx.measureText(o.s).width;
        ctx.fillText(o.s, sx - sw / 2, top + 50 * u);
      },
      board(o, sx) {
        ctx.font = font(13 * u, 600); const tw = ctx.measureText(o.t).width;
        ctx.font = font(11 * u, 400, SANS); const w1 = Math.max(ctx.measureText(o.l1).width, ctx.measureText(o.l2).width);
        ctx.font = font(8.5 * u); const sw = ctx.measureText(o.s).width;
        const w = Math.max(tw, w1, sw) + 30 * u, h = 76 * u, top = G() - 60 * u - h;
        posts(sx, w * 0.32, 60 * u);
        ctx.fillStyle = SIGN_GREEN; rr(sx - w / 2, top, w, h, 5 * u); ctx.fill();
        ctx.strokeStyle = 'rgba(246,243,234,0.9)'; ctx.lineWidth = 1.2 * u; rr(sx - w / 2 + 4 * u, top + 4 * u, w - 8 * u, h - 8 * u, 3 * u); ctx.stroke();
        const x = sx - w / 2 + 15 * u;
        ctx.fillStyle = SIGN_WHITE; ctx.font = font(13 * u, 600); ctx.fillText(o.t, x, top + 22 * u);
        ctx.font = font(11 * u, 400, SANS); ctx.globalAlpha = 0.92; ctx.fillText(o.l1, x, top + 39 * u); ctx.fillText(o.l2, x, top + 53 * u); ctx.globalAlpha = 1;
        ctx.fillStyle = SIGN_YELLOW; ctx.font = font(8.5 * u); ctx.fillText(o.s, x, top + 67 * u);
      },
      trophy(o, sx) {
        const b = G();
        ctx.fillStyle = C.T(0.08); ctx.strokeStyle = C.L(0.9); ctx.lineWidth = 1.2 * u;
        ctx.fillRect(sx - 20 * u, b - 24 * u, 40 * u, 24 * u); ctx.strokeRect(sx - 20 * u, b - 24 * u, 40 * u, 24 * u);
        ctx.fillRect(sx - 12 * u, b - 32 * u, 24 * u, 8 * u); ctx.strokeRect(sx - 12 * u, b - 32 * u, 24 * u, 8 * u);
        ctx.fillStyle = SIGN_YELLOW; ctx.strokeStyle = '#1c1b17';
        ctx.beginPath();
        ctx.moveTo(sx - 18 * u, b - 74 * u); ctx.lineTo(sx + 18 * u, b - 74 * u);
        ctx.quadraticCurveTo(sx + 16 * u, b - 46 * u, sx + 3 * u, b - 42 * u); ctx.lineTo(sx + 3 * u, b - 36 * u); ctx.lineTo(sx + 9 * u, b - 32 * u);
        ctx.lineTo(sx - 9 * u, b - 32 * u); ctx.lineTo(sx - 3 * u, b - 36 * u); ctx.lineTo(sx - 3 * u, b - 42 * u);
        ctx.quadraticCurveTo(sx - 16 * u, b - 46 * u, sx - 18 * u, b - 74 * u); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(sx - 18 * u, b - 64 * u, 7 * u, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
        ctx.beginPath(); ctx.arc(sx + 18 * u, b - 64 * u, 7 * u, -Math.PI * 0.5, Math.PI * 0.5); ctx.stroke();
        ctx.fillStyle = '#1c1b17'; ctx.font = font(10 * u, 600); const yw = ctx.measureText(o.t).width; ctx.fillText(o.t, sx - yw / 2, b - 9 * u);
        ctx.fillStyle = C.L(0.85); ctx.font = font(8.5 * u, 500); const sw = ctx.measureText(o.s).width;
        ctx.fillText(o.s, sx - sw / 2, b - 84 * u);
        ctx.fillStyle = C.route; ctx.fillText('★', sx - 4 * u, b - 96 * u);
      },
      clinic(o, sx, now) {
        const b = G(), w = 150 * u, h = 128 * u, x = sx - w / 2;
        ctx.fillStyle = C.T(0.06); ctx.strokeStyle = C.L(0.9); ctx.lineWidth = 1.3 * u;
        ctx.fillRect(x, b - h, w, h); ctx.strokeRect(x, b - h, w, h);
        ctx.fillStyle = C.T(0.12); ctx.fillRect(x, b - h, w, 22 * u); ctx.strokeRect(x, b - h, w, 22 * u);
        ctx.fillStyle = C.L(0.9); ctx.font = font(9.5 * u, 600); ctx.fillText('AVEGEN HEALTH', x + 10 * u, b - h + 15 * u);
        ctx.fillStyle = C.route; const cx = x + w - 18 * u, cy = b - h + 11 * u;
        ctx.fillRect(cx - 2.5 * u, cy - 7 * u, 5 * u, 14 * u); ctx.fillRect(cx - 7 * u, cy - 2.5 * u, 14 * u, 5 * u);
        for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
          const lit = C.n > 0.3 && hash(r * 7 + c) < 0.5;
          ctx.fillStyle = lit ? WARM : C.L(0.22); ctx.fillRect(x + 12 * u + c * 22 * u, b - h + 34 * u + r * 20 * u, 10 * u, 11 * u);
        }
        // the phone billboard: an app screen that keeps updating
        const px = sx + 118 * u, ph = 84 * u, pw = 46 * u, top = b - 58 * u - ph;
        ctx.strokeStyle = C.L(0.85); ctx.lineWidth = 2 * u; line(px, b, px, b - 58 * u);
        ctx.fillStyle = '#1c1b17'; rr(px - pw / 2, top, pw, ph, 7 * u); ctx.fill();
        ctx.fillStyle = SIGN_WHITE; rr(px - pw / 2 + 4 * u, top + 8 * u, pw - 8 * u, ph - 16 * u, 3 * u); ctx.fill();
        ctx.fillStyle = C.route; ctx.fillRect(px - pw / 2 + 8 * u, top + 14 * u, 18 * u, 4 * u);
        const beat = (now * 0.004) % (Math.PI * 2);
        ctx.strokeStyle = C.route; ctx.lineWidth = 1.4 * u; ctx.beginPath();
        for (let i = 0; i <= 28; i++) {
          const t = i / 28, xx = px - pw / 2 + 7 * u + t * (pw - 14 * u);
          const spike = Math.exp(-Math.pow(((t * 6 + beat) % 2) - 1, 2) * 40);
          const yy = top + 34 * u - spike * 9 * u;
          i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy);
        }
        ctx.stroke();
        ctx.fillStyle = 'rgba(28,27,23,0.25)';
        for (let i = 0; i < 4; i++) ctx.fillRect(px - pw / 2 + 8 * u, top + 46 * u + i * 7 * u, (pw - 16 * u) * (0.5 + hash(i) * 0.5), 3 * u);
      },
      nh(o, sx) {
        const w = 236 * u, h = 96 * u, top = G() - 70 * u - h;
        posts(sx, w * 0.33, 70 * u);
        ctx.fillStyle = SIGN_GREEN; rr(sx - w / 2, top, w, h, 6 * u); ctx.fill();
        ctx.strokeStyle = 'rgba(246,243,234,0.9)'; ctx.lineWidth = 1.4 * u; rr(sx - w / 2 + 5 * u, top + 5 * u, w - 10 * u, h - 10 * u, 4 * u); ctx.stroke();
        const shx = sx - w / 2 + 18 * u, shy = top + 18 * u;
        ctx.fillStyle = SIGN_YELLOW; ctx.beginPath();
        ctx.moveTo(shx, shy); ctx.lineTo(shx + 40 * u, shy); ctx.lineTo(shx + 40 * u, shy + 30 * u); ctx.quadraticCurveTo(shx + 20 * u, shy + 50 * u, shx, shy + 30 * u); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#1c1b17'; ctx.font = font(8 * u, 600); ctx.fillText('NH', shx + 14 * u, shy + 12 * u);
        ctx.font = font(15 * u, 600); ctx.fillText('48', shx + 10 * u, shy + 29 * u);
        ctx.fillStyle = SIGN_WHITE; ctx.font = font(18 * u, 600); ctx.fillText('BENGALURU', shx + 54 * u, shy + 16 * u);
        ctx.font = font(13 * u, 500); ctx.fillText('840 km  →', shx + 54 * u, shy + 34 * u);
        ctx.fillStyle = SIGN_YELLOW; ctx.font = font(8.5 * u); ctx.fillText('SATARA · KOLHAPUR · BELAGAVI', shx + 2 * u, top + h - 14 * u);
      },
      mile(o, sx) {
        const b = G(), w = 26 * u, h = 30 * u, r = w / 2;
        ctx.fillStyle = SIGN_WHITE; ctx.strokeStyle = C.L(0.9); ctx.lineWidth = 1.1 * u;
        ctx.beginPath(); ctx.moveTo(sx - r, b); ctx.lineTo(sx - r, b - h); ctx.arc(sx, b - h, r, Math.PI, 0); ctx.lineTo(sx + r, b); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = SIGN_YELLOW; ctx.beginPath(); ctx.arc(sx, b - h, r - 1, Math.PI, 0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#1c1b17'; ctx.font = font(6.5 * u, 600); ctx.fillText('48', sx - 4.5 * u, b - h - 3 * u);
        ctx.font = font(6 * u, 500); ctx.fillText('BLR', sx - 6 * u, b - h + 10 * u);
        ctx.font = font(9 * u, 600); const kw = ctx.measureText(o.km).width; ctx.fillText(o.km, sx - kw / 2, b - h + 23 * u);
      },
      wraps(o, sx, now) {
        const b = G(), cy = b - 50 * u, top = b - 74 * u;
        const orbs = ['plan', 'build', 'review', 'verify', 'learn'].map((label, i) => {
          const a = now * 0.0007 * (1 + i * 0.13) + i * 1.2566;
          return { label, x: sx + Math.cos(a) * 110 * u, y: cy - 22 * u + Math.sin(a) * 30 * u, front: Math.sin(a) > 0 };
        });
        const orb = p => {
          ctx.strokeStyle = C.L(0.35); ctx.setLineDash([2, 3]); line(p.x, p.y, sx, top + 8 * u); ctx.setLineDash([]);
          if (C.n > 0.3) {
            const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 16 * u);
            g.addColorStop(0, 'rgba(255,106,61,0.55)'); g.addColorStop(1, 'rgba(255,106,61,0)');
            ctx.fillStyle = g; ctx.fillRect(p.x - 16 * u, p.y - 16 * u, 32 * u, 32 * u);
          }
          ctx.fillStyle = C.route; ctx.beginPath(); ctx.arc(p.x, p.y, (p.front ? 5 : 3.6) * u, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = C.L(p.front ? 0.8 : 0.4); ctx.font = font(8 * u); ctx.fillText(p.label, p.x + 8 * u, p.y + 3 * u);
        };
        orbs.filter(p => !p.front).forEach(orb);
        // the thing under the tarp
        ctx.fillStyle = C.T(0.14); ctx.strokeStyle = C.L(0.9); ctx.lineWidth = 1.3 * u;
        ctx.beginPath(); ctx.moveTo(sx - 64 * u, b);
        ctx.bezierCurveTo(sx - 66 * u, b - 50 * u, sx - 34 * u, top, sx + 4 * u, top);
        ctx.bezierCurveTo(sx + 44 * u, top - 2 * u, sx + 62 * u, b - 40 * u, sx + 66 * u, b);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = C.L(0.4); ctx.lineWidth = 1;
        for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(sx + i * 22 * u, top + 6 * u + Math.abs(i) * 6 * u); ctx.quadraticCurveTo(sx + i * 26 * u, b - 30 * u, sx + i * 30 * u, b); ctx.stroke(); }
        ctx.fillStyle = C.route; rr(sx - 36 * u, b - 34 * u, 72 * u, 16 * u, 2 * u); ctx.fill();
        ctx.fillStyle = SIGN_WHITE; ctx.font = font(8 * u, 600); ctx.fillText('UNDER WRAPS', sx - 30 * u, b - 23 * u);
        orbs.filter(p => p.front).forEach(orb);
      },
      lamp(o, sx) {
        const b = G(), h = 118 * u;
        ctx.strokeStyle = C.L(0.7); ctx.lineWidth = 1.6 * u;
        ctx.beginPath(); ctx.moveTo(sx, b); ctx.lineTo(sx, b - h); ctx.quadraticCurveTo(sx, b - h - 10 * u, sx + 20 * u, b - h - 8 * u); ctx.stroke();
        ctx.fillStyle = C.L(0.85); ctx.fillRect(sx + 16 * u, b - h - 10 * u, 12 * u, 4 * u);
        if (C.n > 0.35) {
          const a = (C.n - 0.35) / 0.65, lx = sx + 22 * u, ly = b - h - 5 * u;
          ctx.fillStyle = `rgba(255,200,101,${(0.16 * a).toFixed(3)})`;
          ctx.beginPath(); ctx.moveTo(lx - 5 * u, ly); ctx.lineTo(lx + 5 * u, ly); ctx.lineTo(lx + 46 * u, b + 26 * u); ctx.lineTo(lx - 46 * u, b + 26 * u); ctx.fill();
          ctx.fillStyle = WARM; ctx.beginPath(); ctx.arc(lx, ly + 1 * u, 2.6 * u, 0, Math.PI * 2); ctx.fill();
        }
      }
    };
    // lamps line the city stretches
    for (let x = 200; x < WORLD; x += 320) {
      const w = env(x);
      if (w[0] + w[2] + w[4] > 0.8 && !objs.some(o => Math.abs(o.x - x) < 170)) objs.push({ x, type: 'lamp' });
    }
    objs.sort((a, b) => a.x - b.x);

    function drawObjects(now) {
      const left = dist - (bx + 400 * u) / u, right = dist + (W - bx + 400 * u) / u;
      for (const o of objs) if (o.x > left && o.x < right) draw[o.type](o, sxOf(o.x), now);
    }

    function drawRoad() {
      const top = gy, bot = gy + 30 * u;
      ctx.fillStyle = C.T(0.035); ctx.fillRect(0, bot, W, H - bot);
      ctx.fillStyle = C.T(0.1); ctx.fillRect(0, top, W, bot - top);
      ctx.strokeStyle = C.L(0.7); ctx.lineWidth = 1.2; line(0, top, W, top);
      ctx.strokeStyle = C.L(0.95); ctx.lineWidth = 1.6; line(0, bot, W, bot);
      ctx.strokeStyle = C.L(0.55); ctx.lineWidth = 1.6 * u;
      ctx.setLineDash([26 * u, 30 * u]); ctx.lineDashOffset = (dist * u) % (56 * u);
      line(0, top + 10 * u, W, top + 10 * u);
      ctx.setLineDash([]); ctx.lineDashOffset = 0;
    }

    function drawForeground() {
      const k = 1.25;
      const left = dist * k - bx / u - 100, right = dist * k + (W - bx) / u + 100;
      const railY = gy + 44 * u;
      let prev = null;
      ctx.lineWidth = 1.4 * u;
      for (let x = Math.floor(left / 64) * 64; x < right; x += 64) {
        const w = env(x / k);
        const rail = w[1] + w[3];
        const sx = bx + (x - dist * k) * u;
        if (rail > 0.25) {
          ctx.strokeStyle = C.L((0.75 * rail).toFixed(3));
          line(sx, railY, sx, railY + 18 * u);
          if (prev) line(prev, railY + 3 * u, sx, railY + 3 * u);
          prev = sx;
        } else {
          prev = null;
          const g = w[0] + w[2] + w[4];
          ctx.strokeStyle = C.L((0.4 * g).toFixed(3));
          for (let j = 0; j < 3; j++) { const tx = sx + j * 9 * u + hash(x + j) * 8 * u, ty = railY + 12 * u + hash(x - j) * 20 * u; line(tx, ty, tx - 3 * u, ty - 7 * u); line(tx, ty, tx + 2 * u, ty - 8 * u); }
        }
      }
    }

    // ---- the bike, and a jointed rider (two-bone IK for knees and elbows) ----
    const THIGH = 38, SHIN = 38, UPPER = 21, FORE = 19;
    const ease = t => t * t * (3 - 2 * t);
    const lerp2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
    function ik(a, b, l1, l2, dir) {
      const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.max(1e-3, Math.hypot(dx, dy));
      const dd = Math.min(d, l1 + l2 - 0.01), ux = dx / d, uy = dy / d;
      const x = (l1 * l1 - l2 * l2 + dd * dd) / (2 * dd), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
      return [a[0] + ux * x - dir * uy * h, a[1] + uy * x + dir * ux * h];
    }
    // poses live in the bike's frame: rear axle at the origin, ground at y = +21
    function seated(q) {
      const lean = (40 + 12 * q) * Math.PI / 180, hip = [20, -46];
      const sh = [hip[0] + Math.sin(lean) * 36, hip[1] - Math.cos(lean) * 36];
      return { hip, sh, head: [sh[0] + Math.sin(lean * 0.6) * 14, sh[1] - Math.cos(lean * 0.6) * 14], fN: [36, -14], fF: [38, -13], hN: [68, -66], hF: [70, -67] };
    }
    function standing(x, phase, walking) {
      const s = walking ? Math.sin(phase) : 0, c = Math.cos(phase);
      const hip = [x, -53 - (walking ? Math.abs(Math.sin(phase)) * 2 : 0)];
      const sh = [x + 3, hip[1] - 36];
      return {
        hip, sh, head: [x + 5, sh[1] - 14],
        fN: [x + s * 13, 21 - (walking ? Math.max(0, c) * 7 : 0)], fF: [x - s * 13, 21 - (walking ? Math.max(0, -c) * 7 : 0)],
        hN: [x + 1 - s * 11, sh[1] + 35], hF: [x + 1 + s * 11, sh[1] + 35]
      };
    }
    function mounting(t) { // 0 = standing beside the seat, 1 = riding
      const A = standing(14, 0, false), B = seated(0), e = ease(t), P = {};
      for (const k in A) P[k] = lerp2(A[k], B[k], e);
      P.hip[1] -= Math.sin(Math.PI * t) * 9;
      const k = smooth(0.15, 0.85, t), c = [-26, -92]; // the far leg swings over the tail
      P.fF = [0, 1].map(i => (1 - k) * (1 - k) * A.fF[i] + 2 * (1 - k) * k * c[i] + k * k * B.fF[i]);
      return P;
    }
    const P_WALK = 0.03, P_MOUNT = 0.048, P_STOP = 0.9, P_DISMOUNT = 0.928, P_STEP = 0.952, P_TURN = 0.964;
    function riderState() {
      const p = pS, x0 = Math.max(-150, (-bx + 30 * u) / bs); // from the garage door, or the screen edge
      const walk = (a, b, t) => { const x = lerp(a, b, ease(t)); return standing(x, (x - a) / 13, t > 0.002 && t < 0.998); };
      if (p < P_WALK) return { side: walk(x0, 14, p / P_WALK), parked: true };
      if (p < P_MOUNT) { const t = (p - P_WALK) / (P_MOUNT - P_WALK); return { side: mounting(t), parked: t < 0.6, engine: t > 0.75 }; }
      if (p < P_STOP) return { side: seated(clamp(Math.abs(speed) / 1600, 0, 1)), engine: true };
      if (p < P_DISMOUNT) { const t = 1 - (p - P_STOP) / (P_DISMOUNT - P_STOP); return { side: mounting(t), parked: t < 0.6, engine: t > 0.75 }; }
      if (p < P_STEP) return { side: walk(14, 150, (p - P_STOP - (P_DISMOUNT - P_STOP)) / (P_STEP - P_DISMOUNT)), parked: true };
      if (p < P_TURN) {
        const t = (p - P_STEP) / (P_TURN - P_STEP);
        return t < 0.5 ? { side: standing(150, 0, false), squash: 1 - 2 * t, parked: true } : { front: 150, squash: 2 * t - 1, parked: true };
      }
      return { front: 150, squash: 1, parked: true, wave: true };
    }

    function poly(...pts) { ctx.beginPath(); ctx.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) ctx.lineTo(...pts[i]); ctx.stroke(); }
    function drawSide(P, layer, now) {
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (layer === 'back') {
        ctx.strokeStyle = C.T(0.62);
        ctx.lineWidth = 8.5; poly(P.hip, ik(P.hip, P.fF, THIGH, SHIN, -1), P.fF);
        ctx.lineWidth = 5; poly(P.fF, [P.fF[0] + 7, P.fF[1]]);
        ctx.lineWidth = 5.5; poly(P.sh, ik(P.sh, P.hF, UPPER, FORE, 1), P.hF);
        return;
      }
      const INK = C.L(1);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 9; poly(P.hip, ik(P.hip, P.fN, THIGH, SHIN, -1), P.fN);
      ctx.lineWidth = 5; poly(P.fN, [P.fN[0] + 7, P.fN[1]]);
      const tx = P.sh[0] - P.hip[0], ty = P.sh[1] - P.hip[1], tl = Math.hypot(tx, ty), bkx = ty / tl, bky = -tx / tl;
      ctx.lineWidth = 13; poly(P.hip, P.sh);
      ctx.lineWidth = 10; poly([P.hip[0] + tx * 0.3 + bkx * 8, P.hip[1] + ty * 0.3 + bky * 8], [P.hip[0] + tx * 0.78 + bkx * 8, P.hip[1] + ty * 0.78 + bky * 8]);
      ctx.lineWidth = 6; poly(P.sh, ik(P.sh, P.hN, UPPER, FORE, 1), P.hN);
      const [hx, hy] = P.head;
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(hx, hy, 9.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = C.route; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(hx, hy, 9.5, Math.PI * 1.05, Math.PI * 1.75); ctx.stroke();
      ctx.strokeStyle = C.BG; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(hx + 2, hy + 1, 6, -0.6, 0.5); ctx.stroke();
      const q = clamp(Math.abs(speed) / 1600, 0, 1), fl = Math.sin(now * 0.02) * (1.5 + q * 3);
      ctx.strokeStyle = C.route; ctx.lineWidth = 2.4; ctx.beginPath();
      ctx.moveTo(P.sh[0] + bkx * 2, P.sh[1] + 2);
      ctx.quadraticCurveTo(P.sh[0] + bkx * (12 + q * 6), P.sh[1] + 4 + fl, P.sh[0] + bkx * (18 + q * 14), P.sh[1] + 12 - q * 8 - fl);
      ctx.stroke();
    }
    function drawFront(X, now, wave) {
      const INK = C.L(1);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.fillStyle = INK;
      ctx.lineWidth = 9; poly([X - 6, -54], [X - 8, 18]); poly([X + 6, -54], [X + 8, 18]);
      ctx.lineWidth = 5; poly([X - 8, 19], [X - 13, 20]); poly([X + 8, 19], [X + 13, 20]);
      rr(X - 13, -93, 26, 44, 7); ctx.fill();
      ctx.lineWidth = 6; poly([X - 11, -86], [X - 17, -68], [X - 16, -52]);
      const a = wave ? Math.sin(now * 0.009) * 0.5 : 0, el = [X + 24, -95];
      const hand = [el[0] + Math.sin(a) * 19, el[1] - Math.cos(a) * 19];
      poly([X + 11, -86], el, hand);
      ctx.beginPath(); ctx.arc(hand[0], hand[1], 3.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(X, -105, 10.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C.BG; rr(X - 7.5, -109, 15, 6, 3); ctx.fill();
      ctx.strokeStyle = C.route; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(X, -105, 10.5, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      ctx.lineWidth = 3; poly([X - 7, -91], [X + 7, -91]);
    }

    function wheel(x, y, front) {
      const R = 21 * bs;
      ctx.strokeStyle = C.L(1); ctx.lineWidth = 4.4 * bs;
      ctx.beginPath(); ctx.arc(x, y, R - 2 * bs, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 1.1 * bs; ctx.beginPath(); ctx.arc(x, y, R - 7 * bs, 0, Math.PI * 2); ctx.stroke();
      const blur = clamp(Math.abs(speed) / 2200, 0, 0.8);
      ctx.strokeStyle = C.L((1 - blur * 0.8).toFixed(3)); ctx.lineWidth = 1.6 * bs;
      for (let i = 0; i < 3; i++) {
        const a = wheelA + i * Math.PI * 2 / 3;
        line(x, y, x + Math.cos(a) * (R - 7 * bs), y + Math.sin(a) * (R - 7 * bs));
        line(x, y, x + Math.cos(a + 0.18) * (R - 7 * bs), y + Math.sin(a + 0.18) * (R - 7 * bs));
      }
      if (blur > 0.15) { ctx.strokeStyle = C.L((blur * 0.25).toFixed(3)); ctx.lineWidth = (R - 9 * bs); ctx.beginPath(); ctx.arc(x, y, (R - 7 * bs) / 2, 0, Math.PI * 2); ctx.stroke(); }
      if (front) { ctx.strokeStyle = C.L(0.8); ctx.lineWidth = 1.4 * bs; ctx.beginPath(); ctx.arc(x, y, 8 * bs, 0, Math.PI * 2); ctx.stroke(); }
      ctx.fillStyle = C.L(1); ctx.beginPath(); ctx.arc(x, y, 3 * bs, 0, Math.PI * 2); ctx.fill();
    }
    let idle = 0;
    function toScreen(px, py) { // bike frame → screen
      const c = Math.cos(body.a), s = Math.sin(body.a);
      return [bx + (px * c - py * s) * bs, body.y + idle + (px * s + py * c) * bs];
    }
    function inBike(fn) { ctx.save(); ctx.translate(bx, body.y + idle); ctx.rotate(body.a); ctx.scale(bs, bs); fn(); ctx.restore(); }

    function drawBike(geo, now, R) {
      const rearY = geo.yr, frontX = bx + geo.wb, frontY = geo.yf;
      idle = R.engine && Math.abs(speed) < 30 && !reduced ? Math.sin(now * 0.16) * 0.25 : 0;
      const INK = C.L(1), PAPER = C.BG;

      if (R.engine && C.n > 0.3) {
        const [hx, hy] = toScreen(84, -50);
        const g = ctx.createLinearGradient(hx, hy, hx + 360 * u, hy);
        g.addColorStop(0, `rgba(255,214,140,${(0.42 * C.n).toFixed(3)})`); g.addColorStop(1, 'rgba(255,214,140,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(hx, hy - 3 * bs); ctx.lineTo(hx + 360 * u, gy - 26 * u); ctx.lineTo(hx + 360 * u, gy + 34 * u); ctx.lineTo(hx, hy + 3 * bs); ctx.fill();
      }
      if (R.side) inBike(() => drawSide(R.side, 'back', now));

      wheel(bx, rearY, false);
      const [pvx, pvy] = toScreen(30, -16);
      ctx.strokeStyle = INK; ctx.lineWidth = 3.4 * bs; ctx.lineCap = 'round'; line(pvx, pvy, bx, rearY);
      const [skx, sky] = toScreen(22, -40);
      ctx.lineWidth = 1.6 * bs; line(skx, sky, lerp(pvx, bx, 0.4), lerp(pvy, rearY, 0.4));

      inBike(() => {
        ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        ctx.strokeStyle = INK; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, 25, Math.PI * 1.05, Math.PI * 1.6); ctx.stroke();
        ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(18, -40); ctx.lineTo(-4, -47); ctx.lineTo(-6, -43); ctx.lineTo(16, -35); ctx.closePath(); ctx.fill();
        ctx.fillStyle = R.engine ? C.route : C.T(0.5); ctx.fillRect(-7, -47, 4, 4);
        ctx.lineWidth = 3.2; ctx.beginPath(); ctx.moveTo(46, -12); ctx.quadraticCurveTo(26, -4, 8, -12); ctx.lineTo(-6, -17); ctx.stroke();
        ctx.lineWidth = 6; line(-4, -17, 10, -13);
        if (R.parked) { ctx.lineWidth = 2.2; line(36, -10, 24, 21); }                      // side stand
        ctx.fillStyle = PAPER; ctx.lineWidth = 1.6; rr(34, -36, 28, 26, 4); ctx.fill(); ctx.stroke();
        ctx.lineWidth = 1; for (let i = 0; i < 5; i++) line(38 + i * 4.5, -33, 36 + i * 4.5, -14);
        ctx.lineWidth = 2.6; line(30, -16, 42, -40); line(60, -12, 76, -48);
        ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(14, -40); ctx.quadraticCurveTo(28, -47, 46, -43); ctx.lineTo(44, -38); ctx.lineTo(16, -36); ctx.closePath(); ctx.fill();
        ctx.fillStyle = PAPER; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(44, -41); ctx.bezierCurveTo(48, -56, 66, -58, 76, -51); ctx.lineTo(72, -39); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = C.route; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(50, -47); ctx.bezierCurveTo(56, -53, 64, -53, 71, -49); ctx.stroke();
      });

      wheel(frontX, frontY, true);
      const [hsx, hsy] = toScreen(76, -56);
      ctx.strokeStyle = INK; ctx.lineWidth = 3.6 * bs; ctx.lineCap = 'round'; line(hsx, hsy, frontX, frontY);
      inBike(() => {
        ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
        line(76, -56, 74, -68); line(74, -68, 66, -67);
        ctx.beginPath(); ctx.arc(76, -74, 2.2, 0, Math.PI * 2); ctx.stroke(); line(75, -68, 76, -72);
        ctx.fillStyle = R.engine && C.n > 0.3 ? WARM : PAPER; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(84, -50, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(96, 0, 25, Math.PI * 1.25, Math.PI * 1.6); ctx.stroke();
      });

      if (R.side || R.front) inBike(() => {
        const sq = R.squash === undefined ? 1 : Math.max(0.02, R.squash), cx = R.side ? R.side.hip[0] : R.front;
        ctx.translate(cx, 0); ctx.scale(sq, 1); ctx.translate(-cx, 0);
        R.side ? drawSide(R.side, 'front', now) : drawFront(R.front, now, R.wave);
      });
      ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
    }

    function puffsStep(dt, R) {
      if (reduced) return;
      puffT -= dt;
      if (R.engine && puffT < 0) {
        puffT = Math.abs(speed) > 60 ? 70 : 220;
        const [ex, ey] = toScreen(-8, -16);
        puffs.push({ x: dist + (ex - bx) / u, y: ey, r: 2 * bs, a: Math.abs(speed) > 60 ? 0.45 : 0.3 });
      }
      for (let i = puffs.length - 1; i >= 0; i--) {
        const p = puffs[i];
        p.r += dt * 0.012 * bs; p.a -= dt * 0.0007; p.y -= dt * 0.012; p.x -= dt * 0.03;
        if (p.a <= 0) { puffs.splice(i, 1); continue; }
        ctx.strokeStyle = C.L(p.a.toFixed(3)); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(sxOf(p.x), p.y, p.r, 0, Math.PI * 2); ctx.stroke();
      }
    }

    function speedLines() {
      const s = Math.abs(speed);
      if (s < 900 || reduced) return;
      const a = clamp((s - 900) / 2000, 0, 0.5);
      ctx.strokeStyle = C.L(a.toFixed(3)); ctx.lineWidth = 1;
      for (let i = 0; i < 9; i++) {
        const y = gy - 80 * u + hash(i) * 150 * u, len = (40 + hash(i + 2) * 90) * u * (s / 1500);
        const x = (W - ((dist * u * (1.4 + hash(i + 4)) + hash(i + 1) * W) % (W + 300)));
        line(x, y, x + len, y);
      }
    }

    // ---- HUD ----
    const gTicks = $('.g-ticks', sec);
    for (let v = 0; v <= 160; v += 10) {
      const a = (-120 + v / 160 * 240) * Math.PI / 180, major = v % 40 === 0;
      const l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      l.setAttribute('x1', 60 + Math.sin(a) * 48); l.setAttribute('y1', 60 - Math.cos(a) * 48);
      l.setAttribute('x2', 60 + Math.sin(a) * (major ? 40 : 44)); l.setAttribute('y2', 60 - Math.cos(a) * (major ? 40 : 44));
      if (major) l.classList.add('major'); if (v >= 130) l.classList.add('red');
      gTicks.appendChild(l);
      if (major) {
        const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        t.setAttribute('x', 60 + Math.sin(a) * 32); t.setAttribute('y', 62 - Math.cos(a) * 32); t.setAttribute('text-anchor', 'middle');
        t.textContent = v; gTicks.appendChild(t);
      }
    }
    const len1 = leg1.getTotalLength(), len2 = leg2.getTotalLength();
    const CARD_OF = [0, 1, 2, -1, 3, 4]; // the drive south has no card
    const stripAt = stripBtns.map(b => Number(b.dataset.p));
    let lastCh = -1;
    function hud(f, now) {
      let kmh = Math.round(clamp(Math.abs(speed) * 0.05, 0, 199));
      if (kmh < 3) kmh = 0;
      gSpeed.textContent = kmh;
      gNeedle.setAttribute('transform', `rotate(${(-120 + Math.min(kmh, 165) / 160 * 240).toFixed(1)} 60 60)`);
      const d = piecewise(DATES, f), y = Math.floor(d + 1e-6), m = Math.min(11, Math.floor((d - y) * 12));
      gDate.textContent = pS >= P_STOP ? 'NOW' : `${MONTHS[m]} ${y}`;
      gTrip.textContent = Math.round(f / WF_STOP * 1240).toLocaleString('en-IN') + ' km';
      let ch = 0; for (let i = 0; i < 5; i++) if (f >= CH[i] - 0.004) ch = i;
      if (pS >= P_STOP) ch = 5;
      gPlace.textContent = ['Mumbai', 'Pune', 'Pune', 'Pune → Bengaluru', 'Bengaluru', 'Bengaluru'][ch];
      let pt;
      if (f < CH[1]) pt = leg1.getPointAtLength(len1 * f / CH[1]);
      else if (f < CH[3]) { const a = now * 0.002; pt = { x: 24.7 + Math.cos(a) * 2.4, y: 15.5 + Math.sin(a) * 2.4 }; }
      else if (f < CH[4]) pt = leg2.getPointAtLength(len2 * (f - CH[3]) / (CH[4] - CH[3]));
      else pt = { x: 92.5, y: 93.3 };
      gmDot.setAttribute('cx', pt.x.toFixed(2)); gmDot.setAttribute('cy', pt.y.toFixed(2));
      stripFill.style.transform = `scaleX(${pS.toFixed(4)})`;
      if (ch !== lastCh) {
        cards.forEach((c, i) => c.classList.toggle('on', i === CARD_OF[ch]));
        lastCh = ch;
      }
      let seg = -1; stripAt.forEach((s, i) => { if (pS >= s - 0.002) seg = i; });
      if (ch === 3) seg = -1;
      stripBtns.forEach((b, i) => b.classList.toggle('on', i === seg));
      hint.classList.toggle('gone', pS > 0.003);
    }

    function render(now, dt) {
      const geo = physics(dt);
      const f = clamp(dist / WORLD, 0, 1);
      colours(f);
      const R = riderState();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawSky(f, now);
      drawConstellations(now);
      drawRidge(0.1, 1, gy - 26 * u, H * 0.52, 0.035, 0.42, 3);
      drawSea();
      drawRidge(0.3, 3, gy - 2 * u, H * 0.3, 0.06, 0.6, 2);
      drawSkyline(now);
      drawObjects(now);
      drawRoad();
      puffsStep(dt, R);
      drawBike(geo, now, R);
      drawForeground();
      speedLines();
      hud(f, now);
    }

    function frame(now) {
      if (!running) return;
      requestAnimationFrame(frame);
      const dt = Math.min(48, now - (last || now - 16)); last = now;
      if (dt <= 0) return;
      render(now, dt);
    }
    function start() { if (!running) { running = true; last = 0; requestAnimationFrame(frame); } }
    function measure() {
      const r = sec.getBoundingClientRect();
      pT = clamp(-r.top / (r.height - innerHeight), 0, 1);
      const visible = r.top < innerHeight && r.bottom > 0;
      if (visible && !document.hidden) start(); else running = false;
    }

    stripBtns.forEach(b => b.addEventListener('click', () => {
      const r = sec.getBoundingClientRect(), p = Number(b.dataset.p);
      scrollTo({ top: scrollY + r.top + (p ? p + 0.008 : 0) * (r.height - innerHeight), behavior: reduced ? 'auto' : 'smooth' });
    }));
    addEventListener('scroll', measure, { passive: true });
    addEventListener('resize', () => { resize(); measure(); });
    document.addEventListener('visibilitychange', measure);
    document.addEventListener('palette', () => { if (!running) render(performance.now(), 16); });
    resize();
    measure();
    pS = pT; dist = wfOf(pS) * WORLD;
    render(performance.now(), 16);
  })();
})();
