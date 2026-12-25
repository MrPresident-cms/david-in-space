# Can bringing the power home be groundbreaking? Five teams, one night (25 December 2026)
AI teams, no human expert has read this. Many inputs are published numbers, some are guesses or from memory; the result files say which.

**Short answer: no. We looked for something groundbreaking and did not find it. These are the results, also the failed ones.**

| Team | Question | Verdict | Main result |
|---|---|---|---|
| 1 | Send results instead of power? | slightly wow | A job belongs in space only if its machine is hungry and its result is light. Of 15 jobs only computing passes, near the Earth and not near the Sun, and only below about $250 per kg to orbit. |
| 2 | Use the crossing-free rule round the Earth? | **fails** | The Earth's flattening turns the closest points. After half a turn the linking number must flip, so the paths must cross: at 53 degrees after about 31 days. Only near 63.4 degrees it holds longer. Stacked planes do the job better and are known. |
| 3 | What are the hard limits? | slightly wow | One year of coal power warms the Earth more than the heat of the same space power in 1,000 years. This counts the heat only. With building it, space power is about as clean as panels. No single perfect step saves the long way from a wheel near the Sun: 0.09 of 100 becomes at most 0.43. |
| 4 | What do skeptics get right? | 6 right, 6 partly right, 0 wrong | Nobody should build it now, and it will not power homes. What survives: the open question of orbits, and a yardstick for looking at other stars. |
| 5 | Would we notice a ring round another star? | slightly wow | A ring makes a steady beat only if its blocks are at least about 6,000 to 10,000 km wide and we see it edge-on (0.8% chance at 0.565 au). 200 m wheels are far too small to flicker. The search program is ready, no real star has been searched yet. |

## Look first at
- `team1/calc.py`: the launch price below which a job pays
- `team2/weave_leo.c`: orbits round a flattened Earth
- `team3/fig_coal_year.png`
- `team4/court.json`: twelve objections in their strongest form, with answers
- `team5/ringhunt.py`: `python3 ringhunt.py selftest`, then `python3 ringhunt.py run --stars 3`. It was tested with invented stars only.

## What an expert should check
- the flip argument for orbits with different tilts (we only have simulations there)
- the share of heat in team 3, and all numbers marked as "from memory"
- the noise levels in team 5
