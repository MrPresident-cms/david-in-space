# Steering table: old -> new (`hold_fixed.c`)
24 December 2026. Calculated. Same wheels, same start times. `old=1` gives the published numbers to the kilometre.

## The fault (TRUE)
`hold.c` measured the mean shade of a ring by dice at 49 fixed angles, 3.75° apart. The shadow band of one other ring is often far narrower. A band on a measuring angle counted for the whole step, the others were missed. So the flight plan was partly wrong and the steering had to repair the plan. **Repair:** an exact sum without dice in 180 steps of 1° (`meanlit` in the code).

## Which number is right, 10,700 or 630 km? Both, for different plans
| 5 days dead, 40 wheels, largest, km | Radial | Along |
|---|---|---|
| Published | 7,108 | 10,677 |
| Shade repaired, same rules | 3,421 | 7,631 |
| + dead strips keep the planned sideways push | 1,049 | 479 |
| Repaired, plan without sideways push (`nat=1`) | 881 | 218 |
| Department 5, own program, plan without sideways push | 630 | 134 |

1. About 3,000 km came from the bad shade.
2. About 7,000 km come from the sideways push: the plan needs up to 0.33 of the light for it, and the program dropped it when the steering died.
3. "Largest" counts the whole flight. When the steering comes back after 5 days the wheel is only 4,131 km along. It goes on to 7,631 while it slows down.

All five are kind failures: the wheel keeps facing the Sun with the right push. **A wheel that is really stuck** (random strips, axis no longer turned, `swarm.c`, 30 wheels) is up to 10,100 km off after 5 days and 35,700 after 10.

## New table for swarm.tex (largest distance from the plan, km)
| Case | Wheels | Laps | Radial old -> new | Along old -> new |
|---|---|---|---|---|
| Steered | 300 | 4 | 2,879 -> **516** | 1,372 -> **176** |
| 5,000 rings | 100 | 4 | 1,434 -> **344** | 393 -> **117** |
| Others off by 2,900 km | 100 | 2 | 1,456 -> 435 | 810 -> 152 |
| Heat push in the plan | 60 | 2 | 1,748 -> 400 | 335 -> 72 |
| 5% stronger | 60 | 2 | 2,798 -> 534 | 2,112 -> 80 |
| 10% stronger | 60 | 2 | 16,900 -> 3,522 | 21,100 -> 2,206 |
| forgotten | 60 | 2 | 1.5 M -> 1.4 M | 5.8 M -> 5.6 M |
| Dead 5 days | 40 | 2 | 7,108 -> 3,421 | 10,677 -> 7,631 |
| Dead 10 days | 40 | 2 | 38,800 -> 29,104 | 35,800 -> 26,017 |
| with 5,000 rings | 40 | 2 | 9,740 -> 10,988 | 13,600 -> 14,484 |
| Dead 20 days | 40 | 2 | 580,000 -> 655,000 | 2.3 M -> 2.5 M |
| No steering | 48 | 2 | 2.2 M -> 2.2 M | 8.8 M -> 8.7 M |

Steered, 300 wheels: median 245 km (was 591), 95% below 396 (was 1,281), across at most 115 (was 226), limit reached 0.0% of the time (was 0.2%). Light left for power 25% (was 24%).
Changed ovals: up to 46,000 km from the ellipse (was 50,000), with heat 70,000 (was 73,000). Free room between ovals 133,800 km without and with heat (was 131,000 and 130,000).
With 200 wheels: dead 5 days 4,533 / 8,328, dead 10 days 31,263 / 28,552.
Plan without sideways push, steered, 100 wheels, 4 laps: 961 km (10,000 rings), 288 km (5,000 rings).

**Advice:** use the plan without sideways push for 5,000 rings. A short stop of the steering then costs 1,124 km after 5 days and 3,387 after 10 (100 wheels, strips frozen in place).
**Not rerun:** `three.c` (three jobs table) has the same fault in line 77. `heat/hold_heat.c` was not checked.
