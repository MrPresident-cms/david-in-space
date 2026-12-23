"""Checks an answer to one of the problems.   python3 check.py solutions/P-04/your-name.json
Three results: "breaks physics", "possible, but not there yet", "reaches the goal". The check is simple on purpose.
It cannot say that something will work. It only says that the numbers do not fight with nature or with the goal."""
import json, math, sys, os
SB, G0 = 5.670374e-8, 9.80665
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
    return bad, {'all parts': f'{dry/1000:.2f} t', 'package with 15% reserve, argon and ring': f'{pack/1000:.2f} t', 'width of the package': f'{wide:.1f} m'}, pack <= 14900 and w >= 205 and wide <= 4.6, pack
def p02(a):
    dry, ar, days, ve, kw, n, brake = num(a, 'dry_kg', 100), num(a, 'argon_kg', 1), num(a, 'arrival_day', 1, 5000), num(a, 'exhaust_speed_m_s', 1000, 100000), num(a, 'power_kW', 1), num(a, 'engine_efficiency', .01, 1), num(a, 'days_of_push', .1, 5000)
    dv = ve * math.log((dry + ar) / dry); jet = .5 * ar * ve**2 / (brake * 86400) / 1000; bad = []
    if jet > kw * n: bad.append(f'the exhaust carries {jet:.0f} kW, and the engines have only {kw*n:.0f} kW')
    if days < 20: bad.append('just below escape speed the way to 1.5 million km takes at least about three weeks')
    out = {'change of speed': f'{dv:.0f} m/s', 'power in the exhaust': f'{jet:.0f} kW'}
    if not bad and dv < 400: out['doubt'] = 'our paths need about 400 to 480 m/s of braking, so explain what else slows the craft down'
    return bad, out, ar <= 600 and days <= 35 and dry >= 12000 and 'doubt' not in out, days
def p04(a):
    Q, A, T, e, v, Tf, kg, Tp = num(a, 'heat_W', 1), num(a, 'glowing_surface_m2', .1), num(a, 'surface_temperature_C', -200, 3000) + 273.15, num(a, 'emissivity', .01, 1), num(a, 'share_of_view_blocked_by_film', 0, 1), num(a, 'film_temperature_C', -200, 200) + 273.15, num(a, 'total_kg', .1), num(a, 'plate_temperature_C', -200, 3000) + 273.15
    out = e * SB * A * (T**4 - v * Tf**4); pump = num(a, 'heat_pump_W', 0) if 'heat_pump_W' in a else 0; bad = []
    if out < (Q + pump) * .995: bad.append(f'the surface can lose {out/1e6:.2f} MW, and you need {(Q+pump)/1e6:.2f} MW')
    if Tp <= T and pump < Q * (T - Tp) / Tp: bad.append(f'heat does not flow from a plate of {Tp-273.15:.0f} °C to a wing of {T-273.15:.0f} °C by itself. A perfect heat pump would need {Q*(T-Tp)/Tp/1000:.0f} kW')
    return bad, {'heat that leaves': f'{out/1e6:.2f} MW', 'weight': f'{kg/1000:.2f} t'}, Q >= 6.6e5 and Tp <= 393.2 and kg <= 2000, kg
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
