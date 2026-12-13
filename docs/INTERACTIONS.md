# Adding interactions

A new material, creature or machine should mostly be a set of declarations. The player, hint system and search simulator should agree about what is possible in the current scene.

[The executable example](../test/extensions.test.js) adds a resonator, amber and a hollow creature to a private simulator room. The search discovers a one-cast win. Throw the amber away first and the resonator loses its command and hint. Remove the hollow trait and the pulse deals one damage. Run it with `node --test test/extensions.test.js`.

## Author a room

1. Put new entries in `campaignContent` in [content.js](../src/content.js). During development pass the same object to `createSimulator({ content, stage })` to try it in isolation. Use distinct lowercase names and check vocabulary aliases for collisions.
2. Give a material a size, tags and a sprite. Reuse an existing sprite such as `stone`. Tags carry behavior. A portable, heavy object can be carried, thrown and used to crack a ward. Set `fragments` for a solid object that breaks into a different material.
3. Give the enemy a role and traits. For example, `['flying', 'caster', 'shorts']` creates a hovering caster that stops firing while wet. An unknown role uses the imp animation. A custom trait like `hollow` can participate in a reaction.
4. Declare a control with a position, command, optional aliases, clue pair and hit. The optional `requires` tag binds a second scene node. `hit.consumeSource` spends that node. The control itself is single use. Pulse controls share an overhead fixture.
5. Declare an elemental reaction. The first matching rule for that element wins. Optional trait and status conditions must both hold. A rule can add damage, clear a status and record a combo.
6. Place objects in `items`, creatures in `pack` and controls in `controls` in [campaign.js](../src/campaign.js). Include the room's design rationale in `why`.

## Runtime boundaries

The catalog indexes static rules once. Each SpellGraph owns the live node IDs and reverse tag index. Add and remove nodes through the graph so the derived recipe cache stays valid. Replace a node when changing its indexed tags. A cloned simulation state rebuilds its recipes against its own nodes.

Search enumerates legal commands. A simulated human has a limited vocabulary by design. New movement patterns, original art, boss phases or effects outside these primitives still need code. Keep those behaviors in the relevant gameplay or rendering module and exercise them through the same simulator.
