# Crossings • encounter plan for Leave the Light On

[Screenplay](LEAVE-THE-LIGHT-ON.md) · [Research](STORY-RESEARCH.md) · [Shop prototype](shop-study.html)

A proposed replacement for the live story. Existing save data and gameplay are unchanged. The release question for the first playable slice is whether someone would go north with Linn if the marker disappeared.

## What could look like a skipped level today

Code review against 15674ee. No reported save was available. These are distinct paths, not a finding that the player used any one of them.

- In src/main.ts the mode switch sets explore. The gate check is then bypassed and all five chart destinations become available. Returning to the story resets to its checkpoint. Prove isolation by comparing the saved story before and after that round trip.
- The HUD uses biome(p.z) for the place, unlock(stage) for the act and stops[stage] for the objective. They can disagree. After the north arch, for example, a player is in Act II while physically still in Bellwater. Later, a player can be in Glassmere while reading an Act V objective.
- The first crossing completes at z below −42 and absolute x below 3. There is no record of boarding a bridge or witnessing the reveal. In the mill, mirrors and ice scenes progress is saved **before** the dialogue is dismissed. A reload at this point advances past the revelation. The current player can solve the mirror mechanism with two presses without examining a reflection.
- src/campaign.ts restores a stage number within bounds without testing the history behind it. It accepts stage 11 with an empty ending. Passing the current stage to advance from progress cannot tell whether an interaction belongs to an earlier scene. This is a validation gap, not proof of how any particular player advanced.

## What should unlock what

Track the current place and the current question separately. The map can show distant silhouettes, but a pin, collision coordinate, shop receipt, replay or region index never grants story progress. A crossing needs both the physical outcome and the story discovery. Hearing every line is optional. A player who recognises the answer early can act on it.

| Act | Physical outcome | Discovery the player makes | Visible passage and checkpoint | If the player gets stuck |
| --- | --- | --- | --- | --- |
| I | Tender docked, drawing returned or sold, bells rung | Turn the plate and compare it with the plot | The bridge unfolds. On the far bank save the decision about waiting for Oru and light the mill window. | The fork vibrates over the return pulley. Oru braces the wheel after two falls. |
| II | Lift level and both passengers aboard | Rub the missing entry and match its holes to the plate | Drive disengages. Wheel Daro onto the ramp, then open the mill cart road. | Show the predicted stop after one miss. Daro offers to call the brake after three. |
| III | Table reconstructed across all three mirrors | Inspect both sides of the joist and push the model through the rails | The survey beam melts the glass latch. Save at the speaking tube. | Trace the actual belt path. Let Linn or the wedge immobilise one mirror. |
| IV | Secure each sled runner and passenger through the four arches | Board the real kitchen, hear both households, inspect the pilot’s mark | The tow lamps light in sequence. Walk with Mira onto the cradle. | Each secured cleat remains a checkpoint. Allow toggle freeze and a longer hold. |
| V | Stop the ring and preview both routes | Answer the last knock and escort the child off | Cast off deliberately, save the selected chain once, then play its consequence and supper. | Rehearsal never spends a vote. Release the hook to reconsider. |

The screen may show the cost of either ending in advance. Only the player’s deliberate hook pull may commit that cost. After a crash following the pawl sound, replay the selected consequence. Keep the other ending available via a new story, never by buying a shortcut.

**Separate saves.** Leave aaru.sixth.1 untouched. Use a separate versioned story slot and retain a last-good snapshot. Store named outcomes in order, reject conflicting decisions and rebuild the available crossings from the longest valid sequence. Never award marks twice on replay. Record last visited landings separately. Fast travel requires an open route and a visited destination. Free travel belongs under a clearly labelled sightseeing option with a persistent “Tour • Story paused” indicator. Show no story objectives in that mode.

## Direction without giving the mystery away

| Where | Persistent question | First local hint | When leaving the area |
| --- | --- | --- | --- |
| Tender | Who’s in the sack? | Answer on the rail. | The line is slipping behind you. |
| Mill | Who’s still upstairs? | Watch the slippers above the platform. | The lit window is above the turning wheel. |
| Glass | What did Oru hear? | Stand where Linn drew the feet. | There’s a stair below the mirror floor. |
| Ice | Who’s on the rope? | Check the back runners. | Follow the line back to the last brass cleat. |
| Ring | Where should supper be next Thursday? | Try the other cup before you decide. | The tow hook is still loose. |

Measure distance along the navigable route to any useful clue, not straight-line distance to the final lever. Offer one directional hint after eight metres of sustained retreat. Suppress it during optional scenes, when following a custom pin or after the player dismisses it. A wrong turn is not a failure. A ledge, stair or alternate path can be part of a solution.

## Four short scenes on the road

**Between the bridge and the mill.** A gust turns Oru’s blanket into a sail. If walking together, hold one corner. If apart, see the blanket snag on the service lift and unhook it from your side. He folds it down to exactly the size of the stall counter.

**Between the mill and the glass.** A broken cart of windowpanes throws the mill upside down onto a white rock. Turn one pane to find the speaking tube entrance. The main path also reaches the front door. Either way, the player has seen how to look underneath a scene.

**Between the glass and the ice.** The quarry worker’s footprints climb a long switchback. Test a sled on the short channel below. At the landing the worker has left a pair of tiny mittens to dry. Leave one missing so the ending has something to return.

**Between the ice and the ring.** Let players walk the empty deck. Every bench holds the worn imprint of a different tool, school slate or lunch tin. Mira asks which side of the room Kit would like to wake up on. Look through either window to answer. No reward.

## How the counter changes

Open shop-study.html directly in a browser. It’s an offline study with a sample purse of 32 marks and no access to game state. Select an object to inspect its silhouette, practical effect and Oru’s memory of it. The stack of bent coins shows the purse and cannot be bought. In production keep the simple shapes legible at small sizes, add the actual item to Kit’s hand when inspected and let Escape return it to its compartment. Keep text for keyboard and screen reader users.

Before the vote the counter is on plot 40. During the trip the journal can place orders with Oru. After the vote the cupboard on land or the counter on deck keeps the same inventory. On the next visit show the missing striped awning before any price. No item is a mandatory story key.

**Economy.** Eight marks on first relief shift, fourteen for docking, eighteen for the crossing, twenty for the lift, twenty-four for the reconstruction, twenty-eight for safe passage. Total 112. The five items cost 88 combined. Selling Linn’s drawing changes how early the player can buy both boots and wick, never which ending is available. Borrowed gear returns automatically.

## Acceptance scenes for a future build

1. Start fresh, ignore Oru, pin Sunreturn and sprint along either bank. Check that there is no fast travel, no trigger behind the gate and no discovery just for approaching it.
2. Switch to sightseeing. Travel all five regions. Resume the campaign, then reload. Compare the stage, equipment, drawing, marks and journals byte for byte.
3. Walk through every scene without audio. Read the square, answer, wait for the latch. Intentionally depart before the second passenger rings. The catch must prevent abandonment.
4. Reload before each discovery and immediately after it. Missed conversations stay available in the journal. A player who has done the action should never have to grind it twice.
5. Try an out-of-order outcome, repeat an input, reload during the final choice, and replay the rescue after the ending. The resulting save must have exactly one ending and one set of rewards.
6. Buy nothing. Keep the drawing. Finish both branches in separate runs. Repeat after selling it, with and without apologising. Check Daro’s knot, Oru’s key, Linn’s signature, the road home, the shop and the final light.
7. Ask a first-time player to tell the story immediately after Glassmere. Write down their words. If they name only the buttons, revisit the scene before building the next region.
