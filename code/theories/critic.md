# Critic: does "a Dyson bubble is not stable by itself" stand?
23 December 2026. Own derivation and own code (`visions/critic/`), done before reading the team's files. McInnes's paper was read through a page reader (first 100,000 of 109,474 characters).

## Verdict
**The core stands. Parts (b) and (c) are worded too strongly.** In every film type I tried, thin patches ran away.

## Derivation (GM = r = Ω = 1; small shift ε = δr/r)
A patch keeps its films, so its cover is τ ∝ 1/r². Gravity and direct starlight both fall as 1/r² and cancel. Only the change in shade is left.

- **Blocked light vanishes, mixed thin cloud.** Push per solid angle ∝ 1−e^(−τ), weight ∝ τ/r². So
 **γ² = 2Ω²[1 − τ/(e^τ−1)]**: about Ω²τ if thin, at most 2Ω².
 If the layers never swap order, ε̈(t) = 2∫₀ᵗ ε dt′ (t = depth). That grows without limit, but not at one fixed rate.
- **General rule.** With push p(τ), a column runs away if d ln p/d ln τ < 1. Shade always bends p that way, unless returned light makes up for it.
- **Mirrors on both sides, facing the star.** Every film feels the net flow F = I/(1+τ). So γ² = 2τ/(1+τ), as claimed, **but only if the star shares returned light evenly.** If it re-emits where the light fell, multiply by (1−λ²)/(1−λ²τ/(1+τ)), with λ = 2/3, 1/4, 0 for l = 1, 2, 3. A shift of the whole bubble (l = 0) gives exactly 0: neutral.
- **Black, glow from both faces.** Push = (2/3)F + (1/3)·direct light. One third of the homing force survives.
- **Black, glow from the outer face only.** Push = one third of the direct light: same as "light vanishes". So case (a) is physical.
- **Mirror front, absorbing rear (glows from the rear).** Push = (4/3)F + (2/3)D⁺ − (1/3)D⁻ (D = direct beams out and back). The homing force is weaker, **not gone**.

## Ray test: 3-D, moved surfaces, finite star, 20 layers
γ²/Ω² for a column moving as one; positive = runs away; error 0.01 to 0.05. The claim says 1.00 (0.95 for 20 layers).

| Film, cover 1 | whole bubble | l=1 | l=2 | l=8 | push, inner/outer film |
|---|---|---|---|---|---|
| light vanishes | +0.84 | +0.83 | +0.78 | +0.85 | 2.66 |
| mirror both sides | −0.08* | +0.73 | +0.95 | +0.94 | 1.00 |
| mirror front, absorbing rear | +0.09 | +1.05 | +1.08 | +1.12 | 1.27 |
| black, both faces | +0.18 | +1.08 | +1.06 | +1.07 | 1.26 |
| black, outer face only | +0.82 | +0.86 | +0.88 | +0.70 | 2.6 |
| black, inner face only | **−1.07** | +1.40 | +1.47 | +1.72 | 2.6 |

*Finite-layer effect; goes to 0 for many thin layers. At cover 3, l=2: 1.44 (mirrors), 1.81 (absorbing rear), 1.81 (black).

My layer model agrees for mirrors; for glowing films at cover 3 it is 30% too high. Use the rays.

**Other effects**
- *Patch size (l=8), mirrors:* same for clouds 0.002, 0.1 and 0.38 r thick.
- *Sideways light:* zero for mirrors. For black films it pushes films out of thin patches, so it makes things worse.
- *Tilt:* film faces the star, or keeps a fixed direction: same rate. Film lies along the bumpy surface: γ⁴ − 2sγ² − s·l(l+1) = 0, s = τ/(1+τ). Much faster: 3.9Ω at l = 20.
- *Light delay:* about 4×10⁻⁴ Ω at 1 AU, cover 1. Negligible.
- *Self-gravity:* helps the paper's single film only because the cloud is fixed. Not simulated.

