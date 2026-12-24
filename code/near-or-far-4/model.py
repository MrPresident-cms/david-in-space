#!/usr/bin/env python3
"""Near or far? MODEL department, version 4. Written from the text of the paper, before paper/model.py was opened.
Units: SI, except place x in au and gaps in eV. Run: python3 model.py  (one core, about a minute)."""
import json, os, sys
os.environ.setdefault("OMP_NUM_THREADS", "1")
import numpy as np
from scipy.stats import beta as _beta, norm as _norm
HERE = os.path.dirname(os.path.abspath(__file__))
H, CL, KB, Q, SIG = 6.62607015e-34, 299792458.0, 1.380649e-23, 1.602176634e-19, 5.670374419e-8
AU, RSUN, REARTH, TSUN = 1.495978707e11, 6.957e8, 6.371e6, 5772.0
S0 = SIG*TSUN**4*(RSUN/AU)**2          # 1361 W/m2 follows from the Sun's size and temperature
TREF, TBG, L1 = 301.15, 2.7, 0.98997
PR = json.load(open(os.path.join(HERE, "priors.json")))
CELLS = {k: v for k, v in PR["cells"].items() if k[0] != "_"}

# ---------- 1. the cell: detailed balance, layers in series ----------
def photons_above(E, T, nmax=60):
    """photons /m2/s that a black surface at T sends into a half space above gap E (eV). Closed series."""
    E, T = np.broadcast_arrays(np.asarray(E, float), np.asarray(T, float)); u = E*Q/(KB*T); s = 0.0
    for n in range(1, nmax+1): s = s + np.exp(-n*u)*(u*u/n + 2*u/n**2 + 2/n**3)
    return 2*np.pi*(KB*T)**3/(H**3*CL**2)*s

def layers(cell, T):
    """photocurrent at C=1 and dark current of each layer (A/m2), shape (layers, ...)"""
    T = np.asarray(T, float); g = [e+d*(T-TREF) for e, d in zip(cell["gaps"], cell["dEg"])]
    up, jl, j0 = 0.0, [], []
    for i, e in enumerate(g):
        n = photons_above(e, TSUN)*(RSUN/AU)**2
        jl.append(Q*cell["qe"]*(n-up)); up = n
        j0.append(Q*photons_above(e, T, 3)/cell["ere"][i])
    return np.array(jl), np.array(j0)

def volt(J, C, T, cell, lay=None):
    """voltage of the stack at current J; optional shunt rsh (ohm m2)"""
    jl, j0 = lay if lay is not None else layers(cell, T); vt = KB*np.asarray(T, float)/Q; V = 0.0; rsh = cell.get("rsh")
    for a, b in zip(jl, j0):
        v = vt*np.log1p(np.maximum(a*C-J, 0)/b)
        if rsh:
            for _ in range(40): v = v - (a*C-J-b*np.expm1(v/vt)-v/rsh)/(-b*np.exp(v/vt)/vt-1/rsh)
        V = V + v
    return V - J*cell["rs"]

def cell_power(C, T, cell):
    """best power of the film, W/m2, at light C (suns) and temperature T. Golden section on the current."""
    C, T = np.broadcast_arrays(np.asarray(C, float), np.asarray(T, float)); lay = layers(cell, T)
    jm = lay[0].min(axis=0)*C; f = lambda s: (lambda J: J*volt(J, C, T, cell, lay))(jm*(-np.expm1(-s)))
    a, b, g = np.zeros_like(C), np.full_like(C, 25.0), (5**.5-1)/2
    c, d = b-g*(b-a), a+g*(b-a); fc, fd = f(c), f(d)
    for _ in range(42):
        L = fc > fd; a, b = np.where(L, a, c), np.where(L, d, b)
        c, d = b-g*(b-a), a+g*(b-a); fc, fd = f(c), f(d)
    return cell["pack"]*np.maximum(f((a+b)/2), 0)

# ---------- 2. heat: light taken = electricity + heat sent out ----------
def emittance(cell, T0=320.0):
    """front + back emittance that makes the film T0 warm at 1 au"""
    return (cell["alpha"]*S0-float(cell_power(1., T0, cell)))/(SIG*(T0**4-TBG**4))

