# F-02. One short formula for heat in thin power films

**Label:** New use of known science  
**State:** calculated, not tested, not reviewed  
**You need:** a small lab  
**Program:** [code/unique_calc.py](../code/unique_calc.py)

## Question
How many small heat sources does a thin film in space need on each m², so that no point gets too hot?

## Earlier work
How heat spreads from a small source is well known in electronics, and good formulas exist. Caltech solved one space tile by computer. We found no tested chart for a bare film in vacuum that cools only by its own glow.

## Result
Rise above the average = q ÷ (2π · N · k · t) × [ln(R ÷ r) − ¼]. In 89 cases with rises of 3 to 60 K, it was between 2% too low and 18% too high against the full calculation.

## Method
We compared the formula with a full calculation of heat flow and glow for 89 different films.

## Limits
Wrinkles, bad contact and metal that is thinner than ordered are not in it. Very thin metal carries heat worse than thick metal.

## What would prove it wrong
Nine films with small heaters in a vacuum chamber. A repeatable miss of more than 20% proves the chart wrong.

## Sources
- [University of Waterloo, spreading of heat, 1998](https://uwaterloo.ca/microelectronics-heat-transfer-laboratory/sites/default/files/uploads/documents/spreading_resistance_1-mhtl98-2.pdf)
- [Caltech, light solar power satellite, 2022](https://eprints.soton.ac.uk/471530/1/2206.08373v2.pdf)
