# F-01. A power antenna can cool itself above a certain radio frequency

**Label:** Maybe new  
**State:** calculated, not tested, not reviewed  
**You need:** a small lab  
**Program:** [code/novelty_calc.py](../code/novelty_calc.py)

## Question
How much extra metal does a thin power antenna need to spread the heat of its chips?

## Earlier work
Caltech built and planned thin antenna tiles for power from space, and saw that smaller chips that stand closer together stay cooler. That more small sources spread heat better is textbook knowledge. We searched on two days and found no rule that ties the radio frequency to the thickness of the metal.

## Result
The antennas must stand closer together at a higher frequency anyway. Above a certain frequency that is close enough to spread the heat, so a metal layer of 1 micrometre is enough for 70 °C. For a film that is tilted 45 degrees to the Sun this is about 10.7 GHz. At 5.8 GHz the same film needs 4.4 micrometres, or 11.8 g for each m². A film that faces the Sun is hotter: there it is about 17 GHz, and at 5.8 GHz it needs 14 micrometres, or 38 g.

## Method
We put the distance between antennas (0.57 wavelengths, to steer 50 degrees) into the full calculation behind F-02 and solved for the metal thickness. The film turns 19% of the sunlight into power. 46% of that becomes heat at the chips. The metal carries 160 W/mK, and each chip warms a spot of 0.5 mm radius. A second program, written without looking at the first one, gave the same numbers, and a third one, with another method, too.

## Limits
It counts one chip for each antenna. If one chip feeds four antennas, the frequency doubles, to about 21 GHz tilted and 35 GHz facing the Sun. Efficiency of the chips is held at 60% for every frequency. Real chips lose efficiency at higher frequency. Rain and permits are not in it.

## What would prove it wrong
Two test films with the same heat for each area. The one with 17 mm between heaters must stay within 65 K of its average, and the one with 29 mm must go above 140 K. Both get 84 W on each m², on 1 micrometre of aluminium.

## Sources
- [Caltech, light solar power satellite, 2022](https://eprints.soton.ac.uk/471530/1/2206.08373v2.pdf)
- [Caltech, thin antenna at 9.4 to 10.4 GHz, 2019](https://authors.library.caltech.edu/94732)
