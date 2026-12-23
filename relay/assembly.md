# Relay station: assembly and orbit
**A panel of 13.7 t fits the planned rocket only with argon for about 3 years. Refuelling belongs to the design from the first day.**

Numbers: `assembly.py`, `assembly.json`. (D) read in a source, (C) calculated, (G) guess, (P) project file, (M) memory, page not opened. Not tested.

## 1. Five things that matter most
1. **Argon must give, not the sheet.** A panel uses 98 kg a year (C). With 3 years of argon and a 300 kg holder (G) it weighs 13.56 t on the rocket, with 10 years 14.5 t. The rocket: [over 14 t](https://www.blueorigin.com/news/new-glenn-upgraded-engines-subcooled-components-drive-enhanced-performance) (D), no date yet. Thicker lacquer: 14.6 t, no.
2. **Sunlight swings the plate 3.9 degrees east and west every day,** and 1,440 km up and down (C). Normal satellites keep within 0.1 degrees (M). Holding it still costs 2.1 t of argon a year. We let it swing. That needs a permit for a place about 40 times wider than usual; we know of none.
3. **Corners must meet within 0.15 m along the edge.** At 0.55 m a boom breaks (335 N, limit 103). structure.md expects tips 1.1 m off and says 1 N closes it. Not with the sheet on.
4. **Last metre at 2 mm/s, pulled by ropes.** Without rope, 20 mm/s breaks a boom.
5. **Without engines the beam is lost in 0 to 4 hours,** and the plate leaves its place within weeks (C). Without the guide signal it should go dark.

## 2. Choices, and what failed
### Getting there
| Way | Brings | Verdict |
|---|---|---|
| New Glenn 9x4, straight up | over 14 t (D) | **chosen**, planned rocket |
| Falcon Heavy, straight up | 9.7 to 13.9 t (C), heaviest flown about 6 t (D, title only) | too little |
| Falcon Heavy to transfer orbit ([26.7 t](https://www.airandspaceforces.com/weapons/falcon-heavy/), D) and chemical stage | 13.9 t (C) | no margin, narrow cone |
| Same, electric tug 100 kW | fits, 148 days (C) | too long rolled up, no such tug |
| Open in transfer orbit | | failed: air, radiation, gravity |

- It rides folded and opens at 36,000 km. Limit: 90 days rolled up (P). [Eutelsat 172B](https://www.airbus.com/en/newsroom/press-releases/2017-10-airbus-built-full-electric-eutelsat-172b-satellite-reaches) climbed 4 months, the [repair craft MRV](https://www.darpa.mil/news/2026/robotic-servicing-of-geosynchronous-satellites-lifts-off) needs about a year (D).
- With parts of today: 84 t a panel or more, at least 6 flights each.

### Joining two sheets
| Step | Distance | Speed mm/s | Hours |
|---|---|---|---|
| A come near | 50 km to 1 km | 300 | 49 |
| B | to 100 m | 50 | 6 |
| C | to 10 m | 10 | 3.5 |
| D stop, measure tips, trim booms | 5 m | 5 | 4.3 |
| E helper ball carries two ropes over | 5 m | 10 | 1.1 |
| F winches pull | to 1 m | 5 | 0.2 |
| G last metre | to 0.5 m gap | 2 | 0.1 |
| H swing dies, hooks shut | | | 2 |
| I plugs, checks | | | 12 |

79 hours, the last 23 without beam. Never in the Earth's shadow.

- **First rope:** a flying ball like [AERCam Sprint](https://en.wikipedia.org/wiki/AERCam_Sprint) (16 kg, 360 mm, D) hooks it on. Rope 6 m, the winch slips at 2 N. Failed: tip hits tip.
- **Forces while waiting:** 0.045 N from the orbit, 0.02 N if one sheet is 10% heavier (C). Engines off for 3 hours: 89 m of drift.
- **Engines** lean 30 degrees from straight up, in pairs on both faces, so the gas passes over the sheets. Keep-out: electric engine 40 m, chemical 400 m (C).

**Simulation (3D, 2 x 289 points, C)**

| Case | Grab N | Boom push N | Result |
|---|---|---|---|
| Touch at 2 mm/s | 0.6 | 37 | holds |
| 5 mm/s | 1.4 | 37 | holds |
| 10 mm/s | 20 | 62 | only a boom as new |
| 20 mm/s | 89 | 122 | breaks |
| 50 mm/s, winch slips at 2 N | 2 | 39 | holds, stops in 4.2 m |
| Both corners 0.15 m wrong along the edge | 5 | 38 | holds |
| 0.55 m wrong | 211 | 335 | breaks |
| Same, held by a 5 N rope | 5 | 38 | holds, ring stays 0.5 m open |

Limits: 103 N new, 47 N if the shell went flat in storage (P).

**Failed try**
- Only one corner holds: the other drifts 0.95 m in 10 minutes. Let go within 5.
- Engines stop 2 mm/s in 0.27 m. The gap is 0.5 m. At 5 mm/s they need 1.7 m: too late. Then back to 5 m.
- [ETS-VII](https://eoportal.org/satellite-missions/ets-vii) once flew off to 12 km before it worked. [MEV](https://www.nasaspaceflight.com/2021/05/mev-success-ng-future-servicing/) stops at 80, 15, 3 and 1 m (D).

### Order of building
Scaled from 3.9 W/m² (C). Six months of testing, then a flight every 2 months (G).

| Step | Flights | Month | On the 6.2 km field | What works |
|---|---|---|---|---|
| 1 panel | 1 | 0 | 1.2 MW, 0.05 W/m² | opening, heat, one beat, weak beam |
| 2 panels | 2 | 6 | | joining |
| 2 x 2 | 4 | 10 | 12 MW, 0.8 W/m² | first useful power |
| 3 x 3 | 9 | 20 | 31 MW, 3.9 W/m² | full: 21 MW at the socket |
| Argon, spare panel | 11 | 24 | | repair |

A lone panel needs 5.4 hours for a quarter turn.

### Orbit (one year with Sun, Moon, uneven Earth, C)
| Ring | Shadows a year | Days near the others' lane | Argon for the tilt, kg a panel |
|---|---|---|---|
| Flat | 87 | 138 | 30 |
| **Tilted 3 degrees, chosen** | **78** | **33** | **40** |
| Tilted 3, other side | 100 | 28 | 19 |
| Tilted 7.3, almost free | 129 | 30 | 5 |

- Near: within 100 km. Cold shocks decide the life (P), argon can be refilled: we pick fewer shadows.
- Sunlight pushes with 1.65 N and makes an oval of 0.032. Start in that oval and it stays.
- Quarter turns:

| Hours each | Argon t a year | Power |
|---|---|---|
| 1 | 0.96 | 97% |
| **2** | **0.50** | **94%** |
| Gravity alone | 0 | 78%, unsteady |

- Whole plate, all jobs: 0.88 t of argon a year.
- Engines dead: 1 degree away after 13 days, 10 after 77.

### Shadow
72 minutes at most, minus 188 °C (P). Engines pause; a battery of 30 kg feeds 2 kW (G). Turns come at 6 and 18 o'clock, shadows at midnight.

### Stones, repair, refuelling
- 320 stones above 1 mm a year, two of them through a boom. One above 10 mm in 27 years (C). The sheet is not repaired. A robot changes boxes at the core only: engines, bottles, computers.
- **Changing a panel:** ropes on, hooks open, out at 2 mm/s, new one in. About 7 days (G). The middle panel is trapped: first take out a side panel, so three joinings. Better leave it.
- One dead panel in 10 years (G). Keep one spare.
- **Refuelling:** 2.6 t every 3 years. [Orbital Express](https://boeing.mediaroom.com/2007-04-17-Boeing-Orbital-Express-Conducts-First-Autonomous-Spacecraft-to-Spacecraft-Fluid-and-Component-Transfer?asPDF=1) moved 14.5 kg of fuel and a battery in 2007 (D). At 36,000 km two Chinese craft [seemed to join in July 2025](https://www.scmp.com/news/china/science/article/3318050/chinas-shijian-satellite-pair-appears-dock-orbit-historic-refuelling-mission); fuel transfer is not confirmed (D).

### The end
- [Rule](https://www.unoosa.org/documents/pdf/spacelaw/sd/R-REC-S1003-2-201012-IPDF-E.pdf): lift by 235 km plus an amount for sunlight (D). For us 4,220 km, normal satellites 261 km. Cost: 80 kg of argon a panel, kept in a closed bottle.
- After that it stays 437 to 2,310 km above the ring for 100 years (C). The rule wants a nearly round orbit too; sunlight prevents that.
- **If it fails:** the dead plate swings through the others' lane twice a day for 40 years and more. Way out: sail up on sunlight, 4,290 km in a year, if it can still turn.

## 3. Parts and vehicles
| Part | Done by whom, size | Ready |
|---|---|---|
| Rocket, over 14 t | Blue Origin | planned |
| Large flat antenna | [BlueBird 6](https://www.satellitetoday.com/connectivity/2026/02/11/ast-spacemobiles-bluebird-6-array-successfully-unfolds-in-leo/), 223 m² (D). Ours 42,025 | 190 times smaller flies |
| Thin sheet | IKAROS 14 m, Webb shield 21 x 14 m (M) | must be invented at 205 m |
| Long mast | SRTM 60 m (M) | 145 m must be invented |
| Joining stiff craft | ETS-VII, MEV (D) | flies today |
| Joining soft sheets | no example known | must be invented |
| Robot arm | [Canadarm2](https://rdataspace.github.io/station_iss/tech/canadarm2-dextre.html) 17.6 m (D); MRV, two arms, launched 21 July 2026 (D) | flies today |
| Argon engine | Starlink (M) | flies today |
| Argon refill | none known | must be invented |
| Helper ball, winch | AERCam, no rope | must be invented |

## 4. Drawing sheets (mm)
1. Packed panel 5,840 across in the 8,700 nose cone.
2. Approach: 100,000; 10,000; 5,000; 500. Keep-out 40,000 and 400,000.
3. Corner: rope 2 x 6,000, coil travel 100, error allowed 150, ball 360.
4. Core engines leaned 30 degrees, 2,000 from the middle.
5. Order 1, 2, 2 x 2, 3 x 3: 205,000; 410,500; 616,000.
6. Failed try: one corner loose, 950.
7. Changing a side and the middle panel.
8. Sky view: 3.9 degrees east-west, 3 north-south.
9. End: lift of 4,220 km.

## 5. Not solved
- The permit, and stepping aside for satellites.
- Tips 1.1 m off, ropes allow 0.15: the root screw must trim sideways too.
- A panel that joins two neighbours at once was not simulated.
- Wear by engine gas, weights of bottles, holder and engines are guesses.
- Only the year 2028 was run.
