# F-09. A folded film must be peeled along a line that is 100 times longer than the roll

**Label:** Maybe new  
**State:** calculated, not tested, not reviewed  
**You need:** a kitchen table, then a small vacuum oven  
**Program:** [code/stick.py](../code/stick.py)

## Question
How hard must a motor pull to open a large film that was folded in many layers and then rolled up?

## Earlier work
The stick between two plastic films has been measured. Roll-out solar wings have flown, but they roll one single blanket. We found no published number for coated plastic that was rolled tight, kept warm for months, in vacuum. We also found no sum for a pack of many layers.

## Result
The roll is only 1.25 m wide, but 78 layers lie on each other inside it, and every square metre must come loose once. So one boom pays for about 166 m of peel line. For clean, smooth plastic that is about 20 N, on top of the normal pull. In our tries 36% of the booms need more than the 40 N where the motor slips. Hard printed dots of 0.02 mm between the layers and a wire against static charge bring that down to a few percent, for about 28 kg.

## Method
We divided the area that must part by the way that a boom moves, and added random grains, glue and charge. 100,000 tries.

## Limits
How much of the film really clings, how much glue is open and how high the charge gets are guesses. One bad spot of glue is not in the sum.

## What would prove it wrong
Pull a tight, warm, aged pack of coated film open in vacuum. If it needs less than 0.03 J for each m² without dots, the dots are not needed.

## Sources
- [University of Minnesota, the stick between polyester films](https://experts.umn.edu/en/publications/direct-measurement-of-molecular-level-adhesion-between-poly-ethyl/)
