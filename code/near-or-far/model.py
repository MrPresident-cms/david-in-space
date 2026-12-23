"""Near or far? One clean model for a film collector that beams its power home. Arc One paper, 23 December 2026.
numpy only, seeded, reads no file. python3 model.py -> model_out.json. Civil power only. A beam is one number here: the share that arrives.
Labels: measured = measured by others; calculated = our sum or design file; guess = our guess.
(memory) = the source was found by title only or not at all, the value was not read in it. Check it before you publish."""
import json, math, os, time
import numpy as np
T_START = time.time(); SEED = 20261223; N_MC = 200000

# ============ 1. CONSTANTS: value, label, source ============
CONST = dict(
 S0   =(1361.,     'measured',  'sunlight at 1 au, W/m2, textbook value'),
 AU   =(1.495979e11,'measured', 'm, textbook value'),
 RE   =(6.371e6,   'measured',  'radius of the Earth, m, textbook value'),
 RSUN =(6.957e8,   'measured',  'radius of the Sun, m, textbook value'),
 LSUN =(3.828e26,  'measured',  'output of the Sun, W, textbook value'),
 SB   =(5.670374e-8,'measured', 'heat radiation constant, W/m2/K4'),
 LAND =(1.49e14,   'measured',  'land area of the Earth, m2, textbook value (memory)'),
 D    =(1.5e9,     'measured',  'distance Earth to balance point, m, rounded textbook value'),
 XBAL =(.99,       'calculated','place of the balance point in au, 1 - D/AU, rounded'),
 ALB  =(.30,       'measured',  'share of sunlight the Earth throws back; CERES papers say about 0.29 (memory), Stephens et al. 2015, The albedo of Earth, found by title'),
 WORLD=(3.62e12,   'calculated','mean world electric power 2025, W: 31,750 TWh / 8,766 h, total worked out from shares in Ember Global Electricity Review 2026'),
 P_OWN=(251.8,     'calculated','DC electricity per m2 of film at the balance point, W: design book, 10.546 MW / 41,881 m2'),
 A_OWN=(41881.,    'calculated','lit area of one 205 m collector, m2, design book'),
 AR_OWN=(785398.,  'calculated','light receiver of the relay, 1 km wide disc, m2, design book'),
 M_OWN=(14.96e3,   'calculated','start mass of one collector, kg, design book, 14.3 to 15.6 t'),
 SR_OWN=(.32,      'guess',     'relay, kg per m2, 0.2 to 0.6, project file near_far.py'),
 SN_OWN=(.53,      'guess',     'finished near panel with microwave sender, kg per m2, 0.35 to 1.5, project file near_far.py'),
 T0   =(320.,      'calculated','film temperature at 1 au, K: 70% of the light becomes heat, both sides radiate with 0.8. Design book: 324 K'),
 GAM  =(.0022,     'measured',  'cells lose this share per K, space cells (memory; data sheets ZTJ and XTJ Prime found by title). Silicon type 0.0045 (memory)'),
 TLIM =(450.,      'guess',     'highest film temperature, K'),
 F    =(.95,       'guess',     'share of full sunlight a near film uses in a high orbit. 0.64 = flat panel that always faces the Earth, 0.99 = panel that turns'),
 LOSS_OWN=(1/(.82*.74)-1,'calculated','extra heat near the ground per W delivered: 82% of the microwaves arrive in the field, 74% becomes grid power, design book'),
 LOSS_GOOD=(.20,   'guess',     'the same for good parts, 0.14 to 0.25'),
 DOWN_OWN=(.60*.82*.74,'calculated','electricity at the relay to grid, design book'),
 DOWN_GOOD=(.60,   'guess',     'the same for good parts. The 1975 test by Brown and Dickinson reached about 54% from DC to DC (memory, report found by title)'),
 GRID_OWN=(.4958e6,'calculated','electricity to the grid from one collector, W, design book, 0.435 to 0.536 MW'),
 FIELD_R=(1800., 'calculated','radius of our ground field, m, project file near_far.py'),
 LOOP_W=(1.05e8, 'calculated','our loop round the balance point swings this far to each side, m, project file research/solve2/trip.json'),
 LOOP_H=(.87e8,  'guess',     'and this far up and down if the loop is left open, 0.70 to 1.05'),
 HEAT  =(.70,    'guess',     'share of the sunlight on a film that leaves it as infrared, half to each side'),
 P_GOOD=(300.,     'guess',     'DC electricity per m2 of film at the balance point with good cells, W'),
)
C = {k: v[0] for k, v in CONST.items()}
# beam chain = electricity on the far film -> electricity at the relay, divided by the same wiring loss at home
CHAIN = {
 'our design': dict(sender=.85*.90*.60*.91*.97*.85/.90, caught=.75, receiver=.50, down=C['DOWN_OWN'], loss=C['LOSS_OWN'], p=C['P_OWN'],
     label='calculated', source='design book chain; 0.90 for the wiring of a near panel is a guess'),
 'good parts': dict(sender=.95*.70*.90, caught=.95, receiver=.689, down=C['DOWN_GOOD'], loss=C['LOSS_GOOD'], p=C['P_GOOD'],
     label='guess', source='laser 0.70: bars with 70% by title (SPIE 9733); receiver 0.689: Fraunhofer ISE record by title, a small laboratory cell; supply 0.95, optics 0.90, caught 0.95 are guesses'),
}
RANGE = {   # low, middle, high for the ranges (triangles). All widths are guesses.
 'our design': dict(chain=(.877, 1., 1.08), why='design book: 0.435 / 0.496 / 0.536 MW on the ground'),
 'good parts': dict(sender=(.50, .5985, .72), caught=(.85, .95, .99), receiver=(.55, .689, .80), why='low: laboratory records lose something at full size. High: some more progress'),
 'F': (.64, .95, .99), 'GAM': (.0012, .0022, .0045), 'TLIM': (370., 450., 550.), 'T0': (308., 320., 330.), 'W': (.5, 1., 3.),
 'LOSS any': (.15, .25, .65), 'LOSS our design': (.50, .648, .80), 'LOSS good parts': (.14, .20, .25), 'ALB': (.28, .30, .31), 'D': (1.45e9, 1.5e9, 1.65e9), 'LIMB': (0., .65)}
