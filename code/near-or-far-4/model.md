# MODEL: an own physics model for "Near or far?" (24 Dec 2026)
Run `python3 model.py` (90 s, one core), then `python3 test_model.py` (56 checks, all PASS). DATA changes `priors.json` only.
Written from the text of the paper. `paper/model.py` was opened only after model, tests and figures ran. DATA's report and `relay/` were read before that, on the lead's order. **State: verified** (the program does what the formulas say). **Not validated.** All numbers are calculated unless marked.

## 1. Eq. 1 against a physics cell
Cell: detailed balance, layers in series, voltage rises with light, resistance, leak. Heat: light taken = electricity + heat sent out. Near the Sun the film tilts to stay at 450 K.

| Cell | Eq. 1 with 0.22%/K: 5% / 10% | Eq. 1 with the cell's own loss: 5% / 10% |
|---|---|---|
| space, 3 layers | 0.55 to 5.5 au / all of 0.2 to 5.5 | 0.58 to 5.5 / all |
| gallium arsenide | 0.56 to 2.1 / all | 0.51 to 5.5 / all |
| silicon | 0.79 to 1.7 / 0.67 to 5.5 | 0.59 to 5.5 / 0.53 to 5.5 |
| thin film | 0.91 to 1.12 / 0.85 to 1.33 | 0.77 to 5.5 / 0.68 to 5.5 |

- **For space cells Eq. 1 is a good short form.** K at 0.5 au: 2.81 (physics), 2.79 (paper). Break-even stays 34%, at L1 93%.
- **For thin film it is not.** K stops at 1.38, not 2.79. Break-even is then 69%, not 34%. The paper speaks of film but uses numbers of space cells.
- The two effects left out in the paper: voltage +6%, extra heat -4% at 0.51 au. The paper's "about 5% each, opposite" is right.
- At 0.2 au the tilt is 78 degrees; one degree wrong gives 13% more light and 14 K. Better short form, K2: K = C [1 + b ln C - g (T - T0)], T from the heat balance. Error at most 6.4% for all four cells. b = 0.033 for the space cell.
- Credit: Eq. 1 has the form of Landis 2023, NTRS 20230002489, Eq. 14.8. The top, C^(1/4) = 0.8 (1 + 1/(g T0)), is his Eq. 14.9. (Read by the lead, not by me.) Cite both at Eq. 1.

## 2. Does the cell model explain the spacecraft? Only in part
| Published pair (DATA, seen by the lead) | cell model | Eq. 1, 0.22%/K |
|---|---|---|
| Dawn 3 au, aged | +14% | +14% |
| Rosetta 3.4 / 5.25 au | +3% / -4% | -4% / -10% |
| Juno plan 5.5 au | +2% | +8% |
| Juno flown 5.44 au, 486 / 435 W | +32% / +47% | +36% / +52% |

- **Low light alone does not explain the gap.** Without a leak the cell model is only 4% below Eq. 1 beyond 5 au. Dawn: 12% is missing. Ageing by radiation could do that (guess).
- Rosetta: DATA's +17 to +20% comes from 0.45%/K for silicon. My silicon cell has 0.28%/K at 28 C. With a weaker cell (0.39%/K) the errors are +15% and +9%. So the good fit depends on the cell, and we do not know the real one.
- Juno as flown: 24 to 32% is missing. After 10% ageing (guess) a leak of 10,000 to 16,000 ohm cm2 would give the rest. More ageing would do it too. These data cannot tell.
- No row compares new with new, and no row lies inside 1 au. **K = 2.8 at 0.5 au is untested.**

## 3. Our own share kept: which number is right?
| Case | kept | G at L1 | G at 0.5 au |
|---|---|---|---|
| draft 3: caught 0.75, cells 0.50 | 14.3% | 0.15 | 0.42 |
| **relay as drawn: 0.645, 0.213** | **5.3%** | **0.056** | 0.15 |
| the same, cells new, without ten years of ageing | 6.2% | 0.066 | 0.18 |

