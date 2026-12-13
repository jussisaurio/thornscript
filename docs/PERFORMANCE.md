# Measuring Thornscript

## Game

Open [Ironworks with profiling](http://127.0.0.1:4182/?wave=ironworks&profile=1) and press Play. For repeatable input add `&bot=60`. Compare the same browser, viewport, display refresh rate and room. Try `glass`, `ironworks` and `crown` for different workloads.

After the intro, run `thornPerf.reset()` in the browser console. Play for ten seconds, then run `console.table(thornPerf.report())`. The profiler keeps the last 600 active frames. It reports milliseconds at the 50th, 95th and 99th percentiles. Normal sessions collect nothing.

- **frame** measures intervals between animation callbacks. A 60 Hz display has about 16.7 ms per frame. A p95 around 33 ms suggests missed frames.
- **simulation** includes typing stats, combat and movement.
- **hud** covers the charge meter, taunts and clues.
- **draw** measures JavaScript issuing canvas commands. Rasterization and compositing can finish later. Check a browser Performance trace for those costs.
- **bot** measures the spectator step.

## Simulator

Run `npm run bench` on Node 22. It warms each workload once and reports the median of five runs in milliseconds. The final column is total damage for combat runs and expanded children for search. Check those counts when comparing changes. Repeat on the same machine with other CPU-heavy work stopped.

For a CPU profile, run `node --cpu-prof --cpu-prof-dir=/tmp scripts/benchmark.js` and load the resulting file into DevTools. Profiling adds overhead, so time the final comparison separately.

## Browser checks

Serve the repository at http://127.0.0.1:4182/ and provide Playwright Core and a matching Chromium installation. One local setup is `npm install --no-save --package-lock=false playwright` followed by `npx playwright install chromium`. Set `BROWSER_PATH` to use an existing matching executable. The harness is optional for development.

- `node scripts/browser.js --sweep` checks the room title, errors and canvas color variation across the campaign. Set `CAPTURES=/tmp/rooms` to inspect screenshots. This is an opening smoke test. It cannot verify a whole fight.
- `node scripts/browser.js crown whisperwood` runs the spectator at 1366 × 768 and 4× Chromium CPU throttling. Use `--retina` for 1600 × 900 at DPR 2 without throttling. Set `GAME_URL` to the built site's URL for release checks. The default sampling interval is 20 seconds after warmup and the first cast. The report retains the final 600 frames. Over-budget counts intervals exceeding 20 ms.
- `node scripts/browser.js --stress` uses source scripts. It forces steam and wet, slowed machines, fixes the backing canvas at 3200 × 1800, warms four frames and times 20 draws including synchronous readback. Set `BASELINE` to an archived checkout containing index.html and src to compare against the same assets. Readback measures a worst-case rendering workload separately from interactive frame cadence.
- `node scripts/fuzz.js 404 500` mutates commands and live graphs and replays randomized encounters twice. Keep the seed and round count for reproduction.

The renderer responds to repeated slow frames by reducing canvas resolution and simplifying distant motion. UI text and typing stay at display resolution. The controller resets at world boundaries. CPU throttling is a proxy. Check real integrated graphics and thermal limits on physical laptops before promising a frame-rate floor.
