# F-02. An old formula for wells also works for heat in thin power films

**Label:** Known, new numbers  
**State:** calculated, not tested, not reviewed  
**You need:** a small lab  
**Program:** [code/novelty_calc.py](../code/novelty_calc.py)

## Question
How many small heat sources does a thin film in space need on each m², so that no point gets too hot?

## Earlier work
How heat spreads from a small source is well known in electronics, and good formulas exist. Caltech solved one space tile by computer. The formula itself is not ours. Oil and water engineers use the same one for the flow to a well in the middle of a closed circle. In the textbooks the same kind of sum is used for the heat of small chips. We only add how far it can be trusted for a bare film in vacuum that cools by its own glow. We saw only the title of the first source below, the page on wells.

## Result
Rise of the hottest point above the average = q ÷ (2π · N · k · t) × [ln(R ÷ r) − ¼]. Here q is the heat on each m², N the number of heat sources on each m², k how well the metal carries heat, t its thickness, r the radius of a source, and R = 1 ÷ √(π · N) the radius of its share of the film. In 89 cases with rises of 3 to 60 K, it was between 2% too low and 18% too high against the full calculation. There is a simple check: when N · k · t is above 2 W/K for each m², the formula is right within about 7%.

## Method
We compared the formula with a full calculation of heat flow and glow for 89 different films. A second program tried 241 more, at random, and found the limit below.

## Limits
With few sources on very thin metal it fails: below 0.3 W/K for each m² it can be 60% too high, and more for very hot points. The film then cools itself close to each source. The formula errs on the hot side. The ¼ belongs to a source that gives off its heat evenly. For a stiff chip that has one temperature it is ¾. Wrinkles, bad contact and metal that is thinner than ordered are not in it. Very thin metal carries heat worse than thick metal.

## What would prove it wrong
Nine films with small heaters in a vacuum chamber. A miss of more than 20% against the full calculation, on the same film twice, proves it wrong. The short formula itself only counts on films above 1 W/K for each m².

## Sources
- [PetroWiki, flow through rock to a well (title seen, not opened)](https://petrowiki.spe.org/Fluid_flow_through_permeable_media)
- [University of Waterloo, spreading of heat, 1998](https://uwaterloo.ca/microelectronics-heat-transfer-laboratory/sites/default/files/uploads/documents/spreading_resistance_1-mhtl98-2.pdf)
- [Caltech, light solar power satellite, 2022](https://eprints.soton.ac.uk/471530/1/2206.08373v2.pdf)
