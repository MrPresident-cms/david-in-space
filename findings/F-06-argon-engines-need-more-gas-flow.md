# F-06. Argon engines need more gas flow

**Label:** Known, new numbers  
**State:** calculated, not tested, not reviewed  
**You need:** a real space lab  
**Program:** [code/simlab.js](../code/simlab.js)

## Question
Can the well-known Hall engines run on cheap argon in place of xenon?

## Earlier work
NASA and others have run such engines on argon and measured the results. That argon needs more flow is known too, and SpaceX already flies argon engines on its Starlink satellites. So we add only numbers for our own engine. We saw only the titles of the pages from Southampton and TechCrunch. The model was matched to the papers from Georgia Tech and NASA.

## Result
With the first settings only 6% of our runs were efficient enough. With 2.4 times the gas flow and 220 V, 94% passed. With 2.1 times the cooling area as well, 91% were efficient and cool enough at the same time. The largest unknown is not the gas. It is the other losses in the engine.

## Method
We matched a model to published tests first. Then we ran it a million times with random losses.

## Limits
At 220 V an argon atom with one charge can leave with 32.6 km/s at most. The trip needs 24.5 km/s, counted over all the gas. So there is little room for other losses. Nobody has published how fast argon wears the walls of such an engine. We use a guess for it.

## What would prove it wrong
One engine test at the new flow that stays below 50% efficiency.

## Sources
- [Georgia Tech, a small Hall engine with several gases, 2026](https://hpepl.ae.gatech.edu/sites/default/files/Journal_Articles/2026-jep-lpht_prop-v5-moskovitz.pdf)
- [NASA, heat of a 12.5 kW Hall engine, model and test](https://ntrs.nasa.gov/api/citations/20170003031/downloads/20170003031.pdf)
- [University of Southampton, other gases in Hall engines (title seen, not opened)](https://eprints.soton.ac.uk/511687/)
- [TechCrunch, new Starlink engines, 2023 (title seen, not opened)](https://techcrunch.com/2023/03/03/spacexs-acquisition-of-swarm-is-paying-off-with-new-starlink-thrusters)
