#!/usr/bin/env python3
"""Checks that the program does what the formulas say (verified). This is NOT a comparison with measurements (validated).
Run: python3 test_model.py   (prints PASS or FAIL for each check)"""
import sys, numpy as np
from scipy.integrate import quad
from scipy.optimize import brentq
from scipy.special import lambertw
import model as m
bad = 0
def ok(name, got, want=None, tol=None, cond=None):
    global bad
    good = bool(cond) if cond is not None else bool(np.all(np.abs(np.asarray(got)-np.asarray(want)) <= tol)); bad += not good
    print(("PASS " if good else "FAIL ")+name+": "+np.array2string(np.asarray(got, float), precision=5)+("" if want is None else "  want "+np.array2string(np.asarray(want, float), precision=5)+f" +- {tol:g}"))
A, GA, SI, TF = (m.CELLS[k] for k in ("space 3-layer", "GaAs 1-layer", "silicon", "thin film"))
print("-- units")
ok("sunlight at 1 au from size and temperature of the Sun, W/m2", m.S0, 1361, 2)
pl = lambda T: quad(lambda E: 2*np.pi*(E*m.Q)**3/(m.H**3*m.CL**2)/np.expm1(E*m.Q/(m.KB*T))*m.Q, 1e-4, 12, limit=400)[0]
ok("Planck curve summed = sigma T^4 (ratio)", pl(m.TSUN)/(m.SIG*m.TSUN**4), 1, 1e-5)
ideal = dict(gaps=[1.31], dEg=[0], ere=[1.], qe=1., rs=0., pack=1., alpha=1.)
ok("known limit for one perfect layer, 1.31 eV (Shockley-Queisser about 0.31)", float(m.cell_power(1., 300., ideal))/m.S0, .31, .01)
print("-- limits")
ok("x = 1: K = 1 in all three forms", [m.K_physics(1., A)["K"][0], m.K_paper(1.), m.K2(1.)], [1, 1, 1], 1e-9)
ok("x = 1, no losses, near always lit: G = 1", m.G(1., 1., 1.), 1, 1e-12)
ok("x = 1: G = share kept / share of time near", m.G(m.K_paper(1.), .143, .95), .143/.95, 1e-12)
ok("no heat loss, no heat limit: K = light", m.K_paper(.25, gamma=1e-12, Tmax=1e4), 16, 1e-6)
ok("break-even times K = share near", m.G(2.8, .95/2.8, .95), 1, 1e-12)
ok("double cost halves G", m.G(2., .3, .9, cost=2.)/m.G(2., .3, .9), .5, 1e-12)
ok("closer than the heat limit nothing grows", m.K_physics([.2, .3], A)["K"].ptp() if hasattr(np.ndarray, "ptp") else np.ptp(m.K_physics([.2, .3], A)["K"]), 0, 1e-9)
print("-- energy")
for n, c in m.CELLS.items():
    r = m.K_physics([.2, .5, 1, 1.52, 5.5], c); take = c["alpha"]*r["Ceff"]*m.S0; ok(n+": (light - electricity - heat)/light", (take-r["P"]-r["em"]*m.SIG*(r["T"]**4-m.TBG**4))/take, 0, 1e-8)
