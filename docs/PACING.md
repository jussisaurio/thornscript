# Campaign pacing audit

## After the changes

The quiet openings keep combat live. Clearing the foreground brings the next group in early. The timings below are the first lost heart without input, in seconds, using Aether for the forest. A slower clock buys room for discovery. The actual opportunity can be shorter, especially with temporary items and weather.

| Wave | Before | Now | What to watch for |
| --- | ---: | ---: | --- |
| 1–2 | 9.58 / 15.13 | 11.82 / 15.20 | The trip has the stage to itself. Comebacks start with Old Timber after the guard. |
| 3–4 | 10.42 / 7.30 | 13.48 / 10.17 | A slow cluster, then a single long orb flight. |
| 5 | 5.93 | 9.83 | The charge warning starts at 2.72. The ward stays in the collision path. |
| 6 | 5.82 | 13.83 | Arcs over an exposed imp precede the ward and caster. Natural rain still expires after eight seconds. |
| 7–9 | 6.93 / 7.92 / 9.53 | 14.75 / 15.78 / 17.03 | Embers drift toward wood, the healer restores an injured ally, and the snail has a solo entrance. |
| 12 | 4.57 | 17.27 | The mole follows a scent for 13 seconds. Feeding it can undermine the guard on arrival. |
| 13–14 | 7.80 / 6.30 | 16.35 / 18.07 | The flock shares a bell. The ghost answers the flute before another instrument is needed. |
| 15 | 6.30 | 18.18 | The Elder fights alone until the first eclipse ends. The first eclipse now lasts 11 seconds. |
| 16–17 | 4.62 / 6.28 | 10.10 / 17.23 | Scrap travels on the belt. A steam leak grounds one drone without consuming the valve or awarding combo credit. |

Waves 10, 11 and 18 retain their mixed openings. The 30 WPM profile now clears all six samples in waves 1–6. Its limited vocabulary still struggles later, particularly with instruments. The 45 WPM profile still loses to the Elder in all six trials. It has no bell commands. Try those stretches with people before tuning them from these profiles alone.

## Original audit and baseline

The table below records the previous layout and the initial proposals. The current simulator reports the revised encounters.

## How to read the numbers

Run `node scripts/pacing.js`. The opening clock is one unattended run per wave at 60 Hz. It starts when combat goes live and stops at the first lost heart. A late cue leaves less time than the full clock. The clears column counts wins in six separate 90-second trials per profile, ordered **30 / 45 / 60 / 90 WPM**. Each trial starts with five hearts. Profiles vary in vocabulary, decision delay and typo rate. They simulate run perks and don't answer heckles. These are diagnostic examples. They cannot measure discovery or predict human win rates.

For a rough first attempt at 45 WPM, allow 1.25 seconds to decide plus 12/45 seconds per character including spaces and Enter. Repeat that allowance for each command. A player still figuring out the vocabulary may need much longer.