- **Right for "our design": 5.3%.** 0.50 belongs to a cell made only for lasers in dense light. Nobody drew that relay. Our thin cell serves Sun and laser. It must still be invented, so 5.3% is a hope too.
- Draft 3 leaves out the wiring loss (0.90), because the near film has it too. That is correct and stays.

## 4. Which one input decides?
400,000 tries, fixed seed. Sobol shares of the size of G (ln G), total:

| | median G (8 of 10) | far wins | what decides |
|---|---|---|---|
| L1, per m2 | 0.10 (0.06 to 0.16) | in no try, best 0.33 | link 97%: receiver 55, caught 20, laser 19 |
| 0.5 au, per m2 | 0.22 (0.12 to 0.37) | in no try, best 0.999 | link 70%: receiver 40; film and heat 28% |
| L1, per cost | 0.07 (0.02 to 0.29) | 0.9% | **cost ratio 90%**, link 9% |
| 0.5 au, per cost | 0.14 (0.03 to 0.65) | 5% | **cost ratio 87%**, link 9% |

- **Plain answer: the cost of 1 m2 far against 1 m2 near decides.** Per m2 at L1 nothing else can: even all best link parts together keep 43%, and 93% is needed.
- The cost range is a guess (factor 3 each way), so its share is too. But cost takes over as soon as we know it worse than a factor of 1.4 (L1) or 1.5 (0.5 au).
- First-order and total are nearly equal for ln G. For yes/no they are not: cost first 0.56, total 0.99 (L1). The chances hold inside these ranges. They are not chances in the world.

## 5. Steady work, outages, the map
G = K x kept x (share of time with beam) x ageing / (near share x cost ratio). Border: G = 1. See `fig_map`.
- Our relay as drawn: far film at L1 may cost at most 1/18 of near film. Good parts (39%): 1/2.4.
- Shadow of the Earth: 0.94% of the year. A relay in the same ring loses the L1 beam in the same shadow, so it cancels.
- Sun in the way, blocked within 3 degrees: 21% of the time at L1 on an open loop of 4 degrees, 6.7% at 0.5 au. Within 1 degree: 2%.
- Turns: I read "retro-turns" as turns to hold the orbit: 1 hour a day costs 4%. The relay's own turns hit near and far, so they cancel.
- **The hidden price of going closer.** A collector at 0.5 au runs round the Sun and is 0.5 to 1.5 au away, not 0.01. With the same sender the relay must be about 100 times wider, 64 km, to catch the same share. That is as much area as 96,000 collectors. With today's relay it catches 0.014%. The "one third" at 0.5 au needs this sentence.

## 6. What would prove the main claim wrong?
Claim: near L1, 1 m2 far gives less than 1 m2 near, unless the link keeps 93%.
1. A whole long link, measured from electricity to electricity, that keeps more than 93% (63% if near film is flat).
2. A near film in high orbit whose measured yearly share of full sunlight is below K x kept: 5% for our relay, 40% for good parts.
3. Real bills: far m2 cheaper than G times the near m2. This one is the most likely.
4. K itself. At L1 it is only 1.017, too close to 1 to test. Test it inside 1 au: same cells, new, straight on. Prediction at 0.72 au: **1.70 (1.66 to 1.75)** times the power at 1 au; light alone says 1.91. Outside that, our K is wrong. On a bench: a lamp of 1.91 suns, vacuum, cold walls, film cooled only by its own heat.

## 7. Against paper/model.py
- Same K formula (difference 0). The old model takes the formula as given. Mine checks it with other physics.
- Old: triangles from guesses, no Sobol. Near share 0.64 to 0.99 in one range; I keep turning and flat film apart.
- Old: link of our design varied by only -12 / +8%. Far too narrow: the relay now gives 5.3%.
- Only the old one has launch weight, crowd, planet heat, shade. Its heat limit is 450 K; my middle is 423 K (MESSENGER practice, DATA): best K 2.33, break-even 41%.

## 8. Weak points
- Search gave me titles only. Most priors are guesses with a reason; `priors.json` says which. Sunlight is a 5772 K black body, not the measured spectrum. Cell quality was set to usual efficiency, not fitted.
