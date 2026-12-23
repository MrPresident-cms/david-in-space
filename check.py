"""Checks an answer to one of the problems.   python3 check.py solutions/P-04/your-name.json
Three results: "breaks physics", "possible, but not there yet", "reaches the goal". The check is simple on purpose.
It cannot say that something will work. It only says that the numbers do not fight with nature or with the goal.
"Breaks physics" also covers "lighter than anybody can believe": the list LIMITS says where each lower limit comes from.
All limits are set far below our own design, so a clever idea is not stopped. Tests: python3 tests/test_check.py"""
import json, math, sys, os
SB, SUN, K0 = 5.670374e-8, 1361., 273.15
# ------------------------------------------------------------ the lower limits. If you can show that one is wrong, tell us.
W0 = 205.                 # m, width of the film of today
FILM = 2.8                # g for each m2: plain plastic of 2 micrometres (2 micrometres x 1,400 kg/m3)
FIFTH = {'booms': 840, 'body': 980, 'laser_frame': 980, 'power': 2790, 'control': 240}   # kg, our own drawing (Rev F). The limit is one fifth
ENGINE = 2.1 / .17        # kg for each newton of push: the argon engine that flies on Starlink, figures of its maker, without its electronics
BRAKE, TRIP = 400., 50.   # m/s of braking and days, the kindest numbers of our own paths
EXHAUST = 50000.          # m/s, twice as fast as that Starlink engine
TANK = .03                # kg of tank for each kg of argon
HEAT = 660e3              # W that the laser frame of the 205 m film must lose
SKIN = .5                 # kg for each m2 of glowing surface, so 1 kg for each m2 of a wing that glows on both faces
STEP = 5.                 # degrees that the plate must be warmer than the wing, so that heat flows by itself
PUMP = 1.                 # kg of heat pump for each kW that it moves or uses
TAKES = .2                # share of sunlight that a wing takes in, when the answer does not say it. At least .05
SHADE = W0**2             # m2 of shade behind the film
MOST_KW = SUN * W0**2 * .95 * .20 / 1000     # kW, all the electricity of the film
LIMITS = [
 ('P-01', 'Film', '2.8 g for each m²', 'Calculated: plain plastic of 2 micrometres, without solar cells'),
 ('P-01', 'Booms, body, laser frame, power, control', 'One fifth of our own drawing, smaller for a smaller film', 'Our guess, from the weights of the design book (Rev F, page 1.5)'),
 ('P-01', 'Engines', 'The push to brake by 400 m/s in 50 days, at 2.1 kg for each 0.17 N', 'Documented by the maker: the argon engine of Starlink. The braking and the days come from our model'),
 ('P-01', 'Argon', 'Enough to brake by 400 m/s with an exhaust of 50 km/s', 'Our model for the braking. The exhaust is twice as fast as the Starlink engine, our guess'),
 ('P-01', 'Tanks', '3% of the argon', 'Our guess. A very cold tank in our old drawing had 4%, the gas bottles of today have 69%'),
 ('P-01', 'Cooling', 'A perfect black surface of 120 °C that loses 0.66 MW (less for a smaller film), at 0.5 kg for each m²', 'The surface is calculated. The heat comes from our model, the weight for each m² is our guess'),
 ('P-02', 'Days of push', 'Not more than the days of the trip', 'Logic'),
 ('P-02', 'Power', 'Not more than all the electricity of the film, 10.9 MW', 'Calculated: 1,361 W/m² × 205 m × 205 m × 95% covered × 20% solar cells (our model)'),
 ('P-04', 'Weight', '0.5 kg for each m² of glowing surface, so 1 kg for each m² of a wing that glows on both faces', 'Our guess: as much as aluminium of 0.4 mm, with nothing for liquid and pipes. The panels in our model weigh 2.5 to 3.5 kg'),
 ('P-04', 'Warmth of the plate', 'At least 5 degrees warmer than the wing', 'Our guess. In our own drawing it is 29 degrees'),
 ('P-04', 'Heat pump, if there is one', '1 kg for each kW that it moves or uses, and at least the power of a perfect pump', 'The power is calculated, the weight is our guess. Our own table counts 3 to 6 kg'),
 ('P-04', 'Sunlight on the wing', 'Wings of up to 42,025 m² can hide behind the film. What is larger, or what you call sunlit, takes in 20% of 1,361 W/m²', 'The shade is geometry. The 20% is our guess, you can write your own number')]