MASS = {    # low, middle, high; drawn evenly on a log scale
 'film':     (.10, .22, .50, 'guess', 'film, booms and body, kg per m2. Caltech design value 0.16 for the tile with cells and microwaves, arXiv 2206.08373 (project file power.json)'),
 'laser':    (.50, 1.6, 5.0, 'guess', 'laser sender with its cooling, kg per kW of electricity put in. Our design book: (2.1 t tiles + 3.5 t cooling) / 8.07 MW = 0.69'),
 'receiver': (.30, 1.5, 8.0, 'guess', 'light receiver on the relay with cooling, kg per kW of electricity made. Our own relay with 24 collectors: 7.7'),
 'microwave':(.30, 1.2, 5.0, 'guess', 'microwave sender, kg per kW of electricity put in. The whole near station: 0.63 kg/kW for the Caltech design, 1.1 to 1.8 for 5,900 to 10,000 t and 2 GW on the ground (NASA OTPS 2024, project file)'),
 'exhaust':  (15., 25., 40., 'guess', 'speed of the engine jet, km/s, for a slow spiral towards the Sun')}

rng = np.random.default_rng(SEED)
tri = lambda t: rng.triangular(*t[:3], N_MC)
logu = lambda t: np.exp(rng.uniform(math.log(t[0]), math.log(t[2]), N_MC))
OUT = {}
def num(v, n=3):
    if isinstance(v, dict): return {str(k): num(x, n) for k, x in v.items()}
    if isinstance(v, (list, tuple, np.ndarray)): return [num(x, n) for x in v]
    if isinstance(v, (str, bool)) or v is None: return v
    return float(f'{float(v):.{n}g}')
def R(mid, draws, fn):      # one result: middle inputs, then the range that holds 8 of 10 tries
    lo, hi = np.quantile(np.asarray(draws, float), (.1, .9)); return dict(mid=num(mid, 4), lo=num(lo), hi=num(hi), fn=fn)
