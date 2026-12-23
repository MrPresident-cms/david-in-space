# Power and heat of the relay plate
Run `power.py`; all numbers and links are in `power.json`. D = documented, C = calculated, G = our guess, P = older project file, page not reopened.

**First: with parts of today the sheet weighs about 2,010 g/m2, 84 t for one 205 m panel. That is 10 times too heavy for one rocket. Hoped: 200 g/m2, 8.4 t. That just fills the room we have (14 t minus 15% reserve, argon, and 3.3 t of booms, core and engines).**

## 1. The five things that matter most
1. **Cells on one face are enough. Antennas are needed on both.** The cell face always looks towards the Sun and rocks up to 45 degrees to each side. By day the back sends, by night the front. A second cell layer would catch nothing more (C). This changes the brief and saves about 50 g/m2 (hoped) or 700 (today).
2. **The turn costs power.** Near 6 and 18 o'clock the plate swings 90 degrees. With 2 hours for each swing, no beam comes down for 3.7 hours a day. The year mean is 77% of the best hour, not 90%. Swings of 1 hour lift the day mean from 78% to 84%, with 2.6 N at the edge.
3. **The lit face gets 123 °C, not 47 to 63 °C.** The old sum used one temperature for the whole plate. But heat must cross two gaps of 1 mm.
4. **24 collectors add little.** The Sun gives the 3x3 plate 1,361 W/m2, the lasers 149. A layered cell that ignores laser light still wins until about 110 collectors shine on 3x3.
5. **Each 60 mm tile makes and sends its own power,** about 0.6 W at 30 V. No power cable crosses the plate.

