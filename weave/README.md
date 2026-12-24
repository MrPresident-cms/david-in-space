# The Weave: programs, start values, results

Everything behind the paper [The woven sphere](../paper/the-woven-sphere.pdf). Calculated, not tested in space, not checked by an expert.

**The rule.** All rings share one size p. A ring with normal n gets the eccentricity vector e = F (z x n). Then 1/r = (1 + F climb)/p, and no two rings with a tilt below 90 degrees meet.

| Folder | Question | Run it | Time |
|---|---|---|---|
| proof | Do two rings ever meet? | see [proof](proof/) | seconds |
| light | How much sunlight hits a wheel, ring by ring? | `gcc -O3 -march=native -ffast-math light_per_ring.c -o light -lm && ./light 10000 84 50000 .565 .18 60000 .8` | 10 s |
| light | How close do the closest two rings come? | `gcc -O3 -march=native closest_rings.c -o gap -lm && ./gap 10000 84 50000` | 20 s |
| steering | Can a wheel stay on its path, steered only by sunlight, in the real moving shade of all rings, with five planets pulling? | `gcc -O3 -march=native -ffast-math hold.c -o hold -lm && ./hold S=300 laps=4 Q=600 tau=2 alpha=.2` | 5 min |
| steering | The same without steering | add `steer=0` | |
| steering | Steering dead for 10 days from day 60 | add `foff=60 flen=10` | |
| steering | The other wheels are off their place by up to 1,750 km in each direction | add `jit=1750` | |
| steering | Do the changed ovals still never meet? | `./hold S=400 shape=1 Q=600 alpha=.2 tau=2`, then `gcc -O3 -ffast-math gap_changed_ovals.c -o gapo -lm && ./gapo 1 0` | 6 min |
| heat | How hot do the wheels get? | see [heat](heat/) | |
| wheel | Does a net of cables keep facing the Sun in the shade? | `gcc -O3 -march=native net.c -o net -lm`, then the python files | minutes |

The random numbers start from a fixed seed inside each program, so you get our numbers again.

## Please break it
One counterexample is enough: two rings that cross, a push that the steering cannot cancel, or an older paper with the same family. [Write to us](https://github.com/MrPresident-cms/david-in-space/issues/new?template=3-wrong.yml).
