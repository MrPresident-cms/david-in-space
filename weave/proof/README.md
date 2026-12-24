# The woven sphere: the proof, checked and extended
24 December 2026, proof department (AI, Claude). No human expert has checked this. Full statements and proofs: `theorem.tex` (same numbers).
Marks: **P** = proved on paper. **M** = also proved by machine (z3 over all real numbers, sympy, Lean). **N** = numbers only.

## 1. The idea in one picture
Every orbit has a tilt t, an oval-ness e(t), and its closest point on the climbing node line. All orbits of one tilt lie on one doughnut.
- **Same p for all.** Use X = p/r − 1 and Y = sin(latitude). Then the doughnut is an ellipse: X²/e² + Y²/sin²t = 1.
- **Same lap time for all.** Use r and height z (a = 1). Then the doughnut is an ellipse too: (1−r)²/e² + z²/h² = 1, with h = √(1−e²)·sin t. h is how high the orbit climbs.
- Ellipses with one centre do not touch exactly when one is bigger in *both* directions. That is the whole proof.

## 2. Theorems
**Theorem 1 (same p). P, M.** One orbit for each plane with tilt below 90°, e(0) = 0, e < 1.
- (a) No two orbits meet **if and only if** e grows strictly with the tilt. No smoothness is needed.
- (b) For e = F·sin t, 0 < F ≤ 1: every point with |p/r − 1| < F·cos(latitude) lies on exactly one orbit, no orbit leaves this shell, and every e is below F.
- (c) At exactly 90° (F < 1): these orbits form the skin of the shell. They all pass the two points r = p on the axis and meet only there. At the poles the shell has thickness 0.

**Theorem 2 (same lap time). P, M.** No two orbits meet **if and only if** e *and* h both grow strictly (e continuous).
- e = F·sin t with **one lap time for all** works for every tilt below 90° when F ≤ 1/√2 = 0.707. For bigger F the exact limit is sin t = 1/(√2·F).
- **Jenkins' limit is now exact.** His family has e = d√(1−d²) and h = d. It works up to d = 1/√2, tilt = arctan √2 = 54.7356°. That is the √½ he guessed. It fails there because his e stops growing, *not* because of the equal lap time. Past the limit, d and √(1−d²) have equal e and touch on the node line.

**Theorem 4 (linked). P.** Two orbits that do not meet are linked exactly once, in both families (e continuous).

**Theorem 5 (room). P; N for the constants.** Same p, e = F·sin t, θ = angle between the two normals.
- On the common line of the planes: p·|1/r₁ − 1/r₂| = F·(cos t₁ + cos t₂)·tan(θ/2). Exact.
- True distance of the two curves: D ≥ p·F·(cos t₁ + cos t₂)·sin(θ/2) / [(1+F)·√(1+F²)·√(1+(1+F)²)].
- K orbits up to tilt T can always be placed with D ≥ c·p/√K. **No rule of any kind** with one p and e ≤ ε beats about 2.64·ε·p/((1−ε)²√K). So **1/√K is the best possible law**, only the number in front can improve.

**Lemma 6 (orbits are straight lines). P.** Fix p. Give the orbit (n, e) the straight line through the point **e** with direction **n**.
- e is the distance of the line from the origin. e < 1 means: the line hits the unit ball.
- Two orbits meet exactly when their lines meet. The gap at the node, p·|1/r₁ − 1/r₂|, is the distance of the lines.
- So "orbits that never cross" is the same problem as "straight lines that never cross", and "most room" is the packing of round rods.

**Theorem 7 (all rules). P.** Let 1/r = q(n) + k(n)·u be any smooth rule, one ellipse per normal n in a convex set inside an open hemisphere. Put Y = k × n.
- If ⟨∇_v Y, v⟩ > |dq(v)| in every direction v, the orbits never meet, are all linked, and fill a region, one through each point.
- If they never meet, the same holds with ≥ (up to a sign). For equal p it says: Y is a strictly monotone vector field.
- So our family is **not** the only one. There are infinitely many, and small changes of a good rule stay good. Example: to e = F(z × n) add the part of any fixed vector w that lies in the orbital plane. The gaps at the nodes stay exactly the same (only e < 1 must hold).

**Theorem 8 (no full sphere). P.** No continuous rule can give *every* plane through one line through the star its own closed curve round the star without a crossing. Proof: the crossing distance on that line is a continuous function on a circle, so it takes some value twice. This holds for any curves, not only Kepler. **So "tilt below 90°" is the natural end of every weave that looks the same all round its axis.**

**Theorem 9 (Hopf). P.** Moving each point only along its ray turns our shell into space without the axis, and every orbit into a Hopf circle in the same plane (mirrored). "It is the Hopf fibration without one fibre" is now a theorem.

