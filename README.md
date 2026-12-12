# Thornscript

A real-time typing game about a wizard, a dancing forest, and the many things you can do with a rock.

![A wizard raises a musical staff as two imps approach in the Whisperwood](docs/gameplay.jpg)

## Play locally

Use a desktop browser and a keyboard. From the project root, start a static server with Python 3.

```sh
python3 -m http.server 4182 --bind 127.0.0.1
```

Open [Thornscript](http://127.0.0.1:4182/), press **Enter**, and start typing as the wizard runs in. The game has no build step or runtime dependencies.

Try `throw rock`. If a shield is in the way, try `throw rock at shield`. The words you can use change as things catch fire, grow, freeze, break, or fly back at you. Watch the scene for opportunities. You can cast at any time and the game fits impacts to the music.

| Key           | Action                                       |
| ------------- | -------------------------------------------- |
| Enter         | Start or cast a spell                        |
| Shift + Enter | Spend a clean streak on an attack            |
| ?             | Pause and get a clue about the current scene |
| Tab           | Open the spellbook and combo journal         |
| Esc           | Pause or resume                              |

Four, eight, and twelve clean casts earn +2, +5, and +8 damage respectively. An autocorrected typo breaks the streak. WPM tracks your speed over the last 15 seconds of play.

## Beyond the forest

Start at [The Hollow Below](http://127.0.0.1:4182/?wave=8) or practice [The Thorn Throne](http://127.0.0.1:4182/?wave=11). Press Play to start immediately in the selected scene with five hearts.

Take one object with you. Picking up another swaps them, and `drop` puts it down. Try feeding a hungry creature or playing along with a musician. The spellbook adds creature notes as you explore.

The Thorn Elder restores its ward twice. Watch the countdown and listen for a chance to interrupt the eclipse.

## Development

Use Node.js 22 for the tests and simulator. No package install is needed.

```sh
node --test
node scripts/balance.js --wave=3 --replay="rain,volt" --guard
```

The [balance simulator](docs/BALANCE.md) also searches for short, repeatable strategies across all eleven waves. It runs the browser's combat code with a simulated typing clock.

| Files                                                                       | What to change                                        |
| --------------------------------------------------------------------------- | ----------------------------------------------------- |
| [src/spells.js](src/spells.js) and [src/vocabulary.js](src/vocabulary.js)   | Spell rules, aliases, targeting and typo repair       |
| [src/campaign.js](src/campaign.js) and [src/encounter.js](src/encounter.js) | Waves, enemy behavior and weather                     |
| [src/rhythm.js](src/rhythm.js) and [src/hits.js](src/hits.js)               | Beat maps, impact timing and juggling                 |
| [src/game.js](src/game.js)                                                  | Input, casting, combat and rendering                  |
| [index.html](index.html)                                                    | Script load order shared by the browser and simulator |

On macOS, `node scripts/vocabulary.js` can suggest related words using Swift and Apple's English word embeddings. Review suggestions before adding them to the vocabulary. This tool is optional.

## Art and music

The illustrations and sprite sheets were created for Thornscript with AI assistance. The soundtrack features **Spyboys From Hell** in the forest and **Asteroid** (135 BPM) for the Thorn Elder. Both tracks are remixes of original demos by jussisaurio, produced with Suno. The beat maps follow the recordings and the game can also run muted.

No reuse license is granted here for the code, artwork, or recordings.
