# Runs the programs of the weave again and compares them with the numbers in the papers.
#   python3 run_all.py          everything, about 20 to 40 minutes on 4 cores
#   python3 run_all.py quick    the proof checks and the light, about 5 minutes
# Needs gcc, Python 3 and the packages in requirements.txt. Works in a copy, changes nothing here.
import os, re, shutil, subprocess, sys, tempfile, time
from concurrent.futures import ThreadPoolExecutor
here = os.path.dirname(os.path.abspath(__file__)); quick = 'quick' in sys.argv
W = tempfile.mkdtemp(); shutil.copytree(here, W + '/w'); W += '/w/'
FAST = '-O3 -march=native -ffast-math'
BUILD = [('light', 'light_per_ring', FAST), ('light', 'light_one_clock', FAST), ('light', 'closest_rings', '-O3 -march=native'), ('light', 'closest_rings_one_clock', '-O3 -march=native'),
         ('steering', 'hold', FAST), ('steering', 'gap_changed_ovals', FAST), ('wheel', 'net_real_shade', FAST), ('three', 'three', FAST), ('proof/best', 'rings', FAST)]
for d, n, f in BUILD: subprocess.run(f'gcc {f} {n}.c -o {n} -lm', shell=True, check=True, cwd=W + d, stderr=subprocess.DEVNULL)
shutil.copytree(W + 'steering', W + 'steering_heat'); shutil.copy(W + 'heat/shape_with_heat.txt', W + 'steering_heat/shape.txt')
os.makedirs(W + 'real'); shutil.copy(W + 'wheel/net_real_shade', W + 'real/'); shutil.copytree(W + 'steering', W + 'steering_dump')
P = 'S=%s laps=%s'; RAD = r'max (\d+) km \| along'; ALO = r'along \S+ \S+ (\d+)'
# question, folder, command, what we look for, our number, allowed difference (share), in the quick run
E5 = 'S=40 laps=2 open=open5000.txt plan=.6 K=5000 epos=10 evel=1e-4 eax=1 erate=.1 delay=6 uneven=.05 ldelay=.5 quiet=1'
T = [
 ('Do the formulas of the proof hold? (computer algebra and z3)', 'proof', 'python3 check_symbolic.py', r'(ALL PROVED)', 'ALL PROVED', 0, 1),
 ('Smallest gap of 10,000 rings, arrangement B, equal size (Table 1)', 'proof', 'python3 gaps.py', r'10000 B equal p \d+ ([\d.]+)', 1.269, .002, 1),
 ('... and with one lap time', 'proof', 'python3 gaps.py', r'10000 B equal a \d+ ([\d.]+)', 1.077, .002, 1),
 ('The ring arrangement (H), 10,000 rings, all pairs checked (Table 1)', 'proof/best', './rings 84 40 10000', r'all pairs ([\d.]+)', 1.514, .01, 0),
 ("A computer hunts for a crossing in Jenkins' family just below the exact limit (must be above 0)", 'proof', 'python3 check_attack.py', r'Jenkins up to 54\.6 .*?: ([+-][\d.]+)', .00105, .5, 0),
 ('... and just above the limit (must be below 0: a crossing)', 'proof', 'python3 check_attack.py', r'Jenkins up to 54\.9 .*?: ([+-][\d.]+)', -.00496, .5, 0),
 ('Share of sunlight that hits one of 10,000 rings, %', 'light', './light_per_ring 10000 84 50000 .565 .18 60000 .8', r'light ([\d.]+)%', 78.2, .01, 1),
 ('The same for 5,000 rings, %', 'light', './light_per_ring 5000 84 50000 .565 .18 60000 .8', r'light ([\d.]+)%', 55, .02, 1),
 ('Arrangement B with one lap time, light, %', 'light', './light_one_clock 10000 84 50000 .565 .18 60000 .8 1 1', r'light ([\d.]+)%', 74.1, .01, 1),
 ('Free room between the closest two of 10,000 rings, km', 'light', './closest_rings 10000 84 50000', r'any phase (\d+) km', 133598, .001, 0),
 ('One lap time, arrangement A, km', 'light', './closest_rings_one_clock 10000 84 50000 1 0', r'any phase (\d+) km', 82004, .001, 0),
 ('One lap time, arrangement B, km', 'light', './closest_rings_one_clock 10000 84 50000 1 1', r'any phase (\d+) km', 192769, .001, 0),
 ('Room when the shade changes the ovals, km', 'steering', './gap_changed_ovals 1 0', r'free for discs (\d+) km', 131248, .002, 0),
 ('Room with shade and heat, km', 'steering_heat', './gap_changed_ovals 1 0', r'free for discs (\d+) km', 130314, .002, 0),
 ('300 wheels, 4 laps, steered by sunlight: farthest from the plan, radial, km', 'steering', './hold ' + P % (300, 4), RAD, 2879, .15, 0),
 ('The same flights, along the path, km', 'steering', './hold ' + P % (300, 4), ALO, 1372, .15, 0),
 ('48 wheels without steering, 2 laps, km (must be millions)', 'steering', './hold ' + P % (48, 2) + ' steer=0', RAD, 2166468, .1, 0),
 ('5,000 rings, 100 wheels, 4 laps, km', 'steering', './hold ' + P % (100, 4) + ' K=5000', RAD, 1434, .15, 0),
 ('The first flight plan with honest darkness: wheels lost (our own error, found on 24 December)', 'steering', './hold ' + P % (300, 4) + ' rule=0 cb=1 alpha=.2', r'gone (\d+)', 24, .3, 0),
 ('5,000 rings, one film for all three jobs, with sensor errors, 40 wheels: lost', 'three', './three ' + E5, r'gone (\d+)', 0, 0, 0),
 ('... largest radial error, km', 'three', './three ' + E5, r'rad \d+ \d+ (\d+)', 611, .25, 0),
 ('The net of cables on ring 9,950 in its real shade, 6 laps: largest angle to the Sun, degrees', 'steering_dump', './hold dumpring=9950 laps=6.1 sts=300 > /dev/null && cp shadows.bin ../real/ && cd ../real && ./net_real_shade a=.5834 e=.1779 D=50000 sig=100 spin=2 phi=.9 uneven=.05 rings=16 laps=6 file=1 sts=300', r'off Sun max ([\d.]+)', 10.6, .15, 0),
]
if quick: T = [t for t in T if t[6]]
def run(cmd):
    t = time.time(); r = subprocess.run(cmd[1], shell=True, cwd=W + cmd[0], capture_output=True, text=True); return r.stdout + r.stderr[-300:], time.time() - t
