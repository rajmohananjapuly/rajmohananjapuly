# Creativeland Studios Entertainment — the lot

An interactive 3D website for the studio. The whole studio is one lot at night:
visitors arrive at the gate, enter, and travel between places.

| Place | Division |
| --- | --- |
| Stage One | Film Production |
| The Globe | Film Distribution |
| The Boulevard | Film Marketing |
| The Screening Room | Preview Theatre |
| The Tower | Syndication |
| The Backlot | Studio Services |
| The Gate | Contact |

## Run it

It is a static site with no build step. Serve the folder with any web server:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Add the motion logo

Save the logo film as `media/logo.mp4`. It then plays as the opening ident,
loops on the central beacon and plays on the preview theatre screen. Until the
file exists, placeholders are shown.

## Edit

- Copy and contact details: `index.html` (each division is an `<article>`)
- Brand colours: `js/theme.js` and the variables at the top of `css/style.css`
- The 3D places: `js/world.js`
- Camera, travel and controls: `js/main.js`

`vendor/three.bundle.js` is three.js 0.187 with its bloom passes, bundled with esbuild.
