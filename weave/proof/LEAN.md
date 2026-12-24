# What the computer has proved: `weave.lean`
24 December 2026, AI (Claude). Theorem numbers as in `v3/kepler.tex`.
- **Run:** `nice -n 10 lean -j1 weave.lean` with Lean 4.26.0 (core only, no Mathlib). About 3 minutes. Log: `lean_run.log`. No `sorry`; only Lean's three usual axioms (propext, Classical.choice, Quot.sound).
- **Numbers used:** any ordered field, so also the real numbers. Some parts need square roots to exist, which is true for real numbers.
- **An orbit is a curve in space here:** all x with n·x = 0 and |x| + e·x = p. "Meet" means a common point.

| Paper | Proved by machine |
|---|---|
| Theorem 1(a), any e(i), both directions | **Yes, complete.** 1(b) too |
| Theorem 2 | "If": yes. "Only if": yes as a rule for each pair of inclinations. The last small step from there (continuous e, intermediate value theorem) is on paper only |
| Corollary 3(a), exact limit | **Yes, complete** |
| Corollary 3(b), Jenkins, arctan √2 | **Yes, complete**, from his starting point and speed |
| Lemma 5, orbits as lines | **Yes.** "Linked" means here: the order changes from one side to the other. That this is the linking number is not in Lean |
| Theorem 7(a), formulas (8) and (9) | **Yes, complete** |
| Theorem 8, formulas (10), (11), (12): room for equal periods | **Yes** (`gap_equal_period`, `formula10`). Its last sentence, K orbits at c a/√K, is on paper only |
| Theorems 4, 6, 7(b), 7(c), 9, 10, 11 | No. Paper proofs only |
| Table 1, gravity itself | No |

- **To check the bridge:** read only the definitions (`V` to `Meet`, `Rule`, `Increasing`, `Admissible`, `NoCrossA`, `semi`, `h2`, `pA`, `eF`, `jL`, `jE`, `jP`) and the statements. Lean checks the rest.
- `core.lean` is the older, smaller file. `weave.lean` replaces it.
- No human expert has read it.
