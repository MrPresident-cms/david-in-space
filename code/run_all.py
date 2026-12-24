"""Runs our programs one after the other and compares the numbers with the ones that we published (folder expected/).
python3 run_all.py            the quick ones, about one minute
python3 run_all.py all        all of them, about seven minutes
python3 run_all.py power2.py  only this one
You need Python 3.12 or newer (tested with 3.13) with numpy, scipy and matplotlib (pip install -r ../requirements.txt), Node 20 or newer (tested with 22), and a C compiler (gcc)."""
import json, math, os, shutil, subprocess, sys, tempfile, time
H = os.path.dirname(os.path.abspath(__file__)); P = 'numpy, scipy'
# file, seconds on a small computer with 2 cores, what it needs, what it does, result file that is compared
JOBS = [
 ('heat_rays.py', 0, 'numpy', 'Rays of heat between the film and the cooling wings. heat2.py uses it', None),
 ('heat2.py', 20, P + ', calc.json, old_245m/', 'Cooling of the laser frame: eight ways, weights, hottest plate. Old collector of 245 m', 'heat2_out.json'),
 ('weight.py', 33, P + ', calc.json, path.json, old_245m/', 'Weights, sway on the rocket, folding, booms. Old collector of 245 m', 'weight_out.json'),
 ('power2.py', 58, P + ', calc.json', 'Relay near the Earth, field on the ground, light for the Moon. Old collector of 245 m', 'power2_results.json'),
 ('trip2.py', 2, 'numpy, gcc, trip2.c, calc.json', 'Loads the trip simulator (Earth, Moon, Sun, shadow, small engines). trip2.c does the sums, trip2.py is the door to it', None),
 ('thermal.py', 0, 'path.json, design.json', 'Temperature of every main part in every step. Plan of today, 205 m', 'thermal.json'),
 ('mission_calc.py', 1, P + ', design.json, path.json, trip_check.json', 'Loads, launch and trip of the design book. Plan of today, 205 m', None),
 ('novelty_calc.py', 2, P, 'Findings F-01, F-02 and F-03: heat in thin films, best size of a cell', 'novelty_calc.json'),
 ('unique_calc.py', 31, P, 'Finding F-04: beam push, sunlight and shine', None),
 ('supply_business_calc.py', 3, P, 'Supply, cost and votes, with finding F-07. First plan, 700 m', None),
 ('engineering_calc.py', 65, P + ', heat_film.json', 'Finding F-08 and the hard engineering questions of the first plan, 700 m', None),
 ('safety_calc.py', 92, P, 'Safety questions of the first plan, 700 m', None),
 ('stick.py', 5, P, 'Finding F-09: how hard the film sticks in its roll, 100,000 tries', None),
 ('jury.py', 5, P, 'A second, separate check of findings F-01, F-02, F-03 and others', 'jury_out.json'),
 ('jury_edge.c', 7, 'gcc', 'Finding F-10: how a dead flat sheet turns in a low orbit. Here a short example of 9 days, the finding used 90', None),
 ('near_far.py', 0, 'nothing else', 'The same film far away or near the Earth: which gives more power', 'near_far.json'),
 ('fly.mjs', 1, 'node', 'The full mission, 1,000 times with random bad luck. Uses missionlab.js, physics.js, trip.js, late.js, path.js', None),
 ('simlab.js', 0, 'node', 'The models of the Simulation lab (finding F-06). The website uses it. Here we only load it', None),
 ('near-or-far/model.py', 4, 'numpy', 'The near-or-far study. Run it first, the four below read its result', 'near-or-far/model_out.json'),
 ('near-or-far/law.py', 1, P + ', near_far.json', 'The rule behind it', 'near-or-far/law_out.json'),
 ('near-or-far/cases.py', 0, 'numpy', 'Special cases', 'near-or-far/cases_out.json'),
 ('near-or-far/check_independent.py', 1, 'nothing else', 'The same questions with other methods', 'near-or-far/check_independent.json'),
 ('near-or-far/figs.py', 4, 'matplotlib', 'Draws the pictures', None),
 ('original/chain.py', 0, '../site/arc-one/data/why.json', 'From sunlight to the socket', 'original/chain_out.json'),
 ('original/field.py', 1, 'scipy', 'The field on the ground', 'original/field_out.json'),
 ('original/lost_one.py', 5, 'numpy', 'What one lost collector changes', 'original/lost_one_out.json'),
 ('original/old3.py', 2, P, 'Three older results, calculated again', 'original/old3_out.json'),
 ('original/reserve.py', 29, 'numpy, original/chain.py', 'How much reserve pays', 'original/reserve_out.json'),
 ('original/shadow.py', 25, 'numpy', 'Shadows of a swarm', 'original/shadow_out.json')]
def cmd(f):
    if f == 'fly.mjs': return ['node', f, '1000']
    if f == 'simlab.js': return ['node', '--input-type=module', '-e', "const m = await import('./simlab.js'); console.log(m.LAB.length, 'models')"]
    if f == 'jury_edge.c': exe = os.path.join(tempfile.mkdtemp(), 'jury_edge'); subprocess.run(['gcc', '-O3', '-o', exe, f, '-lm'], check=True, cwd=H); return [exe, '10', '25', '60', '12', '9', '1']
    return [sys.executable, os.path.basename(f)]
def numbers(o, p=''):
    if isinstance(o, dict): return [x for k, v in o.items() for x in numbers(v, f'{p}/{k}')]
    if isinstance(o, list): return [x for i, v in enumerate(o) for x in numbers(v, f'{p}/{i}')]
    return [(p, float(o))] if isinstance(o, (int, float)) and not isinstance(o, bool) and math.isfinite(o) else []
def compare(new, old):
    a, b = (dict(numbers(json.load(open(x)))) for x in (new, old)); far = [k for k in b if 'second' not in k and (k not in a or abs(a[k] - b[k]) > .01 * max(abs(b[k]), 1e-12))]
    return len(b), far
if __name__ == '__main__':
    want = sys.argv[1:]; jobs = JOBS if want == ['all'] else [j for j in JOBS if j[0] in want] if want else [j for j in JOBS if j[1] < 25]; wrong = 0
    if not jobs: sys.exit('No such program. The names are: ' + ', '.join(j[0] for j in JOBS))
    for f, _, _, _, res in jobs:
        t = time.time(); d = os.path.join(H, os.path.dirname(f))
        try: r = subprocess.run(cmd(f), cwd=d, capture_output=True, text=True, timeout=1200); bad = r.returncode != 0; note = (r.stderr.strip().splitlines() or ['stopped'])[-1] if bad else 'runs'
        except Exception as e: bad, note = True, str(e)
        if res and not bad:
            n, far = compare(os.path.join(H, res), os.path.join(H, 'expected', res)); bad = len(far) > .01 * n
            note = f'{n - len(far)} of {n} numbers are within 1% of ours' + (f', not: {", ".join(far[:3])}' if far else '')
        wrong += bad; print(('WRONG ' if bad else 'ok    ') + f'{f:34} {time.time() - t:6.1f} s  {note}', flush=True)
    print(f'{len(jobs)} programs, {wrong} wrong'); sys.exit(wrong > 0)
