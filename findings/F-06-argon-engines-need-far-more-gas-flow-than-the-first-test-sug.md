# F-06. Argon engines need far more gas flow than the first test suggests

**Label:** New use of known science  
**State:** calculated, not tested, not reviewed  
**You need:** a real space lab  
**Program:** [code/simlab.js](../code/simlab.js)

## Question
Can the well-known Hall engines run on cheap argon in place of xenon?

## Earlier work
NASA and others have run such engines on argon and measured the results. That argon works worse at low flow is known.

## Result
With the first settings only 6% of our runs were efficient enough. With 2.4 times the gas flow and 220 V, 94% passed. With 2.1 times the cooling area as well, 91% were efficient and cool enough at the same time. The largest unknown is not the gas. It is the other losses in the engine.

## Method
We matched a model to published tests first. Then we ran it a million times with random losses.

## Limits
At 220 V an argon atom with one charge can leave with 32.6 km/s at most. The trip needs 24.5 km/s, counted over all the gas. So there is little room for other losses. Nobody has published how fast argon wears the walls of such an engine. We use a guess for it.

## What would prove it wrong
One engine test at the new flow that stays below 50% efficiency.

## Sources
No source yet. A search for older work is a good first task.