def film(Ceff, cell, em, n=44):
    """temperature and power of film that takes Ceff suns. Bisection on the heat balance."""
    Ceff = np.asarray(Ceff, float); lo, hi = np.full_like(Ceff, 5.), np.full_like(Ceff, 1500.)
    for _ in range(n):
        m = (lo+hi)/2; up = cell["alpha"]*Ceff*S0-cell_power(Ceff, m, cell)-em*SIG*(m**4-TBG**4) > 0
        lo, hi = np.where(up, m, lo), np.where(up, hi, m)
    T = (lo+hi)/2; return T, cell_power(Ceff, T, cell)

def light_limit(cell, em, Tmax=450.):
    """most suns the film should take: heat limit, or the top of the power curve if that comes first"""
    lo, hi = 0.01, 200.
    for _ in range(50):
        m = (lo+hi)/2
        if cell["alpha"]*m*S0-float(cell_power(m, Tmax, cell)) < em*SIG*(Tmax**4-TBG**4): lo = m
        else: hi = m
    cap = (lo+hi)/2; g = np.linspace(0.3, 1, 141)*cap; P = film(g, cell, em)[1]; i = int(P.argmax())
    return float(g[i]), bool(i == 140)

def fresnel(th, n=1.5):
    """share of light that enters a flat clear face, against straight on"""
    c = np.cos(th); t = np.sqrt(1-(np.sin(th)/n)**2); A = lambda a, b: ((a-b)/(a+b))**2
    return (1-(A(c, n*t)+A(t, n*c))/2)/(1-((n-1)/(n+1))**2)

def tilt_for(u):
    """tilt (degrees) at which the film takes the share u of straight-on light"""
    lo, hi = np.zeros_like(u), np.full_like(u, np.pi/2)
    for _ in range(50):
        m = (lo+hi)/2; k = np.cos(m)*fresnel(m) > u; lo, hi = np.where(k, m, lo), np.where(k, hi, m)
    return np.degrees((lo+hi)/2)

def K_physics(x, cell, T0=320., Tmax=450.):
    x = np.atleast_1d(np.asarray(x, float)); em = emittance(cell, T0); C = 1/x**2
    lim, hot = light_limit(cell, em, Tmax); Ce = np.minimum(C, lim); T, P = film(Ce, cell, em); P1 = film(np.array([1.]), cell, em)[1][0]
    return dict(K=P/P1, T=T, P=P, P1=P1, eff=P/(Ce*S0), tilt=tilt_for(Ce/C), em=em, C=C, Ceff=Ce, limit=lim, by_heat=hot)

def slopes(cell, T0=320.):
    """gamma (per K, at T0, fixed light) and beta (gain of power per ln light beyond proportional, fixed T)"""
    P = lambda C, T: float(cell_power(C, T, cell)); p = P(1., T0)
    return -(P(1., T0+2)-P(1., T0-2))/4/p, (np.log(P(1.05, T0)/P(1/1.05, T0))/(2*np.log(1.05))-1)

