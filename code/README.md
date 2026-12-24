# The programs

```
pip install -r requirements.txt      # in the main folder: numpy, scipy, matplotlib
cd code
python3 run_all.py                   # the quick ones, about one minute
python3 run_all.py all               # all of them, about seven minutes
python3 run_all.py stick.py          # only one
```

You need Python 3.12 or newer (we tested 3.13). You also need Node 20 or newer (we tested 22) for the `.mjs` and `.js` files, and gcc for the `.c` files. Start every program from inside its own folder. Where we published a result file, `run_all.py` compares your numbers with ours (folder `expected/`). A “no” is worth more to us than a “yes”: [tell us](https://github.com/MrPresident-cms/david-in-space/issues/new?template=3-wrong.yml).

| Program | What it does | How long | What it needs |
|---|---|---|---|
| [heat_rays.py](heat_rays.py) | Rays of heat between the film and the cooling wings. heat2.py uses it | under 1 s | numpy |
| [heat2.py](heat2.py) | Cooling of the laser frame: eight ways, weights, hottest plate. Old collector of 245 m | 20 s | numpy, scipy, calc.json, old_245m/ |
| [weight.py](weight.py) | Weights, sway on the rocket, folding, booms. Old collector of 245 m | 33 s | numpy, scipy, calc.json, path.json, old_245m/ |
| [power2.py](power2.py) | Relay near the Earth, field on the ground, light for the Moon. Old collector of 245 m | 58 s | numpy, scipy, calc.json |
| [trip2.py](trip2.py) | Loads the trip simulator (Earth, Moon, Sun, shadow, small engines). trip2.c does the sums, trip2.py is the door to it | 2 s | numpy, gcc, trip2.c, calc.json |
| [thermal.py](thermal.py) | Temperature of every main part in every step. Plan of today, 205 m | under 1 s | path.json, design.json |
| [mission_calc.py](mission_calc.py) | Loads, launch and trip of the design book. Plan of today, 205 m | 1 s | numpy, scipy, design.json, path.json, trip_check.json |
| [novelty_calc.py](novelty_calc.py) | Findings F-01, F-02 and F-03: heat in thin films, best size of a cell | 2 s | numpy, scipy |
| [unique_calc.py](unique_calc.py) | Finding F-04: beam push, sunlight and shine | 31 s | numpy, scipy |
| [supply_business_calc.py](supply_business_calc.py) | Supply, cost and votes, with finding F-07. First plan, 700 m | 3 s | numpy, scipy |
| [engineering_calc.py](engineering_calc.py) | Finding F-08 and the hard engineering questions of the first plan, 700 m | 65 s | numpy, scipy, heat_film.json |
| [safety_calc.py](safety_calc.py) | Safety questions of the first plan, 700 m | 92 s | numpy, scipy |
| [stick.py](stick.py) | Finding F-09: how hard the film sticks in its roll, 100,000 tries | 5 s | numpy, scipy |
| [jury.py](jury.py) | A second, separate check of findings F-01, F-02, F-03 and others | 5 s | numpy, scipy |
| [jury_edge.c](jury_edge.c) | Finding F-10: how a dead flat sheet turns in a low orbit. Here a short example of 9 days, the finding used 90 | 7 s | gcc |
| [near_far.py](near_far.py) | The same film far away or near the Earth: which gives more power | under 1 s | nothing else |
| [fly.mjs](fly.mjs) | The full mission, 1,000 times with random bad luck. Uses missionlab.js, physics.js, trip.js, late.js, path.js | 1 s | node |
| [simlab.js](simlab.js) | The models of the Simulation lab (finding F-06). The website uses it. Here we only load it | under 1 s | node |
| [near-or-far/model.py](near-or-far/model.py) | The near-or-far study. Run it first, the four below read its result | 4 s | numpy |
| [near-or-far/law.py](near-or-far/law.py) | The rule behind it | 1 s | numpy, scipy, near_far.json |
| [near-or-far/cases.py](near-or-far/cases.py) | Special cases | under 1 s | numpy |
| [near-or-far/check_independent.py](near-or-far/check_independent.py) | The same questions with other methods | 1 s | nothing else |
| [near-or-far/figs.py](near-or-far/figs.py) | Draws the pictures | 4 s | matplotlib |
| [original/chain.py](original/chain.py) | From sunlight to the socket | under 1 s | ../site/arc-one/data/why.json |
| [original/field.py](original/field.py) | The field on the ground | 1 s | scipy |
| [original/lost_one.py](original/lost_one.py) | What one lost collector changes | 5 s | numpy |
| [original/old3.py](original/old3.py) | Three older results, calculated again | 2 s | numpy, scipy |
| [original/reserve.py](original/reserve.py) | How much reserve pays | 29 s | numpy, original/chain.py |
| [original/shadow.py](original/shadow.py) | Shadows of a swarm | 25 s | numpy |

Times are from a small computer with 2 cores.

## The other files
- `design.json`, `model.json`, `trip_check.json`: the collector of today (205 m), as the design book uses it. `model.json` is what `site/arc-one/js/sizemodel.js` gives for it.
- `calc.json`, `path.json`: the old collector of 245 m, and the path of the rocket.
- `old_245m/`: helpers for the sums of the old collector. Do not use their numbers for the plan of today.
- `heat_film.json`: a result of an earlier heat sum that `engineering_calc.py` reads.
- `expected/`: our own results.

Many programs were written for an older plan (700 m or 245 m). The table says which. The formulas still hold, the sizes do not.
