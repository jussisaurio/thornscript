# What’s the deal with this world?

A world changes where power comes from. A player who understands what wet metal does should still have to look around to figure out how to get it wet. Each encounter’s `why` in [campaign.js](../src/campaign.js) gives the smaller question for that room.

## Whisperwood · What can I borrow?

The forest grows your vocabulary. A moth carries fire, a healer sheds spores, a shell hides a crystal. Spending a creature too soon can cost you a better move. The first encounters give an object or creature space to show its behavior before the next threat arrives.

The sky is a shared resource. Each clearing has one storm, including any rain already falling when you arrive. Lightning spends it immediately. Waiting lets it wet newcomers. In the Tangled Vale, drifting leaves show which way fire travels. Stealing the moth’s flame and casting it downwind can reach the healer too. Rain grounds the moth and cuts the tailwind until the sky clears.

Water changes the job of a spell. A soaked target takes one point of fire damage, but the steam interrupts a charge. Oil repels water and still ignites. Rain gives living vines three extra seconds, whether the storm or the seeds came first. Scattered ash slows dry foes for six seconds or sticks wet ones in place for three. Steam can set up the same trick indoors.

Cinder Glade puts three imps in one splash. Pouring coats enemies within 240 units of the target and adds three damage when the oil catches fire. Lighting the barrel itself starts a six-beat fuse. Its stationary blast reaches 330 units. A throw, push or manual blast spends the barrel before the timer runs out. The same markings and timing carry over to factory drums.

## Ironworks · What can I operate?

Look past the fighting line. A moving part in the scenery can change where enemies stand, whether they can fly, or who gets hit. Each control works once per room. The conveyor and gears share a drive. There’s no sky. A vent wets the machines in reach at that moment, so timing matters.

| Room | What to notice | What to try later |
| --- | --- | --- |
| 16 · Conveyor Hall | Scrap rides the belt. The drone flies above it. | Move a charging boxer away or lock it in place. |
| 17 · Iron Choir | A leak brings the drone down without spending the valve. | Recreate the landing under the press. |
| 18 · Salvage Crane | Loose bolts jump up and fall. A lone boxer approaches slowly. | Save the magnet for two targets. |
| 19 · Wind Tunnel | Ribbons point the way an orb travels. | Reverse the fan before the next shot. Boxers keep walking. |
| 20 · Switchyard | Steam arcs toward a coil and wets a drone. | Spend the coil on wet metal, then use the valve and a battery on the next pair. |
| 21 · Sorting Floor | A boxer and a drone approach at different heights. | Pull both under the press or leave the drone up and turn its shot around. |
| 22 · The Manifold | The valve and ram share a pressure gauge. | Seal the valve for a wider double-strength stroke, or vent it for time. |
| 23 · The Last Fuse | Two cables meet at one fuse. | Send the shot back or arm the press for the heavier target. The other branch goes dark. |
| 24 · The Boneyard | A bare floor gains a loose gear when the scout falls. | Throw the wreckage or weld it into a ward. |
| 25 · Pirate Radio | A transmitter and a boxer pulse together. | Change sides once. Three lights count the ally’s remaining shots. |
| 26 · The Replicator | A scanner builds another boxer even when the floor is clear. | Cut the shield cable or knock it out with scrap, then break the hatch. Finish the survivors. |
| 27 · The Loading Dock | The crane rail ends at the printer. | A loaded crane destroys the hatch. An empty crane leaves the direct solution open. |
| 28 · The Freight Elevator | Floor lamps advance as tools slide out of reach. | Retain cargo through three stops. The final fuse feeds the magnet or fan. |
| 29 · The Night Shift | The radio, press and printer share the room. | Stop production early or let it supply wreckage and recruits first. |
| 30 · Clockwork Crown | The rotor moves with his feet. The dynamo lights before a shot. | Trap the drive under the press and short the wet winding. Use the resulting scrap against the chassis. |

Leave the opening demonstration free. Hold back the next group while the player studies the first one. Release it early when the player solves the encounter. A valid improvised solution always counts. The printer is the first persistent objective. It can produce one boxer every 16 beats, up to three live hostiles. Printed replacements yield no kill credit. Once production stops, the remaining machines still matter.

The first six rooms teach single actions and positioning. Rooms 22–25 ask what a resource could become. Rooms 26–27 ask where a threat comes from. The elevator tests recall one floor at a time before Night Shift puts those decisions on the same clock. Keep each room’s `why` beside its controls and enemy pack in [campaign.js](../src/campaign.js).

## Reading the factory

Arrows travel toward the receiving machine. A raised contact interrupts the path. Closing the valve bridges the gap, fills the gauge and widens the press. The same contact shows an unused fuse branch, a dry coil, a severed printer feed or a disabled royal system. Shape and direction carry the information even with motion reduced.

The King’s 32 health includes two protected eight-point segments. The rotor controls movement and the dynamo fires shots. Disabling either exposes its segment and drops scrap. If the press misses, remove the ward and jam the rotor directly. If the valve and coil are spent, opening the onboard coolant supply and sparking the winding still works. Never require a consumable for the last solution.

Keep decorative motion behind the working line. Reserve moving floor arrows for a usable or running drive. Each installed control carries a lit diamond while available and a dark socket with a dash once spent. The HUD counts ready controls without naming them. Typing a matching phrase frames the control or prop in brackets. Charging boxers draw in front of other machines, with directional chevrons so the player can still read the warning without color.

## Ironworks backing band

Inspection lamps nod on the beat. Spring gauges answer on the offbeat, with a third gauge joining when Chalk Six starts at the Crown. The band dims during opening demonstrations, leaving the working machine in focus.

## Later worlds · Which rule wins?

Future experiments, still unbuilt. In an overgrown mill, let vines jam a working conveyor. Burning them restores motion and spends the flame. In a roofless foundry, let a crosswind carry a steam plume onto a second belt. Show each old behavior alone before asking the player to predict their intersection. Watch whether they can explain the result from what moved on screen.
