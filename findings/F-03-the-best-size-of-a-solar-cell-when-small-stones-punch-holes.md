# F-03. The best size of a solar cell when small stones punch holes

**Label:** Maybe new  
**State:** calculated, not tested, not reviewed  
**You need:** a lab that makes solar cells  
**Program:** [code/unique_calc.py](../code/unique_calc.py)

## Question
If a tiny stone kills one cell, how big should a cell be?

## Earlier work
NASA calculated how much power a solar array loses to small stones. Toyota and others shot particles at new thin cells. We found no rule that gives the best cell size from the number of holes.

## Result
If a hit cell is lost but bypassed, the best side of a cell is the cube root of (gap between cells ÷ holes on each m²). Small cells waste area in gaps, large cells lose more with each hole. Also: with 134 cells in a chain, 99.9% of chains contain a hit cell after ten years. So a bypass is not a luxury.

## Method
We wrote down both losses, gaps and holes, and looked for the size where their sum is smallest.

## Limits
It assumes 51 holes on each m² in a year, only from grains above 25 micrometres. Smaller grains are more common.

## What would prove it wrong
Pierce 60 small cells and leave 60 whole. If pierced cells in dry nitrogen do not fail open, the bypass matters less than we say.

## Sources
- [NASA, stones and the solar array of a space station, 1989](https://ntrs.nasa.gov/citations/19890016664)
- [NASA, chance of open circuits, 1988](https://ntrs.nasa.gov/api/citations/19880019575/downloads/19880019575.pdf)