jobs = list(dict.fromkeys((t[1], t[2]) for t in T)); out = {}
with ThreadPoolExecutor(int(os.environ.get('JOBS', os.cpu_count() or 1))) as ex:
    for j, o in zip(jobs, ex.map(run, jobs)): out[j] = o; print(f'{o[1]:6.0f} s  {j[1][:90]}', flush=True)
rows = ['| Question | In the papers | This run | |', '|---|---|---|---|']; bad = 0
for q, d, c, rx, want, tol, _ in T:
    m = re.findall(rx, out[(d, c)][0]); got = m[-1] if m else 'nothing'
    try: ok = abs(float(got) - want) <= tol * abs(want) + 1e-9
    except (TypeError, ValueError): ok = got == want
    bad += not ok; rows.append(f'| {q} | {want} | {got} | {"same" if ok else "**DIFFERENT**"} |')
    if not m: print('no answer from', c, '\n', out[(d, c)][0][-600:])
txt = '\n'.join(rows); print('\n' + txt + f'\n\n{len(T) - bad} of {len(T)} agree.')
s = os.environ.get('GITHUB_STEP_SUMMARY')
if s: open(s, 'a').write('# The weave, calculated again\n' + txt + f'\n\n{len(T) - bad} of {len(T)} agree. This shows that the programs repeat. It does not show that the model is right.\n')
sys.exit(bad > 0)
