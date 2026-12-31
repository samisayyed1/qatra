# Qatra website

Static site, no build step and no outside requests. Fonts and three.js are included.

- `index.html` page and all English text
- `js/de.js` German text, same keys as the `data-t` attributes in `index.html`
- `js/app.js` shop, basket, language and scroll. **Prices go here**, in `SIZES` at the top
- `js/scene.js` the 3D film behind the four chapters. It loads only when someone scrolls near it
- `js/brand.js` the wordmark as vector paths
- `css/style.css` styles, brand colours at the top
- `img/` pictures. Phones get `hero-m`, very large or sharp screens get `hero-4k`

Run locally with `python3 -m http.server` and open http://localhost:8000. Opening the file directly will not work, because browsers block modules on `file://`.

## To fill in before launch

- Prices: three numbers in `SIZES` in `js/app.js`. The total, the price per litre (required in Germany) and the basket then fill in by themselves
- Confirm the three sizes. 250 ml and 1 l are proposals
- A real checkout: `#checkout` in `js/app.js` only shows a message today
- Batch facts: region, variety, harvest date, acidity, polyphenols (`#batch` in `index.html`)
- Final bottle design, imprint, privacy notice, terms, delivery countries

## Pictures

The bottle pictures (`hero-*`, `b250`, `b500`, `b1000`, `trio`, `label`) are computer-made from the bottle design. Replace them with photographs once the bottles exist.

The landscapes and the breakfast were photographed in Morocco. The food pictures show other olive oils and were taken elsewhere. All are stock pictures under the free Pexels licence, not Qatra's own groves or oil.

- `hills`, `hills-m`, `soft` and the hero backdrop: Moussa Idrissi, pexels.com/photo/11218069 (litter retouched, colours adjusted)
- `bread` Karim Ouakkaha, pexels.com/photo/37326222
- `atlas` Zineb Dehbi, pexels.com/photo/38084344
- `use-bread` Fran Fruh, pexels.com/photo/18283311
- `use-tomato` yasemin, pexels.com/photo/36963967
- `use-veg` Amine Kübranur Çakıroğlu, pexels.com/photo/38594550
- `use-greens` SC Studio, pexels.com/photo/12363202
- `wood` and the stone in the bottle pictures: Poly Haven, CC0

## Source for the olive variety claim

Bajoub et al., In-Depth Two-Year Study of Phenolic Profile Variability among Olive Oils from Autochthonous and Mediterranean Varieties in Morocco, https://pmc.ncbi.nlm.nih.gov/articles/PMC5297687/

three.js is MIT licensed. Jost is under the SIL Open Font License. The Arabic proverb is a picture (`proverb.webp`, set in Reem Kufi, same licence), because Safari misplaced the dots of the web font.
