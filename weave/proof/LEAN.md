# What the computer has proved: `weave.lean`
24 December 2026, AI (Claude). Theorem numbers as in `v3/kepler.tex`.
- **Run:** `nice -n 10 lean -j1 weave.lean` with Lean 4.26.0 (core only, no Mathlib). About 3 minutes. Log: `lean_run.log`. No `sorry`; only Lean's three usual axioms (propext, Classical.choice, Quot.sound). 36 theorems are listed at the end of the log.
- **Numbers used:** any ordered field, so also the real numbers. Some parts need square roots to exist, which is true for real numbers.
- **An orbit is a curve in space here:** all x with n·x = 0 and |x| + e·x = p. "Meet" means a common point.

| Paper | Proved by machine |
|---|---|
| Theorem 1(a), any e(i), both directions | **Yes, complete.** 1(b) too |
| Theorem 2, any e(i), both directions, no continuity needed | **Yes, complete** (`theorem2_full`) |
| Corollary 3(a), exact limit | **Yes, complete** |
| Corollary 3(b), Jenkins, arctan √2 | **Yes, complete**, from his starting point and speed |
| Theorem 4, linked, no continuity needed | **Yes** for equal p and equal period (`theorem4_equal_p`, `theorem4_equal_a`), with "linked" as in the next line |
| Lemma 5, orbits as lines | **Yes.** "Linked" means here: the order changes from one side to the other. That this is the linking number is not in Lean |
| Theorem 7(a), formulas (8) and (9) | **Yes, complete** |
| Theorem 8, formulas (10), (11), (12): room for equal periods | **Yes** (`formula_gapa_both`, `formula10`, `gap_equal_period`). Its last sentence, K orbits at c a/√K, is on paper only |
| Theorem 9, best constant | Only the twisted lines of the lower bound: distance and equal sign (`bundle_...`). Counting, limit and upper bound: no |
| Theorems 6, 7(b), 7(c), 10 (no full sphere), 11 (Hopf) | No. Paper proofs only |
| Table 1, gravity itself | No |

- **To check the bridge:** read only the definitions (`V` to `Meet`, `Rule`, `Increasing`, `Admissible`, `NoCrossA`, `semi`, `h2`, `pA`, `eF`, `bundleN`, `jL`, `jE`, `jP`) and the statements. Lean checks the rest.
- `core.lean` is the older, smaller file. `weave.lean` replaces it.
- No human expert has read it.
