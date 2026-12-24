# DATA: does the paper agree with real machines? (round 2, 24 Dec 2026)

**Status: PROVISIONAL. This is not a validation.**
- The search tool gives DATA titles and links only, also in mode "extended" and also with the lead's own query. The lead does get page text.
- "Seen" below = numbers the lead read in search text and passed on. DATA did not see them.
- All other numbers are from memory unless `data.json` says otherwise. **Do not print those in the paper.**
- Run `python3 validate.py`. It reads `data.json` and fits nothing.

## 1. Eq. 1 against spacecraft, seen numbers only
Error = formula / published - 1. Loss per degree: 0.22%/K, silicon (Rosetta) 0.45%/K.

| Row | au | Published ratio | Eq. 1 | 1/r2 | What is compared |
|---|---|---|---|---|---|
| Dawn, design | 3.0 | 0.126 | +14% | -12% | new against **aged** |
| Dawn, early mission | 3.0 | 0.133 | +8% | -17% | estimate; far age not stated |
| Rosetta | 3.4 | 0.120 | +20% | -28% | new; far age not stated |
| Rosetta | 5.25 | 0.056 | +17% | -36% | same array |
| Juno, phase B plan | 5.5 | 0.043 | +8% | -23% | new; far age not stated |
| Juno, as flown | 5.44 | 0.035 | +36% | -3% | aged; 435 W instead of 486 W gives +52% |

- Eq. 1: mean +17%, RMS 20%. 1/r2: mean -20%, RMS 22%. Six rows, but only three craft, so this is not good statistics.
- **Correction of round 1:** I said plain 1/r2 is better. With seen numbers it is not. It is too low about as much as Eq. 1 is too high.
- **New against new: no row.** Dawn is the only hint of the size of ageing: +14% with the aged value, +8% with the early estimate. Ageing cannot be separated from weak-light losses with these numbers.
- Only the Juno value at Jupiter comes from flight. The others are designs or estimates.
- Temperature law: Dawn 185 K (185 published) at 3 au, 320 (333) at 1 au; Rosetta 140 (143); Juno plan 136 (143). Good to about 13 K.

## 2. Inside 1 au: still a hole
- **No row with seen numbers.** Venus Express (+22%) is from memory and is taken out of the statistics.
- K = 2.8 at 0.5 au is therefore untested, by craft and by laboratory.
- One seen fact matters: MESSENGER tilted its panels to stay at 150 C (423 K). The paper allows 450 K. With 423 K the tilt starts at 0.57 au, the highest K is 2.36, and break-even goes from 34% to 40% (calculated).
- The laboratory test of K is possible: papers on cells in strong light and heat exist (list in section 5). Their numbers were not seen.
- **Credit:** Eq. 1 is not new. Multiplied out it is K = (1 + g T0) C - g T0 C^(5/4), the form of Eq. 14.8 in Landis 2023 (NTRS 20230002489). His Eq. 14.9 gives the light level of highest power. Cite both.

## 3. Parts and links (not changed in round 2: mostly from memory)
| Step | Value | Kind |
|---|---|---|
| DC to microwave, whole flat sender 5.8 GHz | 35% (amplifiers alone 60%) | measured, read earlier by this project |
| Laser light to electricity, small cell at 858 nm | 68.9% | measured, stands in the title |
| DC to laser, best diode bars | about 70% | from memory, low trust |
| Rectenna, single element | 82% (5.8 GHz), about 90% (2.45 GHz) | measured in strong fields |
| Goldstone 1975, 1.54 km | 82.5% of what **hit** the panel | measured, not a whole link; up to about 1,700 W/m2 |
| Laboratory 1975, DC to DC, 1.7 m | 54% | measured |
| Japan 2015, 55 m, sent wave to DC | 19% | from two powers |
| Kansai/Kyoto, 42 m, sent wave to DC | 15% | from two powers, low trust |
| DARPA and NRL lasers, sent light to DC | about 20% | measured on the ground |
| SWELL in orbit, 1.45 m, DC to DC | 11% | measured in orbit |

- The paper's own beam (14%, DC to DC) is close to SWELL (11%), but SWELL is 1.45 m long, not 1.5 million km.
- "Good parts" (39%) is above every whole laser link in this table.
- The paper uses 60% for DC to microwave. That is the amplifier alone. The whole panel gave 35%.
- Rectenna records come from fields far above a safe field of 10 W/m2. Efficiency falls in weak fields. The paper should give the field with the efficiency.
- SCOPE-M (1.6 kW over 1 km) and MAPLE: no efficiency that I can stand behind.

## 4. Published full systems (not changed in round 2: areas from memory)
W to the grid per m2 of sunlit area. The paper's own constants, nothing fitted: our design 81, good parts 177.

| System | Published | Our design | Good parts |
|---|---|---|---|
| DOE/NASA 1978, silicon | 92 | -12% | +91% |
| NASA OTPS 2024, mirrors | 174 | -53% | +2% |
| NASA OTPS 2024, flat | 105 | -23% | +68% |
| Japan, tethered, 1 GW (peak) | 168 | -52% | +5% |

- All four fall inside our range. The range is a factor of 2.2 wide, so this is a weak test. Areas are from memory; the NASA and Japan rows have low trust.
- These systems are studies. Nothing was built. Agreement with them is agreement with other plans, not with measurements.
- **G itself is not tested.** All four stand at 1 au, so K = 1 and there is no long beam. I know of no published pair "far and near, same collector" with numbers.
- ESA SOLARIS and CASSIOPeiA: found by title, no areas, not used.

## 5. What to look up next
`pages_wanted` in `data.json`: 12 links with what to look for. In this order:
1. Laboratory, strong light and heat: Landis review of temperature coefficients (NTRS 19950014125), GaAs tests (researchgate 224749064), BepiColombo and Solar Orbiter light tests (e3sconf espc2017_02007), Azur data sheet.
2. Flight inside 1 au: Akatsuki (e3sconf espc2017_18004), Magellan (OSTI 191170), BepiColombo operations (researchgate 335927980), Venus Express factsheet.
3. Measured Rosetta array data; then the pages for sections 3 and 4.
