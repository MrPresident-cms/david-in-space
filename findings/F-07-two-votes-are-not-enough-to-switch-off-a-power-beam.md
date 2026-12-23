# F-07. Two votes are not enough to switch off a power beam

**Label:** New use of known science  
**State:** calculated, not tested, not reviewed  
**You need:** only a laptop  
**Program:** [code/supply_business_calc.py](../code/supply_business_calc.py)

## Question
How many countries should be needed to stop a power beam?

## Earlier work
Voting rules are an old subject. We did not search for this exact case yet.

## Result
If any two countries can stop it, friends act together and stop it far too often. Three votes, or the safety authority alone, give far fewer wrong stops. The automatic safety stop stays separate and never waits for a vote.

## Method
A game of chance on the computer, with countries that agree more often with their friends.

## Limits
How often friends vote together is a guess: here a friend copies 5 of 100 wrong stops. If a whole group of friends walks out together, three votes fail just like two. With five groups that each do this in 5% of years, the beam stops in 23% of years. Then the votes must come from different groups.

## What would prove it wrong
Voting records of a real body that show friends vote no more alike than strangers.

## Sources
No source yet. A search for older work is a good first task.