## 3. The questions, answered
| Question | Answer |
|---|---|
| Is "e grows strictly" necessary? | Yes for equal p (Theorem 1a). For equal lap time h must grow too |
| One lap time for all orbits? | Not with equal p. Yes with equal a and F ≤ 0.707. Then the whole swarm repeats after one lap |
| Closest point elsewhere than the node line? | For orbits of one tilt: fine at any fixed angle except exactly 90°, where they all cross. The node line gives the most room |
| Lower limit for the gap in K? | c·p/√K, Theorem 5 |

## 4. The proof in the paper, line by line (`weave.tex`)
| Line | Verdict |
|---|---|
| 23 "If all share p, the limit goes away" | True but misleading. With one lap time the limit goes away too. The size rule makes the limit |
| 26-29, the rule | Correct. Say F ≤ 1 (else e can reach 1) |
| 31, no crossing for constant F | **Correct and complete** below 90°. Add: latitude not ±90° (there the shell is empty) |
| 31, "exactly one orbit" | Correct. Existence is only implied; one sentence is missing |
| 33, "any growing function" | Say *strictly* growing, e(0) = 0, e < 1. F is suddenly a function of t and is undefined at t = 0 |
| 33, end | t₁ = t₂ is not treated: there the last value is 0, not < 0. It still works, because c < 1 and the expression grows strictly |
| 33, "linked once" | Right, but it needs one sentence: the star lies inside both, so exactly one node point lies inside the other ring |
| 36, "picture of the Hopf fibration" | Claimed, not proved. Theorem 9 closes it |
| 41, gap about e·p/√K | Tested only. Theorem 5 proves the order 1/√K |

Nothing in the paper's proof is wrong. The new proof is shorter and gives "if and only if".

## 5. Machine checks
- `check_symbolic.py`: 12 identities (sympy) and 9 statements (z3, "no counterexample exists in the real numbers"). All proved.
- `core.lean`: Lean 4.26 accepts two theorems with no gaps: `nested` (ellipses) and `one_orbit` (two orbits through one point are the same). They hold in every ordered ring, so for the real numbers. mathlib was **not** installed (its servers are blocked here), so the step from orbits to these formulas is by hand and sympy, not in Lean.
- `check_attack.py`: an optimiser hunted for crossings. It found none inside the proved limits, and found one each time we allowed 0.2 to 3° more than the limit (Jenkins 54.9° and 58°; equal lap time F = 0.8 at 64°, F = 1 at 46°). 20,000 random points of the shell: each has its orbit. In 200 random pairs the true distance was always at least 1.34 times the proven lower limit.
- Not machine-proved: Theorems 4, 7, 8, 9 and the bounds of Theorem 5 (paper proofs, some tested with numbers).

## 6. What is old, what may be new
- **Old:** nested doughnuts (Jenkins, [page 1](https://burtleburtle.net/bob/scifi/dyson.html), [page 2](https://burtleburtle.net/bob/scifi/itzuorb.html)). Page 2 opened today: same lap time, major axis in the middle plane, no formula, no proof. So the paper may drop "could not be opened".
- **Old:** families of straight lines that never cross, and their conditions (Gluck and Warner; Salvai; [Harrison 2015](https://arxiv.org/abs/1412.8448), [2019](https://arxiv.org/abs/1911.06804)). Our lemma carries them over to orbits. Theorem 7 is close to theirs.
- **Old:** the node-distance test for two orbits (Kholshevnikov and Vassiliev), and a lower bound for the distance of two ellipses ([Mikryukov and Baluev 2019](https://arxiv.org/abs/1905.10096)). For small tilts: e/i separation of satellites.
- **Not found in about 15 searches (so "we did not find", not "first"):** orbits-as-lines lemma, the ellipse proof, the exact Jenkins limit, one lap time up to 90°, the 1/√K law as best possible, "no full sphere", the ray map to Hopf circles.
- A geometer will find the proofs short. The lemma and the 1/√K law are the parts worth showing to one.

## 7. Limits
- **Better order for the paper:** golden angle with cos³t in equal steps and e = F·sin t. Smallest node gap 1.26 to 1.30 instead of 1.08 to 1.23 (times e_max·p/√K, 300 and 1,200 orbits, tilts up to 75-84°) (N). More orbits then lie flat; the effect on the light was not calculated.
- Curves only, no bodies, no forces besides the star. Theorem 5's upper bound is for one p, not for equal lap time. The best constant is open: the best we built has 1.30, the proven ceiling is 2.64 (node gap, large K, small e).
- Books and older German papers on conics in space were not searched; Salvai and Gluck-Warner are cited through Harrison.
