(function () {
  'use strict';

  const NAV_ITEMS = [
    { id: 'home', num: '00', label: 'Home', href: 'index.html' },
    { id: 'work', num: '01', label: 'Work', href: 'work.html' },
    { id: 'experience', num: '02', label: 'Experience', href: 'experience.html' },
    { id: 'tools', num: '03', label: 'Tools', href: 'tools.html' },
    { id: 'credentials', num: '04', label: 'Credentials', href: 'credentials.html' },
    { id: 'contact', num: '05', label: 'Contact', href: 'contact.html' },
  ];

  function buildHeaderHTML(activePage) {
    const desktopLinks = NAV_ITEMS.map((item) => {
      const isCurrent = item.id === activePage;
      const cls = isCurrent
        ? 'nav-link transition-colors scramble-hover text-ink border-b border-accent pb-0.5'
        : 'nav-link transition-colors scramble-hover text-muted hover:text-ink';
      const aria = isCurrent ? ' aria-current="page"' : '';
      return `<a href="${item.href}" data-nav="${item.id}" class="${cls}" data-text="${item.label}"${aria}>${item.label}</a>`;
    }).join('\n        ');

    const mobileLinks = NAV_ITEMS.map((item) => {
      const isCurrent = item.id === activePage;
      const cls = isCurrent
        ? 'mobile-nav-link nav-link py-1.5 text-ink'
        : 'mobile-nav-link nav-link py-1.5 text-muted hover:text-ink';
      const aria = isCurrent ? ' aria-current="page"' : '';
      return `<a href="${item.href}" data-nav="${item.id}" class="${cls}"${aria}>${item.num} / ${item.label}</a>`;
    }).join('\n        ');

    return `
  <header class="fixed top-0 inset-x-0 z-40 border-b border-hairline">
    <div class="relative overflow-hidden">
      <div class="absolute inset-0 backdrop-blur-md bg-[color-mix(in_srgb,var(--bg)_82%,transparent)] pointer-events-none z-0" aria-hidden="true"></div>
      <div id="scroll-progress" class="absolute top-0 left-0 right-0 h-px bg-accent origin-left scale-x-0 pointer-events-none z-20" aria-hidden="true"></div>
      <canvas id="nav-beam-canvas" aria-hidden="true"></canvas>
      <div class="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 h-14 flex items-center justify-between gap-4">
        <a href="index.html" data-nav="home" class="nav-link flex items-center gap-2.5 font-mono text-xs tracking-widest uppercase text-ink">
          <span class="text-accent inline-block animate-slow-spin group-data-[motion=paused]:[animation-play-state:paused] text-sm" aria-hidden="true">⌖</span>
          <span class="font-medium scramble-hover" data-text="SURYA.">SURYA.</span>
        </a>

        <nav aria-label="Primary" class="hidden md:flex items-center gap-6 font-mono text-xs tracking-wider uppercase">
          ${desktopLinks}
        </nav>

        <div class="flex items-center gap-2">
          <button
            id="motion-toggle"
            type="button"
            class="transition-all duration-200 active:scale-[0.97] h-8 px-2.5 border border-hairline rounded-sm font-mono text-[11px] tracking-wider uppercase text-muted hover:text-ink hover:border-hairline-strong hover-gate--transform flex items-center gap-1.5"
            aria-pressed="true"
            title="Pause or resume glyph animations"
          >
            <span id="motion-dot" class="inline-block w-1.5 h-1.5 rounded-full bg-accent"></span>
            <span id="motion-label" class="hidden sm:inline">Glyphs: On</span>
            <span class="sm:hidden">FX</span>
          </button>

          <button
            id="theme-toggle"
            type="button"
            class="transition-all duration-200 active:scale-[0.97] h-8 px-2.5 border border-hairline rounded-sm font-mono text-[11px] tracking-wider uppercase text-muted hover:text-ink hover:border-hairline-strong hover-gate--transform"
            aria-label="Toggle dark or light theme"
          >
            <span id="theme-label">Light</span>
          </button>

          <button
            id="mobile-menu-btn"
            type="button"
            class="md:hidden transition-all duration-200 active:scale-[0.97] h-8 w-8 border border-hairline rounded-sm font-mono text-sm text-ink flex items-center justify-center"
            aria-expanded="false"
            aria-controls="mobile-menu"
            aria-label="Toggle navigation menu"
          >
            <span id="mobile-menu-icon">+</span>
          </button>
        </div>
      </div>
    </div>

    <nav id="mobile-menu" aria-label="Mobile" class="hidden md:hidden border-t border-hairline bg-ground px-5 py-4">
      <div class="flex flex-col gap-3 font-mono text-xs tracking-widest uppercase">
        ${mobileLinks}
      </div>
    </nav>
  </header>`;
  }

  function buildFooterHTML() {
    return `
  <!-- ANIMATED MICRO-PIXEL GLYPH FOOTER -->
  <footer id="site-footer" class="relative overflow-hidden pt-20 sm:pt-28 pb-12" data-glyph-section="footer">
    <canvas class="glyph-canvas absolute inset-0 w-full h-full pointer-events-none" data-kind="footer" aria-hidden="true"></canvas>
    <div class="footer-scrim absolute inset-0 pointer-events-none" aria-hidden="true"></div>

    <div class="relative z-10 max-w-6xl mx-auto px-5 sm:px-8">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-14 border-b border-hairline">
        <div class="lg:col-span-7">
          <p class="font-mono text-xs tracking-[0.2em] uppercase text-accent mb-4 flex items-center gap-2">
            <span>[⌖]</span>
            <span>Open to Full Stack &amp; Applied AI Opportunities</span>
          </p>
          <h2 class="font-display text-4xl sm:text-5xl font-semibold tracking-[-0.03em] leading-[0.98] text-ink scramble-hover" data-text="Let's build something precise.">
            Let's build something precise.
          </h2>
        </div>

        <div class="lg:col-span-5 flex flex-col justify-end gap-4">
          <div class="flex flex-wrap items-center gap-3">
            <a href="mailto:suryasrekanth@gmail.com" class="transition-all duration-200 active:scale-[0.97] inline-flex items-center gap-2.5 px-4 py-2.5 bg-ink text-ground font-mono text-xs tracking-wider uppercase font-medium rounded-sm hover:opacity-90">
              <span>suryasrekanth@gmail.com</span><span aria-hidden="true">↗</span>
            </a>
            <button type="button" class="copy-email-btn transition-all duration-200 active:scale-[0.97] inline-flex items-center gap-2 px-3.5 py-2.5 border border-hairline bg-ground/80 backdrop-blur-sm text-ink font-mono text-xs tracking-wider uppercase rounded-sm hover:border-accent">
              <span>Copy</span>
            </button>
          </div>
          <p class="font-mono text-xs text-muted">
            Direct Line: <a href="tel:+919362651864" class="text-ink hover:text-accent transition-colors">+91 93626 51864</a>
          </p>
        </div>
      </div>

      <div class="pt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6 font-mono text-xs text-muted">
        <div class="flex flex-wrap items-center gap-x-6 gap-y-2 uppercase tracking-wider">
          <a href="https://github.com/SuryaSrekanth" target="_blank" rel="noopener noreferrer" class="hover:text-ink transition-colors">GitHub ↗</a>
          <a href="https://www.linkedin.com/in/surya-srekanth/" target="_blank" rel="noopener noreferrer" class="hover:text-ink transition-colors">LinkedIn ↗</a>
          <a href="https://x.com/SuryaSrekanth" target="_blank" rel="noopener noreferrer" class="hover:text-ink transition-colors">X ↗</a>
        </div>

        <div class="flex flex-wrap items-center gap-4">
          <button type="button" id="back-to-top-btn" class="transition-all duration-200 active:scale-[0.97] px-2.5 py-1 border border-hairline rounded-sm text-ink hover:border-accent uppercase tracking-wider">Top ↑</button>
        </div>
      </div>

      <div class="mt-14 pt-6 border-t border-hairline flex items-baseline justify-between gap-4 overflow-hidden">
        <p class="font-display font-semibold tracking-[-0.05em] leading-none text-ink/90 select-none scramble-hover" style="font-size: clamp(2.4rem, 9.2vw, 7.2rem);" data-text="SURYA SREKANTH">
          SURYA SREKANTH
        </p>
      </div>
    </div>
  </footer>

  <!-- Radial Center-Out Glyph Theme Transition Overlay -->
  <canvas id="theme-transition-canvas" class="fixed inset-0 z-50 w-full h-full pointer-events-none hidden" aria-hidden="true"></canvas>

  <!-- Toast Notification -->
  <div id="toast" role="status" aria-live="polite" class="fixed bottom-5 right-5 z-50 px-4 py-2.5 border border-accent bg-ground text-ink font-mono text-xs tracking-wider uppercase rounded-sm shadow-lg opacity-0 translate-y-2 pointer-events-none transition-all duration-200">
    Copied suryasrekanth@gmail.com
  </div>`;
  }

  window.renderPortfolioShell = function (activePage) {
    const headerMount = document.getElementById('site-header-mount');
    if (headerMount) {
      headerMount.outerHTML = buildHeaderHTML(activePage || 'home');
    }

    const footerMount = document.getElementById('site-footer-mount');
    if (footerMount) {
      footerMount.outerHTML = buildFooterHTML();
    }
  };
})();