## 2. Choices, and what failed
### Cells at 70 °C
| Cell | Sun | Laser | Covered g/m2 | Use |
|---|---|---|---|---|
| Silicon 50 µm | 16% G | 29% C | 165 | cheap first test |
| Thin gallium arsenide | 20% G | 0 | 135 | blind at 1.064 µm |
| Layered, on sale, [32% new](https://rocketlabcorp.com/assets/Uploads/RL-SolAero-Data-Sheet-IMM-Alpha.pdf) | 28% | 0 | 706 | best today, sunlight |
| Layered, thin, laboratory, [30.9% new](https://www.epj-pv.org/articles/epjpv/full_html/2022/01/pv220066/pv220066.html) | 28% | 0 | 155 | best for sunlight |
| CIGS, low gap | 15% G | 26% G | 50 | our hoped double-use cell |
| Layered plus own laser layer | 28% | 32% G | 190 | must be invented |

- Layers in a stack share one current, so laser light in one layer adds almost nothing. An own laser layer costs about 35 g/m2 and extra wires for 13% more power.
- A special laser cell reached [55%](https://mdpi.com/2304-6732/12/5/406), in light 2,000 times stronger than ours.
- Radiation: the layered cell on sale keeps 87% after 1e15 electrons (D). [Bare CIGS failed fast under slow protons, coated CIGS held](https://ntrs.nasa.gov/api/citations/20170005334/downloads/20170005334.pdf). 10 µm of lacquer stops protons up to 0.6 MeV (C). Loss in ten years: 15% (G).
- The thin layered cell makes a panel sheet of 13.4 t. Too heavy for this ride, but it gives 27 MW in place of 16.

### Sheet, Sun side first
| Layer | µm | g/m2 | State |
|---|---|---|---|
| Clear lacquer, slightly conducting skin | 10 | 15 | tested on the ground |
| Low gap cell | 3.6 | 22 | must be invented |
| Aluminium, front antennas | 4 | 10 | flies today |
| Polyimide | 12.5 | 18 | flies today |
| Gap, metal coated ribs | 1,000 | 4 | tested on the ground |
| Middle: aluminium in polyimide | 15.5 | 32 | flies today |
| Chips, 100 mg a tile | 300 | 28 | must be invented |
| Graphite discs, wires, glue | 4 to 25 | 25 | flies today |
| Gap, ribs | 1,000 | 4 | tested on the ground |
| Aluminium, back antennas | 4 | 7 | flies today |
| Dark polyimide | 25 | 36 | flies today |
| **Sum** | 2.1 mm in use | **200** | |

- Pressed flat 0.13 to 0.42 mm: 7 to 18 m3 a panel. With a gap of 0.1 mm only 41% of the microwaves would leave (C).
- Today: cells with glass 635, film and glue 125, measured antenna array 1,000, second antenna face 250 (G).
- Gallium nitride amplifiers at 5.8 GHz: [70% at 7 W, 79% at 9 W](https://global.ieice.org/en_transactions/electronics/10.1587/transele.2024MMI0004/_pdf). At 0.6 W this is a hope. A whole array in Japan: 35.1% (P). We use 63% hoped, 35.1% today.

**Measured, g/m2:** Caltech array [1,000](https://authors.library.caltech.edu/records/aprqe-vd583), Caltech tile [1,500](https://chic.caltech.edu/publication/a-lightweight-tile-structure-integrating-photovoltaic-conversion-and-rf-power-transfer-for-space-solar-power-applications/), laboratory tile of Jaffe [21,900, 8% Sun to microwaves](https://drum.lib.umd.edu/handle/1903/14811). [PRAM](https://iafastro.directory/iac/paper/id/87673/abstract-pdf/IAC-24,C3,2,1,x87673.brief.pdf) flew 2.5 years without clear wear; no weight found. Japan 45,000 (P). On paper: Caltech 160 (P), [NASA 2024](https://www.nasa.gov/wp-content/uploads/2024/01/otps-sbsp-report-final-tagged-approved-1-8-24-tagged-v2.pdf) about 520 for the whole craft (C).

### Cables and failures
- All power of 3x3 to one joint: 137 t of aluminium and 151,000 A at 400 V; 22 t at 1,000 V.
- [NASA](https://standards.nasa.gov/sites/default/files/standards/NASA/B/0/2022-06-07-NASA-HDBK-4002B-Approved.pdf): 40 V between cells counts as harmless, 80 V can start arcs, 2 A can feed one. Our tile: 30 V, 0.02 A.
- Power left on the field: one tile dead, no change; a 10 m strip 96%; corner panel 88%, side 80%, middle 69%; a row of three 64%.

### Heat, 3x3, °C
| Case | Lit | Middle | Back |
|---|---|---|---|
| Sunlight | 113 | 86 | 47 |
| Sunlight and laser | 123 | 96 | 53 |
| Same, tilted 45 degrees | 85 | 64 | 31 |
| Nobody takes the power | 133 | 99 | 56 |
| Edge on | -160 | -160 | -161 |
| Laser only | -68 | -72 | -78 |
| Shadow, 72 minutes | -188 | -188 | -188 |

Hottest chip: 116 °C. Plain glass ribs: lit face 143 °C. Cure: lacquer of 25 µm gives 106 °C for 22 g/m2 more. We advise it, but then the sheet is over budget.

### The day, 3x3, new hoped parts, MW at the socket
| Sun time | Tilt | Sun | Lasers | Both |
|---|---|---|---|---|
| 0, 11, 12, 23 | 3° | 16.9 | 4.2 | 21.2 |
| 1, 10, 13, 22 | 6° | 16.7 | 4.2 | 20.8 |
| 2, 9, 14, 21 | 11° | 16.1 | 4.0 | 20.1 |
| 3, 8, 15, 20 | 17° | 15.2 | 3.8 | 18.9 |
| 4, 7, 16, 19 | 25° | 13.8 | 3.4 | 17.2 |
| 5, 6, 17, 18 | turning | 1.1 | 0.3 | 1.3 |

"Lasers alone" is only a sum: the Sun shines too, except in the Earth's shadow (0.94% of the year, 70 minutes at most).

| Plate | Year mean MW: Sun / lasers / both | Field, land | Middle W/m2 | Below 1 W/m2 from |
|---|---|---|---|---|
| 3x3 | 13.1 / 3.3 / 16.4 | 6.2 km, 51 km2 | 3.9 | 1.9 km |
| 4x4 | 23.3 / 3.8 / 27.2 | 4.7 km, 29 km2 | 11.5 | 1.8 km |
| 5x5 | 36.5 / 4.0 / 40.4 | 3.7 km, 18 km2 | 26.8 | 1.6 km |

The highest case, 5x5 with layered cells, has 50 W/m2 in the middle. The public limit is 10 (ICNIRP, P). At the fence of the full field the main beam is near zero, side beams stay under 2.4. Half the width takes a quarter of the land and keeps 71%.

**Rejected:** two plates with slip rings (29% more energy, but 151,000 A through one joint); a loose mirror (sunlight pushes it 33 m/s faster each day); one job on each face (52%).

### Static charge
Satellites ground every conducting layer and keep differences under 100 V (NASA, same page). Plain 10 µm plastic breaks through near 200 V. So our lacquer must leak (below 2e12 ohm cm). Its skin needs 1e5 to 1.8e9 ohm a square: less eats microwaves, more holds charge. In a storm the tiles work on and restart one by one.

### Start and stop
- **Start:** after shadow the film passes 0 °C in 2 minutes. Tiles check themselves, wait for the guide signal, then rise in steps over 10 minutes (G).
- **Stop:** the field ends its signal; it sees the beam end 0.25 s later. The plate warms by 10 °C.
- **Signal lost:** tiles lose their common beat and switch off. Even if all kept sending, the ground would get about 1e-8 W/m2.

## 3. What a drawing must show (mm)
1. Panel 205,000 square; plates 615,000, 820,000, 1,025,000.
2. Tile 60 x 60: four antennas 24 x 24, spacing 30 (limit 30.3), gap line 0.6, chip, graphite disc 30.
3. Cross-section 2.1 thick; pressed 0.13 to 0.42.
4. Rocking through the day, with the two 90 degree swings.
5. Heat path and power path of one tile.

## 4. Not solved
- Cells must also cover the metal between the antennas. If not, 30% of the power is lost.
- The low gap cell does not exist at this weight; its 17% when new and its life at 120 °C are unknown.
- 105 million tiles must keep one beat.
- Film from 123 to -188 °C, about 90 times a year.
- If collectors circle more than 300,000 km wide, they could shine past the Earth into its shadow: about 4 MW. Only a sum.
- From memory, not opened: densities, graphite, light in silicon. No documented record for slip rings found.
