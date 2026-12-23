# What the robot judge believes, and what not

The robot compares your numbers with physics and with some lowest numbers. It cannot say that something will work. “Breaks physics” also means “lighter than we can believe”.

We set the limits far below our own design, so that a clever idea is not stopped. Some are guesses. If you can show that one is wrong, [tell us](https://github.com/MrPresident-cms/david-in-space/issues/new?template=3-wrong.yml).

| Problem | What | The limit | Where it comes from |
|---|---|---|---|
| P-01 | Film | 2.8 g for each m² | Calculated: plain plastic of 2 micrometres, without solar cells |
| P-01 | Booms, body, laser frame, power, control | One fifth of our own drawing, smaller for a smaller film | Our guess, from the weights of the design book (Rev F, page 1.5) |
| P-01 | Engines | The push to brake by 400 m/s in 50 days, at 2.1 kg for each 0.17 N | Documented by the maker: the argon engine of Starlink. The braking and the days come from our model |
| P-01 | Argon | Enough to brake by 400 m/s with an exhaust of 50 km/s | Our model for the braking. The exhaust is twice as fast as the Starlink engine, our guess |
| P-01 | Tanks | 3% of the argon | Our guess. A very cold tank in our old drawing had 4%, the gas bottles of today have 69% |
| P-01 | Cooling | A perfect black surface of 120 °C that loses 0.66 MW (less for a smaller film), at 0.5 kg for each m² | The surface is calculated. The heat comes from our model, the weight for each m² is our guess |
| P-02 | Days of push | Not more than the days of the trip | Logic |
| P-02 | Power | Not more than all the electricity of the film, 10.9 MW | Calculated: 1,361 W/m² × 205 m × 205 m × 95% covered × 20% solar cells (our model) |
| P-04 | Weight | 0.5 kg for each m² of glowing surface, so 1 kg for each m² of a wing that glows on both faces | Our guess: as much as aluminium of 0.4 mm, with nothing for liquid and pipes. The panels in our model weigh 2.5 to 3.5 kg |
| P-04 | Warmth of the plate | At least 5 degrees warmer than the wing | Our guess. In our own drawing it is 29 degrees |
| P-04 | Heat pump, if there is one | 1 kg for each kW that it moves or uses, and at least the power of a perfect pump | The power is calculated, the weight is our guess. Our own table counts 3 to 6 kg |
| P-04 | Sunlight on the wing | Wings of up to 42,025 m² can hide behind the film. What is larger, or what you call sunlit, takes in 20% of 1,361 W/m² | The shade is geometry. The 20% is our guess, you can write your own number |

## When a part is not needed
Maybe your film brakes as a sail, and you need no engines. Then write it into your file:

```
"parts_that_do_two_jobs": { "engines": "the film brakes as a sail" }
```

For P-04 the word is `"surface"`, for example when the large film itself loses the heat. The robot then leaves out that limit. But it can no longer say “reaches the goal”, because a person must look at it.

## What it does not check
If the parts really fit into the package, how strong they are, how a heat pump would work, and if anybody can build it. That is why a person tries to break every answer that reaches the goal.

## Test the robot
`python3 tests/test_check.py` runs answers that must fail, answers that must pass, and all examples. An outside AI (Grok) found the first three cheats on 23 December 2026: parts of 0 kg, a push that is longer than the trip, and a wing of 1,000 km² that weighs 0.1 kg. They are now in the folder `tests/`. Found another one? Send it.
