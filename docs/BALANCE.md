# Combat balance simulator

See the [campaign pacing audit](PACING.md) for opening timings and proposed encounter changes.
Use Node 22 from the project directory. No dependencies are required.

```sh
node scripts/balance.js
node scripts/balance.js --audit
node scripts/balance.js --players
node scripts/balance.js --players --no-perks
node scripts/balance.js --wave=2 --wpm=50 --seed=42 --depth=6 --width=20
node scripts/balance.js --replay="summon rain,volt" --guard --wave=7
node scripts/balance.js --replay="summon rain,volt" --guard --matrix
node scripts/balance.js --json > /tmp/strategy-results.json
node --test
```

## Short-loop audit

On waves with a ward, the audit also retries each single word with automatic shield breaking. Look for `guard: true` in the output. To reproduce the rapid-shot strategy, run `node scripts/balance.js --replay=zap --guard --wave=7 --wpm=120`. The trace includes remaining shot charges after each attempt.

The default search also checks individual one-word commands and ordered pairs of commands available without ground items, including reactions to projectiles and charges. Use `--audit` for a standalone sweep of all ordered pairs in the one-word candidate set. Use `--wave=8` to focus on one encounter, or `--json` to inspect trial records.

The audit measures each wave separately. It tests single commands across three layouts at the requested speed and 20 WPM above and below it. A pair must first clear or survive the selected wave on layout zero at the requested speed before the other trials run. This screening can miss timing-specific pairs. A stall means surviving 90 seconds with enemies still alive. It does not prove indefinite survival. A perfect clear or untouched stall means the player never lost a heart. The free flag means the parser recognized each word with only an enemy, rush and orb present. Some words need those threats to appear.

## How the search spends its budget

1. Start a beam search in each wave at 60 WPM on layout zero. Use `--wave` to focus discovery on one encounter. Each node represents the scene immediately after Enter, including projectiles still in flight. Commands share simulation time up to their Enter presses. A separate preview gives impacts up to 90 frames to land for scoring.
2. Merge similar positions within each depth using bucketed timing and positions alongside combat and material state. Keep 12 branches for up to five casts by default. Half the slots favor high scores and the rest favor different verbs and material configurations. The score rewards damage, kills, survival and fast clears. It charges for keys and consumed resources.
3. Extract repeating prefixes and partial paths. Separately try each opening cast with the shortest form of each new action it unlocks. This catches harmless setups whose payoff might otherwise get pruned. Keep timing variants because more enemies can enter range during a longer phrase.
4. Replay each loop blindly and with a rule that types `break shield` whenever a ward is available before the next command. Screening uses the best score across originating waves. Promote up to 12 distinct openers each for singles, newly unlocked pairs, other pairs and longer loops. Test those on layout one across all waves and advance up to three per group by mean score.
5. Replay finalists with both policies across all campaign waves, three layouts and three typing speeds (default 40, 60 and 80 WPM). Rank by wins, then perfect clears, then mean score. JSON includes screening scores, cross-wave scores and individual final trials. Use `--matrix` with a replay to bypass pruning for a known strategy.

## Interpreting results

Each trial starts independently at five hearts. The simulator runs the game's parser, casting and combat at 60 Hz for up to 32 seconds in a regular encounter or 70 seconds against the Elder. The separate short-loop audit uses 90 seconds. Five keys count as a word. Enter costs one key. Failed commands cost time too. Wave one starts at the landing beat. Trials begin typing on the first active frame, excluding optional input during the entrance. The seed fixes spawn jitter per layout.

Kills and damage are fractions of all enemies and starting HP. Keys and spent resources are averages per trial. Keys count submitted commands. Resources estimate net prop losses per cast plus storms discharged by casting. Inspect the trace for missed commands that accidentally create useful delays.

This is a heuristic exploit finder. It can miss precise timing, alternative targets, longer setups and conditional tactics beyond ward breaking. A small loop clearing many independent trials warrants playtesting. The older phrase enumeration baseline remains available via `node scripts/exhaustive.js`.

Spell traces include the clean streak and available Typo Mana. Each trial starts with one automatic correction. Simulated typing speed sets command timing independently of the browser's live WPM display.


## Testing encounter pacing

Use `--players` to compare six trials per encounter across three layouts. Add `--wave=9` to isolate the Glass Trail, or `--no-perks` to see how a fresh practice start plays. Compare clears, hearts and time with the encounter's `why` in [campaign.js](../src/campaign.js). Check that a player has time to notice the new opportunity, type an answer and recover from a miss before adding another threat.

The [profiles](../scripts/players.js) assume 30, 45, 60 and 90 WPM with progressively shorter thinking times, fewer typos and different spell preferences. Each chooses a familiar command from the scene and spends time typing while enemies move. They skip heckles. Each trial starts with five hearts and simulates previous random perk awards independently. Damage, inventory and streaks from earlier fights do not carry over. These are pacing probes, not estimates of real campaign completion rates.

## Searching for reactive strategies

```sh
node scripts/balance.js --policies --wave=12
node scripts/balance.js --priority="zap,reflect" --wave=12
node scripts/balance.js --priority="feed mole,take berry,@reply,zap" --wave=12
```

A priority list starts at the top after every decision. The last example feeds a mole if carrying a berry, otherwise picks one up if possible, answers a taunt if there is enough time, then tries a basic shot. When nothing applies the player waits. A rule can become invalid while the player types. Abandoned attempts still cost time and keys. The trace shows which rule submitted each command.

The search takes spells from the room’s state search and tries adding a rule at either end of a priority list. It keeps six distinct first choices and explores up to three rules by default. Change these with `--width` and `--depth`. A finalist must have used every rule in the initial trial. Finalists get up to 90 seconds across three layouts and three speeds. Omit `--wave` to scan the campaign.

These players have perfect spelling, a jittered 200 ms average decision delay, and no free counters. They know whether a recipe is available, so treat wins as leads for playtesting. A short list containing `@reply` still requires typing each monster’s actual words. This search can miss useful rules that never fired on the initial layout, and it cannot plan around a future event that requires starting a command early.