def X(mid, fn, **k): return dict(mid=num(mid, 4), fn=fn, **k)   # exact inside the model, no range

# ============ 2. FORMULAS ============
def cell(CC, T0, g): return np.maximum(0., 1 - g*T0*(CC**.25 - 1))
def light_used(x, T0, g, Tlim):          # suns the film takes; closer than its limit it is tilted
    return np.minimum(x**-2., np.minimum((Tlim/T0)**4, (.8*(1 + 1/(g*T0)))**4))
def gain(x, T0=C['T0'], g=C['GAM'], Tlim=C['TLIM']):    # K: electricity per m2 out there / at home, before the beam
    c = light_used(np.asarray(x, float), T0, g, Tlim); return c*cell(c, T0, g)
def eff(ch): return ch['sender']*ch['caught']*ch['receiver']
def G_area(x, eps, f=C['F'], **k): return gain(x, **k)*eps/f
def eps_min(x, f=C['F'], **k): return f/gain(x, **k)
def caught(Ar, share0=.75, Ar0=C['AR_OWN']): return 1 - np.exp(math.log(1 - share0)*Ar/Ar0)     # best case for round openings, fixed sender
def G_N(N, r, core, f, w=1.): return core/f*caught(r*C['A_OWN'])*N/(N + w*r)                      # r = receiver area / film area of one craft
def heat_cap_W(dF): return dF*4*math.pi*C['RE']**2
# Senders are sized for full sunlight, also on a near film that is badly turned: kind to the far road.
def G_mass(K, eps, f, p, s, mL, mR, mM, mu):
    pf = p/1e3*K; far = (s + mL*pf)/mu + (mR + mM)*eps*pf; near = s + mM*p/1e3
    return (eps*pf/far)/(f*p/1e3/near)
def mu_trip(x, ve): return np.exp(-29.785*(x**-.5 - 1)/ve) if x < .985 else np.ones_like(np.asarray(ve, float))
# --- shade ---
def spot(d): return d*C['RSUN']/(C['AU'] - d)          # picture of the Sun that light through one small piece of film makes at the Earth, radius, m
def share_hits_earth(theta_deg, d=C['D'], u=0., nr=240, nph=360):
    """Straight rays from every part of the Sun's disc through the film. Share that meets the Earth. u = dark edge of the Sun (0 = even disc)."""
    r = (np.arange(nr) + .5)/nr; ph = (np.arange(nph) + .5)/nph*2*np.pi; rr, pp = np.meshgrid(r, ph, indexing='ij')
    w = rr*(1 - u*(1 - np.sqrt(1 - rr**2))); P = np.stack([np.full_like(rr, C['AU']), C['RSUN']*rr*np.cos(pp), C['RSUN']*rr*np.sin(pp)], -1)
    out = []
    for th in np.atleast_1d(theta_deg):
        Fm = np.array([d, d*math.tan(math.radians(th)), 0.]); v = P - Fm
        c = np.cross(np.broadcast_to(Fm, v.shape), v); dist = np.linalg.norm(c, axis=-1)/np.linalg.norm(v, axis=-1)
        out.append(float((w*(dist < C['RE'])).sum()/w.sum()))
    return np.array(out)
def share_two_circles(theta_deg, d=C['D']):             # the same for an even Sun, as the overlap of two circles
    a, b = C['RE'], spot(d); q = d*math.tan(math.radians(theta_deg))*C['AU']/(C['AU'] - d)
    if q >= a + b: return 0.
    if q <= abs(a - b): return min(1., (a/b)**2)
    A = a*a*math.acos((q*q + a*a - b*b)/(2*q*a)) + b*b*math.acos((q*q + b*b - a*a)/(2*q*b)) - .5*math.sqrt((-q+a+b)*(q+a-b)*(q-a+b)*(q+a+b))
    return A/(math.pi*b*b)
