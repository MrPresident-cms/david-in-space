# Open question 1: the largest smallest gap of K linked orbits with equal p
Setting: K oriented lines l_j = {e_j + s n_j}, e_j perp n_j, |e_j| <= eps, mutual distances >= d (for equal p this is the gap p|1/r1-1/r2|).
Constant C_K = largest d sqrt(K)/eps. Paper: 1.269 (arrangement B) and 2.633 (ceiling, K -> infinity).

*Note after a referee: that a parallel bundle can be made skew at small cost is known (Ismailescu and Laskawiec, arXiv:1809.10721), and the weight of Theorem 1 is known from coverings (K. Bezdek and Litvak, arXiv:0903.4842). We did not find the upper bounds for lines through a ball. The paper has the corrected wording. Theorem numbers here are those of this note.*

**Answer. As asked, the question is closed: C_K -> sqrt(2 pi/sqrt 3) = 1.9046.** Ceiling and arrangement meet. The bad news: the optimum is a
bundle of almost parallel lines (orbits in almost one plane). With a real spread of tilts the constant is lower (section 3), and there questions stay open.

## 1. Ceiling
**Theorem 1 (every K >= 2) [proved, elementary].** d <= 2 eps/(sqrt K - 1).
Proof. Let R = eps + d/2 and give the ball |x| < R the weight w = 1/(pi sqrt(R^2-|x|^2)). A line at distance a < R from the centre has
int w ds = (1/pi) int ds/sqrt(R^2-a^2-s^2) = 1, whatever a is. The ball has int w dV = 4 int r^2/sqrt(R^2-r^2) dr = pi R^2.
The open cylinder of radius d/2 round l_j consists of lines parallel to l_j at distance < R, so its weight is exactly its cross-section pi d^2/4.
The cylinders are disjoint: K pi d^2/4 <= pi (eps+d/2)^2. Take roots. QED
(w is the best radial weight: tangent-type measures 2 pi a da on the distances give density 1 in the ball, so no other radial weight does better.)
**Theorem 2 (K -> infinity) [proved, using the theorem of A. Bezdek and W. Kuperberg].** d <= (sqrt(2 pi/sqrt 3) + o(1)) eps/sqrt K.
What they prove: a packing of space with congruent INFINITE circular cylinders, any directions, has upper density (limsup over balls round the origin)
<= pi/sqrt 12. It says nothing directly about one fixed ball, so this step is needed:
Lemma U. For each h > 0 there is m such that disjoint infinite open cylinders of radius 1 fill at most pi/sqrt 12 + h of ANY ball of radius >= m.
Proof. If not, there are packings F_j and balls B_j of radius m_j -> infinity, centred at 0, filled to more than pi/sqrt 12 + h. The packings (sets of
lines with mutual distances >= 2, empty set allowed) form a compact space, and the share f(F) of the unit ball at 0 that F fills is continuous on it.
Shift F_j by a random vector of B_j and take a weak limit of these laws: a translation invariant probability measure with mean f >= pi/sqrt 12 + h.
By the ergodic theorem for R^3 the density over balls exists for almost every packing, and its mean is this number.
So some packing has upper density >= pi/sqrt 12 + h, against the theorem. QED
Proof of Theorem 2. By Theorem 1 d -> 0. Lemma U holds for our lines (they are infinite) in all balls of radius m d/2. Let k be the uniform
probability density on such a ball and U the union of the cylinders. Then int_U w <= int w (1_U * k) + |w*k - w|_1 <= (pi/sqrt 12 + h) pi R^2 + o(1),
as w is integrable. The left side is K pi d^2/4. Hence K d^2 <= (2 pi/sqrt 3 + o(1)) eps^2. QED
Reading: lines through a ball cannot be packed better than parallel lines (discs in a disc). One sign of linking cannot lower the ceiling, see section 2.
**Consequence for Theorem 7(c) [proved].** Its lines l_j lie in the ball kappa, so two of the K orbits are closer than 2 kappa R^2/(sqrt K - 1) for every
K >= 2, and C = 48^(1/4) may be replaced by 1.9046. Last line of Table 1: 1.905 (equal p), 1.969 (equal a, was 2.721).

## 2. Arrangement that reaches the ceiling
**Theorem 3 [proved, elementary].** Take K points x_j of a hexagonal lattice in the disc |x| <= eps of the plane z = 0, spacing d, and the lines
x_j + s(z + b z cross x_j), b > 0. All pairs are skew with the same sign, all directions differ, e_j = x_j, tan(tilt) = b|x_j|, and
distance^2 = |v|^2/(1 + b^2 |x_1 x v|^2/|v|^2) >= d^2 cos^2 I, with v = x_1-x_2 and tan I = b eps the largest tilt.
So the constant is at least (1.9046 - o(1)) cos I, and 1.9046 for I -> 0. Better than 1.269 up to I = 48 degrees.
Proof: n_1 x n_2 is a positive multiple of v + b t z with |t| = |x_1 x x_2| = |x_1 x v|, and e_1-e_2 = v is perpendicular to z. The number of points is 2 pi eps^2/(sqrt 3 d^2)(1+o(1)). QED
Direct check of all pairs, K = 10,000: 1.9025 (I = 2.9), 1.876 (I = 10), 1.652 (I = 30 degrees).

