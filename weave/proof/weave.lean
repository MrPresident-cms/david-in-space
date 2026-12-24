/-
  weave.lean : machine-checked proofs for "Kepler orbits that never cross" (v3/kepler.tex, theorem numbers of that file).
  Lean 4.26.0, core only, no Mathlib, no sorry. Command:  lean weave.lean   (about 3 minutes, one core)

  NUMBERS. α is any linearly ordered field. The real numbers are one. Where a square root is needed, the hypothesis HasSqrt says so.
  WORDS TO FORMULAS. V α = vectors with 3 coordinates, zhat = (0,0,1). Unit normal n: dot n n = 1. cos i = dot n zhat.
  Inclination below 90°: 0 < dot n zhat. z×n = sin i · N points to the ascending node. cos θ = dot n₁ n₂.
  "Orbit" and "meet" are defined as point sets in space (OnOrbit, Meet), so the theorems are about the curves, not about derived formulas.

  FULLY COVERED: Theorem 1(a),(b); Theorem 2, both directions, for any function e(i), continuous or not (theorem2_full);
     Theorem 4 (linking as the order on the two rays), also without continuity; Lemma 5 (linking in the same sense); Corollary 3(a),(b);
     Theorem 7(a) with (8) and (9); Theorem 8: formulas (10), (11), (12); from the lower bound of Theorem 9: sign and distance of the twisted lines.
  NOT COVERED: Theorem 6; Theorem 7(b),(c); the last sentence of Theorem 8; the rest of Theorem 9 (counting lattice points, limit, upper bound);
     Theorem 10; Theorem 11; the linking number as topology; that a body under gravity moves on such a curve; all numbers in the table.
-/
set_option linter.unusedSectionVars false
set_option linter.unusedVariables false
set_option linter.unusedSimpArgs false
namespace Weave
open Lean.Grind

variable {α : Type} [Field α] [LE α] [LT α] [Std.LawfulOrderLT α] [Std.IsLinearOrder α] [OrderedRing α]

/-! ## 1. Ordered-field tools, vectors, orbits; statement A; Lemma 5 -/

theorem mpos {a b : α} (ha : 0 < a) (hb : 0 < b) : 0 < a * b := OrderedRing.mul_pos ha hb
theorem mnn {a b : α} (ha : 0 ≤ a) (hb : 0 ≤ b) : 0 ≤ a * b := OrderedRing.mul_nonneg ha hb
theorem sq0 (a : α) : 0 ≤ a * a := by
  rcases (show 0 ≤ a ∨ 0 ≤ -a by grind) with h | h
  · exact mnn h h
  · have := mnn h h; grind
theorem sqpos {a : α} (h : a ≠ 0) : 0 < a * a := by
  rcases (show 0 < a ∨ 0 < -a by grind) with h | h
  · exact mpos h h
  · have := mpos h h; grind
theorem cancel {s d : α} (hs : s ≠ 0) (h : s * d = 0) : d = 0 := by grind
theorem lt_of_sq {a b : α} (hb : 0 ≤ b) (h : a * a < b * b) : a < b := by
  rcases (show a < b ∨ b ≤ a by grind) with h' | h'
  · exact h'
  · have := mnn hb (show 0 ≤ a - b by grind)
    have := mnn (show 0 ≤ a by grind) (show 0 ≤ a - b by grind); grind
theorem sq_lt {a b : α} (ha : 0 ≤ a) (h : a < b) : a * a < b * b := by
  have := mnn ha (show 0 ≤ b - a by grind)
  have := mpos (show 0 < b by grind) (show 0 < b - a by grind); grind
theorem eq_of_sq {a b : α} (ha : 0 ≤ a) (hb : 0 ≤ b) (h : a * a = b * b) : a = b := by
  rcases (show a = b ∨ a < b ∨ b < a by grind) with h' | h' | h'
  · exact h'
  · have := sq_lt ha h'; grind
  · have := sq_lt hb h'; grind
theorem dpos {a b : α} (ha : 0 < a) (hb : 0 < b) : 0 < a / b := by
  rcases (show 0 < a / b ∨ 0 ≤ -(a / b) by grind) with h | h
  · exact h
  · have := mnn h (show 0 ≤ b by grind)
    have : a / b * b = a := by grind
    grind

@[ext] structure V (α : Type) where
  x : α
  y : α
  z : α

def dot (u v : V α) : α := u.x * v.x + u.y * v.y + u.z * v.z
def cross (u v : V α) : V α := ⟨u.y * v.z - u.z * v.y, u.z * v.x - u.x * v.z, u.x * v.y - u.y * v.x⟩
def smul (a : α) (v : V α) : V α := ⟨a * v.x, a * v.y, a * v.z⟩
def add (u v : V α) : V α := ⟨u.x + v.x, u.y + v.y, u.z + v.z⟩
def sub (u v : V α) : V α := ⟨u.x - v.x, u.y - v.y, u.z - v.z⟩
def zhat : V α := ⟨0, 0, 1⟩
def zero : V α := ⟨0, 0, 0⟩

/-- THE ORBIT. The paper: p/r = 1 + e·u in the plane ⊥ n, u = x/r. Multiplied by r this is r + e·x = p.
So the orbit is the set of all x with n·x = 0 and r + e·x = p, where r ≥ 0 and r² = x·x, i.e. r = |x|. No division, no angle. -/
def OnOrbit (p : α) (n e x : V α) : Prop :=
  dot n x = 0 ∧ ∃ r : α, 0 ≤ r ∧ r * r = dot x x ∧ r + dot e x = p
/-- Two orbits meet: they have a common point in space. -/
def Meet (p₁ : α) (n₁ e₁ : V α) (p₂ : α) (n₂ e₂ : V α) : Prop :=
  ∃ x, OnOrbit p₁ n₁ e₁ x ∧ OnOrbit p₂ n₂ e₂ x
/-- Every nonnegative number has a square root. True for ℝ. Needed only where points or planes must be constructed. -/
def HasSqrt (α : Type) [Field α] [LE α] : Prop := ∀ a : α, 0 ≤ a → ∃ s, 0 ≤ s ∧ s * s = a

theorem dot_nonneg (x : V α) : 0 ≤ dot x x := by
  have := sq0 x.x; have := sq0 x.y; have := sq0 x.z; simp only [dot]; grind
theorem dot_pos {x : V α} (h : x ≠ zero) : 0 < dot x x := by
  have h1 := sq0 x.x; have h2 := sq0 x.y; have h3 := sq0 x.z
  rcases (show dot x x = 0 ∨ 0 < dot x x by have := dot_nonneg x; grind) with h0 | h0
  · exfalso; apply h
    simp only [dot] at h0
    have a : x.x * x.x = 0 := by grind
    have b : x.y * x.y = 0 := by grind
    have c : x.z * x.z = 0 := by grind
    apply V.ext <;> simp only [zero] <;> grind
  · exact h0
theorem dot_zero_ne {x : V α} (h : dot x x ≠ 0) : x ≠ zero := by
  intro h0; apply h; subst h0; simp only [dot, zero]; grind

/-- focus not on orbit -/
theorem pos_of_onOrbit {p : α} {n e x : V α} (hp : 0 < p) (h : OnOrbit p n e x) : 0 < dot x x := by
  apply dot_pos; intro h0; subst h0
  obtain ⟨_, r, hr, h1, h2⟩ := h
  simp only [dot, zero] at h1 h2
  have : r = 0 := eq_of_sq hr (show (0:α) ≤ 0 by grind) (by grind)
  grind

/-- Core of A: same point x, same r, same p gives F (z×n)·x = F (z×m)·x, and this forces n = m. -/
theorem one_orbit {F : α} {n m x : V α} (hF : F ≠ 0)
    (hn : dot n n = 1) (hm : dot m m = 1) (tn : 0 < dot n zhat) (tm : 0 < dot m zhat)
    (hx : x ≠ zero) (pn : dot n x = 0) (pm : dot m x = 0)
    (rule : F * dot (cross zhat n) x = F * dot (cross zhat m) x) : n = m := by
  have hx' := dot_pos hx
  have rule' : dot (cross zhat n) x = dot (cross zhat m) x := by grind
  obtain ⟨n₁, n₂, n₃⟩ := n
  obtain ⟨m₁, m₂, m₃⟩ := m
  obtain ⟨x₁, x₂, x₃⟩ := x
  simp only [dot, cross, zhat] at *
  have tn : 0 < n₃ := by grind
  have tm : 0 < m₃ := by grind
  have key : ((n₃ + m₃) * (x₁*x₁ + x₂*x₂ + x₃*x₃)) * (n₃ - m₃) = 0 := by grind
  have pp := mpos (show 0 < n₃ + m₃ by grind) hx'
  have h3 : n₃ = m₃ := by have := cancel (by grind) key; grind
  have pos : x₁*x₁ + x₂*x₂ ≠ 0 := by
    intro h0
    have := sq0 x₁; have := sq0 x₂
    have e1 : x₁*x₁ = 0 := by grind
    have e2 : x₂*x₂ = 0 := by grind
    have z1 : x₁ = 0 := by grind
    have z2 : x₂ = 0 := by grind
    have : n₃ * x₃ = 0 := by grind
    have : x₃ = 0 := by grind
    grind
  have d1 : (x₁*x₁ + x₂*x₂) * (n₁ - m₁) = 0 := by grind
  have d2 : (x₁*x₁ + x₂*x₂) * (n₂ - m₂) = 0 := by grind
  have := cancel pos d1
  have := cancel pos d2
  apply V.ext <;> simp only <;> grind

theorem equal_r {p₁ p₂ : α} {n₁ n₂ e₁ e₂ x : V α} (h₁ : OnOrbit p₁ n₁ e₁ x) (h₂ : OnOrbit p₂ n₂ e₂ x) :
    dot e₁ x - dot e₂ x = p₁ - p₂ := by
  obtain ⟨_, r, hr, a, b⟩ := h₁
  obtain ⟨_, s, hs, c, d⟩ := h₂
  have := eq_of_sq hr hs (by grind)
  grind

/-- STATEMENT A (Theorem 1 for e = F sin i, F ≠ 0 of any sign). n₁ ≠ n₂ unit normals, inclinations below 90° (n·z > 0),
equal p > 0, eccentricity vector e = F z×n. The two orbits have no common point. No square roots needed. -/
theorem no_crossing {F p : α} (hF : F ≠ 0) (hp : 0 < p) {n₁ n₂ : V α}
    (h₁ : dot n₁ n₁ = 1) (h₂ : dot n₂ n₂ = 1) (t₁ : 0 < dot n₁ zhat) (t₂ : 0 < dot n₂ zhat) (hne : n₁ ≠ n₂) :
    ¬ Meet p n₁ (smul F (cross zhat n₁)) p n₂ (smul F (cross zhat n₂)) := by
  rintro ⟨x, a, b⟩
  have hr := equal_r a b
  have hx := dot_zero_ne (x := x) (by have := pos_of_onOrbit hp a; grind)
  apply hne
  apply one_orbit hF h₁ h₂ t₁ t₂ hx a.1 b.1
  simp only [dot, smul] at hr ⊢; grind

/-! Lemma 5 -/
/-- The lines {e₁ + s n₁} and {e₂ + t n₂} of Lemma 5 have a common point. -/
def LinesMeet (e₁ n₁ e₂ n₂ : V α) : Prop := ∃ s t : α, add e₁ (smul s n₁) = add e₂ (smul t n₂)

/-- LEMMA 5, lines: for normals that are not parallel the two lines meet iff (e₁-e₂)·(n₁×n₂) = 0. -/
theorem lines_iff {n₁ n₂ e₁ e₂ : V α} (h : cross n₁ n₂ ≠ zero) :
    LinesMeet e₁ n₁ e₂ n₂ ↔ dot (sub e₁ e₂) (cross n₁ n₂) = 0 := by
  have hw := dot_pos h
  constructor
  · rintro ⟨s, t, h⟩
    have hx := congrArg V.x h
    have hy := congrArg V.y h
    have hz := congrArg V.z h
    simp only [add, smul, dot, sub, cross] at *
    grind
  · intro h0
    refine ⟨dot (cross (sub e₂ e₁) n₂) (cross n₁ n₂) / dot (cross n₁ n₂) (cross n₁ n₂),
      dot (cross (sub e₂ e₁) n₁) (cross n₁ n₂) / dot (cross n₁ n₂) (cross n₁ n₂), ?_⟩
    generalize hW : dot (cross n₁ n₂) (cross n₁ n₂) = W at *
    have hW0 : W ≠ 0 := by grind
    simp only [dot, sub, cross] at h0 hW
    apply V.ext <;> simp only [add, smul, dot, sub, cross] <;> grind

theorem cs_lt {e d : V α} (he : dot e e < 1) {s : α} (hs : 0 < s) (hd : s * s = dot d d) : 0 < s + dot e d := by
  have L : dot e d * dot e d + dot (cross e d) (cross e d) = dot e e * dot d d := by
    simp only [dot, cross]; grind
  have := dot_nonneg (cross e d)
  have h1 := mpos (show 0 < 1 - dot e e by grind) (mpos hs hs)
  rw [← hd] at L
  have : (-(dot e d)) * (-(dot e d)) < s * s := by grind
  have := lt_of_sq (by grind) this
  grind

theorem ray_point {p : α} (hp : 0 < p) {n e d : V α} (he : dot e e < 1) (hnd : dot n d = 0)
    {s : α} (hs : 0 < s) (hd : s * s = dot d d) : OnOrbit p n e (smul (p / (s + dot e d)) d) := by
  have hq := cs_lt he hs hd
  have hk := dpos hp hq
  generalize hkk : p / (s + dot e d) = k at *
  have hk2 : k * (s + dot e d) = p := by grind
  refine ⟨?_, k * s, by have := mpos hk hs; grind, ?_, ?_⟩ <;> simp only [dot, smul] at * <;> grind

/-- LEMMA 5, orbits: equal p > 0, |e₁|,|e₂| < 1, different planes. The orbits meet iff (e₁-e₂)·(n₁×n₂) = 0. -/
theorem orbits_iff (hsq : HasSqrt α) {p : α} (hp : 0 < p) {n₁ n₂ e₁ e₂ : V α}
    (he₁ : dot e₁ e₁ < 1) (he₂ : dot e₂ e₂ < 1) (h : cross n₁ n₂ ≠ zero) :
    Meet p n₁ e₁ p n₂ e₂ ↔ dot (sub e₁ e₂) (cross n₁ n₂) = 0 := by
  have hw := dot_pos h
  constructor
  · rintro ⟨x, a, b⟩
    have hr := equal_r a b
    have hx := pos_of_onOrbit hp a
    have a1 := a.1
    have b1 := b.1
    have : dot x x * dot (sub e₁ e₂) (cross n₁ n₂) = 0 := by
      simp only [dot, sub, cross] at *; grind
    grind
  · intro h0
    obtain ⟨s, hs, hss⟩ := hsq _ (show 0 ≤ dot (cross n₁ n₂) (cross n₁ n₂) by grind)
    have hs : 0 < s := by
      rcases (show 0 < s ∨ s = 0 by grind) with h | h
      · exact h
      · subst h; grind
    have q : dot e₁ (cross n₁ n₂) = dot e₂ (cross n₁ n₂) := by simp only [dot, sub] at *; grind
    refine ⟨smul (p / (s + dot e₁ (cross n₁ n₂))) (cross n₁ n₂), ?_, ?_⟩
    · exact ray_point hp he₁ (by simp only [dot, cross]; grind) hs hss
    · rw [q]; exact ray_point hp he₂ (by simp only [dot, cross]; grind) hs hss

/-! ## 2. Lemma 5: distance, linking, same plane, bijection -/

theorem sq_zero {a : α} (h : a * a = 0) : a = 0 := by grind

/-- LEMMA 5, distance: with w = n₁×n₂ ≠ 0 every pair of points of the lines has |P-Q|²|w|² ≥ ((e₁-e₂)·w)², with equality for one pair.
So the distance of the lines is |(e₁-e₂)·w|/|w|, which by `gap_on_ray` is p|1/r₁-1/r₂|. -/
theorem lines_distance {n₁ n₂ e₁ e₂ : V α} (h : cross n₁ n₂ ≠ zero) :
    (∀ s t : α, dot (sub e₁ e₂) (cross n₁ n₂) * dot (sub e₁ e₂) (cross n₁ n₂) ≤
      dot (cross n₁ n₂) (cross n₁ n₂) *
        dot (sub (add e₁ (smul s n₁)) (add e₂ (smul t n₂))) (sub (add e₁ (smul s n₁)) (add e₂ (smul t n₂)))) ∧
    (∃ s t : α, dot (sub e₁ e₂) (cross n₁ n₂) * dot (sub e₁ e₂) (cross n₁ n₂) =
      dot (cross n₁ n₂) (cross n₁ n₂) *
        dot (sub (add e₁ (smul s n₁)) (add e₂ (smul t n₂))) (sub (add e₁ (smul s n₁)) (add e₂ (smul t n₂)))) := by
  have hw := dot_pos h
  constructor
  · intro s t
    have L : ∀ u v : V α, dot u v * dot u v + dot (cross u v) (cross u v) = dot v v * dot u u := by
      intro u v; simp only [dot, cross]; grind
    have k := L (sub (add e₁ (smul s n₁)) (add e₂ (smul t n₂))) (cross n₁ n₂)
    have j := dot_nonneg (cross (sub (add e₁ (smul s n₁)) (add e₂ (smul t n₂))) (cross n₁ n₂))
    have q : dot (sub (add e₁ (smul s n₁)) (add e₂ (smul t n₂))) (cross n₁ n₂) = dot (sub e₁ e₂) (cross n₁ n₂) := by
      simp only [dot, sub, add, smul, cross]; grind
    rw [q] at k; grind
  · have hW0 : dot (cross n₁ n₂) (cross n₁ n₂) ≠ 0 := by grind
    let s := dot (cross (sub e₂ e₁) n₂) (cross n₁ n₂) / dot (cross n₁ n₂) (cross n₁ n₂)
    let t := dot (cross (sub e₂ e₁) n₁) (cross n₁ n₂) / dot (cross n₁ n₂) (cross n₁ n₂)
    let k := dot (sub e₁ e₂) (cross n₁ n₂) / dot (cross n₁ n₂) (cross n₁ n₂)
    have hk : k * dot (cross n₁ n₂) (cross n₁ n₂) = dot (sub e₁ e₂) (cross n₁ n₂) := by grind
    have E : sub (add e₁ (smul s n₁)) (add e₂ (smul t n₂)) = smul k (cross n₁ n₂) := by
      simp only [s, t, k]
      generalize hW : dot (cross n₁ n₂) (cross n₁ n₂) = W at *
      simp only [dot, cross] at hW
      apply V.ext <;> simp only [add, smul, dot, sub, cross] <;> grind
    refine ⟨s, t, ?_⟩
    rw [E, ← hk]
    have : dot (smul k (cross n₁ n₂)) (smul k (cross n₁ n₂)) = k * k * dot (cross n₁ n₂) (cross n₁ n₂) := by
      simp only [dot, smul]; grind
    rw [this]; grind

/-- Formula (5): p/r₁ - p/r₂ = (e₁-e₂)·d on the ray of the unit vector d. For -d the sign changes. -/
theorem gap_on_ray {p r₁ r₂ : α} {n₁ n₂ e₁ e₂ d : V α} (hd : dot d d = 1) (h₁ : 0 < r₁) (h₂ : 0 < r₂)
    (o₁ : OnOrbit p n₁ e₁ (smul r₁ d)) (o₂ : OnOrbit p n₂ e₂ (smul r₂ d)) :
    p / r₁ - p / r₂ = dot (sub e₁ e₂) d := by
  obtain ⟨_, r, hr, a, b⟩ := o₁
  obtain ⟨_, s, hs, c, f⟩ := o₂
  have sc : ∀ (k : α), dot (smul k d) (smul k d) = k * k := by
    intro k
    have : dot (smul k d) (smul k d) = k * k * dot d d := by simp only [dot, smul]; grind
    rw [this, hd]; grind
  have a' : r = r₁ := eq_of_sq hr (by grind) (by rw [a, sc])
  have c' : s = r₂ := eq_of_sq hs (by grind) (by rw [c, sc])
  subst a' c'
  have b' : r * (1 + dot e₁ d) = p := by simp only [dot, smul] at *; grind
  have f' : s * (1 + dot e₂ d) = p := by simp only [dot, smul] at *; grind
  have x1 : p / r = 1 + dot e₁ d := by grind
  have x2 : p / s = 1 + dot e₂ d := by grind
  rw [x1, x2]; simp only [dot, sub]; grind

theorem inv_lt {p a b : α} (hp : 0 < p) (ha : 0 < a) (hb : 0 < b) (h : 0 < p / a - p / b) : a < b := by
  have := mpos h (mpos ha hb)
  have : (p / a - p / b) * (a * b) = p * (b - a) := by grind
  rcases (show a < b ∨ 0 ≤ a - b by grind) with h | h
  · exact h
  · have := mnn (show 0 ≤ p by grind) h; grind

/-- LEMMA 5, linking. r₁,r₂ are the distances on the ray d, q₁,q₂ on the ray -d. If the orbits do not meet, on one side the first is farther out
and on the other side the second. This is the criterion of the paper for "linked once"; the topology behind the criterion is not formalised. -/
theorem linked {p r₁ r₂ q₁ q₂ : α} {n₁ n₂ e₁ e₂ d : V α} (hp : 0 < p) (hd : dot d d = 1)
    (h₁ : 0 < r₁) (h₂ : 0 < r₂) (g₁ : 0 < q₁) (g₂ : 0 < q₂)
    (o₁ : OnOrbit p n₁ e₁ (smul r₁ d)) (o₂ : OnOrbit p n₂ e₂ (smul r₂ d))
    (u₁ : OnOrbit p n₁ e₁ (smul q₁ (smul (-1) d))) (u₂ : OnOrbit p n₂ e₂ (smul q₂ (smul (-1) d)))
    (hm : ¬ Meet p n₁ e₁ p n₂ e₂) : (r₁ < r₂ ∧ q₂ < q₁) ∨ (r₂ < r₁ ∧ q₁ < q₂) := by
  have A := gap_on_ray hd h₁ h₂ o₁ o₂
  have B := gap_on_ray (d := smul (-1) d) (by simp only [dot, smul] at *; grind) g₁ g₂ u₁ u₂
  have C : dot (sub e₁ e₂) (smul (-1) d) = - dot (sub e₁ e₂) d := by simp only [dot, smul]; grind
  rcases (show dot (sub e₁ e₂) d = 0 ∨ 0 < dot (sub e₁ e₂) d ∨ 0 < - dot (sub e₁ e₂) d by grind) with h | h | h
  · exfalso
    have : r₁ = r₂ := by
      have : p / r₁ = p / r₂ := by grind
      have : p * r₂ = p * r₁ := by grind
      grind
    subst this; exact hm ⟨_, o₁, o₂⟩
  · left; exact ⟨inv_lt hp h₁ h₂ (by grind), inv_lt hp g₂ g₁ (by grind)⟩
  · right; exact ⟨inv_lt hp h₂ h₁ (by grind), inv_lt hp g₁ g₂ (by grind)⟩

theorem pos_sqrt (hsq : HasSqrt α) {a : α} (h : 0 < a) : ∃ s, 0 < s ∧ s * s = a := by
  obtain ⟨s, hs, e⟩ := hsq a (by grind)
  refine ⟨s, ?_, e⟩
  rcases (show 0 < s ∨ s = 0 by grind) with h' | h'
  · exact h'
  · subst h'; grind

theorem perp_exists {n : V α} (hn : dot n n = 1) : ∃ d : V α, d ≠ zero ∧ dot n d = 0 := by
  rcases Classical.em (n.x = 0) with h | h
  · refine ⟨⟨1, 0, 0⟩, ?_, ?_⟩
    · intro h0; have := congrArg V.x h0; simp only [zero] at this; grind
    · simp only [dot]; grind
  · refine ⟨⟨n.y, -n.x, 0⟩, ?_, ?_⟩
    · intro h0; have := congrArg V.y h0; simp only [zero] at this; grind
    · simp only [dot]; grind

/-- LEMMA 5, last sentence: two orbits with equal p in one plane (same or opposite orientation) always meet. -/
theorem same_plane_meet (hsq : HasSqrt α) {p : α} (hp : 0 < p) {n₁ n₂ e₁ e₂ : V α}
    (hn : dot n₁ n₁ = 1) (hpl : n₂ = n₁ ∨ n₂ = smul (-1) n₁) (o₁ : dot e₁ n₁ = 0) (o₂ : dot e₂ n₂ = 0)
    (he₁ : dot e₁ e₁ < 1) (he₂ : dot e₂ e₂ < 1) : Meet p n₁ e₁ p n₂ e₂ := by
  have o₂' : dot e₂ n₁ = 0 := by
    rcases hpl with h | h
    · rw [h] at o₂; exact o₂
    · rw [h] at o₂; simp only [dot, smul] at *; grind
  have key : ∃ d : V α, d ≠ zero ∧ dot n₁ d = 0 ∧ dot e₁ d = dot e₂ d := by
    rcases Classical.em (cross n₁ (sub e₁ e₂) = zero) with h | h
    · obtain ⟨d, h1, h2⟩ := perp_exists hn
      refine ⟨d, h1, h2, ?_⟩
      have x := congrArg V.x h
      have y := congrArg V.y h
      have z := congrArg V.z h
      obtain ⟨a, b, c⟩ := n₁
      obtain ⟨a1, b1, c1⟩ := e₁
      obtain ⟨a2, b2, c2⟩ := e₂
      simp only [dot, cross, sub, zero] at *
      have : a1 = a2 := by grind
      have : b1 = b2 := by grind
      have : c1 = c2 := by grind
      grind
    · refine ⟨_, h, ?_, ?_⟩ <;> simp only [dot, cross, sub] <;> grind
  obtain ⟨d, hd, a, b⟩ := key
  obtain ⟨s, hs, hss⟩ := pos_sqrt hsq (dot_pos hd)
  refine ⟨smul (p / (s + dot e₁ d)) d, ray_point hp he₁ a hs hss, ?_⟩
  rw [b]
  refine ray_point hp he₂ ?_ hs hss
  rcases hpl with h | h
  · rw [h]; exact a
  · rw [h]; simp only [dot, smul] at *; grind

