# F-07. Two votes are not enough to switch off a power beam

**Label:** Known, new numbers  
**State:** calculated, not tested, not reviewed  
**You need:** only a laptop  
**Program:** [code/supply_business_calc.py](../code/supply_business_calc.py)

## Question
How many countries should be needed to stop a power beam?

## Earlier work
This is known. Factories that switch off by a vote of sensors have the same problem: wrong stops, and faults that hit several sensors at once. There are handbooks for it. We only put countries in the place of sensors. We saw only the titles of both sources below. What we say about such factories is general knowledge, not taken from them.

## Result
If any two countries can stop it, friends act together and stop it far too often. Three votes, or the safety authority alone, give far fewer wrong stops. The automatic safety stop stays separate and never waits for a vote.

## Method
A game of chance on the computer, with countries that agree more often with their friends.

## Limits
How often friends vote together is a guess: here a friend copies 5 of 100 wrong stops. If a whole group of friends walks out together, three votes fail just like two. With five groups that each do this in 5% of years, the beam stops in 23% of years. Then the votes must come from different groups.

## What would prove it wrong
Voting records of a real body that show friends vote no more alike than strangers.

## Sources
- [NTNU, book on safety systems, chapter 12: wrong stops (title seen, not opened)](https://ntnu.edu/documents/624876/1277046207/SIS+book+-+chapter+12+-+Spurious+trip+rate/ad91f310-f8b2-41f5-a923-3e9e22971f75)
- [SINTEF, faults with a common cause in safety systems (title seen, not opened)](https://www.sintef.no/globalassets/project/pds/reports/sintef-a26922-common-cause-failures-in-safety-instrumented-systems-beta....pdf)
