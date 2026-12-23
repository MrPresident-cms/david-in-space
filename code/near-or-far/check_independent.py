"""Independent check. Does not import model.py. Standard library only, other methods where we could: random rays, step-by-step sums, search. python3 check_independent.py"""
import json, math, os, random
random.seed(5); M = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'model_out.json'))); rows = []
def row(name, mine, model): rows.append((name, mine, model, mine/model - 1)); print(f'{name:58s} {mine:12.4g} {model:12.4g} {100*(mine/model-1):+6.1f}%')
# 1 one collector, watt by watt: sun on the film -> electricity at the relay, against a panel of the same size at the relay
dc = 10.546e6; w = dc
for step in (.85, .90, .60, .91, .97, .85, .75, .50): w *= step
near = dc/1.0167*.90*.95; row('G per m2, our design, balance point', w/near, M['1_area']['G_per_m2']['our design']['balance point 0.99 au']['mid'])
# 2 threshold: go inward in small steps, solve the film temperature from the heat balance, stop at 450 K
best = 0.
for i in range(7000):
    x = 1 - i*1e-4; T = 320*x**-.5
    if T > 450: break
    best = max(best, x**-2*(1 - .0022*(T - 320)))
row('smallest beam efficiency that can pay, 450 K film', .95/best, M['1_area']['threshold_best_distance']['450 K']['0.22%/K (space cell)'])
# 3 best G for 24 collectors: plain search over the width of the receiver
def g24(D):
    A = math.pi*D*D/4; c = 1 - .25**(A/785398.); chain = .85*.9*.6*.91*.97*.85/.9*.5*c; film = 24*41881.; return 1.0167*chain*film/(.95*(film + A))
row('best G per m2 with 24 collectors', max(g24(d) for d in range(50, 3000, 2)), M['3_number']['our design']['best']['24']['best_G']['mid'])
# 4 share of the Sun for 1 W/m2: through the sunlight on the Earth, not through its area in m2
row('share of the Sun as electricity for 1 W/m2', (6.371e6/1.495979e11)**2/1361/1.25, M['4_planet']['share_for_1_W_m2']['mid'])
# 5 shade on the line and at 0.25 degrees: random rays from random places on the Sun
def rays(th, n=400000):
    d, AU, hit = 1.5e9, 1.495979e11, 0; y = d*math.tan(math.radians(th))
    for _ in range(n):
        r, a = 6.957e8*math.sqrt(random.random()), 2*math.pi*random.random(); s = d/(AU - d)
        hit += math.hypot(y + (y - r*math.cos(a))*s, r*math.sin(a)*s) < 6.371e6
    return hit/n
k = 1361/(1 - 1.5e9/1.495979e11)**2*.70; s0 = rays(0)
row('sunlight kept back, on the line, W per m2', k*s0, M['5_shade']['kept_back_axis_W_m2']['mid']); row('the same at 0.25 degrees', k*rays(.25), M['5_shade']['by_angle']['0.25']['kept_back_W_m2'])
# 6 heat for each m2 from the design book, and collectors for 1 W/m2 of shade
heat = .4958e6/41881/(.82*.74); row('kept back / heat, our design', k*s0/heat, M['5_shade']['kept_back_over_heat_axis']['our design']['mid'])
row('collectors on the line for 1 W/m2 of shade', 4*math.pi*6.371e6**2/(k*s0)/41881, M['5_shade']['shade_of_1_W_m2_collectors']['mid'])
# 7 open loop: walk 400 years on a loop with two periods (177.7 and 184 days, memory), count the shade; amplitudes as in the model
tot = n = 0; q0 = 6.371e6; sp = 1.5e9*6.957e8/(1.495979e11 - 1.5e9)
def overlap(q):
    a, b = q0, sp
    if q >= a + b: return 0.
    if q <= b - a: return (a/b)**2
    return (a*a*math.acos((q*q+a*a-b*b)/(2*q*a)) + b*b*math.acos((q*q+b*b-a*a)/(2*q*b)) - .5*math.sqrt((-q+a+b)*(q+a-b)*(q-a+b)*(q+a+b)))/(math.pi*b*b)
for i in range(4*146000):
    t = i*.25; y, z = 1.05e8*math.sin(2*math.pi*t/177.7), .87e8*math.sin(2*math.pi*t/184.0 + 1); tot += overlap(math.hypot(y, z)*1.0101); n += 1
row('mean share of blocked light from the Earth, open loop', tot/n, M['5_shade']['own_loop']['mean_share']['mid'])
# 8 per kg, our own craft with relay
far = 24*w*1/(24*14960 + .32*785398); nr = dc/41881*.90*.95/.53; row('G per kg, our own 24 with relay', far/nr, M['2_mass']['our own craft, 24 of them with their relay, against 24 near panels']['mid'])
# memory check against known work: Angel 2006 as we remember it, 1.8% less light at 1.85 million km, about 4.7 million km2, about 10% of the light still passes
d = 1.85e9; sp2 = d*6.957e8/(1.495979e11 - d); need = .018*math.pi*6.371e6**2*1361/(1361/(1 - d/1.495979e11)**2*(6.371e6/sp2)**2*.9)
print(f'Angel 2006 (numbers from memory): our geometry needs {need/1e12:.1f} million km2, remembered 4.7'); ok = all(abs(r[3]) < .05 for r in rows); print('all within 5%:', ok)
json.dump(dict(rows=[dict(name=r[0], check=float(f'{r[1]:.4g}'), model=r[2], difference_percent=round(100*r[3], 2)) for r in rows], all_within_5_percent=ok, angel_area_million_km2=round(need/1e12, 2)), open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'check_independent.json'), 'w'), indent=1)
