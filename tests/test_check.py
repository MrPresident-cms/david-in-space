"""Tests for the robot judge.   python3 tests/test_check.py
The first word of a file name says what must come out: cheat = "breaks physics", good = "reaches the goal", person = "possible, but not there yet".
Every example in solutions/ must stay possible, and every other answer must be readable. A new cheat? Add a file. No packages needed."""
import glob, os, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, R)
from check import run
WANT = {'cheat': 'breaks physics', 'good': 'reaches the goal', 'person': 'possible, but not there yet'}; wrong = n = 0
for p in sorted(glob.glob(R + '/tests/P-*/*.json') + glob.glob(R + '/solutions/P-*/*.json')):
    name = os.path.basename(p); own = os.path.basename(os.path.dirname(os.path.dirname(p))) == 'solutions'
    try: pid, res, bad, *_ = run(p)
    except Exception as e: pid, res, bad = '?', f'cannot read it: {e}', []
    ok = (res in WANT.values() and (name != 'example.json' or res != 'breaks physics') or res == 'people decide') if own else res == WANT[name.split('-')[0]]
    n += 1; wrong += not ok; print('ok   ' if ok else 'WRONG', os.path.relpath(p, R), '->', res, '|', bad[0] if bad else '')
print(f'{n} files, {wrong} wrong'); sys.exit(wrong > 0)
