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
    return bad, {'all parts': f'{dry/1000:.2f} t', 'with 20% reserve': f'{dry*1.2/1000:.2f} t'}, dry * 1.2 <= 14700 and w >= 245, dry * 1.2
def p02(a):
    dry, ar, days, ve, kw, n = num(a, 'dry_kg', 100), num(a, 'argon_kg', 1), num(a, 'push_days', 1, 5000), num(a, 'exhaust_speed_m_s', 1000, 100000), num(a, 'power_kW', 1), num(a, 'engine_efficiency', .01, 1)
    v0 = math.sqrt(3.986004e14 / (6378e3 + 2000e3)); dv = ve * math.log((dry + ar) / dry); jet = .5 * ar * ve**2 / (days * 86400) / 1000; bad = []
    if dv < (math.sqrt(2) - 1) * v0: bad.append(f'the argon gives {dv:.0f} m/s, and leaving the Earth from 2,000 km takes at least {(math.sqrt(2)-1)*v0:.0f} m/s, even with one hard push')
    if jet > kw * n: bad.append(f'the exhaust carries {jet:.0f} kW, and the engines have only {kw*n:.0f} kW')
    out = {'change of speed': f'{dv:.0f} m/s', 'power in the exhaust': f'{jet:.0f} kW'}
    if not bad and dv < .85 * v0: out['doubt'] = f'a slow spiral usually needs about {.9*v0:.0f} m/s, so explain how you save'
    return bad, out, ar <= 4700 and days <= 100 and dry >= 14700 and 'doubt' not in out, ar
def p03(a):
    m, heat, days, use, extra, area = num(a, 'argon_at_start_kg', 1), num(a, 'heat_leak_W', 0), num(a, 'days', 1), num(a, 'argon_used_for_push_kg', 0), num(a, 'extra_parts_kg', 0), num(a, 'tank_surface_m2', .1)
    boil = heat * days * 86400 / 161000; left = m - use - boil * num(a, 'share_of_boiled_gas_lost', 0, 1); bad = []
    if area < 4.836 * (m / 1395) ** (2 / 3): bad.append('no tank with so little surface can hold this much argon')
    out = {'boiled': f'{boil:.0f} kg', 'left on the last day': f'{left:.0f} kg', 'heat leak': f'{heat/area:.2f} W for each m²'}
    if heat / area < .3 and not a.get('cooling_machine_W'): out['doubt'] = 'less than 0.3 W for each m² is better than most real blankets around small tanks, so show where the number comes from'
    return bad, out, left >= 100 and days >= 119 and extra <= 60 and 'doubt' not in out, -left
def p04(a):
    Q, A, T, e, v, Tf, kg, Tp = num(a, 'heat_W', 1), num(a, 'glowing_surface_m2', .1), num(a, 'surface_temperature_C', -200, 3000) + 273.15, num(a, 'emissivity', .01, 1), num(a, 'share_of_view_blocked_by_film', 0, 1), num(a, 'film_temperature_C', -200, 200) + 273.15, num(a, 'total_kg', .1), num(a, 'plate_temperature_C', -200, 3000) + 273.15
    out = e * SB * A * (T**4 - v * Tf**4); pump = num(a, 'heat_pump_W', 0) if 'heat_pump_W' in a else 0; bad = []
    if out < (Q + pump) * .995: bad.append(f'the surface can lose {out/1e6:.2f} MW, and you need {(Q+pump)/1e6:.2f} MW')
    if Tp <= T and pump < Q * (T - Tp) / Tp: bad.append(f'heat does not flow from a plate of {Tp-273.15:.0f} °C to a wing of {T-273.15:.0f} °C by itself. A perfect heat pump would need {Q*(T-Tp)/Tp/1000:.0f} kW')
    return bad, {'heat that leaves': f'{out/1e6:.2f} MW', 'weight': f'{kg/1000:.2f} t'}, Q >= 1.1e6 and Tp <= 393.2 and kg <= 3000, kg
CHECK = {'P-01': p01, 'P-02': p02, 'P-03': p03, 'P-04': p04}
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