| Wave | First hit (s) | Clears | What the player can learn and what to change |
| --- | ---: | --- | --- |
| 1 Whisperwood | 9.58 | 6/6/6/6 | Two staggered imps give two chances to use scenery. Keep the stumble joke. The comeback hint now waits until wave 2. |
| 2 Blue Gate | 15.13 | 6/6/6/6 | The silent guard owns the first encounter. Only its defeat brings in unshielded Old Timber. The clock here measures the guard alone. Keep both solutions optional. |
| 3 Cinder Glade | 10.42 | 6/6/6/6 | The tight pack makes the barrel explosion easy to see. Give another obvious cluster later for anyone who used single attacks. |
| 4 Echo Crossing | 7.30 | 6/6/6/6 | A single caster launches at 1.20. Plenty of time to reflect. A comeback can cancel the orb, so check whether players notice the projectile before its next appearance. |
| 5 Briar Crossroads | 5.93 | 4/6/6/6 | Rush cue at 2.72 leaves 3.21 seconds. Even a known `reverse` takes about 3.38. Give the first charger a conspicuous 5.25-second windup and bring the ward into view behind it during the windup. Let the collision demonstrate the payoff. |
| 6 Stormbridge | 5.82 | 0/6/6/6 | Rain offers lightning while wards block it and an orb launches at 0.70. Start with one exposed wet target. Bring in the grounded ward and caster after the first discharge or kill. |
| 7 Ember Hollow | 6.93 | 0/5/6/6 | Removing loose fire makes the moth a useful source. Delay the rush until the player has a chance to steal fire and use it. |
| 8 Mooncap Grove | 7.92 | 0/6/6/6 | The guard makes targeting the healer interesting. Show a seed falling on its first heal so harvesting has a visible cue. |
| 9 Glass Trail | 9.53 | 0/6/6/6 | Good solo opening. Let the shell break trigger the moth entrance so the crystal appears before attention shifts. |
| 10 Tangled Vale | 6.80 | 0/4/6/6 | First combined moth and healer exercise. Keep it, but let the first stolen resource land before the healer acts. |
| 11 Thunderfen | 6.30 | 0/5/6/6 | Good place to mix familiar threats. Retain the pressure here and give players a quiet landing in 12. |
| 12 Hollow Below | 4.57 | 0/6/6/6 | Pocket, berry, bell, charging mole and ward compete. `take berry` then `feed mole` takes 8.10 seconds. Start with a lone sniffing mole for about ten seconds. Bring in the guard for the friendly mole to undermine. Save the bell for 13. |
| 13 Bells Above the Clouds | 7.80 | 0/6/6/6 | Let the first griffin circle while the player takes the bell. Send the second in to reward waiting for both. The 45 WPM profile clears 12 and 13 without knowing either feeding or bell commands. |
| 14 Last Recital | 6.30 | 0/6/6/6 | A ghost, a flute and swapping instruments make sense after the bell. Give the ghost a visible reaction to taking the flute before asking for a performance. |
| 15 Thorn Throne | 6.30 | 0/0/2/6 | Biggest spike. Keep the long fight. Show the exposed heart alone after the first ward breaks, then layer eclipses and adds into subsequent cycles. Taking and ringing a fresh bell costs about 7.83 seconds against 8- and 6-second windows. Make carrying one in rewarding. |
| 16 Assembly Line | 4.62 | 0/6/6/6 | A new prop set, belt, boxer and drone arrive together. `reverse belt` alone takes 4.72 seconds. Start with scrap riding the belt toward a lone boxer. Let the drone fly over the next reversal to demonstrate immunity. |
| 17 Iron Choir | 6.28 | 0/6/6/6 | Steam and piston are both new. Vent once automatically under a drone to show the drop. Leave the press to the player, then let them reproduce both steps. |
| 18 Clockwork Crown | 4.50 | 0/2/6/6 | Combining both machines is earned only if 16 and 17 gave room to practice. Keep the boss intact and retest after those changes. |

## Ironworks expansion

The table above records the earlier campaign. The Crown is now wave 30. Waves 18–20 isolate the crane, fan and coil. Wave 21 combines the crane and press with a second route through the fan. See [world design](WORLDS.md) for the intended discoveries.

### Second half of the Ironworks

The intended curve is a breather after Sorting, a series of low-pressure experiments, then three increasingly demanding encounters. The opening time below is the first hit in a passive run. The two right columns count clears in six seeded trials per profile using `node scripts/pacing.js`. Each trial starts the room with full hearts. The bots know how to cut the shield cable and shut down the printer, so the numbers cannot measure whether a human notices the printer.

| Room | First hit (s) | 45 WPM | 60 WPM |
| --- | ---: | ---: | ---: |
| 22 Manifold | 18.30 | 6 | 6 |
| 23 Last Fuse | 11.52 | 6 | 6 |
| 24 Boneyard | 18.90 | 6 | 6 |
| 25 Pirate Radio | 19.02 | 6 | 6 |
| 26 Replicator | 21.15 | 6 | 6 |
| 27 Loading Dock | 18.42 | 6 | 6 |
| 28 Freight Elevator | 6.28 | 6 | 6 |
| 29 Night Shift | 6.28 | 3 | 6 |
| 30 Clockwork Crown | 6.32 | 0 | 6 |

Watch the first empty floor in 26. Does the player look up at the scanner or assume the wave is stuck? In 27, see whether they follow the rail before repeating the shutdown spell. On the elevator, watch for casts aimed at the previous floor. If players consistently miss the swap, adjust the arrival cue before slowing the monsters.

## Next playtest

Record the first attempt at each featured action, whether it resolved before damage, and whether the player repeated it later without a hint. In particular, watch whether players who clear 12 can use the pocket in 13 and whether players who clear 17 can put a drone under the press in 21. Change one opening at a time so those observations have a clear cause.
