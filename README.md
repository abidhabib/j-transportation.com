# J Transportation LLC — Website

Static site (HTML/CSS/JS, no build step) ready for GitHub Pages.

## Deploy to GitHub Pages
1. Create a new GitHub repo and push the contents of this folder (index.html at the repo root).
2. Repo → **Settings → Pages** → Source: **Deploy from a branch** → Branch: `main` / `(root)` → Save.
3. The site goes live at `https://<username>.github.io/<repo>/` in a minute or two.
4. Custom domain (e.g. j-transportation.com): add it under Settings → Pages, then point your DNS to GitHub Pages.

## Before going live — edit these
- **Testimonials** (`index.html`, section `#testimonials`): these are SAMPLES. Replace with real client feedback.
- **Stats** (`index.html`, `.odo`, `data-odo`): 98%, 500K+, 24/7 are placeholders — use your real numbers.
- **Services**: adjust the five service cards to what you actually haul.
- Add MC / DOT numbers and office address to the footer if you want them shown.

## Coverage map
- Origin states: IL, IN, WI, MI, KY, MO, OH. The map in `#coverage` is inline SVG built from us-atlas (public-domain US Census shapes).
- Hub cities per state are listed in the `.board__data` list in `index.html`; lanes and trucks are animated by `js/coverage.js`.

## Files
- `index.html` — all content
- `css/style.css` — design & animations
- `js/coverage.js` — Midwest map: trucks on lanes, hub flashes, split-flap origin board, 3D tilt
- `js/main.js` — intro, hero light streaks, trailer-door reveals, odometers, pinned truck lane, route line, tabs, testimonials, quote form
- `assets/img/` — processed logo (light/dark) and leader photos
- `assets/` — original uploads

## Photo credits
Logistics photos are from Unsplash (free for commercial use under the Unsplash License, no attribution required):
unsplash.com/photos/ucuOscdCaO4 · v2gkug-VW4k · TLjD8iuWtY8 · V2GZeHNwP5w · 2vM-hJbDwME · weudSNqEzGI · tSSqFlP0--o
Replace with your own truck/fleet photos any time — same filenames in `assets/img/`.

## Libraries (loaded from CDN)
GSAP 3.12.5 + ScrollTrigger (cdnjs), Lenis 1.1.13 (unpkg). The site still works if they fail to load.
