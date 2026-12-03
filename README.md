# G-Portfolio — Surya Srekanth

Multi-page minimalist kinetic micro-pixel glyph portfolio built with HTML, Tailwind CSS, and vanilla JavaScript.

![G-Portfolio Dark Mode Preview](./assets/portfolio-dark.png)

## Project Structure
```text
G-Portfolio/
├── .github/
│   ├── ISSUE_TEMPLATE/
│   │   ├── bug_report.md
│   │   └── content_update.md
│   ├── workflows/
│   │   └── deploy-pages.yml  # Validates files/JS and deploys to GitHub Pages
│   └── PULL_REQUEST_TEMPLATE.md
├── index.html                # Home (Animated micro-pixel glyph Hero + Page Directory)
├── work.html                 # Dedicated Work & Projects page (hover Bayer dither + discipline filters)
├── experience.html           # Dedicated Experience page (SITRA & STOLL India Pvt. Ltd.)
├── tools.html                # Dedicated Tools & Stack page (clear optical glass cards + category filters)
├── credentials.html          # Dedicated Education, Certifications & Languages page
├── contact.html              # Dedicated Contact page (direct channels + clear optical glass composer)
├── favicon.svg               # 3D sculpted monogram favicon
├── assets/
│   └── portfolio-dark.png    # Dark mode hero preview screenshot
├── styles/
│   └── style.css             # Dark/Light CSS tokens, optical liquid glass, reduced-motion & hover rules
├── scripts/
│   ├── tailwind.config.js    # Shared Tailwind tokens & pre-paint theme initialization
│   ├── layout.js             # Shared header (hover-rising dither beam), footer, transition canvas & toast
│   └── main.js               # Glyph engine, Bayer dither cards, SVG displacement maps & interactivity
├── package.json
├── vercel.json               # Static output & security headers config for Vercel
├── .gitignore
├── .nojekyll                 # Clean static serving on GitHub Pages
└── README.md
```

## Key Features & Improvements
- **Shared layout & config**: Extracted `<head>` Tailwind configuration (`scripts/tailwind.config.js`) and shared header/footer/toast shell (`scripts/layout.js`).
- **Kinetic Glyph & Dither Engine**: Hero/footer micro-pixel glyph matrix (`Weave`, `Matrix`, `Drift`, `Prism`), hover-rising navbar dither beam, and 8×8 Bayer dithered micro-pixel grid + live coordinate readout on `work.html` project cards.
- **Clear Optical Liquid Glass**: Dynamic SVG `feDisplacementMap` optical edge refraction (`tools.html` and `contact.html`) keeping card interiors crystal clear while bending lines along beveled 3D rims.
- **Reduced motion & persistence**: Respects `prefers-reduced-motion: reduce`, persists theme, field mode, glyph motion, and prism state in `localStorage`, and syncs `<meta name="theme-color">`.

## Local Preview
Serve the repository root with any static server:
```bash
npx serve .
# or
python -m http.server 8080
```

## Deploy
- **Vercel**: Import `SuryaSrekanth/G-Portfolio` in Vercel — `vercel.json` is preconfigured for instant static deployment from `.` (`outputDirectory: "."`).
- **GitHub Pages**: Optional manual deploy via **Actions → Deploy Static Portfolio to GitHub Pages → Run workflow** (requires **Settings → Pages → Source: GitHub Actions**).
