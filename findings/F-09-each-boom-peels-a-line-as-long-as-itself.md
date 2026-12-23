# F-09. Each boom peels a line as long as itself

**Label:** Maybe new  
**State:** calculated, not tested, not reviewed  
**You need:** a kitchen table, then a small vacuum oven  
**Program:** [code/stick.py](../code/stick.py)

## Question
How hard must a motor pull to open a large film that was folded in many layers and then rolled up?

## Earlier work
The stick between two plastic films has been measured. Roll-out solar wings have flown, but they roll one single blanket. We found no published number for coated plastic that was rolled tight, kept warm for months, in vacuum. That the pull is stick times width is textbook knowledge from tape. We found nobody who used it for a folded pack.

## Result
For a square film with four booms from the middle to the corners there is a very short rule: pull on one boom = stick of the film × length of the boom that is out. The number of layers does not matter. That is why small sails did not notice it: a boom of 7 m feels less than 1 N. A boom of 173 m, as in our older drawing of 245 m, pays for about 166 m of peel line, although the roll is only 1.25 m wide. The booms of today have 145 m, so they pay a little less. Long booms also bend more easily, so for the same boom the problem grows with the third power of the length. For clean, smooth plastic that is about 20 N, on top of the normal pull. In our tries for 173 m, 36% of the booms need more than the 40 N where the motor slips. Hard printed dots of 0.02 mm between the layers and a wire against static charge bring that down to about 5 of 100, for about 31 kg on the collector of today.

## Method
We divided the area that must part by the way that a boom moves, and added random grains, glue and charge. 100,000 tries.

## Limits
How much of the film really clings, how much glue is open and how high the charge gets are guesses. One bad spot of glue is not in the sum. The rule holds if the layers come apart evenly. If the pack opens late and all at once, the pull can be almost three times higher.

## What would prove it wrong
Pull a tight, warm, aged pack of coated film open in vacuum. If it needs less than 0.03 J for each m² without dots, the dots are not needed.

## Sources
- [University of Minnesota, the stick between polyester films](https://experts.umn.edu/en/publications/direct-measurement-of-molecular-level-adhesion-between-poly-ethyl/)
