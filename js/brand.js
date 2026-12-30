// The Qatra wordmark, redrawn as clean vector from the bottle design.
// Units: 420 x 235. The four dots are kept apart because the site animates them.
export const INK =
  'M49.3 15.8L66 11.5V71.5L49.3 80.7Z' +
  'M49.3 85.2L66 76V101.5C62 107 56 111.5 49.3 112Z' +
  'M66 108.5V155C62 172 52 180 41 180C27 180 18 166 18 147.5C18 130 28 116.6 40 116.6H45C56 116.6 62 114 66 108.5Z' +
  'M41 137.8C36.4 137.8 33 142.5 33 148.3C33 154 36.4 158.8 41 158.8C45.6 158.8 49 154 49 148.3C49 142.5 45.6 137.8 41 137.8Z' +
  'M151.3 16L172 11V116.7H283C304 116.7 316 131 316.5 158.7H387V147C384 148 381 148.3 378.5 148.3C364 148.3 353.7 133 353.7 116C353.7 99 364 84.7 379.5 84.7C393 84.7 402.3 99 402.3 112V176Q402.3 180 398.5 180H108V192C108 212 97 224 83 224C71 224 62 219 56.7 212C63 214 68 214.3 72 214C84 213.5 89.3 206 89.3 190V121.3L108 117V158.7H151.3Z' +
  'M172 138V158.7H296.5C296.5 146 292 138 281 138Z' +
  'M379 106.7C374.7 106.7 371.3 111 371.3 116.7C371.3 122.4 374.7 126.7 379 126.7C383.3 126.7 386.7 122.4 386.7 116.7C386.7 111 383.3 106.7 379 106.7Z';
export const DROP = 'M0 0C2 5 5 8 8 13C11 17 13 20 13 24.2A13 12.4 0 0 1 -13 24.2C-13 20 -11 17 -8 13C-5 8 -2 5 0 0Z';
// apex of each dot, right to left, the way the word is read
export const DOTS = [[393.5, 35], [360, 35], [27, 16], [27, 62.7]];

export const wordmark = (cls = '') =>
  `<svg class="${cls}" viewBox="12 6 398 222" aria-hidden="true"><path class="ink" fill-rule="evenodd" d="${INK}"/>` +
  DOTS.map(([x, y]) => `<path class="dot" transform="translate(${x} ${y})" d="${DROP}"/>`).join('') + '</svg>';
export const dropIcon = '<svg class="drop" viewBox="-14 -1 28 39" aria-hidden="true"><path d="' + DROP + '"/></svg>';
