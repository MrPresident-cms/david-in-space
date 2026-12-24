# Heat: how hot do the wheels get, and what helps?
24 December 2026. C = calculated here, D = document read (link), T = title or summary only, H = from memory, G = guess. No expert check.

## Verdict
**The reviewer is half right.** With plain black cells the 10,000 rings are too hot: up to **297 °C** near the Sun, not 270 °C. It is not deadly for the idea. With a film that lets the unused red light through, and blinds that open a little near the Sun, no spot is above **200 °C**, at almost no cost in power. With **5,000 rings** the same film stays near 200 °C with closed blinds, with half the mass and 78% of the power. **That is our compromise.** Such a film on this scale does not exist.

## Method (C)
- `heat.c`: thin round discs at the real places of all rings (77.3 million wheels). A ray is followed to the first wheel it hits. The Sun is a disc, so shadows have soft edges.
- `heat.py`: 160 surfaces (10 groups of rings x 8 steps from near to far point x 2 faces). Rays give who sees whom. Then all heat is solved together. Both faces glow.
- Same light as the paper: 78.0%, 1.69 layers. Energy: what goes in leaves, to 6 digits.
- **Second program path:** up to 1.2 million single packets followed until they leave. Typical difference 1 to 2 K, worst 4 K. **Simple formula** (400 thin see-through shells): average 240 °C against 225 °C (all black, no power). Inner, middle, outer: 317, 236, 146 against 294, 221, 135.
- One black plate alone, facing the Sun: 205 °C at 0.479 au, 167 °C at 0.565, 126 °C at 0.689. So the other wheels add 61 to 114 K to a sunlit spot (black film).