/-- LEMMA 5, bijection: the line through q with unit direction n has exactly one point e with e·n = 0, so (n,e) is determined by the oriented line. -/
theorem foot_unique {n q : V α} (hn : dot n n = 1) :
    ∃ e : V α, (dot e n = 0 ∧ ∃ s, q = add e (smul s n)) ∧
      ∀ e' : V α, (dot e' n = 0 ∧ ∃ s, q = add e' (smul s n)) → e' = e := by
  refine ⟨sub q (smul (dot q n) n), ⟨?_, dot q n, ?_⟩, ?_⟩
  · simp only [dot, sub, smul] at *; grind
  · apply V.ext <;> simp only [add, sub, smul] <;> grind
  · rintro e' ⟨h, s, hs⟩
    subst hs
    have : dot (add e' (smul s n)) n = s := by simp only [dot, add, smul] at *; grind
    rw [this]
    apply V.ext <;> simp only [add, sub, smul] <;> grind

/-- The line meets the open unit ball iff |e| < 1. -/
theorem line_hits_ball {n e : V α} (hn : dot n n = 1) (he : dot e n = 0) :
    (∃ s, dot (add e (smul s n)) (add e (smul s n)) < 1) ↔ dot e e < 1 := by
  have L : ∀ s, dot (add e (smul s n)) (add e (smul s n)) = dot e e + s * s := by
    intro s; simp only [dot, add, smul] at *; grind
  constructor
  · rintro ⟨s, h⟩; rw [L] at h; have := sq0 s; grind
  · intro h; refine ⟨0, ?_⟩; rw [L]; grind

/-! ## 3. Theorem 1(a), "if" -/

/-- RULE (1) of the paper: e = e(i) N. `ecc` is the eccentricity as a function of c = cos i. N is a unit vector with z×n = s N, s ≥ 0
(then s = sin i, see `sin_sq`). For i = 0 any N is allowed, but there ecc 1 = 0. -/
def Rule (ecc : α → α) (n e : V α) : Prop :=
  ∃ (N : V α) (s : α), 0 ≤ s ∧ dot N N = 1 ∧ cross zhat n = smul s N ∧ e = smul (ecc (dot n zhat)) N

theorem sin_sq {n N : V α} {s : α} (hn : dot n n = 1) (hN : dot N N = 1) (h : cross zhat n = smul s N) :
    s * s = 1 - dot n zhat * dot n zhat := by
  have x := congrArg V.x h
  have y := congrArg V.y h
  have z := congrArg V.z h
  simp only [cross, smul, zhat, dot] at *
  have : s * s * (N.x * N.x + N.y * N.y + N.z * N.z) = s * s := by rw [hN]; grind
  grind

/-- "sin(latitude) and the climb": for x in the plane of n -/
theorem climb_sq {n x : V α} (hn : dot n n = 1) (hx : dot n x = 0) :
    dot (cross zhat n) x * dot (cross zhat n) x + x.z * x.z + dot x x * (dot n zhat * dot n zhat) = dot x x := by
  obtain ⟨a, b, c⟩ := n
  obtain ⟨x, y, z⟩ := x
  simp only [dot, cross, zhat] at *
  grind

/-- formula (3), scaled: s²(p-r)² + e² z² = r² s² e² -/
theorem onion {ecc : α → α} {p : α} {n e x : V α} (hn : dot n n = 1) (hr : Rule ecc n e) (ho : OnOrbit p n e x) :
    ∃ r s : α, 0 ≤ r ∧ r * r = dot x x ∧ 0 ≤ s ∧ s * s = 1 - dot n zhat * dot n zhat ∧
      r + dot e x = p ∧ s * (p - r) = ecc (dot n zhat) * dot (cross zhat n) x ∧
      (s * s) * ((p - r) * (p - r)) + (ecc (dot n zhat) * ecc (dot n zhat)) * (x.z * x.z)
        = (r * r) * ((s * s) * (ecc (dot n zhat) * ecc (dot n zhat))) := by
  obtain ⟨N, s, hs, hN, hc, he⟩ := hr
  obtain ⟨hx, r, h0, h1, h2⟩ := ho
  have S := sin_sq hn hN hc
  have C := climb_sq hn hx
  have T : dot (cross zhat n) x = s * dot N x := by rw [hc]; simp only [dot, smul]; grind
  have U : dot e x = ecc (dot n zhat) * dot N x := by rw [he]; simp only [dot, smul]; grind
  have W : s * (p - r) = ecc (dot n zhat) * dot (cross zhat n) x := by rw [T]; grind
  refine ⟨r, s, h0, h1, hs, S, h2, W, ?_⟩
  have W2 : (s * s) * ((p - r) * (p - r)) = (ecc (dot n zhat) * dot (cross zhat n) x) * (ecc (dot n zhat) * dot (cross zhat n) x) := by
    rw [← W]; grind
  rw [W2, h1, S]
  generalize ecc (dot n zhat) = E at *
  generalize dot (cross zhat n) x = t at *
  generalize dot x x = q at *
  have : t * t = q - x.z * x.z - q * (dot n zhat * dot n zhat) := by grind
  have : (E * t) * (E * t) = E * E * (t * t) := by grind
  rw [this]; grind

/-- nested ellipses, homogeneous -/
theorem nested {A₁ A₂ B₁ B₂ x y k : α} (hk : 0 < k) (hA₁ : 0 < A₁) (hA : A₁ < A₂) (hB₁ : 0 < B₁) (hB : B₁ < B₂)
    (hx : 0 ≤ x) (hy : 0 ≤ y) (h₁ : B₁ * x + A₁ * y = k * (B₁ * A₁)) (h₂ : B₂ * x + A₂ * y = k * (B₂ * A₂)) : False := by
  have a2 : 0 < A₂ := by grind
  have b2 : 0 < B₂ := by grind
  have p1 := mpos (mpos hB₁ b2) (show 0 < A₂ - A₁ by grind)
  have p2 := mpos (mpos hA₁ a2) (show 0 < B₂ - B₁ by grind)
  have key : x * (B₁ * B₂ * (A₂ - A₁)) + y * (A₁ * A₂ * (B₂ - B₁)) = 0 := by grind
  have q1 := mnn hx (show 0 ≤ B₁ * B₂ * (A₂ - A₁) by grind)
  have q2 := mnn hy (show 0 ≤ A₁ * A₂ * (B₂ - B₁) by grind)
  have ab := mpos hk (mpos hA₁ hB₁)
  have x0 : x * (B₁ * B₂ * (A₂ - A₁)) = 0 := by grind
  have y0 : y * (A₁ * A₂ * (B₂ - B₁)) = 0 := by grind
  have x0 : x = 0 := by have : (B₁ * B₂ * (A₂ - A₁)) * x = 0 := by grind
                        exact cancel (by grind) this
  have y0 : y = 0 := by have : (A₁ * A₂ * (B₂ - B₁)) * y = 0 := by grind
                        exact cancel (by grind) this
  subst x0 y0; grind

/-- "e(i) is strictly increasing on [0,90°)": as cos is decreasing, c₂ < c₁ must give ecc c₁ < ecc c₂. -/
def Increasing (ecc : α → α) : Prop := ∀ c₁ c₂ : α, 0 < c₂ → c₂ < c₁ → c₁ ≤ 1 → ecc c₁ < ecc c₂

theorem cos_le {n : V α} (hn : dot n n = 1) : dot n zhat ≤ 1 := by
  rcases (show dot n zhat ≤ 1 ∨ 1 < dot n zhat by grind) with h | h
  · exact h
  · have := sq_lt (show (0:α) ≤ 1 by grind) h
    have := sq0 n.x; have := sq0 n.y
    simp only [dot, zhat] at *; grind

theorem eq_zhat {n : V α} (hn : dot n n = 1) (h : dot n zhat = 1) : n = zhat := by
  have := sq0 n.x; have := sq0 n.y
  simp only [dot, zhat] at *
  have z : n.z = 1 := by grind
  have : n.x * n.x = 0 := by grind
  have : n.y * n.y = 0 := by grind
  apply V.ext <;> simp only <;> grind

theorem lower_no_meet {ecc : α → α} (h0 : ecc 1 = 0) (hi : Increasing ecc) {p : α} (hp : 0 < p)
    {n₁ n₂ e₁ e₂ : V α} (u₁ : dot n₁ n₁ = 1) (u₂ : dot n₂ n₂ = 1) (t₂ : 0 < dot n₂ zhat)
    (r₁ : Rule ecc n₁ e₁) (r₂ : Rule ecc n₂ e₂) (hlt : dot n₂ zhat < dot n₁ zhat) : ¬ Meet p n₁ e₁ p n₂ e₂ := by
  rintro ⟨x, o₁, o₂⟩
  have hx := pos_of_onOrbit hp o₁
  obtain ⟨r, s₁, a1, a2, a3, a4, a5, a6, a7⟩ := onion u₁ r₁ o₁
  obtain ⟨r', s₂, b1, b2, b3, b4, b5, b6, b7⟩ := onion u₂ r₂ o₂
  have : r' = r := eq_of_sq b1 a1 (by grind)
  subst this
  have le := cos_le u₁
  have e12 := hi _ _ t₂ hlt le
  have cc := sq_lt (show 0 ≤ dot n₂ zhat by grind) hlt
  have ss : s₁ * s₁ < s₂ * s₂ := by grind
  have k : 0 < r' * r' := by grind
  rcases (show dot n₁ zhat = 1 ∨ dot n₁ zhat < 1 by grind) with h | h
  · rw [h, h0] at e12
    have hz := eq_zhat u₁ h
    have x3 : x.z = 0 := by have := o₁.1; rw [hz] at this; simp only [dot, zhat] at this; grind
    obtain ⟨N, s, _, hN, hc, he⟩ := r₁
    have : dot e₁ x = 0 := by rw [he, h, h0]; simp only [dot, smul]; grind
    have : p - r' = 0 := by grind
    rw [x3, this] at b7
    have := mpos k (mpos (show 0 < s₂ * s₂ by have := sq0 s₁; grind) (mpos e12 e12))
    grind
  · have e1 := hi 1 (dot n₁ zhat) (by grind) h (by grind)
    rw [h0] at e1
    have S1 : 0 < s₁ * s₁ := by
      have := sq_lt (show 0 ≤ dot n₁ zhat by grind) h; grind
    exact nested k (mpos e1 e1) (sq_lt (by grind) e12) S1 ss (sq0 (p - r')) (sq0 x.z) a7 b7

theorem meet_symm {p : α} {n₁ e₁ n₂ e₂ : V α} (h : Meet p n₁ e₁ p n₂ e₂) : Meet p n₂ e₂ p n₁ e₁ := by
  obtain ⟨x, a, b⟩ := h; exact ⟨x, b, a⟩

/-- Theorem 1(a), if -/
theorem thm1a_if {ecc : α → α} (h0 : ecc 1 = 0) (hi : Increasing ecc) {p : α} (hp : 0 < p)
    {n₁ n₂ e₁ e₂ : V α} (u₁ : dot n₁ n₁ = 1) (u₂ : dot n₂ n₂ = 1) (t₁ : 0 < dot n₁ zhat) (t₂ : 0 < dot n₂ zhat)
    (r₁ : Rule ecc n₁ e₁) (r₂ : Rule ecc n₂ e₂) (hne : n₁ ≠ n₂) : ¬ Meet p n₁ e₁ p n₂ e₂ := by
  rcases (show dot n₂ zhat < dot n₁ zhat ∨ dot n₁ zhat < dot n₂ zhat ∨ dot n₁ zhat = dot n₂ zhat by grind) with h | h | h
  · exact lower_no_meet h0 hi hp u₁ u₂ t₂ r₁ r₂ h
  · intro m; exact lower_no_meet h0 hi hp u₂ u₁ t₁ r₂ r₁ h (meet_symm m)
  · rintro ⟨x, o₁, o₂⟩
    have hx := dot_zero_ne (x := x) (by have := pos_of_onOrbit hp o₁; grind)
    obtain ⟨r, s₁, a1, a2, a3, a4, a5, a6, a7⟩ := onion u₁ r₁ o₁
    obtain ⟨r', s₂, b1, b2, b3, b4, b5, b6, b7⟩ := onion u₂ r₂ o₂
    have : r' = r := eq_of_sq b1 a1 (by grind)
    subst this
    have : s₁ = s₂ := eq_of_sq a3 b3 (by grind)
    subst this
    apply hne
    rcases (show dot n₁ zhat = 1 ∨ dot n₁ zhat < 1 by have := cos_le u₁; grind) with h' | h'
    · rw [eq_zhat u₁ h', eq_zhat u₂ (by grind)]
    · have e1 := hi 1 (dot n₁ zhat) t₁ h' (by grind)
      rw [h0] at e1
      refine one_orbit (F := ecc (dot n₁ zhat)) (by grind) u₁ u₂ t₁ t₂ hx o₁.1 o₂.1 ?_
      rw [← a6, b6]; rw [h]

/-! ## 4. Theorem 1(a), "only if", and 1(b) -/

theorem ne_of_sq {a : α} (h : 0 < a * a) : a ≠ 0 := by intro e; subst e; grind

theorem div_mul {a b : α} (h : b ≠ 0) : a / b * b = a := by grind

/-- a plane of given inclination and climb through a given point -/
theorem plane_through {x : V α} {c t : α} (hc : 0 < c) (hx : x ≠ zero)
    (h : c * c * dot x x + t * t + x.z * x.z = dot x x) :
    ∃ n : V α, dot n n = 1 ∧ dot n zhat = c ∧ dot n x = 0 ∧ dot (cross zhat n) x = t := by
  have hp := mpos (mpos hc hc) (dot_pos hx)
  have ht2 : 0 ≤ t * t := sq0 t
  obtain ⟨x, y, z⟩ := x
  simp only [dot] at *
  have R' : 0 < x * x + y * y := by grind
  generalize hR : x * x + y * y = R at *
  have R0 : R ≠ 0 := by grind
  refine ⟨⟨(-(c * z * x) + t * y) / R, (-(c * z * y) - t * x) / R, c⟩, ?_, ?_, ?_, ?_⟩ <;>
    simp only [cross, zhat]
  · have : (-(c * z * x) + t * y) * (-(c * z * x) + t * y) + (-(c * z * y) - t * x) * (-(c * z * y) - t * x)
        = (c * c * (z * z) + t * t) * R := by grind
    have k : c * c * (z * z) + t * t = R * (1 - c * c) := by grind
    have : (-(c * z * x) + t * y) / R * ((-(c * z * x) + t * y) / R) + (-(c * z * y) - t * x) / R * ((-(c * z * y) - t * x) / R)
        = (c * c * (z * z) + t * t) * R / (R * R) := by rw [← this]; grind
    rw [this, k]; grind
  · grind
  · grind
  · grind

theorem unit_e {ecc : α → α} {n e : V α} (r : Rule ecc n e) : dot e e = ecc (dot n zhat) * ecc (dot n zhat) := by
  obtain ⟨N, s, _, hN, _, he⟩ := r
  rw [he]
  have : dot (smul (ecc (dot n zhat)) N) (smul (ecc (dot n zhat)) N) = ecc (dot n zhat) * ecc (dot n zhat) * dot N N := by
    simp only [dot, smul]; grind
  rw [this, hN]; grind

theorem rule_exists (hsq : HasSqrt α) (ecc : α → α) {n : V α} (hn : dot n n = 1) : ∃ e, Rule ecc n e := by
  have q : dot (cross zhat n) (cross zhat n) = n.x * n.x + n.y * n.y := by simp only [dot, cross, zhat]; grind
  rcases Classical.em (cross zhat n = zero) with h | h
  · refine ⟨_, ⟨1, 0, 0⟩, 0, by grind, by simp only [dot]; grind, ?_, rfl⟩
    rw [h]; simp only [smul, zero]; apply V.ext <;> simp only <;> grind
  · have hp := dot_pos h
    obtain ⟨s, hs, hss⟩ := hsq _ (show 0 ≤ dot (cross zhat n) (cross zhat n) by grind)
    have : s ≠ 0 := by intro h; subst h; grind
    refine ⟨_, smul (1 / s) (cross zhat n), s, hs, ?_, ?_, rfl⟩
    · have : dot (smul (1 / s) (cross zhat n)) (smul (1 / s) (cross zhat n)) = 1 / s * (1 / s) * (s * s) := by
        rw [hss]; simp only [dot, smul]; grind
      rw [this]; grind
    · apply V.ext <;> simp only [smul] <;> grind

/-- two members of the family with prescribed climb through one direction -/
theorem build_meet (hsq : HasSqrt α) {ecc : α → α} {p : α} (hp : 0 < p) {u : V α} (hu : dot u u = 1)
    {c₁ c₂ s₁ s₂ t₁ t₂ X : α} (hc₁ : 0 < c₁) (hc₂ : 0 < c₂) (hs₁ : 0 ≤ s₁) (hs₂ : 0 ≤ s₂)
    (S₁ : s₁ * s₁ = 1 - c₁ * c₁) (S₂ : s₂ * s₂ = 1 - c₂ * c₂)
    (T₁ : t₁ * t₁ + u.z * u.z = s₁ * s₁) (T₂ : t₂ * t₂ + u.z * u.z = s₂ * s₂)
    (X₁ : s₁ * X = ecc c₁ * t₁) (X₂ : s₂ * X = ecc c₂ * t₂) (Z₁ : s₁ = 0 → X = 0 ∧ ecc c₁ = 0) (Z₂ : s₂ = 0 → X = 0 ∧ ecc c₂ = 0)
    (E₁ : ecc c₁ * ecc c₁ < 1) (E₂ : ecc c₂ * ecc c₂ < 1) :
    ∃ n₁ n₂ e₁ e₂ : V α, dot n₁ n₁ = 1 ∧ dot n₂ n₂ = 1 ∧ dot n₁ zhat = c₁ ∧ dot n₂ zhat = c₂ ∧
      Rule ecc n₁ e₁ ∧ Rule ecc n₂ e₂ ∧ Meet p n₁ e₁ p n₂ e₂ := by
  have hu0 : u ≠ zero := dot_zero_ne (by grind)
  obtain ⟨n₁, a1, a2, a3, a4⟩ := plane_through (x := u) (t := t₁) hc₁ hu0 (by rw [hu]; grind)
  obtain ⟨n₂, b1, b2, b3, b4⟩ := plane_through (x := u) (t := t₂) hc₂ hu0 (by rw [hu]; grind)
  obtain ⟨e₁, r₁⟩ := rule_exists hsq ecc a1
  obtain ⟨e₂, r₂⟩ := rule_exists hsq ecc b1
  have F : ∀ {n e : V α} {c s t : α}, dot n n = 1 → dot n zhat = c → dot (cross zhat n) u = t → Rule ecc n e → 0 ≤ s →
      s * s = 1 - c * c → s * X = ecc c * t → (s = 0 → X = 0 ∧ ecc c = 0) → dot e u = X := by
    intro n e c s t a b cc r hs S hX Z
    obtain ⟨N, s', hs', hN, h1, h2⟩ := r
    have := sin_sq a hN h1
    have : s' = s := eq_of_sq hs' hs (by grind)
    subst this
    have q1 : dot e u = ecc c * dot N u := by rw [h2, b]; simp only [dot, smul]; grind
    have q2 : t = s' * dot N u := by rw [← cc, h1]; simp only [dot, smul]; grind
    rcases Classical.em (s' = 0) with h | h
    · obtain ⟨z1, z2⟩ := Z h; rw [q1, z2, z1]; grind
    · rw [q1]; rw [q2] at hX; grind
  have f1 := F a1 a2 a4 r₁ hs₁ S₁ X₁ Z₁
  have f2 := F b1 b2 b4 r₂ hs₂ S₂ X₂ Z₂
  have w1 := unit_e r₁
  have w2 := unit_e r₂
  refine ⟨n₁, n₂, e₁, e₂, a1, b1, a2, b2, r₁, r₂, smul (p / (1 + X)) u, ?_, ?_⟩
  · have := ray_point hp (by rw [w1, a2]; exact E₁) a3 (s := 1) (d := u) (by grind) (by grind)
    rw [f1] at this; exact this
  · have := ray_point hp (by rw [w2, b2]; exact E₂) b3 (s := 1) (d := u) (by grind) (by grind)
    rw [f2] at this; exact this

/-- The other conditions of (1): e(0) = 0 and 0 ≤ e(i) < 1. Values of ecc outside 0 < c ≤ 1 play no role. -/
def Admissible (ecc : α → α) : Prop := ecc 1 = 0 ∧ ∀ c : α, 0 < c → c ≤ 1 → 0 ≤ ecc c ∧ ecc c < 1

theorem sq1 {a : α} (h0 : 0 ≤ a) (h1 : a < 1) : a * a < 1 := by have := sq_lt h0 h1; grind

/-- if a smaller inclination has at least the eccentricity of a larger one, two orbits meet -/
theorem thm1a_meet (hsq : HasSqrt α) {ecc : α → α} (ha : Admissible ecc) {p : α} (hp : 0 < p) {c₁ c₂ : α}
    (h2 : 0 < c₂) (h21 : c₂ < c₁) (h1 : c₁ ≤ 1) (hge : ecc c₂ ≤ ecc c₁) :
    ∃ n₁ n₂ e₁ e₂ : V α, dot n₁ n₁ = 1 ∧ dot n₂ n₂ = 1 ∧ dot n₁ zhat = c₁ ∧ dot n₂ zhat = c₂ ∧
      Rule ecc n₁ e₁ ∧ Rule ecc n₂ e₂ ∧ Meet p n₁ e₁ p n₂ e₂ := by
  have A1 := ha.2 c₁ (by grind) h1
  have A2 := ha.2 c₂ h2 (by grind)
  have Q1 := sq1 A1.1 A1.2
  have Q2 := sq1 A2.1 A2.2
  have C1 := sq_lt (show 0 ≤ c₂ by grind) h21
  have C2 : c₁ * c₁ ≤ 1 := by
    rcases (show c₁ = 1 ∨ c₁ < 1 by grind) with h | h
    · subst h; grind
    · have := sq1 (show 0 ≤ c₁ by grind) h; grind
  obtain ⟨s₁, hs₁, S₁⟩ := hsq (1 - c₁ * c₁) (by grind)
  obtain ⟨s₂, hs₂, S₂⟩ := hsq (1 - c₂ * c₂) (by grind)
  have s2ne : s₂ ≠ 0 := by intro h; subst h; grind
  rcases (show ecc c₁ = 0 ∨ 0 < ecc c₁ by grind) with h | h
  · have h' : ecc c₂ = 0 := by grind
    refine build_meet hsq hp (u := ⟨1, 0, 0⟩) (t₁ := s₁) (t₂ := s₂) (X := 0) (by simp only [dot]; grind) (by grind) h2 hs₁ hs₂ S₁ S₂
      ?_ ?_ ?_ ?_ ?_ ?_ Q1 Q2 <;> grind
  · have c1ne : c₁ ≠ 1 := by intro e; rw [e, ha.1] at h; grind
    have c11 := sq1 (show 0 ≤ c₁ by grind) (show c₁ < 1 by grind)
    generalize hE1 : ecc c₁ = E₁ at *
    generalize hE2 : ecc c₂ = E₂ at *
    -- S = s²
    have P1 : 0 < s₁ * s₁ := by grind
    have P2 : 0 < s₂ * s₂ := by grind
    have P12 : s₁ * s₁ < s₂ * s₂ := by grind
    have G : E₂ * E₂ ≤ E₁ * E₁ := by
      rcases (show E₂ = E₁ ∨ E₂ < E₁ by grind) with h | h
      · subst h; grind
      · have := sq_lt A2.1 h; grind
    have EP := mpos h h
    -- D = E₁² S₂ - E₂² S₁ > 0
    have D0 : 0 < E₁ * E₁ * (s₂ * s₂) - E₂ * E₂ * (s₁ * s₁) := by
      have a := mpos EP (show 0 < s₂ * s₂ - s₁ * s₁ by grind)
      have b := mnn (show 0 ≤ E₁ * E₁ - E₂ * E₂ by grind) (show 0 ≤ s₁ * s₁ by grind)
      grind
    generalize hD : E₁ * E₁ * (s₂ * s₂) - E₂ * E₂ * (s₁ * s₁) = D at *
    have hy0 : 0 ≤ (E₁ * E₁ - E₂ * E₂) * ((s₁ * s₁) * (s₂ * s₂)) / D := by
      have b := mnn (show 0 ≤ E₁ * E₁ - E₂ * E₂ by grind) (show 0 ≤ (s₁ * s₁) * (s₂ * s₂) by have := mpos P1 P2; grind)
      have := mnn b (show 0 ≤ 1 / D by have := dpos (show (0:α) < 1 by grind) D0; grind)
      grind
    generalize hy : (E₁ * E₁ - E₂ * E₂) * ((s₁ * s₁) * (s₂ * s₂)) / D = y at *
    have hyD : y * D = (E₁ * E₁ - E₂ * E₂) * ((s₁ * s₁) * (s₂ * s₂)) := by
      rw [← hy]; exact div_mul (by grind)
    have hy1 : y ≤ s₁ * s₁ := by
      rcases (show y ≤ s₁ * s₁ ∨ 0 < y - s₁ * s₁ by grind) with h | h
      · exact h
      · have a := mpos h D0
        have b := mnn (show 0 ≤ E₂ * E₂ by have := sq0 E₂; grind) (mnn (show 0 ≤ s₁ * s₁ by grind) (show 0 ≤ s₂ * s₂ - s₁ * s₁ by grind))
        have hD' := congrArg (fun k => (s₁ * s₁) * k) hD
        simp only at hD'
        have : (y - s₁ * s₁) * D = - (E₂ * E₂ * ((s₁ * s₁) * (s₂ * s₂ - s₁ * s₁))) := by rw [show (y - s₁*s₁)*D = y * D - s₁*s₁*D by grind, hyD, ← hD']; generalize s₁ * s₁ = A; generalize s₂ * s₂ = B; generalize E₁ * E₁ = C; generalize E₂ * E₂ = J; grind
        grind
    obtain ⟨Y, hY, hYY⟩ := hsq y hy0
    have hy2 : 0 ≤ 1 - y := by
      have := sq0 c₁
      clear hD D0 hy hy0 hyD hY hYY G EP P12 Q1 Q2 C1
      rw [S₁] at hy1; grind
    obtain ⟨w, hw, hww⟩ := hsq (1 - y) hy2
    obtain ⟨t₁, ht₁, htt₁⟩ := hsq (s₁ * s₁ - y) (by grind)
    obtain ⟨t₂, ht₂, htt₂⟩ := hsq (s₂ * s₂ - y) (by grind)
    have s1ne : s₁ ≠ 0 := ne_of_sq P1
    have key : s₂ * (E₁ * t₁) = s₁ * (E₂ * t₂) := by
      apply eq_of_sq (mnn hs₂ (mnn A1.1 ht₁)) (mnn hs₁ (mnn A2.1 ht₂))
      have l : s₂ * (E₁ * t₁) * (s₂ * (E₁ * t₁)) = s₂ * s₂ * (E₁ * E₁) * (t₁ * t₁) := by grind
      have r : s₁ * (E₂ * t₂) * (s₁ * (E₂ * t₂)) = s₁ * s₁ * (E₂ * E₂) * (t₂ * t₂) := by grind
      rw [l, r, htt₁, htt₂]
      rw [← hD] at hyD; grind
    refine build_meet hsq hp (u := ⟨w, 0, Y⟩) (t₁ := t₁) (t₂ := t₂) (X := E₁ * t₁ / s₁)
      (by simp only [dot]; grind) (by grind) h2 hs₁ hs₂ S₁ S₂ ?_ ?_ ?_ ?_ ?_ ?_ (by rw [hE1]; exact Q1) (by rw [hE2]; exact Q2)
    · simp only; grind
    · simp only; grind
    · rw [hE1]; grind
    · rw [hE2]; grind
    · grind
    · grind

/-- THEOREM 1(a), complete, both directions, for an arbitrary function e(i): no two orbits with different normals meet iff e(i) is strictly increasing. -/
theorem theorem1a (hsq : HasSqrt α) {ecc : α → α} (ha : Admissible ecc) {p : α} (hp : 0 < p) :
    (∀ n₁ n₂ e₁ e₂ : V α, dot n₁ n₁ = 1 → dot n₂ n₂ = 1 → 0 < dot n₁ zhat → 0 < dot n₂ zhat →
      Rule ecc n₁ e₁ → Rule ecc n₂ e₂ → n₁ ≠ n₂ → ¬ Meet p n₁ e₁ p n₂ e₂) ↔ Increasing ecc := by
  constructor
  · intro H c₁ c₂ h2 h21 h1
    rcases (show ecc c₁ < ecc c₂ ∨ ecc c₂ ≤ ecc c₁ by grind) with h | h
    · exact h
    · exfalso
      obtain ⟨n₁, n₂, e₁, e₂, a, b, c, d, r₁, r₂, m⟩ := thm1a_meet hsq ha hp h2 h21 h1 h
      exact H n₁ n₂ e₁ e₂ a b (by grind) (by grind) r₁ r₂ (by intro e; subst e; grind) m
  · intro hi n₁ n₂ e₁ e₂ a b c d r₁ r₂ hne
    exact thm1a_if ha.1 hi hp a b c d r₁ r₂ hne

/-- THEOREM 1(b). x ≠ 0, r = |x|. Some orbit of the family e = F sin i passes through x iff (p-r)² < F²(x₁²+x₂²), which is |p/r-1| < F cos φ
multiplied by r. That there is only one such orbit is `no_crossing`. -/
theorem theorem1b (hsq : HasSqrt α) {F p r : α} (hF : 0 < F) (hp : 0 < p) {x : V α} (hx : x ≠ zero)
    (hr : 0 ≤ r) (hrr : r * r = dot x x) :
    (∃ n : V α, dot n n = 1 ∧ 0 < dot n zhat ∧ OnOrbit p n (smul F (cross zhat n)) x) ↔
      (p - r) * (p - r) < F * F * (x.x * x.x + x.y * x.y) := by
  have hX := dot_pos hx
  have hf : ∀ n : V α, dot (smul F (cross zhat n)) x = F * dot (cross zhat n) x := by
    intro n; simp only [dot, smul]; grind
  constructor
  · rintro ⟨n, a, b, c, r', d, e, f⟩
    have : r' = r := eq_of_sq d hr (by grind)
    subst this
    have C := climb_sq a c
    rw [hf] at f
    have := mpos (mpos hF hF) (mpos hX (mpos b b))
    have g : (p - r') * (p - r') = F * F * (dot (cross zhat n) x * dot (cross zhat n) x) := by grind
    have D : dot x x = x.x * x.x + x.y * x.y + x.z * x.z := rfl
    rw [g]
    have : dot (cross zhat n) x * dot (cross zhat n) x = (x.x * x.x + x.y * x.y) - dot x x * (dot n zhat * dot n zhat) := by grind
    rw [this]; grind
  · intro h
    have hT : (p - r) / F * F = p - r := by grind
    generalize (p - r) / F = T at *
    rw [← hT] at h
    have D : dot x x = x.x * x.x + x.y * x.y + x.z * x.z := rfl
    have q : 0 < x.x * x.x + x.y * x.y - T * T := by
      rcases (show 0 < x.x * x.x + x.y * x.y - T * T ∨ 0 ≤ T * T - (x.x * x.x + x.y * x.y) by grind) with h' | h'
      · exact h'
      · have := mnn (show 0 ≤ F * F by have := mpos hF hF; grind) h'; grind
    obtain ⟨c, hc, hcc⟩ := hsq ((x.x * x.x + x.y * x.y - T * T) / dot x x) (by have := dpos q hX; grind)
    have hc' : c * c * dot x x = x.x * x.x + x.y * x.y - T * T := by rw [hcc]; grind
    have : c ≠ 0 := by intro h; subst h; grind
    obtain ⟨n, a, b, d, e⟩ := plane_through (x := x) (c := c) (t := T) (by grind) hx (by rw [hc']; grind)
    refine ⟨n, a, by grind, d, r, hr, hrr, ?_⟩
    rw [hf, e]; grind

/-! ## 5. Equal period: the ellipses (4) and members through a given point -/

/-- semi-latus rectum for semi-major axis a -/
def semi (a E : α) : α := a * (1 - E * E)
/-- h², where a·h is the greatest height -/
def h2 (ecc : α → α) (c : α) : α := (1 - ecc c * ecc c) * (1 - c * c)

/-- formula (4): h²(a-r)² + e²z² = a² h² e² -/
theorem onion_a {ecc : α → α} {a : α} {n e x : V α} (hn : dot n n = 1) (hr : Rule ecc n e)
    (ho : OnOrbit (semi a (ecc (dot n zhat))) n e x) :
    ∃ r s : α, 0 ≤ r ∧ r * r = dot x x ∧ 0 ≤ s ∧ s * s = 1 - dot n zhat * dot n zhat ∧
      s * (semi a (ecc (dot n zhat)) - r) = ecc (dot n zhat) * dot (cross zhat n) x ∧ r + dot e x = semi a (ecc (dot n zhat)) ∧
      h2 ecc (dot n zhat) * ((a - r) * (a - r)) + (ecc (dot n zhat) * ecc (dot n zhat)) * (x.z * x.z)
        = (a * a) * (h2 ecc (dot n zhat) * (ecc (dot n zhat) * ecc (dot n zhat))) := by
  obtain ⟨r, s, a1, a2, a3, a4, a5, a6, a7⟩ := onion hn hr ho
  refine ⟨r, s, a1, a2, a3, a4, a6, a5, ?_⟩
  simp only [semi, h2] at *
  rw [a4] at a7
  generalize ecc (dot n zhat) = E at *
  generalize 1 - dot n zhat * dot n zhat = S at *
  generalize x.z * x.z = Z at *
  clear a1 a2 a3 a4 a5 a6 ho hr hn
  grind

/-- One of the two ellipses (4) has both half axes strictly larger. ecc and h² are compared. -/
def Nested (ecc : α → α) (c₁ c₂ : α) : Prop :=
  (ecc c₁ < ecc c₂ ∧ h2 ecc c₁ < h2 ecc c₂) ∨ (ecc c₂ < ecc c₁ ∧ h2 ecc c₂ < h2 ecc c₁)

theorem one_sub_sq_pos {c : α} (h0 : 0 ≤ c) (h1 : c < 1) : 0 < 1 - c * c := by have := sq1 h0 h1; grind

theorem h2_pos {ecc : α → α} {c : α} (h0 : 0 < c) (h1 : c < 1) (a0 : 0 ≤ ecc c) (a1 : ecc c < 1) : 0 < h2 ecc c :=
  mpos (one_sub_sq_pos a0 a1) (one_sub_sq_pos (by grind) h1)

theorem lower_no_meet_a {ecc : α → α} (ha : Admissible ecc) {a : α} (hp : 0 < a)
    {n₁ n₂ e₁ e₂ : V α} (u₁ : dot n₁ n₁ = 1) (u₂ : dot n₂ n₂ = 1) (t₁ : 0 < dot n₁ zhat) (t₂ : 0 < dot n₂ zhat)
    (r₁ : Rule ecc n₁ e₁) (r₂ : Rule ecc n₂ e₂)
    (lE : ecc (dot n₁ zhat) < ecc (dot n₂ zhat)) (lH : h2 ecc (dot n₁ zhat) < h2 ecc (dot n₂ zhat))
    (z₁ : dot n₁ zhat < 1 → 0 < ecc (dot n₁ zhat)) :
    ¬ Meet (semi a (ecc (dot n₁ zhat))) n₁ e₁ (semi a (ecc (dot n₂ zhat))) n₂ e₂ := by
  rintro ⟨x, o₁, o₂⟩
  obtain ⟨r, s₁, a1, a2, a3, a4, a5, a6, a7⟩ := onion_a u₁ r₁ o₁
  obtain ⟨r', s₂, b1, b2, b3, b4, b5, b6, b7⟩ := onion_a u₂ r₂ o₂
  have : r' = r := eq_of_sq b1 a1 (by grind)
  subst this
  have A1 := ha.2 _ t₁ (cos_le u₁)
  have k : 0 < a * a := mpos hp hp
  rcases (show dot n₁ zhat = 1 ∨ dot n₁ zhat < 1 by have := cos_le u₁; grind) with h | h
  · have hz := eq_zhat u₁ h
    have x3 : x.z = 0 := by have := o₁.1; rw [hz] at this; simp only [dot, zhat] at this; grind
    have z : h2 ecc (1:α) = 0 := by simp only [h2]; grind
    rw [h, ha.1] at lE a6
    rw [h, z] at lH
    obtain ⟨N, s, _, hN, hc, he⟩ := r₁
    have : dot e₁ x = 0 := by rw [he, h, ha.1]; simp only [dot, smul]; grind
    have q : r' = a := by rw [this] at a6; simp only [semi] at a6; grind
    rw [x3, q] at b7
    have := mpos k (mpos lH (mpos lE lE))
    grind
  · have e1 := z₁ h
    exact nested k (mpos e1 e1) (sq_lt A1.1 lE) (h2_pos t₁ h A1.1 A1.2) lH (sq0 (a - r')) (sq0 x.z) a7 b7

theorem meet_symm' {p₁ p₂ : α} {n₁ e₁ n₂ e₂ : V α} (h : Meet p₁ n₁ e₁ p₂ n₂ e₂) : Meet p₂ n₂ e₂ p₁ n₁ e₁ := by
  obtain ⟨x, a, b⟩ := h; exact ⟨x, b, a⟩

/-- equal inclination -/
theorem same_incl {ecc : α → α} {p : α} (hp : 0 < p) {n₁ n₂ e₁ e₂ : V α} (u₁ : dot n₁ n₁ = 1) (u₂ : dot n₂ n₂ = 1)
    (t₁ : 0 < dot n₁ zhat) (h : dot n₁ zhat = dot n₂ zhat) (z : dot n₁ zhat < 1 → 0 < ecc (dot n₁ zhat))
    (r₁ : Rule ecc n₁ e₁) (r₂ : Rule ecc n₂ e₂) (m : Meet p n₁ e₁ p n₂ e₂) : n₁ = n₂ := by
  obtain ⟨x, o₁, o₂⟩ := m
  have hx := dot_zero_ne (x := x) (by have := pos_of_onOrbit hp o₁; grind)
  obtain ⟨r, s₁, a1, a2, a3, a4, a5, a6, a7⟩ := onion u₁ r₁ o₁
  obtain ⟨r', s₂, b1, b2, b3, b4, b5, b6, b7⟩ := onion u₂ r₂ o₂
  have : r' = r := eq_of_sq b1 a1 (by grind)
  subst this
  have : s₁ = s₂ := eq_of_sq a3 b3 (by grind)
  subst this
  rcases (show dot n₁ zhat = 1 ∨ dot n₁ zhat < 1 by have := cos_le u₁; grind) with h' | h'
  · rw [eq_zhat u₁ h', eq_zhat u₂ (by grind)]
  · have e1 := z h'
    refine one_orbit (F := ecc (dot n₁ zhat)) (by grind) u₁ u₂ t₁ (by grind) hx o₁.1 o₂.1 ?_
    rw [← a6, b6]; rw [h]

/-- two ellipses, neither strictly inside the other, have a common point (in squares) -/
theorem common_point {A₁ A₂ B₁ B₂ : α} (hA₁ : 0 < A₁) (hA : A₁ ≤ A₂) (hB₂ : 0 < B₂) (hB : B₂ ≤ B₁) :
    ∃ X Z : α, 0 ≤ X ∧ 0 ≤ Z ∧ B₁ * X + A₁ * Z = A₁ * B₁ ∧ B₂ * X + A₂ * Z = A₂ * B₂ := by
  rcases (show B₁ = B₂ ∨ B₂ < B₁ by grind) with h | h
  · subst h; exact ⟨0, B₁, by grind, by grind, by grind, by grind⟩
  · have D0' : 0 < B₁ * A₂ - A₁ * B₂ := by
      have a := mpos hA₁ (show 0 < B₁ - B₂ by grind)
      have b := mnn (show 0 ≤ B₁ by grind) (show 0 ≤ A₂ - A₁ by grind)
      grind
    generalize hD : B₁ * A₂ - A₁ * B₂ = D at *
    have ip := dpos (show (0:α) < 1 by grind) D0'
    have iD : 1 / D * D = 1 := by grind
    generalize 1 / D = i at *
    have a := mpos hA₁ (show 0 < A₂ by grind)
    have b := mpos (show 0 < B₁ by grind) hB₂
    refine ⟨i * ((A₁ * A₂) * (B₁ - B₂)), i * ((B₁ * B₂) * (A₂ - A₁)), ?_, ?_, ?_, ?_⟩
    · exact mnn (by grind) (mnn (by grind) (by grind))
    · exact mnn (by grind) (mnn (by grind) (by grind))
    · have : B₁ * (i * (A₁ * A₂ * (B₁ - B₂))) + A₁ * (i * (B₁ * B₂ * (A₂ - A₁))) = A₁ * B₁ * (i * (B₁ * A₂ - A₁ * B₂)) := by grind
      rw [this, hD, iD]; grind
    · have : B₂ * (i * (A₁ * A₂ * (B₁ - B₂))) + A₂ * (i * (B₁ * B₂ * (A₂ - A₁))) = A₂ * B₂ * (i * (B₁ * A₂ - A₁ * B₂)) := by grind
      rw [this, hD, iD]; grind

/-- one member of the family through the point r·u, u unit; X is the value of e·u -/
theorem build_one (hsq : HasSqrt α) {ecc : α → α} {p r : α} (hr : 0 < r) {u : V α} (hu : dot u u = 1)
    {c s t X : α} (hc : 0 < c) (hs : 0 ≤ s) (S : s * s = 1 - c * c) (T : t * t + u.z * u.z = s * s)
    (hX : s * X = ecc c * t) (Z : s = 0 → X = 0 ∧ ecc c = 0) (hp : r * (1 + X) = p) :
    ∃ n e : V α, dot n n = 1 ∧ dot n zhat = c ∧ Rule ecc n e ∧ OnOrbit p n e (smul r u) := by
  have hu0 : u ≠ zero := dot_zero_ne (by grind)
  obtain ⟨n, a, b, a3, cc⟩ := plane_through (x := u) (t := t) hc hu0 (by rw [hu]; grind)
  obtain ⟨e, R⟩ := rule_exists hsq ecc a
  refine ⟨n, e, a, b, R, ?_⟩
  obtain ⟨N, s', hs', hN, h1, h2⟩ := R
  have := sin_sq a hN h1
  have : s' = s := eq_of_sq hs' hs (by grind)
  subst this
  have q1 : dot e u = ecc c * dot N u := by rw [h2, b]; simp only [dot, smul]; grind
  have q2 : t = s' * dot N u := by rw [← cc, h1]; simp only [dot, smul]; grind
  have key : dot e u = X := by
    rcases Classical.em (s' = 0) with h | h
    · obtain ⟨z1, z2⟩ := Z h; rw [q1, z2, z1]; grind
    · rw [q1]; rw [q2] at hX; grind
  refine ⟨?_, r, by grind, ?_, ?_⟩
  · simp only [dot, smul] at *; grind
  · have : dot (smul r u) (smul r u) = r * r * dot u u := by simp only [dot, smul]; grind
    rw [this, hu]; grind
  · have : dot e (smul r u) = r * dot e u := by simp only [dot, smul]; grind
    rw [this, key]; grind

/-- the climb t for a member whose ellipse passes through (X, Z) -/
theorem climb_a {E S X Z q Y : α} (hE : 0 < E) (hq : 0 < q) (hqX : q = 1 - X) (hY : Y * q = Z)
    (he : ((1 - E * E) * S) * (X * X) + (E * E) * (Z * Z) = (E * E) * ((1 - E * E) * S)) :
    (S * ((X - E * E) / q * ((X - E * E) / q))) = E * E * (S - Y * Y) := by
  have k : (X - E * E) / q * q = X - E * E := div_mul (by grind)
  generalize (X - E * E) / q = W at *
  subst hY
  have k2 : (X - E * E) * (X - E * E) = W * W * (q * q) := by rw [← k]; grind
  have : (q * q) * (S * (W * W) - E * E * (S - Y * Y)) = 0 := by
    have : (q * q) * (S * (W * W) - E * E * (S - Y * Y)) = S * (W * W * (q * q)) - E * E * (S * (q * q) - (Y * q) * (Y * q)) := by grind
    rw [this, ← k2]; subst hqX; grind
  have := cancel (show q * q ≠ 0 by have := mpos hq hq; grind) this
  grind

theorem member (hsq : HasSqrt α) {ecc : α → α} (ha : Admissible ecc) {a : α} (hp : 0 < a) {c X Z q Y w : α}
    (h0 : 0 < c) (h1 : c ≤ 1) (hq : 0 < q) (hqX : q = 1 - X) (hY : Y * q = Z) (hw : w * w + Y * Y = 1)
    (he : (h2 ecc c) * (X * X) + (ecc c * ecc c) * (Z * Z) = (ecc c * ecc c) * (h2 ecc c))
    (hz : ecc c = 0 → X = 0 ∧ Z * Z ≤ h2 ecc c) :
    ∃ n e : V α, dot n n = 1 ∧ dot n zhat = c ∧ Rule ecc n e ∧ OnOrbit (semi a (ecc c)) n e (smul (a * q) ⟨w, 0, Y⟩) := by
  have A := ha.2 c h0 h1
  have C2 : c * c ≤ 1 := by
    rcases (show c = 1 ∨ c < 1 by grind) with h | h
    · subst h; grind
    · have := sq1 (show 0 ≤ c by grind) h; grind
  obtain ⟨s, hs, S⟩ := hsq (1 - c * c) (by grind)
  have pq : a * q * (1 + (X - ecc c * ecc c) / q) = semi a (ecc c) := by
    have k : (X - ecc c * ecc c) / q * q = X - ecc c * ecc c := div_mul (by grind)
    have : a * q * (1 + (X - ecc c * ecc c) / q) = a * (q + (X - ecc c * ecc c) / q * q) := by grind
    rw [this, k, hqX]; simp only [semi]; grind
  have U : dot (⟨w, 0, Y⟩ : V α) ⟨w, 0, Y⟩ = 1 := by simp only [dot]; grind
  rcases (show ecc c = 0 ∨ 0 < ecc c by grind) with h | h
  · obtain ⟨z1, z2⟩ := hz h
    have q1 : q = 1 := by grind
    have : Y * Y ≤ s * s := by rw [S]; simp only [h2, h] at z2; grind
    obtain ⟨t, ht, T⟩ := hsq (s * s - Y * Y) (by grind)
    refine build_one hsq (mpos hp hq) U (t := t) (X := (X - ecc c * ecc c) / q) h0 hs S (by simp only; grind) ?_ ?_ pq
    · rw [h, z1, q1]; grind
    · intro _; exact ⟨by rw [h, z1, q1]; grind, h⟩
  · have cl : c < 1 := by
      rcases (show c = 1 ∨ c < 1 by grind) with h' | h'
      · rw [h', ha.1] at h; grind
      · exact h'
    have sp : 0 < s * s := by rw [S]; exact one_sub_sq_pos (by grind) cl
    have sn := ne_of_sq sp
    have K := climb_a (S := s * s) h hq hqX hY (by simp only [h2] at he; rw [S]; exact he)
    have e0 : ecc c ≠ 0 := by grind
    generalize hW : (X - ecc c * ecc c) / q = W at *
    generalize hEE : ecc c = E at *
    refine build_one hsq (mpos hp hq) U (t := s * W / E) (X := W) h0 hs S ?_ ?_ (by intro h; exact absurd h sn) pq
    · simp only
      have k : s * W / E * E = s * W := div_mul e0
      generalize s * W / E = t at *
      have : (E * E) * (t * t + Y * Y - s * s) = 0 := by
        have : (E * E) * (t * t + Y * Y - s * s) = (t * E) * (t * E) + E * E * (Y * Y - s * s) := by grind
        rw [this, k]; grind
      have := cancel (show E * E ≠ 0 by have := mpos h h; grind) this
      grind
    · have k : s * W / E * E = s * W := div_mul e0
      rw [hEE]; grind

/-! ## 6. Theorem 2 and Corollary 3(a) -/

theorem le_one_sq {c : α} (h0 : 0 < c) (h1 : c ≤ 1) : c * c ≤ 1 := by
  rcases (show c = 1 ∨ c < 1 by grind) with h | h
  · subst h; grind
  · have := sq1 (show 0 ≤ c by grind) h; grind

theorem h2_nonneg {ecc : α → α} (ha : Admissible ecc) {c : α} (h0 : 0 < c) (h1 : c ≤ 1) : 0 ≤ h2 ecc c := by
  have A := ha.2 c h0 h1
  have := le_one_sq h0 h1
  have := sq1 A.1 A.2
  exact mnn (by grind) (by grind)

/-- If neither ellipse is strictly inside the other, two orbits meet (one order of the two) -/
theorem meet_a (hsq : HasSqrt α) {ecc : α → α} (ha : Admissible ecc) {a : α} (hp : 0 < a) {c₁ c₂ : α}
    (g1 : 0 < c₁) (l1 : c₁ ≤ 1) (g2 : 0 < c₂) (l2 : c₂ ≤ 1)
    (hE : ecc c₁ ≤ ecc c₂) (hH : h2 ecc c₂ ≤ h2 ecc c₁) :
    ∃ n₁ n₂ e₁ e₂ : V α, dot n₁ n₁ = 1 ∧ dot n₂ n₂ = 1 ∧ dot n₁ zhat = c₁ ∧ dot n₂ zhat = c₂ ∧
      Rule ecc n₁ e₁ ∧ Rule ecc n₂ e₂ ∧ Meet (semi a (ecc c₁)) n₁ e₁ (semi a (ecc c₂)) n₂ e₂ := by
  have A1 := ha.2 c₁ g1 l1
  have A2 := ha.2 c₂ g2 l2
  have H1 := h2_nonneg ha g1 l1
  have H2 := h2_nonneg ha g2 l2
  have one : ∀ c : α, 0 < c → c ≤ 1 → 0 < ecc c → 0 < h2 ecc c := by
    intro c a b h
    have A := ha.2 c a b
    refine h2_pos a ?_ A.1 A.2
    rcases (show c = 1 ∨ c < 1 by grind) with h' | h'
    · rw [h', ha.1] at h; grind
    · exact h'
  -- a common point (X², Z²) of the two curves
  have key : ∃ X Z : α, 0 ≤ X ∧ 0 ≤ Z ∧ X ≤ ecc c₂ * ecc c₂ ∧
      h2 ecc c₁ * X + (ecc c₁ * ecc c₁) * Z = (ecc c₁ * ecc c₁) * h2 ecc c₁ ∧
      h2 ecc c₂ * X + (ecc c₂ * ecc c₂) * Z = (ecc c₂ * ecc c₂) * h2 ecc c₂ ∧
      (ecc c₁ = 0 → X = 0 ∧ Z ≤ h2 ecc c₁) ∧ (ecc c₂ = 0 → X = 0 ∧ Z ≤ h2 ecc c₂) := by
    rcases (show ecc c₁ = 0 ∨ 0 < ecc c₁ by grind) with h | h
    · rcases (show ecc c₂ = 0 ∨ 0 < ecc c₂ by grind) with h' | h'
      · refine ⟨0, 0, ?_⟩; rw [h, h']; grind
      · refine ⟨0, h2 ecc c₂, ?_⟩; have := sq0 (ecc c₂); rw [h]; grind
    · have h' : 0 < ecc c₂ := by grind
      have P1 := one _ g1 l1 h
      have P2 := one _ g2 l2 h'
      have le : ecc c₁ * ecc c₁ ≤ ecc c₂ * ecc c₂ := by
        rcases (show ecc c₁ = ecc c₂ ∨ ecc c₁ < ecc c₂ by grind) with q | q
        · rw [q]; grind
        · have := sq_lt A1.1 q; grind
      obtain ⟨X, Z, x0, z0, q1, q2⟩ := common_point (mpos h h) le P2 hH
      refine ⟨X, Z, x0, z0, ?_, q1, q2, by grind, by grind⟩
      rcases (show X ≤ ecc c₂ * ecc c₂ ∨ 0 < X - ecc c₂ * ecc c₂ by grind) with q | q
      · exact q
      · have := mpos P2 q
        have := mnn (show 0 ≤ ecc c₂ * ecc c₂ from sq0 _) z0
        grind
  obtain ⟨X', Z', x0, z0, xle, q1, q2, w1, w2⟩ := key
  obtain ⟨X, hX, rfl⟩ := hsq X' x0
  obtain ⟨Z, hZ, rfl⟩ := hsq Z' z0
  have X1 : X < 1 := by
    apply lt_of_sq (by grind)
    have := sq1 A2.1 A2.2; grind
  have hY : Z / (1 - X) * (1 - X) = Z := div_mul (by grind)
  generalize Z / (1 - X) = Y at *
  -- the point is not beyond the axis: Y² ≤ 1
  have Y1 : Y * Y ≤ 1 := by
    have C1 := le_one_sq g1 l1
    have cc := sq0 c₁
    rcases (show ecc c₁ = 0 ∨ 0 < ecc c₁ by grind) with h | h
    · obtain ⟨z1, z2⟩ := w1 h
      have : X = 0 := by grind
      subst this
      have : Y = Z := by grind
      subst this
      simp only [h2, h] at z2; grind
    · have K := climb_a (S := 1 - c₁ * c₁) (E := ecc c₁) (q := 1 - X) (Y := Y) h (by grind) rfl hY (by simp only [h2] at q1; exact q1)
      have a1 := mnn (show 0 ≤ 1 - c₁ * c₁ by grind) (sq0 ((X - ecc c₁ * ecc c₁) / (1 - X)))
      have pp := mpos h h
      rcases (show Y * Y ≤ 1 ∨ 0 < Y * Y - 1 by grind) with q | q
      · exact q
      · have b := mpos pp (show 0 < Y * Y - (1 - c₁ * c₁) by grind)
        grind
  obtain ⟨w, hw, hww⟩ := hsq (1 - Y * Y) (by grind)
  obtain ⟨n₁, e₁, a1, b1, r1, o1⟩ := member hsq ha hp (X := X) (Z := Z) (q := 1 - X) (Y := Y) (w := w) g1 l1 (by grind) rfl hY (by grind) q1
    (by intro h; have := w1 h; grind)
  obtain ⟨n₂, e₂, a2, b2, r2, o2⟩ := member hsq ha hp (X := X) (Z := Z) (q := 1 - X) (Y := Y) (w := w) g2 l2 (by grind) rfl hY (by grind) q2
    (by intro h; have := w2 h; grind)
  exact ⟨n₁, n₂, e₁, e₂, a1, a2, b1, b2, r1, r2, _, o1, o2⟩

/-- "No two different orbits meet", equal semi-major axis a, only inclinations whose cosine lies in D. -/
def NoCrossA (a : α) (ecc : α → α) (D : α → Prop) : Prop :=
  ∀ n₁ n₂ e₁ e₂ : V α, dot n₁ n₁ = 1 → dot n₂ n₂ = 1 → D (dot n₁ zhat) → D (dot n₂ zhat) →
    Rule ecc n₁ e₁ → Rule ecc n₂ e₂ → n₁ ≠ n₂ →
    ¬ Meet (semi a (ecc (dot n₁ zhat))) n₁ e₁ (semi a (ecc (dot n₂ zhat))) n₂ e₂

theorem semi_pos {ecc : α → α} (ha : Admissible ecc) {a c : α} (hp : 0 < a) (h0 : 0 < c) (h1 : c ≤ 1) : 0 < semi a (ecc c) := by
  have A := ha.2 c h0 h1
  have := sq1 A.1 A.2
  exact mpos hp (by grind)

/-- THEOREM 2 in a form that needs no continuity: equal a, any set D of inclinations below 90° that contains 0.
No two orbits meet iff for any two inclinations of D one has both the larger e and the larger h.
That this is the same as "e and h strictly increasing" is `theorem2_full` in part 10. -/
theorem theorem2 (hsq : HasSqrt α) {ecc : α → α} (ha : Admissible ecc) {a : α} (hp : 0 < a) (D : α → Prop)
    (D1 : D 1) (DD : ∀ c, D c → 0 < c ∧ c ≤ 1) :
    NoCrossA a ecc D ↔ ∀ c₁ c₂, D c₁ → D c₂ → c₂ < c₁ → Nested ecc c₁ c₂ := by
  constructor
  · intro H c₁ c₂ d1 d2 lt
    have B1 := DD _ d1
    have B2 := DD _ d2
    rcases Classical.em (Nested ecc c₁ c₂) with h | h
    · exact h
    · exfalso
      rcases (show (ecc c₁ ≤ ecc c₂ ∧ h2 ecc c₂ ≤ h2 ecc c₁) ∨ (ecc c₂ ≤ ecc c₁ ∧ h2 ecc c₁ ≤ h2 ecc c₂) by
        simp only [Nested] at h; grind) with k | k
      · obtain ⟨n₁, n₂, e₁, e₂, a1, a2, b1, b2, r1, r2, m⟩ := meet_a hsq ha hp B1.1 B1.2 B2.1 B2.2 k.1 k.2
        exact H n₁ n₂ e₁ e₂ a1 a2 (by rw [b1]; exact d1) (by rw [b2]; exact d2) r1 r2 (by intro e; subst e; grind) (by rw [b1, b2]; exact m)
      · obtain ⟨n₂, n₁, e₂, e₁, a2, a1, b2, b1, r2, r1, m⟩ := meet_a hsq ha hp B2.1 B2.2 B1.1 B1.2 k.1 k.2
        exact H n₁ n₂ e₁ e₂ a1 a2 (by rw [b1]; exact d1) (by rw [b2]; exact d2) r1 r2 (by intro e; subst e; grind) (by rw [b1, b2]; exact meet_symm' m)
  · intro H n₁ n₂ e₁ e₂ u₁ u₂ d1 d2 r₁ r₂ hne
    have B1 := DD _ d1
    have B2 := DD _ d2
    have Z : ∀ c, D c → c < 1 → 0 < ecc c := by
      intro c hc h
      have A := ha.2 c (DD _ hc).1 (DD _ hc).2
      have := H 1 c D1 hc h
      simp only [Nested, ha.1] at this
      grind
    have go : Nested ecc (dot n₁ zhat) (dot n₂ zhat) → ¬ Meet (semi a (ecc (dot n₁ zhat))) n₁ e₁ (semi a (ecc (dot n₂ zhat))) n₂ e₂ := by
      intro h
      rcases h with h | h
      · exact lower_no_meet_a ha hp u₁ u₂ B1.1 B2.1 r₁ r₂ h.1 h.2 (Z _ d1)
      · intro m; exact lower_no_meet_a ha hp u₂ u₁ B2.1 B1.1 r₂ r₁ h.1 h.2 (Z _ d2) (meet_symm' m)
    rcases (show dot n₂ zhat < dot n₁ zhat ∨ dot n₁ zhat < dot n₂ zhat ∨ dot n₁ zhat = dot n₂ zhat by grind) with h | h | h
    · exact go (H _ _ d1 d2 h)
    · apply go; have := H _ _ d2 d1 h; simp only [Nested] at *; grind
    · intro m
      rw [← h] at m
      exact hne (same_incl (semi_pos ha hp B1.1 B1.2) u₁ u₂ B1.1 h (Z _ d1) r₁ r₂ m)

/-- Theorem 2, "if": both strictly increasing -/
theorem theorem2_if (hsq : HasSqrt α) {ecc : α → α} (ha : Admissible ecc) {a : α} (hp : 0 < a)
    (h1 : Increasing ecc) (h2' : Increasing (h2 ecc)) : NoCrossA a ecc (fun c => 0 < c ∧ c ≤ 1) := by
  rw [theorem2 hsq ha hp _ (by grind) (by grind)]
  intro c₁ c₂ d1 d2 h
  exact Or.inl ⟨h1 _ _ d2.1 h d1.2, h2' _ _ d2.1 h d1.2⟩

/-- the function e = F sin i -/
def SinRule (F : α) (ecc : α → α) : Prop := ∀ c : α, 0 < c → c ≤ 1 → 0 ≤ ecc c ∧ ecc c * ecc c = F * F * (1 - c * c)

theorem sin_adm {F : α} {ecc : α → α} (hF : 0 < F) (hF1 : F ≤ 1) (h : SinRule F ecc) : Admissible ecc := by
  have f1 := le_one_sq hF hF1
  constructor
  · have := h 1 (by grind) (by grind); grind
  · intro c h0 h1
    have q := h c h0 h1
    refine ⟨q.1, lt_of_sq (by grind) ?_⟩
    have := mpos (mpos hF hF) (mpos h0 h0); grind

theorem sin_h2 {F : α} {ecc : α → α} (h : SinRule F ecc) {c : α} (h0 : 0 < c) (h1 : c ≤ 1) :
    h2 ecc c = (1 - F * F * (1 - c * c)) * (1 - c * c) := by
  have q := (h c h0 h1).2
  simp only [h2]; rw [q]

theorem sin_nested {F : α} {ecc : α → α} (hF : 0 < F) (h : SinRule F ecc) {c₁ c₂ : α}
    (h2 : 0 < c₂) (lt : c₂ < c₁) (h1 : c₁ ≤ 1) : Nested ecc c₁ c₂ ↔ F * F * ((1 - c₁ * c₁) + (1 - c₂ * c₂)) < 1 := by
  have q1 := h c₁ (by grind) h1
  have q2 := h c₂ h2 (by grind)
  have cc := sq_lt (show 0 ≤ c₂ by grind) lt
  have ff := mpos hF hF
  have lE : ecc c₁ < ecc c₂ := by
    apply lt_of_sq q2.1; rw [q1.2, q2.2]
    have := mpos ff (show 0 < c₁ * c₁ - c₂ * c₂ by grind); grind
  have id : Weave.h2 ecc c₂ - Weave.h2 ecc c₁ = (c₁ * c₁ - c₂ * c₂) * (1 - F * F * ((1 - c₁ * c₁) + (1 - c₂ * c₂))) := by
    rw [sin_h2 h (by grind) h1, sin_h2 h h2 (by grind)]; grind
  generalize F * F * ((1 - c₁ * c₁) + (1 - c₂ * c₂)) = G at *
  constructor
  · intro k
    have k : 0 < Weave.h2 ecc c₂ - Weave.h2 ecc c₁ := by simp only [Nested] at k; grind
    rcases (show G < 1 ∨ 0 ≤ G - 1 by grind) with j | j
    · exact j
    · have := mnn (show 0 ≤ c₁ * c₁ - c₂ * c₂ by grind) j; grind
  · intro k
    have := mpos (show 0 < c₁ * c₁ - c₂ * c₂ by grind) (show 0 < 1 - G by grind)
    exact Or.inl ⟨lE, by grind⟩

/-- COROLLARY 3(a), first sentence: F ≤ 1/√2 (written 2F² ≤ 1), equal a: no two orbits below 90° meet. -/
theorem cor3a_all (hsq : HasSqrt α) {F : α} {ecc : α → α} (hF : 0 < F) (hF1 : F ≤ 1) (h : SinRule F ecc) {a : α} (hp : 0 < a)
    (h2F : 2 * (F * F) ≤ 1) : NoCrossA a ecc (fun c => 0 < c ∧ c ≤ 1) := by
  rw [theorem2 hsq (sin_adm hF hF1 h) hp _ (by grind) (by grind)]
  intro c₁ c₂ d1 d2 lt
  rw [sin_nested hF h d2.1 lt d1.2]
  have := mpos (mpos hF hF) (mpos d1.1 d1.1)
  have := mpos (mpos hF hF) (mpos d2.1 d2.1)
  grind

/-- COROLLARY 3(a), exact limit: with inclinations from 0 up to the one with cosine c₀, no two orbits meet iff 2F² sin² i₀ ≤ 1. -/
theorem cor3a_limit (hsq : HasSqrt α) {F : α} {ecc : α → α} (hF : 0 < F) (hF1 : F ≤ 1) (h : SinRule F ecc) {a : α} (hp : 0 < a)
    {c₀ : α} (h0 : 0 < c₀) (h1 : c₀ ≤ 1) :
    NoCrossA a ecc (fun c => c₀ ≤ c ∧ c ≤ 1) ↔ 2 * (F * F) * (1 - c₀ * c₀) ≤ 1 := by
  rw [theorem2 hsq (sin_adm hF hF1 h) hp _ (by grind) (by grind)]
  have ff := mpos hF hF
  constructor
  · intro H
    rcases (show 2 * (F * F) * (1 - c₀ * c₀) ≤ 1 ∨ 1 < 2 * (F * F) * (1 - c₀ * c₀) by grind) with k | k
    · exact k
    · exfalso
      -- S₁ = 1/F² - S₀
      have ip := dpos (show (0:α) < 1 by grind) ff
      have iF : 1 / (F * F) * (F * F) = 1 := div_mul (by grind)
      generalize 1 / (F * F) = i at *
      have f1 := le_one_sq hF hF1
      have i1 : 1 ≤ i := by
        rcases (show 1 ≤ i ∨ 0 < 1 - i by grind) with q | q
        · exact q
        · have := mpos ff q; grind
      have c0 := mpos h0 h0
      have lt : c₀ * c₀ < 2 - i - c₀ * c₀ := by
        rcases (show c₀ * c₀ < 2 - i - c₀ * c₀ ∨ 0 ≤ i - 2 * (1 - c₀ * c₀) by grind) with q | q
        · exact q
        · have := mnn (show 0 ≤ F * F by grind) q; grind
      obtain ⟨c₁, g1, e1⟩ := hsq (2 - i - c₀ * c₀) (by grind)
      have l1 : c₀ < c₁ := lt_of_sq g1 (by grind)
      have u1 : c₁ < 1 := lt_of_sq (by grind) (by grind)
      have := H c₁ c₀ (by grind) (by grind) l1
      rw [sin_nested hF h h0 l1 (by grind), e1] at this
      grind
  · intro k c₁ c₂ d1 d2 lt
    rw [sin_nested hF h (by grind) lt d1.2]
    have a := sq_lt (show 0 ≤ c₂ by grind) lt
    have b : c₀ * c₀ ≤ c₂ * c₂ := by
      rcases (show c₀ = c₂ ∨ c₀ < c₂ by grind) with q | q
      · subst q; grind
      · have := sq_lt (show 0 ≤ c₀ by grind) q; grind
    have := mpos ff (show 0 < c₁ * c₁ - c₂ * c₂ by grind)
    have := mnn (show 0 ≤ F * F by grind) (show 0 ≤ c₂ * c₂ - c₀ * c₀ by grind)
    grind

/-- the bare algebra of 3(a): h² = (1-F²S)S strictly increasing in S=s² on [0,M] iff 2F²M ≤ 1 -/
theorem hsq_mono {F M : α} (hF : 0 < F) (hM : 0 < M) :
    (∀ S T : α, 0 ≤ S → S < T → T ≤ M → (1 - F * F * S) * S < (1 - F * F * T) * T) ↔ 2 * (F * F) * M ≤ 1 := by
  have ff := mpos hF hF
  have id : ∀ S T : α, (1 - F * F * T) * T - (1 - F * F * S) * S = (T - S) * (1 - F * F * (S + T)) := by intro S T; grind
  constructor
  · intro H
    rcases (show 2 * (F * F) * M ≤ 1 ∨ 1 < 2 * (F * F) * M by grind) with k | k
    · exact k
    · exfalso
      have ip := dpos (show (0:α) < 1 by grind) ff
      have iF : 1 / (F * F) * (F * F) = 1 := div_mul (by grind)
      generalize 1 / (F * F) = i at *
      have lt : i - M < M := by
        rcases (show i - M < M ∨ 0 ≤ i - 2 * M by grind) with q | q
        · exact q
        · have := mnn (show 0 ≤ F * F by grind) q; grind
      rcases (show 0 ≤ i - M ∨ i < M by grind) with q | q
      · have := H (i - M) M q lt (by grind)
        have z : F * F * (i - M + M) = 1 := by grind
        have := id (i - M) M; rw [z] at this; grind
      · have := H 0 M (by grind) hM (by grind)
        have := mpos ff (show 0 < M - i by grind)
        have := mpos hM (show 0 < F * F * M - 1 by grind)
        grind
  · intro k S T h0 lt le
    have a := mpos ff (show 0 < T - S by grind)
    have b := mnn (show 0 ≤ F * F by grind) (show 0 ≤ M - T by grind)
    have := mpos (show 0 < T - S by grind) (show 0 < 1 - F * F * (S + T) by grind)
    have := id S T; grind

/-! ## 7. Corollary 3(b): Jenkins' family -/

/-! Jenkins -/
def jN (d w : α) : V α := ⟨d, -w, 0⟩
/-- angular momentum and eccentricity vector, node direction N -/
def jL (d w : α) (N : V α) : V α := add (smul (w * w) zhat) (smul d (cross N zhat))
def jE (d w : α) (N : V α) : V α := smul (-(d * w)) N
def jP (d w : α) : α := 1 - (d * w) * (d * w)
def Horizontal (N : V α) : Prop := N.z = 0 ∧ dot N N = 1

/-- Jenkins' start: position P = (w,0,d), velocity v = (-d,w,0), w = √(1-d²), GM = 1. Then |P| = |v| = 1 (so a = 1), the angular momentum P×v is jL,
the eccentricity vector v×(P×v) - P is jE = -dw·N (so e = dw, pericentre at the DESCENDING node), |P×v|² = jP = p = 1-e², and N is the ascending node. -/
theorem jenkins_start {d w : α} (h : d * d + w * w = 1) :
    let P : V α := ⟨w, 0, d⟩
    let v : V α := ⟨-d, w, 0⟩
    dot P P = 1 ∧ dot v v = 1 ∧ Horizontal (jN d w) ∧
    cross P v = jL d w (jN d w) ∧
    sub (cross v (cross P v)) P = jE d w (jN d w) ∧
    dot (cross P v) (cross P v) = jP d w ∧
    cross zhat (cross P v) = smul d (jN d w) ∧
    dot (cross P v) zhat = w * w ∧
    dot P (cross P v) = 0 ∧ 1 + dot (jE d w (jN d w)) P = jP d w := by
  refine ⟨?_, ?_, ⟨?_, ?_⟩, ?_, ?_, ?_, ?_, ?_, ?_, ?_⟩ <;>
    first
    | (apply V.ext <;> simp only [jN, jL, jE, jP, dot, cross, sub, add, smul, zhat] <;> grind)
    | (simp only [jN, jL, jE, jP, dot, cross, sub, add, smul, zhat] <;> grind)

/-- Turning about the axis by (cos,sin) = (C,S) gives again jL, jE with the turned N. So his family is: all d in [0,1), all horizontal unit N. -/
theorem jenkins_rot {d w C S : α} (h : C * C + S * S = 1) (N : V α) (hN : Horizontal N) :
    let R : V α → V α := fun v => ⟨C * v.x - S * v.y, S * v.x + C * v.y, v.z⟩
    Horizontal (R N) ∧ R (jL d w N) = jL d w (R N) ∧ R (jE d w N) = jE d w (R N) := by
  obtain ⟨h0, h1⟩ := hN
  refine ⟨⟨?_, ?_⟩, ?_, ?_⟩
  · exact h0
  · simp only [dot] at *; grind
  · apply V.ext <;> simp only [jL, dot, cross, add, smul, zhat] at * <;> grind
  · apply V.ext <;> simp only [jE, dot, cross, add, smul, zhat] at * <;> grind

theorem jenkins_onion {d w : α} {N x : V α} (hw : d * d + w * w = 1) (hN : Horizontal N) (hd : 0 < d)
    (ho : OnOrbit (jP d w) (jL d w N) (jE d w N) x) :
    ∃ r : α, 0 ≤ r ∧ r * r = dot x x ∧ r - (d * w) * dot N x = jP d w ∧ w * w * x.z + d * dot (cross N zhat) x = 0 ∧
      (d * d) * ((1 - r) * (1 - r)) + ((d * w) * (d * w)) * (x.z * x.z) = 1 * ((d * d) * ((d * w) * (d * w))) := by
  obtain ⟨h1, r, h2, h3, h4⟩ := ho
  obtain ⟨n0, n1⟩ := hN
  have k1 : r - (d * w) * dot N x = jP d w := by rw [← h4]; simp only [jE, dot, smul]; grind
  have k2 : w * w * x.z + d * dot (cross N zhat) x = 0 := by
    rw [← h1]; simp only [jL, dot, cross, add, smul, zhat]; grind
  refine ⟨r, h2, h3, k1, k2, ?_⟩
  have k3 : dot N x * dot N x + dot (cross N zhat) x * dot (cross N zhat) x + x.z * x.z = r * r := by
    rw [h3]; simp only [dot, cross, zhat] at *; rw [n0] at *; grind
  simp only [jP] at k1
  generalize dot N x = A at *
  generalize dot (cross N zhat) x = B at *
  generalize x.z = z at *
  clear h1 h3 h4 n0 n1 h2
  have b2 : d * d * (B * B) = w * w * (w * w) * (z * z) := by
    have : (d * B) * (d * B) = (w * w * z) * (w * w * z) := by
      have : d * B = -(w * w * z) := by grind
      rw [this]; grind
    grind
  have a2 : (d * w) * (d * w) * (A * A) = (r - (1 - (d * w) * (d * w))) * (r - (1 - (d * w) * (d * w))) := by
    have : d * w * A = r - (1 - (d * w) * (d * w)) := by grind
    rw [← this]; grind
  have W : w * w = 1 - d * d := by grind
  have e : (d * w) * (d * w) = d * d * (w * w) := by grind
  rw [e] at a2 ⊢
  rw [W] at a2 b2 ⊢
  clear e k1 k2 hd
  generalize d * d = G at *
  -- eliminate A², B²
  have s1 : G * (1 - G) * (G * (r * r - z * z) - (1 - G) * (1 - G) * (z * z)) = G * ((r - (1 - G * (1 - G))) * (r - (1 - G * (1 - G)))) := by
    rw [← a2, ← b2, ← k3]; grind
  -- (1 - G(1-G)) ((1-r)² - G(1-G)) = -(1-G) (1-G+G²) z²
  have G0 : G ≠ 0 ∨ G = 0 := by grind
  have s2 : (1 - G * (1 - G)) * (G * ((1 - r) * (1 - r)) + (G * (1 - G)) * (z * z) - (G * (G * (1 - G)))) = 0 := by grind
  have pos : 1 - G * (1 - G) ≠ 0 := by
    have := sq0 (2 * G - 1); grind
  have := cancel pos s2
  grind

theorem jenkins_same_d {d w : α} {N₁ N₂ x : V α} (hw : d * d + w * w = 1) (hwp : 0 < w) (hN₁ : Horizontal N₁) (hN₂ : Horizontal N₂)
    (hd : 0 < d) (hp : 0 < jP d w)
    (o₁ : OnOrbit (jP d w) (jL d w N₁) (jE d w N₁) x) (o₂ : OnOrbit (jP d w) (jL d w N₂) (jE d w N₂) x) : N₁ = N₂ := by
  have hx := pos_of_onOrbit hp o₁
  obtain ⟨r, a1, a2, a3, a4, -⟩ := jenkins_onion hw hN₁ hd o₁
  obtain ⟨r', b1, b2, b3, b4, -⟩ := jenkins_onion hw hN₂ hd o₂
  have : r' = r := eq_of_sq b1 a1 (by grind)
  subst this
  have dw := mpos hd hwp
  have A : dot N₁ x = dot N₂ x := by
    have : (d * w) * (dot N₁ x - dot N₂ x) = 0 := by grind
    have := cancel (by grind) this; grind
  have B : dot (cross N₁ zhat) x = dot (cross N₂ zhat) x := by
    have : d * (dot (cross N₁ zhat) x - dot (cross N₂ zhat) x) = 0 := by grind
    have := cancel (by grind) this; grind
  obtain ⟨p, q, z⟩ := N₁
  obtain ⟨p', q', z'⟩ := N₂
  obtain ⟨x, y, h⟩ := x
  simp only [Horizontal, dot, cross, zhat] at *
  obtain ⟨rfl, hN₁⟩ := hN₁
  obtain ⟨rfl, hN₂⟩ := hN₂
  have R : x * x + y * y ≠ 0 := by
    intro h0
    have := sq0 x; have := sq0 y
    have : x * x = 0 := by grind
    have : y * y = 0 := by grind
    have x0 : x = 0 := by grind
    have y0 : y = 0 := by grind
    subst x0 y0
    have : (w * w) * h = 0 := by grind
    have := cancel (by have := mpos hwp hwp; grind) this
    grind
  have d1 : (x * x + y * y) * (p - p') = 0 := by grind
  have d2 : (x * x + y * y) * (q - q') = 0 := by grind
  have := cancel R d1
  have := cancel R d2
  apply V.ext <;> simp only <;> grind

theorem jP_pos {d w : α} (h : d * d + w * w = 1) : 0 < jP d w := by
  have a := sq0 (d * d - w * w)
  have : 4 * ((d * w) * (d * w)) = (d * d + w * w) * (d * d + w * w) - (d * d - w * w) * (d * d - w * w) := by grind
  rw [h] at this; simp only [jP]; grind

theorem jenkins_lower {d₁ w₁ d₂ w₂ : α} {N₁ N₂ : V α} (h₁ : d₁ * d₁ + w₁ * w₁ = 1) (h₂ : d₂ * d₂ + w₂ * w₂ = 1)
    (p₁ : 0 < w₁) (p₂ : 0 < w₂) (H₁ : Horizontal N₁) (H₂ : Horizontal N₂) (hd : 0 ≤ d₁) (lt : d₁ < d₂)
    (lE : (d₁ * w₁) * (d₁ * w₁) < (d₂ * w₂) * (d₂ * w₂)) :
    ¬ Meet (jP d₁ w₁) (jL d₁ w₁ N₁) (jE d₁ w₁ N₁) (jP d₂ w₂) (jL d₂ w₂ N₂) (jE d₂ w₂ N₂) := by
  rintro ⟨x, o₁, o₂⟩
  have d2 : 0 < d₂ := by grind
  obtain ⟨r, a1, a2, a3, a4, a5⟩ := jenkins_onion h₂ H₂ d2 o₂
  rcases (show d₁ = 0 ∨ 0 < d₁ by grind) with h | h
  · subst h
    obtain ⟨b1, r', b2, b3, b4⟩ := o₁
    have : r' = r := eq_of_sq b2 a1 (by grind)
    subst this
    have z0 : x.z = 0 := by
      have : (w₁ * w₁) * x.z = 0 := by rw [← b1]; simp only [jL, dot, add, smul, cross, zhat]; grind
      exact cancel (by have := mpos p₁ p₁; grind) this
    have r1 : r' = 1 := by simp only [jE, jP, dot, smul] at b4; grind
    rw [z0, r1] at a5
    have := mpos (mpos d2 d2) (mpos (mpos d2 p₂) (mpos d2 p₂)); grind
  · obtain ⟨r', b1, b2, b3, b4, b5⟩ := jenkins_onion h₁ H₁ h o₁
    have : r' = r := eq_of_sq b1 a1 (by grind)
    subst this
    have q := mpos h p₁
    exact nested (show (0:α) < 1 by grind) (mpos q q) lE (mpos h h) (sq_lt hd lt) (sq0 (1 - r')) (sq0 x.z) b5 a5

/-- COROLLARY 3(b), complete: with parameters 0 ≤ d ≤ M < 1, no two different members of Jenkins' family meet iff 2M² ≤ 1.
(The plane is given by jL instead of its unit vector; n·x = 0 is the same condition.) -/
theorem jenkins (hsq : HasSqrt α) {M : α} (hM0 : 0 ≤ M) (hM1 : M < 1) :
    (∀ (d₁ w₁ d₂ w₂ : α) (N₁ N₂ : V α), 0 ≤ d₁ → d₁ ≤ M → 0 ≤ d₂ → d₂ ≤ M → 0 < w₁ → 0 < w₂ →
      d₁ * d₁ + w₁ * w₁ = 1 → d₂ * d₂ + w₂ * w₂ = 1 → Horizontal N₁ → Horizontal N₂ → jL d₁ w₁ N₁ ≠ jL d₂ w₂ N₂ →
      ¬ Meet (jP d₁ w₁) (jL d₁ w₁ N₁) (jE d₁ w₁ N₁) (jP d₂ w₂) (jL d₂ w₂ N₂) (jE d₂ w₂ N₂)) ↔ 2 * (M * M) ≤ 1 := by
  constructor
  · intro H
    rcases (show 2 * (M * M) ≤ 1 ∨ 1 < 2 * (M * M) by grind) with k | k
    · exact k
    · exfalso
      obtain ⟨m, m0, mm⟩ := hsq (1 - M * M) (by have := sq1 hM0 hM1; grind)
      have M1 : 0 < M := by
        rcases (show 0 < M ∨ M = 0 by grind) with h | h
        · exact h
        · subst h; grind
      have m1 : 0 < m := by
        rcases (show 0 < m ∨ m = 0 by grind) with h | h
        · exact h
        · subst h; have := sq1 hM0 hM1; grind
      have lt : m < M := lt_of_sq hM0 (by grind)
      have HN : Horizontal (⟨1, 0, 0⟩ : V α) := ⟨rfl, by simp only [dot]; grind⟩
      refine H M m m M ⟨1, 0, 0⟩ ⟨1, 0, 0⟩ hM0 (by grind) m0 (by grind) m1 M1 (by grind) (by grind) HN HN ?_ ?_
      · intro e; have := congrArg V.z e; simp only [jL, add, smul, cross, zhat] at this; grind
      · have g := mpos M1 m1
        refine ⟨⟨1 + M * m, 0, 0⟩, ⟨?_, 1 + M * m, by grind, ?_, ?_⟩, ⟨?_, 1 + M * m, by grind, ?_, ?_⟩⟩ <;>
          simp only [jL, jE, jP, dot, add, smul, cross, zhat] <;> grind
  · intro k d₁ w₁ d₂ w₂ N₁ N₂ a1 a2 b1 b2 p₁ p₂ h₁ h₂ H₁ H₂ hne
    have mono : ∀ d w d' w' : α, 0 ≤ d → d < d' → d' ≤ M → d * d + w * w = 1 → d' * d' + w' * w' = 1 →
        (d * w) * (d * w) < (d' * w') * (d' * w') := by
      intro d w d' w' g0 g1 g2 g3 g4
      have u := sq_lt g0 g1
      have v : d' * d' ≤ M * M := by
        rcases (show d' = M ∨ d' < M by grind) with q | q
        · rw [q]; grind
        · have := sq_lt (show 0 ≤ d' by grind) q; grind
      have t := mpos (show 0 < d' * d' - d * d by grind) (show 0 < 1 - d * d - d' * d' by grind)
      have e1 : (d * w) * (d * w) = d * d * (1 - d * d) := by grind
      have e2 : (d' * w') * (d' * w') = d' * d' * (1 - d' * d') := by grind
      rw [e1, e2]; grind
    rcases (show d₁ < d₂ ∨ d₂ < d₁ ∨ d₁ = d₂ by grind) with h | h | h
    · exact jenkins_lower h₁ h₂ p₁ p₂ H₁ H₂ a1 h (mono _ _ _ _ a1 h b2 h₁ h₂)
    · intro m; exact jenkins_lower h₂ h₁ p₂ p₁ H₂ H₁ b1 h (mono _ _ _ _ b1 h a2 h₂ h₁) (meet_symm' m)
    · subst h
      have : w₁ = w₂ := eq_of_sq (by grind) (by grind) (by grind)
      subst this
      rcases (show d₁ = 0 ∨ 0 < d₁ by grind) with q | q
      · exfalso; apply hne; subst q; apply V.ext <;> simp only [jL, add, smul, cross, zhat] <;> grind
      · rintro ⟨x, o₁, o₂⟩
        exact hne (by rw [jenkins_same_d h₁ p₁ H₁ H₂ q (jP_pos h₁) o₁ o₂])

/-- at d² = 1/2 the inclination has tangent √2: tan² i = |horizontal part of L|² / (L·z)² = 2 -/
theorem jenkins_tan {d w : α} {N : V α} (h : d * d + w * w = 1) (hN : Horizontal N) (hd : 2 * (d * d) = 1) :
    (jL d w N).x * (jL d w N).x + (jL d w N).y * (jL d w N).y = 2 * ((jL d w N).z * (jL d w N).z) := by
  obtain ⟨h0, h1⟩ := hN
  simp only [jL, dot, add, smul, cross, zhat] at *; grind

/-! ## 8. Theorem 7(a): formulas (8) and (9) -/

/-- e = F z × n -/
def eF (F : α) (n : V α) : V α := smul F (cross zhat n)

/-- The identity in the proof of Theorem 7(a). -/
theorem gap_identity (F : α) {n₁ n₂ : V α} (h₁ : dot n₁ n₁ = 1) (h₂ : dot n₂ n₂ = 1) :
    dot (sub (eF F n₁) (eF F n₂)) (cross n₁ n₂) = -(F * (dot n₁ zhat + dot n₂ zhat) * (1 - dot n₁ n₂)) := by
  simp only [eF, dot, sub, smul, cross, zhat] at *; grind

theorem sin_theta {n₁ n₂ : V α} (h₁ : dot n₁ n₁ = 1) (h₂ : dot n₂ n₂ = 1) :
    dot (cross n₁ n₂) (cross n₁ n₂) = 1 - dot n₁ n₂ * dot n₁ n₂ := by
  have : dot (cross n₁ n₂) (cross n₁ n₂) = dot n₁ n₁ * dot n₂ n₂ - dot n₁ n₂ * dot n₁ n₂ := by
    simp only [dot, cross]; grind
  rw [this, h₁, h₂]; grind

/-- THEOREM 7(a), FORMULA (8), with sign. s = sin θ, d the unit vector along n₁×n₂, T = tan(θ/2) (given by sin θ = 2T/(1+T²), cos θ = (1-T²)/(1+T²)). -/
theorem formula8 {F p r₁ r₂ s T : α} {n₁ n₂ d : V α} (h₁ : dot n₁ n₁ = 1) (h₂ : dot n₂ n₂ = 1)
    (hd : dot d d = 1) (hs : 0 < s) (hdn : cross n₁ n₂ = smul s d) (hT : s * (1 + T * T) = 2 * T) (hT' : dot n₁ n₂ * (1 + T * T) = 1 - T * T)
    (q₁ : 0 < r₁) (q₂ : 0 < r₂) (o₁ : OnOrbit p n₁ (eF F n₁) (smul r₁ d)) (o₂ : OnOrbit p n₂ (eF F n₂) (smul r₂ d)) :
    p / r₁ - p / r₂ = -(F * (dot n₁ zhat + dot n₂ zhat) * T) := by
  rw [gap_on_ray hd q₁ q₂ o₁ o₂]
  have G := gap_identity F h₁ h₂
  have : dot (sub (eF F n₁) (eF F n₂)) (cross n₁ n₂) = s * dot (sub (eF F n₁) (eF F n₂)) d := by
    rw [hdn]; simp only [dot, smul]; grind
  rw [this] at G
  have t : s * T = 1 - dot n₁ n₂ := by
    have p := sq0 T
    have : (1 + T * T) * (s * T - (1 - dot n₁ n₂)) = 0 := by grind
    have := cancel (by grind) this; grind
  have : s * (dot (sub (eF F n₁) (eF F n₂)) d + F * (dot n₁ zhat + dot n₂ zhat) * T) = 0 := by grind
  have := cancel (by grind) this; grind

theorem cauchy (u v : V α) : dot u v * dot u v ≤ dot u u * dot v v := by
  have : dot u v * dot u v + dot (cross u v) (cross u v) = dot u u * dot v v := by simp only [dot, cross]; grind
  have := dot_nonneg (cross u v); grind

theorem abs_le {a b : α} (hb : 0 ≤ b) (h : a * a ≤ b * b) : a ≤ b ∧ -a ≤ b := by
  constructor
  · rcases (show a ≤ b ∨ b < a by grind) with q | q
    · exact q
    · have := sq_lt hb q; grind
  · rcases (show -a ≤ b ∨ b < -a by grind) with q | q
    · exact q
    · have := sq_lt hb q; grind

theorem sq_le {a b : α} (h1 : a ≤ b) (h2 : -a ≤ b) : a * a ≤ b * b := by
  have := mnn (show 0 ≤ b - a by grind) (show 0 ≤ b + a by grind); grind

theorem mul_abs {a b s t : α} (ha : a * a ≤ s * s) (hb : b * b ≤ t * t) (hs : 0 ≤ s) (ht : 0 ≤ t) : a * b ≤ s * t := by
  have A := abs_le hs ha
  have B := abs_le ht hb
  have := mnn (show 0 ≤ s - a by grind) (show 0 ≤ t + b by grind)
  have := mnn (show 0 ≤ s + a by grind) (show 0 ≤ t - b by grind)
  grind

/-- radii of two points differ at most by their distance -/
theorem radii {x y : V α} {r s D : α} (hr : 0 ≤ r) (hs : 0 ≤ s) (hD : 0 ≤ D) (h1 : r * r = dot x x) (h2 : s * s = dot y y)
    (h3 : D * D = dot (sub x y) (sub x y)) : (r - s) * (r - s) ≤ D * D := by
  have C := cauchy x y
  rw [← h1, ← h2] at C
  have rs := mnn hr hs
  have := (abs_le rs (show dot x y * dot x y ≤ (r * s) * (r * s) by grind)).1
  have : D * D = r * r + s * s - 2 * dot x y := by rw [h3, h1, h2]; simp only [dot, sub]; grind
  grind

/-- the plane estimate: for x ⊥ n, |n|=1: (n·(a×b))² |x|² ≤ (|a⊥|²+|b⊥|²)((a·x)²+(b·x)²) -/
theorem plane_estimate {n a b x : V α} (hn : dot n n = 1) (hx : dot n x = 0) :
    dot n (cross a b) * dot n (cross a b) * dot x x ≤
      (dot (cross n a) (cross n a) + dot (cross n b) (cross n b)) * (dot a x * dot a x + dot b x * dot b x) := by
  have k : sub (smul (dot a x) (cross n b)) (smul (dot b x) (cross n a)) = smul (-(dot n (cross a b))) x := by
    apply V.ext <;> simp only [dot, sub, smul, cross] at * <;> grind
  have k2 := congrArg (fun v => dot v v) k
  simp only at k2
  have r : dot (smul (-(dot n (cross a b))) x) (smul (-(dot n (cross a b))) x) = dot n (cross a b) * dot n (cross a b) * dot x x := by
    generalize dot n (cross a b) = q; simp only [dot, smul]; grind
  rw [r] at k2; rw [← k2]
  have g := dot_nonneg (add (smul (dot a x) (cross n a)) (smul (dot b x) (cross n b)))
  generalize dot a x = p at *
  generalize dot b x = q at *
  generalize cross n a = u at *
  generalize cross n b = v at *
  have : dot (sub (smul p v) (smul q u)) (sub (smul p v) (smul q u)) + dot (add (smul p u) (smul q v)) (add (smul p u) (smul q v))
      = (dot u u + dot v v) * (p * p + q * q) := by simp only [dot, sub, add, smul]; grind
  grind

/-- Lipschitz step: x₁ on orbit 1, x₂ anywhere: |r(x₂) + e₁·x₂ - p₁| ≤ (1+ε) D -/
theorem lipschitz {p ε D r₂ : α} {n₁ e₁ x₁ x₂ : V α} (hε : 0 ≤ ε) (he : dot e₁ e₁ ≤ ε * ε) (hD : 0 ≤ D)
    (hDD : D * D = dot (sub x₂ x₁) (sub x₂ x₁)) (o₁ : OnOrbit p n₁ e₁ x₁) (h0 : 0 ≤ r₂) (hr : r₂ * r₂ = dot x₂ x₂) :
    (r₂ + dot e₁ x₂ - p ≤ (1 + ε) * D) ∧ (-(r₂ + dot e₁ x₂ - p) ≤ (1 + ε) * D) := by
  obtain ⟨_, r₁, a1, a2, a3⟩ := o₁
  have R := abs_le hD (radii h0 a1 hD hr a2 hDD)
  have C := cauchy e₁ (sub x₂ x₁)
  rw [← hDD] at C
  have := mnn (show 0 ≤ ε * ε - dot e₁ e₁ by grind) (mnn hD hD)
  have E := abs_le (mnn hε hD) (show dot e₁ (sub x₂ x₁) * dot e₁ (sub x₂ x₁) ≤ (ε * D) * (ε * D) by grind)
  have : dot e₁ (sub x₂ x₁) = dot e₁ x₂ - dot e₁ x₁ := by simp only [dot, sub]; grind
  grind

theorem eF_sq (F : α) {n : V α} (h : dot n n = 1) : dot (eF F n) (eF F n) = F * F * (1 - dot n zhat * dot n zhat) := by
  simp only [eF, dot, smul, cross, zhat] at *; grind

theorem cross_unit {n a : V α} (hn : dot n n = 1) : dot (cross n a) (cross n a) = dot a a - dot n a * dot n a := by
  have : dot (cross n a) (cross n a) = dot n n * dot a a - dot n a * dot n a := by simp only [dot, cross]; grind
  rw [this, hn]; grind

/-- THEOREM 7(a), FORMULA (9), squared: D = |x₂-x₁| for ANY two points of the two orbits, (1-n₁·n₂)/2 = sin²(θ/2). -/
theorem formula9 {F p D : α} {n₁ n₂ x₁ x₂ : V α} (hF : 0 < F) (hF1 : F < 1) (hp : 0 < p) (h₁ : dot n₁ n₁ = 1) (h₂ : dot n₂ n₂ = 1)
    (t₁ : 0 < dot n₁ zhat) (t₂ : 0 < dot n₂ zhat) (hne : n₁ ≠ n₂)
    (o₁ : OnOrbit p n₁ (eF F n₁) x₁) (o₂ : OnOrbit p n₂ (eF F n₂) x₂) (hD : 0 ≤ D) (hDD : D * D = dot (sub x₂ x₁) (sub x₂ x₁)) :
    (p * F * (dot n₁ zhat + dot n₂ zhat)) * (p * F * (dot n₁ zhat + dot n₂ zhat)) * ((1 - dot n₁ n₂) / 2) ≤
      D * D * (((1 + F) * (1 + F)) * (1 + F * F) * (1 + (1 + F) * (1 + F))) := by
  have ff := mpos hF hF
  have ho2 := o₂
  obtain ⟨b0, r₂, b1, b2, b3⟩ := o₂
  have le1 : ∀ n : V α, dot n n = 1 → dot (eF F n) (eF F n) ≤ F * F := by
    intro n h; rw [eF_sq F h]
    have := mnn (show 0 ≤ F * F by grind) (sq0 (dot n zhat)); grind
  have L := lipschitz (by grind) (le1 n₁ h₁) hD hDD o₁ b1 b2
  -- (e₁-e₂)·x₂
  have g : dot (sub (eF F n₁) (eF F n₂)) x₂ = r₂ + dot (eF F n₁) x₂ - p := by
    have : dot (sub (eF F n₁) (eF F n₂)) x₂ = dot (eF F n₁) x₂ - dot (eF F n₂) x₂ := by simp only [dot, sub]; grind
    grind
  rw [← g] at L
  have G2 := sq_le L.1 L.2
  -- n₁·x₂
  have N2 : dot n₁ x₂ * dot n₁ x₂ ≤ D * D := by
    have C := cauchy n₁ (sub x₂ x₁)
    have : dot n₁ (sub x₂ x₁) = dot n₁ x₂ - dot n₁ x₁ := by simp only [dot, sub]; grind
    have z := o₁.1
    rw [this, z, h₁, ← hDD] at C; grind
  have P := plane_estimate (a := n₁) (b := sub (eF F n₁) (eF F n₂)) h₂ b0
  have δ : dot n₂ (cross n₁ (sub (eF F n₁) (eF F n₂))) = F * (dot n₁ zhat + dot n₂ zhat) * (1 - dot n₁ n₂) := by
    have a := gap_identity F h₁ h₂
    have : dot n₂ (cross n₁ (sub (eF F n₁) (eF F n₂))) = - dot (sub (eF F n₁) (eF F n₂)) (cross n₁ n₂) := by
      generalize sub (eF F n₁) (eF F n₂) = b; simp only [dot, cross]; grind
    rw [this, a]; grind
  have A1 : dot (cross n₂ n₁) (cross n₂ n₁) = 1 - dot n₁ n₂ * dot n₁ n₂ := by
    rw [cross_unit h₂, h₁]; simp only [dot]; grind
  have A2 : dot (cross n₂ (sub (eF F n₁) (eF F n₂))) (cross n₂ (sub (eF F n₁) (eF F n₂))) ≤ F * F * (2 * (1 - dot n₁ n₂)) := by
    rw [cross_unit h₂]
    have a := sq0 (dot n₂ (sub (eF F n₁) (eF F n₂)))
    have b : dot (sub (eF F n₁) (eF F n₂)) (sub (eF F n₁) (eF F n₂))
        = F * F * (dot n₁ n₁ + dot n₂ n₂ - 2 * dot n₁ n₂ - (n₁.z - n₂.z) * (n₁.z - n₂.z)) := by
      simp only [eF, dot, sub, smul, cross, zhat]; grind
    have c := mnn (show 0 ≤ F * F by grind) (sq0 (n₁.z - n₂.z))
    rw [b, h₁, h₂]; grind
  rw [δ, A1, ← b2] at P
  -- |x₂| ≥ p/(1+F)
  have R : p * p ≤ ((1 + F) * r₂) * ((1 + F) * r₂) := by
    have C := cauchy (eF F n₂) x₂
    rw [← b2] at C
    have := mnn (show 0 ≤ F * F - dot (eF F n₂) (eF F n₂) by have := le1 n₂ h₂; grind) (mnn b1 b1)
    have E := (abs_le (mnn (show 0 ≤ F by grind) b1) (show dot (eF F n₂) x₂ * dot (eF F n₂) x₂ ≤ (F * r₂) * (F * r₂) by grind)).1
    exact sq_le (by grind) (by have := mnn (show 0 ≤ 1 + F by grind) b1; grind)
  -- 1 - cos θ > 0
  have Cpos : 0 < 1 - dot n₁ n₂ := by
    have s : dot (sub n₁ n₂) (sub n₁ n₂) = 2 * (1 - dot n₁ n₂) := by
      have : dot (sub n₁ n₂) (sub n₁ n₂) = dot n₁ n₁ + dot n₂ n₂ - 2 * dot n₁ n₂ := by simp only [dot, sub]; grind
      rw [this, h₁, h₂]; grind
    have : sub n₁ n₂ ≠ zero := by
      intro h; apply hne
      have a := congrArg V.x h; have b := congrArg V.y h; have c := congrArg V.z h
      simp only [sub, zero] at a b c
      apply V.ext <;> grind
    have := dot_pos this; grind
  generalize dot n₁ zhat + dot n₂ zhat = W at *
  generalize dot n₁ n₂ = C at *
  generalize dot (cross n₂ (sub (eF F n₁) (eF F n₂))) (cross n₂ (sub (eF F n₁) (eF F n₂))) = Q at *
  generalize dot n₁ x₂ = a at *
  generalize dot (sub (eF F n₁) (eF F n₂)) x₂ = b at *
  clear A1 δ g L o₁ ho2 b0 b2 b3 hDD h₁ h₂ le1 t₁ t₂ hne
  have DD := mnn hD hD
  have e2 := sq0 (1 + F)
  -- right factor
  have K1 : a * a + b * b ≤ D * D * (1 + (1 + F) * (1 + F)) := by
    have : (1 + F) * D * ((1 + F) * D) = D * D * ((1 + F) * (1 + F)) := by grind
    rw [this] at G2; grind
  have K2 : 1 - C * C + Q ≤ 2 * (1 - C) * (1 + F * F) := by
    have := mpos Cpos Cpos; grind
  have a0 := sq0 a
  have b0 := sq0 b
  have K3 : (1 - C * C + Q) * (a * a + b * b) ≤ (2 * (1 - C) * (1 + F * F)) * (D * D * (1 + (1 + F) * (1 + F))) := by
    have u := mnn (show 0 ≤ 2 * (1 - C) * (1 + F * F) - (1 - C * C + Q) by grind) (show 0 ≤ a * a + b * b by grind)
    have v := mnn (show 0 ≤ 2 * (1 - C) * (1 + F * F) by have := mpos Cpos (show 0 < 1 + F * F by grind); grind)
      (show 0 ≤ D * D * (1 + (1 + F) * (1 + F)) - (a * a + b * b) by grind)
    grind
  generalize hM : D * D * (1 + (1 + F) * (1 + F)) = M at *
  generalize (1 - C * C + Q) * (a * a + b * b) = Y at *
  have K4 : F * W * (1 - C) * (F * W * (1 - C)) * (r₂ * r₂) ≤ 2 * (1 - C) * (1 + F * F) * M := by grind
  have K5 := mnn (sq0 (F * W * (1 - C))) (show 0 ≤ ((1 + F) * r₂) * ((1 + F) * r₂) - p * p by grind)
  have K6 := mnn e2 (show 0 ≤ 2 * (1 - C) * (1 + F * F) * M - F * W * (1 - C) * (F * W * (1 - C)) * (r₂ * r₂) by grind)
  have K7 : 0 ≤ (1 - C) * (2 * ((1 + F) * (1 + F) * ((1 + F * F) * M)) - (F * W) * (F * W) * (1 - C) * (p * p)) := by
    clear K3 K1 K2 G2 N2 R A2 P K4; grind
  have K8 : 0 ≤ 2 * ((1 + F) * (1 + F) * ((1 + F * F) * M)) - (F * W) * (F * W) * (1 - C) * (p * p) := by
    generalize 2 * ((1 + F) * (1 + F) * ((1 + F * F) * M)) - (F * W) * (F * W) * (1 - C) * (p * p) = V at *
    rcases (show 0 ≤ V ∨ 0 < -V by grind) with q | q
    · exact q
    · have := mpos Cpos q; grind
  have h : (1 - C) / 2 * 2 = 1 - C := by grind
  generalize (1 - C) / 2 = H at *
  rw [← h, ← hM] at K8
  clear K3 K1 K2 G2 N2 R A2 P K4 K5 K6 K7 hM
  grind

/-! ## 9. Theorem 8: equal periods, exact node gap and lower bound -/

theorem abs_ex (x : α) : ∃ A : α, 0 ≤ A ∧ x ≤ A ∧ -x ≤ A ∧ A * A = x * x ∧ (A = x ∨ A = -x) := by
  rcases (show 0 ≤ x ∨ 0 ≤ -x by grind) with h | h
  · exact ⟨x, h, by grind, by grind, rfl, by grind⟩
  · exact ⟨-x, h, by grind, by grind, by grind, by grind⟩

theorem mul_le {a b c d : α} (h1 : a ≤ b) (h2 : c ≤ d) (hb : 0 ≤ b) (hc : 0 ≤ c) : a * c ≤ b * d := by
  have := mnn (show 0 ≤ b - a by grind) hc
  have := mnn hb (show 0 ≤ d - c by grind)
  grind

/-- exact algebra behind the equal-period node gap -/
theorem secant (F w₁ w₂ Y : α) :
    (1 + F * w₁) * (1 - F * F * (w₂ * w₂ + Y * Y)) - (1 + F * w₂) * (1 - F * F * (w₁ * w₁ + Y * Y))
      = F * (w₁ - w₂) * ((1 + F * w₁) * (1 + F * w₂) - F * F * (Y * Y)) := by grind

theorem climb_unit {n d : V α} (hn : dot n n = 1) (hd : dot d d = 1) (h : dot n d = 0) :
    dot (cross zhat n) d * dot (cross zhat n) d + d.z * d.z = 1 - dot n zhat * dot n zhat := by
  have := climb_sq hn h; rw [hd] at this; grind

/-- semi-latus rectum for e = F sin i and semi-major axis a -/
def pA (a F : α) (n : V α) : α := a * (1 - F * F * (1 - dot n zhat * dot n zhat))

/-- THEOREM 8, equal periods: exact node gap, the counterpart of (8). wⱼ = (z×nⱼ)·d, d.z = sine of the latitude of d, s = sin θ, T = (1-cos θ)/sin θ = tan(θ/2). -/
theorem gap_equal_period {a F r₁ r₂ s T : α} {n₁ n₂ d : V α} (h₁ : dot n₁ n₁ = 1) (h₂ : dot n₂ n₂ = 1)
    (hd : dot d d = 1) (hs : 0 < s) (hdn : cross n₁ n₂ = smul s d) (hT : s * T = 1 - dot n₁ n₂)
    (k₁ : 0 < pA a F n₁) (k₂ : 0 < pA a F n₂)
    (q₁ : 0 < r₁) (q₂ : 0 < r₂) (o₁ : OnOrbit (pA a F n₁) n₁ (eF F n₁) (smul r₁ d)) (o₂ : OnOrbit (pA a F n₂) n₂ (eF F n₂) (smul r₂ d)) :
    (a / r₁ - a / r₂) * ((1 - F * F * (1 - dot n₁ zhat * dot n₁ zhat)) * (1 - F * F * (1 - dot n₂ zhat * dot n₂ zhat)))
      = -(F * (dot n₁ zhat + dot n₂ zhat) * T) *
        ((1 + F * dot (cross zhat n₁) d) * (1 + F * dot (cross zhat n₂) d) - F * F * (d.z * d.z)) := by
  have sc : ∀ (k : α), dot (smul k d) (smul k d) = k * k := by
    intro k
    have : dot (smul k d) (smul k d) = k * k * dot d d := by simp only [dot, smul]; grind
    rw [this, hd]; grind
  have one : ∀ (n : V α) (r : α), 0 < r → 0 < pA a F n → OnOrbit (pA a F n) n (eF F n) (smul r d) →
      dot n d = 0 ∧ a / r * (1 - F * F * (1 - dot n zhat * dot n zhat)) = 1 + F * dot (cross zhat n) d := by
    intro n r hr hk ⟨z, r', h0, a1, a2⟩
    have : r' = r := eq_of_sq h0 (by grind) (by rw [a1, sc])
    subst this
    have z1 : dot n (smul r' d) = r' * dot n d := by simp only [dot, smul]; grind
    have z2 : dot (eF F n) (smul r' d) = r' * (F * dot (cross zhat n) d) := by simp only [eF, dot, smul]; grind
    refine ⟨by rw [z1] at z; exact cancel (by grind) z, ?_⟩
    rw [z2] at a2; simp only [pA] at a2
    generalize 1 - F * F * (1 - dot n zhat * dot n zhat) = Q at *
    generalize F * dot (cross zhat n) d = W at *
    have : a / r' * Q = (a * Q) / r' := by grind
    rw [this, ← a2]; grind
  obtain ⟨z1, g1⟩ := one n₁ r₁ q₁ k₁ o₁
  obtain ⟨z2, g2⟩ := one n₂ r₂ q₂ k₂ o₂
  have c1 := climb_unit h₁ hd z1
  have c2 := climb_unit h₂ hd z2
  have G := gap_identity F h₁ h₂
  have W : F * (dot (cross zhat n₁) d - dot (cross zhat n₂) d) = -(F * (dot n₁ zhat + dot n₂ zhat) * T) := by
    have : dot (sub (eF F n₁) (eF F n₂)) (cross n₁ n₂) = s * (F * (dot (cross zhat n₁) d - dot (cross zhat n₂) d)) := by
      rw [hdn]; simp only [eF, dot, sub, smul]; grind
    rw [this, ← hT] at G
    have : s * (F * (dot (cross zhat n₁) d - dot (cross zhat n₂) d) + F * (dot n₁ zhat + dot n₂ zhat) * T) = 0 := by grind
    have := cancel (by grind) this; grind
  rw [← W]
  have S := secant F (dot (cross zhat n₁) d) (dot (cross zhat n₂) d) d.z
  rw [c1, c2] at S
  rw [← S, ← g1, ← g2]
  generalize 1 - F * F * (1 - dot n₁ zhat * dot n₁ zhat) = Q₁
  generalize 1 - F * F * (1 - dot n₂ zhat * dot n₂ zhat) = Q₂
  generalize a / r₁ = u; generalize a / r₂ = v
  grind

/-- the bracket is bounded below; κ = √2, ε = F S, S = largest sine of the inclinations -/
theorem bracket (hsq : HasSqrt α) {F S κ w₁ w₂ Y : α} (hF : 0 < F) (hS : 0 ≤ S) (hκ : 0 ≤ κ) (hκ2 : κ * κ = 2) (hε : κ * (F * S) ≤ 1)
    (h1 : w₁ * w₁ + Y * Y ≤ S * S) (h2 : w₂ * w₂ + Y * Y ≤ S * S) :
    (1 - F * S) * (1 - κ * (F * S)) ≤ (1 + F * w₁) * (1 + F * w₂) - F * F * (Y * Y) := by
  obtain ⟨V, hV, hVV⟩ := hsq (S * S - Y * Y) (by have := sq0 w₁; grind)
  obtain ⟨y, y0, y1, y2, y3, _⟩ := abs_ex Y
  have VS := (abs_le hS (show V * V ≤ S * S by have := sq0 Y; grind)).1
  have A1 := abs_le hV (show w₁ * w₁ ≤ V * V by grind)
  have A2 := abs_le hV (show w₂ * w₂ ≤ V * V by grind)
  have Vy : V + y ≤ κ * S := by
    refine (abs_le (mnn hκ hS) ?_).1
    have := sq0 (V - y)
    have : κ * S * (κ * S) = 2 * (S * S) := by rw [← hκ2]; grind
    rw [this]; grind
  have k1 : 1 ≤ κ := by
    rcases (show 1 ≤ κ ∨ κ < 1 by grind) with q | q
    · exact q
    · have := sq1 hκ q; grind
  have f1 := mnn (show 0 ≤ F by grind) (show 0 ≤ V + w₁ by grind)
  have f2 := mnn (show 0 ≤ F by grind) (show 0 ≤ V + w₂ by grind)
  have f3 := mnn (show 0 ≤ F by grind) (show 0 ≤ κ * S - V - y by grind)
  have f4 := mnn (show 0 ≤ F by grind) (show 0 ≤ S - V by grind)
  have f5 := mnn (show 0 ≤ F by grind) y0
  have eS := mnn (show 0 ≤ F by grind) hS
  have f6 := mnn (show 0 ≤ κ - 1 by grind) eS
  have m0 : 0 ≤ 1 - F * V := by grind
  have p1 := mul_le (show 1 - F * V ≤ 1 + F * w₁ by grind) (show 1 - F * V ≤ 1 + F * w₂ by grind) (by grind) m0
  have p2 := mul_le (show 1 - κ * (F * S) ≤ 1 - F * V - F * y by grind) (show 1 - F * S ≤ 1 - F * V + F * y by grind) (by grind) (by grind)
  have : F * F * (Y * Y) = F * y * (F * y) := by rw [← y3]; grind
  rw [this]; grind

theorem fin1 {F T b μ ε g q Q : α} (hF : 0 < F) (hT : 0 < T) (hμ : 0 ≤ μ) (hμ2 : μ * μ = 2 * (1 + ε * ε)) (eS : 0 ≤ ε) (ε1 : ε < 1)
    (hb0 : 0 ≤ b) (hg0 : 0 ≤ g) (ga : g * (1 - ε) ≤ b * (1 + ε)) (C : q * q ≤ Q * (g * g + b * b))
    (Δ : Q ≤ 2 * F * T * (2 * F * T)) : (1 - ε) * q ≤ 2 * F * T * (b * μ) ∧ -((1 - ε) * q) ≤ 2 * F * T * (b * μ) := by
  -- (1-ε)|q| ≤ 2FT·bμ
  have P : (1 - ε) * (1 - ε) * (g * g + b * b) ≤ (b * μ) * (b * μ) := by
    have u := sq_le ga (by have := mnn hg0 (show 0 ≤ 1 - ε by grind); have := mnn hb0 (show 0 ≤ 1 + ε by grind); grind)
    have : b * μ * (b * μ) = b * b * (2 * (1 + ε * ε)) := by rw [← hμ2]; grind
    rw [this]; grind
  have gb : 0 ≤ g * g + b * b := by have := sq0 g; have := sq0 b; grind
  have FT := mnn (show 0 ≤ F by grind) (show 0 ≤ T by grind)
  refine abs_le (a := (1 - ε) * q) (b := 2 * F * T * (b * μ)) (by have := mnn FT (mnn hb0 hμ); grind) (by
    have u1 := mnn (sq0 (1 - ε)) (show 0 ≤ Q * (g * g + b * b) - q * q by grind)
    have u2 := mnn (mnn (sq0 (1 - ε)) gb) (show 0 ≤ 2 * F * T * (2 * F * T) - Q by grind)
    have u3 := mnn (sq0 (2 * F * T)) (show 0 ≤ (b * μ) * (b * μ) - (1 - ε) * (1 - ε) * (g * g + b * b) by grind)
    clear P
    have e1 : (1 - ε) * q * ((1 - ε) * q) = (1 - ε) * (1 - ε) * (q * q) := by grind
    have e2 : 2 * F * T * (b * μ) * (2 * F * T * (b * μ)) = 2 * F * T * (2 * F * T) * (b * μ * (b * μ)) := by grind
    rw [e1, e2]
    generalize 2 * F * T * (2 * F * T) = M at *
    generalize (1 - ε) * (1 - ε) = e at *
    generalize b * μ * (b * μ) = m at *
    generalize g * g + b * b = k at *
    generalize q * q = qq at *
    clear ga hμ2 eS ε1 hb0 hg0 FT hF hT hμ
    grind)

theorem fin2 {F T U b μ ε D l q y : α} (hF : 0 < F) (hT : 0 < T) (hU : 0 < U) (U1 : U ≤ 1) (hμ : 0 ≤ μ) (eS : 0 ≤ ε) (ε1 : ε < 1)
    (hD : 0 ≤ D) (bD : b * (2 * (T * U)) ≤ D) (L : l ≤ (1 + ε) * D ∧ -l ≤ (1 + ε) * D) (g1y : y = l + q)
    (R : (1 - ε) * q ≤ 2 * F * T * (b * μ) ∧ -((1 - ε) * q) ≤ 2 * F * T * (b * μ)) :
    ∀ s : α, (s = 1 ∨ s = -1) → s * y * ((1 - ε) * U) ≤ ((1 - ε) * (1 + ε) + F * μ) * D := by
  -- times U
  have R3 : 2 * F * T * (b * μ) * U ≤ F * μ * D := by
    have := mnn (mnn (show 0 ≤ F by grind) hμ) (show 0 ≤ D - b * (2 * (T * U)) by grind); grind
  intro s hs
  have l1 : s * l ≤ (1 + ε) * D := by rcases hs with h | h <;> rw [h] <;> grind
  have l2 : (1 - ε) * (s * q) ≤ 2 * F * T * (b * μ) := by rcases hs with h | h <;> rw [h] <;> grind
  have m1 := mnn (mnn (show 0 ≤ 1 - ε by grind) (show 0 ≤ U by grind)) (show 0 ≤ (1 + ε) * D - s * l by grind)
  have m2 := mnn (show 0 ≤ U by grind) (show 0 ≤ 2 * F * T * (b * μ) - (1 - ε) * (s * q) by grind)
  have m3 := mnn (mnn (show 0 ≤ 1 - ε by grind) (show 0 ≤ 1 - U by grind)) (mnn (show 0 ≤ 1 + ε by grind) hD)
  have : s * y = s * l + s * q := by rw [g1y]; grind
  rw [this]; grind

theorem fin3 {a F Z T U κ μ ε D y Br w₁ w₂ σ x : α} (ha : 0 < a) (hF : 0 < F) (cpos : 0 < Z) (hT : 0 < T) (hU : 0 < U) (hμ : 0 ≤ μ)
    (eS : 0 ≤ ε) (ε1 : ε < 1) (hD : 0 ≤ D) (pos2 : 0 < 1 + x) (w2 : x ≤ ε)
    (B : (1 - ε) * (1 - κ * ε) ≤ Br) (main' : y * (1 + x) = a * (F * (w₁ - w₂) * Br))
    (W : (w₁ - w₂) * σ = -(Z * (2 * (T * T)))) (hσ : σ = 2 * (T * U) ∨ σ = -(2 * (T * U)))
    (Ub : ∀ s : α, (s = 1 ∨ s = -1) → s * y * ((1 - ε) * U) ≤ ((1 - ε) * (1 + ε) + F * μ) * D) :
    a * F * Z * T * ((1 - ε) * (1 - ε) * (1 - κ * ε)) ≤ D * ((1 + ε) * ((1 - ε) * (1 + ε) + F * μ)) := by
  -- |w₁-w₂| U = Z T, with sign s
  have X : ∃ s : α, (s = 1 ∨ s = -1) ∧ s * (w₁ - w₂) * U = Z * T := by
    have T0 : T ≠ 0 := by grind
    rcases hσ with h | h
    · refine ⟨-1, Or.inr rfl, ?_⟩
      have : T * (-1 * (w₁ - w₂) * U - Z * T) = 0 := by rw [h] at W; grind
      have := cancel T0 this; grind
    · refine ⟨1, Or.inl rfl, ?_⟩
      have : T * (1 * (w₁ - w₂) * U - Z * T) = 0 := by rw [h] at W; grind
      have := cancel T0 this; grind
  obtain ⟨s, hs, hX⟩ := X
  have Y := Ub s hs
  have E : s * y * ((1 - ε) * U) * (1 + x) = a * F * Z * T * (1 - ε) * Br := by
    have : s * y * ((1 - ε) * U) * (1 + x) = s * (y * (1 + x)) * ((1 - ε) * U) := by grind
    rw [this, main']
    have : a * F * Z * T * (1 - ε) * Br = a * F * (Z * T) * (1 - ε) * Br := by grind
    rw [this, ← hX]; grind
  have AF := mpos (mpos (mpos ha hF) cpos) hT
  have lo := mnn (mnn (show 0 ≤ a * F * Z * T by grind) (show 0 ≤ 1 - ε by grind)) (show 0 ≤ Br - (1 - ε) * (1 - κ * ε) by grind)
  have Rp : 0 ≤ ((1 - ε) * (1 + ε) + F * μ) * D :=
    mnn (by have := mnn (show 0 ≤ 1 - ε by grind) (show 0 ≤ 1 + ε by grind); have := mnn (show 0 ≤ F by grind) hμ; grind) hD
  have hi1 := mnn (show 0 ≤ 1 + x by grind) (show 0 ≤ ((1 - ε) * (1 + ε) + F * μ) * D - s * y * ((1 - ε) * U) by grind)
  have hi2 := mnn Rp (show 0 ≤ (1 + ε) - (1 + x) by grind)
  generalize ((1 - ε) * (1 + ε) + F * μ) = K at *
  generalize a * F * Z * T = J at *
  clear Ub main' W B hσ hs hX
  generalize s * y * ((1 - ε) * U) = Yy at *
  clear AF Rp
  grind


set_option maxHeartbeats 1000000 in
/-- one side of the bound, d chosen so that x₂·d ≥ 0; T = sin(θ/2), U = cos(θ/2) -/
theorem formula10_core (hsq : HasSqrt α) {a F S κ μ T U σ D : α} {n₁ n₂ x₁ x₂ d : V α} (ha : 0 < a) (hF : 0 < F)
    (hS : 0 ≤ S) (hκ : 0 ≤ κ) (hκ2 : κ * κ = 2) (hε : κ * (F * S) < 1) (hμ : 0 ≤ μ) (hμ2 : μ * μ = 2 * (1 + (F * S) * (F * S)))
    (h₁ : dot n₁ n₁ = 1) (h₂ : dot n₂ n₂ = 1) (t₁ : 0 < dot n₁ zhat) (t₂ : 0 < dot n₂ zhat)
    (s₁ : 1 - dot n₁ zhat * dot n₁ zhat ≤ S * S) (s₂ : 1 - dot n₂ zhat * dot n₂ zhat ≤ S * S)
    (hT : 0 < T) (hU : 0 < U) (hT2 : 2 * (T * T) = 1 - dot n₁ n₂) (hU2 : 2 * (U * U) = 1 + dot n₁ n₂)
    (hd : dot d d = 1) (hdn : cross n₁ n₂ = smul σ d) (hσ : σ = 2 * (T * U) ∨ σ = -(2 * (T * U))) (hα : 0 ≤ dot x₂ d)
    (o₁ : OnOrbit (pA a F n₁) n₁ (eF F n₁) x₁) (o₂ : OnOrbit (pA a F n₂) n₂ (eF F n₂) x₂)
    (hD : 0 ≤ D) (hDD : D * D = dot (sub x₂ x₁) (sub x₂ x₁)) :
    a * F * (dot n₁ zhat + dot n₂ zhat) * T * ((1 - F * S) * (1 - F * S) * (1 - κ * (F * S)))
      ≤ D * ((1 + F * S) * ((1 - F * S) * (1 + F * S) + F * μ)) := by
  have TU := mpos hT hU
  have σ0 : σ ≠ 0 := by grind
  have nd₁ : dot n₁ d = 0 := by
    have : σ * dot n₁ d = dot n₁ (cross n₁ n₂) := by rw [hdn]; simp only [dot, smul]; grind
    have z : dot n₁ (cross n₁ n₂) = 0 := by simp only [dot, cross]; grind
    exact cancel σ0 (by rw [this, z])
  have nd₂ : dot n₂ d = 0 := by
    have : σ * dot n₂ d = dot n₂ (cross n₁ n₂) := by rw [hdn]; simp only [dot, smul]; grind
    have z : dot n₂ (cross n₁ n₂) = 0 := by simp only [dot, cross]; grind
    exact cancel σ0 (by rw [this, z])
  have eS := mnn (show 0 ≤ F by grind) hS
  have k1 : 1 ≤ κ := by
    rcases (show 1 ≤ κ ∨ κ < 1 by grind) with q | q
    · exact q
    · have := sq1 hκ q; grind
  have ε1 : F * S < 1 := by have := mnn (show 0 ≤ κ - 1 by grind) eS; grind
  -- climbs
  have c1 := climb_unit h₁ hd nd₁
  have c2 := climb_unit h₂ hd nd₂
  have B := bracket hsq (w₁ := dot (cross zhat n₁) d) (w₂ := dot (cross zhat n₂) d) (Y := d.z) hF hS hκ hκ2 (by grind) (by grind) (by grind)
  have Sec := secant F (dot (cross zhat n₁) d) (dot (cross zhat n₂) d) d.z
  rw [c1, c2] at Sec
  -- difference of the climbs
  have G := gap_identity 1 h₁ h₂
  have W : (dot (cross zhat n₁) d - dot (cross zhat n₂) d) * σ = -((dot n₁ zhat + dot n₂ zhat) * (2 * (T * T))) := by
    have : dot (sub (eF 1 n₁) (eF 1 n₂)) (cross n₁ n₂) = (dot (cross zhat n₁) d - dot (cross zhat n₂) d) * σ := by
      rw [hdn]; simp only [eF, dot, sub, smul]; grind
    rw [← this, G, hT2]; grind
  -- frame of plane 2
  have mm : dot (cross n₂ d) (cross n₂ d) = 1 := by rw [cross_unit h₂, hd, nd₂]; grind
  have nm : dot n₁ (cross n₂ d) = σ := by
    have : dot n₁ (cross n₂ d) = dot (cross n₁ n₂) d := by simp only [dot, cross]; grind
    rw [this, hdn]
    have : dot (smul σ d) d = σ * dot d d := by simp only [dot, smul]; grind
    rw [this, hd]; grind
  have o₂' := o₂
  obtain ⟨b0, r₂, b1, b2, b3⟩ := o₂'
  have fr : x₂ = add (smul (dot x₂ d) d) (smul (dot x₂ (cross n₂ d)) (cross n₂ d)) := by
    have h2 := h₂
    have b0' := b0
    obtain ⟨p, q, r⟩ := n₂
    obtain ⟨u, v, w⟩ := d
    obtain ⟨x, y, z⟩ := x₂
    clear o₁ o₂ hdn nm mm c1 c2 B Sec W G nd₁ s₁ s₂ hDD b2 b3 hκ2 hμ2 hT2 hU2
    apply V.ext <;> simp only [dot, cross, add, smul] at * <;> grind
  generalize hα' : dot x₂ d = A at *
  generalize hβ' : dot x₂ (cross n₂ d) = β at *
  have rr : r₂ * r₂ = A * A + β * β := by
    rw [b2]
    have : dot x₂ x₂ = A * dot x₂ d + β * dot x₂ (cross n₂ d) := by
      conv => lhs; rhs; rw [fr]
      simp only [dot, add, smul]; grind
    rw [this, hα', hβ']
  have nx : dot n₁ x₂ = β * σ := by
    have : dot n₁ x₂ = A * dot n₁ d + β * dot n₁ (cross n₂ d) := by
      conv => lhs; rw [fr]
      simp only [dot, add, smul]; grind
    rw [this, nd₁, nm]; grind
  -- |β| sin θ ≤ D
  have N2 : dot n₁ x₂ * dot n₁ x₂ ≤ D * D := by
    have C := cauchy n₁ (sub x₂ x₁)
    have : dot n₁ (sub x₂ x₁) = dot n₁ x₂ - dot n₁ x₁ := by simp only [dot, sub]; grind
    rw [this, o₁.1, h₁, ← hDD] at C; grind
  obtain ⟨b, hb0, hb1, hb2, hb3, _⟩ := abs_ex β
  have bD : b * (2 * (T * U)) ≤ D := by
    refine (abs_le hD ?_).1
    have : β * σ * (β * σ) = b * (2 * (T * U)) * (b * (2 * (T * U))) := by
      rcases hσ with h | h <;> rw [h] <;> grind
    rw [← this, ← nx]; exact N2
  -- eccentricities
  have es : ∀ n : V α, dot n n = 1 → 1 - dot n zhat * dot n zhat ≤ S * S → dot (eF F n) (eF F n) ≤ (F * S) * (F * S) := by
    intro n h h'; rw [eF_sq F h]
    have := mnn (sq0 F) (show 0 ≤ S * S - (1 - dot n zhat * dot n zhat) by grind); grind
  have L := lipschitz (p := pA a F n₁) (ε := F * S) eS (es n₁ h₁ s₁) hD hDD o₁ b1 b2
  have ew : ∀ n : V α, dot (eF F n) d = F * dot (cross zhat n) d := by intro n; simp only [eF, dot, smul]; grind
  have wl : ∀ n : V α, dot n n = 1 → 1 - dot n zhat * dot n zhat ≤ S * S →
      F * dot (cross zhat n) d ≤ F * S ∧ -(F * dot (cross zhat n) d) ≤ F * S := by
    intro n h h'
    refine abs_le eS ?_
    have C := cauchy (eF F n) d
    rw [hd, ew] at C; have := es n h h'; grind
  have w2 := wl n₂ h₂ s₂
  have w1 := wl n₁ h₁ s₁
  have fl : dot (eF F n₂) (cross n₂ d) ≤ F * S ∧ -dot (eF F n₂) (cross n₂ d) ≤ F * S := by
    refine abs_le eS ?_
    have C := cauchy (eF F n₂) (cross n₂ d)
    rw [mm] at C; have := es n₂ h₂ s₂; grind
  have fl2 := sq_le fl.1 fl.2
  have ex : dot (eF F n₂) x₂ = A * (F * dot (cross zhat n₂) d) + β * dot (eF F n₂) (cross n₂ d) := by
    rw [← ew]; conv => lhs; rw [fr]
    simp only [dot, add, smul]; grind
  -- Δe
  have Δ : dot (sub (eF F n₁) (eF F n₂)) (sub (eF F n₁) (eF F n₂)) ≤ 2 * F * T * (2 * F * T) := by
    have b : dot (sub (eF F n₁) (eF F n₂)) (sub (eF F n₁) (eF F n₂))
        = F * F * (dot n₁ n₁ + dot n₂ n₂ - 2 * dot n₁ n₂ - (n₁.z - n₂.z) * (n₁.z - n₂.z)) := by
      simp only [eF, dot, sub, smul, cross, zhat]; grind
    have c := mnn (sq0 F) (sq0 (n₁.z - n₂.z))
    rw [b, h₁, h₂]
    have : 2 * F * T * (2 * F * T) = F * F * (2 * (2 * (T * T))) := by grind
    rw [this, hT2]; grind
  generalize hw1 : dot (cross zhat n₁) d = w₁ at *
  generalize hw2 : dot (cross zhat n₂) d = w₂ at *
  generalize hf : dot (eF F n₂) (cross n₂ d) = f at *
  -- the point ρ d of orbit 2
  have pos2 : 0 < 1 + F * w₂ := by grind
  have hρ : pA a F n₂ / (1 + F * w₂) * (1 + F * w₂) = pA a F n₂ := div_mul (by grind)
  generalize pA a F n₂ / (1 + F * w₂) = ρ at *
  -- (ρ - A)(1+Fw₂) = r₂ - A + βf
  have st : (ρ - A) * (1 + F * w₂) = r₂ - A + β * f := by rw [ex] at b3; grind
  have rA := (abs_le b1 (show A * A ≤ r₂ * r₂ by have := sq0 β; grind)).1
  have rB : r₂ ≤ A + b := (abs_le (show 0 ≤ A + b by grind) (by have := mnn hα hb0; grind)).1
  have bf := mul_abs (a := β) (b := f) (s := b) (t := F * S) (by grind) (by grind) hb0 eS
  have bf' := mul_abs (a := -β) (b := f) (s := b) (t := F * S) (by grind) (by grind) hb0 eS
  obtain ⟨g, hg0, hg1, hg2, hg3, hg4⟩ := abs_ex (ρ - A)
  have ga : g * (1 - F * S) ≤ b * (1 + F * S) := by
    have u := mnn hg0 (show 0 ≤ (1 + F * w₂) - (1 - F * S) by grind)
    have : g * (1 + F * w₂) ≤ b * (1 + F * S) := by
      rcases hg4 with h | h <;> rw [h] <;> grind
    grind
  -- |Δe·(y - x₂)|
  have v2 : dot (sub (smul ρ d) x₂) (sub (smul ρ d) x₂) = g * g + b * b := by
    have : dot (sub (smul ρ d) x₂) (sub (smul ρ d) x₂) = ρ * ρ * dot d d - 2 * ρ * dot x₂ d + dot x₂ x₂ := by
      simp only [dot, sub, smul]; grind
    rw [this, hd, hα', ← b2, rr, hg3, hb3]; grind
  have C := cauchy (sub (eF F n₁) (eF F n₂)) (sub (smul ρ d) x₂)
  rw [v2] at C
  have g1y : ρ * (1 + F * w₁) - pA a F n₁ = (r₂ + dot (eF F n₁) x₂ - pA a F n₁) + dot (sub (eF F n₁) (eF F n₂)) (sub (smul ρ d) x₂) := by
    have : dot (sub (eF F n₁) (eF F n₂)) (sub (smul ρ d) x₂) = ρ * (dot (eF F n₁) d - dot (eF F n₂) d) - dot (eF F n₁) x₂ + dot (eF F n₂) x₂ := by
      simp only [dot, sub, smul]; grind
    rw [this, ew, ew, hw1, hw2]; grind
  have main : ρ * (1 + F * w₁) * (1 + F * w₂) - pA a F n₁ * (1 + F * w₂)
      = a * (F * (w₁ - w₂) * ((1 + F * w₁) * (1 + F * w₂) - F * F * (d.z * d.z))) := by
    have : ρ * (1 + F * w₁) * (1 + F * w₂) = pA a F n₂ * (1 + F * w₁) := by rw [← hρ]; grind
    rw [this, ← Sec]; simp only [pA]; grind
  have cpos : 0 < dot n₁ zhat + dot n₂ zhat := by grind
  have U1 : U ≤ 1 := by
    refine (abs_le (by grind) ?_).1
    have := mpos hT hT; grind
  generalize dot n₁ zhat + dot n₂ zhat = Z at *
  generalize (1 + F * w₁) * (1 + F * w₂) - F * F * (d.z * d.z) = Br at *
  generalize r₂ + dot (eF F n₁) x₂ - pA a F n₁ = l at *
  generalize dot (sub (eF F n₁) (eF F n₂)) (sub (smul ρ d) x₂) = q at *
  generalize dot (sub (eF F n₁) (eF F n₂)) (sub (eF F n₁) (eF F n₂)) = Q at *
  generalize hG : ρ * (1 + F * w₁) - pA a F n₁ = y at *
  have main' : y * (1 + F * w₂) = a * (F * (w₁ - w₂) * Br) := by rw [← hG]; grind
  clear main hG hρ v2 st ex b3 rr fr nx N2 o₁ o₂ hDD b0 b2 es ew wl hw1 hw2 hf hα' hβ' mm nm nd₁ nd₂ hdn hd h₁ h₂ t₁ t₂ s₁ s₂ hT2 hU2 c1 c2 G Sec bf bf' fl fl2 rA rB b1 hα w1 hg1 hg2 hg3 hg4 hb1 hb2 hb3 hκ2
  generalize F * S = ε at *
  exact fin3 ha hF cpos hT hU hμ eS ε1 hD pos2 w2.1 B main' W hσ
    (fin2 hF hT hU U1 hμ eS ε1 hD bD L g1y (fin1 hF hT hμ hμ2 eS ε1 hb0 hg0 ga C Δ))

/-- THEOREM 8, FORMULA (11): lower bound for equal periods. e = F sin i, equal a, both inclinations have sine ≤ S, ε = F S, κ = √2, κε < 1, μ = √(2(1+ε²)), T = sin(θ/2).
D is the distance of ANY two points of the two orbits. Paper proof: equal_period.md. -/
theorem formula10 (hsq : HasSqrt α) {a F S κ μ T D : α} {n₁ n₂ x₁ x₂ : V α} (ha : 0 < a) (hF : 0 < F)
    (hS : 0 ≤ S) (hκ : 0 ≤ κ) (hκ2 : κ * κ = 2) (hε : κ * (F * S) < 1) (hμ : 0 ≤ μ) (hμ2 : μ * μ = 2 * (1 + (F * S) * (F * S)))
    (h₁ : dot n₁ n₁ = 1) (h₂ : dot n₂ n₂ = 1) (t₁ : 0 < dot n₁ zhat) (t₂ : 0 < dot n₂ zhat)
    (s₁ : 1 - dot n₁ zhat * dot n₁ zhat ≤ S * S) (s₂ : 1 - dot n₂ zhat * dot n₂ zhat ≤ S * S)
    (hT : 0 < T) (hT2 : 2 * (T * T) = 1 - dot n₁ n₂)
    (o₁ : OnOrbit (pA a F n₁) n₁ (eF F n₁) x₁) (o₂ : OnOrbit (pA a F n₂) n₂ (eF F n₂) x₂)
    (hD : 0 ≤ D) (hDD : D * D = dot (sub x₂ x₁) (sub x₂ x₁)) :
    a * F * (dot n₁ zhat + dot n₂ zhat) * T * ((1 - F * S) * (1 - F * S) * (1 - κ * (F * S)))
      ≤ D * ((1 + F * S) * ((1 - F * S) * (1 + F * S) + F * μ)) := by
  have CC : 0 < 1 + dot n₁ n₂ := by
    have a : dot (add n₁ n₂) (add n₁ n₂) = 2 * (1 + dot n₁ n₂) := by
      have : dot (add n₁ n₂) (add n₁ n₂) = dot n₁ n₁ + dot n₂ n₂ + 2 * dot n₁ n₂ := by simp only [dot, add]; grind
      rw [this, h₁, h₂]; grind
    have : add n₁ n₂ ≠ zero := by
      intro h; have h' := congrArg V.z h; clear h₁ h₂ s₁ s₂ hT2 o₁ o₂ hDD a h; simp only [add, zero, dot, zhat] at *; grind
    have := dot_pos this; grind
  have h2 : (1 + dot n₁ n₂) / 2 * 2 = 1 + dot n₁ n₂ := by grind
  obtain ⟨U, hU, hUU⟩ := pos_sqrt hsq (a := (1 + dot n₁ n₂) / 2) (by grind)
  have hU2 : 2 * (U * U) = 1 + dot n₁ n₂ := by rw [hUU]; grind
  have TU := mpos hT hU
  have T0 : 2 * (T * U) ≠ 0 := by grind
  have ww : dot (cross n₁ n₂) (cross n₁ n₂) = 2 * (T * U) * (2 * (T * U)) := by
    rw [sin_theta h₁ h₂]
    have : 2 * (T * U) * (2 * (T * U)) = (2 * (T * T)) * (2 * (U * U)) := by grind
    rw [this, hT2, hU2]; grind
  have iT : 1 / (2 * (T * U)) * (2 * (T * U)) = 1 := div_mul T0
  generalize 1 / (2 * (T * U)) = i at *
  have hd : dot (smul i (cross n₁ n₂)) (smul i (cross n₁ n₂)) = 1 := by
    have : dot (smul i (cross n₁ n₂)) (smul i (cross n₁ n₂)) = i * i * dot (cross n₁ n₂) (cross n₁ n₂) := by
      generalize cross n₁ n₂ = v; simp only [dot, smul]; grind
    rw [this, ww]
    have : i * i * (2 * (T * U) * (2 * (T * U))) = (i * (2 * (T * U))) * (i * (2 * (T * U))) := by grind
    rw [this, iT]; grind
  have hdn : cross n₁ n₂ = smul (2 * (T * U)) (smul i (cross n₁ n₂)) := by
    generalize cross n₁ n₂ = v; apply V.ext <;> simp only [smul] <;> grind
  generalize smul i (cross n₁ n₂) = d at *
  rcases (show 0 ≤ dot x₂ d ∨ 0 ≤ -dot x₂ d by grind) with h | h
  · exact formula10_core hsq ha hF hS hκ hκ2 hε hμ hμ2 h₁ h₂ t₁ t₂ s₁ s₂ hT hU hT2 hU2 hd hdn (Or.inl rfl) h o₁ o₂ hD hDD
  · refine formula10_core hsq (d := smul (-1) d) (σ := -(2 * (T * U))) ha hF hS hκ hκ2 hε hμ hμ2 h₁ h₂ t₁ t₂ s₁ s₂ hT hU hT2 hU2 ?_ ?_ (Or.inr rfl) ?_ o₁ o₂ hD hDD
    · have : dot (smul (-1) d) (smul (-1) d) = dot d d := by clear hd; simp only [dot, smul]; grind
      rw [this, hd]
    · rw [hdn]; apply V.ext <;> simp only [smul] <;> grind
    · have : dot x₂ (smul (-1) d) = -dot x₂ d := by simp only [dot, smul]; grind
      rw [this]; exact h

/-! ## 10. Theorem 2 complete and Theorem 4, without continuity -/

/-- The inequality that makes continuity unnecessary: for i₁ < i₂ the case e₁ > e₂, h₁ > h₂ is impossible, because
e₁ > e₂ gives h₁² = (1-e₁²) sin² i₁ < (1-e₂²) sin² i₂ = h₂². So "nested" means e₁ < e₂ and h₁ < h₂. -/
theorem nested_order {ecc : α → α} (ha : Admissible ecc) {c₁ c₂ : α} (g2 : 0 < c₂) (lt : c₂ < c₁) (l1 : c₁ ≤ 1)
    (h : Nested ecc c₁ c₂) : ecc c₁ < ecc c₂ ∧ h2 ecc c₁ < h2 ecc c₂ := by
  rcases h with h | ⟨hE, hH⟩
  · exact h
  · exfalso
    have A1 := ha.2 c₁ (by grind) l1
    have A2 := ha.2 c₂ g2 (by grind)
    have e := sq_lt A2.1 hE
    have c := sq_lt (show 0 ≤ c₂ by grind) lt
    have q := le_one_sq (show 0 < c₁ by grind) l1
    have p := sq1 A1.1 A1.2
    have u := mpos (show 0 < 1 - ecc c₁ * ecc c₁ by grind) (show 0 < c₁ * c₁ - c₂ * c₂ by grind)
    have v := mpos (show 0 < ecc c₁ * ecc c₁ - ecc c₂ * ecc c₂ by grind) (show 0 < 1 - c₂ * c₂ by grind)
    simp only [h2] at hH
    generalize ecc c₁ * ecc c₁ = a at *
    generalize ecc c₂ * ecc c₂ = b at *
    generalize c₁ * c₁ = x at *
    generalize c₂ * c₂ = y at *
    grind

/-- THEOREM 2, complete, for any set D of inclinations below 90° that contains 0 (for example all i in [0,I]). -/
theorem theorem2_on (hsq : HasSqrt α) {ecc : α → α} (ha : Admissible ecc) {a : α} (hp : 0 < a) (D : α → Prop)
    (D1 : D 1) (DD : ∀ c, D c → 0 < c ∧ c ≤ 1) :
    NoCrossA a ecc D ↔ ∀ c₁ c₂, D c₁ → D c₂ → c₂ < c₁ → ecc c₁ < ecc c₂ ∧ h2 ecc c₁ < h2 ecc c₂ := by
  rw [theorem2 hsq ha hp D D1 DD]
  constructor
  · intro H c₁ c₂ d1 d2 lt
    exact nested_order ha (DD _ d2).1 lt (DD _ d1).2 (H c₁ c₂ d1 d2 lt)
  · intro H c₁ c₂ d1 d2 lt
    exact Or.inl (H c₁ c₂ d1 d2 lt)

/-- THEOREM 2, complete, both directions, no continuity: equal a, all inclinations below 90°, an arbitrary function e(i).
No two orbits with different normals meet iff e(i) and h(i) are both strictly increasing on [0,90°).
(h2 is h²; as h ≥ 0, h increases strictly iff h² does.) -/
theorem theorem2_full (hsq : HasSqrt α) {ecc : α → α} (ha : Admissible ecc) {a : α} (hp : 0 < a) :
    NoCrossA a ecc (fun c => 0 < c ∧ c ≤ 1) ↔ Increasing ecc ∧ Increasing (h2 ecc) := by
  rw [theorem2_on hsq ha hp _ (by grind) (by grind)]
  constructor
  · intro H
    exact ⟨fun c₁ c₂ a b c => (H c₁ c₂ (by grind) (by grind) b).1, fun c₁ c₂ a b c => (H c₁ c₂ (by grind) (by grind) b).2⟩
  · rintro ⟨H, K⟩ c₁ c₂ d1 d2 lt
    exact ⟨H c₁ c₂ d2.1 lt d1.2, K c₁ c₂ d2.1 lt d1.2⟩

/-- what an orbit gives on the ray of a unit vector d: n·d = 0 and r(1 + e·d) = p -/
theorem on_ray {p r : α} {n e d : V α} (hd : dot d d = 1) (hr : 0 < r) (o : OnOrbit p n e (smul r d)) :
    dot n d = 0 ∧ r * (1 + dot e d) = p := by
  obtain ⟨z, r', h0, a1, a2⟩ := o
  have s : dot (smul r d) (smul r d) = r * r := by
    have : dot (smul r d) (smul r d) = r * r * dot d d := by simp only [dot, smul]; grind
    rw [this, hd]; grind
  have : r' = r := eq_of_sq h0 (by grind) (by rw [a1, s])
  subst this
  have z1 : dot n (smul r' d) = r' * dot n d := by simp only [dot, smul]; grind
  have z2 : dot e (smul r' d) = r' * dot e d := by simp only [dot, smul]; grind
  rw [z1] at z; rw [z2] at a2
  exact ⟨cancel (by grind) z, by grind⟩

/-- Two different planes with inclinations below 90° have a common unit vector d. -/
theorem common_line (hsq : HasSqrt α) {n₁ n₂ : V α} (h₁ : dot n₁ n₁ = 1) (h₂ : dot n₂ n₂ = 1)
    (t₁ : 0 < dot n₁ zhat) (t₂ : 0 < dot n₂ zhat) (hne : n₁ ≠ n₂) : ∃ d : V α, dot d d = 1 ∧ dot n₁ d = 0 ∧ dot n₂ d = 0 := by
  have hw : cross n₁ n₂ ≠ zero := by
    intro h; apply hne
    have a := congrArg V.x h; have b := congrArg V.y h; have c := congrArg V.z h
    obtain ⟨x, y, z⟩ := n₁
    obtain ⟨x', y', z'⟩ := n₂
    simp only [cross, zero, dot, zhat] at *
    have t₁ : 0 < z := by grind
    have t₂ : 0 < z' := by grind
    have : z * z = z' * z' := by grind
    have : z = z' := eq_of_sq (by grind) (by grind) this
    subst this
    apply V.ext <;> simp only <;> grind
  obtain ⟨s, hs, hss⟩ := pos_sqrt hsq (dot_pos hw)
  have i1 : 1 / s * s = 1 := div_mul (by grind)
  generalize 1 / s = i at *
  refine ⟨smul i (cross n₁ n₂), ?_, ?_, ?_⟩
  · have : dot (smul i (cross n₁ n₂)) (smul i (cross n₁ n₂)) = i * i * dot (cross n₁ n₂) (cross n₁ n₂) := by
      generalize cross n₁ n₂ = v; simp only [dot, smul]; grind
    rw [this, ← hss]
    have : i * i * (s * s) = (i * s) * (i * s) := by grind
    rw [this, i1]; grind
  · simp only [dot, smul, cross]; grind
  · simp only [dot, smul, cross]; grind

/-- Every orbit with |e| < 1 meets every ray of its plane from the focus. -/
theorem ray_meets {p : α} (hp : 0 < p) {n e d : V α} (he : dot e e < 1) (hd : dot d d = 1) (h : dot n d = 0) :
    ∃ r : α, 0 < r ∧ OnOrbit p n e (smul r d) := by
  have q := cs_lt he (s := 1) (d := d) (by grind) (by grind)
  exact ⟨p / (1 + dot e d), dpos hp q, ray_point hp he h (by grind) (by grind)⟩

theorem neg_unit {d : V α} (hd : dot d d = 1) : dot (smul (-1) d) (smul (-1) d) = 1 := by
  have : dot (smul (-1) d) (smul (-1) d) = dot d d := by clear hd; simp only [dot, smul]; grind
  rw [this, hd]

/-- The distances r at d and q at -d of one orbit are the two roots of one quadratic (the ray z = r sin φ cuts the curve (4)):
for every t, h²(a-t)² + e²(t sin φ)² - a²h²e² = L (t-r)(t-q), L > 0. The left side depends on d only through sin²φ. -/
theorem two_roots {ecc : α → α} (ha : Admissible ecc) {a : α} (hp : 0 < a) {n e d : V α} {r q : α} (hn : dot n n = 1) (ht : 0 < dot n zhat)
    (hc : dot n zhat < 1) (R : Rule ecc n e) (hd : dot d d = 1) (hr : 0 < r) (hq : 0 < q)
    (o : OnOrbit (semi a (ecc (dot n zhat))) n e (smul r d)) (o' : OnOrbit (semi a (ecc (dot n zhat))) n e (smul q (smul (-1) d))) :
    0 < h2 ecc (dot n zhat) + ecc (dot n zhat) * ecc (dot n zhat) * (d.z * d.z) ∧ ∀ t : α,
      h2 ecc (dot n zhat) * ((a - t) * (a - t)) + ecc (dot n zhat) * ecc (dot n zhat) * (t * t * (d.z * d.z))
        - a * a * (h2 ecc (dot n zhat) * (ecc (dot n zhat) * ecc (dot n zhat)))
      = (h2 ecc (dot n zhat) + ecc (dot n zhat) * ecc (dot n zhat) * (d.z * d.z)) * ((t - r) * (t - q)) := by
  have A := ha.2 _ ht (cos_le hn)
  obtain ⟨z, k⟩ := on_ray hd hr o
  obtain ⟨-, k'⟩ := on_ray (d := smul (-1) d) (neg_unit hd) hq o'
  have m : dot e (smul (-1) d) = -dot e d := by simp only [dot, smul]; grind
  rw [m] at k'
  have C := climb_unit hn hd z
  obtain ⟨N, s, hs, hN, hcr, he⟩ := R
  have S := sin_sq hn hN hcr
  have T : dot (cross zhat n) d = s * dot N d := by rw [hcr]; simp only [dot, smul]; grind
  have U : dot e d = ecc (dot n zhat) * dot N d := by rw [he]; simp only [dot, smul]; grind
  have hh := h2_pos ht hc A.1 A.2
  have L0 := mnn (sq0 (ecc (dot n zhat))) (sq0 d.z)
  refine ⟨by grind, ?_⟩
  rw [T, ← S] at C; rw [U] at k k'
  have sp : 0 < s * s := by rw [S]; exact one_sub_sq_pos (by grind) hc
  simp only [semi, h2] at *
  rw [← S]
  generalize ecc (dot n zhat) = E at *
  generalize dot N d = w at *
  generalize d.z = Y at *
  have S0 : s * s ≠ 0 := by grind
  clear hh L0 A m U T he hcr hN o o' z S ht hc hn hd hs sp
  -- L = S (1 - X²), X = E w
  have L : (1 - E * E) * (s * s) + E * E * (Y * Y) = s * s * ((1 + E * w) * (1 - E * w)) := by
    have : Y * Y = s * s - s * w * (s * w) := by grind
    rw [this]; grind
  have P : ((1 + E * w) * (1 - E * w)) * (r * q) = a * (1 - E * E) * (a * (1 - E * E)) := by
    have : ((1 + E * w) * (1 - E * w)) * (r * q) = (r * (1 + E * w)) * (q * (1 + -(E * w))) := by clear k k' L C; grind
    rw [this, k, k']
  have Q : ((1 + E * w) * (1 - E * w)) * (r + q) = 2 * (a * (1 - E * E)) := by
    have : ((1 + E * w) * (1 - E * w)) * (r + q) = (r * (1 + E * w)) * (1 - E * w) + (q * (1 + -(E * w))) * (1 + E * w) := by clear k k' L C P; grind
    rw [this, k, k']; clear k k' L C P; grind
  intro t
  have R1 : ((1 - E * E) * (s * s) + E * E * (Y * Y)) * ((t - r) * (t - q))
      = ((1 - E * E) * (s * s) + E * E * (Y * Y)) * (t * t) - s * s * (((1 + E * w) * (1 - E * w)) * (r + q)) * t
        + s * s * (((1 + E * w) * (1 - E * w)) * (r * q)) := by rw [L]; grind
  rw [R1, P, Q]; clear R1 P Q L k k' C S0; grind

/-- a common point of the smaller curve lies strictly inside the larger one -/
theorem inside {A₁ A₂ B₁ B₂ x y k : α} (hk : 0 < k) (hA₁ : 0 < A₁) (hA : A₁ < A₂) (hB₁ : 0 < B₁) (hB : B₁ < B₂)
    (hx : 0 ≤ x) (hy : 0 ≤ y) (h₁ : B₁ * x + A₁ * y = k * (B₁ * A₁)) : B₂ * x + A₂ * y - k * (B₂ * A₂) < 0 := by
  rcases (show B₂ * x + A₂ * y - k * (B₂ * A₂) < 0 ∨ 0 ≤ B₂ * x + A₂ * y - k * (B₂ * A₂) by grind) with h | h
  · exact h
  · exfalso
    have AB := mpos hA₁ hB₁
    have p := mnn (show 0 ≤ A₁ * B₁ by grind) h
    have key : A₁ * B₁ * (B₂ * x + A₂ * y - k * (B₂ * A₂))
        = -(x * (B₁ * B₂ * (A₂ - A₁)) + y * (A₁ * A₂ * (B₂ - B₁))) + A₂ * B₂ * (B₁ * x + A₁ * y - k * (B₁ * A₁)) := by grind
    have z : B₁ * x + A₁ * y - k * (B₁ * A₁) = 0 := by grind
    rw [z] at key
    have p1 := mpos (mpos hB₁ (show 0 < B₂ by grind)) (show 0 < A₂ - A₁ by grind)
    have p2 := mpos (mpos hA₁ (show 0 < A₂ by grind)) (show 0 < B₂ - B₁ by grind)
    have q1 := mnn hx (show 0 ≤ B₁ * B₂ * (A₂ - A₁) by grind)
    have q2 := mnn hy (show 0 ≤ A₁ * A₂ * (B₂ - B₁) by grind)
    have x0 : (B₁ * B₂ * (A₂ - A₁)) * x = 0 := by grind
    have y0 : (A₁ * A₂ * (B₂ - B₁)) * y = 0 := by grind
    have x0 := cancel (by grind) x0
    have y0 := cancel (by grind) y0
    subst x0 y0
    have := mpos hk AB; grind

theorem between {L t r q : α} (hL : 0 < L) (h : L * ((t - r) * (t - q)) < 0) : (r < t ∧ t < q) ∨ (q < t ∧ t < r) := by
  rcases (show (r < t ∧ t < q) ∨ (q < t ∧ t < r) ∨ (0 ≤ t - r ∧ 0 ≤ t - q) ∨ (0 ≤ r - t ∧ 0 ≤ q - t) by grind) with k | k | k | k
  · exact Or.inl k
  · exact Or.inr k
  · have := mnn (show 0 ≤ L by grind) (mnn k.1 k.2); grind
  · have := mnn (show 0 ≤ L by grind) (mnn k.1 k.2); grind

/-- different inclinations: both distances of the inner orbit 1 lie strictly between those of the outer orbit 2 -/
theorem reversal_nested {ecc : α → α} (ha : Admissible ecc) {a : α} (hp : 0 < a) {n₁ n₂ e₁ e₂ d : V α} {r₁ r₂ q₁ q₂ : α}
    (u₁ : dot n₁ n₁ = 1) (u₂ : dot n₂ n₂ = 1) (t₁ : 0 < dot n₁ zhat) (t₂ : 0 < dot n₂ zhat)
    (R₁ : Rule ecc n₁ e₁) (R₂ : Rule ecc n₂ e₂) (lt : dot n₂ zhat < dot n₁ zhat)
    (lE : ecc (dot n₁ zhat) < ecc (dot n₂ zhat)) (lH : h2 ecc (dot n₁ zhat) < h2 ecc (dot n₂ zhat))
    (z₁ : dot n₁ zhat < 1 → 0 < ecc (dot n₁ zhat))
    (hd : dot d d = 1) (h₁ : 0 < r₁) (h₂ : 0 < r₂) (g₁ : 0 < q₁) (g₂ : 0 < q₂)
    (o₁ : OnOrbit (semi a (ecc (dot n₁ zhat))) n₁ e₁ (smul r₁ d)) (o₂ : OnOrbit (semi a (ecc (dot n₂ zhat))) n₂ e₂ (smul r₂ d))
    (v₁ : OnOrbit (semi a (ecc (dot n₁ zhat))) n₁ e₁ (smul q₁ (smul (-1) d)))
    (v₂ : OnOrbit (semi a (ecc (dot n₂ zhat))) n₂ e₂ (smul q₂ (smul (-1) d))) :
    (r₂ < r₁ ∧ q₁ < q₂ ∧ r₂ < q₁ ∧ r₁ < q₂) ∨ (r₁ < r₂ ∧ q₂ < q₁ ∧ q₁ < r₂ ∧ q₂ < r₁) := by
  have A1 := ha.2 _ t₁ (cos_le u₁)
  have A2 := ha.2 _ t₂ (cos_le u₂)
  have k : 0 < a * a := mpos hp hp
  have c2 : dot n₂ zhat < 1 := by have := cos_le u₁; grind
  obtain ⟨L2, F2⟩ := two_roots ha hp u₂ t₂ c2 R₂ hd h₂ g₂ o₂ v₂
  have H2 := h2_pos t₂ c2 A2.1 A2.2
  have E2 : 0 < ecc (dot n₂ zhat) := by grind
  have neg : ∀ t : α, (t = r₁ ∨ t = q₁) →
      h2 ecc (dot n₂ zhat) * ((a - t) * (a - t)) + ecc (dot n₂ zhat) * ecc (dot n₂ zhat) * (t * t * (d.z * d.z))
        - a * a * (h2 ecc (dot n₂ zhat) * (ecc (dot n₂ zhat) * ecc (dot n₂ zhat))) < 0 := by
    intro t ht
    rcases (show dot n₁ zhat = 1 ∨ dot n₁ zhat < 1 by have := cos_le u₁; grind) with h | h
    · obtain ⟨z, w⟩ := on_ray hd h₁ o₁
      obtain ⟨-, w'⟩ := on_ray (d := smul (-1) d) (neg_unit hd) g₁ v₁
      have z0 : d.z = 0 := by rw [eq_zhat u₁ h] at z; simp only [dot, zhat] at z; grind
      obtain ⟨N, s, _, _, _, he⟩ := R₁
      rw [h, ha.1] at he w w'
      have e0 : ∀ v : V α, dot e₁ v = 0 := by intro v; rw [he]; simp only [dot, smul]; grind
      rw [e0] at w w'
      have ta : t = a := by simp only [semi] at w w'; grind
      have := mpos k (mpos H2 (mpos E2 E2))
      rw [ta, z0]; grind
    · obtain ⟨-, F1⟩ := two_roots ha hp u₁ t₁ h R₁ hd h₁ g₁ o₁ v₁
      have f := F1 t
      have e1 := z₁ h
      have z : (t - r₁) * (t - q₁) = 0 := by rcases ht with h | h <;> rw [h] <;> grind
      rw [z] at f
      exact inside k (mpos e1 e1) (sq_lt A1.1 lE) (h2_pos t₁ h A1.1 A1.2) lH (sq0 (a - t)) (mnn (sq0 t) (sq0 d.z)) (by grind)
  have b1 := neg r₁ (Or.inl rfl)
  have b2 := neg q₁ (Or.inr rfl)
  rw [F2] at b1 b2
  have := between L2 b1
  have := between L2 b2
  grind

/-- equal inclination, different normals: the two orbits have the same two distances, in exchanged order -/
theorem reversal_same {ecc : α → α} {p : α} {n₁ n₂ e₁ e₂ d : V α} {r₁ r₂ q₁ q₂ : α}
    (u₁ : dot n₁ n₁ = 1) (u₂ : dot n₂ n₂ = 1) (t₁ : 0 < dot n₁ zhat) (h : dot n₁ zhat = dot n₂ zhat) (hne : n₁ ≠ n₂)
    (z : dot n₁ zhat < 1 → 0 < ecc (dot n₁ zhat)) (R₁ : Rule ecc n₁ e₁) (R₂ : Rule ecc n₂ e₂)
    (hd : dot d d = 1) (h₁ : 0 < r₁) (h₂ : 0 < r₂) (g₁ : 0 < q₁) (g₂ : 0 < q₂)
    (o₁ : OnOrbit p n₁ e₁ (smul r₁ d)) (o₂ : OnOrbit p n₂ e₂ (smul r₂ d))
    (v₁ : OnOrbit p n₁ e₁ (smul q₁ (smul (-1) d))) (v₂ : OnOrbit p n₂ e₂ (smul q₂ (smul (-1) d))) :
    r₁ = q₂ ∧ r₂ = q₁ ∧ r₁ ≠ r₂ := by
  have c1 : dot n₁ zhat < 1 := by
    rcases (show dot n₁ zhat = 1 ∨ dot n₁ zhat < 1 by have := cos_le u₁; grind) with h' | h'
    · exact absurd (by rw [eq_zhat u₁ h', eq_zhat u₂ (by grind)]) hne
    · exact h'
  have E := z c1
  have hd' : dot (smul (-1) d) (smul (-1) d) = 1 := neg_unit hd
  obtain ⟨z1, k1⟩ := on_ray hd h₁ o₁
  obtain ⟨z2, k2⟩ := on_ray hd h₂ o₂
  obtain ⟨-, l1⟩ := on_ray hd' g₁ v₁
  obtain ⟨-, l2⟩ := on_ray hd' g₂ v₂
  have m : ∀ e : V α, dot e (smul (-1) d) = -dot e d := by intro e; simp only [dot, smul]; grind
  rw [m] at l1 l2
  have C1 := climb_unit u₁ hd z1
  have C2 := climb_unit u₂ hd z2
  have nt : dot (cross zhat n₁) d ≠ dot (cross zhat n₂) d := by
    intro q
    exact hne (one_orbit (F := 1) (x := d) (by grind) u₁ u₂ t₁ (by grind) (dot_zero_ne (by grind)) z1 z2 (by rw [q]))
  have op : dot (cross zhat n₁) d = - dot (cross zhat n₂) d := by
    have : (dot (cross zhat n₁) d - dot (cross zhat n₂) d) * (dot (cross zhat n₁) d + dot (cross zhat n₂) d) = 0 := by grind
    have := cancel (by grind) this; grind
  obtain ⟨N, s, hs, hN, hc, he⟩ := R₁
  obtain ⟨N', s', hs', hN', hc', he'⟩ := R₂
  have S := sin_sq u₁ hN hc
  have S' := sin_sq u₂ hN' hc'
  have : s' = s := eq_of_sq hs' hs (by grind)
  subst this
  have T : dot (cross zhat n₁) d = s' * dot N d := by rw [hc]; simp only [dot, smul]; grind
  have T' : dot (cross zhat n₂) d = s' * dot N' d := by rw [hc']; simp only [dot, smul]; grind
  have s0 : s' ≠ 0 := ne_of_sq (by rw [S]; exact one_sub_sq_pos (by grind) c1)
  have U : dot e₁ d = ecc (dot n₁ zhat) * dot N d := by rw [he]; simp only [dot, smul]; grind
  have U' : dot e₂ d = ecc (dot n₁ zhat) * dot N' d := by rw [he', h]; simp only [dot, smul]; grind
  have NN : dot N d = - dot N' d := by
    have : s' * (dot N d + dot N' d) = 0 := by rw [T, T'] at op; grind
    have := cancel s0 this; grind
  have ne : dot N d ≠ dot N' d := by intro q; apply nt; rw [T, T', q]
  have X : dot e₁ d = - dot e₂ d := by rw [U, U', NN]; grind
  have X0 : dot e₁ d ≠ dot e₂ d := by
    intro q; rw [U, U'] at q
    have : ecc (dot n₁ zhat) * (dot N d - dot N' d) = 0 := by grind
    have := cancel (by grind) this; grind
  rw [X] at k1 l1 X0
  generalize dot e₂ d = x at *
  clear U U' he he' T T' S S' C1 C2 op nt NN ne o₁ o₂ v₁ v₂ hc hc'
  have f : 1 + -x ≠ 0 := by
    intro q; rw [q] at k1; have : p = 0 := by grind
    have : 1 + x = 0 := by
      have : r₂ * (1 + x) = 0 := by grind
      exact cancel (by grind) this
    grind
  have g : 1 + x ≠ 0 := by
    intro q; rw [q] at k2; have : p = 0 := by grind
    have : r₁ * (1 + -x) = 0 := by grind
    exact f (cancel (by grind) this)
  have a1 : (1 + -x) * (r₁ - q₂) = 0 := by grind
  have a2 : (1 + x) * (r₂ - q₁) = 0 := by grind
  have b1 := cancel f a1
  have b2 := cancel g a2
  refine ⟨by grind, by grind, ?_⟩
  intro q
  have : r₁ * (2 * x) = 0 := by rw [← q] at k2; grind
  have := cancel (by grind) this
  grind

/-- THEOREM 4, equal period, no continuity. If no two orbits of the family meet (inclinations in D), then for any two orbits with different normals,
on the common line of the planes the order of the distances at d is the reverse of the order at -d. r₁,r₂ are the distances at d, q₁,q₂ at -d.
That this order reversal means "linked once" (linking number ±1) is the criterion of the paper and is not formalised. -/
theorem theorem4_equal_a (hsq : HasSqrt α) {ecc : α → α} (ha : Admissible ecc) {a : α} (hp : 0 < a) (D : α → Prop)
    (D1 : D 1) (DD : ∀ c, D c → 0 < c ∧ c ≤ 1) (H : NoCrossA a ecc D) {n₁ n₂ e₁ e₂ d : V α} {r₁ r₂ q₁ q₂ : α}
    (u₁ : dot n₁ n₁ = 1) (u₂ : dot n₂ n₂ = 1) (d₁ : D (dot n₁ zhat)) (d₂ : D (dot n₂ zhat))
    (R₁ : Rule ecc n₁ e₁) (R₂ : Rule ecc n₂ e₂) (hne : n₁ ≠ n₂)
    (hd : dot d d = 1) (h₁ : 0 < r₁) (h₂ : 0 < r₂) (g₁ : 0 < q₁) (g₂ : 0 < q₂)
    (o₁ : OnOrbit (semi a (ecc (dot n₁ zhat))) n₁ e₁ (smul r₁ d)) (o₂ : OnOrbit (semi a (ecc (dot n₂ zhat))) n₂ e₂ (smul r₂ d))
    (v₁ : OnOrbit (semi a (ecc (dot n₁ zhat))) n₁ e₁ (smul q₁ (smul (-1) d)))
    (v₂ : OnOrbit (semi a (ecc (dot n₂ zhat))) n₂ e₂ (smul q₂ (smul (-1) d))) :
    (r₁ < r₂ ∧ q₂ < q₁) ∨ (r₂ < r₁ ∧ q₁ < q₂) := by
  have M := (theorem2_on hsq ha hp D D1 DD).1 H
  have Z : ∀ c, D c → c < 1 → 0 < ecc c := by
    intro c hc h; have := (M 1 c D1 hc h).1; rw [ha.1] at this; exact this
  have B1 := DD _ d₁
  have B2 := DD _ d₂
  rcases (show dot n₂ zhat < dot n₁ zhat ∨ dot n₁ zhat < dot n₂ zhat ∨ dot n₁ zhat = dot n₂ zhat by grind) with h | h | h
  · have m := M _ _ d₁ d₂ h
    have := reversal_nested ha hp u₁ u₂ B1.1 B2.1 R₁ R₂ h m.1 m.2 (Z _ d₁) hd h₁ h₂ g₁ g₂ o₁ o₂ v₁ v₂
    grind
  · have m := M _ _ d₂ d₁ h
    have := reversal_nested ha hp u₂ u₁ B2.1 B1.1 R₂ R₁ h m.1 m.2 (Z _ d₂) hd h₂ h₁ g₂ g₁ o₂ o₁ v₂ v₁
    grind
  · rw [← h] at o₂ v₂
    have := reversal_same u₁ u₂ B1.1 h hne (Z _ d₁) R₁ R₂ hd h₁ h₂ g₁ g₂ o₁ o₂ v₁ v₂
    grind

/-- THEOREM 4, equal p, no continuity: the same statement (this case is Lemma 5 for the family). -/
theorem theorem4_equal_p {ecc : α → α} (ha : Admissible ecc) {p : α} (hp : 0 < p) (hi : Increasing ecc)
    {n₁ n₂ e₁ e₂ d : V α} {r₁ r₂ q₁ q₂ : α}
    (u₁ : dot n₁ n₁ = 1) (u₂ : dot n₂ n₂ = 1) (t₁ : 0 < dot n₁ zhat) (t₂ : 0 < dot n₂ zhat)
    (R₁ : Rule ecc n₁ e₁) (R₂ : Rule ecc n₂ e₂) (hne : n₁ ≠ n₂)
    (hd : dot d d = 1) (h₁ : 0 < r₁) (h₂ : 0 < r₂) (g₁ : 0 < q₁) (g₂ : 0 < q₂)
    (o₁ : OnOrbit p n₁ e₁ (smul r₁ d)) (o₂ : OnOrbit p n₂ e₂ (smul r₂ d))
    (v₁ : OnOrbit p n₁ e₁ (smul q₁ (smul (-1) d))) (v₂ : OnOrbit p n₂ e₂ (smul q₂ (smul (-1) d))) :
    (r₁ < r₂ ∧ q₂ < q₁) ∨ (r₂ < r₁ ∧ q₁ < q₂) :=
  linked hp hd h₁ h₂ g₁ g₂ o₁ o₂ v₁ v₂ (thm1a_if ha.1 hi hp u₁ u₂ t₁ t₂ R₁ R₂ hne)

/-- The hypotheses of the two Theorems 4 can always be met: two members with different normals have a common line, and both cross both of its rays.
p₁, p₂ > 0 are any semi-latera recta. -/
theorem theorem4_points (hsq : HasSqrt α) {ecc : α → α} (ha : Admissible ecc) {p₁ p₂ : α} (hp₁ : 0 < p₁) (hp₂ : 0 < p₂) {n₁ n₂ e₁ e₂ : V α}
    (u₁ : dot n₁ n₁ = 1) (u₂ : dot n₂ n₂ = 1) (t₁ : 0 < dot n₁ zhat) (t₂ : 0 < dot n₂ zhat)
    (R₁ : Rule ecc n₁ e₁) (R₂ : Rule ecc n₂ e₂) (hne : n₁ ≠ n₂) :
    ∃ (d : V α) (r₁ r₂ q₁ q₂ : α), dot d d = 1 ∧ 0 < r₁ ∧ 0 < r₂ ∧ 0 < q₁ ∧ 0 < q₂ ∧ OnOrbit p₁ n₁ e₁ (smul r₁ d) ∧ OnOrbit p₂ n₂ e₂ (smul r₂ d) ∧
      OnOrbit p₁ n₁ e₁ (smul q₁ (smul (-1) d)) ∧ OnOrbit p₂ n₂ e₂ (smul q₂ (smul (-1) d)) := by
  obtain ⟨d, hd, z1, z2⟩ := common_line hsq u₁ u₂ t₁ t₂ hne
  have A1 := ha.2 _ t₁ (cos_le u₁)
  have A2 := ha.2 _ t₂ (cos_le u₂)
  have E1 : dot e₁ e₁ < 1 := by rw [unit_e R₁]; exact sq1 A1.1 A1.2
  have E2 : dot e₂ e₂ < 1 := by rw [unit_e R₂]; exact sq1 A2.1 A2.2
  have hd' : dot (smul (-1) d) (smul (-1) d) = 1 := neg_unit hd
  have m : ∀ e : V α, dot e d = 0 → dot e (smul (-1) d) = 0 := by intro e h; simp only [dot, smul] at *; grind
  obtain ⟨r₁, a1, a2⟩ := ray_meets hp₁ E1 hd z1
  obtain ⟨r₂, b1, b2⟩ := ray_meets hp₂ E2 hd z2
  obtain ⟨q₁, c1, c2⟩ := ray_meets hp₁ E1 hd' (m _ z1)
  obtain ⟨q₂, d1, d2⟩ := ray_meets hp₂ E2 hd' (m _ z2)
  exact ⟨d, r₁, r₂, q₁, q₂, hd, a1, b1, c1, d1, a2, b2, c2, d2⟩

/-! ## 11. Theorem 9, lower bound: the twisted bundle of lines -/

/-- Direction z + b z×x of the line through the point x of the plane ⊥ z. -/
def bundleN (b : α) (x : V α) : V α := add zhat (smul b (cross zhat x))

/-- x is the foot of its line (so e = x in the dictionary) and tan i = b|x|. -/
theorem bundle_foot (b : α) {x : V α} (hx : x.z = 0) : dot x (bundleN b x) = 0 ∧ (bundleN b x).z = 1 ∧
    (bundleN b x).x * (bundleN b x).x + (bundleN b x).y * (bundleN b x).y = (b * b) * dot x x := by
  refine ⟨?_, ?_, ?_⟩ <;> simp only [bundleN, dot, add, smul, cross, zhat] <;> grind

/-- THEOREM 9, all pairs have the same sign: v·(n₁×n₂) = b|v|² with v = x₁-x₂. For b > 0 it is positive for every pair x₁ ≠ x₂. -/
theorem bundle_sign (b : α) {x₁ x₂ : V α} (h₁ : x₁.z = 0) (h₂ : x₂.z = 0) :
    dot (sub x₁ x₂) (cross (bundleN b x₁) (bundleN b x₂)) = b * dot (sub x₁ x₂) (sub x₁ x₂) := by
  simp only [bundleN, dot, add, sub, smul, cross, zhat]; grind

theorem bundle_normal (b : α) {x₁ x₂ : V α} (h₁ : x₁.z = 0) (h₂ : x₂.z = 0) :
    dot (cross (bundleN b x₁) (bundleN b x₂)) (cross (bundleN b x₁) (bundleN b x₂)) =
      (b * b) * (dot (sub x₁ x₂) (sub x₁ x₂) + b * b * dot (cross x₁ (sub x₁ x₂)) (cross x₁ (sub x₁ x₂))) := by
  simp only [bundleN, dot, add, sub, smul, cross, zhat]; grind

/-- THEOREM 9, distance: with v = x₁-x₂ ≠ 0 and M = |v|² + b²|x₁×v|² > 0, any two points P, Q of the two lines have |v|⁴ ≤ M |P-Q|²,
with equality for one pair. So the squared distance of the lines is |v|⁴/(|v|² + b²|x₁×v|²). -/
theorem bundle_distance {b : α} (hb : b ≠ 0) {x₁ x₂ : V α} (h₁ : x₁.z = 0) (h₂ : x₂.z = 0) (hne : x₁ ≠ x₂) :
    let v := sub x₁ x₂
    let M := dot v v + b * b * dot (cross x₁ v) (cross x₁ v)
    let PQ : α → α → V α := fun s t => sub (add x₁ (smul s (bundleN b x₁))) (add x₂ (smul t (bundleN b x₂)))
    0 < M ∧ (∀ s t, dot v v * dot v v / M ≤ dot (PQ s t) (PQ s t)) ∧ ∃ s t, dot (PQ s t) (PQ s t) = dot v v * dot v v / M := by
  intro v M PQ
  have v0 : v ≠ zero := by
    intro h; apply hne
    have a := congrArg V.x h; have b := congrArg V.y h; have c := congrArg V.z h
    simp only [v, sub, zero] at a b c
    apply V.ext <;> grind
  have vp := dot_pos v0
  have bb := sqpos hb
  have M0 : 0 < M := by
    have := mnn (show 0 ≤ b * b by grind) (dot_nonneg (cross x₁ v)); grind
  have N := bundle_normal b h₁ h₂
  have S := bundle_sign b h₁ h₂
  have bM := mpos bb M0
  have w0 : cross (bundleN b x₁) (bundleN b x₂) ≠ zero := by
    apply dot_zero_ne; rw [N]; grind
  obtain ⟨D1, s, t, D2⟩ := lines_distance (e₁ := x₁) (e₂ := x₂) w0
  have key : ∀ y : α, b * dot v v * (b * dot v v) - b * b * M * y = (b * b * M) * (dot v v * dot v v / M - y) := by
    intro y
    have := div_mul (a := dot v v * dot v v) (b := M) (by grind)
    generalize dot v v * dot v v / M = q at *; grind
  have le : ∀ s t, dot v v * dot v v / M ≤ dot (PQ s t) (PQ s t) := by
    intro s t
    have d := D1 s t
    rw [N, S] at d
    have k := key (dot (PQ s t) (PQ s t))
    have d' : b * dot v v * (b * dot v v) - b * b * M * dot (PQ s t) (PQ s t) ≤ 0 := by
      have : b * dot v v * (b * dot v v) ≤ b * b * M * dot (PQ s t) (PQ s t) := d
      grind
    rw [k] at d'
    generalize dot v v * dot v v / M - dot (PQ s t) (PQ s t) = y at *
    rcases (show dot v v * dot v v / M ≤ dot (PQ s t) (PQ s t) ∨ 0 < dot v v * dot v v / M - dot (PQ s t) (PQ s t) by grind) with g | g
    · exact g
    · have := mpos bM g; grind
  refine ⟨M0, le, s, t, ?_⟩
  rw [N, S] at D2
  have D2' : b * dot v v * (b * dot v v) = b * b * M * dot (PQ s t) (PQ s t) := D2
  have k := key (dot (PQ s t) (PQ s t))
  have : (b * b * M) * (dot v v * dot v v / M - dot (PQ s t) (PQ s t)) = 0 := by grind
  have := cancel (by grind) this
  grind

/-- THEOREM 9, the bound used there: for |x₁| ≤ ε any two points of the lines have |P-Q|² (1 + b²ε²) ≥ |x₁-x₂|²,
that is distance ≥ |x₁-x₂| cos I with tan I = bε. -/
theorem bundle_lower {b ε : α} (hb : b ≠ 0) {x₁ x₂ : V α} (h₁ : x₁.z = 0) (h₂ : x₂.z = 0) (hne : x₁ ≠ x₂) (hx : dot x₁ x₁ ≤ ε * ε) (s t : α) :
    dot (sub x₁ x₂) (sub x₁ x₂) ≤ (1 + b * b * (ε * ε)) *
      dot (sub (add x₁ (smul s (bundleN b x₁))) (add x₂ (smul t (bundleN b x₂)))) (sub (add x₁ (smul s (bundleN b x₁))) (add x₂ (smul t (bundleN b x₂)))) := by
  obtain ⟨M0, le, -⟩ := bundle_distance hb h₁ h₂ hne
  have d := le s t
  have v0 : sub x₁ x₂ ≠ zero := by
    intro h; apply hne
    have a := congrArg V.x h; have b := congrArg V.y h; have c := congrArg V.z h
    simp only [sub, zero] at a b c
    apply V.ext <;> grind
  have vp := dot_pos v0
  have c : dot (cross x₁ (sub x₁ x₂)) (cross x₁ (sub x₁ x₂)) + dot x₁ (sub x₁ x₂) * dot x₁ (sub x₁ x₂) = dot x₁ x₁ * dot (sub x₁ x₂) (sub x₁ x₂) := by
    generalize sub x₁ x₂ = v; simp only [dot, cross]; grind
  have c' := sq0 (dot x₁ (sub x₁ x₂))
  have p0 := dot_nonneg (sub (add x₁ (smul s (bundleN b x₁))) (add x₂ (smul t (bundleN b x₂))))
  simp only at M0 d
  generalize dot (sub (add x₁ (smul s (bundleN b x₁))) (add x₂ (smul t (bundleN b x₂)))) (sub (add x₁ (smul s (bundleN b x₁))) (add x₂ (smul t (bundleN b x₂)))) = P at *
  generalize dot (cross x₁ (sub x₁ x₂)) (cross x₁ (sub x₁ x₂)) = C at *
  generalize dot x₁ (sub x₁ x₂) * dot x₁ (sub x₁ x₂) = G at *
  generalize dot (sub x₁ x₂) (sub x₁ x₂) = v at *
  generalize dot x₁ x₁ = X at *
  clear le v0 hne h₁ h₂
  have q : v * v / (v + b * b * C) * (v + b * b * C) = v * v := div_mul (by grind)
  generalize v * v / (v + b * b * C) = y at *
  have m := mnn (show 0 ≤ v + b * b * C by grind) (show 0 ≤ P - y by grind)
  have k : v * v ≤ (v + b * b * C) * P := by grind
  have k1 := mnn (show 0 ≤ v by grind) (show 0 ≤ ε * ε - X by grind)
  have k2 := mnn (sq0 b) (show 0 ≤ ε * ε * v - C by grind)
  have k3 := mnn k2 p0
  have k4 : 0 ≤ v * ((1 + b * b * (ε * ε)) * P - v) := by grind
  generalize (1 + b * b * (ε * ε)) * P = W at *
  rcases (show v ≤ W ∨ 0 < v - W by grind) with g | g
  · exact g
  · have := mpos vp g; grind

/-! ## 12. Theorem 8, formula (10) as printed -/

/-- THEOREM 8, FORMULA (10) on the ray of n₁×n₂, with sign. s = sin θ, T = (1-cos θ)/sin θ = tan(θ/2), ε = F S, κ = √2. -/
theorem formula_gapa (hsq : HasSqrt α) {a F S κ r₁ r₂ s T : α} {n₁ n₂ d : V α} (ha : 0 < a) (hF : 0 < F)
    (hS : 0 ≤ S) (hκ : 0 ≤ κ) (hκ2 : κ * κ = 2) (hε : κ * (F * S) < 1) (h₁ : dot n₁ n₁ = 1) (h₂ : dot n₂ n₂ = 1)
    (t₁ : 0 < dot n₁ zhat) (t₂ : 0 < dot n₂ zhat)
    (s₁ : 1 - dot n₁ zhat * dot n₁ zhat ≤ S * S) (s₂ : 1 - dot n₂ zhat * dot n₂ zhat ≤ S * S)
    (hd : dot d d = 1) (hs : 0 < s) (hdn : cross n₁ n₂ = smul s d) (hT : s * T = 1 - dot n₁ n₂) (q₁ : 0 < r₁) (q₂ : 0 < r₂)
    (o₁ : OnOrbit (pA a F n₁) n₁ (eF F n₁) (smul r₁ d)) (o₂ : OnOrbit (pA a F n₂) n₂ (eF F n₂) (smul r₂ d)) :
    F * (dot n₁ zhat + dot n₂ zhat) * T * ((1 - F * S) * (1 - κ * (F * S))) ≤ a / r₂ - a / r₁ := by
  have eS := mnn (show 0 ≤ F by grind) hS
  have k1 : 1 ≤ κ := by
    rcases (show 1 ≤ κ ∨ κ < 1 by grind) with q | q
    · exact q
    · have := sq1 hκ q; grind
  have ε1 : F * S < 1 := by have := mnn (show 0 ≤ κ - 1 by grind) eS; grind
  have εε := sq1 eS ε1
  have Qb : ∀ n : V α, dot n n = 1 → 0 < dot n zhat → 1 - dot n zhat * dot n zhat ≤ S * S →
      0 < 1 - F * F * (1 - dot n zhat * dot n zhat) ∧ 1 - F * F * (1 - dot n zhat * dot n zhat) ≤ 1 := by
    intro n u t h
    have x := mnn (sq0 F) (show 0 ≤ S * S - (1 - dot n zhat * dot n zhat) by grind)
    have y := mnn (sq0 F) (show 0 ≤ 1 - dot n zhat * dot n zhat by have := le_one_sq t (cos_le u); grind)
    constructor <;> grind
  have Q1 := Qb n₁ h₁ t₁ s₁
  have Q2 := Qb n₂ h₂ t₂ s₂
  have G := gap_equal_period h₁ h₂ hd hs hdn hT (mpos ha Q1.1) (mpos ha Q2.1) q₁ q₂ o₁ o₂
  have c1 := climb_unit h₁ hd (on_ray hd q₁ o₁).1
  have c2 := climb_unit h₂ hd (on_ray hd q₂ o₂).1
  have B := bracket hsq (w₁ := dot (cross zhat n₁) d) (w₂ := dot (cross zhat n₂) d) (Y := d.z) hF hS hκ hκ2 (by grind) (by grind) (by grind)
  have T0 : 0 ≤ T := by
    have e : dot (sub n₁ n₂) (sub n₁ n₂) = 2 * (1 - dot n₁ n₂) := by
      have : dot (sub n₁ n₂) (sub n₁ n₂) = dot n₁ n₁ + dot n₂ n₂ - 2 * dot n₁ n₂ := by simp only [dot, sub]; grind
      rw [this, h₁, h₂]; grind
    have := dot_nonneg (sub n₁ n₂)
    rcases (show 0 ≤ T ∨ 0 < -T by grind) with g | g
    · exact g
    · have := mpos hs g; grind
  have J0 : 0 ≤ F * (dot n₁ zhat + dot n₂ zhat) * T := mnn (by have := mpos hF (show 0 < dot n₁ zhat + dot n₂ zhat by grind); grind) T0
  have b0 := mpos (show 0 < 1 - F * S by grind) (show 0 < 1 - κ * (F * S) by grind)
  generalize F * (dot n₁ zhat + dot n₂ zhat) * T = J at *
  generalize (1 - F * S) * (1 - κ * (F * S)) = β at *
  generalize (1 + F * dot (cross zhat n₁) d) * (1 + F * dot (cross zhat n₂) d) - F * F * (d.z * d.z) = Br at *
  generalize 1 - F * F * (1 - dot n₁ zhat * dot n₁ zhat) = u at *
  generalize 1 - F * F * (1 - dot n₂ zhat * dot n₂ zhat) = v at *
  generalize a / r₂ = x at *
  generalize a / r₁ = y at *
  have uv := mpos Q1.1 Q2.1
  have uv1 : u * v ≤ 1 := by have := mnn (show 0 ≤ 1 - u by grind) (show 0 ≤ v by grind); grind
  have k := mnn J0 (show 0 ≤ Br - β by grind)
  have Jb := mnn J0 (show 0 ≤ β by grind)
  have e : (x - y) * (u * v) = J * Br := by grind
  generalize u * v = m at *
  have xy : 0 ≤ x - y := by
    rcases (show 0 ≤ x - y ∨ 0 < -(x - y) by grind) with g | g
    · exact g
    · have := mpos g uv; grind
  have := mnn xy (show 0 ≤ 1 - m by grind)
  grind

/-- THEOREM 8, FORMULA (10) on both sides: r₁,r₂ on the ray of n₁×n₂, q₁,q₂ on the opposite ray. The signs differ, so the order reverses (linked). -/
theorem formula_gapa_both (hsq : HasSqrt α) {a F S κ r₁ r₂ q₁ q₂ s T : α} {n₁ n₂ d : V α} (ha : 0 < a) (hF : 0 < F)
    (hS : 0 ≤ S) (hκ : 0 ≤ κ) (hκ2 : κ * κ = 2) (hε : κ * (F * S) < 1) (h₁ : dot n₁ n₁ = 1) (h₂ : dot n₂ n₂ = 1)
    (t₁ : 0 < dot n₁ zhat) (t₂ : 0 < dot n₂ zhat)
    (s₁ : 1 - dot n₁ zhat * dot n₁ zhat ≤ S * S) (s₂ : 1 - dot n₂ zhat * dot n₂ zhat ≤ S * S)
    (hd : dot d d = 1) (hs : 0 < s) (hdn : cross n₁ n₂ = smul s d) (hT : s * T = 1 - dot n₁ n₂)
    (k₁ : 0 < r₁) (k₂ : 0 < r₂) (g₁ : 0 < q₁) (g₂ : 0 < q₂)
    (o₁ : OnOrbit (pA a F n₁) n₁ (eF F n₁) (smul r₁ d)) (o₂ : OnOrbit (pA a F n₂) n₂ (eF F n₂) (smul r₂ d))
    (v₁ : OnOrbit (pA a F n₁) n₁ (eF F n₁) (smul q₁ (smul (-1) d))) (v₂ : OnOrbit (pA a F n₂) n₂ (eF F n₂) (smul q₂ (smul (-1) d))) :
    F * (dot n₁ zhat + dot n₂ zhat) * T * ((1 - F * S) * (1 - κ * (F * S))) ≤ a / r₂ - a / r₁ ∧
    F * (dot n₁ zhat + dot n₂ zhat) * T * ((1 - F * S) * (1 - κ * (F * S))) ≤ a / q₁ - a / q₂ := by
  refine ⟨formula_gapa hsq ha hF hS hκ hκ2 hε h₁ h₂ t₁ t₂ s₁ s₂ hd hs hdn hT k₁ k₂ o₁ o₂, ?_⟩
  have e : cross n₂ n₁ = smul s (smul (-1) d) := by
    have a := congrArg V.x hdn; have b := congrArg V.y hdn; have c := congrArg V.z hdn
    simp only [cross, smul] at a b c
    apply V.ext <;> simp only [cross, smul] <;> grind
  have m : dot n₂ n₁ = dot n₁ n₂ := by simp only [dot]; grind
  have := formula_gapa hsq ha hF hS hκ hκ2 hε h₂ h₁ t₂ t₁ s₂ s₁ (neg_unit hd) hs e (by rw [m]; exact hT) g₂ g₁ v₂ v₁
  rw [show dot n₁ zhat + dot n₂ zhat = dot n₂ zhat + dot n₁ zhat by grind]; exact this

/-! ## Sanity check: the assumptions on α can be met (here by the rational numbers of Lean core) -/
example {F p : Rat} (hF : F ≠ 0) (hp : 0 < p) {n₁ n₂ : V Rat} (h₁ : dot n₁ n₁ = 1) (h₂ : dot n₂ n₂ = 1)
    (t₁ : 0 < dot n₁ zhat) (t₂ : 0 < dot n₂ zhat) (hne : n₁ ≠ n₂) :
    ¬ Meet p n₁ (smul F (cross zhat n₁)) p n₂ (smul F (cross zhat n₂)) := no_crossing hF hp h₁ h₂ t₁ t₂ hne

end Weave

#print axioms Weave.no_crossing
#print axioms Weave.lines_iff
#print axioms Weave.orbits_iff
#print axioms Weave.lines_distance
#print axioms Weave.gap_on_ray
#print axioms Weave.linked
#print axioms Weave.same_plane_meet
#print axioms Weave.foot_unique
#print axioms Weave.line_hits_ball
#print axioms Weave.theorem1a
#print axioms Weave.theorem1b
#print axioms Weave.theorem2
#print axioms Weave.theorem2_if
#print axioms Weave.cor3a_all
#print axioms Weave.cor3a_limit
#print axioms Weave.hsq_mono
#print axioms Weave.jenkins_start
#print axioms Weave.jenkins_rot
#print axioms Weave.jenkins
#print axioms Weave.jenkins_tan
#print axioms Weave.gap_identity
#print axioms Weave.formula8
#print axioms Weave.formula9
#print axioms Weave.gap_equal_period
#print axioms Weave.formula10
#print axioms Weave.nested_order
#print axioms Weave.theorem2_on
#print axioms Weave.theorem2_full
#print axioms Weave.theorem4_equal_a
#print axioms Weave.theorem4_equal_p
#print axioms Weave.theorem4_points
#print axioms Weave.bundle_foot
#print axioms Weave.bundle_sign
#print axioms Weave.bundle_distance
#print axioms Weave.bundle_lower
#print axioms Weave.formula_gapa_both
