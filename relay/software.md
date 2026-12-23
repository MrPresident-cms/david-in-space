# Software for the control room
**Yes, we need software, and most of it exists for free. Start with Yamcs. What nobody sells is the part for one plate of 105 million sending tiles and its field on the ground.**

A control room has four jobs: talk to the craft, show its state, know where it flies, and practise with a pretend craft.

Licences and users are from memory, (T) = only a page title seen. The links for Open MCT, F Prime and Orekit were not opened. Read the licence file first. We installed nothing. 23 December 2026.

| Tool | Licence | Who uses it | What for here |
|---|---|---|---|
| [Yamcs](https://github.com/yamcs/Yamcs) | AGPL 3; [paid version](https://yamcs.org/enterprise/) exists | Made by Space Applications Services, Belgium. A [space station project](https://iafastro.directory/iac/archive/browse/IAC-16/B6/1/35014/) and [DLR](https://elib.dlr.de/216849) wrote about it (T) | Main server: receive, store, warn, send commands |
| [OpenC3 COSMOS](https://github.com/OpenC3/cosmos) | AGPL 3 in version 6. [Version 7](https://newreleases.io/project/github/OpenC3/cosmos/release/v7.0.0) is out: check again. Paid version exists | Satellite teams, test benches | Second choice, also for the lab bench |
| [NASA Open MCT](https://github.com/nasa/openmct) | Apache 2.0 | NASA | Pretty screens in the browser. No commands alone |
| [NASA cFS](https://github.com/nasa/cFS) | Apache 2.0 | NASA missions | Software on board |
| [F Prime](https://github.com/nasa/fprime) | Apache 2.0 | JPL, the Mars helicopter | On board, easier for a CubeSat |
| [NOS3](https://www.github.com/nasa/nos3) | NASA open source licence | NASA small satellites | A whole pretend satellite with cFS |
| [GMAT](https://www.nasa.gov/smallsat-institute/space-mission-design-tools) | Apache 2.0 | NASA | Plan orbits, with windows and menus |
| [Orekit](https://www.orekit.org) | Apache 2.0 | European agencies and firms | Orbits inside our own programs |
| [Basilisk](https://www.hanspeterschaub.info/bskMain.html) | ISC | University of Colorado | Turning, engines, sunlight push |
| [SatNOGS](https://wiki.satnogs.org/) | open source, several licences | Volunteers with small ground stations | Hear real satellites |

Large agencies and companies also have closed tools. We do not need them now.

## What is missing for us
1. **A tile map.** No screen shows millions of tiles. We need one picture for each panel, with groups of tiles as dots.
2. **The guide signal page.** Is the common beat there? How much power lands inside the fence?
3. **The stop chain.** The field ends its signal and the beam ends. That must work without this software and without a person.
4. **Nine panels as one craft:** gaps, ties, engines, the two turns a day.
5. **The film model.** Basilisk knows stiff bodies and simple bending parts, not our loose sheet.
6. **The electricity side.** Grid firms use other systems. Someone must join them.
7. **Safety from intruders.** Signed commands, two people for each risky command.

## A control room at home this month
**Hardware:** the laptop you have (16 GB memory is comfortable) and, if you like, a second screen, about 100 euro used (our guess). Software: 0 euro.

| Step | Hours (a beginner, our guess) | Done when |
|---|---|---|
| 1. Install Java, Python and Git. On Windows use WSL | 2 | all three show their version |
| 2. Get the Yamcs "quickstart" project, start it, start its small Python simulator | 2 | numbers move in the browser at localhost:8090 |
| 3. Learn: one chart, one warning, one command | 3 | a warning turns red when you cross a limit |
| 4. Write down our craft: about 30 values for each of 9 panels (power, heat on three layers, tilt, gap, tiles alive) | 6 | the list loads without a fault |
| 5. Change the simulator: feed it the day table from `relay/power.json` (24 hours in 24 minutes) | 8 | the power falls to almost zero in both turns |
| 6. Screens: plate, field, orbit | 5 | a friend finds the hottest panel in 10 seconds |
| 7. Practise three faults: panel dead, guide signal lost, shadow | 4 | each fault is seen within 60 seconds and written in a log |
| **Sum** | **30** | |

**Pass or fail:** a person who did not build it finds 3 of 3 faults within 60 seconds each.

**Later:**
- NOS3 with a more real satellite: 10 to 20 hours, Linux needed.
- A SatNOGS station with a [fixed antenna](https://wiki.satnogs.org/No_rotator), a small computer and a USB radio, 150 to 250 euro (our guess). It only listens, so it needs no sending permit.
- Join it to the table model: the LoRa receiver of step A1 sends its real numbers to Yamcs.

**Do first:** steps 1 to 3, one day. Do not open the control room to the internet.

- **New rule (23 December):** short gaps in the guide signal under 0.1 s must not switch the beam off. About 12 grains of 1 mm cross each beam every second, and a rock of 10 m shades the relay for 0.03 s (`cloud.py`).