def share_axis(d, u):                                   # on the line, with a dark edge
    r2 = np.minimum(1., (C['RE']/spot(d))**2); return (r2*(1-u)/2 + u*(1 - (1 - r2)**1.5)/3)/((1-u)/2 + u/3)
def sun_at(d): return C['S0']*(C['AU']/(C['AU'] - d))**2
def kept_back(share, d=C['D'], alb=C['ALB']): return sun_at(d)*share*(1 - alb)           # W the Earth does not absorb, per m2 of film
def loop_share(ay, az, d=C['D']): return (C['RE']*(1 - d/C['AU']))**2/(math.pi*ay*az)     # mean share on an open loop: y and z swing with two different periods

# ============ 3. DRAWS ============
f_, g_, Tl_, T0_, w_ = tri(RANGE['F']), tri(RANGE['GAM']), tri(RANGE['TLIM']), tri(RANGE['T0']), tri(RANGE['W'])
eps_ = {'our design': eff(CHAIN['our design'])*tri(RANGE['our design']['chain']),
        'good parts': tri(RANGE['good parts']['sender'])*tri(RANGE['good parts']['caught'])*tri(RANGE['good parts']['receiver'])}
loss_ = {k: tri(RANGE['LOSS '+k]) for k in CHAIN}
alb_, d_, u_ = tri(RANGE['ALB']), tri(RANGE['D']), rng.uniform(*RANGE['LIMB'], N_MC)
s_, mL_, mR_, mM_, ve_ = [logu(MASS[k]) for k in ('film', 'laser', 'receiver', 'microwave', 'exhaust')]
PLACES = {'balance point 0.99 au': C['XBAL'], '0.72 au': .72, '0.50 au': .50, '0.39 au': .39}

# ============ 4. RESULTS ============
def r1_area():
    o = {'chain': {}, 'G_per_m2': {}, 'gain_K': {n: R(gain(x), gain(x, T0_, g_, Tl_), 'gain') for n, x in PLACES.items()}}
    for n, ch in CHAIN.items():
        e = eff(ch); o['chain'][n] = R(e, eps_[n], 'eff'); t = {p: R(G_area(x, e), G_area(x, eps_[n], f_, T0=T0_, g=g_, Tlim=Tl_), 'G_area') for p, x in PLACES.items()}
        t['best distance'] = R(G_area(.05, e), G_area(.05, eps_[n], f_, T0=T0_, g=g_, Tlim=Tl_), 'G_area'); o['G_per_m2'][n] = t
    o['best_distance_au'] = R((C['T0']/C['TLIM'])**2, light_used(.05, T0_, g_, Tl_)**-.5, 'light_used')
    o['threshold_balance_point'] = {f'near film uses {int(100*f)}% of the sunlight': X(eps_min(C['XBAL'], f), 'eps_min') for f in (.99, .95, .64)}
    o['threshold_balance_point_range'] = R(eps_min(C['XBAL']), eps_min(C['XBAL'], f_, T0=T0_, g=g_, Tlim=Tl_), 'eps_min')
    top = {n: eff(CHAIN[n])*RANGE['our design']['chain'][2] if n == 'our design' else math.prod(RANGE[n][k][2] for k in ('sender', 'caught', 'receiver')) for n in CHAIN}
    o['balance_point_every_input_at_its_best_end'] = {n: {f'near film uses {int(100*f)}%': X(G_area(C['XBAL'], e, f), 'G_area') for f in (.95, .64)} for n, e in top.items()}
    gs = {'0.12%/K': .0012, '0.22%/K (space cell)': .0022, '0.30%/K': .0030, '0.45%/K (silicon type)': .0045}
    o['threshold_best_distance'] = {f'{T} K': {k: num(eps_min(.05, g=g, Tlim=float(T))) for k, g in gs.items()} for T in (370, 400, 450, 500, 550)}
    o['threshold_by_place_450K'] = {p: {k: num(eps_min(x, g=g)) for k, g in gs.items()} for p, x in PLACES.items()}
    xs = np.round(np.arange(.30, 1.0001, .01), 3); o['curve'] = dict(au=num(xs), eps=[.14, .25, .39, .60], G=[num(G_area(xs, e), 5) for e in (.14, .25, .39, .60)])
    return o
