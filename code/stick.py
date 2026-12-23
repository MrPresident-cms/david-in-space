#!/usr/bin/env python3
"""P-05: how hard does the rolled film stick after four months, and what does each boom feel?
Physics model with random inputs. S = value from a source (see stick.json), C = calculated, G = our guess.
Run: python3 stick.py [n] [out.json]"""
import sys, math, json
import numpy as np
from statistics import NormalDist
pi, e0 = math.pi, 8.854e-12
rng = np.random.default_rng(5)
CLUTCH = 40.                                   # N on each boom, the old limit. New plan (point 4.10): 58 N at full length
FILMS = {                                      # film area in the roll, boom length (C)
    'large 245 m': dict(A=245.**2-49.4**2, L=245/2**.5),
    'large 205 m': dict(A=205.**2-49.4**2, L=205/2**.5),
    'small 49 m':  dict(A=49.**2-144., L=49/2**.5)}
def B_of(f, end=1.):                           # metres of peel line that one boom pays for at its peak
    # Work = G x (all film area). Four booms, each travels L. Opened area grows with length squared, so the peak is twice the mean.
    return 2*f['A']/(4*f['L'])/end             # end<1: the pack opens only in the last part of the way
U = lambda a, b, n: rng.uniform(a, b, n)
LU = lambda a, b, n: np.exp(rng.uniform(math.log(a), math.log(b), n))
q = lambda x: [float(f'{v:.3g}') for v in np.percentile(x, [5, 50, 95])]
pct = lambda m: round(float(np.mean(m))*100, 1)
def Dbend(t, E): return E*t**3/12/(1-.33**2)
def free_radius(h, D, w): return (8*D*h*h/w)**.25     # C: a grain of height h holds a film of stiffness D away up to this radius. Clamped round plate pushed at its centre: energy 8 pi D h^2/a^2, so w = 8 D h^2/a^4

def inputs(n):
    d = {}
    d['Tw'] = LU(8, 60, n)                                                # N per metre of width. Book: 20/1.25 = 16. Top: 56.5 is S (NASA roll-up array)
    r = LU(.15, .66, n); h = .0127                                        # m of roll for one turn (C)
    d['P'] = (d['Tw']*np.log(.66/r)/h + 20)*(1+U(20, 180, n)*U(20, 40, n)*U(40e-6, 100e-6, n))   # turns add up; warm roll swells against stack stiffness 20 to 180 x pressure (179 is S)
    d['Pg'] = LU(1e3, 30e3, n)                                            # own weight on the ground with a level axis; 30 kPa at the drum (C)
    d['time'] = U(3.5, 12, n)*30*86400                                    # flight plus months in store, G
    d['w'] = U(.066, .125, n)                                             # J/m2, two like faces that truly touch. 0.066 (PE) and 0.122 (PET, 2 x 61.2 mJ/m2) are S
    d['k'] = LU(1, 4, n)                                                  # G extra loss while peeling
    d['t'] = U(13e-6, 18e-6, n); d['E'] = U(4e9, 8e9, n)
    d['hp'] = LU(.4e-6, 2.5e-6, n)                                        # height of the high grains. S: five highest 1.5 to 1.9 um on 7 and 12 um PET
    d['np'] = LU(1, 200, n)*1e6                                           # G high grains on each m2 (1 to 200 on each mm2)
    d['P0'] = U(161e3, 408e3, n)                                          # S: pressure scale at which the gap closes
    d['eta'] = LU(.02, 1, n)                                              # G true contact inside a clinging patch
    d['m'] = U(.03, .12, n)                                               # G contact grows with time^m
    d['tacky'] = rng.random(n) < .25                                      # S/G: station wings, 1 of the first 4 stuck
    d['fg'] = LU(1e-4, .03, n)                                            # G share of the area with open glue or soft layer
    d['Gg'] = LU(1, 200, n)                                               # J/m2. Top: 203 N/m for a metal layer bonded on film (S), rest G
    d['Tr'] = U(40, 60, n); d['pe'] = U(0, .6, n)                         # roll temperature, C (project). G: glue sticks more with pressure^pe and twice as much each 10 degrees
    d['sig'] = np.minimum(rng.lognormal(math.log(30e-6), 1.2, n), 854e-6) # C/m2. Top 854 is S (PTFE on iron, vacuum); like faces should charge less, G
    d['net'] = LU(.05, 1, n)                                              # G share not balanced on one strip
    d['V'] = LU(500, 20e3, n)                                             # G volt at which a floating strip leaks or arcs
    d['float'] = rng.random(n) < .5                                       # G metal in a strip loose from the hub?
    d['deff'] = U(1.5e-6, 7.8e-6, n)                                      # m, insulation between two metals / its constant (C)
    d['load'] = U(8, 14, n); d['fric'] = U(3, 14, n)                      # N, as in solve2/weight.py
    d['end'] = U(.35, 1, n)                                               # G opened during the last 35 to 100% of the way
    d['boom'] = rng.lognormal(0, .25, (4, n))                             # G booms differ
    d['miss'] = U(0, .05, n); d['left'] = d['tacky'] & (rng.random(n) < .2); d['reach'] = LU(.02, .3, n)   # G: places without dots; glue that slips past the check; glue taller than a dot
    return d

