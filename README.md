# Jason Hu — portfolio

Software and hardware I build and use, presented as an Apple-style page with scroll-scrubbed chapters.

- **Stack:** Astro 5 · GSAP + ScrollTrigger · MDX content collections · plain CSS
- **Run locally:** `npm install` then `npm run dev` → http://localhost:4321
- **Build:** `npm run build` → `dist/`
- **Deploy:** pushing to `main` runs `.github/workflows/deploy.yml` and publishes to GitHub Pages.

## How it's organised

- `src/content/projects/*.mdx` — one file per project. `tier: flagship` becomes a cinematic chapter on the home page (max 3), `featured` a bento tile, `archive` only appears on `/projects/`.
- `src/scripts/motion/scenes.ts` — reusable scroll scenes: `PointDive`, `ExplodedView`, `ScreenDive`, `ScreenPullBack`, `StateCycle`, `AppZoomOut`, `ScrubbedValue`.
- `src/scripts/motion/chapters.ts` — the two chapter timelines, composed from those scenes.
- `src/components/devices/` — the CSS stand-ins (keyboard, round device, phone). Each one accepts real images without touching the animation.
- `src/lib/site.ts` — name, links and the facts row.

Without JavaScript, or with "reduce motion" turned on, every chapter falls back to a static storyboard.
