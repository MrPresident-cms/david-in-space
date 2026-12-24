# One dead wheel: accident or chain reaction?
24 December 2026. Calculated with `swarm.c`. G = guess. Steering table old and new: `STEERING.md`.

**Verdict: a chain reaction is possible, but only if dead wheels stay for about two months.** Fetched within 30 days, they start none. With the rest position "north" a dead wheel touches nothing for **X = 45 days** if nobody reacts.

## What was flown
A whole ring at once (7,708 wheels), each steering itself, with the shadows of 5,000 rings, five planets, and dead wheels that drift, shade and touch. Same with the two nearest rings alive. A touch always kills the touched wheel (worst case).

**Spacing:** centres 62,500 km apart at the slow end, 91,400 at the fast end. Free gap 12,500 to 41,400 km. Next ring: 188,000 km or more.

## Results
Follow-on = wheels lost because of one dead wheel. Failures today (G): 45% strips stuck anywhere, 50% edge-on, 5% in pieces. "North" also has 5% in pieces.

| Fetched after, days | Today, first round | "North", first round | R of later rounds, today |
|---|---|---|---|
| 20 | 0.04 | 0.005 | 0.07 |
| **30** | **0.11** | **0.011** | **0.17** |
| 40 | 0.28 | 0.02 | 0.46 |
| 60 | 0.53 | 0.06 | **1.02** |
| 100 | 0.97 | 0.29 | 2.2 |

- **R passes 1 at about 59 days** (62 with "north"). Hits on other rings make fast pieces, so later rounds are worse.
- **25-year life** means 308 failures a year on each ring. Nobody fetches: 261 failures became 421 more on the ring and 173 hits on other rings in 295 days.
- **10 times worse, fetched after 30 days:** 2,087 failures, 226 follow-on, 7 hits on other rings. With "north" (no pieces here): 2,152 failures, **0** follow-on.
- **100 neighbours dead at once:** first touch after 50 days, with "north" after 117.
- **The disturbance dies out:** first neighbour 215 km off plan, second 140 as in quiet times (131). Extra steering under 1%. Shade alone killed no wheel.

## Why it misses its neighbour
The wrong push slides it behind or in front before the rims overlap. It comes back through the lane later. Earliest touch: day 8.

**A touch:** 20 to 170 m/s, mean 60 in the first month. No explosion: a few percent of the energy that would tear all the film. It tears (G). **Another ring:** 1 to 5 km/s, both wheels are shredded.

**Can it reach the next ring?** Yes, first after 26 days. 7% do by day 60.

## Rules tried
- **"North" (works):** without power, springs turn 45% of the film to 45°, mirror side out, pointing across the ring. 35% falls shut. The wheel drifts north. First touch in 400 wheels: day 48. With 10,000 rings: day 30.
- **Neighbours step aside, or an umbrella shape that keeps facing the Sun:** no gain.
- **Half the wheels, wide gaps:** follow-on by day 30 falls from 0.17 to 0.02 for stuck strips (50 wheels), but light is lost.
- **Everything open:** 120 days free on its own ring, but long shade on neighbours, and other rings after 32 days.

## Checks
- Touches with other rings: second program in Python, 30 wheels, **30 of 30 agree** (same day, same wheel).
- Flight without shade: Python and hand formula agree.
- R at 30 days: 0.11 from single wheels, 0.10 in the full ring.
- Half the time step: same. Film waves of 5,000 instead of 1,000 km: about a third more touches.

## Left out
- Pieces: only 8, all large. Real clouds have millions. That can lower 59 days.
- Tugs: who fetches 4,300 wheels a day is **open**.
- Do the springs work after 25 years? How do two wheels tangle?
- Heat push left out. R is good to about 20%.

## For a 15-year-old
A broken wheel slides past its neighbours like a car drifting out of its lane. If someone fetches it within a month, almost nothing else breaks. If nobody comes for two months, each broken wheel breaks more than one other, and it never stops.
