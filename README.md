# RAPID Results Website

Independent React, Vite, React Router, and Leaflet website for GitHub Pages. It reads one public `catalog.json` and never contains R2 API credentials.

## Local development

Node.js 20 or newer is recommended.

```bash
npm install
cp .env.example .env.local
npm run dev
npm run build
```

Set the public catalog URL in `.env.local`:

```text
VITE_CATALOG_URL=https://results.example.com/catalog.json
```

When the variable is absent, the app falls back to `public/catalog.json` for local development.

## GitHub Pages

1. Push this directory as the root of its own GitHub repository.
2. In `Settings > Pages`, select `GitHub Actions` as the source.
3. In `Settings > Secrets and variables > Actions > Variables`, create `VITE_CATALOG_URL` with the public R2 catalog URL.
4. Run the included `Deploy RAPID results website` workflow, or push to `main`.

Hash routing and a relative Vite base support GitHub project Pages without rewrite rules. The R2 bucket must allow the GitHub Pages origin through its CORS policy.
