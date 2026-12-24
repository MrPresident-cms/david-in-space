# The Weave: programs, start values, results

Everything behind the papers [Kepler orbits that never cross](../paper/kepler-orbits-that-never-cross.pdf) and [A light-collecting swarm on orbits that never cross](../paper/a-swarm-on-orbits-that-never-cross.pdf).

**All at once:** `python3 run_all.py` (or `python3 run_all.py quick`) runs the programs again and compares them with the papers.

 Calculated, not tested in space, not checked by an expert.

**The rule.** All rings share one size p. A ring with normal n gets the eccentricity vector e = F (z x n). Then 1/r = (1 + F climb)/p, and no two rings with a tilt below 90 degrees meet.

| Folder | Question | Run it | Time |
|---|---|---|---|
| proof | Do two rings ever meet? The machine proof | [what it proves](proof/LEAN.md); `lean weave.lean` with Lean 4.26.0 | 3 min |
| proof | The same with algebra programs | see [proof](proof/) | seconds |
| light | How much sunlight hits a wheel, ring by ring? | `gcc -O3 -march=native -ffast-math light_per_ring.c -o light -lm && ./light 10000 84 50000 .565 .18 60000 .8` | 10 s |
| light | How close do the closest two rings come? | `gcc -O3 -march=native closest_rings.c -o gap -lm && ./gap 10000 84 50000` | 1 to 2 min |
| steering | Can a wheel stay on its path, steered only by sunlight, in the real moving shade of all rings, with five planets pulling? | `gcc -O3 -march=native -ffast-math hold.c -o hold -lm && ./hold S=300 laps=4` | 5 min |
| steering | The same with the repaired shade. Use this one | `gcc -O3 -march=native -ffast-math hold_fixed.c -o hold -lm && ./hold S=300 laps=4` | 10 min |
| steering | The same without steering | add `steer=0` | |
| steering | Steering dead for 10 days from day 60 | add `foff=60 flen=10` | |
| steering | The push of the heat glow: in the plan, 5% stronger than planned, forgotten | add `heat=1`, `heat=1 herr=.05`, `heat=2` | |
| steering | The first flight plan, with honest darkness: loses 24 of 300 wheels | `./hold S=300 laps=4 rule=0 cb=1 alpha=.2` | |
| steering | The other wheels are off their place by up to 2,900 km in each direction | add `jit=2900` | |
| steering | Do the changed ovals still never meet? | `./hold S=400 shape=1`, then `gcc -O3 -ffast-math gap_changed_ovals.c -o gapo -lm && ./gapo 1 0` | 6 min |
| steering | And with the push of the heat? | `./hold S=400 shape=1 heat=1`, then `./gapo 1 0` again | 2 min |
| attack | The points of a critic, calculated again, and the verdict of a referee | see [attack](attack/) | |
| three | Can one set of strips hold the place, turn the axis and cool the film? | see [three](three/) | 1 hour |
| light | The ring arrangement (H) | compile the three files with H, then `./rings 84 40 5000` (writes rings.txt), `./light 5002 84 50000 .565 .18 60000 .8 1`, `./gap 5002 84 50000 1` | 1 min |
| heat | How hot do the wheels get? | see [heat](heat/) | |
| wheel | Does a net of cables keep facing the Sun in random shade? | `gcc -O3 -march=native net.c -o net -lm`, then the python files | minutes |
| wheel | And in its real shade, every shadow from the true motion of all rings? | in steering: `./hold dumpring=9950 laps=6.1 sts=300` writes shadows.bin; copy it to wheel, `gcc -O3 -march=native -ffast-math net_real_shade.c -o netreal -lm`, `./netreal a=.5834 e=.1779 D=50000 sig=100 spin=2 phi=.9 uneven=.05 rings=16 laps=6 file=1 sts=300` | 2 min |
| light | One lap time for all rings, and the better order | `gcc -O3 -march=native -ffast-math light_one_clock.c -o l1 -lm && ./l1 10000 84 50000 .565 .18 60000 .8 1 1`; the same with closest_rings_one_clock.c and `10000 84 50000 1 1` | 30 s |

The random numbers start from a fixed seed inside each program, so you get our numbers again.

## Please break it
One counterexample is enough: two rings that cross, a push that the steering cannot cancel, or an older paper with the same family. [Write to us](https://github.com/MrPresident-cms/david-in-space/issues/new?template=3-wrong.yml).
