![Bands of orbits woven round the Sun](img/weave.jpg)

# The Weave

**Thousands of orbits round one star, in almost every plane, and no two ever cross.**

**[See it in 3D](https://davidinspace.com)** · **[Paper 1: the orbits (draft)](paper/kepler-orbits-that-never-cross.pdf)** · **[Paper 2: a swarm on them (draft)](paper/a-swarm-on-orbits-that-never-cross.pdf)** · **[Programs](weave/README.md)** · **[Simulator](https://davidinspace.com/sphere/)** · **[Tell us what is wrong](https://github.com/MrPresident-cms/david-in-space/issues)**

## The rule
Whoever climbs flies a little closer to the Sun. Whoever sinks flies a little farther out.

In symbols: all orbits share one size p, and an orbit with normal **n** gets the eccentricity vector **e** = F (**z** × **n**). F may grow with the tilt, as it does in our pictures. Then two orbits with a tilt below 90° never meet, every two are linked like a chain, and through every point of a thick shell runs exactly one of them. The [paper](paper/kepler-orbits-that-never-cross.pdf) proves it, and shows that every such orbit is a straight line in disguise.

**Run it again:** `cd weave && pip install numpy scipy sympy z3-solver && python3 run_all.py`. GitHub does the same after every change: [see the last runs](https://github.com/MrPresident-cms/david-in-space/actions/workflows/weave.yml).

**Checked by a proof machine:** Lean 4 has verified the main theorems step by step, over all real numbers. [What exactly](weave/proof/LEAN.md). It checks the logic. It does not check if the result is new, and no human expert has read it.

**The exact limit.** How far apart can K linked orbits of one size stay? For large K the best possible smallest gap is 1.9046 e / √K (e is the largest oval-ness, sizes in units of p). A slightly twisted honeycomb of lines reaches it, nothing can beat it. [Proof](weave/proof/best_constant.md). Lean has checked only the twisted lines, not the upper limit, and no human has read it.

## What we calculated with it
| | |
|---|---|
| 10,000 rings, placed like the seeds of a sunflower | the closest two keep 134,000 km between them |
| The same, pushed out of shape by light and heat | still 133,800 km (400 rings calculated, the others filled in between) |
| Two wheels that follow each other on one ring | as near as 12,500 km: the tightest place |
| Solar wheels 50,000 km wide on them, between Mercury and Venus | 78% of all sunlight hits a wheel |
| 300 wheels flown for 4 laps in the moving shade of all rings, with five planets pulling, steered only by sunlight | at most 516 km toward or away from the Sun, 176 km along the path, none lost (repaired program `hold_fixed.c`) |
| One whole ring, 7,708 wheels at once, some of them broken | fetched within 30 days, ten broken wheels break about one more. After 60 days each one breaks more than one, and it never stops |
| The same strips hold the place, turn the wheel to the Sun and cool it, with sensor errors | 5,000 rings: works, at most 611 km off (40 wheels, 2 laps). 10,000 rings: only just, 1 of 40 lost |
| The same without steering | up to 2.2 million km off after 300 days |

## An error we found in our own work
On 24 December 2026 we found that our steering program gave a wheel its full push even in total darkness. With honest darkness the first flight plan **lost 24 of 300 wheels**. The numbers we showed before (1,740 km) were wrong. The new plan sets the strips to a share of the light that is really there and keeps a reserve: it plans with 65% of the push, 150% is possible. With it no wheel was lost. Old program and old plan are kept: `./hold rule=0 cb=1 alpha=.2`.

The same day we found a second error: the program stepped over narrow shadows, so the flight plan was partly wrong. It said 2,879 km where it should say 516 km. `hold.c` is the old program, `hold_fixed.c` the repaired one.

**We asked a critic to break it.** Another AI attacked the Weave. Every point was calculated again, then a separate referee checked the answers. The verdicts are in [weave/attack](weave/attack/).

## What is not solved
- Steering dead for 20 days: some wheels are lost. The push of the heat must be known to about 5%.
- No human expert has checked it. AI programs made it, other AI programs attacked it.
- Bob Jenkins showed nested orbits that never meet, for a Dyson swarm, [before us](https://burtleburtle.net/bob/scifi/dyson.html). Our proof for all tilts, the exact limit of his family, the lines and the law for the room: we did not find them in older work, but our search was short.
- Broken parts, all wheels at the same time, and the net of cables together with everything else.
- The rings are the result. The sphere is only one use of them.

## How you can help
1. Find two rings that cross.
2. Find an older paper with the same family of orbits.
3. Run [our programs](weave/README.md) and tell us if you get other numbers.
4. Tell us where else such orbits could be useful.

## Where it came from
We began with **Arc One**, a plan for the first piece of a Dyson swarm. It taught us mostly what does not work, and it asked the question behind The Weave. Everything is still here: [the old front page](ARC-ONE.md), its [problems](problems), [findings](findings), [fails](fails), [reviews](reviews) and [programs](code/README.md).

## Who made this
David Cismas, a business student in Cluj-Napoca, asked the questions and made the choices. The sums, the programs and most of the text were made with an AI (Claude, by Anthropic).

## Licence
Code: MIT. Text, drawings and data: CC BY 4.0.

## Credits
The Earth pictures in the films and in Arc One are the files earth-blue-marble.jpg (NASA Blue Marble) and earth-water.png from the open package [three-globe](https://github.com/vasturiano/three-globe) by Vasco Asturiano, MIT licence. 3D: [three.js](https://threejs.org), MIT.
