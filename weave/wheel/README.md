# The spin wheel: does it hold?
24 December 2026. C = calculated here, G = guess. No web, no expert check. `net.c` (new program), 817 knots (919 in early runs), cables only pull. Dark = share of light lost.

## Verdict
**Yes, the 50,000 km wheel holds in the shade planned for it** (100 g/m², 2 turns a lap, blinds on 90%, 0.565 au). **It holds only while the blinds work and no blackout lasts longer than about 10 days.** It does not fold like the leaning wheel. It dies by *losing the Sun*: the axis swings away, and in our runs it did not come back after total failures. 80% average shade kills it, 75% was still fine (one run each). Position keeping between neighbours was **not** simulated and may be the harder problem.

## From zero (C, `axis.py`)
- Spin s (turns per lap): a point is flung outward with s²Ω²R, squeezed across the orbit with Ω²z. Every direction is pulled if s > 1. On ovals s must beat the fastest moment: 1.17 at e = 0.1, 1.46 at 0.18, 1.53 at 0.2. Seen in the net: s = 1.5 fails at e = 0.2, s = 2 holds.
- Turning the axis once a lap needs a push across the disc of 2sΩ²R at the rim. On an oval, light and needed turning both go as 1/r², so the blind picture can stay the same all lap.
- Axis without correction: steady from s = 1.6 on a round orbit only. At e = 0.2 an error grows 3.1 times a lap at s = 2, 1.6 times at s = 3, 1.04 times at s = 10. **Critic 3's "stable by itself from 2" is true only for round orbits.** Weak steering cures it everywhere.
- More spin is not better: the push grows with s, the cable stress with s².

## No shade: blinds needed (10 laps, light 5% uneven, spin 2, worst of e = 0, 0.1, 0.2)
| Width, km | 1 au, 100 g/m² | 1 au, 400 | 0.567 au, 100 | 0.567 au, 400 |
|---|---|---|---|---|
| 50,000 | 20% | 40% | 30% | 60% |
| 150,000 | 30% | 100% | 50% | impossible |
| 200,000 | 40% | fails | 60%; e = 0.2 too much stress | impossible |
| 300,000 | 60% | impossible | too much stress | impossible |

## Attack on the page's design (50,000 km, 4 to 10 laps, 12 shadow streams at 3 km/s unless said, cables 5% of weight)
"Off flat" is the worst single knot, share of radius; the average is about 1%.

| Test | Off Sun, max | Off flat | Stress, MPa | Result |
|---|---|---|---|---|
| Flat ring, e 0, 65% dark, 4 different seeds | 6.7 to 10.4° | 0.17 to 0.24 | 1,010 to 1,700 | holds |
| Middle ring, e 0.09, 57% dark | 7.6° | 0.17 | 950 | holds |
| Steep ring, e 0.18, 36% dark / 65% dark | 3.9° / 6.7° | 0.05 / 0.18 | 260 / 770 | holds |
| Shadows at 1 km/s / 6 km/s, 65% dark | 22° / 6.7° | 0.28 / 0.11 | 2,590 / 300 | strained / holds |
| 4 streams / 30 streams | 7.3° / 5.3° | 0.17 / 0.12 | 520 / 380 | holds |
| Light 10% uneven; full light for 30 days | 6.3°; 6.3° | 0.17; 0.15 | 840; 610 | holds |
| Average shade 75% / 80% / 85% | 7.7° / 121° / 139° | 0.20 / 0.30 / 0.29 | 900 / 4,030 / 1,810 | holds / **lost** / **lost** |
| Extra 80% dark for 10 / 20 / 30 days | 9° / 40° / 49° | 0.16 / 0.27 / 0.27 | 1,140 / 2,050 / 2,490 | holds / strained / swings far, returns |
| Totally dark 20 days | 136° | 0.30 | 3,260 | **lost** |
| Blinds dead 10 / 20 / 40 days | 26° / 136° / 137° | 0.19 / 0.31 / 0.30 | 610 / 2,700 / 3,270 | strained / **lost** / **lost** |
| Blinds dead for good, 4.5 laps | 160° | 0.29 | 2,140 | lost, but net open (width at least 83%) |
| Blinds 60% instead of 90% | 11° | 0.25 | 2,910 | strained |
| Spin 1.5, e = 0 | 5.7° | 0.13 | 630 | holds |
| Cables 15% instead of 5% | 6.4° | 0.15 | 310 | holds, calmest: **recommended** |

- Safe carbon limit 1,750 MPa. With 5% cables the flat rings come close (1,700).
- In the dark the axis stays fixed among the stars while the Sun line moves 2.3° a day here (1° at 1 au). That is the 10-day limit.
- **Leaning wheel:** at 200,000 km, 1 au, e = 0.2, 100 g/m², about 38% dark it folded to 1% width at 1.5 and at 5 km/s. Spinning with 60% blinds and 31% dark it kept the Sun in 5 of 5 seeds with the final controller, but bent and overstressed (1,730 to 2,990 MPa). Earlier controllers lost the Sun, and spin 1.5 folded. With dead blinds the leaning wheel had 5 to 10 weeks at 1 au: spin does **not** buy more time, it only avoids the folding.

## The older, wider design (150,000 km, 0.565 au, e 0.18, blinds 90%)
- 1,200 rings, 35% dark: holds at 50 g/m² with 15% cables (1,090 to 1,630 MPa). At 100 g/m² it holds but is overstressed (1,770 to 2,380).
- 5,000 rings, 70% dark: loses the Sun at 100 and 50 g/m²; at 25 g/m² it swings 42° at 16,800 MPa. Not usable.

## Light lost for power (C for the shares, G for the blind)
The program's blinds are plain mirrors that open and close. **Built like that, only the fixed 10% makes power.** Better: slats with cells on one side and a mirror on the other. Resting = cell side. Edge-on = less push, mirror side = more push; nearly the same steering range. Then the loss is **24% on flat rings, 21% on middle, 14% on steep ones**, 8% without any shade. About half of it passes through to wheels behind. Such slats were not simulated.

## Not solved
1. **Staying in place.** The middle push is taken out in `net.c`. Full light for 30 days would push a 65%-dark wheel some 300,000 km off if nothing answered (½at²), 6 wheel widths. Opening blinds can cancel too much light. Nothing cancels too little: 20 dark days are about 70,000 km. 2. Getting the Sun back after a loss: no method shown. 3. Real shadow lists instead of random round ones; blackouts over 10 days must be ruled out. 4. Moving 90% of the area: blinds follow twice a lap in every spot, sensors were assumed perfect and instant. 5. Starting the spin, heat, tears. 6. 817 knots are not real cables; most cases ran with one seed.
