# Builder Studio Pro 2 — AWS Builder Flyer Studio

A browser-based flyer editor built for the AWS Student Builder Group at the University of Sri Jayewardenepura. The design system is a mathematically consistent square grid: every tile is an integer multiple of one base square, so aspect-ratio changes never stretch a square into a rectangle.

**Live:** https://warunaudara.github.io/aws-sbg-usj-flyer-editor/

- 15 starting layouts: 5 base compositions and 10 editable reference-inspired templates
- 10 original reference images and both supplied AWS logo files embedded in the app
- PNG, JPEG and self-contained SVG export at up to 4× resolution
- Offline-capable after first load (service worker)
- No account, API key, upload, or server-side processing
- Human UI plus an agent bridge, deep links, and a documented JSON project format

## Stack

| Layer         | Choice                                                                                                           |
| ------------- | ---------------------------------------------------------------------------------------------------------------- |
| Build         | Vite+ (`vp`) with Rolldown and React                                                                             |
| UI shell      | React 19 + TypeScript                                                                                            |
| Editor engine | The supplied Pro 2.0 engine, preserved as `src/editor/studio-engine.js` and mounted once through `mountStudio()` |
| Styling       | The original studio stylesheet plus a scoped agent workspace sheet                                               |
| Testing       | Vitest through `vite-plus/test`                                                                                  |
| Deployment    | GitHub Actions → GitHub Pages                                                                                    |

The editor engine is deliberately kept intact. It already implements the hard parts of this product — SVG scene rendering, text metrics, tile merging, smart guides, ruler guides, grouping, direct canvas text editing, high-resolution export, project validation, and history. The React layer owns the agent workspace and the build/install boundary, so the shipped canvas is the tested Pro 2.0 behaviour rather than a partial reimplementation.

## Local development

```bash
vp install
vp dev          # http://localhost:5173
vp check        # format, lint, type-check
vp test run     # unit tests
vp build        # production bundle in dist/
vp preview      # serve the production build
```

The project's package manager of record in CI is npm. `npm ci`, `npm run check`, `npm test` and `npm run build` are the exact CI commands.

## Project layout

```
src/
  App.tsx                     mounts the studio markup and the agent workspace
  main.tsx                    React root and service-worker registration
  editor/
    studio-engine.js          preserved Pro 2.0 engine + window.BuilderStudio bridge
    studio-engine.d.ts        typed contract for the bridge
    studio-markup.html        the editor's static UI
    studio.css                the editor's stylesheet
  agent/
    AgentPanel.tsx            templates, export, project JSON, API reference
    agent.css                 scoped workspace styles
public/
  assets/                     portrait, 4 logos, 10 references
  schema/project.schema.json  JSON Schema for project files
  templates.json              15 templates, formats, previews, deep links
  llms.txt                    agent-oriented usage guide
  sw.js                       offline cache
```

## Agent interface

### Deep links

```
/?template=meetup
/?template=speaker|workshop|minimal|blank
/?template=ref0 ... ref9
/?fresh=1&template=ref4
/?project=./my-flyer.builder.json
/?project=./examples/agent-starter.builder.json
```

`?fresh=1` ignores browser autosave. `?project=` loads a same-origin or CORS-enabled project document.

### In-page bridge

```js
const studio = window.BuilderStudio;
studio.loadTemplate("ref3");
studio.loadProject(projectObject);
const png = await studio.exportImage("png", 2); // 2× PNG
console.log(png.filename, png.width, png.height, png.bytes);
```

Methods: `getProject`, `getSummary`, `listTemplates`, `loadTemplate`, `loadReferenceTemplate`, `loadProject`, `exportProject`, `downloadProject`, `exportImage`, `exportSVG`, `undo`, `redo`, `setMode`, `rename`.

See `public/llms.txt` and `public/schema/project.schema.json` for the machine-readable contract. An iframe `postMessage` bridge is also available with the same operation names.

### Project format

Projects are JSON with `version: 1`, artboard `w`/`h`, base-square count `n`, background/grid settings, `tiles`, `mask`, `objects`, `assets`, and `guides`. Images are embedded as data URLs so a saved project opens without external files. Tiles store `c`, `r`, and integer `size`; the renderer always computes edges from the shared base square.

## Design and brand notes

AWS Orange `#FF9900` and Squid Ink `#232F3E` are documented AWS identity colors. Additional accents and gradients are creative presets inspired by the supplied reference artwork; they are not presented as a certified official chapter brand kit.

The embedded white AWS logo is extracted from the supplied reference image. Replace it with the authorized high-resolution asset before production use where required.

## Deployment

The workflow in `.github/workflows/deploy.yml` verifies formatting, linting, type checks and tests, builds the bundle, and publishes `dist/` to GitHub Pages on every push to `main`. Pages must be configured with **Source: GitHub Actions** in the repository settings.

```bash
gh repo create WarunaUdara/aws-sbg-usj-flyer-editor --public --source=. --remote=origin --push
gh api -X POST repos/WarunaUdara/aws-sbg-usj-flyer-editor/pages -f build_type=workflow
```

## Limitations

- Changing aspect ratio repositions elements proportionally; review text and composition afterwards.
- Browser autosave depends on localStorage permissions. Use **Save project** for durable copies.
- Raster exports are limited by the browser to 8192 px per side and 40 megapixels. Use SVG for print-scale output.
- The reference templates are editable approximations of the supplied images, not vector reconstructions of every asset.
