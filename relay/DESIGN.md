# Relay station: the one design everybody uses (lead, 23 December 2026)
Source files: structure.md/.json, power.md/.json, assembly.md, ground.md, chain.py/.json (joins them). If you find that a number here can not be right, say so with the sum. Do not quietly use another.

## Plain words
Nine square sheets fly side by side 35,786 km up and work as one plate, 616 m wide. The Sun side is covered with solar cells. They work with sunlight alone, and also take the laser light of the collectors. Each little tile of 60 mm makes its own electricity and turns it into microwaves at once. Millions of tiles keep the same beat, so all these weak waves add up to one wide, weak beam towards one fenced field on the ground. Without the guide signal of the field the tiles lose the common beat and switch off. The beam is below 4 W/m2 in the middle (public limit 10, sunlight 1,000).

## Sizes (mm)
- Plate 3 x 3: 616,000. Panel 205,000 x 205,000, gap 500. Later perhaps 4 x 4 or 5 x 5.
- Core in the middle of each panel: opening 12,000 wide, body 1,600 wide, about 2,500 tall. Four boom drives, four strip spools (1,710 wide, 2,500 tall when packed), small engines, 4 small argon bottles, computers, small battery.
- Four booms, 145,000 long, corner to corner like an X. Cross-section 440 x 390, two carbon half shells glued at the lips (45), wall 0.5, 1.18 kg/m. Rolled flat: 698 wide, coil 760. A silver heat roof 900 wide on both faces.
- Sheet: about 156 strips fit (164 without the 12 m opening), each 2,500 wide, up to 205,000 long, hanging between boom lines. In each strip two carbon tapes 10 x 0.1 carry the pull (0.3 N/m). Springs of 100 travel at the ends. Rings on the boom every 10,000. A carbon rib (30) every 2,500.
- Tile 60 x 60: 2 x 2 antennas of 24 x 24 at 30 spacing on both faces, one amplifier chip (about 5 x 5, 0.3 thick) on a graphite disc of 30, gap line 0.6. Unfolded sheet 2.1 thick (two gaps of 1.0 held by thin ribs), pressed flat 0.13 to 0.42, 0.20 in the plan.
- Layers from the Sun side: clear lacquer 10 um, solar cell 3.6, aluminium front antennas 4, polyimide 12.5, gap 1,000 with ribs, middle foil aluminium in polyimide 15.5, chips and graphite, gap 1,000, aluminium back antennas 4, dark polyimide 25.
- Corner head 300 x 300 x 120, aluminium 7075, 4 kg, four make a ring: cone and pin, three hooks of 50 N, a 2 mm Vectran rope of 6,000 on a winch, steel cable coil as spring, plug with 24 pins (data, 500 W emergency power). Nine panels: 4 inner rings of four, 8 pairs at the edge.

## Numbers
- Weight of one panel: about 13.7 t with a sheet of 200 g/m2 (hoped for). With parts of today 84 t (separate cells and measured antenna sheets) up to 926 t (the only tile tested that does both jobs). One panel per New Glenn 9x4 (planned rocket, about 14 t): at the very limit. Nine flights.
- Heat: lit face 113 to 123 C, middle 86 to 96, back 47 to 53. Shadow of the Earth: minus 188. About 90 shadows a year, 72 minutes at most.
- Power at the socket (corrected by ground.md: a diode turns weak waves into less power). Full field: best 15.6 MW, mean 12.0. **Half field, our choice: best 11.6, mean 8.7 MW, of which 7.0 from the relay's own cells and 1.7 from 24 collectors.** One new collector: 0.1 MW in the best hour (old number 0.5). With the 42% measured in Japan the full field gives 8.4 mean.
- Quarter turn twice a day, 2 hours each. No beam for about 3.7 hours a day. Edge bends 0.46 m.
- Field on the ground at 45 north: full 6.4 x 10.3 km (66 km2). Half of it, 3.2 x 5.2 km (16.4 km2), keeps 72%. Middle 3.9 W/m2, below 1 W/m2 from 1.9 km.
- The beam: 5.8 GHz, wave 52 mm.
- Ground net: dipole or patch every 30 to 36 mm, tilted towards the relay.

## The field stands in a desert (David, 23 December)
- Example place: 24.5 north, 48.5 east, As Summan plateau, Saudi Arabia. Nobody has been asked. desert.md.
- Half field 3.1 x 3.5 km, 10.7 km2, best 11.4, mean 8.6 MW, relay 61 degrees high, tilt 29 degrees, row step 3.4 m. Purlins 2.2 mm (middle) and 1.5 mm (edge).

## Decided after assembly.md
- Orbit tilted by 3 degrees: 78 shadows a year, not 90. 40 kg of argon a panel each year.
- Sunlight swings the plate 3.9 degrees east and west every day. We let it swing (holding it costs 2.1 t of argon a year). Needs a permit nobody has.
- Argon for 3 years at launch (panel 13.56 t with its holder). Refuelling, 2.6 t every 3 years, belongs to the design.
- Corners must meet within 0.15 m along the edge. The boom's root screw must also trim sideways. Last metre at 2 mm/s on ropes.
- Core engines lean 30 degrees, so that the gas passes over the sheets.
- The hot lit face (123 C): lacquer of 25 um would help but does not fit. Open.

## Rules
Honest labels everywhere: flies today / tested on the ground / must be invented. Calculated, documented, guess. "Should", "is meant to". No weapons, no engine design, no recipe for lasers or for the beam electronics. Reuse what exists: the collector (sim_next/js/craft-leaf.js, craft-near.js, craft-film.js), book tools (book/bk.py), the scene "Power to Earth" (sim_next/js/scenes.js id 'power', js/craft-stations.js, js/beams.js, js/ascent.js goId('field')).
Small and cheap comes first: David wants a small version that can really be made.
