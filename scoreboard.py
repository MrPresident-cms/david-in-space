"""Writes SCOREBOARD.md from all files in solutions/.   python3 scoreboard.py"""
import glob, os, re
from check import run
clean = lambda t, n=90: re.sub(r'[\[\]<>|`*_\\@#!\r\n]', ' ', str(t))[:n].strip(); rows = {}
for p in sorted(glob.glob('solutions/P-*/*.json')):
    if os.path.basename(p) == 'example.json': continue
    try: pid, res, bad, out, score, a = run(p)
    except Exception: continue
    rows.setdefault(pid, []).append((['reaches the goal', 'possible, but not there yet', 'breaks physics', 'people decide'].index(res), score or 0, clean(a.get('name', '')), clean(a.get('idea', '')), res, p))
t = '# Scoreboard\n\nMade by the computer after each change. “Reaches the goal” means that the simple check found no fault. A person still has to try to break it.\n'
if not rows: t += '\nNobody is on it yet. You can be the first.\n'
for pid in sorted(rows): t += f'\n## {pid}\n| | Who | Idea | Result |\n|---|---|---|---|\n' + ''.join(f'| {i+1} | {r[2]} | [{r[3]}]({r[5]}) | {r[4]} |\n' for i, r in enumerate(sorted(rows[pid])))
open('SCOREBOARD.md', 'w', encoding='utf-8').write(t)
