# Qatra website

Static site, no build step and no outside requests. Fonts and three.js are included.

- `index.html` page and all English text
- `js/de.js` German text, same keys as the `data-t` attributes in `index.html`
- `js/app.js` scroll, language, shop and basket
- `js/scene.js` the 3D scenes
- `js/brand.js` the wordmark as vector paths
- `css/style.css` styles, brand colours at the top
- `img/` photographs, web sizes. `-4k` files load only on large or sharp screens

Run locally with `python3 -m http.server` and open http://localhost:8000. Opening the file directly will not work, because browsers block modules on `file://`.

## To fill in before launch

- Second bottle size (250 ml is provisional): `index.html`, `js/de.js`, `SIZES` in `js/app.js`, `makeBottle('250 ml')` in `js/scene.js`
- Prices and a real checkout: `#checkout` in `js/app.js` only shows a message today
- Batch facts: region, variety, harvest date, acidity, polyphenols (`#batch` in `index.html`)
- Final bottle design, imprint, privacy notice, terms, delivery countries

## Photographs and textures

All landscapes and the breakfast were photographed in Morocco. They are stock pictures under the free Pexels licence, not Qatra's own groves. Replace them with the brand's own photos when there are some.

- `hills` Moussa Idrissi, pexels.com/photo/11218069 (litter on the slope retouched)
- `plain` Kaoutar Ch, pexels.com/photo/27127850
- `slope` Oli, pexels.com/photo/6376593
- `grove` Tony Zohari, pexels.com/photo/36005582
- `bread` Karim Ouakkaha, pexels.com/photo/37326222
- `atlas` Zineb Dehbi, pexels.com/photo/38084344
- `stone`, `wood` Poly Haven, CC0 (sandstone_cracks, weathered_brown_planks)

## Source for the olive variety claim

Bajoub et al., In-Depth Two-Year Study of Phenolic Profile Variability among Olive Oils from Autochthonous and Mediterranean Varieties in Morocco, https://pmc.ncbi.nlm.nih.gov/articles/PMC5297687/

three.js is MIT licensed. Jost and Reem Kufi are under the SIL Open Font License.