def pull(d, f, fix=()):
    D = Dbend(d['t'], d['E'])/2; P, Pg = d['P'], d['Pg']                  # two films bend
    if 'low' in fix: P, Pg = np.minimum(P, 500.), Pg*.1
    P = np.maximum(P, Pg); creep = (d['time']/60)**d['m']
    rough = np.minimum(1, P/250e6*creep)*d['w']*d['k']                    # 1 real touching of rough faces: pressure / hardness
    sq = 1-np.minimum(P/d['P0'], .95)
    bare = np.exp(-d['np']*pi*free_radius(d['hp']*sq, D, d['w'])**2)      # 2 clinging: places that no grain holds open (random places)
    if 'rough' in fix: bare = bare*np.exp(-30e6*pi*free_radius(1.5e-6*sq, D, d['w'])**2)
    top = 0.
    if 'dots' in fix: bare = bare*d['miss']; top = .018*d['eta']*d['w']*d['k']
    cling = np.minimum(1, bare*d['eta']*creep**.5)*d['w']*d['k'] + top
    glue = np.where(d['left'] if 'noglue' in fix else d['tacky'], np.minimum(d['fg']*(P/5e3)**d['pe']*2**(((20. if 'cool' in fix else d['Tr'])-50)/10), .3)*(d['reach'] if 'dots' in fix else 1.)*d['Gg'], 0)   # 3 glue
    fl = d['float'] & ('wired' not in fix)                                # 4 charge: part bound to the metal behind it, plus the unbalanced part if that metal floats
    stat = d['sig']**2*d['deff']/2/e0 + np.where(fl, .5*d['sig']*d['net']*np.minimum(d['V'], d['sig']*d['net']*.05/e0), 0)
    G = rough+cling+glue+stat; stick = G*B_of(f)/(np.maximum(d['end'], .8) if 'even' in fix else d['end'])*d['boom']; small = f['L'] < 50
    base = d['load']*(.8 if small else 1)+d['fric']*(.35 if small else 1) # small sail: film pull 10 N, guide 4 N (weight.py)
    return dict(G=G, rough=rough, cling=cling, glue=glue, stat=stat, stick=stick, total=base+stick, base=base)

def fit(x, lim=CLUTCH):                                                   # log-normal with the same middle and the same chance above 40 N
    m = float(np.median(x)); p = min(max(float(np.mean(x > lim)), 1e-6), .49); return round(m, 1), round(math.log(lim/m)/NormalDist().inv_cdf(1-p), 3)
def retry(F, lim):                                                        # rule of missionlab.js: two new tries, each x 0.55 to 1.05
    for _ in range(2): F = np.where(F > lim, F*U(.55, 1.05, F.shape), F)
    return F
FIX = {'as drawn': (), 'low pressure (20 N or less, roll stands on its axis)': ('low',), 'roll kept at 20 C': ('cool',), 'strips let go one by one, evenly': ('even',), 'rougher film': ('rough',), 'metal wired to the hub': ('wired',), 'no open glue': ('noglue',), 'spacer dots': ('dots',), 'dots + wire': ('dots', 'wired'), 'wire + no glue, no dots': ('wired', 'noglue'), 'choice: dots + wire + no open glue': ('dots', 'wired', 'noglue')}
CH = 'choice: dots + wire + no open glue'

