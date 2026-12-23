# The ground station: the receiving field
Sums: `ground.py`. Numbers: `ground.json`. D = documented, C = calculated, G = our guess, H = from memory, check it. 23 December 2026.

**First: posts, wires and inverters can be bought today, the net must be invented, and the field does not pay back. Half of it gives 8.7 MW on average for about 316 million euro. Solar panels making the same energy in a year cost about 46 million and need 63 hectares instead of 1,640. Those panels are dark at night.**

## 1. The five things that matter most
1. **The beam is very weak.** 1 m2 of net gives at most about 2.3 W (C).
2. **DESIGN.md is too high.** It says 21 MW best and 16 MW mean. We get **15.6 and 12.0** (C). The old sum used [NASA's](https://www.nasa.gov/wp-content/uploads/2024/01/otps-sbsp-report-final-tagged-approved-1-8-24-tagged-v2.pdf) 78% x 90% everywhere, but a diode turns weak waves into less power. With the [42%](https://alert5.com/wp-content/uploads/2021/04/09318744.pdf) measured on a whole receiver in Japan, the mean is 8.4 MW.
3. **The diode decides the price.** The full field needs 2 billion, half needs 490 million. The type we use is [on sale](https://www.digikey.de/en/products/detail/macom-technology-solutions/MA4E1317/4429528) for 3.86 euro. Half a field would then need 1.9 billion euro of diodes alone. Our price assumes 0.04 euro (G). Nobody offers that.
4. **Build half.** Half the width needs a quarter of the land and keeps 72%.
5. **People first.** The middle has 3.9 W/m2. The [public limit](https://modgov.sefton.gov.uk/documents/s125303/ICNIRPrfgdl2020.pdf) is 10.

## 2. The design, and what failed
### One antenna cell
- 144 x 144 mm: 16 small aluminium dipoles, 36 mm apart, feeding **one** diode. For each m2: 772 dipoles, 48 diodes.
- Aluminium 0.009 mm on polyester film 0.125 mm, cut to an open net of strips 4 and 5 mm wide. Radio labels are made this way, on rolls.
- 13 mm behind it: a welded wire mat, wire 0.4 mm every 4 mm. It throws the wave back into the net. 3% leaks through (C).

| Beam W/m2 | One dipole for each diode | 16 for each diode | Whole net, wave to direct current |
|---|---|---|---|
| 0.3 | 18% | 64% | 56% |
| 1 | 43% | 69% | 61% |
| 3.9 | 62% | 67% | 59% |

All C, own model. It gives 66% where [71%](https://www.mdpi.com/2076-3417/11/5/2295) was measured. A small net in [Boulder](https://www.colorado.edu/faculty/popovic-zoya/sites/default/files/attached-files/Kwiatkowski2020.pdf) reached only near 20% at 1 W/m2 and 10 GHz. Our table is a hope until a net is measured.

**Failed:** one diode for each dipole. 64 for each diode: good at the edge, too narrow a view. Closed panels: twice the wind load, no rain. Silicon diodes [HSMS-286](https://www.digikey.com/en/products/detail/broadcom-limited/HSMS-286B-TR2G/1234916) and [SMS7621](https://www.digikey.de/en/products/detail/skyworks-solutions-inc/SMS7621-040LF/2349591): no longer made.

### One module, 3,024 x 3,024 mm

| | 45 north | 35 north |
|---|---|---|
| Relay above the horizon | 38° | 49° |
| Tilt of the net from flat | 52° | 41° |
| From row to row | 4.9 m | 4.0 m |
| Steel and net for each m2 | 7.2 kg | 7.1 kg |
| Pull on a back post in a storm | 26 kN | 18 kN |

- Eurocode method (H), Cluj area: wind 0.40 kPa, snow 1.5 kPa. No page found to confirm these: an engineer must check.
- The worst case is a net closed by ice in half the storm wind: 0.52 kPa, with safety factor 0.78.
- **Fault found and fixed:** the first back post (100 mm) would buckle at 18 kN. The 120 mm post holds 31.
- Posts are driven 2 m deep, no concrete. The soil must grip with 36 kPa. Pull tests decide.
- Light under the net at noon: 80% in June, 72% in March, 53% in December. 88% of the rain falls straight through.

### One block
- 96 x 60 modules, 290 x 294 m. In the middle about 100 kW.
- Cell 2.8 V, module 59 V, 16 modules in a row 940 V, open 1,180 V. Solar cables, plugs and inverters of the 1,500 V class fit (H). One inverter of 125 kW a block.
- Four blocks share a transformer to 20 kV, then one station to 110 kV.
- Other losses: 15%, mostly G.

### The field, 45 north

| | Full | Half | Test 100 x 100 m |
|---|---|---|---|
| Size | 6.4 x 10.3 km | 3.2 x 5.2 km | 97 x 98 m |
| Land | 66 km2 | 16.4 km2 | 1 ha |
| Dipoles | 31 billion | 7.8 billion | 4.5 million |
| Weight | 294,000 t | 73,000 t | 42 t |
| Best / mean power | 15.6 / 12.0 MW | 11.6 / 8.7 MW | 11.3 / 8.7 kW |
| Price (G) | 1,230 million | 316 million | 2.3 million |
| Sales in a year at 80 euro/MWh | 8.4 million | 6.1 million | 6,100 |
| Years to pay back, no upkeep | 147 | 52 | about 380 |
| With upkeep of 1.5% | never | 235 | never |

At 35 north the full field needs 51 km2 for the same power. The relay is not in these prices.

**Price for 1 m2 (G):** steel 11.3, work 6, net 3, diodes 1.9, plugs and wires 1.5, roads and fence 1, electronics 0.6. Sum 25 euro.

**First step:** one module and a small sender in a hall. 9 to 37 W must land on the net. About 12,000 euro (G). With only one 205 m panel in orbit, the test field gives 75 W, or 110 W with 64 dipoles for each diode.

### Guide station
Two dishes of 3.7 m, 30 m apart, on 6 m masts in the middle. One is spare. It sends a weak signal up. The relay's tiles need it to keep one beat. If it stops, the beam ends on the ground 0.25 s later. An open gate, fire, storm or red button should stop it by wire.

### Safety

| Who | What we know |
|---|---|
| Public | Middle 3.9 W/m2, side beams outside 0.18, under the net 0.13. If the net throws everything back, small spots reach 16. Limit for a spot: 40 |
| Pacemakers | The [device standard](https://cdn.standards.iteh.ai/samples/73915/4058bd4cddd74c5ca265bece2ce55588/ISO-14117-2019.pdf) asks for no test above 3 GHz and expects body and case to shield. Ours is 5.8. Rule: stay outside the fence unless doctor and maker agree |
| Planes | 38 V/m in the beam. Large planes are [tested](https://ecfr.io/Title-14/Part-25/Appendix-appendix-l-to-part-25) for a mean of 160 to 200. Gliders and balloons are not: ask for a closed air zone |
| Birds, bees | [Sparrows](https://ssi.org/wp-content/fbs/ssisp_v06n02_1986/3) spent 7 days in up to 250 W/m2: how they fed did not follow the strength. [Bees](https://www.osti.gov/biblio/6600584): no harm seen from 10 to 500. Both at 2.45 GHz, not ours. Flying into the net is the larger risk (G) |
| Lightning | About 41 strikes a year on half a field (G). Steel posts lead it down. Diodes break at 7 V, so many may die around each strike |

**Farming:** hay, sheep and berries. In [field studies](https://link.springer.com/article/10.1007/s13593-022-00783-7), grass crops kept their yield and berries gained with a fifth less light. Maize lost over half at 40% less. Lanes are 3 m wide: no large harvesters.

### Control house and battery
- The beam pauses twice a day, 1.8 hours each, and up to 72 minutes in the Earth's shadow. Half a field needs 19 MWh: four boxes, about 3 million euro. [Price](https://www.energy-storage.news/global-energy-storage-cost-reductions-slow-sharply-in-2026-as-lithium-ion-prices-rise-bnef/): Europe pays about double China's 75 dollars for each kWh.

### Against solar panels
- The land of half a field, full of panels: 225 MW mean, **26 times more**, for 1,190 million euro.
- For each watt of mean power: net 36 euro, panels 5.3, panels with a battery for the night 7.5.
- Only near 10 W/m2 does the net alone come close (8.3), and that is the public limit.
- What it offers: power at night and in winter, over land with light and rain.

### Already built

| Place | Net | Result |
|---|---|---|
| [Goldstone](https://ntrs.nasa.gov/citations/19760004119), 1975 | 24 m2, 1.54 km away | 30 kW, over 80%, in a beam up to 1,700 W/m2 |
| Hyogo, 2015 | 2.6 x 2.3 m, 55 m | 335 W, 5.8 GHz, 42% whole |
| [Maryland](https://www.nrl.navy.mil/Media/News/Article/3004608/nrl-conducts-successful-terrestrial-microwave-power-beaming-demonstration/), 2022 | 1 km | 1.6 kW, 10 GHz |

Japan: from the [review](https://alert5.com/wp-content/uploads/2021/04/09318744.pdf). Goldstone's beam was over 400 times stronger than ours. No large net was found tested at our strength.

## 3. Parts of one bay (two modules, 45 north)

| Part | mm | Number | State |
|---|---|---|---|
| Front / back post, zinc steel C | 100 x 50 x 15 x 2, 4,000 long / 120 x 60 x 20 x 2, 6,259 long | 1 / 1 | sold today |
| Brace, rafter, 3 purlins, 6 struts | 3,600, 3,100, 6,048, 3,000 long | 11 | sold today |
| Wire mat | 3,024 x 3,024 | 2 | made to order |
| Antenna net | 3,024 x 3,024 | 2 | must be invented |
| Diode | under 1 x 1 | 882 | sold today, 100 times too dear |

## 4. Drawing sheets, true sizes in mm
- G1 Field: 3,187,000 x 5,157,000 (half), 6,375,000 x 10,310,000 (full)
- G2 Block: 290,300 x 293,600
- G3 Rows from the side: step 4,893, lane 3,024, edges 2,000 and 4,377
- G4 Bay: 6,048 x 3,024
- G5 Cell: 144 x 144, step 36
- G6 Cut: gap 13, film 0.125, wire 0.4 every 4
- G7 Posts: 2,000 deep; G8 Electric path, no scale
- G9 Guide station: dish 3,700, mast 6,000
- G10 House for three people: 30,000 x 12,000 x 4,500; battery box 6,058 x 2,438 x 2,896
- G11 Test field: 96,770 x 97,860

## 5. Not solved
- A net measured at 0.3 to 4 W/m2, dry, wet and with ice.
- A diode for 0.04 euro.
- Thin film for 25 years of sun and hail.
- Diodes also send waves at 11.6 GHz, strength unknown.
- Real price offers.
