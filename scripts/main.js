(function () {
  'use strict';

  const activePage = document.body.getAttribute('data-page') || 'home';
  if (typeof window.renderPortfolioShell === 'function') {
    window.renderPortfolioShell(activePage);
  }

  const STORAGE_KEYS = {
    theme: 'surya_portfolio_theme',
    mode: 'surya_portfolio_mode',
    motion: 'surya_portfolio_motion',
    prism: 'surya_portfolio_prism',
  };

  const reducedMotionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

  const state = {
    theme: 'dark',
    motionRunning: !(reducedMotionQuery && reducedMotionQuery.matches),
    hasExplicitMotionPref: false,
    themeTransitioning: false,
    prismEnabled: true,
    heroMode: 'weave',
  };

  const GLYPH_POOL = ['·', ':', '˙', '-', '+', '×', '▫', '░', '▒', '◈', '⌖'];
  const SCRAMBLE_CHARS = '·+×⌖◈⌘/\\—|░01';
  const TRANSITION_GLYPHS = ['·', ':', '˙', '-', '+', '×', '▫', '▪', '░', '▒', '▓', '◈', '⌖', '⌘'];

  try {
    const savedTheme = localStorage.getItem(STORAGE_KEYS.theme);
    if (savedTheme === 'light' || savedTheme === 'dark') state.theme = savedTheme;

    const savedMode = localStorage.getItem(STORAGE_KEYS.mode);
    if (savedMode === 'weave' || savedMode === 'matrix' || savedMode === 'drift') {
      state.heroMode = savedMode;
    }

    const savedMotion = localStorage.getItem(STORAGE_KEYS.motion);
    if (savedMotion === 'running' || savedMotion === 'paused') {
      state.motionRunning = savedMotion === 'running';
      state.hasExplicitMotionPref = true;
    }

    const savedPrism = localStorage.getItem(STORAGE_KEYS.prism);
    if (savedPrism === 'on' || savedPrism === 'off') {
      state.prismEnabled = savedPrism === 'on';
    }
  } catch (_) {}

  const htmlEl = document.documentElement;
  const themeLabel = document.getElementById('theme-label');
  const metaThemeColor = document.querySelector('meta[name="theme-color"]');

  const fields = [];
  const ditherCards = [];

  function applyTheme(nextTheme) {
    state.theme = nextTheme;
    htmlEl.setAttribute('data-theme', nextTheme);
    if (themeLabel) themeLabel.textContent = nextTheme === 'dark' ? 'Light' : 'Dark';
    if (metaThemeColor) {
      metaThemeColor.setAttribute('content', nextTheme === 'dark' ? '#09090B' : '#F6F5F0');
    }
    try { localStorage.setItem(STORAGE_KEYS.theme, nextTheme); } catch (_) {}
    for (let i = 0; i < ditherCards.length; i++) ditherCards[i].redraw();
  }
  applyTheme(state.theme);

  // Toast & Clipboard
  const toastEl = document.getElementById('toast');
  let toastTimer = null;
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.remove('opacity-0', 'translate-y-2');
    toastEl.classList.add('opacity-100', 'translate-y-0');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.add('opacity-0', 'translate-y-2');
      toastEl.classList.remove('opacity-100', 'translate-y-0');
    }, 2200);
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast('Copied ' + text);
    } catch (_) {
      showToast(text);
    }
    document.body.removeChild(ta);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => showToast('Copied ' + text),
        () => fallbackCopy(text)
      );
    } else {
      fallbackCopy(text);
    }
  }

  // Kinetic Scramble Text
  function scrambleText(el, durationMs) {
    if (!state.motionRunning) return;
    const target = el.getAttribute('data-text') || el.textContent;
    const length = target.length;
    const start = performance.now();
    if (el._scrambleRaf) cancelAnimationFrame(el._scrambleRaf);

    function frame(now) {
      const progress = Math.min((now - start) / durationMs, 1);
      const revealed = Math.floor(progress * length);
      let out = '';
      for (let i = 0; i < length; i++) {
        const ch = target[i];
        if (ch === ' ') out += ' ';
        else if (i < revealed) out += ch;
        else out += SCRAMBLE_CHARS[(Math.floor(now / 36) + i * 7) % SCRAMBLE_CHARS.length];
      }
      el.textContent = out;
      if (progress < 1 && state.motionRunning) el._scrambleRaf = requestAnimationFrame(frame);
      else { el.textContent = target; el._scrambleRaf = null; }
    }
    el._scrambleRaf = requestAnimationFrame(frame);
  }

  document.querySelectorAll('.scramble-hover').forEach((el) => {
    el.addEventListener('mouseenter', () => scrambleText(el, 360));
  });

  function runLoadScrambles(scope) {
    (scope || document).querySelectorAll('.scramble-load').forEach((el, idx) => {
      setTimeout(() => scrambleText(el, 560 + idx * 120), 80 + idx * 90);
    });
  }
  window.addEventListener('load', () => runLoadScrambles(document));

  // Micro-Pixel Glyph Canvas Engine
  function getCanvasColors() {
    const styles = getComputedStyle(htmlEl);
    return {
      base: styles.getPropertyValue('--glyph-base').trim() || 'rgba(244,243,238,0.12)',
      mid: styles.getPropertyValue('--glyph-mid').trim() || 'rgba(244,243,238,0.29)',
      accent: styles.getPropertyValue('--glyph-accent').trim() || 'rgba(234,88,12,0.78)',
    };
  }

  let pausedTime = 0;
  let lastTick = performance.now();
  let tickRaf = null;

  const BAYER_8X8 = [
    [ 0, 48, 12, 60,  3, 51, 15, 63],
    [32, 16, 44, 28, 35, 19, 47, 31],
    [ 8, 56,  4, 52, 11, 59,  7, 55],
    [40, 24, 36, 20, 43, 27, 39, 23],
    [ 2, 50, 14, 62,  1, 49, 13, 61],
    [34, 18, 46, 30, 33, 17, 45, 29],
    [10, 58,  6, 54,  9, 57,  5, 53],
    [42, 26, 38, 22, 41, 25, 37, 21],
  ];
  const BAYER_FLAT = new Float32Array(64);
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      BAYER_FLAT[(r << 3) | c] = (BAYER_8X8[r][c] + 0.5) / 64;
    }
  }

  function drawAllFields() {
    for (let i = 0; i < fields.length; i++) fields[i].draw(pausedTime);
  }

  function createGlyphField(canvas, container, kind) {
    const ctx = canvas.getContext('2d');
    const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999, active: false };
    const trail = [];
    const ripples = [];
    let width = 0, height = 0, cols = 0, rows = 0;
    let inView = true;
    const cell = 9;
    const glyphPx = 5.5;
    let spriteAtlas = null, atlasTheme = '', atlasDpr = 0;

    function buildSpriteAtlas(dpr) {
      const colors = getCanvasColors();
      const isDark = state.theme === 'dark';
      // 0: base, 1: mid, 2: classic accent, 3..8: prismatic spectral ring dispersion palette
      const palette = isDark
        ? [
            colors.base,
            colors.mid,
            colors.accent,
            'rgba(56, 189, 248, 0.92)',  // 3: electric cyan
            'rgba(59, 130, 246, 0.90)',  // 4: cobalt blue
            'rgba(168, 85, 247, 0.90)',  // 5: spectral violet
            'rgba(255, 77, 26, 0.92)',   // 6: fiery orange-red
            'rgba(250, 204, 21, 0.92)',  // 7: solar gold
            'rgba(255, 255, 255, 0.94)', // 8: specular white core
          ]
        : [
            colors.base,
            colors.mid,
            colors.accent,
            'rgba(2, 132, 199, 0.94)',   // 3: cyan
            'rgba(37, 99, 235, 0.94)',   // 4: cobalt
            'rgba(147, 51, 234, 0.94)',  // 5: violet
            'rgba(234, 67, 20, 0.96)',   // 6: orange-red
            'rgba(202, 138, 4, 0.96)',   // 7: gold
            'rgba(17, 17, 20, 0.96)',    // 8: crisp core
          ];
      const tile = Math.ceil(cell * dpr);
      const off = document.createElement('canvas');
      off.width = tile * GLYPH_POOL.length;
      off.height = tile * palette.length;
      const octx = off.getContext('2d');
      octx.font = '600 ' + (glyphPx * dpr) + 'px "JetBrains Mono", monospace';
      octx.textAlign = 'center';
      octx.textBaseline = 'middle';
      for (let row = 0; row < palette.length; row++) {
        octx.fillStyle = palette[row];
        for (let i = 0; i < GLYPH_POOL.length; i++) {
          octx.fillText(GLYPH_POOL[i], i * tile + tile * 0.5, row * tile + tile * 0.5);
        }
      }
      spriteAtlas = { canvas: off, tile };
      atlasTheme = state.theme;
      atlasDpr = dpr;
    }

    function resize() {
      const rect = container.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(width / cell) + 1;
      rows = Math.ceil(height / cell) + 1;
    }

    container.addEventListener('pointermove', (e) => {
      const rect = container.getBoundingClientRect();
      pointer.tx = e.clientX - rect.left;
      pointer.ty = e.clientY - rect.top;
      pointer.active = true;
      trail.push({ x: pointer.tx, y: pointer.ty, life: 1 });
      if (trail.length > 10) trail.shift();
    });

    container.addEventListener('pointerdown', (e) => {
      if (!state.motionRunning) return;
      if (e.target.closest('a, button, input, select, textarea')) return;
      const rect = container.getBoundingClientRect();
      ripples.push({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        r: 0,
        maxR: Math.max(width, height) * 0.48,
        life: 1,
      });
      if (ripples.length > 4) ripples.shift();
    });

    container.addEventListener('pointerleave', () => { pointer.active = false; });

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            inView = entry.isIntersecting;
            if (inView && !state.motionRunning) draw(pausedTime);
          });
        },
        { rootMargin: '120px 0px' }
      );
      io.observe(container);
    }

    resize();
    window.addEventListener('resize', () => {
      resize();
      if (!state.motionRunning) draw(pausedTime);
    });

    function draw(timeSec) {
      if (!inView || width < 2 || height < 2) return;
      if (container.offsetParent === null) return;

      ctx.clearRect(0, 0, width, height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (!spriteAtlas || atlasTheme !== state.theme || atlasDpr !== dpr) {
        buildSpriteAtlas(dpr);
      }

      if (state.motionRunning) {
        if (pointer.active) {
          if (pointer.x < -1000) { pointer.x = pointer.tx; pointer.y = pointer.ty; }
          else { pointer.x += (pointer.tx - pointer.x) * 0.18; pointer.y += (pointer.ty - pointer.y) * 0.18; }
        } else {
          pointer.x += (-9999 - pointer.x) * 0.05;
          pointer.y += (-9999 - pointer.y) * 0.05;
        }

        for (let i = trail.length - 1; i >= 0; i--) {
          trail[i].life -= 0.045;
          if (trail[i].life <= 0) trail.splice(i, 1);
        }
        for (let i = ripples.length - 1; i >= 0; i--) {
          ripples[i].r += 8.5;
          ripples[i].life = Math.max(0, 1 - ripples[i].r / ripples[i].maxR);
          if (ripples[i].life <= 0.01) ripples.splice(i, 1);
        }
      }

      ctx.imageSmoothingEnabled = false;
      const tile = spriteAtlas.tile;
      const radius = kind === 'hero' ? 175 : 155;
      const scanRow = ((timeSec * 14) % (rows + 14)) - 7;
      const scanCol = ((timeSec * 11) % (cols + 18)) - 9;
      const dir = kind === 'hero' ? 1 : -1;

      for (let r = 0; r < rows; r++) {
        const y = r * cell + cell * 0.5;
        const rowScan = Math.max(0, 1 - Math.abs(r - scanRow) / 3.2);
        for (let c = 0; c < cols; c++) {
          const x = c * cell + cell * 0.5;
          const colScan = Math.max(0, 1 - Math.abs(c - scanCol) / 3.6);
          const cellHash = Math.sin(c * 12.9898 + r * 78.233) * 43758.5453;
          const grain = cellHash - Math.floor(cellHash);

          let wave = 0, driftX = 0, driftY = 0;
          if (state.heroMode === 'weave') {
            const warp = Math.sin(c * 0.24 - timeSec * 1.6 * dir + Math.sin(r * 0.12) * 1.3);
            const weft = Math.cos(r * 0.26 + timeSec * 1.3 * dir + Math.cos(c * 0.11) * 1.1);
            const diag = Math.sin((c + r * dir) * 0.19 - timeSec * 2.0);
            wave = ((warp * weft * 0.68 + diag * 0.32) + 1) * 0.5;
            driftY = Math.sin(c * 0.22 + timeSec * 1.7) * 1.2;
          } else if (state.heroMode === 'matrix') {
            const colSpeed = 1.8 + grain * 1.7;
            const stream = Math.sin(r * 0.32 - timeSec * colSpeed * 1.6 * dir + Math.sin(c * 2.3) * 4.2);
            const shimmer = Math.cos(c * 0.42 + r * 0.16 + timeSec * 2.4);
            wave = ((stream * 0.72 + shimmer * 0.28) + 1) * 0.5;
            driftY = stream * 1.5 * dir;
          } else {
            const dxC = c - cols * 0.5;
            const dyC = r - rows * 0.5;
            const distC = Math.hypot(dxC, dyC);
            const angle = Math.atan2(dyC, dxC);
            const spiral = Math.sin(distC * 0.26 - timeSec * 1.7 * dir + angle * 2.0);
            const pulse = Math.cos(distC * 0.14 + timeSec * 1.05);
            wave = ((spiral * 0.65 + pulse * 0.35) + 1) * 0.5;
            driftX = Math.cos(angle + timeSec) * 1.1;
            driftY = Math.sin(angle + timeSec) * 1.1;
          }

          const scanBoost = kind === 'hero' ? Math.max(rowScan * 0.42, colScan * 0.32) : rowScan * 0.38;
          let boost = 0, pushX = 0, pushY = 0;

          if (state.motionRunning && (pointer.active || pointer.x > -500)) {
            const dx = x - pointer.x;
            const dy = y - pointer.y;
            if (dx > -radius && dx < radius && dy > -radius && dy < radius) {
              const dist = Math.hypot(dx, dy);
              if (dist < radius) {
                boost = Math.pow(1 - dist / radius, 1.45);
                if (dist > 0.5) { pushX = (dx / dist) * boost * 5.5; pushY = (dy / dist) * boost * 5.5; }
              }
            }
          }

          if (state.motionRunning) {
            for (let t = 0; t < trail.length; t++) {
              const pt = trail[t];
              const tdx = x - pt.x, tdy = y - pt.y;
              if (tdx > -85 && tdx < 85 && tdy > -85 && tdy < 85) {
                const d = Math.hypot(tdx, tdy);
                if (d < 85) boost = Math.max(boost, (1 - d / 85) * pt.life * 0.72);
              }
            }
          }

          let rippleBoost = 0;
          if (state.motionRunning) {
            for (let rp = 0; rp < ripples.length; rp++) {
              const rip = ripples[rp];
              const d = Math.hypot(x - rip.x, y - rip.y);
              const band = Math.abs(d - rip.r);
              if (band < 34) rippleBoost = Math.max(rippleBoost, (1 - band / 34) * rip.life);
            }
          }

          const intensity = Math.min(1, wave * 0.72 + scanBoost + boost * 0.92 + rippleBoost * 0.95);
          if (intensity < 0.16 && boost < 0.04) continue;

          const idx = Math.min(GLYPH_POOL.length - 1, Math.floor(intensity * GLYPH_POOL.length));

          let tier = 0;
          const isOrangeHot = boost > 0.34 || rippleBoost > 0.32 || (scanBoost > 0.34 && (c + r) % 2 === 0) || (intensity > 0.86 && grain > 0.52);

          let isParticle = false;
          if (state.prismEnabled && !isOrangeHot) {
            const twinkle = Math.sin(timeSec * (1.8 + grain * 2.4) + c * 1.93 + r * 3.17);
            const activeSpark = (twinkle > 0.965 && intensity > 0.26) ||
                                ((boost > 0.14 || rippleBoost > 0.14 || scanBoost > 0.20) && twinkle > 0.72 && ((c * 7 + r * 13) % 5 === 0));
            if (activeSpark) {
              isParticle = true;
              const pSeed = (c * 11 + r * 17 + Math.floor(timeSec * 0.9)) % 6;
              tier = pSeed === 5 ? 8 : (3 + pSeed);
            }
          }

          if (!isParticle) {
            if (isOrangeHot) tier = 2;
            else if (intensity > 0.48) tier = 1;
          }

          const dx = Math.round(x + driftX * 0.6 + pushX - cell * 0.5);
          const dy = Math.round(y + driftY * 0.6 + pushY - boost * 2.0 - cell * 0.5);
          ctx.drawImage(spriteAtlas.canvas, idx * tile, tier * tile, tile, tile, dx, dy, cell, cell);
        }
      }
    }

    return { draw, resize };
  }

  function createNavDitherBeam(canvas) {
    const host = canvas.parentElement;
    if (!host) return null;
    const ctx = canvas.getContext('2d');
    const step = 3; // 3px micro-pixel grid pitch
    const dot = 2;  // 2x2px crisp Bayer pixel leaving 1px grid gap
    const pointer = { x: -9999, tx: -9999, active: false };
    let width = 0, height = 0, cols = 0, rows = 0;
    let hoverAlpha = 0;
    let targetRise = 0;
    let rise = 0;
    let rafId = null;

    function resize() {
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(width / step) + 1;
      rows = Math.ceil(height / step) + 1;
    }

    function draw(nowSec) {
      if (width < 2 || height < 2) resize();
      if (width < 2 || height < 2) return;
      ctx.clearRect(0, 0, width, height);
      if (hoverAlpha <= 0.004) return;

      const bx = pointer.x;
      const halfW = 92 + 58 * rise;
      const minC = Math.max(0, Math.floor((bx - halfW) / step));
      const maxC = Math.min(cols - 1, Math.ceil((bx + halfW) / step));
      if (minC > maxC) return;

      const maxH = Math.max(6, height * (0.28 + 0.72 * rise) * hoverAlpha);
      const wavePhase = state.motionRunning ? nowSec * 3.0 : 0;

      const softPts = [];
      const accentPts = [];
      const corePts = [];
      const prismPts = [];

      for (let r = 0; r < rows; r++) {
        const py = r * step;
        const cy = py + 1;
        const vDist = Math.max(0, height - cy);
        const vy = Math.max(0, 1 - vDist / maxH);
        const isEdgeRow = vDist <= 3.5;
        if (vy <= 0 && !isEdgeRow) continue;

        const rowBayerBase = (r & 7) << 3;
        for (let c = minC; c <= maxC; c++) {
          const px = c * step;
          const cx = px + 1;
          const nx = Math.abs(cx - bx) / halfW;
          if (nx >= 1) continue;

          const vx = 1 - nx;
          const shimmer = 0.06 * Math.sin(c * 0.25 - wavePhase + r * 0.35);
          const plume = (vx * vx) * Math.pow(vy, 1.45) * (0.88 + shimmer) * hoverAlpha;
          const edgeBeam = isEdgeRow ? Math.pow(vx, 1.35) * hoverAlpha : 0;
          const density = Math.min(0.98, Math.max(plume, edgeBeam));
          const bayer = BAYER_FLAT[rowBayerBase | (c & 7)];
          if (density <= bayer) continue;

          if (isEdgeRow && vx > 0.62 && hoverAlpha > 0.35) {
            corePts.push(px, py);
          } else if (edgeBeam > 0.16 || (vx > 0.40 && vy > 0.46)) {
            accentPts.push(px, py);
          } else if (state.prismEnabled && ((c * 7 + r * 13) % 9 === 0)) {
            prismPts.push(px, py);
          } else {
            softPts.push(px, py);
          }
        }
      }

      const isDark = state.theme === 'dark';
      if (softPts.length > 0) {
        ctx.fillStyle = isDark ? 'rgba(244, 243, 238, 0.34)' : 'rgba(17, 17, 20, 0.48)';
        for (let i = 0; i < softPts.length; i += 2) ctx.fillRect(softPts[i], softPts[i + 1], dot, dot);
      }
      if (prismPts.length > 0) {
        ctx.fillStyle = isDark ? 'rgba(56, 189, 248, 0.85)' : 'rgba(2, 132, 199, 0.92)';
        for (let i = 0; i < prismPts.length; i += 2) ctx.fillRect(prismPts[i], prismPts[i + 1], dot, dot);
      }
      if (accentPts.length > 0) {
        ctx.fillStyle = isDark ? 'rgba(234, 88, 12, 0.86)' : 'rgba(194, 65, 12, 0.95)';
        for (let i = 0; i < accentPts.length; i += 2) ctx.fillRect(accentPts[i], accentPts[i + 1], dot, dot);
      }
      if (corePts.length > 0) {
        ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.95)' : 'rgba(17, 17, 20, 0.98)';
        for (let i = 0; i < corePts.length; i += 2) ctx.fillRect(corePts[i], corePts[i + 1], step, dot);
      }
    }

    function stepFrame(now) {
      const targetAlpha = pointer.active ? 1 : 0;
      hoverAlpha += (targetAlpha - hoverAlpha) * (pointer.active ? 0.20 : 0.14);
      rise += (targetRise - rise) * (pointer.active ? 0.18 : 0.14);

      if (pointer.active) {
        if (pointer.x < -1000) pointer.x = pointer.tx;
        else pointer.x += (pointer.tx - pointer.x) * 0.28;
      }

      draw(now / 1000);

      if (state.motionRunning && (pointer.active || hoverAlpha > 0.008)) {
        rafId = requestAnimationFrame(stepFrame);
      } else {
        if (!pointer.active) {
          hoverAlpha = 0;
          rise = 0;
          ctx.clearRect(0, 0, width, height);
        }
        rafId = null;
      }
    }

    function wake() {
      if (state.motionRunning) {
        if (rafId === null) rafId = requestAnimationFrame(stepFrame);
      } else {
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        hoverAlpha = pointer.active ? 1 : 0;
        rise = pointer.active ? targetRise : 0;
        pointer.x = pointer.tx;
        draw(0);
      }
    }

    function updatePointer(e, snapX) {
      if (e.pointerType === 'touch') return;
      if (width < 2 || height < 2) resize();
      const rect = host.getBoundingClientRect();
      pointer.tx = e.clientX - rect.left;
      if (snapX) pointer.x = pointer.tx;
      pointer.active = true;
      targetRise = e.target.closest('a, button') ? 1 : 0.35;
      wake();
    }

    host.addEventListener('pointerenter', (e) => updatePointer(e, true));
    host.addEventListener('pointermove', (e) => updatePointer(e, false));
    host.addEventListener('pointerleave', () => {
      pointer.active = false;
      targetRise = 0;
      wake();
    });

    resize();
    window.addEventListener('resize', resize);
    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(resize);
      ro.observe(canvas);
    }

    return {
      resize,
      redraw: () => {
        if (hoverAlpha > 0.004) draw(performance.now() / 1000);
      },
    };
  }

  document.querySelectorAll('.glyph-canvas').forEach((canvas) => {
    const container = canvas.closest('[data-glyph-section]');
    if (container) fields.push(createGlyphField(canvas, container, canvas.getAttribute('data-kind') || 'hero'));
  });

  const navBeamCanvas = document.getElementById('nav-beam-canvas');
  if (navBeamCanvas) {
    const navBeam = createNavDitherBeam(navBeamCanvas);
    if (navBeam) ditherCards.push(navBeam);
  }

  // Center-Out Multi-Band Radial Glyph Theme Transition
  const themeTransitionCanvas = document.getElementById('theme-transition-canvas');
  function runGlyphThemeTransition(nextTheme) {
    if (!state.motionRunning || !themeTransitionCanvas || state.themeTransitioning) {
      applyTheme(nextTheme);
      if (!state.motionRunning) drawAllFields();
      return;
    }
    state.themeTransitioning = true;
    const ctx = themeTransitionCanvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth, h = window.innerHeight;
    themeTransitionCanvas.width = Math.floor(w * dpr);
    themeTransitionCanvas.height = Math.floor(h * dpr);
    themeTransitionCanvas.classList.remove('hidden');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = w * 0.5, cy = h * 0.5;
    const maxR = Math.hypot(cx, cy) + 150;
    const cell = 10;
    const cols = Math.ceil(w / cell) + 1, rows = Math.ceil(h / cell) + 1;
    const incomingBg = nextTheme === 'dark' ? '#09090B' : '#F6F5F0';
    const incomingInk = nextTheme === 'dark' ? 'rgba(244, 243, 238, 0.78)' : 'rgba(17, 17, 20, 0.72)';
    const incomingSoft = nextTheme === 'dark' ? 'rgba(244, 243, 238, 0.36)' : 'rgba(17, 17, 20, 0.34)';
    const incomingAccent = nextTheme === 'dark' ? '#EA580C' : '#C2410C';
    const prismSpectrum = nextTheme === 'dark'
      ? ['#38BDF8', '#3B82F6', '#A855F7', '#FF4D1A', '#FACC15']
      : ['#0284C7', '#2563EB', '#9333EA', '#EA4314', '#CA8A04'];
    const prismCore = nextTheme === 'dark' ? '#FFFFFF' : '#111114';

    const durationMs = 1240, split = 0.54;
    const start = performance.now();
    let themeSwitched = false;

    ctx.font = '600 7.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    function easeInOutSine(t) { return -(Math.cos(Math.PI * t) - 1) / 2; }

    function drawEdgeGlyph(c, r, x, y, signedDist, bandHalf, tickFrame, fadeMul) {
      const absD = Math.abs(signedDist);
      if (absD > bandHalf) return;
      const strength = (1 - absD / bandHalf) * fadeMul;
      if (strength < 0.08) return;
      const hash = ((c * 37 + r * 73) ^ (c * 13)) & 31;
      if (signedDist > bandHalf * 0.35 && (hash + tickFrame) % 3 === 0) return;
      const glyphPos = Math.min(TRANSITION_GLYPHS.length - 1, Math.floor((strength * 0.8 + (hash % 5) * 0.05) * TRANSITION_GLYPHS.length));
      const animIdx = (glyphPos + ((hash + tickFrame) % 3)) % TRANSITION_GLYPHS.length;
      const isSparkParticle = state.prismEnabled && strength > 0.28 && ((hash + tickFrame) % 7 === 0);
      if (isSparkParticle) {
        const pIdx = (hash + c + r) % (prismSpectrum.length + 1);
        ctx.fillStyle = pIdx === prismSpectrum.length ? prismCore : prismSpectrum[pIdx];
        ctx.globalAlpha = Math.min(1, strength * 1.05);
      } else if (strength > 0.60 && (c + r + tickFrame) % 2 === 0) {
        ctx.fillStyle = incomingAccent; ctx.globalAlpha = Math.min(1, strength * 1.08);
      } else if (strength > 0.36) {
        ctx.fillStyle = incomingInk; ctx.globalAlpha = strength * 0.92;
      } else {
        ctx.fillStyle = incomingSoft; ctx.globalAlpha = strength * 0.85;
      }
      ctx.fillText(TRANSITION_GLYPHS[animIdx], x, y);
    }

    function step(now) {
      const rawT = Math.min((now - start) / durationMs, 1);
      const tickFrame = Math.floor(now / 42);
      ctx.clearRect(0, 0, w, h);

      if (rawT < split) {
        const p = easeInOutSine(rawT / split);
        const outerR = p * (maxR + 70);
        const feather = 110, glyphBand = 128;
        for (let r = 0; r < rows; r++) {
          const y = r * cell + cell * 0.5, dy = y - cy;
          for (let c = 0; c < cols; c++) {
            const x = c * cell + cell * 0.5, dx = x - cx;
            const dist = Math.hypot(dx, dy);
            const angle = Math.atan2(dy, dx);
            const rippleEdge = outerR + Math.sin(angle * 7 + rawT * 8) * 14 + Math.cos(angle * 13 - rawT * 6) * 7;
            if (dist > rippleEdge + glyphBand) continue;
            const cover = Math.max(0, Math.min(1, (rippleEdge - dist + feather * 0.32) / feather));
            if (cover > 0.01) {
              ctx.globalAlpha = cover; ctx.fillStyle = incomingBg;
              ctx.fillRect(c * cell, r * cell, cell + 0.6, cell + 0.6);
            }
            const signedDist = dist - rippleEdge;
            if (signedDist > -glyphBand * 1.15 && signedDist < glyphBand * 0.85) {
              drawEdgeGlyph(c, r, x, y, signedDist, glyphBand, tickFrame, 1.0);
            }
          }
        }
        ctx.globalAlpha = 1;
      } else {
        if (!themeSwitched) {
          document.body.style.transition = 'none';
          applyTheme(nextTheme);
          themeSwitched = true;
        }
        const p = easeInOutSine((rawT - split) / (1 - split));
        const revealR = p * (maxR + 90);
        const feather = 120, glyphBand = 132;
        const fadeMul = Math.max(0.18, 1 - p * 0.35);
        for (let r = 0; r < rows; r++) {
          const y = r * cell + cell * 0.5, dy = y - cy;
          for (let c = 0; c < cols; c++) {
            const x = c * cell + cell * 0.5, dx = x - cx;
            const dist = Math.hypot(dx, dy);
            const angle = Math.atan2(dy, dx);
            const rippleEdge = revealR + Math.sin(angle * 7 - rawT * 7) * 14 + Math.cos(angle * 11 + rawT * 5) * 7;
            const remain = Math.max(0, Math.min(1, (dist - rippleEdge + feather * 0.38) / feather));
            if (remain > 0.01) {
              ctx.globalAlpha = remain; ctx.fillStyle = incomingBg;
              ctx.fillRect(c * cell, r * cell, cell + 0.6, cell + 0.6);
            }
            const signedDist = rippleEdge - dist;
            if (signedDist > -glyphBand * 0.9 && signedDist < glyphBand * 1.05) {
              drawEdgeGlyph(c, r, x, y, signedDist, glyphBand, tickFrame, fadeMul);
            }
          }
        }
        ctx.globalAlpha = 1;
      }

      if (rawT < 1) requestAnimationFrame(step);
      else {
        if (!themeSwitched) applyTheme(nextTheme);
        document.body.style.transition = '';
        ctx.clearRect(0, 0, w, h);
        themeTransitionCanvas.classList.add('hidden');
        state.themeTransitioning = false;
      }
    }
    requestAnimationFrame(step);
  }

  function tick(now) {
    const dt = (now - lastTick) / 1000;
    lastTick = now;
    if (state.motionRunning) {
      pausedTime += dt;
      drawAllFields();
      tickRaf = requestAnimationFrame(tick);
    } else {
      tickRaf = null;
    }
  }

  function startAnimationLoop() {
    if (tickRaf !== null) return;
    lastTick = performance.now();
    tickRaf = requestAnimationFrame(tick);
  }

  function stopAnimationLoop() {
    if (tickRaf !== null) {
      cancelAnimationFrame(tickRaf);
      tickRaf = null;
    }
  }

  // Controls
  const themeBtn = document.getElementById('theme-toggle');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      runGlyphThemeTransition(state.theme === 'dark' ? 'light' : 'dark');
    });
  }

  const motionBtn = document.getElementById('motion-toggle');
  const motionLabel = document.getElementById('motion-label');
  const motionDot = document.getElementById('motion-dot');

  function syncMotionUI() {
    document.body.setAttribute('data-motion', state.motionRunning ? 'running' : 'paused');
    if (motionBtn) motionBtn.setAttribute('aria-pressed', String(state.motionRunning));
    if (motionLabel) motionLabel.textContent = state.motionRunning ? 'Glyphs: On' : 'Glyphs: Off';
    if (motionDot) motionDot.style.opacity = state.motionRunning ? '1' : '0.3';
    if (state.motionRunning) {
      startAnimationLoop();
    } else {
      stopAnimationLoop();
      drawAllFields();
    }
  }

  syncMotionUI();

  if (motionBtn) {
    motionBtn.addEventListener('click', () => {
      state.motionRunning = !state.motionRunning;
      state.hasExplicitMotionPref = true;
      try {
        localStorage.setItem(STORAGE_KEYS.motion, state.motionRunning ? 'running' : 'paused');
      } catch (_) {}
      syncMotionUI();
    });
  }

  if (reducedMotionQuery && typeof reducedMotionQuery.addEventListener === 'function') {
    reducedMotionQuery.addEventListener('change', (e) => {
      if (!state.hasExplicitMotionPref) {
        state.motionRunning = !e.matches;
        syncMotionUI();
      }
    });
  }

  function syncModeButtons() {
    document.querySelectorAll('.hero-mode-btn').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-mode') === state.heroMode));
    });
  }
  syncModeButtons();
  document.querySelectorAll('.hero-mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.heroMode = btn.getAttribute('data-mode') || 'weave';
      try { localStorage.setItem(STORAGE_KEYS.mode, state.heroMode); } catch (_) {}
      syncModeButtons();
      if (!state.motionRunning) drawAllFields();
    });
  });

  const prismBtn = document.getElementById('prism-toggle-btn');
  function syncPrismUI() {
    if (!prismBtn) return;
    prismBtn.setAttribute('aria-pressed', String(state.prismEnabled));
    prismBtn.textContent = state.prismEnabled ? 'Prism: On' : 'Prism: Off';
  }
  syncPrismUI();

  if (prismBtn) {
    prismBtn.addEventListener('click', () => {
      state.prismEnabled = !state.prismEnabled;
      try { localStorage.setItem(STORAGE_KEYS.prism, state.prismEnabled ? 'on' : 'off'); } catch (_) {}
      syncPrismUI();
      if (!state.motionRunning) drawAllFields();
    });
  }

  const mobileBtn = document.getElementById('mobile-menu-btn');
  const mobileMenu = document.getElementById('mobile-menu');
  const mobileIcon = document.getElementById('mobile-menu-icon');
  if (mobileBtn && mobileMenu) {
    mobileBtn.addEventListener('click', () => {
      const isOpen = !mobileMenu.classList.contains('hidden');
      mobileMenu.classList.toggle('hidden', isOpen);
      mobileBtn.setAttribute('aria-expanded', String(!isOpen));
      if (mobileIcon) mobileIcon.textContent = isOpen ? '+' : '×';
    });
    document.querySelectorAll('.mobile-nav-link').forEach((link) => {
      link.addEventListener('click', () => {
        mobileMenu.classList.add('hidden');
        mobileBtn.setAttribute('aria-expanded', 'false');
        if (mobileIcon) mobileIcon.textContent = '+';
      });
    });
  }

  document.querySelectorAll('.copy-email-btn').forEach((btn) => {
    btn.addEventListener('click', () => copyText('suryasrekanth@gmail.com'));
  });

  const topBtn = document.getElementById('back-to-top-btn');
  if (topBtn) {
    topBtn.addEventListener('click', () => {
      window.scrollTo({
        top: 0,
        behavior: state.motionRunning ? 'smooth' : 'auto',
      });
    });
  }

  // Project Card Hover Bayer Dithering & Micro-Pixel Grid
  function createProjectDitherCard(card, canvas) {
    const ctx = canvas.getContext('2d');
    const step = 3; // 3px pixel pitch
    const dot = 2;  // 2x2px crisp micro-pixel leaving a 1px micro-grid gap
    const gridCell = 12; // 4 x 3px aligned technical grid
    const coordsEl = card.querySelector('.project-coords');
    const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999, active: false };
    let width = 0, height = 0, cols = 0, rows = 0;
    let hoverAlpha = 0;
    let rafId = null;
    let gridPattern = null, gridTheme = '';
    const pulses = [];

    function updateCoords(x, y, visible) {
      if (!coordsEl) return;
      if (visible) {
        const px = String(Math.max(0, Math.round(x))).padStart(3, '0');
        const py = String(Math.max(0, Math.round(y))).padStart(3, '0');
        coordsEl.textContent = 'X:' + px + ' Y:' + py;
        coordsEl.style.opacity = '1';
      } else {
        coordsEl.style.opacity = '0';
      }
    }

    function buildGridPattern() {
      const isDark = state.theme === 'dark';
      const tile = document.createElement('canvas');
      tile.width = gridCell;
      tile.height = gridCell;
      const tctx = tile.getContext('2d');
      tctx.fillStyle = isDark ? 'rgba(244, 243, 238, 0.08)' : 'rgba(17, 17, 20, 0.10)';
      tctx.fillRect(0, 0, gridCell, 1);
      tctx.fillRect(0, 0, 1, gridCell);
      tctx.fillStyle = isDark ? 'rgba(234, 88, 12, 0.26)' : 'rgba(194, 65, 12, 0.28)';
      tctx.fillRect(0, 0, 1, 1);
      gridPattern = ctx.createPattern(tile, 'repeat');
      gridTheme = state.theme;
    }

    function resize() {
      const rect = card.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(width / step) + 1;
      rows = Math.ceil(height / step) + 1;
    }

    function draw(nowSec) {
      if (width < 2 || height < 2 || card.offsetParent === null) return;
      ctx.clearRect(0, 0, width, height);
      if (hoverAlpha <= 0.004 && pulses.length === 0) return;

      if (!gridPattern || gridTheme !== state.theme) {
        buildGridPattern();
      }

      if (gridPattern) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, hoverAlpha * 0.9);
        ctx.fillStyle = gridPattern;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }

      const radius = 235;
      const radiusSq = radius * radius;
      const softPts = [];
      const midPts = [];
      const accentPts = [];
      const phase = state.motionRunning ? nowSec * 2.2 : 0;

      for (let r = 0; r < rows; r++) {
        const py = r * step;
        const cy = py + 1;
        const dy = cy - pointer.y;
        const dySq = dy * dy;
        const rowBayerBase = (r & 7) << 3;

        for (let c = 0; c < cols; c++) {
          const px = c * step;
          const cx = px + 1;
          const dx = cx - pointer.x;
          const distSq = dx * dx + dySq;

          let prox = 0;
          if (distSq < radiusSq) {
            prox = 1 - Math.sqrt(distSq) / radius;
          }

          let pulseBoost = 0;
          for (let p = 0; p < pulses.length; p++) {
            const pul = pulses[p];
            const pd = Math.hypot(cx - pul.x, cy - pul.y);
            const band = Math.abs(pd - pul.r);
            if (band < 26) {
              pulseBoost = Math.max(pulseBoost, (1 - band / 26) * pul.life);
            }
          }

          const ambient = 0.055 + 0.025 * Math.sin(c * 0.16 - phase + r * 0.11);
          const cursorBoost = prox > 0 ? Math.pow(prox, 1.45) * 0.90 : 0;
          const density = Math.min(0.96, (ambient + cursorBoost + pulseBoost * 0.7) * Math.max(hoverAlpha, pulseBoost));
          const bayer = BAYER_FLAT[rowBayerBase | (c & 7)];

          if (density <= bayer) continue;

          if ((prox > 0.36 && ((c + r) & 1) === 0 && density > 0.44) || pulseBoost > 0.32) {
            accentPts.push(px, py);
          } else if (density > 0.32) {
            midPts.push(px, py);
          } else {
            softPts.push(px, py);
          }
        }
      }

      const isDark = state.theme === 'dark';
      if (softPts.length > 0) {
        ctx.fillStyle = isDark ? 'rgba(244, 243, 238, 0.11)' : 'rgba(17, 17, 20, 0.18)';
        for (let i = 0; i < softPts.length; i += 2) ctx.fillRect(softPts[i], softPts[i + 1], dot, dot);
      }
      if (midPts.length > 0) {
        ctx.fillStyle = isDark ? 'rgba(244, 243, 238, 0.25)' : 'rgba(17, 17, 20, 0.36)';
        for (let i = 0; i < midPts.length; i += 2) ctx.fillRect(midPts[i], midPts[i + 1], dot, dot);
      }
      if (accentPts.length > 0) {
        ctx.fillStyle = isDark ? 'rgba(234, 88, 12, 0.56)' : 'rgba(194, 65, 12, 0.68)';
        for (let i = 0; i < accentPts.length; i += 2) ctx.fillRect(accentPts[i], accentPts[i + 1], dot, dot);
      }
    }

    function stepFrame(now) {
      const targetAlpha = pointer.active ? 1 : 0;
      hoverAlpha += (targetAlpha - hoverAlpha) * (pointer.active ? 0.22 : 0.14);

      if (pointer.active) {
        if (pointer.x < -1000) {
          pointer.x = pointer.tx;
          pointer.y = pointer.ty;
        } else {
          pointer.x += (pointer.tx - pointer.x) * 0.28;
          pointer.y += (pointer.ty - pointer.y) * 0.28;
        }
      }

      for (let i = pulses.length - 1; i >= 0; i--) {
        pulses[i].r += 10;
        pulses[i].life = Math.max(0, 1 - pulses[i].r / pulses[i].maxR);
        if (pulses[i].life <= 0.01) pulses.splice(i, 1);
      }

      draw(now / 1000);

      if (state.motionRunning && (pointer.active || hoverAlpha > 0.008 || pulses.length > 0)) {
        rafId = requestAnimationFrame(stepFrame);
      } else {
        if (!state.motionRunning) pulses.length = 0;
        if (!pointer.active && pulses.length === 0) {
          hoverAlpha = 0;
          ctx.clearRect(0, 0, width, height);
        }
        rafId = null;
      }
    }

    function wake() {
      if (state.motionRunning) {
        if (rafId === null) rafId = requestAnimationFrame(stepFrame);
      } else {
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        hoverAlpha = pointer.active ? 1 : 0;
        pointer.x = pointer.tx;
        pointer.y = pointer.ty;
        draw(0);
      }
    }

    card.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'touch') return;
      if (width < 2 || height < 2) resize();
      const rect = card.getBoundingClientRect();
      pointer.tx = e.clientX - rect.left;
      pointer.ty = e.clientY - rect.top;
      pointer.x = pointer.tx;
      pointer.y = pointer.ty;
      pointer.active = true;
      updateCoords(pointer.tx, pointer.ty, true);
      wake();
    });

    card.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      if (width < 2 || height < 2) resize();
      const rect = card.getBoundingClientRect();
      pointer.tx = e.clientX - rect.left;
      pointer.ty = e.clientY - rect.top;
      pointer.active = true;
      updateCoords(pointer.tx, pointer.ty, true);
      wake();
    });

    card.addEventListener('pointerdown', (e) => {
      if (!state.motionRunning || e.target.closest('a, button')) return;
      const rect = card.getBoundingClientRect();
      pulses.push({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        r: 0,
        maxR: Math.max(width, height) * 0.65,
        life: 1,
      });
      if (pulses.length > 3) pulses.shift();
      wake();
    });

    card.addEventListener('pointerleave', () => {
      pointer.active = false;
      updateCoords(0, 0, false);
      wake();
    });

    resize();
    window.addEventListener('resize', resize);

    return {
      resize,
      redraw: () => {
        if (hoverAlpha > 0.004) draw(performance.now() / 1000);
      },
    };
  }

  document.querySelectorAll('.project-item').forEach((card) => {
    const canvas = card.querySelector('.project-dither-canvas');
    if (canvas) ditherCards.push(createProjectDitherCard(card, canvas));
  });

  // Project Filter
  document.querySelectorAll('.project-filter').forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.getAttribute('data-filter');
      document.querySelectorAll('.project-filter').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      document.querySelectorAll('.project-item').forEach((item) => {
        const match = filter === 'all' || item.getAttribute('data-category') === filter;
        item.style.display = match ? '' : 'none';
      });
      requestAnimationFrame(() => {
        for (let i = 0; i < ditherCards.length; i++) ditherCards[i].resize();
      });
    });
  });

  // Stack Filter
  document.querySelectorAll('.stack-filter').forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.getAttribute('data-stack');
      document.querySelectorAll('.stack-filter').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      document.querySelectorAll('.stack-card').forEach((card) => {
        const match = filter === 'all' || card.getAttribute('data-group') === filter;
        card.style.opacity = match ? '1' : '0.24';
      });
    });
  });

  // Contact Composer
  const contactForm = document.getElementById('contact-form');
  const copyComposedBtn = document.getElementById('copy-composed-btn');
  function buildComposedMessage() {
    const rawName = (document.getElementById('sender-name') || {}).value || '';
    const rawTopic = (document.getElementById('sender-topic') || {}).value || '';
    const rawMsg = (document.getElementById('sender-message') || {}).value || '';
    const name = rawName.trim() || 'there';
    const topic = rawTopic.trim() || 'Portfolio Inquiry';
    const msg = rawMsg.trim() || 'Hi Surya, I reviewed your portfolio and would like to connect.';
    return {
      subject: topic + ' — ' + name,
      body: 'Hi Surya,\n\n' + msg + '\n\nBest,\n' + name,
    };
  }

  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const { subject, body } = buildComposedMessage();
      window.location.href = 'mailto:suryasrekanth@gmail.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      showToast('Opening email client');
    });
  }

  if (copyComposedBtn) {
    copyComposedBtn.addEventListener('click', () => {
      const { subject, body } = buildComposedMessage();
      copyText('Subject: ' + subject + '\n\n' + body);
    });
  }

  // Liquid Glass Specular Reflection & Optical Edge Displacement Map
  const liquidCards = document.querySelectorAll('.liquid-glass-card');
  let liquidDefs = null;
  if (liquidCards.length > 0) {
    const svgNs = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNs, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'position:absolute;width:0;height:0;pointer-events:none;';
    liquidDefs = document.createElementNS(svgNs, 'defs');
    svg.appendChild(liquidDefs);
    document.body.appendChild(svg);
  }

  function createLiquidGlassFilter(filterId) {
    const svgNs = 'http://www.w3.org/2000/svg';
    const filter = document.createElementNS(svgNs, 'filter');
    filter.setAttribute('id', filterId);
    filter.setAttribute('x', '0%');
    filter.setAttribute('y', '0%');
    filter.setAttribute('width', '100%');
    filter.setAttribute('height', '100%');
    filter.setAttribute('color-interpolation-filters', 'sRGB');

    const feImg = document.createElementNS(svgNs, 'feImage');
    feImg.setAttribute('x', '0');
    feImg.setAttribute('y', '0');
    feImg.setAttribute('width', '100%');
    feImg.setAttribute('height', '100%');
    feImg.setAttribute('preserveAspectRatio', 'none');
    feImg.setAttribute('result', 'dispMap');
    filter.appendChild(feImg);

    const channels = [
      { scale: '34', matrix: '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0', out: 'chanR' },
      { scale: '25', matrix: '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0', out: 'chanG' },
      { scale: '16', matrix: '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0', out: 'chanB' },
    ];
    channels.forEach((ch, i) => {
      const disp = document.createElementNS(svgNs, 'feDisplacementMap');
      disp.setAttribute('in', 'SourceGraphic');
      disp.setAttribute('in2', 'dispMap');
      disp.setAttribute('scale', ch.scale);
      disp.setAttribute('xChannelSelector', 'R');
      disp.setAttribute('yChannelSelector', 'G');
      disp.setAttribute('result', 'disp' + i);
      filter.appendChild(disp);

      const cm = document.createElementNS(svgNs, 'feColorMatrix');
      cm.setAttribute('in', 'disp' + i);
      cm.setAttribute('type', 'matrix');
      cm.setAttribute('values', ch.matrix);
      cm.setAttribute('result', ch.out);
      filter.appendChild(cm);
    });

    const blend1 = document.createElementNS(svgNs, 'feBlend');
    blend1.setAttribute('in', 'chanR');
    blend1.setAttribute('in2', 'chanG');
    blend1.setAttribute('mode', 'screen');
    blend1.setAttribute('result', 'chanRG');
    filter.appendChild(blend1);

    const blend2 = document.createElementNS(svgNs, 'feBlend');
    blend2.setAttribute('in', 'chanRG');
    blend2.setAttribute('in2', 'chanB');
    blend2.setAttribute('mode', 'screen');
    blend2.setAttribute('result', 'final');
    filter.appendChild(blend2);

    liquidDefs.appendChild(filter);
    return feImg;
  }

  function buildLiquidGlassDisplacement(card, feImg) {
    if (!feImg) return;
    const rect = card.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;

    const scale = 0.5;
    const w = Math.max(20, Math.round(rect.width * scale));
    const h = Math.max(20, Math.round(rect.height * scale));
    const r = 16 * scale;
    const bevel = 24 * scale;

    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(w, h);
    const data = img.data;

    const hw = w * 0.5;
    const hh = h * 0.5;
    const bx = hw - r;
    const by = hh - r;

    for (let y = 0; y < h; y++) {
      const py = y + 0.5 - hh;
      const ay = Math.abs(py);
      const sy = py >= 0 ? 1 : -1;
      const qy = ay - by;

      for (let x = 0; x < w; x++) {
        const px = x + 0.5 - hw;
        const ax = Math.abs(px);
        const sx = px >= 0 ? 1 : -1;
        const qx = ax - bx;

        const outX = qx > 0 ? qx : 0;
        const outY = qy > 0 ? qy : 0;
        const sdf = Math.hypot(outX, outY) + Math.min(Math.max(qx, qy), 0) - r;
        const distFromEdge = -sdf;
        const idx = (y * w + x) * 4;

        if (distFromEdge >= bevel || distFromEdge < 0) {
          data[idx] = 128;
          data[idx + 1] = 128;
          data[idx + 2] = 128;
          data[idx + 3] = 255;
        } else {
          const t = 1 - distFromEdge / bevel;
          const mag = Math.pow(t, 1.55);
          let nx = 0, ny = 0;
          if (qx > 0 && qy > 0) {
            const len = Math.hypot(qx, qy) || 1;
            nx = (sx * qx) / len;
            ny = (sy * qy) / len;
          } else if (qx > qy) {
            nx = sx;
          } else {
            ny = sy;
          }
          data[idx] = Math.max(0, Math.min(255, Math.round(128 - nx * mag * 127)));
          data[idx + 1] = Math.max(0, Math.min(255, Math.round(128 - ny * mag * 127)));
          data[idx + 2] = 128;
          data[idx + 3] = 255;
        }
      }
    }

    ctx.putImageData(img, 0, 0);
    const uri = c.toDataURL('image/png');
    feImg.setAttribute('href', uri);
    feImg.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', uri);
  }

  liquidCards.forEach((card, idx) => {
    const filterId = 'liquid-glass-lens-' + idx;
    const feImg = createLiquidGlassFilter(filterId);
    card.style.setProperty('--glass-filter', 'url(#' + filterId + ')');
    buildLiquidGlassDisplacement(card, feImg);
    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(() => buildLiquidGlassDisplacement(card, feImg));
      ro.observe(card);
    }

    let gx = 22, gy = 18, tx = 22, ty = 18, ga = 0, active = false, rafId = null;

    function applyVars() {
      const angle = Math.atan2(gy - 50, gx - 50) * (180 / Math.PI) + 135;
      card.style.setProperty('--gx', gx.toFixed(2) + '%');
      card.style.setProperty('--gy', gy.toFixed(2) + '%');
      card.style.setProperty('--ga', ga.toFixed(3));
      card.style.setProperty('--g-angle', angle.toFixed(1) + 'deg');
    }

    function step() {
      const targetA = active ? 1 : 0;
      gx += (tx - gx) * 0.16;
      gy += (ty - gy) * 0.16;
      ga += (targetA - ga) * (active ? 0.18 : 0.10);
      applyVars();

      if (state.motionRunning && (active || ga > 0.008 || Math.abs(tx - gx) > 0.1 || Math.abs(ty - gy) > 0.1)) {
        rafId = requestAnimationFrame(step);
      } else {
        if (!active) {
          ga = 0;
          applyVars();
        }
        rafId = null;
      }
    }

    function updateTarget(e, snap) {
      if (e.pointerType === 'touch') return;
      const rect = card.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return;
      tx = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
      ty = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
      if (snap || !state.motionRunning) {
        gx = tx;
        gy = ty;
      }
      active = true;
      if (state.motionRunning) {
        if (rafId === null) rafId = requestAnimationFrame(step);
      } else {
        ga = 1;
        applyVars();
      }
    }

    card.addEventListener('pointerenter', (e) => updateTarget(e, true));
    card.addEventListener('pointermove', (e) => updateTarget(e, false));
    card.addEventListener('pointerleave', () => {
      active = false;
      if (state.motionRunning) {
        if (rafId === null) rafId = requestAnimationFrame(step);
      } else {
        ga = 0;
        applyVars();
      }
    });
  });

  // Minimalist Header Scroll Progress Hairline
  const scrollProgressEl = document.getElementById('scroll-progress');
  if (scrollProgressEl) {
    let scrollScheduled = false;
    function updateScrollProgress() {
      scrollScheduled = false;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0;
      scrollProgressEl.style.transform = 'scaleX(' + progress.toFixed(4) + ')';
    }
    window.addEventListener('scroll', () => {
      if (!scrollScheduled) {
        scrollScheduled = true;
        requestAnimationFrame(updateScrollProgress);
      }
    }, { passive: true });
    window.addEventListener('resize', updateScrollProgress, { passive: true });
    updateScrollProgress();
  }

  // Keyboard-First Quick Navigation & Toggles (0-5, T, G)
  const KEY_ROUTES = {
    '0': { id: 'home', href: 'index.html' },
    '1': { id: 'work', href: 'work.html' },
    '2': { id: 'experience', href: 'experience.html' },
    '3': { id: 'tools', href: 'tools.html' },
    '4': { id: 'credentials', href: 'credentials.html' },
    '5': { id: 'contact', href: 'contact.html' },
  };
  document.addEventListener('keydown', (e) => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target && e.target.closest('input, textarea, select, [contenteditable]')) return;

    const key = e.key.toLowerCase();
    if (KEY_ROUTES[key]) {
      const route = KEY_ROUTES[key];
      if (activePage !== route.id) window.location.href = route.href;
    } else if (key === 't' && themeBtn) {
      themeBtn.click();
    } else if (key === 'g' && motionBtn) {
      motionBtn.click();
    }
  });
})();