def spacecraft():
    """physics cell against published pairs of power. Nothing is fitted; the last column says what leak would be needed."""
    rows = []
    for q in PR["spacecraft"]["rows"]:
        c = CELLS[q["cell"]]; em = emittance(c); C = 1/q["x"]**2; T1 = q["T1"] or 320.; T2 = q["T2"] or float(film(np.array([C]), c, em)[0][0]); obs = q["P2"]/q["P1"]
        f = lambda cc: float(cell_power(C, T2, cc)/cell_power(1., T1, cc)); g = f(c); line = float(K_paper(q["x"])); left = obs/g; leak = None
        if left < .90:                                     # after 10% ageing (guess): resistance of the leak that gives the rest
            lo, hi = np.log(1e-3), np.log(1e4)
            for _ in range(50):
                m = (lo+hi)/2; lo, hi = (m, hi) if f(dict(c, rsh=float(np.exp(m))))*.90 < obs else (lo, m)
            leak = float(np.exp(hi)*1e4)
        rows.append(dict(craft=q["craft"], au=q["x"], T_far_K=T2, published=obs, cell_model=g, cell_model_error=g/obs-1, paper_022=line/obs-1, light_alone=C/obs-1, share_missing=1-left, leak_needed_ohm_cm2_after_10pct_ageing=leak))
    e = lambda k: dict(mean=float(np.mean([a[k] for a in rows[:5]])), rms=float(np.sqrt(np.mean([a[k]**2 for a in rows[:5]]))))
    c = dict(CELLS["silicon"], ere=[1e-4]); alt = {"gamma_301K": slopes(c, TREF)[0], "error at 3.4 and 5.25 au": [float(cell_power(1/a**2, t, c)/cell_power(1., 320., c))/o-1 for a, t, o in ((3.4, 168.3, 850/7100), (5.25, 143.15, 400/7100))]}
    return dict(rows=rows, rosetta_with_a_weaker_silicon_cell=alt, first_five_rows={k: e(k) for k in ("cell_model_error", "paper_022", "light_alone")}, note="6 rows from 3 craft, mostly designs. The silicon cell and the 3-layer cell were set to usual 1 au efficiency before these rows were seen.")

# ---------- 3. short forms ----------
def K_paper(x, gamma=.0022, T0=320., Tmax=450.):
    """Eq. 1 of the paper. Same form as Landis 2023 (NTRS 20230002489) Eq. 14.8; the top C^(1/4) = 0.8 (1 + 1/(gamma T0)) is his Eq. 14.9 (as reported by the lead)"""
    C = np.minimum(1/np.asarray(x, float)**2, np.minimum((Tmax/T0)**4, (0.8*(1+1/(gamma*T0)))**4))
    return C*(1-gamma*T0*(C**.25-1))

def K2(x, gamma=.0022, beta=.035, T0=320., Tmax=450., h=.38):
    """paper form + voltage gain beta ln C + extra heat. h = efficiency/(alpha-efficiency) at 1 au"""
    C = 1/np.asarray(x, float)**2
    C = np.minimum(C, (Tmax/T0)**4/(1+h*gamma*(Tmax-T0)))      # heat limit, with the extra heat
    C = np.minimum(C, (0.8*(1+1/(gamma*T0)))**4)               # or the top of the curve, as in the paper
    r = 1.0
    for _ in range(12): r = np.maximum(1+beta*np.log(C)-gamma*(T0*(C*(1+h*(1-r)))**.25-T0), .05)
    return C*r

# ---------- 4. time without beam ----------
def geo_shadow(tilt_deg=0.0, r=4.2164e7, n=2001):
    """share of the year a high ring orbit is in the Earth's shadow (cylinder). tilt_deg lowers the angle to the Sun's path"""
    lon = np.linspace(0, 2*np.pi, n)[:-1]; dec = np.arcsin(np.sin(np.radians(23.44-tilt_deg))*np.sin(lon))
    k = np.sqrt(1-(REARTH/r)**2)/np.cos(dec); return float(np.mean(np.where(k < 1, np.arccos(np.minimum(k, 1))/np.pi, 0)))

def sun_in_way(x, s_deg, n=400001):
    """circular orbit in the plane of the Earth: share of time closer than s to the Sun as seen from the Earth"""
    ph = (np.arange(n)+.5)*np.pi/n; d = np.sqrt(1+x*x-2*x*np.cos(ph)); c = (1-x*np.cos(ph))/d
    return float(np.mean(c > np.cos(np.radians(s_deg))))

def sun_in_way_exact(x, s_deg):
    """same, closed form"""
    s = np.radians(s_deg)
    if x < 1:
        if x <= np.sin(s): return 1.0
        return float(2*np.arcsin(np.sin(s)/x)/np.pi)
    return float((s+np.arcsin(np.sin(s)/x))/np.pi)

def l1_sun_in_way(s_deg, ay=4.0, az=4.0, n=2000):
    """open loop at L1 (two swings of unequal beat): share of time closer than s to the Sun"""
    a = (np.arange(n)+.5)*2*np.pi/n; y = (ay*np.sin(a))[:, None]; z = (az*np.sin(a))[None, :]
    return float(np.mean(y*y+z*z < s_deg**2))

