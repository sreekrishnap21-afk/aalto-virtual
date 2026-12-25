# Otaniemi Explorer

Explore Aalto University's Otaniemi campus in the browser as a flying squirrel (liito-orava) in student overalls. An unofficial fan project, not made by Aalto University or AYY.

![The Amfi in autumn](docs/cover.jpg)

| Wappu at Smökki | Campus in February |
| --- | --- |
| ![Crowd in overalls and white caps](docs/wappu.jpg) | ![Snow-covered campus from the air](docs/winter.jpg) |

## How to play

1. **Explore.** Each new place gives a fuksi point.
2. **Go inside.** Red map dots are labs, the sauna and games. Press E at the door.
3. **Change the season.** Drag the year at the bottom; red dots are festivals.
4. **Earn your cap.** Collect 12 points, then stand at Amfi on 30 April.

WASD moves, dragging looks, 1/2/3 switch between walking, gliding and cycling, Space jumps, M opens the map. Full controls are under **How to play** on the start screen.

## Run it

There is no build step. Serve the folder over HTTP and open it:

    python3 -m http.server 8000

three.js 0.187.0 loads from jsDelivr through the import map in `index.html`.

To host on GitHub Pages: push this folder to a repository, then Settings → Pages → Source → GitHub Actions. The included workflow deploys every push to `main`.

## Accessibility

Everything works from the keyboard: WASD or arrow keys move, Q and R turn the view, T and G tilt it, E interacts, M opens a searchable list of places. Reduced-motion settings are respected. `guide.html` describes every place in plain text, with no 3D needed. The 3D view itself, the race and kyykkä are still visual, and the site has not been tested with screen reader users.

## Where things are

| File | What it does |
| --- | --- |
| `src/season.js` | Year model: thermal seasons, snow, ice, leaves, sun position, event dates |
| `src/world.js` | Terrain, water, buildings, facades, trees, street furniture |
| `src/landmarks.js` | Hand-made parts: Amfi, water tower, Dipoli, chapel, trams, Wappu, Otatarhan ajot |
| `src/places.js` | Tour stops, lab entrances and their texts. **Start here to fix a fact or add a place** |
| `src/howto.js` | Instructions. After editing this or `places.js`, run `node tools/build_guide.mjs` to refresh `guide.html` |
| `src/rooms.js` | Lab and sauna interiors |
| `src/games.js` | Kyykkä and Otatarhan ajot |
| `src/squirrel.js`, `src/people.js` | Player and students |
| `src/ui.js`, `src/main.js` | Interface, movement, camera, game loop |
| `tools/build_data.py` | Rebuilds `data/campus.json` from the raw files (needs numpy, scipy, pillow, shapely) |
| `tools/shoot.py` | Developer screenshots with Playwright (run `npm install` first) |

Coordinates are metres from 60.1850° N, 24.8270° E: +x east, +z south, y up.

To correct a building's colour, facade style or height, edit the `OV` table in `tools/build_data.py`, run it from the project root, and reload.

## What is measured and what is estimated

- **Mapped:** footprints, building parts, roads, paths, individual trees, lamps, flagpoles, rails, piers (OpenStreetMap, December 2026).
- **Estimated:** terrain. The source is a surface model that includes trees and roofs, sampled every 20 m and filtered, so slopes can be off by several metres.
- **Estimated:** heights where OpenStreetMap has none, all facades and colours, and forest trees between mapped ones.
- **Modelled:** snow depth and ice, using a simple degree-day model on 30-year average temperatures. Do not use it to judge real ice.
- **Invented:** interiors, the kyykkä court location, the race lap, the bonfire raft, the crowd.

## Sources

- Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. `data/osm_raw.json` and `data/campus.json` are derived databases and stay under ODbL.
- Terrain: Mapzen terrain tiles on AWS; ArcticDEM. DEM(s) were created from DigitalGlobe, Inc., imagery and funded under National Science Foundation awards 1043681, 1559691, and 1542736.
- Temperatures: [Open-Meteo](https://open-meteo.com/) historical archive (CC BY 4.0), ERA5, daily 1996–2025.
- Traditions and guild colours: [TEK](https://www.tek.fi/en/services-and-benefits/students/teekkari/teekkari-cities/espoo), [AYY](https://www.ayy.fi/en/otatarha-grand-prix), [Aalto Wappu 2026](https://www.aalto.fi/en/events/wappu-2026).
- Labs: [Low Temperature Laboratory records](https://www.aalto.fi/en/otanano/record-low-temperatures), [VTT and IQM 50-qubit computer](https://iqm.tech/press-releases/vtt-and-iqm-launch-first-50-qubit-quantum-computer-developed-in-europe/), [Aalto Ice and Wave Tank](https://www.aalto.fi/en/research-and-learning-infrastructures/aalto-ice-and-wave-tank), [Aalto Acoustics Lab](https://www.aalto.fi/en/aalto-acoustics-lab/aalto-acoustics-lab-facilities), [Ioncell](https://aalto.fi/en/news/from-birch-to-poppies-how-the-fabric-was-created-for-marimekkos-unique-shirt-dress).

Inspired by [Caltech Explorer](https://github.com/Robertboy18/caltech-explorer). That repository had no licence file when this was written, so none of its code or assets are used here.

## Licence

Code: [MIT](LICENSE). The files in `data/` are not covered by it: map data stays under ODbL 1.0, and terrain and temperature data keep the terms listed under Sources.