def results(n=100000):
    d = inputs(n); O = {'n': n, 'B': {}}
    print('peak metres of peel line for each boom: opens evenly / only in the last 35% of the way')
    for k, f in FILMS.items(): O['B'][k] = (round(B_of(f)), round(B_of(f, .35))); print(f'  {k:12s} {B_of(f):6.0f} {B_of(f,.35):6.0f} m.  0.122 J/m2 everywhere gives {.122*B_of(f):.1f} to {.122*B_of(f,.35):.1f} N')
    for fn, f in FILMS.items():
        print('\n'+fn); O[fn] = {}
        for nm, fx in FIX.items():
            r = pull(d, f, fx); F = r['total']; m, s = fit(F.ravel())
            o = dict(G=q(r['G']), stick_N=q(r['stick']), total_N=q(F), above40=pct(F > 40), above58=pct(F > 58), one_of_4_above40=pct(F.max(0) > 40), one_of_4_above40_after_retries=pct(retry(F, 40.).max(0) > 40), one_of_4_above58_after_retries=pct(retry(F, 58.).max(0) > 58), median_N=m, log_spread=s)
            O[fn][nm] = o; print(f"  {nm:52s} G {o['G']} stick {o['stick_N']} total {o['total_N']} | boom >40 {o['above40']}% >58 {o['above58']}% | 1 of 4 after retries >40 {o['one_of_4_above40_after_retries']}% >58 {o['one_of_4_above58_after_retries']}% | fit {m}, {s}")
    f = FILMS['large 245 m']; r = pull(d, f); F = r['total'][0]
    O['parts'] = {k: q(r[k]) for k in ('rough', 'cling', 'glue', 'stat')}; print('\nJ/m2 by cause:', O['parts']); O['without'] = {}
    for k in ('rough', 'cling', 'glue', 'stat'): O['without'][k] = pct(r['base']+(r['G']-r[k])*B_of(f)/d['end']*d['boom'][0] > 40)
    print('  chance above 40 N:', pct(F > 40), 'and without one cause:', O['without'])
    from scipy.stats import spearmanr
    rk = {k: round(float(spearmanr(d[k], F).statistic), 2) for k in ('Tw', 'Pg', 'time', 'w', 'k', 't', 'hp', 'np', 'eta', 'tacky', 'fg', 'Gg', 'Tr', 'sig', 'net', 'V', 'float', 'end', 'load', 'fric')}; O['rank'] = dict(sorted(rk.items(), key=lambda a: -abs(a[1]))); print('  rank correlation:', O['rank'])
    b95 = np.percentile(r['base'], 95); O['Gpass'] = {'even': round(float((40-np.median(r['base']))/B_of(f)), 3), 'bad': round(float((40-b95)/B_of(f, .35)), 3)}; print('most stick under 40 N, J/m2:', O['Gpass'], 'base', q(r['base'])); O['base'] = q(r['base'])
    O['G_to_chance'] = {}
    for g in (.01, .02, .03, .05, .1, .2, .5): x = r['base']+g*B_of(f)/d['end']*d['boom']; O['G_to_chance'][str(g)] = (round(float(np.median(x)), 1), pct(x > 40), pct(x > 58)); print(f'  measured {g} J/m2: middle, % above 40, % above 58:', O['G_to_chance'][str(g)])
    D = Dbend(15.5e-6, 6e9); a = free_radius(20e-6, D/2, .125); s = .4e-3; nd = 1/s/s; ad = pi*(30e-6)**2; g = nd*ad*20e-6*1300*1e3
    O['dots'] = dict(free_mm=round(a*1e3, 2), need_on_mm2=round(1/(pi*a*a)/1e6, 2), use_on_mm2=nd/1e6, g_m2=round(g, 2), kg={k: round(g*v['A']/1e3, 1) for k, v in FILMS.items()}, touch_pct=round(nd*ad*100, 2), sag_um={P: round(.0058*P*1e3*s**4/D*1e6, 1) for P in (2, 10, 30)}, MPa={P: round(P*1e3/(nd*ad)/1e6, 2) for P in (2, 10, 30)}); print('dots', O['dots'])
    pw = 3/(pi*a*a)*2200*pi*(20e-6)**3/6*1e3; net = .0479/12*4882.4-8.8; O['other_kg'] = dict(powder_g_m2=round(pw, 3), powder=round(pw*f['A']/1e3, 1), net_g_m2=round(net, 1), net=round(net*f['A']/1e3), embossed=round(10.7*f['A']/1e3)); print('other spacers', O['other_kg'])
    i = 1e-4*f['A']/5400; O['charge'] = dict(area_m2_s=round(f['A']/5400, 1), mA_at_100uC=round(i*1e3, 2), uA_half_strip=round(i/624*1e6, 2), mW_1Mohm_184V=round(184**2/1e6*1e3), J_m2={f'{x*1e6:.0f}': dict(wired=float(f'{x*x*5e-6/2/e0:.2g}'), floating_5kV_30pct=float(f'{.5*x*.3*5e3:.2g}'), Pa=round(x*x/2/e0)) for x in (1e-5, 3e-5, 1e-4, 8.54e-4)}); print('charge', O['charge'])
    def step(F, lim):                                                     # F: 4 x n, same sums as step 8 of missionlab.js
        R = retry(F, lim).max(0); weak = 124*U(.35, 1, R.shape); fold = np.minimum(R, lim)+10 > weak; st = ~fold & (R > lim); lost = st & (U(.15, .85, R.shape) < .5); return dict(sticks_lost=pct(lost), boom_folds=pct(fold), partly_open=pct(st & ~lost))
    O['step8'] = {'old guess 22 N, 0.55': step(rng.lognormal(math.log(22), .55, (4, n)), 40.)}
    for nm in ('as drawn', CH):
        F = pull(d, f, FIX[nm])['total']; m, s_ = fit(F.ravel()); O['step8'][nm+', booms alike'] = step(F, 40.); O['step8'][nm+', drawn one by one'] = step(rng.lognormal(math.log(m), s_, (4, n)), 40.); O['step8'][nm+', limit 58'] = step(F, 58.); O['step8'][nm+', one draw for the craft x small spread 0.1 for each boom'] = step(rng.lognormal(math.log(m), s_, n)*rng.lognormal(0, .1, (4, n)), 40.)
    x = pull(d, f)['G']*f['A']; O['energy_J'] = q(x); print('energy to part all layers, J:', O['energy_J']); O['spool_share_pct'] = round(2.5/B_of(f)*100, 1); print('share of the stick that a driven spool could take over, %:', O['spool_share_pct'])
    print('mission step 8'); [print('  ', k, v) for k, v in O['step8'].items()]
    O['old_above40'] = pct(rng.lognormal(math.log(22), .55, n) > 40); print('old guess above 40 N, one boom:', O['old_above40'])
    # how much the guesses matter: shift one guess, all else the same
    O['shift'] = {}
    for nm, k, v in (('glue sticks in 1 of 20 crafts, not 1 of 4', 'tacky', rng.random(n) < .05), ('glue sticks in 1 of 2', 'tacky', rng.random(n) < .5), ('charge 3 x higher', 'sig', np.minimum(d['sig']*3, 854e-6)), ('charge 3 x lower', 'sig', d['sig']/3), ('10 x fewer grains', 'np', d['np']/10), ('10 x more grains', 'np', d['np']*10), ('strips always float', 'float', np.ones(n, bool))):
        e = {**d, k: v}; 
        if k == 'tacky': e['left'] = v & (rng.random(n) < .2)
        O['shift'][nm] = (pct(pull(e, f)['total'] > 40), pct(pull(e, f, FIX[CH])['total'] > 40)); print('  if', nm, ': above 40 N as drawn / with the choice', O['shift'][nm])
    return O
if __name__ == '__main__':
    O = results(int(sys.argv[1]) if len(sys.argv) > 1 else 100000)
    if len(sys.argv) > 2: json.dump(O, open(sys.argv[2], 'w'), indent=1)