def catch_at(d, d_ref, c_ref): return 1-(1-c_ref)**((d_ref/np.asarray(d, float))**2)

def mean_catch(x, d_ref, c_ref, n=20001):
    ph = (np.arange(n)+.5)*np.pi/n; return float(np.mean(catch_at(np.sqrt(1+x*x-2*x*np.cos(ph)), d_ref, c_ref)))

def own_chain():
    """our design with the two numbers of the present relay (relay/chain.json, 23 Dec) instead of 0.75 and 0.50"""
    send = .85*.90*.60*.91*.97*.85/.90; k = float(K_paper(L1)); o = {}
    for n, (a, b) in {"draft 3: caught 0.75, cells 0.50": (.75, .50), "relay as drawn: 0.645, 0.213 (cells after 10 years)": (.645, .213), "relay as drawn, cells new (0.213/0.85)": (.645, .213/.85), "relay plate 0.645 with a cell made for lasers, 0.50 (never drawn)": (.645, .50)}.items():
        o[n] = dict(kept=send*a*b, G_L1=G(k, send*a*b, .95), G_half_au=G(float(K_paper(.5)), send*a*b, .95))
    return o

def G(K, eps, near, avail=1.0, age=1.0, cost=1.0):
    """power per cost, far divided by near. cost = far cost per m2 / near cost per m2. Border: G = 1"""
    return K*eps*avail*age/(near*cost)

# ---------- 5. chances and Sobol indices ----------
def ppf(d, m=4001):
    """inverse distribution as a table -> fast function of u in (0,1)"""
    p = d["p"]; u = (np.arange(m)+.5)/m
    if d["dist"] == "pert":
        a, c, b = p; v = a+(b-a)*_beta.ppf(u, 1+4*(c-a)/(b-a), 1+4*(b-c)/(b-a))
    elif d["dist"] == "normal": v = p[0]+p[1]*_norm.ppf(u)
    elif d["dist"] == "lognormal": v = p[0]*np.exp(np.log(p[1])*_norm.ppf(u))
    elif d["dist"] == "uniform": v = p[0]+(p[1]-p[0])*u
    elif d["dist"] == "loguniform": v = p[0]*(p[1]/p[0])**u
    else: raise ValueError(d["dist"])
    return lambda q: np.interp(q, u, v)

def sobol(f, k, n, seed, groups=None, boot=60):
    """First-order (Saltelli 2010) and total (Jansen) indices, plain numpy. groups: list of column lists. Returns S, ST, sd's."""
    rng = np.random.default_rng(seed); A, B = rng.random((n, k)), rng.random((n, k)); groups = groups or [[i] for i in range(k)]
    fa, fb = f(A), f(B); m = np.r_[fa, fb].mean(); fa, fb = fa-m, fb-m; v = np.r_[fa, fb].var(); S, ST, e1, e2 = [], [], [], []
    if v == 0: z = np.full(len(groups), np.nan); return z, z, z, z
    idx = rng.integers(0, n, (boot, n)) if n <= 40000 else None
    for g in groups:
        M = A.copy(); M[:, g] = B[:, g]; fm = f(M)-m; a, t = fb*(fm-fa), (fa-fm)**2/2
        S.append(a.mean()/v); ST.append(t.mean()/v)
        e1.append((a[idx].mean(1)/v).std() if idx is not None else a.std()/v/n**.5); e2.append((t[idx].mean(1)/v).std() if idx is not None else t.std()/v/n**.5)
    return tuple(np.array(z) for z in (S, ST, e1, e2))

