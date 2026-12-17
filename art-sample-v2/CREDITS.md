# Credits · 画面样片二

The town, houses, trees, residents, speech bubbles, threads, magnifier and effects are all generated at runtime in code (`v2.js`); no third-party sprite assets are used. Kenney.nl packs were considered, but downloading them was refused from this environment, so everything is procedural.

## Image (CC0)

| Work | Artist | Date | Source | Licence | Used for |
|---|---|---|---|---|---|
| [Paris Street; Rainy Day](https://www.artic.edu/artworks/20684) | Gustave Caillebotte (French, 1848–1894) | 1877 | The Art Institute of Chicago, Charles H. and Mary F. S. Worcester Collection, 1964.336; image from the AIC IIIF API (`is_public_domain: true`) | CC0 1.0 | the halftoned photo in the newspaper clipping (embedded in `assets.js`) |

## Fonts (SIL Open Font License 1.1)

Subset with fontTools (`tools/build.py`) to the characters this page uses, shipped as woff2 inlined in `fonts.css`. Licence texts in `fonts/OFL-*.txt`. Source: https://github.com/google/fonts/tree/main/ofl

| Font | Used for | Copyright | Licence |
|---|---|---|---|
| ZCOOL QingKe HuangYou (站酷庆科黄油体) | title, numbers, rubber stamp, dusk caption | Copyright 2018 The ZCOOL QingKe HuangYou Project Authors | OFL 1.1, `fonts/OFL-ZCOOLQingKeHuangYou.txt` |
| Noto Sans SC (思源黑体), weights 500/700/900 | UI text, bubbles, names | Copyright 2014-2021 Adobe (http://www.adobe.com/) | OFL 1.1, `fonts/OFL-NotoSansSC.txt` |
| Noto Serif SC (思源宋体), weights 500/900 | newspaper clipping | Copyright 2012 Google Inc. | OFL 1.1, `fonts/OFL-NotoSerifSC.txt` |

## Code libraries (MIT)

| Library | Version | Licence |
|---|---|---|
| PixiJS (`lib/pixi.min.js`) | 8.23.0 | MIT, `lib/LICENSE-pixi.js.txt` |
| pixi-filters (`lib/pixi-filters.js`) | 6.1.5 | MIT, `lib/LICENSE-pixi-filters.txt` |
