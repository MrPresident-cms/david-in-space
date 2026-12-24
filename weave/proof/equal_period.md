# Open question 2: room between orbits of equal period
24 December 2026, proof department (AI, Claude). No human expert has checked this. Marks: **P** proved on paper, **M** also machine-proved in `weave.lean`, **N** numbers only, **G** guess.

**Answer: yes, there is a bound like (9). P, M.** It holds up to the exact limit of Corollary 3(a).

## Setting
All orbits have the same semi-major axis a. e = F z×n, F > 0, so e = F sin i and p = a(1 − F² sin² i).
Two orbits with unit normals n₁ ≠ n₂, inclinations i₁, i₂ < 90°, angle θ between the normals. S = largest of sin i₁, sin i₂. ε = F S. Assume √2·ε < 1.
u = unit vector on the common line of the planes, w_j = (z×n_j)·u, Y = z·u.

## Theorem E
**(E1) Exact gap on the common line. P, M (`gap_equal_period`).**

a(1/r₁ − 1/r₂) = F(w₁ − w₂) · [(1+Fw₁)(1+Fw₂) − F²Y²] / [(1−e₁²)(1−e₂²)],  with |w₁ − w₂| = (cos i₁ + cos i₂) tan(θ/2).

The bracket is at least (1−ε)(1−√2 ε) > 0 (`bracket`). So on both sides

a|1/r₁ − 1/r₂| ≥ F(cos i₁ + cos i₂) tan(θ/2) · (1−ε)(1−√2 ε).

**(E2) Distance of the two curves. P, M (`formula10`).**

D ≥ a·F(cos i₁ + cos i₂) sin(θ/2) · (1−ε)²(1−√2 ε) / [ (1+ε)·(1 − ε² + F√(2(1+ε²))) ].

**(E3) The order 1/√K. P (paper only).** Let F sin I < 1/√2, I < 90°. For every K there are K orbits of equal period with inclinations up to I and mutual distance at least c·a/√K, where c > 0 depends only on F and I. With Theorem 7(c) and Theorem 4 this order is the best possible for these families.

## Proof
**(E1)** On an orbit in the direction u: a/r_j = (1+Fw_j)/(1−e_j²). For u ⊥ n_j we have w_j² + Y² = sin² i_j, so 1−e_j² = 1 − F²(w_j²+Y²). Then
(1+Fw₁)(1−F²w₂²−F²Y²) − (1+Fw₂)(1−F²w₁²−F²Y²) = F(w₁−w₂)[(1+Fw₁)(1+Fw₂) − F²Y²]
is an identity. With u = n₁×n₂/sin θ, w₁−w₂ = −(cos i₁+cos i₂)(1−cos θ)/sin θ, as in Theorem 7(a).

*Bracket.* Let V = √(S²−Y²). Then |w_j| ≤ V ≤ S < 1/F, so both factors are at least 1−FV > 0. The bracket is at least (1−FV)² − F²Y² = (1−FV−F|Y|)(1−FV+F|Y|). As (V+|Y|)² ≤ 2S², the first factor is at least 1−√2ε. The second is at least 1−ε.

**(E2)** Let x₁, x₂ be points of the orbits at distance D, r₂ = |x₂|. Write x₂ = αd + βm with d = ±u, α ≥ 0 and m = n₂×d.
1. |n₁·x₂| ≤ D and |n₁·m| = sin θ, n₁·d = 0. So |β| sin θ ≤ D.
2. Let y = ρd, ρ > 0, be the point of orbit 2 on the ray of d. Subtract r₂ + e₂·x₂ = p₂ from ρ(1+e₂·d) = p₂: (ρ−α)(1+e₂·d) = (r₂−α) + β e₂·m. As 0 ≤ r₂−α ≤ |β|, we get |ρ−α|(1−ε) ≤ |β|(1+ε). Hence (1−ε)|y−x₂| ≤ |β|√(2(1+ε²)).
3. Let g_j(x) = |x| + e_j·x − p_j. It is 0 on orbit j. As g₁(x₁) = 0, |g₁(x₂)| ≤ (1+ε)D. The function g₁−g₂ is affine with gradient e₁−e₂, and |e₁−e₂| ≤ 2F sin(θ/2). So |g₁(y)| ≤ (1+ε)D + 2F sin(θ/2)|y−x₂| ≤ D[(1+ε) + F√(2(1+ε²)) / ((1−ε)cos(θ/2))].
4. On the other side g₁(y)(1+Fw₂) = (1+Fw₁)p₂ − (1+Fw₂)p₁ = aF(w₁−w₂)·[bracket], up to the common sign of w_j when d = −u. So |g₁(y)|(1+ε) ≥ aF(cos i₁+cos i₂)tan(θ/2)(1−ε)(1−√2ε).
5. Combine 3 and 4, multiply by (1−ε)cos(θ/2) and use cos(θ/2) ≤ 1. ∎