## Temperature along the oval (C), 10,000 rings, 50,000 km, °C
Both faces glow with 0.9. Cells: 22.7% cold, 11.5% at 300 °C (two-junction, [Caltech](https://daedalus.caltech.edu/files/2018/10/Low-Intensity-High-Temperature-LIHT-Solar.pdf), D; the hot value is their estimate). Average over shade / in full sunlight.

| Rings | Black, no power: near point | far point | Black cells, power sent away: near | far |
|---|---|---|---|---|
| Flattest tenth | 254 / 292 | 213 / 267 | 232 / 267 | 192 / 241 |
| Middle | 292 / 311 | 161 / 230 | 270 / 287 | 142 / 204 |
| Steepest tenth | 318 / 320 | 118 / 197 | 295 / 297 | 100 / 171 |

- Average film: 232 °C without power, 210 °C with. Each step is an average over 1/8 of the way; the very nearest point is about 5 K hotter.
- If the power is used inside the sphere it becomes heat again: 317 °C. The power must leave.
- Thin film follows light in seconds (C). Passing shadows cool a spot by 66 to 84 K (full sunlight to none), many times a year. This tiredness was not studied.

## What helps (C). "Hottest" = a spot in full sunlight, cells working
| Design | Hottest | Light in the way | Power, share of the Sun | Mass, Mercury |
|---|---|---|---|---|
| 10,000 rings, black cells | 297 °C | 78% | 11.5% | 4.6% |
| same, dull metal back (0.3) | 355 °C | 78% | 9.7% | 4.6% |
| red mirrored, back black | 281 °C | 78% | 12.0% | 4.6% |
| red mirrored, back mirrors sunlight but glows | 240 °C | 78% | 13.3% | 4.6% |
| red goes through, ideal film (glow 0.9, 8% of red absorbed) | 229 °C | 78% | 13.5% | 4.6% |
| **cautious film** (glow 0.8, 15% of red absorbed) | 250 °C | 78% | 12.8% | 4.6% |
| **cautious film, blinds keep 200 °C** (14% open on average, up to 47%) | **200 °C** | 78%* | 12.9% | 4.6% |
| cautious film, blinds keep 150 °C (42% open, up to 69%) | 150 °C | 78%* | 11.4% | 4.6% |
| 7,500 rings, cautious film / blinds 200 °C | 226 / 200 °C | 69% | 12.0 / 11.9% | 3.5% |
| **5,000 rings, cautious film, no blinds** | **202 °C** | 55% | **10.0%** | **2.3%** |
| 5,000 rings, cautious film, blinds 150 °C (16% open, up to 43%) | 150 °C | 55%* | 9.3% | 2.3% |
| 5,000 rings, black cells | 249 °C | 55% | 9.0% | 2.3% |
| 1,200 rings, black cells / ideal clear film | 200 / 138 °C | 18% | 3.1 / 3.6% | 0.6% |

- "Red" = light beyond 0.87 micron, 36% of sunlight; these cells cannot use it. *Wheels in the way; open blinds and red light pass through.
- Opening blinds costs little: the light goes on to cooler wheels behind. Open blinds are simple holes in this model.
- If the cells stop, the hottest film is 8 to 21 K hotter (5,000 rings, cautious: 223 °C; if all power stays inside: 236 °C).
- Glow 0.5 instead of 0.9 (clear film): +54 to 58 K. **Glow of both faces is the most important number.** Aluminised polyimide has at least 0.40 at 8 microns, 0.64 at 25, 0.81 at 127 ([Sheldahl](https://www.jbc-tech.com/media/y2zpfrx0/sheldahl-red-book.pdf), D). So 0.8 on both faces costs mass or needs a new coating.
- **The power is before steering.** The steering team keeps 0.26 of full light for power out of 0.44 on average, about 60%. So 12.9% may become about 8% (G). Cooling and steering use the same blinds; not run together.

**Farther out does not save us.** Outside the Earth (1.05 to 1.37 au) black cells reach only 108 °C, the ideal clear film 59 °C. Price: 21% of Mercury, 4.5 times more. And the Earth sits in the oven: 370 to 630 W/m² of heat glow, more than the 239 it takes from the Sun. At 2.6 au (one Mercury of film) still 70 to 120 W/m². At 10 au still 4 to 7 W/m², 1 to 2 °C, for 16 Mercuries.

## Does the heat glow push the wheels? Yes, strongly (C)
- **Correction, 24 December:** the steering numbers in this section came from a program that gave a push in total darkness. With the repaired program (`../steering/hold.c`): heat in the plan: at most 1,748 km off. Plan wrong by 5%: 2,798 km. Wrong by 10%: 21,100 km. Heat forgotten: the wheels are **lost** (millions of km), not "none lost" as written below.

- 10,000 rings, black cells: push outward is **35% of full sunlight push on average**, from -6% at the near point of steep rings to **+51% at the far point**. There it is up to **4 times the push of the sunlight** (13%). On half of the film heat pushes more than light. With the red-through film about half as much: 19%.
- Reason: the glow of the whole sphere comes mostly from the inside. It is not the own glow; with equal faces that cancels. Faces that differ by 0.1 add 2 to 3%.
- Sunlight alone could not cancel it at the far point. **It need not:** it is steady, smooth, and helps. Light pushes near the Sun, heat pushes far away; together they are more even. Without steering the oval turns 2.3 to 3.2 times less per lap.
- Tested with a copy of the old steering program (removed, see the correction above, 60 wheels, 2 laps, real shade, planets): heat in the flight plan: at most **1,570 km** off, as before (1,540). Heat forgotten in the plan: at most **10,300 km** off, none lost, but light left for power falls from 0.26 to 0.13. Sideways push: at most 3%, 1/8 of the light there.
- The changed ovals (light and heat in the plan) still never meet: 0 of all 50 million pairs unlinked, **118,900 km** free between wheels, instead of 134,000 for the pure ovals (400 sampled rings, the rest interpolated).
- Not tested: turning of the axis by uneven heat (should be small if both faces glow equally, G).

## What do materials survive?
- **Cells:** BepiColombo cells: 190 to 205 °C under 10 suns, thousands of hours, about 3% loss ([E3S 16, 02007](https://www.e3s-conferences.org/10.1051/e3sconf/20171602007), read by the lead; I saw only the summary: 4,000 hours, 10.6 suns). Two-junction cells: 200 h at 400 °C, about 1% relative loss, 16.4% efficiency at 345 suns ([OSTI](https://www.osti.gov/pages/biblio/1423195), D summary). Venus cells: 300 °C, no loss in one week; at 465 °C damage after a week (Caltech, D). **Nobody tested years at 200 °C** that we found.
- **Plastic:** polyimide (Kapton HN, 25 microns) in *air* turns brittle in 8 years at 250 °C, 1 year at 275, 3 months at 300; at least 10 times longer in helium ([DuPont](https://www.electro-wind.com/web-files/DuPont/Literature/Kapton-summary-of-properties.pdf), D). So 200 °C is plausible, 300 °C is not. Strong sunlight and particles not included. Ordinary plastics fail (H).
- **Carbon fibre:** 10 h at 300 °C in air, no loss ([PMC6427305](https://pmc.ncbi.nlm.nih.gov/articles/PMC6427305/), D). Cables are not the problem.

## Not solved
Years of heat and hot-cold swings; the clear film itself; steering, cooling and power in one run; angle-dependent mirrors; heat along cables; starting up. Rays inside one group of rings are averaged. Lead must decide 5,000 or 10,000 rings; I changed no other file.

Rebuild: `gcc -O3 -march=native -ffast-math -o heat heat.c -lm`, ray files as in the head of `heat.c`, then `python3 check.py 700000`, `python3 run.py`, `python3 fig.py`.
