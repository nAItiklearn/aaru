# Game systems

## State and controls

A single campaign state owns the current objective, the letter decision, purchases, once-only rewards, best run and ending. Player movement and the simulation update separately from dialogue. Save on meaningful transitions and transactions. Never persist a midair position or a running countdown. Continue at a safe point in the current encounter. R returns there without charging money. New game requires confirmation when a save exists. The previous prototype's storage key is separate.

Play with WASD, Shift, Space and mouse or arrows. E handles the nearby action. Number keys interact with the bell and mirror puzzles. Show the ice control during its trial. J opens the journal, B opens the unlocked shop. Pause releases the mouse. Returning to the game restores input and clears held keys. Keep letter and ending choices explicit. Navigation should always expose the current destination and distance, especially off the trail.

## Marks

| Source | Marks | Restriction |
| --- | ---: | --- |
| Oru's advance | 8 | First meeting |
| Eddy coffer | 9 | Once, optional |
| Ferry | 14 | First rescue |
| Sell the confidence | 12 | Exclusive with preserving the letter |
| Bellwater arch | 18 | First crossing |
| Mill | 20 | First brake |
| Observatory | 24 | First alignment |
| Aqueduct | 28 | First thaw |

The guaranteed total is 112. The maximum is 133. The basic set costs 56. This lets a player who declines the bribe still buy every tool by the end of Saffron. No interest, recurring fees, randomized purchases or real money. A failed run spends nothing and repeated completions pay nothing. Leave room for the late game to spend surplus marks on optional comfort, travel or appearance.

| Stock | Cost | Effect |
| --- | ---: | --- |
| Reed boots | 8 | Faster sprint |
| Long wick | 12 | Extends the rescue timer |
| Survey glass | 16 | Hold to zoom |
| Sunset lens | 20 | Call golden hour |
| Pilot's chart | 32 | Revisit unlocked landmarks through the journal |

Purchases apply immediately and survive reload. Check balance and ownership at the point of sale. A chart cannot skip an encounter or transport someone in the middle of a trial. Record a first purchase achievement in the journal through its inventory.

## Technical boundaries

Worker meshes and player collision share a deterministic world. Dynamic bridge and stone geometry use matching walkable footprints. Use typed, testable rules for awards, saves, inventory, clues, braking, mirror math and ice pressure. Keep renderer and control handling out of those rules. Freeze time in overlays and clear transient state after a retry. No network requests for game assets. Keep test-only hooks out of the production build.
