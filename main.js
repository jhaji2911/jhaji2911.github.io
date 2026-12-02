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

  /* ---------- the route: road drawn by scroll, rider follows ---------- */

  const road = (() => {
    const el = $('#road');
    const svg = $('.road-svg', el);
    const bed = $('.road-bed', el), ink = $('.road-ink', el), rider = $('.rider', el);
    const stops = $$('.stop', el);
    const hud = $('.hud'), hudKm = $('#hud-km'), hudYr = $('#hud-yr');
    const years = [2018, 2020, 2021, 2025, 2026.9];
    let len = 1, stopLens = [], p = 0, target = 0, animating = false;

    function build() {
      const box = el.getBoundingClientRect();
      const W = el.clientWidth, H = el.clientHeight;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      const pts = $$('.wp', el).map(w => {
        const r = w.getBoundingClientRect();
        return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top };
      });
      const cardBottoms = $$('.stop-card', el).map(c => c.getBoundingClientRect().bottom - box.top);
      const narrow = W < 820;
      const start = { x: narrow ? pts[0].x : W / 2, y: 0 };
      const end = { x: narrow ? pts[pts.length - 1].x : W / 2, y: H };
      let d = `M ${start.x} ${start.y}`, prev = start;
      [...pts, end].forEach((q, i) => {
        // stay in lane beside the card, then sweep across in the gap below it
        const from = i === 0 ? prev.y : Math.min(Math.max(prev.y, cardBottoms[i - 1] - 30), q.y - 60);
        if (from > prev.y) d += ` L ${prev.x} ${from}`;
        const dy = q.y - from;
        d += ` C ${prev.x} ${from + dy * 0.55}, ${q.x} ${q.y - dy * 0.55}, ${q.x} ${q.y}`;
        prev = q;
      });
      bed.setAttribute('d', d); ink.setAttribute('d', d);
      len = ink.getTotalLength();
      ink.style.strokeDasharray = `${len} ${len}`;
      // y grows monotonically along the path, so binary-search each waypoint's length
      stopLens = pts.map(q => {
        let lo = 0, hi = len;
        for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (ink.getPointAtLength(mid).y < q.y) lo = mid; else hi = mid; }
        return lo;
      });
      render();
    }

    function measure() {
      const r = el.getBoundingClientRect();
      target = clamp((innerHeight * 0.55 - r.top) / r.height, 0, 1);
      hud.classList.toggle('on', r.top < innerHeight * 0.5 && r.bottom > innerHeight * 0.5);
      if (!animating) { animating = true; requestAnimationFrame(tick); }
    }
    function tick() {
      p = reduced ? target : lerp(p, target, 0.18);
      if (Math.abs(p - target) < 0.0005) p = target;
      render();
      if (p !== target) requestAnimationFrame(tick); else animating = false;
    }
    function render() {
      const L = p * len;
      ink.style.strokeDashoffset = len - L;
      const a = ink.getPointAtLength(L), b = ink.getPointAtLength(Math.min(len, L + 2));
      const ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI) + 90;
      rider.setAttribute('transform', `translate(${a.x.toFixed(1)} ${a.y.toFixed(1)}) rotate(${ang.toFixed(1)})`);
      let passed = -1;
      stops.forEach((s, i) => { const on = L >= stopLens[i] - 2; s.classList.toggle('passed', on); if (on) passed = i; });
      // year: interpolate between waypoints by path length
      let yr = years[0];
      if (passed >= 0 && passed < stopLens.length - 1) {
        const f = (L - stopLens[passed]) / (stopLens[passed + 1] - stopLens[passed]);
        yr = lerp(years[passed], years[passed + 1], clamp(f, 0, 1));
      } else if (passed === stopLens.length - 1) yr = years[years.length - 1];
      hudYr.textContent = Math.floor(yr) + (yr >= 2026.9 ? ' · now' : ' · Q' + (1 + Math.floor((yr % 1) * 4)));
      hudKm.textContent = String(Math.round(p * 2190)).padStart(4, '0') + ' km';
    }

    addEventListener('resize', build);
    document.fonts && document.fonts.ready.then(build);
    addEventListener('load', build);
    build();
    return { measure };
  })();

  /* ---------- reveal on enter ---------- */

  const revealer = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); revealer.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -10% 0px' });
  $$('.exp, .logbook li, .lg-group, .camp-main, .margin-notes, .sec-head').forEach((el, i) => {
    el.classList.add('reveal');
    if (el.matches('.logbook li, .lg-group')) el.style.transitionDelay = (i % 6) * 60 + 'ms';
    revealer.observe(el);
  });

  let ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { onScrollHeader(); onScrollMotto(); road.measure(); ticking = false; });
  }, { passive: true });
  onScrollHeader(); onScrollMotto(); road.measure();

  /* ---------- email copy ---------- */

  const toast = $('.toast');
  let toastTimer;
  function say(msg) {
    toast.textContent = msg; toast.classList.add('on');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('on'), 2400);
  }
  $('.email').addEventListener('click', async e => {
    const addr = e.currentTarget.dataset.email;
    try { await navigator.clipboard.writeText(addr); say('Copied. See you at base camp.'); }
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
})();
