# Hoshy Peng · Personal Blog & Academic Homepage

Personal academic homepage, blog, and thinking notes built with **Astro 6** and self-hosted **LXGW WenKai** + **KaTeX**, modeled after the serene Quartz v5 aesthetic of [kinnari-notes.vercel.app](https://kinnari-notes.vercel.app/).

Live URL (GitHub Pages): **https://hoshy667.github.io/**

## Local Development

```bash
# Development server (http://127.0.0.1:4321)
./scripts/npm.sh run dev

# Type & Astro check
./scripts/npm.sh run check

# Production build -> dist/
./scripts/npm.sh run build

# Preview production build
./scripts/npm.sh run preview
```

*(On standard directories without `:` in the path, `npm install` / `npm run dev` / `npm run build` also work directly.)*

## Editing Content

- **Profile & Academic Info**: `src/data/*.yaml` (`profile.yaml`, `navigation.yaml`, `research.yaml`, `experience.yaml`, `publications.yaml`, `news.yaml`)
- **Blog Posts**: `src/content/blog/*.md`
- **Thinking & Study Notes**: `src/content/notes/<folder>/*.md`

## Deployment

### GitHub Pages (Recommended — `https://hoshy667.github.io/`)
1. Push `main` to `https://github.com/Hoshy667/Hoshy667.github.io`.
2. In GitHub repo **Settings → Pages → Build and deployment → Source**, choose **GitHub Actions**.
3. Every push to `main` automatically runs `.github/workflows/deploy.yml` and publishes `dist/`.

### Vercel (`https://<project>.vercel.app/`)
Import the GitHub repository in [Vercel](https://vercel.com/new) — Astro is auto-detected (`npm run build`, output `dist`), and optionally set `SITE_URL` to your Vercel or custom domain.