## 3. When the tilts must really spread
**Local problem [proved].** For e = r(i) on circles (paper, Theorem 1), neighbour at offset v = (dr, r cos i dphi) perpendicular to the line (eps = 1):
gap = (k v1^2 + v2^2)/sqrt(k^2 v1^2 + v2^2) + O(|v|^2), k = (d i/d ln r)/tan i. The main term is at most |v| (Cauchy-Schwarz), and
equal to |v| in all directions exactly for k = 1, that is sin i proportional to r, the law of (B). (General field: gap |<Mv,Jv>|/|v| of the task.)
Let D(k) be the least cell area of a lattice whose vectors all have gap >= 1. Then sqrt3/2 <= D(k) = D(1/k) <= 1 [proved: Cauchy-Schwarz, D(1) = sqrt3/2
hexagonal; the square lattice always works as (k a^2+b^2)^2 >= k^2 a^2+b^2 for integers]. Values [numerical]: k = 0.8: 0.871, 0.5: 0.899, 0.2: 0.953, 0.05: 0.988.
**Theorem 4 [proved].** Every C^2 law with i' > 0 on [0,1] (smooth at the centre) has arrangements with constant -> sqrt(int_0^1 2 pi r cos i / D(k) dr).
Proof: cut the disc into small squares of fixed side, put the best local lattice for spacing d(1+h) into each, leave margins c d between them.
Near pairs obey the local formula, pairs in different squares gap >= c'|v|, far pairs are bounded below by compactness (e(i) rises, so no two lines meet).
Let d -> 0, then side and h -> 0. QED
**Corollary [proved].** Covering all tilts up to any I < 90 degrees does not lower the supremum 1.9046: take i = a r + (I-a) r^m, a -> 0, m -> infinity.
For I = 84: a = 0.3, m = 8 gives 1.722; 0.1, 20: 1.812; 0.03, 60: 1.864; 0.003, 1000: 1.901 [numerical D(k)]. But most orbits are then almost flat.
**Law of (B), e = eps sin i/sin I. Theorem 5 [proved].** For I < 90 the best constant (K -> infinity) with this law is exactly sqrt(4 pi (1-cos^3 I)/(3 sqrt3 sin^2 I)):
1.768 (I = 45), 1.680 (60), **1.5628 (84)**, 1.555 (I -> 90). (B) itself reaches 1.269, so its golden-angle spiral is the weak part, not the law.
Lower bound: Theorem 4 with k = 1. Upper bound: locally gap = |v|(1+o(1)), so in small squares it is a packing of equal discs (Thue, Fejes Toth).
**Explicit arrangement (H), exact for every K [proved].** Same law, lines on rings of radius r (in units eps, sin i = r sin I). Bands of rings with the same
number n of lines, each ring turned by half a step (pi/n). gap = (cos i1+cos i2) tan(th/2)/sin I grows with the angle th, and is >= |r1-r2| since
(cos a+cos b) tan((a-b)/2) = sin a - sin b. So only three things matter: 2pi/n within a ring, pi/n between neighbours, |r1-r2| >= d for all other pairs.
`rings.c` finds the best bands. All-pairs check, I = 84 degrees (constant; (B) has 1.269 to 1.273):
| K | 50 | 100 | 200 | 500 | 1,000 | 2,000 | 5,000 | 10,000 | limit |
|---|---|---|---|---|---|---|---|---|---|
| (H) | 1.520 | 1.504 | 1.498 | 1.497 | 1.500 | 1.503 | 1.507 | 1.514 | 1.5628 [proved] |

## 4. Search without assumptions (`opt.c`, L-BFGS on a soft minimum, all pairs one sign, tilt <= 84) [numerical, local optima]
| K | 50 | 100 | 200 | 500 | 1,000 | 2,000 |
|---|---|---|---|---|---|---|
| n and e free, best run | 2.034 | 1.962 | 1.897 | 1.918 | 1.739 | 1.901 |
| tilt reached there (degrees) | 0.6 | 1.3 | 0.9 | 1.3 | 63 | 9 |
| law of (B), n free | 1.556 | 1.534 | 1.527 | 1.520 | 1.522 | 1.524 |
| Theorem 1 | 2.329 | 2.222 | 2.152 | 2.094 | 2.065 | 2.046 |
The free search flattens by itself to the bundle of Theorem 3. The K = 1,000 run is not converged. Small K may exceed 1.9046, as lines may sit on the rim.

## 5. What stays open
- The useful question is now: best constant for a GIVEN spread of normals. For normals uniform on the cap (rotation symmetric field, best local
  lattices) we get 1.837 (I = 30), 1.604 (60), 1.379 (75), 1.155 (84), and 0 for I -> 90 [numerical]. No ceiling below 1.9046 is known to us there.
  That a symmetric field is best for this is a guess.
- The rate in Theorem 2: its o(1) is not explicit. Theorem 1 is explicit.
- Sources: Bezdek and Kuperberg, Mathematika 37 (1990), was not read in full. We took its statement and the definition of density from arXiv:2310.06943 and
  arXiv:1309.6996 (Kusner, who has an explicit bound for finite cylinders). Please check the original before citing.
Programs in `best/`: opt.c, rings.c, local.py, laws.py, check.py, check2.py (weights, local formula, one-point test); outputs *.log, runs/. No Lean proof yet.
