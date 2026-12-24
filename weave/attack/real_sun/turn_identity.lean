/- Common turn: e = F (C (z x n) + S (z - (z.n) n)), C = cos w, S = sin w. The signed gap of two orbits, times |n1 x n2|, is C times the old one.
   n1 = (a,b,c), n2 = (x,y,w) unit vectors. Any commutative ring, so also the real numbers. Lean 4.26 core. -/
open Lean.Grind
theorem turn_identity {α : Type} [CommRing α] (F C S a b c x y w : α)
  (h1 : a*a + b*b + c*c = 1) (h2 : x*x + y*y + w*w = 1) :
  F*(C*(-b) + S*(-(c*a)) - (C*(-y) + S*(-(w*x)))) * (b*w - c*y)
  + F*(C*a + S*(-(c*b)) - (C*x + S*(-(w*y)))) * (c*x - a*w)
  + F*(S*(1 - c*c) - S*(1 - w*w)) * (a*y - b*x)
  = C * (F*((-b) - (-y)) * (b*w - c*y) + F*(a - x) * (c*x - a*w)) := by grind
#print axioms turn_identity