def r2_mass():
    m = {k: v[1] for k, v in MASS.items()}; o = {}
    for n, ch in CHAIN.items():
        o[n] = {p: R(G_mass(gain(x), eff(ch), C['F'], ch['p'], m['film'], m['laser'], m['receiver'], m['microwave'], float(mu_trip(x, m['exhaust']))),
                     G_mass(gain(x, T0_, g_, Tl_), eps_[n], f_, ch['p'], s_, mL_, mR_, mM_, mu_trip(x, ve_)), 'G_mass') for p, x in PLACES.items()}
    import itertools
    best = lambda f: max(float(G_mass(gain(C['XBAL']), .72*.99*.80, f, C['P_GOOD'], a, b, c, d, 1.)) for a, b, c, d in itertools.product(*[(MASS[k][0], MASS[k][2]) for k in ('film', 'laser', 'receiver', 'microwave')]))
    o['balance_point_every_input_at_its_best_end'] = {f'near film uses {int(100*f)}%': X(best(f), 'G_mass') for f in (.95, .64)}
    e = eff(CHAIN['our design']); pr = C['P_OWN']*e*.90                              # W at the relay per m2 of far film
    far = 24*C['A_OWN']*pr/(24*C['M_OWN'] + C['SR_OWN']*C['AR_OWN']); near = C['P_OWN']*.90*C['F']/C['SN_OWN']
    lo = rng.triangular(.35, .53, 1.5, N_MC); sr = rng.triangular(.2, .32, .6, N_MC); mo = rng.triangular(14.33e3, 14.96e3, 15.59e3, N_MC)
    fd = 24*C['A_OWN']*C['P_OWN']*.90*eps_['our design']/(24*mo + sr*C['AR_OWN']); nd = C['P_OWN']*.90*f_/lo
    o['our own craft, 24 of them with their relay, against 24 near panels'] = R(far/near, fd/nd, 'r2_mass')
    o['relay_receiver_kg_per_kW_own_24'] = X(C['SR_OWN']*C['AR_OWN']/(24*C['A_OWN']*pr/1e3), 'r2_mass')
    o['kg_ranges'] = {k: dict(low=v[0], middle=v[1], high=v[2], label=v[3], source=v[4]) for k, v in MASS.items()}
    return o
def r3_number():
    Ns = np.unique(np.concatenate([np.round(np.geomspace(1, 1e6, 25)), [24, 1000, 5000, 1e5]])); r = np.geomspace(.005, 4e4, 700); o = {}
    M = 3000; ix = slice(0, M)
    for n, ch in CHAIN.items():
        core = gain(C['XBAL'])*ch['sender']*ch['receiver']; mid = [G_N(N, r, core, C['F']) for N in Ns]
        core_ = gain(C['XBAL'], T0_, g_, Tl_)[ix]*eps_[n][ix]/ch['caught']; dr = [G_N(N, r[None, :], core_[:, None], f_[ix][:, None], w_[ix][:, None]).max(1) for N in Ns]
        pick = {int(N): dict(best_G=R(mid[i].max(), dr[i], 'G_N'), receiver_over_film=num(r[mid[i].argmax()])) for i, N in enumerate(Ns) if int(N) in (1, 10, 24, 100, 1000, 5000, 10000, 100000, 1000000)}
        o[n] = dict(best=pick, ceiling=R(core/C['F'], core_/f_[ix], 'G_N'), curve=dict(N=[int(v) for v in Ns], mid=num([a.max() for a in mid]), lo=num([np.quantile(a, .1) for a in dr]), hi=num([np.quantile(a, .9) for a in dr])))
    c0 = CHAIN['our design']; r0 = C['AR_OWN']/C['A_OWN']; o['our own relay size, 24 collectors'] = X(G_N(24, r0, gain(C['XBAL'])*c0['sender']*c0['receiver'], C['F']), 'G_N')
    o['relay size over film size, our own'] = X(r0, 'r3_number'); return o
