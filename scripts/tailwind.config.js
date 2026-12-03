(function () {
  'use strict';

  // Apply persisted theme before first paint to prevent theme flash
  try {
    var savedTheme = localStorage.getItem('surya_portfolio_theme');
    if (savedTheme === 'light' || savedTheme === 'dark') {
      document.documentElement.setAttribute('data-theme', savedTheme);
      var metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) {
        metaTheme.setAttribute('content', savedTheme === 'dark' ? '#09090B' : '#F6F5F0');
      }
    }
  } catch (_) {}

  window.tailwind = window.tailwind || {};
  window.tailwind.config = {
    theme: {
      extend: {
        fontFamily: {
          display: ['"Space Grotesk"', 'Inter', 'sans-serif'],
          sans: ['Inter', 'system-ui', 'sans-serif'],
          mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
        },
        colors: {
          ground: 'var(--bg)',
          surface: 'var(--surface)',
          'surface-hover': 'var(--surface-hover)',
          hairline: 'var(--border)',
          'hairline-strong': 'var(--border-strong)',
          ink: 'var(--ink)',
          muted: 'var(--muted)',
          subtle: 'var(--subtle)',
          accent: 'var(--accent)',
          'accent-soft': 'var(--accent-soft)',
        },
        keyframes: {
          slowSpin: {
            from: { transform: 'rotate(0deg)' },
            to: { transform: 'rotate(360deg)' },
          },
        },
        animation: {
          'slow-spin': 'slowSpin 18s linear infinite',
        },
      },
    },
  };
})();
