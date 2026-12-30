# Qatra website

Static site, no build step and no outside requests. Fonts and three.js are included.

- `index.html` page and all English text
- `js/de.js` German text, same keys as the `data-t` attributes in `index.html`
- `js/app.js` scroll, language, shop and basket
- `js/scene.js` the 3D scenes
- `js/brand.js` the wordmark as vector paths
- `css/style.css` styles, brand colours at the top

Run locally with `python3 -m http.server` and open http://localhost:8000. Opening the file directly will not work, because browsers block modules on `file://`.

## To fill in before launch

- Second bottle size (250 ml is provisional): `index.html`, `js/de.js`, `SIZES` in `js/app.js`, `makeBottle('250 ml')` in `js/scene.js`
- Prices and a real checkout: `#checkout` in `js/app.js` only shows a message today
- Batch facts: region, variety, harvest date, acidity, polyphenols (`#batch` in `index.html`)
- Final bottle design, imprint, privacy notice, terms, delivery countries

three.js is MIT licensed. Jost and Reem Kufi are under the SIL Open Font License.
