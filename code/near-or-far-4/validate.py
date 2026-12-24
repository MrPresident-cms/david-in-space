"""Compare paper Eq. 1 and the link chain with data.json. Standard library only. python3 validate.py
Constants are those of paper/model.py; nothing is fitted. READ THE LABELS: the data are provisional."""
import json, math, os
D = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data.json')))
T0, G_SPACE, G_SI, S0 = 320., .0022, .0045, 1361.
def K(x, g=G_SPACE): C = x**-2; return C*(1 - g*T0*(C**.25 - 1))
def stats(e):
    n = len(e); return f'n={n}  mean {100*sum(e)/n:+.0f}%  RMS {100*math.sqrt(sum(v*v for v in e)/n):.0f}%  from {100*min(e):+.0f}% to {100*max(e):+.0f}%'
def table(rows):
    out = []
    print(f"{'':22}{'from':>6}{'to au':>7}{'published':>11}{'Eq.1':>7}{'1/r2':>7}   age of the far value")
    for r in rows:
        a, b = r['x1_au'], r['x2_au']; g = G_SI if r['cell'].startswith('silicon') else G_SPACE
        o = r['P2_W']/r['P1_W']; k = K(b, g)/K(a, g)/o - 1; k0 = K(b)/K(a)/o - 1; q = (a/b)**2/o - 1; out.append((r, k, k0, q))
        print(f"{r['craft']:22}{a:6.2f}{b:7.2f}{o:11.4f}{k:+7.0%}{q:+7.0%}   {r.get('age', 'not known')}" + (f"   [with 0.22%/K: {k0:+.0%}]" if g == G_SI else '') +
              (f"   [with {r['P2_low_W']} W: {(k+1)*r['P2_W']/r['P2_low_W']-1:+.0%}, {(q+1)*r['P2_W']/r['P2_low_W']-1:+.0%}]" if 'P2_low_W' in r else ''))
    return out
print('PROVISIONAL. Errors are formula / published - 1. Eq.1 uses 0.45%/K for silicon, 0.22%/K for the others.\n')
print('A1. NUMBERS SEEN BY THE LEAD IN SEARCH TEXT (3 craft; no row is new against new)')
w = table(D['A_seen'])
print('  Eq.1:', stats([v[1] for v in w])); print('  1/r2:', stats([v[3] for v in w])); print('  Eq.1 with 0.22%/K for all:', stats([v[2] for v in w]))
print('\nA2. FROM MEMORY, UNCHECKED. Not in the statistics, not for the paper'); table(D['A_from_memory'])
print('\nCell temperature, T = 320 K * C^(1/4)')
for t in D['A_temperature']: print(f"  {t['what']:20} published {t['T_K']:.0f} K  formula {T0*t['x_au']**-.5:.0f} K")
print('\nInside 1 au: rows with seen numbers:', sum(r['x2_au'] < 1 for r in D['A_seen']))
for T in (450., 423.):
    c = (T/T0)**4; k = c*(1 - G_SPACE*(T - T0)); print(f"  if the film must stay below {T:.0f} K: tilt starts at {c**-.5:.2f} au, highest K {k:.2f}, break-even {.95/k:.0%}")
g = G_SPACE*T0; print('  Eq.1 = (1+g T0) C - g T0 C^(5/4), the form of Landis 2023 Eq. 14.8; same to 1e-9:', max(abs(K(x) - ((1+g)*x**-2 - g*x**-2.5)) for x in (.3, .5, .72, 1, 3, 5)) < 1e-9)
print('\nB. MEASURED LINKS against the chains of the paper (DC far -> DC at the relay: our design 0.143, good parts 0.39)')
for b in D['B_parts_and_links']:
    e = '   ?' if b['efficiency'] is None else f"{b['efficiency']:4.0%}"; print(f"  {e}  {b['part']:28} {b['what'][:70]}  [{b['kind']}; {b['confidence']}]")
print('\nC. FULL SYSTEMS near the Earth: W to the grid per m2 of sunlit area. Paper constants, nothing fitted')
K_L1 = K(.99); own = 251.8/K_L1*.90*(.60*.82*.74); good = 300./K_L1*.60
print(f'  paper: our design {own:.0f} W/m2, good parts {good:.0f} W/m2')
for s in D['C_systems']:
    p = s['grid_W']/s['sunlit_area_m2']; c = s['cell_efficiency']; ch = f"{p/(S0*c):.2f}" if c else '?'
    print(f"  {s['system']:44}{p:5.0f} W/m2   our design {own/p-1:+.0%}  good parts {good/p-1:+.0%}  inside: {own <= p <= good}   chain after the cell {ch}")
print(f'  chain after the cell in the paper: our design {.90*.60*.82*.74:.2f}, good parts 0.60')
print('  All four stand at x = 1, so K = 1: they test the chain, NOT the far/near ratio G.')
