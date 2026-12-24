# Can one set of blinds hold the place, turn the axis and cool the film?
24 December 2026. C = calculated here, G = guess. Model only, nothing built, no expert check.

## Verdict
- **5,000 rings: yes, in this model, with room to spare** (C). 60 wheels, 3 laps, none lost, at most 1,946 km and 0.7° off. It also holds with sensor errors and late strips.
- **10,000 rings: only just** (C). None of 60 lost, but up to 7,453 km and 15.6° off. With errors 1 of 40 is lost. The smallest repair is **less spin, not more**: 1.5 turns per lap instead of 2. Then none is lost with errors either, but the margin stays thin.
- **Cooling is not the problem.** It is needed near the Sun, where light is plenty. Path and axis compete at the dark far point.
- **It needs a new flight plan.** With the paper's plan 13 of 20 wheels are lost, with the first new plan of `hold3` (.65, -.3) 15 of 20 (10,000 rings, all three jobs).

## An error in our own steering program (C)
*(Later the same day: paper, website and `../steering/hold.c` were corrected with this repair and a new flight plan.)*
`hold/hold2.c` gave the full wanted push in total darkness (light came out as 1e-16 and the limiter did not act). **The steering table of the paper is not valid**, also not `heat/hold_heat.c`. With one repair (`hold2_fixed.c`) my separate program agrees with it: median 2,040 and 2,025 km. 5,000 rings with the old plan, 100 wheels, 2 laps: 2,759 km with the error, **4.7 million km without it**.

## Model (`three.c`)
Rigid spinning disc, 12 sectors x 2 belts, each half with radial, half with round hinges: 48 groups. Film 90%, gaps 10%. A strip has cells on one side and a mirror (90%) on the other: cells to the Sun, edge-on, or mirror at a tilt. Every 30 minutes the best mix gives push (3), turning moment (2), steady spin (1), then most power. Shade of all rings and five planets as in hold2. Heat limit, strict: the share from the 200 °C table of `heat/` stands edge-on and does nothing else.
Rules: wanted push = share of the light that is there; moment missed in the dark is repaid within a day; strips in shadow wait in the position they need next. Plan: 0.5 x (1 - 0.2 cos f) for 10,000 rings, 0.6 for 5,000 (of the push on black film; 1.7 is the most).

## Known limits, full Sun, no shade (C). Unit: push on a black disc, moment = push x radius
| | Hand | Program |
|---|---|---|
| Most push outward, 0.9 x 1.9 | 1.710 | 1.710 |
| Most push sideways, fixed hinges | 0.397 | 0.389 |
| Most turning moment, 1.71 x 2/(3 pi) | 0.363 | 0.351 |
| Cells working when push 1.0 is wanted | 0.789 | 0.788 |
| 300 random mixing problems against a linear program (46 solvable) | | miss at most 0.001, power within 0.001 on average |
Moment needed: 0.039 at every distance, 11% of the most. So below 11% light the axis cannot be turned. Steep rings have about 10% for 20 days: this is the squeeze. Axis alone, ring 9,950: 5.9° here, 10.6° in the net program.

## Results, all three jobs, strict heat limit (C). Largest error of all wheels
| Case | Wheels, laps | Lost | Radial, km | Along, km | Axis | Light | Left for power |
|---|---|---|---|---|---|---|---|
| **5,000 rings** | 60, 3 | 0 | 1,946 | 342 | 0.7° | 64% | **31%** |
| 10,000, spin 2 | 60, 3 | 0 | 7,453 | 6,106 | 15.6° | 44% | 12.5% |
| 10,000, spin 1.5 | 60, 3 | 0 | 4,356 | 2,879 | 9.9° | 44% | 13.5% |
| 5,000, with errors | 40, 2 | 0 | 611 | 151 | 3.6° | 64% | 27% |
| 10,000, spin 2, with errors | 40, 2 | **1** | lost | lost | lost | 43% | 9.7% |
| 10,000, spin 1.5, with errors | 40, 2 | 0 | 10,305 | 9,140 | 5.9° | 44% | 11.5% |

Errors (G): 10 km, 0.1 m/s, 1°, 6 hours late, strips 5% uneven and 30 minutes late to the light. Next wheel on the same ring: 12,500 km. Power: share of full sunlight on working cells. Half the film gives about the same power: roughly 27% of all sunlight on cells with 5,000 rings, 24% with 10,000 (G).

**How often not met** (miss over 10%): push 24% of the time with 5,000 rings, longest 0.8 days; 37% and 3.9 days with 10,000. Moment 55%, 5.2 days; 71%, 63 days. Mostly dark hours, repaid later. That is why the error of the wheel counts, not the moment.

| Ring, 4 starts, 3 laps: radial / axis | Flat | Middle | Steep | Steepest |
|---|---|---|---|---|
| 5,000: no. 400, 2,500, 4,750, 4,975 | 779 km / 0.3° | 474 / 0.4° | 400 / 0.4° | 694 / 0.4° |
| 10,000: no. 800, 5,000, 9,500, 9,950 | 446 km / 1.1° | 707 / 3.6° | **6,921 / 12.9°** | 653 / 6.6° |
| 10,000, spin 1.5 | 443 km / 0.8° | 645 / 1.4° | 553 / 2.9° | 568 / 2.7° |

## Repairs tried, 10,000 rings, spin 2, 20 wheels, 2 laps (C). Base: 7,320 km, 15.2°
Spin 1.5: 3,538 km, 9.7°. Spin 3: 11,137 km, 32.7°. Rim of mirrors 15%: no gain. Strips that tilt every way: no gain. Separate mirror strips, 30% of the film: 12 of 20 lost; 50%: 16,098 km. Black cells kept at 200 °C (open up to 68%): 2 of 20 lost. Without heat limit: 7,392 km, so cooling costs only power (14.1% to 12.7%).
**5,000 rings:** black cells at 200 °C 1,212 km. Cells with mirror behind (red light mirrored) 1,210 km. **Clear cells with separate mirror strips are bad:** 30% mirrors lose 2 of 20, 60% hold (3,072 km) but power falls to 21%. So the strip should carry its mirror on its back; it then cannot let red light through.
**Net of cables with spin 1.5** (`netreal`, unchanged): holds. Ring 9,950: 4.6° instead of 10.1°, 984 MPa, but width down to 0.76. At spin 1 it folds. 5,000 rings, spin 2: at most 1.5°, 111 MPa.
**Mirrors warm the others:** at 30% mirrors the hottest film goes from 200 to 207 °C with 10,000 rings; no change with 5,000.

## Not shown
Rigid disc here, net alone elsewhere, never both together. Other wheels follow old ellipses. Room between the new ovals: 179,000 km for 5,000 rings (plan 0.6, calculated later by the lead); not calculated for 10,000 with this plan. Heat glow push left out. The strips must sense their own light; without the waiting rule a delay of 10 to 30 minutes loses wheels. Time step 10 instead of 30 minutes: same result. Few wheels, 3 laps.

Run: `./run_all.sh` (1 hour), `./run_net.sh`, `./run_steer5000.sh`, `python3 -B heatmix.py`. Results: main, rings, jobs, repairs, extra, limits, heatmix, net_more, net_spin, steer5000 (.txt).
