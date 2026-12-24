/- Lean 4.26 core only (no mathlib). Valid in every linearly ordered commutative ring, so in particular for the real numbers. -/
set_option linter.unusedSectionVars false
section
variable {α : Type} [Lean.Grind.CommRing α] [Lean.Grind.NoNatZeroDivisors α] [LE α] [LT α] [Std.LawfulOrderLT α]
  [Std.IsLinearOrder α] [Lean.Grind.OrderedRing α]
open Lean.Grind

theorem mpos {a b : α} (ha : 0 < a) (hb : 0 < b) : 0 < a * b := OrderedRing.mul_pos ha hb

theorem mnn {a b : α} (ha : 0 ≤ a) (hb : 0 ≤ b) : 0 ≤ a * b := OrderedRing.mul_nonneg ha hb

theorem sq0 (a : α) : 0 ≤ a * a := by
  rcases (show 0 ≤ a ∨ 0 ≤ -a by grind) with h | h
  · exact mnn h h
  · have := mnn h h; grind

theorem cancel {s d : α} (hs : 0 < s) (h : s * d = 0) : d = 0 := by
  rcases (show d = 0 ∨ 0 < d ∨ 0 < -d by grind) with h' | h' | h'
  · exact h'
  · have := mpos hs h'; grind
  · have := mpos hs h'; grind

/-- Nested ellipses x/A + y/B = 1 (x, y are squares, A, B squared half axes) have no common point. -/
theorem nested {A₁ A₂ B₁ B₂ x y : α} (hA₁ : 0 < A₁) (hA : A₁ < A₂) (hB₁ : 0 < B₁) (hB : B₁ < B₂)
    (hx : 0 ≤ x) (hy : 0 ≤ y) (h₁ : x * B₁ + y * A₁ = A₁ * B₁) (h₂ : x * B₂ + y * A₂ = A₂ * B₂) : False := by
  have a2 : 0 < A₂ := by grind
  have b2 : 0 < B₂ := by grind
  have p1 := mpos (mpos hB₁ b2) (show 0 < A₂ - A₁ by grind)
  have p2 := mpos (mpos hA₁ a2) (show 0 < B₂ - B₁ by grind)
  have key : x * (B₁ * B₂ * (A₂ - A₁)) + y * (A₁ * A₂ * (B₂ - B₁)) = 0 := by grind
  have q1 := mnn hx (show 0 ≤ B₁ * B₂ * (A₂ - A₁) by grind)
  have q2 := mnn hy (show 0 ≤ A₁ * A₂ * (B₂ - B₁) by grind)
  have ab := mpos hA₁ hB₁
  have x0 : x = 0 := by
    rcases (show x = 0 ∨ 0 < x by grind) with h | h
    · exact h
    · have := mpos h p1; grind
  have y0 : y = 0 := by
    rcases (show y = 0 ∨ 0 < y by grind) with h | h
    · exact h
    · have := mpos h p2; grind
  grind

/-- Core of Theorem 1. n, m unit normals with tilt < 90 deg; x ≠ 0 lies in both orbital planes;
    the rule gives both orbits the same distance at x, i.e. (z × n)·x = (z × m)·x. Then n = m. -/
theorem one_orbit {n₁ n₂ n₃ m₁ m₂ m₃ x₁ x₂ x₃ : α}
    (hn : n₁*n₁ + n₂*n₂ + n₃*n₃ = 1) (hm : m₁*m₁ + m₂*m₂ + m₃*m₃ = 1) (tn : 0 < n₃) (tm : 0 < m₃)
    (hx : 0 < x₁*x₁ + x₂*x₂ + x₃*x₃)
    (pn : n₁*x₁ + n₂*x₂ + n₃*x₃ = 0) (pm : m₁*x₁ + m₂*x₂ + m₃*x₃ = 0)
    (rule : n₁*x₂ - n₂*x₁ = m₁*x₂ - m₂*x₁) : n₁ = m₁ ∧ n₂ = m₂ ∧ n₃ = m₃ := by
  have hs : 0 < n₃ + m₃ := by grind
  -- (n₃-m₃)(n₃+m₃)|x|² = 0
  have key : (n₃ - m₃) * ((n₃ + m₃) * (x₁*x₁ + x₂*x₂ + x₃*x₃)) = 0 := by grind
  have pp := mpos hs hx
  have h3 : n₃ = m₃ := by
    rcases (show n₃ = m₃ ∨ 0 < n₃ - m₃ ∨ 0 < m₃ - n₃ by grind) with h | h | h
    · exact h
    · have := mpos h pp; grind
    · have := mpos h pp; grind
  have x12 : x₁*x₁ + x₂*x₂ ≠ 0 := by
    intro h0
    have s1 : 0 ≤ x₁*x₁ := sq0 _
    have s2 : 0 ≤ x₂*x₂ := sq0 _
    have hx3 : 0 < x₃*x₃ := by grind
    have e1 : x₁*x₁ = 0 := by grind
    have e2 : x₂*x₂ = 0 := by grind
    have t := mpos (mpos tn tn) hx3
    have c : (n₃*x₃)*(n₃*x₃) = (n₁*x₁ + n₂*x₂)*(n₁*x₁ + n₂*x₂) := by grind
    have c2 : (x₁*x₂)*(x₁*x₂) = 0 := by grind
    have z12 : x₁*x₂ = 0 := by
      have a1 : 0 ≤ (x₁*x₂)*(x₁*x₂) := sq0 _
      rcases (show x₁*x₂ = 0 ∨ 0 < x₁*x₂ ∨ 0 < -(x₁*x₂) by grind) with h | h | h
      · exact h
      · have := mpos h h; grind
      · have := mpos h h; grind
    grind
  have s1 := sq0 x₁
  have s2 := sq0 x₂
  have pos : 0 < x₁*x₁ + x₂*x₂ := by grind
  have d1 : n₁ - m₁ = 0 := cancel pos (by grind)
  have d2 : n₂ - m₂ = 0 := cancel pos (by grind)
  refine ⟨?_, ?_, h3⟩ <;> grind
end
#print axioms nested
#print axioms one_orbit
