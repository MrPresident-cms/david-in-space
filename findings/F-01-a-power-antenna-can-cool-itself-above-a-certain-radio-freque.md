# F-01. A power antenna can cool itself above a certain radio frequency

**Label:** Maybe new  
**State:** calculated, not tested, not reviewed  
**You need:** a small lab  
**Program:** [code/unique_calc.py](../code/unique_calc.py)

## Question
How much extra metal does a thin power antenna need to spread the heat of its chips?

## Earlier work
Caltech built and planned thin antenna tiles for power from space, and saw that smaller chips that stand closer together stay cooler. We found no rule that connects the distance between the antennas with the thickness of the metal.

## Result
The antennas must stand closer together at a higher frequency anyway. Above about 10.7 GHz that is close enough to spread the heat, so a metal layer of 1 micrometre is enough for 70 °C. At 5.8 GHz the same antenna needs 4.4 micrometres, or 11.8 g for each m².

## Method
We put the distance between antennas (0.57 wavelengths, to steer 50 degrees) into the heat formula of F-02 and solved for the metal thickness.

## Limits
Efficiency of the chips is held at 60% for every frequency. Real chips lose efficiency at higher frequency. Rain and permits are not in it.

## What would prove it wrong
Two test films with the same heat for each area. The one with 17 mm between heaters must stay within 65 K of its average, and the one with 29 mm must go above 140 K.

## Sources
- [Caltech, light solar power satellite, 2022](https://eprints.soton.ac.uk/471530/1/2206.08373v2.pdf)
- [Caltech, thin antenna at 9.4 to 10.4 GHz, 2019](https://authors.library.caltech.edu/94732)
