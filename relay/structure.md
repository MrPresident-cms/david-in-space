# Relay station: structure and mechanism
**With parts of today one 205 m panel weighs 926 t (66 flights of 14 t). With parts we hope for: 11.8 t (one flight). That is 78 times lighter. Nearly all of it is the sheet.**

Numbers: structure.py, structure.json. (D) read in a source, (C) calculated, (G) our guess, (P) project file. A concept, not tested.

## 1. Five things that matter most
1. **The sheet decides.** On a 14 t rocket (P) it may weigh 205 g/m2 at most, with cells, antennas and wires (C). The [tested tile that does both jobs](https://drum.lib.umd.edu/handle/1903/14811) weighs 21,900 (D). The [Caltech paper design](https://authors.library.caltech.edu/records/v5pac-cwn85) says 160 (D).
2. **The booms are ten times longer than the ones we read about.** [DLR built 14 m](https://scispace.com/pdf/lightweight-deployable-booms-design-manufacture-verification-3mngcu5x3w.pdf) (D), we need 145 m. New, ours carry the pull 2.4 times over. If the shell flattens by 30% in storage, only 1.1 times (C). NASA saw [up to 30% on a small boom](https://ntrs.nasa.gov/api/citations/20170001569/downloads/20170001569.pdf) (D).
3. **Tie the corners softly and let each panel push itself.** Then the ties carry about 1 N. Free hinges would let the plate fold like a map.
4. **Build 3 x 3 first.** It turns in 2 hours with 0.46 m of bend, without control. 5 x 5 bends 9 m. It must turn in 6 hours (0.5 m) or steer its shape.
5. **The shadow is a shock.** The sheet falls from 60 to minus 96 °C in 3 minutes, and to minus 190 °C in 70 (C). Polyimide would shrink 1.02 m over 205 m, so film must not carry the pull.

## 2. Choices, and what failed
**Panel**
- Boom: two carbon half shells, 440 x 390 mm, wall 0.5 mm, 1.18 kg/m (P). Stiffness 906,000 Nm2 (C). Coil 760 mm on a 600 mm hub.
- Sheet: 164 strips, 2.5 m wide, up to 205 m long. Two carbon tapes in each strip carry the pull, 0.3 N per metre (G). Film hangs loose between them in tiles of 2.5 m with 13 mm of slack and a carbon rib between tiles.
- Strips end at a carbon line along the boom, each with a spring of 100 mm travel. Rings slide on the boom and hold the line, like a sail on a mast.
- Push in a boom: 43 N. First swing 327 s. Sunlight moves the longest strip 104 mm.
- Four spools, 1,710 mm wide, 2.5 m tall. Rolled strips slide 80 mm along each other, so loose cords join them. **Failed: one glued sheet**, it cannot slide.

| Free width in the cone | Sheet that fits, 25% / 40% / 55% filled (C) |
|---|---|
| 4.6 m (Falcon) | 0.11 / 0.18 / 0.25 mm |
| 6.3 m (7 m cone) | 0.23 / 0.38 / 0.52 mm |
| 7.9 m (8.7 m cone) | 0.38 / 0.61 / 0.84 mm |

We take 0.20 mm. At 0.5 mm it weighs 21 t (1 g/cm3) and cannot fly.

**Tie between panels**

| 3 x 3, largest bend | Free hinge | Soft, 3,000 Nm/rad | Stiff |
|---|---|---|---|
| Turn in 2 h, engines 10% wrong | 55 m | 0.46 m | 0.36 m |
| One outer panel dead | 107 m | 1.3 m | 0.8 m |
| Turning force in a tie, crooked booms | 0 | 19 Nm | 94 Nm |

- **Chosen: soft corner tie.** Nearly as flat, five times less turning force, forgives misfit.
- **Stiff joint: failed on fit, not strength.** Boom tips will be about 1.1 m off, even if each 7 m piece is straight to 10 mm (C).
- **No tie: only for the first two panels.** On 5 x 5 an outer panel needs 175 kg of argon a year. Gaps of 20 m (G) leave 83% filled. An engine stuck at 0.2 N crosses a gap in 25 minutes.
- **Corner head (concept, G):** 300 x 300 x 120 mm, 4 kg, aluminium 7075, one on each tip, four make a ring. Each face: cone and pin, three hooks (50 N), a 2 mm Vectran rope of 6 m on a winch, steel cable coil as spring. Rated 200 N. A tip needs only 1 N to move 1.1 m (C).
- **Plug:** 24 pins, data and 500 W of emergency power (G). No main power crosses.
- **Damper: failed**, it would need 820,000 Nms/rad. The engines must calm the swings.
- **Edge tie: not used.** Every 41 m a 0.5 m cord, magnet lets go at 10 N. It lies on the fold line, so it stops nothing.

**Whole plate, soft ties (C)**

| | 3 x 3 | 4 x 4 | 5 x 5 |
|---|---|---|---|
| Weight | 107 t | 189 t | 296 t |
| Bend, 2 h turn, 10% error | 0.46 m | 2.2 m | 9.3 m |
| Same, 6 h | not run | 0.19 m | 0.50 m |
| One outer panel dead, 2 h | 1.3 m | 5.1 m | 21 m |
| Shadow, bare boom, 0.5 ppm | 7.8 m | 14.5 m | 24 m |
| Shadow, silver roof, 0.1 ppm | 0.3 m | 0.55 m | 0.9 m |
| Argon a year for turns | 0.47 t | 1.2 t | 2.2 t |

- So each boom gets a silver roof, 900 mm wide, on both faces. We count 10 degrees across the boom under it (G).
- The difference of gravity turns the plate (27 to 207 Nm) but does not bend it.
- Model checks: boom 20.09 against 20.18 mHz, folding push 336 against 338 N, 7 of 7 fold motions.

**Flatness at 5.8 GHz (C)**
- No correction: 0.8 mm rms for 1% loss, 2.7 mm for 10%. Not possible here.
- Each tile corrects itself: only tilt matters. A 0.5 m tile may tilt 5.7 mrad for 1%. The 3 x 3 stays at 2.4 in the turn, 8.5 with a dead panel.
- Crooked booms tilt panels by about 14 mrad. That stands still, so measure it once. A screw at each boom root (1.5 degrees) moves the tip 3.8 m.

**Heat, creep, dust, life**
- Drop to minus 190 °C, over 205 m: aluminium 1.18 m shorter, [polyimide](https://static.elitesecurity.org/uploads/4/0/4056124/DEC-Kapton-summary-of-properties.pdf) 1.02 m shorter, [Vectran](https://ntrs.nasa.gov/api/citations/20050040773/downloads/20050040773.pdf) 0.25 m longer, [M55J carbon](https://compositesworld.com/articles/designing-for-dimensional-stability-in-space) 7 mm longer. Long lines are carbon.
- NASA's forecast: today's resin softens [49% in a year, the best new one 15%](https://ntrs.nasa.gov/api/citations/20210021369/downloads/NASA-TM-20210021369%20Jan2022.pdf) (D). Our rule: launch within 90 days of rolling (G).
- Dust in 15 years ([Grün model](https://arxiv.org/pdf/1510.06374), natural grains only): 530 hits above 1 mm, holes under 0.01% of the area, 8% chance of one cut tape. A tear should stop at the next rib.
- Cold rounds: 940 in 10 years, 1,400 in 15. This decides the life.

**Second road, parts of today**
- Eight aluminium trusses, 1 x 1 m, tube 30 x 1.5 mm, 1,640 m, 5.2 t (C).
- With 369 [iROSA wings](https://spaceflightnow.com/2021/06/02/new-solar-arrays-ready-to-upgrade-international-space-stations-power-grid/) (690 kg each, half of a packed pair): 6.2 kg/m2, 260 t, 19 flights, or 167 for 3 x 3. Electricity only.
- With the tested tiles: 22 kg/m2, 926 t, 66 flights, or 595 for 3 x 3.
- The frame shrinks 1.04 m in the shadow, so it should be carbon. A machine made [10 m of carbon truss, 34 g/m, on the ground](https://www.engr.washington.edu/files/facresearch/docs/ccam-jan2016/CCAM-Aerosapce-TethersUnlimited-Hoyt.pdf) (D).
- Good for a small test only. We have no checked number for Webb hinges.

## 3. Parts and weight of one panel

| Part | Today | Hoped for | Readiness |
|---|---|---|---|
| Sheet | 917 t | 6.7 t | must be invented |
| Booms, carbon and epoxy | truss 5.2 t | 681 kg | 14 m tested on the ground |
| Carbon tapes, ribs, lines | same | 181 kg | must be tested |
| Core, aluminium | same | 900 kg (G) | flies today |
| Four boom drives | same | 180 kg (G) | tested small |
| Four corner heads | same | 16 kg (G) | must be invented |
| Springs, roofs | same | 39 kg | parts fly today |
| Engines, argon, computers | same | 1,600 kg (G) | others decide |
| Reserve 15% | not counted | 1,545 kg | |

## 4. Drawing sheets (mm)
1. Panel open: 205,000 square, booms 145,000, strips 2,500, core opening 12,000.
2. Packed: free width 6,300, core 1,600, spools 1,710 x 2,500.
3. Boom: 440 x 390, lips 45, wall 0.5, flat 698, coil 760.
4. Strip: tile 2,500, tapes 10 x 0.1, rib 30, slack 13, sheet 0.20.
5. Boom line: tape 10 x 0.3, ring every 10,000, roof 900.
6. Corner head 300 x 300 x 120, ring of four, open and shut.
7. Boom root screw, 1.5 degrees.
8. Plate 615,000, 4 inner and 8 edge couplings, gap 500.
9. Bend in turn, shadow, dead panel, 100 times too large.
10. Second road: truss 1,000, wing 19,000 x 6,000.

## 5. Not solved
- The sheet: 160 g/m2, both jobs, 1,400 cold rounds.
- A straight 145 m boom, and its shape after a year rolled up.
- Rings that ride out on a growing boom. The first rope to the next panel.
- Shape control for 4 x 4 and larger. The model has none, no sideways motion, and 1% damping is a guess.
- A Falcon Heavy may lift only 9.7 t straight up (C, guessed stage weight). Then the sheet may weigh 116 g/m2.
- Faults in old files: power2.py counts one of two edges: argon for turning is 1.1 t a year, not 0.5. power.json has 81 minutes of shadow twice a day. We get 72, once a day.