LINK = ["conditioning", "laser", "optics", "catch", "receiver"]
def make_case(place, cost, inputs=None, fixed_near=False):
    """returns names and f(u)->ln G for a place (au, or a (min,max) free choice) with or without cost"""
    inp = {k: dict(v) for k, v in (inputs or PR["inputs"]).items()}
    if fixed_near: inp["near_share"]["p"] = [0.55, 0.64, 0.70]
    if not cost: inp.pop("cost_ratio")
    if isinstance(place, tuple): inp["place"] = {"dist": "loguniform", "p": list(place), "group": "place"}
    names = list(inp); inv = [ppf(inp[n]) for n in names]
    def f(U):
        v = {n: q(U[:, i]) for i, (n, q) in enumerate(zip(names, inv))}; e = np.prod([v[n] for n in LINK], axis=0)
        k = K2(v.get("place", place), v["gamma"], v["beta"], v["T0"], v["Tmax"])*np.exp(v["form_error"]*np.abs(np.log(v.get("place", place)))/np.log(2))
        return np.log(G(k, e, v["near_share"], 1-v["far_outage"], v["ageing"], v.get("cost_ratio", 1.0)))
    return names, [inp[n]["group"] for n in names], f

def study(place, cost, n=65536, seed=20261224, **kw):
    names, grp, f = make_case(place, cost, **kw); rng = np.random.default_rng(seed+1); g = np.exp(f(rng.random((400000, len(names)))))
    gl = list(dict.fromkeys(grp)); cols = [[i for i, q in enumerate(grp) if q == z] for z in gl]
    r = dict(median=float(np.median(g)), p10=float(np.quantile(g, .1)), p90=float(np.quantile(g, .9)), p99=float(np.quantile(g, .99)), max=float(g.max()), chance_far_wins=float((g > 1).mean()))
    for tag, h in (("lnG", f), ("win", lambda U: (f(U) > 0).astype(float))):
        if tag == "win" and not .002 < r["chance_far_wins"] < .998: continue
        S, T, a, b = sobol(h, len(names), n, seed); r["sobol_"+tag] = {m: [round(float(q), 4) for q in z] for m, z in zip(names, zip(S, T, a, b))}
        S, T, a, b = sobol(h, len(names), n, seed, cols); r["groups_"+tag] = {m: [round(float(q), 4) for q in z] for m, z in zip(gl, zip(S, T, a, b))}
    return r

def good_range(x, err, lim):
    """widest unbroken range of x around 1 with |error| <= lim"""
    i0 = int(np.argmin(abs(x-1))); a = b = i0
    while a > 0 and abs(err[a-1]) <= lim: a -= 1
    while b < len(x)-1 and abs(err[b+1]) <= lim: b += 1
    return [round(float(x[a]), 3), round(float(x[b]), 3)]

