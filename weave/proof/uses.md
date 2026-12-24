# Where else the weave could work (civil uses only)
24 December 2026. C = calculated (`check_j2.py`), W = web page read by a small model, G = guess.

## The problem near a planet: flattening
The Earth's belly turns the oval of each orbit. The speed depends on the tilt: it is proportional to 4 − 5·sin²(tilt). The weave needs the closest point near the node line, so different tilts fall out of step. (The turning of the planes does no harm: the rule is the same all round the axis.)

| Full weave, all tilts to 80°, no steering | First neighbours touch after (C) |
|---|---|
| Earth, 550 km | **2.7 days** |
| Earth, 1,200 km | 3.7 days |
| GPS height | 300 days |
| Geostationary height | 4.1 years from flattening alone; Sun and Moon are stronger there and not included |
| Moon, 100 km | 17 days, less in truth: its mass lumps are not included |

Holding e = 0.005 at 550 km would cost 370 m/s a year at 53° and 1,800 m/s at small tilts (C). **A full weave in low orbit is not practical.**

## Two versions that do work near the Earth
**A. One tilt only, "ring layer".** All planes have the same tilt, the same small oval and the same closest point.
- All ovals then turn together. No two planes cross, except at the moments when the closest point is 90° from the node line. At 53° and 1,200 km that first happens after about 40 days, then every 80 days (C).
- **At 63.4° the oval does not turn at all.** In a test with the Earth's first three flattening terms the height difference at the node stayed at 67.5 to 67.7 km for 180 days (C, e = 0.005, 1,200 km; no Moon, Sun, drag or light push).
- Room between the closest planes at 1,200 km, e = 0.01: 18 km for 12 planes, 9 km for 24, 4 km for 48 (C).
- Close relative: an Amazon patent, [US 11,414,218](https://patentimages.storage.googleapis.com/49/1d/76/fd6c59c319e007/US11414218.pdf), separates planes with slightly *different* ovals, closest point at 90°, about 1 km (W). Check it before any real use.
- [Lifson and colleagues](https://arxiv.org/abs/2203.13354) stack whole layers a few km apart, but planes inside one layer still cross and rely on timing (W).

**B. Small clusters.** Tens of satellites within a few km. Take the weave round the cluster's own middle orbit: e = tilt difference.
- This is the known e/i separation, for many satellites at once. New is only the law: smallest distance = about 1.9 × cluster radius / √K, and no cluster of this kind does much better.
- Example: 81 satellites in a disc of 1 km radius keep about 210 m (C, ideal). The disc stands across the flight direction.
- Steering at 650 km: about 11 m/s a year for 1 km radius (C, only for the turning ovals). Small electric engines can do that (G).

## The list
| Use | Fits? | Within 10 years |
|---|---|---|
| **Clusters: joined radio dishes, radar, computing in space** | Yes, version B. Google plans [81 satellites within 1 km at 650 km, two test satellites by early 2027](https://research.google/blog/exploring-a-space-based-scalable-ai-infrastructure-system-design/) (W); their design is flat in the orbital plane | **Most real** |
| Internet or Earth-watching layer at 63.4° | Yes, version A. Gain: a dead satellite stays out of the other planes until drag changes its height | Possible, but operators already use timing and dodging |
| Telescopes round the Sun, seen as one big one | Best physics: no flattening. LISA is a first step in this geometry | Beyond 10 years for many craft (G) |
| Solar-storm watch round the Sun, tens of craft | Yes: views from all sides, one lap time (Theorem 2), room of millions of km. But plain circles are safe enough for tens | Little need for the weave |
| Swarm round an asteroid | Poor: lumpy gravity and light push rebuild the orbits in days | No (G) |
| Moon, low orbits | Poor: mass lumps. Higher orbits: the Earth disturbs | Only version A, special tilts, unchecked |
| Sunshade at the point between Earth and Sun | No. The orbits there are not Kepler ellipses | No |

## Honest verdict
- **Most real in 10 years: small clusters (B).** But that is the part of the weave that engineers already know. Our gain there is the clean limit for the number of satellites.
- **Most "ours" and still realistic: the 63.4° ring layer (A)** and swarms round the Sun with one lap time.
- For ten craft nobody needs a weave. It starts to pay when there are so many orbits that nested circles come too close: its room shrinks as 1/√K, that of circles as 1/K.
- Next step for A: a one-year run with Moon, Sun, light push and drag, and a check of the patent.