def two_jobs(a, names):   # a part may be missing if another part does its job. Then the robot cannot judge it, and a person must look
    j = a.get('parts_that_do_two_jobs', {})
    if not isinstance(j, dict) or any(k not in names or not str(v).strip() for k, v in j.items()): raise ValueError('"parts_that_do_two_jobs" must say for each missing part which other part does its job. Possible here: ' + ', '.join(sorted(names)))
    return {k: str(v)[:200] for k, v in j.items()}
def person(j, out): 
    if j: out['a person must look'] = 'the limit is not used for: ' + ', '.join(sorted(j)) + '. The robot cannot say “reaches the goal” here'
def num(a, k, lo=0, hi=1e12):
    v = a.get(k)
    if not isinstance(v, (int, float)) or isinstance(v, bool) or not math.isfinite(v): raise ValueError(f'"{k}" must be a number')
    if not lo <= v <= hi: raise ValueError(f'"{k}" must be between {lo:g} and {hi:g}')
    return float(v)
def p01(a):
    parts = a.get('parts_kg')
    if not isinstance(parts, dict) or not parts: raise ValueError('"parts_kg" must be a list of parts with their weight')
    need = {'film', 'booms', 'body', 'engines', 'tanks', 'laser_frame', 'cooling', 'power', 'control'}
    miss = need - set(parts)
    if miss: raise ValueError('these parts are missing: ' + ', '.join(sorted(miss)))
    dry = sum(num(parts, k, 0, 1e5) for k in parts); w = num(a, 'film_width_m', 1, 5000); g = num(parts, 'film') / w**2 * 1000
    bad = [f'the film would weigh {g:.1f} g for each m², and plain plastic of 2 micrometres already weighs 2.8'] if g < 2.8 else []
    ar, wide = num(a, 'argon_kg', 0, 1e5), num(a, 'package_width_m', .5, 30); pack = dry * 1.15 + ar + 400
    s = w / W0; least = {k: v / 5 * (s**2 if k == 'power' else min(1, s)) for k, v in FIFTH.items()}
    least['engines'] = ENGINE * dry * BRAKE / (TRIP * 86400); least['tanks'] = TANK * ar; least['cooling'] = SKIN * HEAT * s**2 / (SB * (120 + K0)**4)
    j = two_jobs(a, set(least)); need_ar = dry * (math.exp(BRAKE / EXHAUST) - 1)
    bad += [f'"{k}" weighs {num(parts, k):.0f} kg. For a film of {w:.0f} m we believe nothing below {v:.0f} kg' for k, v in least.items() if k not in j and num(parts, k) < v]
    if ar < need_ar and 'engines' not in j: bad.append(f'{ar:.0f} kg of argon cannot brake {dry/1000:.1f} t by {BRAKE:.0f} m/s. Even a very fast exhaust needs {need_ar:.0f} kg')
    out = {'all parts': f'{dry/1000:.2f} t', 'package with 15% reserve, argon and ring': f'{pack/1000:.2f} t', 'width of the package': f'{wide:.1f} m'}; person(j, out)
    light = [k for k, v in FIFTH.items() if num(parts, k) < v / 2 * min(1, s)]
    if light and not bad: out['look closely'] = 'less than half as heavy as in our own drawing: ' + ', '.join(light)
    return bad, out, pack <= 14900 and w >= 205 and wide <= 4.6 and not j, pack
def p02(a):
    dry, ar, days, ve, kw, n, brake = num(a, 'dry_kg', 100), num(a, 'argon_kg', 1), num(a, 'arrival_day', 1, 5000), num(a, 'exhaust_speed_m_s', 1000, 100000), num(a, 'power_kW', 1), num(a, 'engine_efficiency', .01, 1), num(a, 'days_of_push', .1, 5000)
    dv = ve * math.log((dry + ar) / dry); jet = .5 * ar * ve**2 / (brake * 86400) / 1000; bad = []
    if jet > kw * n: bad.append(f'the exhaust carries {jet:.0f} kW, and the engines have only {kw*n:.0f} kW')
    if brake > days: bad.append(f'the engines cannot push for {brake:.0f} days in a trip of {days:.0f} days')
    if kw > MOST_KW: bad.append(f'the whole film of 205 m makes only about {MOST_KW:.0f} kW of electricity')
    if days < 20: bad.append('just below escape speed the way to 1.5 million km takes at least about three weeks')
    out = {'change of speed': f'{dv:.0f} m/s', 'power in the exhaust': f'{jet:.0f} kW'}
    if not bad and dv < 400: out['doubt'] = 'our paths need about 400 to 480 m/s of braking, so explain what else slows the craft down'
    return bad, out, ar <= 600 and days <= 35 and dry >= 12000 and 'doubt' not in out, days
