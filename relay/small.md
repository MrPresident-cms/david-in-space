# The small version: steps that a small team can really do
Run `small.py`; all numbers are in `small.json`. (D) read on the linked page, (T) only the title of the page seen, (M) from memory, not checked, (C) calculated, (G) our guess. Prices: 23 December 2026, 1 dollar = 0.86 euro (G).

**The smallest useful thing is a 100 mm tile that sends 50 W of microwaves for each kg, also after ten hot and cold rounds: 4,000 to 23,000 euro (G). No small version can send useful power from high orbit. Start with the table: about 180 euro.**

| Step | Goal | Pass or fail | Money (G) | Time (G) |
|---|---|---|---|---|
| A Table | whole chain, every loss measured | one blink a minute for 30 minutes, sender fed only by the light beam | 180 to 650 euro | 3 weekends |
| B Tile, 100 mm | light in, microwaves out, light weight | 50 W/kg after 10 rounds | 4,000 to 23,000 euro | 9 to 15 months |
| C Film in orbit | film opens, its own cells feed one tile | signal 10 dB above noise on 3 passes | 3.6 to 8.5 million euro | 3 to 4 years |
| D1 Panel, 20 m | first lamp lit from orbit | 40 mW on the ground | 28 to 160 million euro | after C |

## A. The table
**Chain:** Sun, solar cell 1, red LED, 0.5 m of air, solar cell 2, store, radio board, 10 cm of air, receiver, LED.

| Kept at each step (first guess, measure it) | Table | mW left |
|---|---|---|
| Sun to electricity | 14% | 898 |
| Electricity to LED light | 34% | 305 |
| Light that lands on cell 2 | 40% | 122 |
| Light to electricity | 18% | 22 |
| Store | 60% | 13 |
| Electricity to radio | 17% | 2.2 |
| Radio over 10 cm | 19% | 0.42 |
| Radio to electricity | 45% | 0.19 |

The table keeps about 0.003% (C). Our big chain: collectors 0.24%, sunlight on the relay itself 2.6%, year mean at the socket (C, hoped parts).

| Parts for A1, the signal version | Euro (G) |
|---|---|
| 2 solar cells, 6 V, 1 W, 110 x 60 mm | 16 |
| Red LED with lens, resistor, card tube | 15 |
| Charge board and supercapacitor | 20 |
| 2 LoRa boards for 868 MHz, CE marked, for example Seeed Wio-E5 or Dragino LA66 | 60 |
| 2 multimeters | 40 |
| Wire, clamps, black card | 25 |
| **Sum** | **176** |

- **A1:** the radio carries a message. The receiver has its own battery and lights its LED.
- **A2:** the radio energy itself lights the LED. Add a [harvest board, 413.96 euro](https://www.digikey.at/en/products/detail/powercast-corporation/P21XXCSR-EVB/9385201) (D), and antennas, 60 (G). The shop does not name the band, so ask first. [Another board](https://www.powercastco.com/hubfs/Powercast%20P2110-XX-EVB%20Datasheet-1.pdf?hsLang=en) has an 868 MHz input and an LED (D), price not found.
- **A3, cheaper:** a [desk reader for 865 to 868 MHz, 219.93 dollars](https://store.gototags.com/gototags-e310-uhf-rfid-desktop-usb-reader-eu/) (D), and tags that glow. About 250 euro with tax (G). It runs on USB power and shows only the last step.

**Do it:** 1) Measure volt and ampere at both cells in the Sun. 2) Note the current of cell 2 in full sun, then under the LED. 3) Let the store fill, then send for 2 seconds. 4) Read the signal strength on the second board at 1, 2 and 4 m. 5) Block the light. The blinking must stop once the store is empty. Repeat three times.

