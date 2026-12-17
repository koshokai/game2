# Credits

All painted elements in this sample are cut, by luminance keying, from public-domain artworks in The Metropolitan Museum of Art (Open Access, CC0 1.0 Universal). No other images are used. The cutting recipe is in `tools/cut.py` and `tools/cuts.json` (crop boxes in the source image's pixel coordinates).

## Paintings (The Met, CC0)

| # | Title | Artist | Date | Culture / medium | Accession | Used for | Licence |
|---|---|---|---|---|---|---|---|
| 1 | [Landscape](https://www.metmuseum.org/art/collection/search/45070) | Kano Motonobu | 16th century | Japan; Hanging scroll; ink on paper | 51.95 | `ground_silk`, `far_motonobu`, `grove_motonobu` | CC0 |
| 2 | [Landscape](https://www.metmuseum.org/art/collection/search/45646) | Sōami | 17th century | Japan; Hanging scroll; ink on paper | 59.80 | `far_soami`, `village_soami`, `banks_soami`, `boat_soami` | CC0 |
| 3 | [Landscape](https://www.metmuseum.org/art/collection/search/54696) | Hashimoto Gahō | ca. 1885–89 | Japan; Album leaf; ink and color on silk | 14.76.61.55 | `peak_gaho`, `house_gaho`, `hut_gaho`, `pine_gaho`, `willow_gaho` | CC0 |
| 4 | [Rocky Landscape](https://www.metmuseum.org/art/collection/search/54619) | Kawanabe Kyōsai 河鍋暁斎 | ca. 1887 | Japan; Album leaf; ink and color on silk | 14.76.61.12 | `crags_kyosai` | CC0 |
| 5 | [Misty Landscape](https://www.metmuseum.org/art/collection/search/45499) | Kano School | early 19th century | Japan; Hanging scroll; ink on paper | 36.100.79 | `peak_kano` | CC0 |
| 6 | [Man on a Bridge](https://www.metmuseum.org/art/collection/search/49462) | Ren Yi (Ren Bonian) | dated 1889 | China; Hanging scroll; ink on bark paper | 1986.267.50 | `trees_renyi`, `bridge_renyi` | CC0 |
| 7 | [Farewell at the Bridge of the Hanging Rainbow](https://www.metmuseum.org/art/collection/search/45752) | Tang Yin | datable to 1508 | China; Handscroll; ink on paper | 1989.363.53 | `trees_tangyin` | CC0 |
| 8 | [Sage](https://www.metmuseum.org/art/collection/search/57288) | Katsushika Hokusai | 18th–19th century | Japan; Ink on paper | 56.121.38 | `fig_sage` | CC0 |
| 9 | [Su Shi (Dongpo) in a Bamboo Hat and Clogs](https://www.metmuseum.org/art/collection/search/39659) | Zuigan Ryūsei | before 1460 | Japan; Hanging scroll; ink on paper | 1975.268.39 | `fig_susi` | CC0 |
| 10 | [Painting of Jurōjin](https://www.metmuseum.org/art/collection/search/57239) | Kano Tsunenobu | late 17th–early 18th century | Japan; One of a triptych of hanging scrolls; ink and color on paper | 61.63 | `fig_jurojin` | CC0 |
| 11 | [Hanshan and Shide (Japanese: Kanzan and Jittoku)](https://www.metmuseum.org/art/collection/search/670929) | Itō Jakuchū | late 18th century | Japan; Hanging scroll; ink on paper | 2015.300.215 | `fig_shide` | CC0 |
| 12 | [Fisherman](https://www.metmuseum.org/art/collection/search/45820) | Katsushika Hokusai | 19th century | Japan; Hanging scroll; ink and color on paper | 29.100.507 | `fig_fisher` | CC0 |
| 13 | [Hanshan and Shide](https://www.metmuseum.org/art/collection/search/853209) | Yosa Buson | early 1770s | Japan; Diptych of hanging scrolls; ink and color on paper | 2022.432.16a, b | `fig_hanshan` | CC0 |
| 14 | [Mountain Village in Spring](https://www.metmuseum.org/art/collection/search/916594) | Kano Hōgai | 1860s | Japan; Hanging scroll; ink and color on paper | 2025.981.45 | `rocks_hogai`, `cliff_hogai` | CC0 |

Source: Metropolitan Museum of Art Collection API (`collectionapi.metmuseum.org`), objects with `isPublicDomain: true`. CC0 needs no attribution; it is listed here as good practice.

## Fonts (SIL Open Font License 1.1)

Subset with fontTools (`tools/build.py`) to the characters this page uses and shipped as woff2 (inlined in `fonts.css`). Licence texts are in `fonts/OFL-*.txt`. Source: https://github.com/google/fonts/tree/main/ofl

| Font | Used for | Copyright | Licence |
|---|---|---|---|
| Ma Shan Zheng (马善政楷书) | titles, numerals, seals, catchphrases | Copyright 2018 The Ma Shan Zheng Project Authors | OFL 1.1, `fonts/OFL-MaShanZheng.txt` |
| Zhi Mang Xing (志莽行书) | accent: the dusk caption 日暮 | Copyright 2018 The Zhi Mang Xing Project Authors | OFL 1.1, `fonts/OFL-ZhiMangXing.txt` |
| Noto Serif SC (思源宋体), weights 500 and 700 | body text | Copyright 2012 Google Inc. | OFL 1.1, `fonts/OFL-NotoSerifSC.txt` |

## Code libraries (MIT)

| Library | Version | Licence |
|---|---|---|
| PixiJS (`lib/pixi.min.js`) | 8.23.0 | MIT, `lib/LICENSE-pixi.js.txt` |
| pixi-filters (`lib/pixi-filters.js`) | 6.1.5 | MIT, `lib/LICENSE-pixi-filters.txt` |