def main():
    out = {"_": "made by model.py; labels: calculated unless said otherwise"}; x = np.geomspace(.2, 5.5, 241); x[np.argmin(abs(x-1))] = 1.0; curves = {}
    out["cells"] = {}
    for name, c in CELLS.items():
        r = K_physics(x, c); g, b = slopes(c); h = r["P1"]/(c["alpha"]*S0-r["P1"]); Tm = 450.
        kp, kg, k2 = K_paper(x), K_paper(x, g), K2(x, g, b, h=h); e = lambda k: k/r["K"]-1; curves[name] = dict(K=r["K"], paper=e(kp), own=e(kg), k2=e(k2), T=r["T"], tilt=r["tilt"], eff=r["eff"])
        pick = lambda v: {str(p): round(float(np.interp(np.log(p), np.log(x), v)), 4) for p in (.2, .3, .3871, .5, .7233, .98997, 1.5237, 2.77, 5.2, 5.45)}
        out["cells"][name] = dict(eff_301K=float(cell_power(1., TREF, c))/c["pack"]/S0, film_eff_1au=r["P1"]/S0, emittance_sum=r["em"], gamma_320K=g, gamma_301K=slopes(c, TREF)[0], beta=b, h=h,
            most_suns=r["limit"], stopped_by_heat=r["by_heat"], K=pick(r["K"]), T=pick(r["T"]), tilt=pick(r["tilt"]), eff=pick(r["eff"]), K_paper=pick(kp),
            err_paper=pick(e(kp)), err_own_gamma=pick(e(kg)), err_K2=pick(e(k2)),
            paper_good_5=good_range(x, e(kp), .05), paper_good_10=good_range(x, e(kp), .10), own_gamma_good_5=good_range(x, e(kg), .05), own_gamma_good_10=good_range(x, e(kg), .10), K2_good_5=good_range(x, e(k2), .05), K2_good_10=good_range(x, e(k2), .10))
    base = CELLS["space 3-layer"]
    # the two small effects the paper leaves out, one at a time, at 0.5057 au (450 K on the straight line)
    def solo(volt_on, heat_on, xx=.51):
        g, b = slopes(base); em = emittance(base); h = out["cells"]["space 3-layer"]["h"]; return float(K2(xx, g, b if volt_on else 0, Tmax=600., h=h if heat_on else 0))
    out["left_out_effects_at_0.51au"] = dict(voltage=solo(1, 0)/solo(0, 0)-1, extra_heat=solo(0, 1)/solo(0, 0)-1, both=solo(1, 1)/solo(0, 0)-1)
    v = {}
    for lab, ch, T0, Tm in (("resistance x3", dict(rs=9e-5), 320, 450), ("resistance x10", dict(rs=3e-4), 320, 450), ("shunt 1 ohm m2 (10 kohm cm2)", dict(rsh=1.), 320, 450), ("shunt 0.1 ohm m2", dict(rsh=.1), 320, 450), ("T0 290 K", {}, 290, 450), ("T0 360 K", {}, 360, 450), ("Tmax 370 K", {}, 320, 370), ("Tmax 550 K", {}, 320, 550)):
        q = K_physics([.3, .5, .7233, .98997, 1.5237, 5.2], dict(base, **ch), T0, Tm); p = K_paper([.3, .5, .7233, .98997, 1.5237, 5.2], .0022, T0, Tm); v[lab] = dict(K=[round(float(a), 4) for a in q["K"]], err_paper=[round(float(a), 4) for a in p/q["K"]-1])
    out["other_film"] = {"places": [.3, .5, .7233, .98997, 1.5237, 5.2], **v}
    q = K_physics([.2, .3], base); t = np.radians(q["tilt"]); up = np.cos(t-np.radians(1))*fresnel(t-np.radians(1))/(np.cos(t)*fresnel(t))
    em = q["em"]; Th = film(q["Ceff"]*up, base, em)[0]
    out["one_degree_wrong"] = dict(places=[.2, .3], tilt=[float(a) for a in q["tilt"]], more_light=[float(a-1) for a in up], temperature_K=[float(a) for a in Th])
    # break-even share
    pl = [.3, .5, .7233, .98997, 1.0, 1.5237]; k = K_physics(pl, base)["K"]
    out["break_even_share"] = {"places": pl, "K": [float(a) for a in k], "near turns 0.95": [float(.95/a) for a in k], "near flat 0.64": [float(.64/a) for a in k], "paper 0.95": [float(a) for a in .95/K_paper(pl)]}
    # outages
    sh = geo_shadow(); o = {"near: shadow of the Earth, high ring": sh, "note": "A receiver in the same ring loses the beam from L1 in the same shadow, so for L1 this cancels."}
    o["L1 loop of 4 deg, Sun closer than"] = {str(s): l1_sun_in_way(s) for s in (.5, 1, 2, 3)}
    o["orbit round the Sun, Sun closer than"] = {str(p): {str(s): sun_in_way_exact(p, s) for s in (1, 3, 5)} for p in (.3, .5, .7233, 1.5237)}
    o["turns to hold the orbit"] = {"1 h a day": 1/24, "1 h a week": 1/168, "relay quarter turns 3.7 h a day (relay/DESIGN.md; shared by near and far, cancels)": 3.7/24}; out["outages"] = o
    # price of distance: same sender, receiver sized for 75% from L1 (0.01 au)
    d1 = 1-L1; dd = {}; c0, plate = .645, 616.**2
    for p in (.3, .5, .7233, 1.5237):
        dfar, dms = 1+p, 1+p*p; dd[str(p)] = dict(catch_with_L1_receiver=mean_catch(p, d1, c0), receiver_width_x=None, area_x_for_farthest_point=(dfar/d1)**2)
        lo, hi = d1, 3.
        for _ in range(50):
            m = (lo+hi)/2; lo, hi = (m, hi) if mean_catch(p, m, c0) < c0 else (lo, m)
        w = hi/d1; dd[str(p)]["receiver_width_x"] = w; dd[str(p)]["receiver_width_km"] = w*.616; dd[str(p)]["collectors_whose_film_area_equals_receiver"] = w*w*plate/41881
    out["price_of_distance"] = dict(note="our relay plate, 616 m, catches 0.645 from L1; same sender, same spread, collector on its own circle round the Sun, same mean share caught. One collector has 41,881 m2", L1_collectors_equal=plate/41881, places=dd)
    out["spacecraft"] = spacecraft(); out["own_chain"] = own_chain()
    # uncertainty
    pr = PR["inputs"]; st = {"L1, per area": study(L1, False), "L1, per area, near film flat": study(L1, False, fixed_near=True), "0.5 au, per area": study(.5, False), "0.5 au, per area, near film flat": study(.5, False, fixed_near=True),
        "L1, per cost": study(L1, True), "0.5 au, per cost": study(.5, True), "place free 0.3 to 1.55 au, per area": study((.3, 1.55), False), "place free 0.3 to 1.55 au, per cost": study((.3, 1.55), True)}
    out["studies"] = st; out["studies_note"] = "sobol: [first order, total, sd of each]. lnG = size of the answer; win = yes/no. No 'win' block: the answer is the same in more than 99.8% of tries."
    # what each input alone would have to be
    med = {n: float(ppf(d)(np.array([.5]))[0]) for n, d in pr.items()}; need = {}
    for nm, p in (("L1", L1), ("0.5 au", .5)):
        g0 = float(np.exp(make_case(p, False)[2](np.full((1, len(pr)-1), .5)))[0]); need[nm] = dict(middle_G=g0, highest_cost_ratio=g0, **{"needed_"+n: med[n]/g0 for n in LINK}, best_single=float(max(pr[n]["p"][2]/med[n]*g0 for n in LINK)), link_all_at_top=float(np.prod([pr[n]["p"][2] for n in LINK])))
    out["what_must_change"] = need; out["cost_takes_over_when_unknown_by_factor"] = {nm: float(np.exp(np.sqrt(np.var(make_case(p, False)[2](np.random.default_rng(3).random((200000, len(pr)-1))))))) for nm, p in (("L1", L1), ("0.5 au", .5))}
    # blind predictions
    out["predictions"] = {"note": "power of the same film at place x divided by its power at 1 au, straight on, no ageing, space 3-layer. Range: other film, T0 290 to 360 K, resistance up to x3, shunt down to 1 ohm m2.", "values": {}}
    alt = [K_physics(pl2 := [.3, .5, .7233, .98997, 1.5237, 2.77, 5.2], c, t)["K"] for c in (base, dict(base, rs=9e-5), dict(base, rsh=1.), CELLS["GaAs 1-layer"]) for t in (290, 320, 360)]
    for i, p in enumerate(pl2): out["predictions"]["values"][str(p)] = dict(mid=float(alt[1][i]), low=float(min(a[i] for a in alt)), high=float(max(a[i] for a in alt)), light=1/p**2, paper=float(K_paper(p)))
    json.dump(out, open(os.path.join(HERE, "out.json"), "w"), indent=1); figures(x, curves, out); return out

