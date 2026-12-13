# Thornscript

[Play Thornscript](https://jussisaurio.github.io/thornscript/) · [Practice the Ironworks](https://jussisaurio.github.io/thornscript/?wave=ironworks)

A real-time typing game about a wizard, a dancing forest, and the many things you can do with a rock.

![A wizard raises a musical staff as two imps approach in the Whisperwood](docs/gameplay.jpg)

## Play locally

Use a desktop browser and a keyboard. From the project root, start a static server with Python 3.

```sh
python3 -m http.server 4182 --bind 127.0.0.1
```

Open [Thornscript](http://127.0.0.1:4182/), press **Enter**, and start typing as the wizard runs in. The game has no build step or runtime dependencies.

Try `throw rock`. Turquoise marks a familiar word. Gold means the spell is ready. If a shield is in the way, try `throw rock at shield`. The words you can use change as things catch fire, grow, freeze, break, or fly back at you. Watch the scene for opportunities. You can cast at any time and the game fits impacts to the music.

| Key           | Action                                       |
| ------------- | -------------------------------------------- |
| Enter         | Start or cast a spell                        |
| ?             | Pause and get a clue about the current scene |
| Tab           | Open the spellbook and combo journal         |
| Esc           | Pause or resume                              |

Basic shots share two charges, even if you switch between `zap`, `shoot` and `spark`. The two segments above the spell box refill one at a time, six seconds per shot. Intercepting incoming objects and charging crystals are always free.

Start with one Typo Mana. Every three clean casts earn another, up to two. Small, unambiguous typos automatically spend one charge and reset your streak. WPM tracks your speed over the last 15 seconds of play.

## Why is this level like this?

For playtesting, add `?enemySpeed=1` for the original pace or `?wave=ironworks&enemySpeed=0.8` for a slower factory run. The default is `0.9` in [pacing.js](src/pacing.js). Values outside 0.5–1.5 fall back to the default. Music, player spells and factory cycles keep their usual timing.

The first four clearings give you space to try one idea at a time. Watch an imp trip, break a guard’s ward before [Old Timber arrives](http://127.0.0.1:4182/?wave=gate), get a crowd together, then face a lone caster. New mechanics get a quiet opening. Watch the [mole](http://127.0.0.1:4182/?wave=hollow) follow a scent or the [drone](http://127.0.0.1:4182/?wave=choir) hit a steam leak. See the [pacing audit](docs/PACING.md) for timings. Each encounter has a designer's note in the [campaign](src/campaign.js) under `why`. Keep that explanation off the HUD.

After losing a heart you have 2.5 seconds to recover. Discovering a combo or typing a heckle back briefly slows enemies while the music keeps playing. After waves 3, 6, 9, 12 and 15, a random new perk appears as you run to the next encounter. Check the spellbook to review your perks. These perks last until the run ends.

Defeat the Elder to see your forest recap. Pick one permanent perk with a click or a number key and press Enter to continue. Each victory unlocks one of the remaining perks. They are saved in this browser on the same site, including on practice runs.

## Beyond the forest

Start at [The Hollow Below](http://127.0.0.1:4182/?wave=hollow) or practice [The Thorn Throne](http://127.0.0.1:4182/?wave=elder). Press Play to start immediately in the selected scene with five hearts.

Take one object with you. Picking up another swaps them, and `drop` puts it down. Try feeding a hungry creature or playing along with a musician. The spellbook adds creature notes as you explore.

The Thorn Elder restores its ward twice. Watch the countdown and listen for a chance to interrupt the eclipse.

Read the [world design notes](docs/WORLDS.md) for what each world teaches and how the rules fit together.

## The Ironworks

After the Elder falls, the factory gates open and your hearts refill. [Practice World II](http://127.0.0.1:4182/?wave=ironworks) to start in the Conveyor Hall. Scrap gears, oil drums and gas burners replace the forest props. Try `throw scrap at shield` or `ignite drum`. You can still use familiar names like `rock` and `barrel`. Steam grounds drones. Weather stays outdoors. Drain a battery for a ward or overload it around wet machinery. Hits land on eighths with straight sixteenth-note rolls.

Each control works once per encounter. In the Conveyor Hall, `reverse belt` sweeps grounded machines into a cluster at the rear stop. Alternatively, `jam gears` locks them in place. In [the foundry](http://127.0.0.1:4182/?wave=choir), `vent steam` brings drones down and `slam piston` crushes the nearest grounded group. [The Clockwork Crown](http://127.0.0.1:4182/?wave=crown) puts both lines together. Catch the King under the press to seize his drive, then run current through his wet dynamo. If the room is spent, strip his ward and try `jam rotor`, `open coolant` and `zap dynamo`.

Before the Crown, watch loose bolts under [the crane](http://127.0.0.1:4182/?wave=gantry), ribbons in [the tunnel](http://127.0.0.1:4182/?wave=draft) and a pressure leak in [the switchyard](http://127.0.0.1:4182/?wave=relay). [The sorting floor](http://127.0.0.1:4182/?wave=sorting) puts the crane next to a working press.

[Start the second half of the Ironworks](http://127.0.0.1:4182/?wave=pressure) or [watch a 90 WPM run](http://127.0.0.1:4182/?wave=pressure&bot=90). Follow the pipes and wires. On production floors, the wave ends when the assembly is offline and the last hostile machine falls.

<details>
<summary>New factory commands and practice rooms</summary>

- In [the Manifold](http://127.0.0.1:4182/?wave=pressure), try `close valve` followed by `slam piston`. At [the Last Fuse](http://127.0.0.1:4182/?wave=split), choose `route power to fan` or `power press`.
- In [the Boneyard](http://127.0.0.1:4182/?wave=yard), `weld scrap` makes a ward from a fallen robot. In [Pirate Radio](http://127.0.0.1:4182/?wave=pirate), `hack bot` gets you three friendly shots.
- At [the Replicator](http://127.0.0.1:4182/?wave=assembly), `cut cable` or `throw scrap at printer` drops the shield. Follow with `break assembly` to stop production. On [the Loading Dock](http://127.0.0.1:4182/?wave=dock), `lift crane` sends the load into the hatch.
- Ride [the Freight Elevator](http://127.0.0.1:4182/?wave=freight) through three control sets. On [the Night Shift](http://127.0.0.1:4182/?wave=overtime) the printer supplies fresh allies and spare parts as long as you can handle the extra enemies.

</details>

## Development

Use Node.js 22 for the tests and simulator. No package install is needed.

```sh
node --test
node scripts/balance.js --wave=7 --replay="rain,volt" --guard
```

See [adding interactions](docs/INTERACTIONS.md) for a tested example of adding a material, machine and enemy together.

See [profiling and benchmarks](docs/PERFORMANCE.md) to measure frame times or compare simulation speed.

The [balance simulator](docs/BALANCE.md) also searches for short, repeatable strategies across all 30 waves. It runs the browser's combat code with a simulated typing clock.

| Files                                                                       | What to change                                        |
| --------------------------------------------------------------------------- | ----------------------------------------------------- |
| [src/spells.js](src/spells.js) and [src/vocabulary.js](src/vocabulary.js)   | Spell rules, aliases, targeting and typo repair       |
| [src/campaign.js](src/campaign.js) and [src/encounter.js](src/encounter.js) | Waves, enemy behavior and weather                     |
| [src/rhythm.js](src/rhythm.js) and [src/hits.js](src/hits.js)               | Beat maps, impact timing and juggling                 |
| [src/content.js](src/content.js) | Material properties, creature traits, control recipes and reactions |
| [src/casting.js](src/casting.js) and [src/combat.js](src/combat.js) | Cast validation, effects and impacts |
| [src/game.js](src/game.js) and [src/scene.js](src/scene.js) | Input, frame loop, scene rendering and resolution |
| [index.html](index.html)                                                    | Script load order shared by the browser and simulator |

On macOS, `node scripts/vocabulary.js` can suggest related words using Swift and Apple's English word embeddings. Review suggestions before adding them to the vocabulary. This tool is optional.

## Static release

Pushing to `main` runs the [Pages workflow](.github/workflows/pages.yml). Only `dist/` is deployed. To reproduce the release, install Node 22, FFmpeg with libopus, and the WebP tools (`cwebp`). Run `npm ci`, then `npm run build` and serve the output with `python3 -m http.server 4183 --bind 127.0.0.1 --directory dist`. Use a separate port from the source game to isolate the service worker.

The release bundles the scripts, compresses the art, and serves Opus to compatible browsers with MP3 as a fallback. Media, scripts and styles use SHA-256 fingerprints. On HTTPS or localhost the service worker keeps requested assets in browser storage, serves repeat requests from that cache and prunes outdated files on activation. HTML stays outside the worker cache. GitHub Pages controls HTTP headers. The build also emits `_headers` for hosts that support custom immutable caching.

## Art and music

The illustrations and sprite sheets were created for Thornscript with AI assistance. The forest and Thorn Elder fight alternate **Aether** and **Spyboys From Hell**. Each new forest run starts with the other song, and the playlist switches whenever a track ends. Pin [Aether](http://127.0.0.1:4182/?music=aether&loop=1) or [Spyboys From Hell](http://127.0.0.1:4182/?music=spyboys&loop=1) to loop one recording. The Ironworks loops **Midnight Ember Falls v2 (Remastered)** (about 126–129 BPM) until [the Clockwork Crown](http://127.0.0.1:4182/?wave=crown), where **Chalk Six** (about 104 BPM in half time) takes over for the boss fight. Music by jussisaurio. Spyboys From Hell was remixed from an original demo using Suno. The beat maps follow the recordings and the game can also run muted.

No reuse license is granted here for the code, artwork, or recordings.
