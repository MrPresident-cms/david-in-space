# When the ovals turn: a small theorem
Setting as in kepler.tex: all rings have the same p, tilt i, normal n, N = unit vector to the rising node. AI proof, not read by an expert. Only the identity in part 1 is checked in Lean (`turn_identity.lean`).

Turn each perihelion in its own plane by an angle w away from the node: **e** = e(i) (cos w N + sin w n x N).

**Theorem 1 (all turn by the same angle).** Let e(i) = F sin i. Then for every pair of rings the signed gap p(1/r1 - 1/r2) on the common line is exactly cos w times the gap without the turn. So no two rings meet and all stay linked for |w| < 90 deg. At w = 90 deg all pairs meet at once.

*Proof.* sin i (n x N) = n x (z x n) = z - (z.n) n. So **e** = F (cos w z x n + sin w (z - (z.n) n)). On d parallel to n1 x n2 the terms with n1 and n2 vanish and the two terms with z cancel. What is left is cos w times the old difference. With the dictionary lemma of the paper the rest follows.

**Theorem 2 (the angle depends on the tilt).** Let g = e cos w and h = e sin w be smooth functions of i, with g > 0, g' > 0 and
4 g' g cot i > (h' - h cot i)^2 for 0 < i <= I < 90 deg (g'(0) > 0, h smooth as a vector field at i = 0). Then no two rings with tilts up to I meet, and all are linked. If the inequality is violated with ">" the other way somewhere, some near neighbours of the continuous family meet.

*Proof.* Take a step of length s in the direction (cos c along the tilt, sin c around the axis). The change of **e** along the common line of the two planes is, up to one common sign, s (g' cos^2 c + g cot i sin^2 c + (h' - h cot i) sin c cos c). This form is positive for all c exactly under the condition. The cap of normals is geodesically convex and d is constant along a great circle, so integrating as in the theorem on general families (kepler.tex, eq. int) gives a gap that is never zero, with one sign for all pairs. If the form takes both signs, it is zero in some direction, and pairs there change sign.

**Corollary (one common angle, any rule e(i)).** With x = e'/e and y = cot i the condition is
|w| < 2 arctan sqrt( min over i of min(x/y, y/x) ). For e = F sin i this is 90 deg. For the arrangement of our swarm, e ~ sin(i/2) up to 84 deg, it is 47.0 deg.

**Relativity.** The turn per lap is 6 pi GM/(c^2 p) = 3.293e-7 rad = 0.0679 arcsec, the same for every ring, because p is the same. Counted in laps, the family e = F sin i stays linked for 4.77 million laps of each ring. Counted in time, steep rings are slower: w = 3 (GM)^1.5 / (c^2 p^2.5) (1 - e^2)^1.5 t. Theorem 2 then gives **2.03 million years** for e = F sin i and **1.21 million years** for our arrangement (first order in GM/c^2, relativity alone).

**Turning of the nodes alone does no harm.** If a slow force has the axis of the weave as its axis and turns only the nodes, by an angle that depends on the tilt, the family still follows the rule, so nothing crosses.

**Theorem 3 (room for errors).** Let the ideal rings (any closed curves) keep a distance of at least g, and let each wheel centre stay within s of its own ideal ring. Then centres on different rings stay at least g - 2s apart, so they cannot meet while s < g/2. Discs of radius R need s < g/2 - R. *Proof.* Triangle inequality.
If p is off by a share of at most q, the plane by at most q (rad) and **e** by at most q, a point of the ring moves by at most r ( q + (q + q/u)/(1 - q/u) ), u = p/r, about r q (2 + 1/(1-e)) <= 3.3e8 km x q here. So q < 2.8e-4 (one arc minute) uses up half of 188,000 km. Wheels on the SAME ring are not covered.