def p04(a):
    Q, A, T, e, v, Tf, kg, Tp = num(a, 'heat_W', 1), num(a, 'glowing_surface_m2', .1), num(a, 'surface_temperature_C', -200, 3000) + K0, num(a, 'emissivity', .01, 1), num(a, 'share_of_view_blocked_by_film', 0, 1), num(a, 'film_temperature_C', -200, 200) + K0, num(a, 'total_kg', .1), num(a, 'plate_temperature_C', -200, 3000) + K0
    pump = num(a, 'heat_pump_W', 0) if 'heat_pump_W' in a else 0; j = two_jobs(a, {'surface'}); bad = []
    wing, takes = A / 2, num(a, 'share_of_sunlight_taken_in', .05, 1) if 'share_of_sunlight_taken_in' in a else TAKES     # the surface is counted on both faces, the Sun sees one
    lit = max(wing - SHADE, wing * (num(a, 'share_in_sunlight', 0, 1) if 'share_in_sunlight' in a else 0)); sun = takes * SUN * lit
    out = e * SB * A * (T**4 - v * Tf**4) - sun
    if out < (Q + pump) * .995: bad.append(f'the surface can lose {out/1e6:.2f} MW, and you need {(Q+pump)/1e6:.2f} MW' + (f'. Sunlight brings in {sun/1e6:.2f} MW' if sun else ''))
    lift = max(0, T + STEP - Tp)
    if pump < Q * lift / Tp: bad.append(f'heat does not flow by itself from a plate of {Tp-K0:.0f} °C to a wing of {T-K0:.0f} °C, it needs a step of at least {STEP:.0f} degrees. A perfect heat pump would need {Q*lift/Tp/1000:.0f} kW')
    least = (0 if 'surface' in j else SKIN * A) + (PUMP * (Q + pump) / 1000 if pump else 0)
    if kg < least: bad.append(f'{A:.0f} m² of surface{" and the heat pump" if pump else ""} cannot weigh only {kg:.1f} kg. We believe nothing below {least:.0f} kg')
    o = {'heat that leaves': f'{out/1e6:.2f} MW', 'weight': f'{kg/1000:.2f} t', 'sunlight': f'{sun/1e6:.2f} MW taken in' if sun else 'none, we believe that the wings stand in the shade of the film'}; person(j, o)
    return bad, o, Q >= 6.6e5 and Tp <= 393.2 and kg <= 2000 and not j, kg
CHECK = {'P-01': p01, 'P-02': p02, 'P-04': p04}
def run(path):
    pid = os.path.basename(os.path.dirname(os.path.abspath(path)))
    if pid not in CHECK: return pid, 'people decide', [], {}, None, {}
    if os.path.getsize(path) > 200000: raise ValueError('the file is too large')
    a = json.load(open(path, encoding='utf-8'))
    for k in ('name', 'idea', 'where_do_the_numbers_come_from'):
        if not str(a.get(k, '')).strip(): raise ValueError(f'"{k}" is empty')
    bad, out, goal, score = CHECK[pid](a)
    return pid, 'breaks physics' if bad else 'reaches the goal' if goal else 'possible, but not there yet', bad, out, score, a
if __name__ == '__main__':
    code = 0
    for p in sys.argv[1:]:
        try: pid, res, bad, out, _, _ = run(p)
        except Exception as e: print(f'### {os.path.basename(p)}\n**Cannot read it:** {e}\n'); code = 1; continue
        print(f'### {pid}: {os.path.basename(p)}\n**Result: {res}**\n'); [print('- ' + b) for b in bad]; [print(f'- {k}: {v}') for k, v in out.items()]; print()
    sys.exit(code)
