![David says hello: we are trying to build the first piece of a real Dyson swarm, and you can help](img/welcome.png)

# David in Space

**An open project to plan and build the first piece of a real Dyson swarm:** machines that catch sunlight in space and send the power to where people need it. Everything is open: the plan, the code, the drawings, the mistakes.

**[See it in 3D](https://davidinspace.com/arc-one/)** · **[Pick a problem](#pick-a-problem)** · **[Findings](#findings)** · **[Fails](#fails)** · **[Scoreboard](SCOREBOARD.md)**

## Where we are
We are at the third version, and it exists only on paper.

| Version | What it was | Why we changed it |
|---|---|---|
| 700 m | 110,088 collectors, 21 to 26 million km away | The laser beam gets too wide on such a long way, the air cannot take 125,100 rocket flights, and the booms do not fit in a rocket |
| 245 m | One collector, 1.5 million km away, two on each rocket | Eight things failed at once: too heavy, too hot, and the last argon boiled away before it could stop |
| **205 m, today** | One on each rocket. The rocket throws it straight away from the Earth, the film opens on day 1 to 3, and it arrives after about six weeks. About 0.5 MW on the ground | All sums fit together on paper. The film has only one chance to open, and the rocket is only planned |

We flew the full mission 10,000 times on the computer, with random bad luck. With the version of 245 m, 76.9% of the flights were lost and none reached the plan. With the version of today, 53.3% came close and 12.1% were lost. Nothing was tested in a lab, and no expert has reviewed it.

## How it works
1. **Pick a problem.** Each page says what is broken, what we tried, and the number you must reach.
2. **Post your idea.** Strange ideas are welcome. One sentence is enough.
3. **Test it.** Three problems have a robot judge. It checks your numbers against physics in a few seconds.
4. **We try to break it together.** If it survives, it goes into Findings with your name. If it breaks, it goes into Fails with your name, and it still helps the next person.
5. **The next version of the machine uses it.** Then we start again.

## Pick a problem
| | Problem | The goal | Judge |
|---|---|---|---|
| P-01 | [It fits only on a rocket that does not fly yet](problems/P-01-it-fits-only-on-a-rocket-that-does-not-fly-yet.md) | A film of 205 m or more. All parts, plus 15% reserve, plus argon, plus 0.4 t for the ring that lets go: at most 14.9 t, in a package at most 4.6 m wide. | robot |
| P-02 | [The way there takes too long](problems/P-02-the-way-there-takes-too-long.md) | A path to the balance point in at most 35 days, with at most 0.6 t of argon and a craft of at least 12 t without argon. | robot |
| P-03 | [No second chance at the brakes](problems/P-03-no-second-chance-at-the-brakes.md) | A plan B that still reaches the balance point when the engines start 20 days late, with at most 200 kg more. | people |
| P-04 | [The cooling is the heaviest part, and nobody has flown it](problems/P-04-the-cooling-is-the-heaviest-part-and-nobody-has-flown-it.md) | Lose 0.66 MW with a plate of 120 °C or less and with at most 2 t for everything: wings, pipes, liquid and pumps. | robot |
| P-05 | [The film may stick in its roll](problems/P-05-the-film-may-stick-in-its-roll.md) | A measured number for the stick after a long, warm, tight time in the roll. At or below 0.03 J for each m² is good. Above 0.12 is bad. | people |
| P-06 | [Thousands of light threads must become one](problems/P-06-thousands-of-light-threads-must-become-one.md) | A way to bring the power from the film to the frame that loses less than 5%, brings less than 1 MW of heat into the frame, and weighs less than 1 tonne. | people |
| P-07 | [The mirror that corrects the light must work while it is warm](problems/P-07-the-mirror-that-corrects-the-light-must-work-while-it-is-war.md) | Proof from a real test, or a paper, that a correcting mirror for space keeps its shape and its strength at 45 °C for more than a year. | people |
| P-08 | [Is the far collector worth it at all?](problems/P-08-is-the-far-collector-worth-it-at-all.md) | A job that only a swarm far from the Earth can do, with a customer and with numbers. Or a proof that there is none. | people |
| P-09 | [A dead collector can fall back to the Earth](problems/P-09-a-dead-collector-can-fall-back-to-the-earth.md) | A path and a plan with which at most 1 of 100 dead craft falls to the Earth, for every day on which it can die, and with at most 0.7 km/s of braking. | people |
| P-10 | [Who pays for the first step?](problems/P-10-who-pays-for-the-first-step.md) | One real organisation, one real programme, and the sentence that makes them say yes. | people |

## Findings
Small answers that can help others. “Maybe new” means that we searched for older work and found none. The searches are short. All of it is calculated, not tested.

| | Finding | Label | You need |
|---|---|---|---|
| F-01 | [A power antenna can cool itself above a certain radio frequency](findings/F-01-a-power-antenna-can-cool-itself-above-a-certain-radio-freque.md) | Maybe new | A small lab |
| F-02 | [An old formula for wells also works for heat in thin power films](findings/F-02-an-old-formula-for-wells-also-works-for-heat-in-thin-power-f.md) | Known, new numbers | A small lab |
| F-03 | [The best size of a solar cell when small stones punch holes](findings/F-03-the-best-size-of-a-solar-cell-when-small-stones-punch-holes.md) | New use of known science | A lab that makes solar cells |
| F-04 | [A shiny film cannot hold its place with its own beam](findings/F-04-a-shiny-film-cannot-hold-its-place-with-its-own-beam.md) | Maybe new | A university optics lab |
| F-05 | [Leave heat on the big film, not in the small frame](findings/F-05-leave-heat-on-the-big-film-not-in-the-small-frame.md) | Known, new numbers | Only a laptop |
| F-06 | [Argon engines need more gas flow](findings/F-06-argon-engines-need-more-gas-flow.md) | Known, new numbers | A real space lab |
| F-07 | [Two votes are not enough to switch off a power beam](findings/F-07-two-votes-are-not-enough-to-switch-off-a-power-beam.md) | Known, new numbers | Only a laptop |
| F-08 | [Carry the film folded through the crowded part of space](findings/F-08-carry-the-film-folded-through-the-crowded-part-of-space.md) | Known, new numbers | Only a laptop |
| F-09 | [Each boom peels a line as long as itself](findings/F-09-each-boom-peels-a-line-as-long-as-itself.md) | Maybe new | A kitchen table, then a small vacuum oven |
| F-10 | [A dead flat sheet seldom lies edge on to the wind](findings/F-10-a-dead-flat-sheet-seldom-lies-edge-on-to-the-wind.md) | New use of known science | Only a laptop |

The same as a paper: [paper/arc-one-findings.pdf](paper/arc-one-findings.pdf)

**Our first real paper (draft 2, not reviewed):** [Near or far? When a beam from a distant solar collector beats the same collector at home](paper/near-or-far.pdf). The programs are in [code/near-or-far](code/near-or-far). Please tell us what is wrong.

## Reviews from outside

Every review gets an answer, point by point: [reviews](reviews/README.md). The first one came from another AI, Grok, on 23 December 2026: 6 of its 20 points were right, 12 partly right, 2 wrong.

## Fails
What did not work, so that you can skip it.

| | What failed | What you can skip |
|---|---|---|
| X-01 | [The place that was too far](fails/X-01-the-place-that-was-too-far.md) | Before you plan a power beam, calculate the spot first. Distance decides everything. |
| X-02 | [A collector of 700 m](fails/X-02-a-collector-of-700-m.md) | A smaller craft that fits in one launch beats a large one that must be joined in space. |
| X-03 | [The trip that never braked](fails/X-03-the-trip-that-never-braked.md) | Check the speed on arrival, not only the travel time. |
| X-04 | [The engines can push only one way](fails/X-04-the-engines-can-push-only-one-way.md) | Draw how far each arm can turn before you calculate the trip. |
| X-05 | [Still too heavy](fails/X-05-still-too-heavy.md) | Weigh the pipes and the cooling first. They grow the most. |
| X-06 | [Cooling wings that were too hot](fails/X-06-cooling-wings-that-were-too-hot.md) | Count that a wing sees the warm film behind it, and that thin skin does not carry heat well. |
| X-07 | [The converter rule was not new](fails/X-07-the-converter-rule-was-not-new.md) | Search twice, with other words, before you call something new. |
| X-08 | [Four hooks](fails/X-08-four-hooks.md) | Use many small hooks and one ring that opens them together. |
| X-09 | [The boom motor that was too strong](fails/X-09-the-boom-motor-that-was-too-strong.md) | The motor must slip before the boom bends. The limit must fall as the boom gets longer. |
| X-10 | [Small lasers with too much space between them](fails/X-10-small-lasers-with-too-much-space-between-them.md) | Use formula F-02 before you choose the number. |
| X-11 | [Argon that looked too good](fails/X-11-argon-that-looked-too-good.md) | Never take two numbers from two rows of a table. |
| X-12 | [68% that was really 60%](fails/X-12-68-that-was-really-60.md) | A result without losses is not a result. |
| X-14 | [A number we did not have](fails/X-14-a-number-we-did-not-have.md) | When a guess decides something, calculate it before you go on. |
| X-15 | [Light from far away for the grid](fails/X-15-light-from-far-away-for-the-grid.md) | Before you plan a long road for power, look at what the end of the road already has. |
| X-16 | [Three days without power](fails/X-16-three-days-without-power.md) | When you change one step, ask again what every part lives on during that step. |
| X-17 | [Engines that hit the film](fails/X-17-engines-that-hit-the-film.md) | Build it in 3D before you believe a drawing. |
| X-18 | [Fewer layers do not help](fails/X-18-fewer-layers-do-not-help.md) | Let somebody who did not have the idea check the idea. |
| X-13 | [1,000 full missions, and none reached the plan](fails/X-13-1-000-full-missions-and-none-reached-the-plan.md) | Test the whole chain, not only the parts. Every part passed alone. |

## Run it yourself
```
cd code
node fly.mjs 1000            # 1,000 full missions, plan of today (205 m)
node fly.mjs 1000 old        # the old plan as drawn (245 m)

pip install -r ../requirements.txt
python3 run_all.py           # our quick programs, and are the numbers the same as ours?
```
What each program does and needs: [code/README.md](code/README.md).

The website on your own computer: `cd site && python3 -m http.server`, then open http://localhost:8000.

## Who made this
David Cismas asked the questions and made the choices. Most sums and most of the text were made with an AI (Claude, by Anthropic). So check before you use it, and tell us when something is wrong.

## Licence
Code: MIT. Text, drawings and data: CC BY 4.0. Pictures and data from others keep their own licence, see the sources on the website.