# ---------- 6. figures ----------
def figures(x, cv, out):
    import matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
    ink, mut, grid = "#191919", "#666666", "#e6e6e6"; col = ["#257de0", "#f47230", "#00b894"]
    plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 9, "axes.edgecolor": mut, "axes.labelcolor": ink, "xtick.color": mut, "ytick.color": mut, "axes.spines.top": False, "axes.spines.right": False, "pdf.fonttype": 42})
    tick = [.2, .3, .5, .72, 1, 1.52, 3, 5.5]
    def xax(ax, lo=.2, hi=5.5):
        ax.set_xscale("log"); ax.set_xlim(lo, hi); t = [a for a in tick if lo <= a <= hi]; ax.set_xticks(t, [f"{a:g}" for a in t]); ax.minorticks_off(); ax.grid(color=grid, lw=.6); ax.set_axisbelow(True)
    fig, ax = plt.subplots(2, 1, figsize=(5.6, 6.2), sharex=True, gridspec_kw=dict(height_ratios=[1.15, 1], hspace=.16)); a = ax[0]
    r = cv["space 3-layer"]; a.plot(x, r["K"], color=col[0], lw=2, label="physics cell"); a.plot(x, K_paper(x), color=col[1], lw=2, ls=(0, (4, 2)), label="straight line of the paper"); a.plot(x, np.minimum(1/x**2, 60), color=mut, lw=1, label="light alone")
    a.set_yscale("log"); a.set_ylim(.025, 30); a.set_yticks([.03, .1, .3, 1, 3, 10, 30], ["0.03", "0.1", "0.3", "1", "3", "10", "30"]); a.minorticks_off(); xax(a); a.legend(frameon=False, loc="upper right"); a.set_ylabel("power (1 at 1 au)"); a.set_title("Power of the same film at another place (space cell, 450 K limit)", loc="left", fontsize=9.5, color=ink)
    b = ax[1]; b.axhspan(-10, 10, color="#f3f3f3", lw=0); b.axhspan(-5, 5, color="#e4e4e4", lw=0); b.axhline(0, color=mut, lw=.8)
    for n, c in zip(("space 3-layer", "silicon", "thin film"), col): b.plot(x, 100*cv[n]["own"], color=c, lw=2, label=n)
    b.set_ylim(-30, 30); b.set_ylabel("line minus physics, %"); b.set_xlabel("distance from the Sun, au"); b.legend(frameon=False, loc="lower right", title="line uses the cell's own heat loss", title_fontsize=8.5, alignment="left"); b.set_title("Error of the straight line (grey: 5% and 10%)", loc="left", fontsize=9.5, color=ink); xax(b)
    fig.align_ylabels(); [fig.savefig(os.path.join(HERE, "fig_K."+e), dpi=200, bbox_inches="tight") for e in ("pdf", "png")]; plt.close(fig)
    fig, a = plt.subplots(figsize=(5.8, 4.5)); xs = np.geomspace(.3, 1.6, 200); k = np.interp(np.log(xs), np.log(x), r["K"]); lev = [.1, .2, .5, 1, 2]; ramp = ["#84b9f3", "#519ced", "#338ced", "#191919", "#0f4a96"]
    a.fill_between(xs, np.minimum(.95/k, 1)*100, 100, color="#cce3fd", lw=0)
    lab = {.1: "1/10", .2: "1/5", .5: "1/2", 1: "1 (same cost)", 2: "2"}; at = {.1: 1.36, .2: 1.36, .5: 1.24, 1: .80, 2: .40}
    for c, q in zip(lev, ramp):
        y = 95*c/k; m = y <= 100; a.plot(xs[m], y[m], color=ink if c == 1 else "#2370cd", lw=2.4 if c == 1 else 1.3)
        yy = np.interp(at[c], xs, y); a.text(at[c], yy, lab[c], fontsize=8.5, color=ink, ha="center", va="center", bbox=dict(fc="#cce3fd" if c > 1 else "white", ec="none", pad=1.2))
    for y, t, tx, ty in ((5.3, "our relay 5%", 1.10, 1.6), (39, "good parts 39%", .305, 40.4)): a.axhline(y, color=mut, lw=1, ls=(0, (2, 2))); a.text(tx, ty, t, color=mut, fontsize=8.5)
    a.axvline(L1, color=mut, lw=.8); a.text(L1*.985, 1.6, "L1", ha="right", color=mut, fontsize=8.5); a.text(.315, 84, "far wins at\nthe same cost", color=ink, fontsize=9)
    xax(a, .3, 1.6); a.set_ylim(0, 100); a.set_xlabel("place of the collector, au"); a.set_ylabel("share kept by the long link, %"); a.set_title("Border between near and far. Number on a line: the most that\n1 m² of far film may cost, if 1 m² of near film costs 1", loc="left", fontsize=9.5, color=ink)
    [fig.savefig(os.path.join(HERE, "fig_map."+e), dpi=200, bbox_inches="tight") for e in ("pdf", "png")]; plt.close(fig)

if __name__ == "__main__":
    import time; t = time.time(); o = main(); print("done in %.0f s" % (time.time()-t))