- **Tools:** screwdriver, clamps. **People:** 1 or 2.
- **Permit:** none expected. The EU rule for 869.40 to 869.65 MHz allows 500 mW for 10% of the time (M; [Romanian text](https://www.ancom.ro/en/uploads/links_files/RO_IR01_SRD_nespecifice_RED_V3_en.pdf), T). We use 25 mW for at most 316 seconds an hour (C). Keep the supplied antenna. Ask for the EU declaration. No 915 MHz kit.
- **Risks:** nobody looks into the LED lens. No lasers, no mains wiring, no oven parts. Radio at 10 cm: 0.3 W/m2, public limit 4.3 (C, limit M).
- **It proves:** the bookkeeping. It proves nothing about weight, heat or a wide beam.

## B. One real tile
**Take 100 mm, not 60.** Space cells are sold as [80 x 40 mm](https://satsearch.co/products/azur-space-triple-junction-solar-cell-3g30c-advanced-8-by-4-cm) (T); two fit on 100 mm, none on 60.

| 100 mm tile | Weight | Microwaves for each kg |
|---|---|---|
| [Jaffe, tested](https://drum.lib.umd.edu/handle/1903/14811) | 219 g | 5 W |
| Our goal, like the [Caltech tile](https://chic.caltech.edu/publication/a-lightweight-tile-structure-integrating-photovoltaic-conversion-and-rf-power-transfer-for-space-solar-power-applications/) in weight | 15 g | 48 W in our sum, so 50 is a hard goal |
| Big design, hoped | 2 g | 400 W |

- **Parts (G):** boards 1,500 to 5,000 euro; cells 600 to 2,000 ([AZUR SPACE](https://www.azurspace.com/en/products/space-products/), Germany, price on request); amplifier chips 300 to 1,500; lamp and measuring 1,000 to 6,000; vacuum 0 to 6,000; travel 500 to 2,500.
- **Tools:** microwave meter, antenna room, sun lamp, fine scale.
- **Where:** first the electronics faculty of the Technical University of Cluj-Napoca, which [does radio research](https://research.utcluj.ro/tl_files/research/Research%20Domain/ETTI/IntraSAT_PaladeTudor.pdf) (T). Vacuum chambers: [ESA](https://education.esa.int/test_opportunities_timeline/), [Royal Institute for Space Aeronomy, Brussels](https://engineering.aeronomie.be/facilities/clean-room-with-thermal-vacuum-chamber) (T), [UPC Barcelona](https://nanosatlab.upc.edu/en/facilities-folder/thermal-and-vacuum-chamber-tvac) (T). No public price found.
- **Limit of the test:** the ESA chamber goes from -60 to +100 °C (D). Our sheet should see -188 to +123.
- **People:** one electronics lecturer, two or three master students. David: money, partners, schedule.
- **Permit:** at 5.8 GHz in the open only 25 mW is free (M). So send into a closed test room.
- **Risks:** heat, glue, no free hands at the university.
- **It proves:** the number that decides the whole relay.

### Who helps students in Europe
| Programme | State on 23 December 2026 |
|---|---|
| [REXUS/BEXUS](https://education.esa.int/rexus_bexus_schedule/), rocket and balloon | Cycle 18 closed on 8 October 2026 (D). Next call probably June to October 2027 (G, from two earlier years). [Open to ESA member states](https://www.esa.int/Education/Rexus_Bexus/Ready_to_Launch_Your_Experiment_Apply_Now_for_the_new_cycle_of_the_REXUS_BEXUS_Programme) (D); Romania and Belgium are members (M) |
| [ESA Test Opportunities](https://education.esa.int/test_opportunities_timeline/) | Up to 20 working days of shaker and vacuum. Apply 4 months before, with a university letter (D). Ask whether a tile counts |
| [Fly Your Satellite](https://www.esa.int/Education/Call_for_Proposals_Fly_Your_Satellite) | No open call or date found. Ask ESA |
| Romanian and Belgian space agencies | No open student call found. Ask both |

A tile fits the balloon best: strong sun, thin cold air, some hours. A university team must apply.

## C. A film from a CubeSat
| Craft | Size, weight | Film | Cost |
|---|---|---|---|
| [NanoSail-D2](https://www.eoportal.org/satellite-missions/nanosail-d2), 2010 | 3U, 4 kg (M) | 10 m2 (M) | no source found |
| [LightSail 1 and 2](https://en.wikipedia.org/wiki/LightSail) | 3U, 5 kg (M) | 32 m2 | 7 million dollars for both, 10 years (D) |
| [ACS3](https://www.nasa.gov/mission/acs3/?linkId=569603002), 2024 | 12U, 16 kg (M) | 80 m2 (M) | total not found |

**Ours:** 16U, 22 to 24 kg, film 7 x 7 m, booms 5 m, thin cells, one 100 mm tile.

| Part | Thousand euro (G) |
|---|---|
| Bought platform, for example [EnduroSat 16U](https://endurosat.com/cubesat-store/cubesat-platforms/16u-cubesat-platform): 11.5 kg, 10.3U free (D), price on request | 600 to 1,500 |
| Booms and film | 500 to 1,500 |
| Cells and tile | 150 to 500 |
| Eight people, three years | 1,000 to 1,700 |
| Tests | 100 to 300 |
| Launch, launch box, transport | 350 to 700 |
| Permits, law, insurance | 40 to 200 |
| Ground station and control | 30 to 150 |
| **Sum with 30% reserve** | **3,600 to 8,500** |

A student version (3U, 10 m2) could cost 0.6 to 2.2 million euro with free student work.

- **Launch price:** SpaceX asks [350,000 dollars up to 50 kg, then 7,000 a kg](https://newspaceeconomy.ca/2026/02/27/spacex-rideshare-pricing-as-of-february-2026-what-it-costs-whats-included-and-how-buyers-budget-a-mission/) (D, February 2026).
- **Is the ride frozen?** Reported, not confirmed. [SpaceQ](https://spaceq.ca/spacexs-rideshare-freeze-what-it-means-for-the-smallsat-market-and-canada/) (August 2026) says that shared flights after late 2028 are not booked, and that SpaceX gave no statement (D). [Exolaunch](https://www.silicon.co.uk/press-release/exolaunch-procures-launches-on-spacex-falcon-9-rideshare-missions-through-2028), Berlin, bought flights through 2028 (T). In November came a report on a [wholesale model](https://www.advanced-television.com/2026/11/24/spacex-shifts-to-wholesale-rideshare-model/) (T). Our three years end after 2028. So ask brokers now. Small rockets cost 15,000 to 25,000 dollars a kg (D, SpaceQ): 0.3 to 0.5 million euro for 24 kg.
- **Signal:** 1 W from the tile gives a 1.2 m dish 49 dB above noise at 550 km (C). Easy. As power it is nothing: one AA battery would take 59 million years to fill.
- **Radio permit:** ANCOM in Romania, then the ITU. Amateur bands only for non-commercial work (M). Start two years ahead (G).
- **Law and insurance:** Belgium has a [space law](https://www.belspo.be/belspo/space/beLaw_en.stm) with a state permit (M). For Romania, ask the agency. No insurance price found.
- **Debris:** plan to be down within 5 years ([American rule](https://docs.fcc.gov/public/attachments/FCC-22-74A1_Rcd.pdf), T; ESA has the same goal, M). An open film falls from 550 km in weeks to months. **A stuck film stays 5 to 49 years** (C, simple air model). At 500 km still 2 to 21. So carry a second brake.
- **It proves:** a thin film with cells opens and works in space. It does not prove the 145 m boom.

**A sceptic will say:** "Caltech [sent power without wires in orbit](https://arxiv.org/html/2401.15267v1) in 2023, and Japan's IKAROS flew a 14 m sail with thin cells in 2010 (M). What is new?" Only film, cells and tile in one sheet, with open data. If B fails, do not build C.

## D. The first panels
| Side | Boom | Weight: hoped / 1,500 g/m2 | Microwaves | W/m2 from 550 km | W/m2 from 36,000 km | Cost, million euro (G) |
|---|---|---|---|---|---|---|
| 10 m | 7.1 m | 140 / 270 kg | 8 kW | 0.001 | 0.0000002 | 14 to 54 |
| 20 m | 14.1 m | 280 / 800 kg | 32 kW | 0.016 | 0.0000035 | 28 to 160 |
| 49 m | 34.6 m | 1.3 / 4.4 t | 193 kW | 0.57 | 0.00013 | 64 to 440 |
| 205 m | 145 m | 13.7 / 68 t | 3,400 kW | do not send at full power | 0.039 | 410 to 960 |

- **20 m is the right first panel.** [DLR built 14 m booms](https://scispace.com/pdf/lightweight-deployable-booms-design-manufacture-verification-3mngcu5x3w.pdf). From 550 km a 3.6 m dish should get 0.09 W, enough for a small LED, for under 3 minutes a pass (C). It also tests the guide signal and the common beat.
- **49 m:** longer booms, many strips, a small tug. Too heavy for a cheap shared ride.
- **205 m:** 145 m booms, a whole large rocket, high orbit. Corner ties come with the second panel.

## What can never work in small
The spot on the ground is 2 x wave x distance / width. For 20 m from 36,000 km: 2 x 0.0517 m x 37,100,000 m / 20 m = 192 km wide. Half the width gives a quarter of the power on four times the area: 16 times weaker.

| Sender in high orbit | Sends | A 10 m dish gets (C) |
|---|---|---|
| Tile 100 mm | 0.8 W | 0.0000000000002 W |
| Panel 20 m | 32 kW | 0.0003 W |
| Panel 205 m | 3.4 MW | 3 W |

So one 205 m panel is a test, not a power station. Power for the grid needs the full plate.

## Do this next
1. January: build A1 and put the loss table on GitHub.
2. January: send the faculty in Cluj one page about the tile.
3. June 2027: enter the balloon call, if a university leads.

## Not solved
We asked nobody for a quote. Check the points marked M before buying or sending. Our air model gives LightSail 2 at most 0.7 years; it stayed 3.4. So open films may stay 4 or more times longer than we say.
