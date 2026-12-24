# Theorem numbers: proof files to paper
Old = `proof/theorem.tex`, `proof.md`, `uses.md`, `check_*.py`, `weave.lean`. New = `v3/kepler.tex` (the combined `v3/weave.tex` has the same new numbers).

| Old | New | What |
|---|---|---|
| Theorem 1 | Theorem 1 | equal p, if and only if e grows. Old part (c), tilt 90 degrees, is not in the paper |
| Theorem 2 | Theorem 2 | equal period (one lap time) |
| Corollary 3 | Corollary 3 | F up to 1/sqrt 2; exact limit of Jenkins' family |
| Theorem 4 | Theorem 4 | linked once |
| **Theorem 5** | **Theorem 7** | room. New (a) = old formula and lower bound; new (b) = K orbits with c p/sqrt K; new (c) = upper bound |
| **Lemma 6** | **Lemma 5** | orbits are lines |
| **Theorem 7** | **Theorem 6** | all rules, now named "after Salvai" |
| - | **Theorem 8** | new: room for equal periods (`equal_period.md`, Theorem E there) |
| - | **Theorem 9** | new: the best constant (`best_constant.md`, Theorems 2 and 3 there) |
| Theorem 8 | Theorem 10 | no continuous full sphere |
| Theorem 9 | Theorem 11 | Hopf circles |

Changed words and signs: tilt t = inclination i; largest tilt T = I; lap time = period; order A, B = arrangement (A), (B).

Changed content:
- Theorem 7(c) is wider than old Theorem 5: it holds for all pairwise linked ellipses, also with different p, so also for equal period. Its proof is new (24 December) and was not seen by the critic.
- Corollary 3(b) now says that Jenkins' closest point is at the descending node (mirror image of our family).
- Section 6 of the paper says why "continuous" is needed.

Table 1 comes from `src/gaps.py` (new version, 30 seconds, also equal period).