def r4_planet():
    A = 4*math.pi*C['RE']**2; o = dict(per_W_m2={}, land={})
    for l in (0., .15, .25, C['LOSS_OWN']): o['per_W_m2'][f'extra heat {l:.2f} W per W'] = dict(TW=num(heat_cap_W(1)/(1+l)/1e12), share_of_Sun=num(heat_cap_W(1)/(1+l)/C['LSUN']), fn='heat_cap_W')
    l_ = rng.uniform(.15, .65, N_MC); o['TW_for_1_W_m2'] = R(heat_cap_W(1)/(1 + RANGE['LOSS any'][1])/1e12, heat_cap_W(1)/(1+l_)/1e12, 'heat_cap_W'); o['share_for_1_W_m2'] = R(heat_cap_W(1)/(1 + RANGE['LOSS any'][1])/C['LSUN'], heat_cap_W(1)/(1+l_)/C['LSUN'], 'heat_cap_W')
    cap = lambda a: C['S0']*(1-a)*math.pi*C['RE']**2
    o['hard_cap'] = dict(heat_TW=R(cap(C['ALB'])/1e12, cap(alb_)/1e12, 'r4_planet'), share_of_Sun=R(cap(C['ALB'])/C['LSUN'], cap(alb_)/C['LSUN'], 'r4_planet'), W_m2=num(C['S0']*(1-C['ALB'])/4))
    o['sunlight_on_Earth_share'] = X(C['S0']*math.pi*C['RE']**2/C['LSUN'], 'r4_planet')
    o['world_today'] = dict(TW=num(C['WORLD']/1e12), share_of_Sun=num(C['WORLD']/C['LSUN']), W_m2_if_all_beamed={n: num(C['WORLD']*(1+c['loss'])/A) for n, c in CHAIN.items()}, times_below_1_W_m2=num(heat_cap_W(1)/(1 + RANGE['LOSS any'][1])/C['WORLD']), fn='r4_planet')
    E1 = heat_cap_W(1)/(1 + RANGE['LOSS any'][1])
    for q in (6., 23., 70., 230.): o['land'][f'{q:.0f} W/m2'] = dict(TW_on_1pct_of_land=num(.01*C['LAND']*q/1e12), km2_for_world_electricity=num(C['WORLD']/q/1e6), share_of_land_world=num(C['WORLD']/q/C['LAND']), share_of_land_for_1_W_m2=num(E1/q/C['LAND']), fn='r4_planet')
    o['our_field_W_m2_with_24'] = X(24*C['GRID_OWN']/(math.pi*C['FIELD_R']**2), 'r4_planet'); return o
