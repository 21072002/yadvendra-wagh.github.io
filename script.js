/**
 * PORTFOLIO v3 — SCROLL-REACTIVE DYNAMIC BACKGROUND & INTERACTION ENGINE
 * Author: Yadvendra Wagh — Data Engineer
 */

document.addEventListener('DOMContentLoaded', () => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scrollState = createScrollTracker();
  const bgEngine = initDynamicBackground(scrollState, prefersReducedMotion);

  initThemeSwitcher(bgEngine);
  initHudControls(bgEngine, prefersReducedMotion);
  initNavbarAndScrollSpy();
  initScrollReveals();
  initGlassTiltAndSpecular();
  initMagneticElements();
  initCursorSpotlight(prefersReducedMotion);
  initStackFilter();
  initFloatingProjectPreview();
  initCopyEmail();
});

/* ==========================================================================
   1. SCROLL TRACKER (Progress, Velocity & CSS Custom Properties)
   ========================================================================== */
function createScrollTracker() {
  const progressFill = document.getElementById('scrollProgressFill');
  const hudPct = document.getElementById('hudScrollPct');
  const root = document.documentElement;

  const state = {
    y: window.scrollY || 0,
    prevY: window.scrollY || 0,
    velocity: 0,
    progress: 0
  };

  function updateScrollMetrics() {
    const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
    const currentY = window.scrollY || 0;
    const rawDelta = currentY - state.prevY;
    state.prevY = currentY;
    state.y = currentY;
    state.progress = Math.min(Math.max(currentY / maxScroll, 0), 1);

    // Smoothly blend velocity for fluid warp trails
    state.velocity = state.velocity * 0.82 + rawDelta * 0.18;

    root.style.setProperty('--scroll-progress', state.progress.toFixed(4));
    root.style.setProperty('--scroll-hue-shift', `${(state.progress * 26 - 8).toFixed(2)}deg`);

    if (progressFill) {
      progressFill.style.width = `${(state.progress * 100).toFixed(2)}%`;
    }
    if (hudPct) {
      const pct = Math.round(state.progress * 100);
      hudPct.textContent = `${String(pct).padStart(2, '0')}%`;
    }
  }

  // Decay velocity smoothly every frame even after scroll stops
  function tickVelocityDecay() {
    const currentY = window.scrollY || 0;
    if (Math.abs(currentY - state.prevY) > 0.1) {
      updateScrollMetrics();
    } else if (Math.abs(state.velocity) > 0.05) {
      state.velocity *= 0.9;
    } else {
      state.velocity = 0;
    }
    requestAnimationFrame(tickVelocityDecay);
  }

  window.addEventListener('scroll', updateScrollMetrics, { passive: true });
  window.addEventListener('resize', updateScrollMetrics, { passive: true });
  updateScrollMetrics();
  requestAnimationFrame(tickVelocityDecay);

  return state;
}

/* ==========================================================================
   2. DYNAMIC SCROLL-REACTIVE CANVAS BACKGROUND ENGINE
   ========================================================================== */