**(E3)** As in Theorem 7(b): a largest set of normals in the cap of radius I with mutual angles ≥ θ, sin(θ/2) = sin(I/2)/√K, has at least K elements. Use (E2) with cos i₁+cos i₂ ≥ 2cos I and S = sin I. ∎

## How good is it?
- **The factor 1−√2ε is needed. P.** On the common line D ≤ |r₁−r₂| = aF|w₁−w₂|·[bracket]/((1+Fw₁)(1+Fw₂)). Let both normals tend to one normal of inclination i with F sin i = ε, along a direction for which Y = sin i/√2 and w = −sin i/√2. Then the bracket tends to 1−√2ε. So no bound of the form c·a·θ can have a c that vanishes more slowly at the limit of Corollary 3(a).
- **Numbers. N.** `check_equal_period.py`, about 3,000 random pairs, F from 0.01 to 1, up to 99.99% of the limit in sin i: (E1) holds to 2·10⁻¹⁵. The smallest true distance divided by the bound was 1.034 (small F), the median 5.4.
- **Which arrangement?** (E2) covers arrangement (B), where e is proportional to sin i. Arrangement (A) is not covered.
- **G:** the same proof should give a bound for every smooth e(i) for which e and h have positive derivatives, with constants from these derivatives. Not worked out.

## Theorem 7(c), read as a hostile reader
**Verdict: the proof is correct. I found no gap that changes the statement.** Not machine-proved.

| Step | Check |
|---|---|
| Linked means different planes and opposite signs on ±d | Right. So \|(k₁−k₂)·d\| > \|q₁−q₂\| ≥ 0: the lines are skew, and κ > 0 follows for K ≥ 2 |
| On one side \|1/r₁−1/r₂\| ≤ distance of the lines | Right. The two values are B+A and B−A in size, B = distance, \|A\| < B. The smaller one is B−\|A\| |
| δ ≤ 2κ | Right, both feet lie in the ball of radius κ |
| Cylinder piece of length 2√(ρ²−(κ+δ/2)²) lies in the ball | Right: a point at height s has \|x\|² ≤ s² + (κ+δ/2)² |
| δ/κ → 0 from ρ = 2κ+δ | Right. In numbers: Kδ² ≤ (16/(3√3))(2κ+δ)² ≤ (256/(3√3))κ². The rate depends only on K |
| ρ = √(3/2) κ | Allowed only if δ < 2(√(3/2)−1)κ = 0.449κ. True for large K. One could add these words |
| Constant | ρ³/√(ρ²−κ²) is smallest at ρ² = 3κ²/2 and is (3√3/2)κ² there. Kδ² ≤ (8/3)(3√3/2)κ² = 4√3 κ². C = 48^(1/4) = 2.63215 |
| Back to distances | Right: on that side \|r₁−r₂\| = r₁r₂\|1/r₁−1/r₂\| ≤ R²δ, and these are points of the two orbits |
| Corollaries for equal p and equal a | κR² = εp/(1−ε)², and κR² = aε(1+ε)/(1−ε). Both right |

- Rounding only: 2.63215 is larger than 2.632, so the table should say "≤ 2.633", not "≤ 2.632". "≤ 2.721" is right (2.7203).
- **G:** C is not the best constant. The volume count ignores the empty space between round rods.
