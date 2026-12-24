# Referee: verdict on the critique (24 December 2026)
Own programs: `rest.c`, `ref_numbers.py`, `earthlight.py`, `theorem.py`, `natroom.py`. No human expert has read this.

| Point | Critic | Verdict | Number | Sure? | An expert would ask next |
|---|---|---|---|---|---|
| Chain of crashes | one dead wheel sets it off | **true and open** | none if fetched in 30 days (0.11 each), R = 1 near 59 days, first touch day 8 | medium: own program finds 0.17 touches by day 30 for stuck strips, theirs 0.17 | who fetches 4,300 a day? What do millions of pieces do? |
| Only single wheels flown | not all at once | **true, now partly answered** | one ring, 7,708 wheels, neighbours stay within 215 km | medium | all rings at once, real sensors |
| Hinges for 25 years | beyond today's materials | **true and open** | 30% may stick. Life unknown | low | a test of strips at 200 °C over years |
| 55 dust hits a day | | true, too low | 150 a day (90 to 230). 1 mm cable: 11 cuts per km in 25 years | good to a factor of 2 to 4 | cable tests with grains |
| Aiming | coin from 2,000 km | **true and open** | not worked on (no beam design) | | drop it, use the power there |
| Loss of the light link | nearly pointless | **true** | 99.5% lost, 0.10 MW of 20.5 MW reach a cable, panels give 0.90 | good | why near the Sun and not near the Earth? Only when 300 TW near the Earth are full |
| Lean proves only the logic | | **true** | perfect ovals only. Room for errors 72,000 km between rings, nothing on the same ring | high | the same for the flown ovals |
| Relativity breaks the proof | | **wrong** | 3.29e-7 rad a lap for all, first crossing of the real 5,000 rings between 1.2 and 1.3 million years | high | |
| Solar storms | | partly | normal storm 2% of the steering, 1859 type 340% for 2 hours | medium | electronics, not push |
| AI bugs without review | | **true** | a second shade error found today, 5 of 21 key numbers hung on one program | high | one human expert |
| Ice age | 5,000 rings take 55% | **partly right** | 69% less light, but minus 13 to 19 W/m² (from -65 to +5), not minus 117. That is still colder than an ice age. Open blinds: far too hot | low, no climate model | a real climate model |
| 1% limit | about 1 °C | wrong number (ours) | 1% is 2 °C; limit 20 to 60 rings because of the heat | medium | |
| Price | 440 euro | **true, worse** | about 550 against 200 | guess | |

## Contradictions settled
1. **Umbrella or north.** The flight plan decides. With the published plan (needs a push across the light) the umbrella gains nothing: 18% touch in 30 days, stuck strips 17%. With a plan without side push: umbrella 4 of 1,080 in 30 days, 15 in 45, and it keeps facing the Sun (median 25°, stays within 22,000 km for 10 days). That plan exists: ovals up to 64,500 km off the ellipse, all 12.5 million pairs linked, 196,600 km apart. **Take umbrella at half the film plus that plan.**
2. **"North" 45 days fails.** It holds only if the axis stays fixed among the stars: then I get first touch on day 62, 3.6% by day 80 (theirs 2.5%). With the turning by uneven light: first touch day 30, 5% by day 45, 17% by day 60. It also depends on the sense of the spin (day 13 the other way round).
3. **6, 8 and 14 days are different things.** Day 8: a dead wheel that nobody stops touches its neighbour. 6 and 14 days: length of a blackout after which steering still brings everyone home; the contact itself came on day 28. Umbrella on all wheels: no touch for 37 days (60 strings of 6), smallest gap 11,800 km in the first 14 days.
4. **2,879 / 995 / 516 / 344 km.** 516 (10,000 rings) and 344 (5,000 rings) are right. The other two have the coarse shade.
5. **130,000 / 133,800 km:** 133,800. 5,000 rings: 188,000 along the sunline, 194,000 between the ellipses in space.
6. **7 MW, 20 MW, 15 MW:** field on Earth from station cells, one wheel, one wheel with hot cells. Site step 1 used 7.7 MW near the Earth, must be 6.5.

## Numbers that failed
- North 45 days (see 2). Allowed error 94,000 km: that is for centres, with 50,000 km wheels it is 72,000.
- Stuck wheel 10,100 km after 5 days, 35,700 after 10: too few wheels. 1,080 wheels: 18,000 and 67,000.
- "Ice age is wrong": the sum was wrong, the cold was not.
- `nat=1` in `cascade/swarm.c` is broken (ovals off by 16 billion km). It was not used in their results. `hold_fixed.c` is fine.

## Theorem
Holds. Read line by line, 60,000 random pairs (error 9e-16), 184 random rules that keep the condition (0 failures), 326 that break it (crossing found each time), limit angles 47.0, 75.7, 60.6° found again by search. Lean accepts the identity.

## Still weak
Umbrella: one program, stiff disc, no planets, no heat push. Three jobs table not repeated after the repair. Climate numbers: no climate model. Hidden backs: one program.