def r5_shade():
    A = 4*math.pi*C['RE']**2; o = {}; o['spot_radius_km'] = X(spot(C['D'])/1e3, 'spot')
    o['edge_angle_deg'] = R(edge(C['D']), edge(d_), 'edge')
    ax = share_axis(d_, u_); o['share_on_axis'] = R(share_axis(C['D'], 0.), ax, 'share_axis'); o['share_on_axis_dark_edge_0.6'] = X(share_axis(C['D'], .6), 'share_axis')
    kb_ = kept_back(ax, d_, alb_); heat = {n: c['p']*eff(c)*(.90 if n == 'our design' else 1.)*c['down']*(1+c['loss']) for n, c in CHAIN.items()}
    grid = {n: heat[n]/(1+c['loss']) for n, c in CHAIN.items()}; hd = {n: grid[n]*eps_[n]/eff(CHAIN[n])*(1+loss_[n]) for n in CHAIN}
    o['grid_W_per_m2'] = {n: R(grid[n], grid[n]*eps_[n]/eff(CHAIN[n]), 'r5_shade') for n in CHAIN}; o['heat_W_per_m2'] = {n: R(heat[n], hd[n], 'r5_shade') for n in CHAIN}
    o['by_angle'] = {}
    for th in (0., .1, .25, .4, .5, 1., 2., 5., 10.):
        sh = float(share_hits_earth(th)[0]); k = kept_back(sh); o['by_angle'][f'{th:g}'] = dict(share=num(sh), share_dark_edge=num(share_hits_earth(th, u=.6)[0]), kept_back_W_m2=num(k), over_heat={n: num(k/heat[n]) for n in CHAIN}, fn='share_hits_earth, kept_back')
    k0 = kept_back(share_axis(C['D'], 0.))
    aa = np.linspace(0, .52, 521); ka = np.array([kept_back(share_two_circles(t)) for t in aa]); o['angle_where_shade_equals_heat_deg'] = {n: X(aa[(ka > heat[n]).sum() - 1], 'share_two_circles') for n in CHAIN}
    o['kept_back_axis_W_m2'] = R(k0, kb_, 'kept_back'); o['kept_back_over_heat_axis'] = {n: R(k0/heat[n], kb_/hd[n], 'r5_shade') for n in CHAIN}
    o['film_share_on_axis_that_cancels_heat'] = {n: R(heat[n]/k0, hd[n]/kb_, 'r5_shade') for n in CHAIN}
    ay = C['LOOP_W']; az = rng.uniform(.70e8, 1.05e8, N_MC); lm = loop_share(ay, C['LOOP_H']); o['own_loop'] = dict(angle_deg=num(math.degrees(math.atan(ay/C['D']))), mean_share=R(lm, loop_share(ay, az, d_), 'loop_share'), kept_back_W_m2=R(kept_back(lm), kept_back(loop_share(ay, az, d_), d_, alb_), 'loop_share'),
        over_heat={n: R(kept_back(lm)/heat[n], kept_back(loop_share(ay, az, d_), d_, alb_)/hd[n], 'loop_share') for n in CHAIN})
    o['round_loop_where_shade_equals_heat_km'] = {n: X(C['RE']*(1-C['D']/C['AU'])*math.sqrt(sun_at(C['D'])*(1-C['ALB'])/(math.pi*heat[n]))/1e3, 'loop_share') for n in CHAIN}
    def case(area, n): return dict(film_km2=num(area/1e6), collectors_205m=num(area/C['A_OWN']), grid_W=num(area*grid[n]), kept_back_W=num(area*k0), heat_W=num(area*heat[n]), all_on_the_line_W_m2=num(-area*k0/A), heat_W_m2=num(area*heat[n]/A),
        own_loop_W_m2=num(-area*kept_back(lm)/A), share_of_sunlight_blocked=num(area*k0/(1-C['ALB'])/(C['S0']*math.pi*C['RE']**2)), fn='r5_shade')
    o['meaning'] = {n: {**{f'{N:,} collectors of 205 m': case(N*C['A_OWN'], n) for N in (1, 24, 5000)}, "today's world electricity": case(C['WORLD']/grid[n], n), 'shade of 1 W/m2': case(A/k0, n)} for n in CHAIN}
    o['shade_of_1_W_m2_collectors'] = R(A/k0/C['A_OWN'], A/kb_/C['A_OWN'], 'r5_shade')
    # film near the Earth that always faces the Sun, spread evenly over a shell: it stands before the Earth for the share q, and sends q of its own infrared down
    o['near_film'] = {}
    for n, r in (('36,000 km', 4.2164e7), ('1,000 km', C['RE']+1e6), ('500 km', C['RE']+5e5)):
        q = (1 - math.sqrt(1 - (C['RE']/r)**2))/2; o['near_film'][n] = dict(share_of_time_before_Earth=num(q), kept_back_W_m2=num(C['S0']*(1-C['ALB'])*q), own_infrared_to_Earth_W_m2=num(C['S0']*C['HEAT']*(1-q)*q), fn='r5_shade')
    o['far_film_own_infrared_W_m2'] = X(sun_at(C['D'])*C['HEAT']*.5*(C['RE']/C['D'])**2, 'r5_shade')
    th = np.round(np.arange(0, 1.0001, .02), 3); o['curve'] = dict(angle_deg=num(th), kept_back=num(kept_back(share_hits_earth(th))), kept_back_dark_edge=num(kept_back(share_hits_earth(th, u=.6))))
    return o
