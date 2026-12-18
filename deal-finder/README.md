# Deal Finder

A small, private shopping helper that runs entirely in your browser. No accounts, no server, no tracking. Everything you enter is saved in your browser's local storage.

**Open it:** download the folder and double-click `index.html`, or serve it from GitHub Pages (see below). On a phone, use your browser's **Add to Home Screen** and it installs as a standalone app with its own icon.

## What it does

- **Search** one product across every major store in your region (US, UK, Canada, India) with one click, plus price-history and coupon tools like CamelCamelCamel, Keepa, Slickdeals and cashback portals. Each card opens the store's own live results, so prices are always current.
- **Watchlist** tracks products you're waiting on. Log the price each time you check, set a target, and the app flags items that hit your target or reach their lowest seen price, with a sparkline of the history. Export and import as JSON to move between browsers.
- **Compare** the true landed cost of the same item at different stores: price, shipping, tax, coupon and cashback. The cheapest total wins, and the app warns when a lower sticker price is actually more expensive.
- **Deal check** tells you whether a "sale" is real by weighing the sale price against the advertised list price, the typical price and the lowest you've seen.

## Hosting on GitHub Pages

1. In the repository, open **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**, pick `main` and the root folder, then save.
3. The app will be available at `https://<your-username>.github.io/<repo>/deal-finder/`.

## Adding a store

Stores live in `app.js` under `REGIONS`. Each entry needs a name, a short badge label, a brand colour and a function that turns the encoded search query into the store's search URL:

```js
{ name: 'Example', abbr: 'Ex', color: '#123456', url: q => `https://example.com/search?q=${q}` }
```

## Why no automatic prices?

A static page can't fetch prices from retailers directly: stores block cross-site requests and most have no public price API. Rather than ship something that breaks silently, Deal Finder links you to live results and makes it fast to record what you see.