function initDynamicBackground(scrollState, prefersReducedMotion) {
  const canvas = document.getElementById('dynamic-bg-canvas');
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');

  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  resize();
  window.addEventListener('resize', resize);

  const palettes = {
    nebula: {
      primary: [34, 211, 238],
      secondary: [129, 140, 248],
      tertiary: [251, 113, 133]
    },
    aurora: {
      primary: [52, 211, 153],
      secondary: [56, 189, 248],
      tertiary: [167, 139, 250]
    },
    solaris: {
      primary: [251, 113, 133],
      secondary: [251, 191, 36],
      tertiary: [232, 121, 249]
    },
    frost: {
      primary: [96, 165, 250],
      secondary: [196, 181, 253],
      tertiary: [241, 245, 249]
    }
  };

  let currentTheme = document.documentElement.getAttribute('data-theme') || 'nebula';
  let targetPalette = palettes[currentTheme] || palettes.nebula;
  const activePalette = {
    primary: [...targetPalette.primary],
    secondary: [...targetPalette.secondary],
    tertiary: [...targetPalette.tertiary]
  };

  let mode = localStorage.getItem('portfolio-v3-bg-mode') || 'flow';
  let isPaused = prefersReducedMotion;

  const pointer = {
    x: width * 0.5,
    y: height * 0.4,
    vx: 0,
    vy: 0,
    active: false,
    radius: 210
  };

  window.addEventListener('mousemove', (e) => {
    pointer.vx = e.clientX - pointer.x;
    pointer.vy = e.clientY - pointer.y;
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.active = true;
  }, { passive: true });

  window.addEventListener('touchmove', (e) => {
    if (e.touches.length > 0) {
      pointer.x = e.touches[0].clientX;
      pointer.y = e.touches[0].clientY;
      pointer.active = true;
    }
  }, { passive: true });

  window.addEventListener('mouseleave', () => {
    pointer.active = false;
  });

  // Expanding Ripples & Sparks
  const ripples = [];
  const sparks = [];

  function spawnShockwave(x, y, maxRadius = 210, strength = 0.95) {
    ripples.push({
      x,
      y,
      radius: 6,
      maxRadius,
      speed: 3.6 + Math.random() * 1.4,
      alpha: strength,
      decay: 0.017
    });
    if (ripples.length > 14) ripples.shift();

    for (let i = 0; i < 8; i++) {
      const angle = (Math.PI * 2 * i) / 8 + (Math.random() - 0.5) * 0.4;
      const speed = 1.6 + Math.random() * 2.8;
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 1.4 + Math.random() * 1.8,
        alpha: 0.95,
        colorKey: i % 2 === 0 ? 'primary' : 'tertiary'
      });
    }
  }

  window.addEventListener('pointerdown', (e) => {
    if (!isPaused) {
      spawnShockwave(e.clientX, e.clientY, 220, 0.9);
    }
  });

  // 3-Layer Parallax Nodes
  class FieldNode {
    constructor() {
      this.reset(true);
    }

    reset(initial = false) {
      this.x = Math.random() * width;
      this.y = initial ? Math.random() * height : (scrollState.velocity >= 0 ? height + 20 : -20);
      this.z = 0.35 + Math.random() * 0.65; // Depth factor for scroll parallax
      this.vx = (Math.random() - 0.5) * 0.42 * this.z;
      this.vy = (Math.random() - 0.5) * 0.42 * this.z;
      this.size = 0.9 + this.z * 1.9;
      this.baseAlpha = 0.22 + this.z * 0.48;
      this.alpha = this.baseAlpha;
      const colorKeys = ['primary', 'secondary', 'tertiary'];
      this.colorKey = colorKeys[Math.floor(Math.random() * colorKeys.length)];
    }

    update(time) {
      const scrollBoost = scrollState.velocity * 0.42 * this.z;

      this.x += this.vx;
      this.y += this.vy - scrollBoost;

      if (mode === 'warp') {
        // Subtle forward radial drift from center
        const cx = width * 0.5;
        const cy = height * 0.5;
        this.x += ((this.x - cx) * 0.0018) * this.z;
        this.y += ((this.y - cy) * 0.0018) * this.z;
      }

      // Wrap smoothly around viewport
      if (this.x < -30) this.x = width + 30;
      if (this.x > width + 30) this.x = -30;
      if (this.y < -30) this.y = height + 30;
      if (this.y > height + 30) this.y = -30;

      // Cursor interaction
      if (pointer.active) {
        const dx = pointer.x - this.x;
        const dy = pointer.y - this.y;
        const dist = Math.hypot(dx, dy);

        if (dist < pointer.radius && dist > 1) {
          const strength = 1 - dist / pointer.radius;
          if (mode === 'pulse') {
            // Orbital gravity swirl
            this.x += (dx / dist) * strength * 1.4 - (dy / dist) * strength * 2.2;
            this.y += (dy / dist) * strength * 1.4 + (dx / dist) * strength * 2.2;
          } else {
            // Smooth fluid deflection + gentle swirl
            this.x -= (dx / dist) * strength * 1.6 - (dy / dist) * strength * 0.7;
            this.y -= (dy / dist) * strength * 1.6 + (dx / dist) * strength * 0.7;
          }
          this.alpha = Math.min(this.baseAlpha + strength * 0.5, 1);
        } else {
          this.alpha += (this.baseAlpha - this.alpha) * 0.06;
        }
      } else {
        this.alpha += (this.baseAlpha - this.alpha) * 0.06;
      }

      // Ripple displacement
      for (let i = 0; i < ripples.length; i++) {
        const rip = ripples[i];
        const rdx = this.x - rip.x;
        const rdy = this.y - rip.y;
        const rdist = Math.hypot(rdx, rdy);
        if (rdist > 1 && Math.abs(rdist - rip.radius) < 26) {
          const push = rip.alpha * 1.8 * this.z;
          this.x += (rdx / rdist) * push;
          this.y += (rdy / rdist) * push;
          this.alpha = Math.min(this.alpha + 0.35, 1);
        }
      }

      this.pulseOffset = Math.sin(time * 0.002 + this.x * 0.01) * 0.2;
    }

    draw() {
      const rgb = activePalette[this.colorKey];
      const streak = mode === 'warp'
        ? Math.min(Math.abs(scrollState.velocity) * 1.8 + 4, 42) * this.z
        : Math.min(Math.abs(scrollState.velocity) * 0.9, 22) * this.z;

      if (streak > 2.5) {
        const dir = scrollState.velocity >= 0 ? 1 : -1;
        const grad = ctx.createLinearGradient(this.x, this.y, this.x, this.y + streak * dir);
        grad.addColorStop(0, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${this.alpha})`);
        grad.addColorStop(1, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0)`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = this.size * 0.95;
        ctx.beginPath();
        ctx.moveTo(this.x, this.y);
        ctx.lineTo(this.x, this.y + streak * dir);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(this.x, this.y, Math.max(0.6, this.size + this.pulseOffset), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${this.alpha})`;
        ctx.fill();
      }
    }
  }

  const nodeCount = Math.min(Math.max(Math.floor((width * height) / 14500), 42), 95);
  const nodes = Array.from({ length: nodeCount }, () => new FieldNode());

  // Scroll-Reactive Harmonic Data Wave Ribbons (used in Flow & Pulse modes)
  function drawScrollWaveRibbons(time) {
    const waveCount = 3;
    const scrollPhase = scrollState.y * 0.0032;
    const velocityAmp = Math.min(Math.abs(scrollState.velocity) * 1.4, 34);
    const pointerInfluence = pointer.active ? ((pointer.y / height) - 0.5) * 48 : 0;

    for (let w = 0; w < waveCount; w++) {
      const key = w === 0 ? 'primary' : w === 1 ? 'secondary' : 'tertiary';
      const rgb = activePalette[key];
      const baseY = height * (0.28 + w * 0.22) + (scrollState.progress - 0.5) * (w - 1) * 70;
      const amp = 24 + w * 10 + velocityAmp;

      ctx.beginPath();
      const step = 36;
      for (let x = -step; x <= width + step; x += step) {
        const distFromCursor = pointer.active ? Math.exp(-Math.pow((x - pointer.x) / 260, 2)) : 0;
        const y =
          baseY +
          Math.sin(x * 0.0032 + time * 0.00055 * (w + 1) + scrollPhase + w) * amp +
          Math.cos(x * 0.0018 - scrollPhase * 1.3) * (14 + w * 4) +
          distFromCursor * pointerInfluence;

        if (x === -step) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }

      ctx.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${0.11 - w * 0.02})`;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  }

  // Constellation Filaments + Magnetic Cursor Connections
  function drawConnections() {
    const maxDist = mode === 'pulse' ? 130 : 112;
    const pr = activePalette.primary;
    const sec = activePalette.secondary;

    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      // Cursor magnetic web
      if (pointer.active) {
        const cdx = pointer.x - a.x;
        const cdy = pointer.y - a.y;
        const cdist = Math.hypot(cdx, cdy);
        if (cdist < 165) {
          const alpha = (1 - cdist / 165) * 0.34;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(pointer.x, pointer.y);
          ctx.strokeStyle = `rgba(${pr[0]}, ${pr[1]}, ${pr[2]}, ${alpha})`;
          ctx.lineWidth = 0.9;
          ctx.stroke();
        }
      }

      // Node-to-node links
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        if (Math.abs(a.z - b.z) > 0.45) continue;
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dist = Math.hypot(dx, dy);

        if (dist < maxDist) {
          const alpha = (1 - dist / maxDist) * 0.16;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = `rgba(${sec[0]}, ${sec[1]}, ${sec[2]}, ${alpha})`;
          ctx.lineWidth = 0.75;
          ctx.stroke();
        }
      }
    }
  }

  function drawRipplesAndSparks() {
    const pr = activePalette.primary;
    const tr = activePalette.tertiary;

    for (let i = ripples.length - 1; i >= 0; i--) {
      const rip = ripples[i];
      rip.radius += rip.speed;
      rip.alpha -= rip.decay;

      if (rip.alpha <= 0 || rip.radius > rip.maxRadius) {
        ripples.splice(i, 1);
        continue;
      }

      ctx.beginPath();
      ctx.arc(rip.x, rip.y, rip.radius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${pr[0]}, ${pr[1]}, ${pr[2]}, ${rip.alpha * 0.55})`;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(rip.x, rip.y, Math.max(1, rip.radius - 6), 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${tr[0]}, ${tr[1]}, ${tr[2]}, ${rip.alpha * 0.35})`;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx;
      s.y += s.vy;
      s.vx *= 0.94;
      s.vy *= 0.94;
      s.alpha -= 0.025;

      if (s.alpha <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      const rgb = activePalette[s.colorKey];
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${s.alpha})`;
      ctx.fill();
    }
  }

  function lerpPalette() {
    for (const key of ['primary', 'secondary', 'tertiary']) {
      for (let c = 0; c < 3; c++) {
        activePalette[key][c] += (targetPalette[key][c] - activePalette[key][c]) * 0.07;
      }
    }
  }

  function renderFrame(time) {
    lerpPalette();
    ctx.clearRect(0, 0, width, height);

    if (mode !== 'warp') {
      drawScrollWaveRibbons(time);
    }

    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < nodes.length; i++) {
      if (!isPaused) nodes[i].update(time);
      nodes[i].draw();
    }

    if (mode !== 'warp') {
      drawConnections();
    }

    drawRipplesAndSparks();
    ctx.globalCompositeOperation = 'source-over';

    if (!isPaused) {
      requestAnimationFrame(renderFrame);
    }
  }

  // Render initial frame (and continue loop unless paused)
  requestAnimationFrame(renderFrame);

  return {
    setTheme(themeName) {
      if (palettes[themeName]) {
        targetPalette = palettes[themeName];
      }
    },
    setMode(newMode) {
      mode = newMode;
      localStorage.setItem('portfolio-v3-bg-mode', newMode);
      document.documentElement.setAttribute('data-bg-mode', newMode);
    },
    getMode() {
      return mode;
    },
    togglePause() {
      isPaused = !isPaused;
      if (!isPaused) {
        requestAnimationFrame(renderFrame);
      }
      return isPaused;
    },
    isPaused() {
      return isPaused;
    },
    spawnBurst(x, y) {
      if (!isPaused) spawnShockwave(x, y, 250, 1);
    }
  };
}

/* ==========================================================================
   3. THEME SWITCHER & BACKGROUND HUD CONTROLS
   ========================================================================== */
function initThemeSwitcher(bgEngine) {
  const buttons = document.querySelectorAll('.theme-btn');
  if (!buttons.length) return;

  const saved = localStorage.getItem('portfolio-v3-theme') || 'nebula';
  applyTheme(saved);

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-theme-target');
      if (!target) return;
      applyTheme(target);
      if (bgEngine) {
        const rect = btn.getBoundingClientRect();
        bgEngine.spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);
      }
    });
  });

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('portfolio-v3-theme', theme);
    buttons.forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-theme-target') === theme);
    });
    if (bgEngine) bgEngine.setTheme(theme);
  }
}

function initHudControls(bgEngine, prefersReducedMotion) {
  if (!bgEngine) return;
  const modeBtns = document.querySelectorAll('[data-bg-mode-btn]');
  const toggleBtn = document.getElementById('motionToggleBtn');

  const currentMode = bgEngine.getMode();
  modeBtns.forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('data-bg-mode-btn') === currentMode);
    btn.addEventListener('click', () => {
      const m = btn.getAttribute('data-bg-mode-btn');
      bgEngine.setMode(m);
      modeBtns.forEach((b) => b.classList.toggle('active', b === btn));
      const rect = btn.getBoundingClientRect();
      bgEngine.spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);
    });
  });

  if (toggleBtn) {
    toggleBtn.textContent = prefersReducedMotion ? '▶' : '❚❚';
    toggleBtn.addEventListener('click', () => {
      const paused = bgEngine.togglePause();
      toggleBtn.textContent = paused ? '▶' : '❚❚';
      toggleBtn.setAttribute('aria-pressed', String(paused));
    });
  }
}

/* ==========================================================================
   4. NAVBAR SCROLL SPY & MOBILE MENU
   ========================================================================== */
function initNavbarAndScrollSpy() {
  const navbar = document.getElementById('floatingNavbar');
  const toggle = document.getElementById('mobileMenuToggle');
  const navWrap = document.querySelector('.nav-links-wrap');
  const navLinks = document.querySelectorAll('.nav-links a[data-nav]');
  const sections = document.querySelectorAll('section[data-section]');

  window.addEventListener('scroll', () => {
    if (navbar) {
      navbar.classList.toggle('scrolled', window.scrollY > 36);
    }
  }, { passive: true });

  if (toggle && navWrap) {
    toggle.addEventListener('click', () => {
      const open = navWrap.classList.toggle('open');
      toggle.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', String(open));
    });

    navLinks.forEach((link) => {
      link.addEventListener('click', () => {
        navWrap.classList.remove('open');
        toggle.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  if (sections.length && navLinks.length) {
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute('data-section');
            navLinks.forEach((l) => l.classList.toggle('active', l.getAttribute('data-nav') === id));
          }
        });
      },
      { rootMargin: '-38% 0px -52% 0px', threshold: 0 }
    );

    sections.forEach((sec) => spy.observe(sec));
  }
}

/* ==========================================================================
   5. SCROLL REVEAL CHOREOGRAPHY
   ========================================================================== */
function initScrollReveals() {
  const revealEls = document.querySelectorAll('[data-reveal]');
  if (!revealEls.length) return;

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
  );

  revealEls.forEach((el) => observer.observe(el));
}

/* ==========================================================================
   6. 3D GLASS TILT, SPECULAR HIGHLIGHT & MAGNETIC ELEMENTS
   ========================================================================== */
function initGlassTiltAndSpecular() {
  const surfaces = document.querySelectorAll('.glass-surface');
  if (!surfaces.length) return;
  const isTouch = window.matchMedia('(pointer: coarse)').matches;

  surfaces.forEach((card) => {
    const tiltMode = card.getAttribute('data-tilt');
    const maxAngle = tiltMode === 'portrait' ? 7 : tiltMode === 'card' ? 4.5 : 2;

    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      card.style.setProperty('--mouse-x', `${x}px`);
      card.style.setProperty('--mouse-y', `${y}px`);

      if (!isTouch && tiltMode) {
        const nx = x / rect.width - 0.5;
        const ny = y / rect.height - 0.5;
        const rx = (-ny * maxAngle).toFixed(2);
        const ry = (nx * maxAngle).toFixed(2);
        card.style.transform = `perspective(1000px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-2px)`;
      }
    });

    card.addEventListener('mouseleave', () => {
      card.style.setProperty('--mouse-x', '-500px');
      card.style.setProperty('--mouse-y', '-500px');
      card.style.transform = '';
    });
  });
}

function initMagneticElements() {
  if (window.matchMedia('(pointer: coarse)').matches) return;
  const items = document.querySelectorAll('.magnetic-el');

  items.forEach((el) => {
    el.addEventListener('mousemove', (e) => {
      const rect = el.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.18;
      const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.18;
      el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    });
    el.addEventListener('mouseleave', () => {
      el.style.transform = '';
    });
  });
}

/* ==========================================================================
   7. CURSOR SPOTLIGHT AURA
   ========================================================================== */
function initCursorSpotlight(prefersReducedMotion) {
  const spot = document.querySelector('.cursor-spotlight');
  if (!spot || prefersReducedMotion) return;

  let cx = window.innerWidth * 0.5;
  let cy = window.innerHeight * 0.4;
  let tx = cx;
  let ty = cy;

  window.addEventListener('mousemove', (e) => {
    tx = e.clientX;
    ty = e.clientY;
  }, { passive: true });

  function renderSpot() {
    cx += (tx - cx) * 0.11;
    cy += (ty - cy) * 0.11;
    spot.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
    requestAnimationFrame(renderSpot);
  }
  renderSpot();
}

/* ==========================================================================
   8. INTERACTIVE STACK CATEGORY FILTER
   ========================================================================== */
function initStackFilter() {
  const filterBtns = document.querySelectorAll('.filter-pill[data-filter]');
  const pills = document.querySelectorAll('.stack-pill[data-cat]');
  if (!filterBtns.length || !pills.length) return;

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.getAttribute('data-filter');
      filterBtns.forEach((b) => b.classList.toggle('active', b === btn));

      pills.forEach((pill) => {
        const cat = pill.getAttribute('data-cat');
        if (filter === 'all') {
          pill.classList.remove('dimmed', 'highlighted');
        } else if (cat === filter) {
          pill.classList.remove('dimmed');
          pill.classList.add('highlighted');
        } else {
          pill.classList.add('dimmed');
          pill.classList.remove('highlighted');
        }
      });
    });
  });
}

/* ==========================================================================
   9. FLOATING GLASS PROJECT PREVIEW & EMAIL COPY TOAST
   ========================================================================== */
function initFloatingProjectPreview() {
  const preview = document.getElementById('floatingPreview');
  const previewImg = document.getElementById('previewImg');
  const rows = document.querySelectorAll('.project-row[data-preview]');
  if (!preview || !previewImg || !rows.length) return;

  let mx = 0;
  let my = 0;
  let cx = 0;
  let cy = 0;
  let active = false;

  window.addEventListener('mousemove', (e) => {
    mx = e.clientX + 24;
    my = e.clientY - 90;
    if (mx + 340 > window.innerWidth) mx = e.clientX - 344;
    if (my + 220 > window.innerHeight) my = window.innerHeight - 230;
    if (my < 16) my = 16;
  }, { passive: true });

  function renderPreview() {
    if (active) {
      cx += (mx - cx) * 0.16;
      cy += (my - cy) * 0.16;
      preview.style.setProperty('--x', `${cx}px`);
      preview.style.setProperty('--y', `${cy}px`);
    }
    requestAnimationFrame(renderPreview);
  }
  renderPreview();

  rows.forEach((row) => {
    row.addEventListener('mouseenter', () => {
      const src = row.getAttribute('data-preview');
      if (src) {
        previewImg.src = src;
        active = true;
        preview.classList.add('active');
      }
    });
    row.addEventListener('mouseleave', () => {
      active = false;
      preview.classList.remove('active');
    });
  });
}

function initCopyEmail() {
  const buttons = document.querySelectorAll('[data-copy-email]');
  const toast = document.getElementById('copyToast');
  let timer = null;

  buttons.forEach((btn) => {
    btn.addEventListener('click', async () => {
      const email = btn.getAttribute('data-copy-email') || 'yad.wagh21@gmail.com';
      try {
        await navigator.clipboard.writeText(email);
      } catch {
        const temp = document.createElement('textarea');
        temp.value = email;
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
      }
      if (toast) {
        toast.textContent = `Copied ${email} to clipboard!`;
        toast.classList.add('show');
        clearTimeout(timer);
        timer = setTimeout(() => toast.classList.remove('show'), 2600);
      }
    });
  });
}