def edge(d): return np.degrees(np.arctan((C['RE'] + spot(d))*(1 - d/C['AU'])/d))        # sideways angle where the last shade misses the Earth
def r6_far_wins():
    o = {}; K0 = gain(C['XBAL'])
    X_ = np.linspace(.999, .05, 20000)
    for n, ch in CHAIN.items():
        e = eff(ch); ok = G_area(X_, e) > 1
        o[n] = dict(closer_in_pays_inside_au=X(X_[ok.argmax()], 'G_area') if ok.any() else dict(mid=None, fn='G_area', note='nowhere: best G is %.2f' % G_area(.05, e)),
            shaded_user_f_below=R(K0*e, gain(C['XBAL'], T0_, g_, Tl_)*eps_[n], 'r6_far_wins'), user_farther_out_beyond_au=R(math.sqrt(C['F']/(K0*e)), np.sqrt(f_/(gain(C['XBAL'], T0_, g_, Tl_)*eps_[n])), 'r6_far_wins'))
    o['information'] = {p: R(gain(x)/C['F'], gain(x, T0_, g_, Tl_)/f_, 'r6_far_wins') for p, x in PLACES.items()}
    return o
def r7_tests():
    r = {}
    r['1 link and G']   = num(1.0167*.1435/.95, 4)
    r['2 threshold at 450 K'] = num(.95/((450/320)**4*(1-.0022*130)), 4)
    r['3 24 collectors, own relay'] = num(1.0167*.1435/.95*24/(24+18.75), 4)
    r['4 1 W/m2 in TW'] = num(4*math.pi*C['RE']**2/1.25/1e12, 4); r['5 shade W per m2'] = num(1389*(6371/7047)**2*.70, 4); r['6 edge angle'] = num(math.degrees((6371+7047)*.98997/1.5e6), 4)
    return r
def check_ranges(o, path=''):
    if isinstance(o, dict) and not isinstance(o.get('mid'), list):
        if 'lo' in o and 'mid' in o and not o['lo']*.999 <= o['mid'] <= o['hi']*1.001: print('middle value outside its range:', path, o)
        for k, v in o.items(): check_ranges(v, path+'/'+str(k))
def self_tests():
    for th in (0., .1, .25, .4, .5, .6): assert abs(share_hits_earth(th)[0] - share_two_circles(th)) < 4e-3
    assert abs(share_axis(C['D'], 0.) - share_two_circles(0.)) < 1e-9 and abs(share_axis(C['D'], .6) - share_hits_earth(0., u=.6)[0]) < 4e-3
    a, b = 1.05e8, .87e8; t = np.random.default_rng(1).uniform(0, 2*np.pi, (2, 400000)); q = np.hypot(a*np.sin(t[0]), b*np.sin(t[1])); g = np.linspace(0, 1.5e7, 151); s = share_hits_earth(np.degrees(np.arctan(g/C['D'])), nr=100, nph=120)
    m = np.interp(q, g, s, right=0.).mean(); assert abs(m/loop_share(a, b) - 1) < .08, m
    return dict(rays_against_two_circles='within 0.004', loop_by_random_places_over_formula=num(m/loop_share(a, b)))

if __name__ == '__main__':
    OUT['self_tests'] = self_tests()
    for name, fn in (('1_area', r1_area), ('2_mass', r2_mass), ('3_number', r3_number), ('4_planet', r4_planet), ('5_shade', r5_shade), ('6_far_wins', r6_far_wins), ('7_tests', r7_tests)): OUT[name] = fn()
    check_ranges(OUT)
    OUT['constants'] = {k: dict(value=num(v[0], 7), label=v[1], source=v[2]) for k, v in CONST.items()}; OUT['chains'] = num(CHAIN); OUT['ranges'] = {k: v for k, v in RANGE.items()}
    OUT['about'] = dict(seed=SEED, tries=N_MC, seconds=num(time.time()-T_START), range='10 to 90% of the tries, inside our own ranges, not chances in the world')
    json.dump(OUT, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'model_out.json'), 'w'), indent=1); print('done', OUT['about'], OUT['self_tests'])