r = m.K_physics(np.geomspace(.2, 5.5, 15), A); ok("electricity always less than light taken, share", (r["P"]/(A["alpha"]*r["Ceff"]*m.S0)).max(), cond=(r["P"] < A["alpha"]*r["Ceff"]*m.S0*(1-r["T"]/m.TSUN)).all())
ok("temperature never above the limit, K", r["T"].max(), cond=r["T"].max() <= 450.001)
print("-- fine enough steps (convergence)")
ok("30 against 60 terms in the photon sum (ratio)", m.photons_above([.67, 1.41], m.TSUN, 30)/m.photons_above([.67, 1.41], m.TSUN, 60), [1, 1], 1e-9)
ok("heat balance, 30 against 44 halvings, K", m.film(np.array([1., 3.]), A, 1.5, 30)[0]-m.film(np.array([1., 3.]), A, 1.5, 44)[0], [0, 0], 1e-4)
print("-- two methods")
def photon_quad(E, T): return quad(lambda e: 2*np.pi*(e*m.Q)**2/(m.H**3*m.CL**2)/np.expm1(e*m.Q/(m.KB*T))*m.Q, E, E+80*m.KB*T/m.Q, limit=300)[0]
ok("photons: series / numeric integral", [m.photons_above(E, T)/photon_quad(E, T) for E, T in ((.67, 5772), (1.88, 5772), (1.42, 300), (1.12, 450))], np.ones(4), 1e-6)
def lam_power(C, T, c):          # single diode solved for the current with Lambert W, voltage on a fine grid
    jl, j0 = m.layers(c, T); jl, j0, vt, R = float(jl[0])*C, float(j0[0]), m.KB*T/m.Q, c["rs"]; V = np.linspace(0, 1.6, 200001)
    with np.errstate(over="ignore", invalid="ignore"):
        J = jl+j0-vt/R*np.real(lambertw(R*j0/vt*np.exp((V+R*(jl+j0))/vt)))
    return c["pack"]*np.nanmax(V*J)
P = [(1, 301), (1, 320), (3.9, 450), (.43, 256)]
ok("best power: golden section / Lambert W, GaAs", [float(m.cell_power(C, T, GA))/lam_power(C, T, GA) for C, T in P], np.ones(4), 1e-6)
ok("best power: golden section / Lambert W, silicon", [float(m.cell_power(C, T, SI))/lam_power(C, T, SI) for C, T in P], np.ones(4), 1e-6)
def grid3(C, T, c):              # each layer solved by root finding, current on a grid
    jl, j0 = m.layers(c, T); vt = m.KB*T/m.Q; J = jl.min()*C*np.linspace(.5, .99999, 4000); f = lambda v, a, b, j: a*C-b*np.expm1(v/vt)-(v/c["rsh"] if "rsh" in c else 0)-j
    return c["pack"]*max(j*(sum(brentq(f, -300, 3, args=(a, b, j), xtol=1e-13) for a, b in zip(jl, j0))-j*c["rs"]) for j in J)
leak = dict(A, rsh=1.)
ok("best power 3 layers: golden section / root finding on a grid", [float(m.cell_power(C, T, c))/grid3(C, T, c) for C, T, c in ((1, 320, A), (3.6, 450, A), (.037, 135, A), (.037, 135, leak))], np.ones(4), 5e-6)
def fixed(C, c, em):             # temperature by repeated insertion instead of halving
    T = 300.
    for _ in range(300): T = .5*T+.5*((c["alpha"]*C*m.S0-float(m.cell_power(C, T, c)))/(em*m.SIG)+m.TBG**4)**.25
    return T
