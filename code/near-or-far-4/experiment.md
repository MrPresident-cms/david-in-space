# A one-week bench test of the border: car lamp, solar panels, LED (no lasers)
24 December 2026. Not done yet. All part values, temperatures and prices are guesses [G]; numbers marked [C] come from `experiment_sim.py` with those guesses. They size the test, they prove nothing. Prices were **not** looked up (the search tool shows no prices).

## The question
"Far" = a panel close to a lamp, whose power crosses a lossy light link. "Near" = the same panel far from the lamp, no link. **Prediction: far wins closer than one certain distance, where K x (share kept) / f = 1. We write that distance down first, then look for it.**
A test that measures all factors in the same run would always agree: it would be an identity. So the factors are measured on days 2 and 3, the prediction is sealed, and the full chain is run afterwards.

## Parts
| Part | About, lei [G] |
|---|---|
| Halogen car bulb H7, 12 V 55 W, clear glass, with holder ([shop list](https://altex.ro/becuri-faruri/cpl/filtru/soclu-8633/h7/)). Its small filament acts like a point | 40 |
| 12 V supply, 6 A or more, steady DC (old PC supply is fine), fuse | 80 |
| 3 crystalline mini panels, 5 to 6 V, 55 x 55 mm. Buy 5, keep the best 3 | 100 |
| 2 small single cells, about 20 x 40 mm, as receiver of the link | 30 |
| 2 red LEDs 660 nm, 1 to 3 W type, in series, run below 50 mA; small heat plate; white card tube 25 mm long | 40 |
| Light sensor BPW34 as a monitor ([one supplier](https://www.tme.eu/en/katalog/photodiodes_112304/)) | 10 |
| 2 multimeters that show 0.01 mA. Common INA219 boards are too coarse for the 1 mA of the near panel | 150 |
| Turning resistors 100 ohm, 1 k, 10 k; 2 thermometers DS18B20 or thermocouple; small fan | 70 |
| 60 cm rail or straight wood with steel ruler, black cloth, black card, clamps | 80 |
| **Sum** (150 to 300 less if meters and supply are borrowed) | **about 600** |

**Safety:** the bulb gets hotter than 300 C and may burst: a glass plate in front (it stays there in every run), goggles, no cloth within 20 cm, never alone, nothing wired to the mains. Do not look into the bulb or the LEDs; the LEDs shine inside the closed tube only.

## Setup
Bulb fixed, filament at 0 cm. Panel on the rail, facing it. Near place: 45 cm, about 22 W/m2 [C]. Far places: 22.5, 18, 15, 13, 11.5 and 10 cm, up to about 440 W/m2 [C]. That is 4 to 20 times the near light. Far panel drives the two LEDs directly; the LEDs light the small cell in the tube, screened from the bulb.

## The week
1. **Build.** Dark test: reject panels that leak more than 0.1 mA at 2 V in the dark. They would fake a gain of 2 [C].
2. **Parts, panel.** Curve of volt and ampere (12 points) at 45 and 30 cm only. Loss per degree: one distance, fan on and off, 25 to 60 C. Fit the one-diode formula. Light at every place with the BPW34 (check first that its current is in step with light: one bulb, two bulbs, both).
3. **Parts, link.** LED and small cell on a battery with a resistor: best power out for 6 values of power in, 10 to 100 mW. This gives the share kept as a curve, not one number. Note how far the LEDs sit from the panel's best point.
4. **Seal.** Work out G for each far place and the crossing distance, for f = 1 and for the near panel tilted by 50 degrees (f = 0.64, the "fixed and flat" film of the paper). Mail the page to a witness before the first run.
5. and 6. **Runs.** One run = near panel, far chain, near panel again (removes lamp drift). Wait 5 minutes for steady heat. Order of places by dice. Each time once with the direct light blocked by a small black disc: subtract this stray light. The second person reads the meters without knowing the sealed numbers.
7. **Result.** G against distance, crossing by a straight line in log-log between the two places around G = 1. Publish all runs, also the bad ones.

**Repeats:** 5 for each of 6 places and 2 tilts = 60 runs, about 6 hours of measuring plus waiting. With a scatter of 2% for one run [G], five give 2.5% at 95% (t = 2.78) [C]. More do not help: fixed errors are larger. Repeat one place with the second and the third panel.

## What we expect [C, with guessed parts]
- Near panel about 4 mW and 1.1 mA; far panel at 15 cm about 48 mW; the link keeps about 2 to 5%.
- **G = 1 at about 11.0 cm (f = 1) and 13.7 cm (f = 0.64).** Real parts shift this; the sealed page of day 4 counts.
- Without the link the panel gives 14 to 43% *more* than draft 3's K says (0.45% per K, panels that pass day 1), because voltage grows with light and weak light is used badly. Space cells would show less of this. So **the simple K should fail here**. Good: it shows if the paper needs the better K.

## Error budget (one sigma, %) [G for single parts, C for sums]
| Source | 22.5 cm | 15 cm | 11.5 cm | 9 cm (closer than we go) |
|---|---|---|---|---|
| Distance, 1 mm each for panel and filament | 1.1 | 1.7 | 2.2 | 2.9 |
| Size of the panel (light weaker at its edge, corrected) | 0.3 | 0.7 | 1.1 | 1.9 |
| Lamp drift / stray light / meters | 1.0 / 1.0 / 1.4 | same | same | same |
| Temperature, 2 K | 0.9 | 0.9 | 0.9 | 0.9 |
| Link curve | 3 | 3 | 3 | 3 |
| **Sum** | **3.9** | **4.1** | **4.5** | **5.1** |

With 3% more for the fitted panel formula, G is known to about 5 to 6%. G changes about 2.4 times as fast as distance, so the crossing is good to about 2.5%, or 3 mm.

## What would prove us wrong
- **The border:** crossing off the sealed value by more than 5% (about 6 mm), for f = 1 or for f = 0.64.
- **The bookkeeping:** measured G off by more than 12% at two or more of the six places, or an error that grows steadily with the light.
- **Heat term:** a panel 25 K warmer must lose about 11% (0.45% per K, [M]; use the value of day 2). Off by more than 4 points: wrong.
- **Constant share kept:** if the link keeps the same share within 10% from 10 to 100 mW, our warning is wrong and the simple law may stay.
- If one fails: publish it, then look for the reason. Do not repair and call the same data a success.

## What it can not show
Nothing about space, lasers, microwaves, long distances, 450 K, weight or cost. It tests one thing: that separately measured parts predict the whole chain and the place where far starts to win. That supports the *method*. K in space must come from flight data.
