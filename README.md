# Otaniemi Explorer

Explore Aalto University's Otaniemi campus in the browser as a flying squirrel (liito-orava) in student overalls. An unofficial fan project, not made by Aalto University or AYY.

![The Amfi in autumn](docs/cover.jpg)

| Wappu at Smökki | Campus in February |
| --- | --- |
| ![Crowd in overalls and white caps](docs/wappu.jpg) | ![Snow-covered campus from the air](docs/winter.jpg) |
| **Väre and its square** | **Sitsit** |
| ![Brick towers and printed glass](docs/vare.jpg) | ![Long tables of students in caps](docs/sitsit.jpg) |

**Play it:** https://sreekrishnap21-afk.github.io/aalto-virtual/ (once GitHub Pages is on)

## How to play

1. **Explore.** Each new place gives a fuksi point.
2. **Go inside.** Red map dots are labs, the sauna and games. Press E at the door.
3. **Change the season.** Drag the year at the bottom; red dots are festivals.
4. **Follow a walk.** Press Walks for one of four guided routes, or pick a place on the map and choose Walk there.
5. **Find something to do.** Press Activities to see what is in season.
6. **Earn your cap.** Collect 12 points, then stand at Amfi on 30 April.

WASD moves, dragging looks, 1/2/3 switch between walking, gliding and cycling, Space jumps, M opens the map. Full controls are under **How to play** on the start screen.

## Run it

There is no build step. Serve the folder over HTTP and open it:

    python3 -m http.server 8000

three.js 0.187.0 loads from jsDelivr through the import map in `index.html`.

To host on GitHub Pages: push this folder to a repository, then Settings → Pages → Source → GitHub Actions. The included workflow deploys every push to `main`.

## Reporting mistakes

Press **Report a fix** in the game, standing where something looks wrong. It opens a draft issue here with a link back to the same view.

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
| `src/rooms2.js` | Learning Centre, Dipoli, guild room, sitsit |
| `src/walks.js` | Route finding and the four guided walks |
| `src/weather.js`, `src/ambient.js` | Weather and synthesised sound |
| `src/life.js` | What students say, and the hidden pranks |
| `src/activities.js` | Otasuunnistus, magazine sale, sailing, birdwatching, satellite pass, quiz |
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
- **From photos, simplified:** facades of Väre, the School of Business, A Bloc, Marsio, Kide and the Learning Centre. Which volume is brick and which is printed glass is partly a guess.
- **Invented:** the checkpoint tasks, magazine jokes, sailing course and wind, the antenna's roof, what students say, the pranks, the sitsit tune, the daily weather sequence, interiors, the kyykkä court location, the race lap, the bonfire raft, the crowd.

## Sources

- Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. `data/osm_raw.json`, `data/campus.json`, `data/far*.json` and `data/detail*.json` are derived databases and stay under ODbL.
- Terrain: Mapzen terrain tiles on AWS; ArcticDEM. DEM(s) were created from DigitalGlobe, Inc., imagery and funded under National Science Foundation awards 1043681, 1559691, and 1542736.
- Temperatures: [Open-Meteo](https://open-meteo.com/) historical archive (CC BY 4.0), ERA5, daily 1996–2025.
- Traditions and guild colours: [TEK](https://www.tek.fi/en/services-and-benefits/students/teekkari/teekkari-cities/espoo), [AYY](https://www.ayy.fi/en/otatarha-grand-prix), [Aalto Wappu 2026](https://www.aalto.fi/en/events/wappu-2026).
- Labs: [Low Temperature Laboratory records](https://www.aalto.fi/en/otanano/record-low-temperatures), [VTT and IQM 50-qubit computer](https://iqm.tech/press-releases/vtt-and-iqm-launch-first-50-qubit-quantum-computer-developed-in-europe/), [Aalto Ice and Wave Tank](https://www.aalto.fi/en/research-and-learning-infrastructures/aalto-ice-and-wave-tank), [Aalto Acoustics Lab](https://www.aalto.fi/en/aalto-acoustics-lab/aalto-acoustics-lab-facilities), [Ioncell](https://aalto.fi/en/news/from-birch-to-poppies-how-the-fabric-was-created-for-marimekkos-unique-shirt-dress).

- Architecture: [Aalto campus architecture](https://www.aalto.fi/en/campus/architecture-on-aalto-universitys-campus), [Väre on ArchDaily](https://www.archdaily.com/904491/aalto-university-vare-building-verstas-architects), [Marsio](https://aalto.fi/en/marsio/the-architecture-of-the-marsio-building-completes-the-campus-centre). Photos were looked at for reference; none are included.
- Activities: [Otasuunnistus](https://www.ayy.fi/en/otasuunnistukset-2019), [Wappu magazines](https://www.ayy.fi/en/student-life/wappu-magazines), [dinghy sailing](https://trip.ayy.fi/wordpress/?page_id=44), [Laajalahti birds](https://classic.nationalparks.fi/laajalahti/natureandsights), [Aalto ground station](https://www.aalto.fi/en/spacecraft/for-radio-amateurs), [Aalto-1](https://www.aalto.fi/en/spacecraft/aalto-1-the-finnish-student-satellite-project).
- Sitsit: [Aalto student ambassadors](https://blogs.aalto.fi/studentambassadors/?p=751), [TKY museum](https://museo-tky.pages.dev/en/student-life/teekkari_culture/music/song_traditions/index.html).

Inspired by [Caltech Explorer](https://github.com/Robertboy18/caltech-explorer). That repository had no licence file when this was written, so none of its code or assets are used here.

## Surroundings

`src/scenery.js` draws everything around and between the campus buildings: the neighbouring shores and about 900 larger buildings (`data/far.json`), kerbs, marked crossings, hedges, walls, fences and bike racks (`data/detail.json`), and rooftop equipment. Shorelines, buildings and street furniture come from OpenStreetMap; rebuild them with `python3 tools/build_far.py` and `python3 tools/build_detail.py`. Distant trees, parked bikes and rooftop units are placed by the code, not surveyed. The one mapped solar roof is Maarintalo.

## Licence

Code: [MIT](LICENSE). The files in `data/` are not covered by it: map data stays under ODbL 1.0, and terrain and temperature data keep the terms listed under Sources.