**Free cloud, vanishing light (1-D):** a hot thin shell's shift grew 119 times in t = 6 (formula 121). In the paper's setup one film stays; a shift of all grows tenfold within 0.1 to 0.6 orbit.

## Does the paper's result survive anywhere?
- **Yes, as printed:** one film in a cloud that is held still.
- **Reflective front, absorbing rear:** one film still comes home, weakly. Patches still run away.
- **Many layers:** worse, not better.
- **Cloud down to the star:** worse if light vanishes. With mirrors, a star half as wide as the shell slows large patches (γ² = 0.36 at l=1, 0.56 at l=2). STARLINE
- **Uniform shift:** neutral for two-sided mirrors, stable for films that glow only inward. Patches still break both.
- **One layer whose films never overlap:** no shade, so no runaway. Neutral, not stable. The formula fails there, even at 90% cover.

**True:** films facing the star, loosely stacked so they overlap, any cover, patches from half the sky downwards.
**False:** "the homing force disappears" for anything but two-sided mirrors; one growth rate for all films; a uniform shift growing when no light is lost.
**Unknown:** film shapes built to tilt themselves; how the star reacts to much returned light; crashes; the late stage; hot clouds of glowing films.

## Steering (c)
With push limit u (share of gravity), a patch is held only if its shift is below **u/(γ²/Ω²)**. For 0.1% at cover 1: 150,000 km, or 30 m/s, at 1 AU. My runs agree: start errors of 0.03% held, 0.1% lost. Steady push errors must also stay below 0.1%. The Sun's own output changes by about that much (from memory, not checked), and films age. Tilting to lose 0.1% of push takes 1.5° and gives a side push of 2.6%, so it needs a dimmable film or balanced tilts. "0.1% is enough" is true only for small start errors and no steady error.

## Errors in the team's files
1. `hunter.md` C1: "the force that brings a mirror home is gone" was tested for two-sided mirrors only. The paper's own film (absorbing rear) was never tested. It keeps part of the force.
2. C1: black films "only 9% to 18% fades" is for a cloud from 0.5 to 1 AU. A thin shell gives 21% and 30%.
3. C3: "1.27 to 1.33 times more light" is the light, not the push. Their own push numbers are 1.24 to 1.33, lower for big patches. The star's near side heats up; not mentioned.
4. C3: `bubble.c` law 2 shares returned light evenly over the sky. Good for small patches; too fast by about 17% at l = 1.
5. C3: "Black films behave the same way" hides a mismatch. In `black_patch.json` the light ratio at cover 3 is 1.09 to 1.17 against 1.25.
6. C3 table: "after kicks of 1 m/s" gives each whole patch one shared kick. With a kick per film their own run gives 1.86 years, not 1.5; real patches have more films, so longer.
7. C4: tested with no steady error and no light change. The scout needed 1% steering for 1% start errors. Both fit my limit.
8. C2: correct, but it is not a fixed growth rate.
9. 0.732 against 0.527: correct, I also get √3−1.
10. "Not read: Hao Ke": I read [the paper](https://www.kehao.me/papers/dyson-rings-to-belts/paper-v5.pdf) through a page reader. No shading, no collective motion. It does not contain this.

I did not check the orbiting-belt part, A or B.

## Earlier work (about 25 look-ups)
- Nothing found on collective instability of a Dyson bubble or statite swarm. Checked, among others: [Wright 2020](https://arxiv.org/abs/2006.16734) (a light-held thin shell is "dynamically neutral"), [Centauri Dreams](https://www.centauri-dreams.org/2026/04/24/stability-of-interstellar-big-dumb-objects/).
- **The mechanism is old:** [radiative Rayleigh-Taylor](https://arxiv.org/abs/1101.5265), [photon bubbles and leaky atmospheres](https://arxiv.org/abs/astro-ph/0204256), [thin foils pushed by light](https://www.osti.gov/biblio/20957941), and [dust walls where thin parts are pushed back faster](https://arxiv.org/abs/2202.02328). Cite them.
- Chance that this exact point is already published: about 15 to 20%. A guess.
