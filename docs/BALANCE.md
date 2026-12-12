# Combat balance simulator

Use Node 22 from the project directory. No dependencies are required.

```sh
node scripts/balance.js
node scripts/balance.js --wave=2 --wpm=50 --seed=42 --depth=6 --width=20
node scripts/balance.js --replay="summon rain,volt" --guard --wave=3
node scripts/balance.js --replay="summon rain,volt" --guard --matrix
node scripts/balance.js --json > /tmp/strategy-results.json
node --test
```

## How the search spends its budget

1. Start a beam search in each wave at 60 WPM on layout zero. Use `--wave` to focus discovery on one encounter. Each node represents the scene immediately after Enter, including projectiles still in flight. Commands share simulation time up to their Enter presses. A separate preview gives impacts up to 90 frames to land for scoring.
2. Merge similar positions within each depth using bucketed timing and positions alongside combat and material state. Keep 12 branches for up to five casts by default. Half the slots favor high scores and the rest favor different verbs and material configurations. The score rewards damage, kills, survival and fast clears. It charges for keys and consumed resources.
3. Extract repeating prefixes and partial paths. Separately try each opening cast with the shortest form of each new action it unlocks. This catches harmless setups whose payoff might otherwise get pruned. Keep timing variants because more enemies can enter range during a longer phrase.
4. Replay each loop blindly and with a rule that types `break shield` whenever a ward is available before the next command. Screening uses the best score across originating waves. Promote up to 12 distinct openers each for singles, newly unlocked pairs, other pairs and longer loops. Test those on layout one across all waves and advance up to three per group by mean score.
5. Replay finalists with both policies across all eleven waves, three layouts and three typing speeds (default 40, 60 and 80 WPM). Rank by wins, then perfect clears, then mean score. JSON includes screening scores, cross-wave scores and individual final trials. Use `--matrix` with a replay to bypass pruning for a known strategy.

## Interpreting results

Each trial starts independently at five hearts. The simulator runs the game's parser, casting and combat at 60 Hz for up to 32 seconds. Five keys count as a word. Enter costs one key. Failed commands cost time too. Wave one starts at the landing beat. Trials begin typing on the first active frame, excluding optional input during the entrance. The seed fixes spawn jitter per layout.

Kills and damage are fractions of all enemies and starting HP. Keys and spent resources are averages per trial. Keys count submitted commands. Resources estimate net prop losses per cast plus storms discharged by casting. Inspect the trace for missed commands that accidentally create useful delays.

This is a heuristic exploit finder. It can miss precise timing, alternative targets, longer setups and conditional tactics beyond ward breaking. A small loop clearing many independent trials warrants playtesting. The older phrase enumeration baseline remains available via `node scripts/exhaustive.js`.

Search and replay spend a clean streak on the next attack after four exact casts. The simulator's run option `bankAt` also accepts 8, 12 or Infinity to model holding the streak longer. Spell traces include the resulting streak and bonus. Simulated typing speed sets command timing independently of the browser's live WPM display.
