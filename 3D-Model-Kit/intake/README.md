# Owner brief app

`index.html` is the whole app: one self-contained file that works offline in any current browser. Send it to an
owner as it is, or publish it (`docs/publishing.md`). It saves the answers on the owner's device and ends with a zip
package that is unzipped at the repository root (`references/brief-format.md`).

What the owner does, step by step:

1. **Property**: type (apartment, duplex, villa, ...), place, who lives there, outdoor spaces.
2. **Floors & rooms**: per floor, attach the plan, mark a scale line, press "Read the layout from the plan", correct
   walls, doors, windows and room areas, then describe every room on its own page (furniture, light and moods, AC
   and exhaust fan, curtains and motors, TV and sockets, switches, sensors, camera, photos).
3. **Garden & outdoor** (when picked): garden, pool, terraces, parking, outdoor kitchen, play area, outdoor systems.
4. **Structure, style, lighting, climate, power, network, security, smart home, appliances**: whole-home choices,
   each with a default.
5. **Review & send**: what is left, a summary, confirm, then download the package (or send it to the build service).

| File | What it is |
|---|---|
| `index.html` | the app, built with the default settings |
| `build.py` | rebuilds `index.html` from `src/`; `--config config.json` makes a copy with your settings |
| `src/` | the source: `core.js` (state, storage), `data.js` (room types and room questions), `steps.js` (whole-home questions), `detect.js` (reads the plan image), `ui.js`, `pages.js`, `editor.js` (layout editor and metres), `output.js` (brief, package, import), `main.js`, `base.css`, `app.css`, `body.html` |
| `config.example.json` | the publisher settings (`docs/publishing.md`) |
| `staticwebapp.config.json` | security headers for Azure Static Web Apps |

To change a question or add options, edit `src/steps.js` (whole home) or `src/data.js` (rooms), run
`python3 intake/build.py`, and test: open `index.html`, fill a floor and a room, download the package and reopen it.