em = m.emittance(A); ok("temperature: halving / repeated insertion", [m.film(np.array([C]), A, em)[0][0]/fixed(C, A, em) for C in (.04, 1., 3.5)], np.ones(3), 1e-6)
q = m.K_physics([.2, .3], A); t = np.radians(q["tilt"]); ok("tilt gives back the light limit, suns", np.cos(t)*m.fresnel(t)*q["C"], [q["limit"]]*2, 1e-6)
for x, s in ((.5, 3), (.3, 1), (1.5237, 3), (.02, 3)): ok(f"Sun in the way, {x} au, {s} deg: counting / closed form", m.sun_in_way(x, s), m.sun_in_way_exact(x, s), 1e-5)
k = np.sqrt(1-(m.REARTH/4.2164e7)**2); ok("longest shadow in the high ring, minutes (known: about 70)", np.arccos(k)/np.pi*1436.07, 70, 1.5)
dec = np.arcsin(np.sin(np.radians(23.44))*np.sin(np.random.default_rng(1).random(400000)*2*np.pi)); lon = np.random.default_rng(2).random(400000)*2*np.pi
c = np.cos(lon)*np.cos(dec); ok("share of time in shadow: formula / random points", m.geo_shadow(), float(np.mean(c > k)), 5e-4)
th = np.random.default_rng(4).random((400000, 2))*2*np.pi; ok("open loop at L1: grid / random points", m.l1_sun_in_way(2), float(np.mean((16*np.sin(th)**2).sum(1) < 4)), 2e-3)
ok("share caught: same distance gives the same share; far away it falls with distance squared", [m.catch_at(.01, .01, .75), m.catch_at(2., .01, .75)/m.catch_at(1., .01, .75)], [.75, .25], 1e-4)
print("-- Sobol indices")
def ish(U): z = np.pi*(2*U-1); return np.sin(z[:, 0])+7*np.sin(z[:, 1])**2+.1*z[:, 2]**4*np.sin(z[:, 0])
S, T, a, b = m.sobol(ish, 3, 2**17, 7); ok("Ishigami test function, first order", S, [.3139, .4424, 0], .015); ok("Ishigami test function, total", T, [.5576, .4424, .2437], .015)
S, T, a, b = m.sobol(lambda U: U @ np.array([1., 2, 3]), 3, 2**16, 8); ok("straight sum: first = total = 1/14, 4/14, 9/14", np.r_[S, T], np.tile([1/14, 4/14, 9/14], 2), .02)
names, grp, f = m.make_case(m.L1, True); S, T, a, b = m.sobol(f, len(names), 2**15, 9); U = np.random.default_rng(10).random((200000, len(names))); y = f(U); v = []
for i, n in enumerate(names):    # second way: at L1 ln G is a sum, so the share is the squared correlation with ln(input)
    z = m.ppf(m.PR["inputs"][n])(U[:, i]); z = z if n == "form_error" else np.log(1-z if n == "far_outage" else np.maximum(z, 1e-9)); v.append(np.corrcoef(z, y)[0, 1]**2)
ok("L1: largest gap between Sobol and squared correlation", np.abs(T-np.array(v)).max(), 0, .02); ok("L1: all first-order shares add to 1", S.sum(), 1, .04)
S2 = m.sobol(f, len(names), 2**14, 11)[1]; ok("half the tries, other seed: largest change", np.abs(T-S2).max(), 0, .03)
ok("same seed gives the same numbers", m.sobol(f, len(names), 2**12, 5)[0]-m.sobol(f, len(names), 2**12, 5)[0], np.zeros(len(names)), 0)
for n, d in m.PR["inputs"].items():
    z = m.ppf(d)(np.random.default_rng(1).random(200000)); lo, hi = (d["p"][0], d["p"][2]) if d["dist"] == "pert" else (-1e9, 1e9)
    if d["dist"] == "pert": ok(f"{n}: mean of draws = (a+4c+b)/6", z.mean()/((d["p"][0]+4*d["p"][1]+d["p"][2])/6), 1, 3e-3) if (z >= lo).all() and (z <= hi).all() else ok(n, 0, 1, 0)
g0, T0 = .0022, 320.; C = np.linspace(1, 80, 800001); i = np.argmax(C*(1-g0*T0*(C**.25-1))); ok("top of Eq. 1: searched / formula, suns", C[i], (.8*(1+1/(g0*T0)))**4, 1e-3)
print("-- short form against physics cell")
for n, c in m.CELLS.items():
    g, b = m.slopes(c); x = np.geomspace(.2, 5.5, 60); r = m.K_physics(x, c); e = m.K2(x, g, b, h=r["P1"]/(c["alpha"]*m.S0-r["P1"]))/r["K"]-1; ok(n+": largest error of K2, 0.2 to 5.5 au", np.abs(e).max(), 0, .08)
print("ALL PASS" if not bad else f"{bad} FAILED"); sys.exit(bad > 0)
