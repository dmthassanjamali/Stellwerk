# Hex Railway Editor 🚂

Build and export pointy-top hexagonal railway layouts with React and SVG.

## Features

- Four starter SVG track tiles (custom tiles go in `hex-railway-editor/public/tracks/` with `viewBox="0 0 173.205 200"`)
- Place / rotate / erase / pan / toggle-switch tools
- Closed/open route indicators
- Cursor-centered zoom
- Undo / redo
- Grid and coordinate toggles
- JSON import / export
- Self-contained SVG plus 2× PNG export

## Development

```bash
cd hex-railway-editor
npm install
npm run dev      # start dev server
npm test         # run tests (vitest)
npm run build    # production build to dist/
```

## Deployment

The site is deployed automatically to GitHub Pages via GitHub Actions (`.github/workflows/deploy-hex-railway-editor.yml`) on every push to `main`.

Live site: https://dmthassanjamali.github.io/Stellwerk/
