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
