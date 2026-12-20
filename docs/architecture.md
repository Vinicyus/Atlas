# Architecture

Atlas is a client-rendered Angular 22 app with strict TypeScript, standalone components, signals and SCSS. It has no server rendering, account system or game backend.

## Code paths

- `src/main.ts` boots the app. `app.config.ts` registers the router and production service worker. `app.ts` owns navigation, settings and the offline cache status.
- `home.ts` shows the daily challenge and region picker. The shared store holds the current regional mode across navigation. A direct quiz URL restores that selection except for the independent daily quiz. `app.routes.ts` lazy-loads the quiz and progress screens.
- `quiz.ts` manages the round, clock, audio and feedback. `map.ts` renders paths from a local JSON file, handles input and emits numeric place IDs.
- `game.ts` owns selection, scoring, scheduling, calendar arithmetic and progress validation. The scheduling function works on a card, a correctness boolean and a calendar day. It needs no map, framework or storage.
- `store.ts` keeps reactive state and saves per-place cards, completed day numbers, round count and the last 50 results in localStorage under `atlas.v1`. The progress screen shows the last ten. Sound and Weakness Training length preferences have separate keys. If saved progress is unreadable, the current session stays in memory until an explicit reset.
- `ngsw-config.json` prefetches the production shell, lazy bundles, manifest, icons, local font, art and all map assets. The footer checks cache contents because service worker activation alone can precede prefetch completion.

## Backups

The backup panel exports a versioned JSON envelope containing the creation time and progress. It uses browser downloads, an optional file picker or Web Share. Google Drive is a user-selected destination. Atlas holds no Google credentials. Restore validates the envelope and progress, compares the two saves and writes to localStorage before changing in-memory state. Reminder preferences and the last user-confirmed backup date stay local.

## Map assets

The authoritative quiz catalog is `src/app/countries.ts`. Country IDs match the numeric source IDs except Kosovo, which uses 0. Region 0 and daily quizzes use the active country list. Retired island IDs remain valid in older saves. Practice statistics and new quizzes exclude those cards. Historical round scores are preserved.

Regions 6 and 7 use separate IDs for state quizzes. Brazil uses 1000 plus the IBGE code. The source file `tools/brazil-uf.json` is a snapshot of the [IBGE simplified federation unit boundaries](https://servicodados.ibge.gov.br/api/v3/malhas/paises/BR?formato=application/vnd.geo+json&qualidade=minima&intrarregiao=UF). US states use 2000 plus the state FIPS code. [US Atlas 3.0.1](https://github.com/topojson/us-atlas) supplies Census geometry under [this license](../public/us-atlas-LICENSE.txt). The Albers USA projection places Alaska and Hawaii in insets. The region assignments and omissions are listed in [product.md](product.md).

Geometry comes from [World Atlas 2.0.2](https://github.com/topojson/world-atlas) using Natural Earth 1:50m data. See [the license](../public/world-atlas-LICENSE.txt). The generator filters outlying islands, combines selected shapes, projects each map, calculates interior markers and exports precomputed SVG paths. Smaller countries render last and receive additional circular targets. The runtime needs no GIS package. Manrope is served locally under its [font license](../public/manrope-LICENSE.txt).

To change map membership or shapes, edit the catalog or `tools/maps.mjs`. From the repository root with Node 26 run:

```powershell
npm.cmd ci --prefix tools
node tools/maps.mjs
```

The separate tools install is optional. The generated `public/map-*.json` and `public/region-*.svg` files ship with the project. After regeneration check the regional counts, tiny targets and marker placement in the production preview.
