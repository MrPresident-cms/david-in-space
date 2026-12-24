#!/bin/bash
# all numbers of three.md. One core, about 1 hour. ./run_all.sh  (needs open*.txt; made by heatmix.py and from ../heat/op_real*.txt)
cd "$(dirname "$0")"; [ -x three ] || gcc -O3 -march=native -ffast-math three.c -o three -lm
g(){ echo "== three $*"; nice -n 10 ./three quiet=1 "$@" | sed 's/worst 5 d missing [^|]*//; s/| newton.*//'; }
F="open=open5000.txt plan=.6 K=5000"; ERR="epos=10 evel=1e-4 eax=1 erate=.1 delay=6 uneven=.05 ldelay=.5"
{ echo "# known limits"; ./three heat=0 dumpq=300; python3 -B check.py mixtest.txt; python3 -B limits.py; g noshade=1 heat=0 S=1 ring=5000 plan=1 rule=0 lfloor=0 laps=2; g noshade=1 heat=0 turn=0 S=1 ring=5000 plan=1 alpha=0 rule=0 lfloor=0 laps=2; g noshade=1 heat=0 S=1 ring=5000 laps=2; } > limits.txt 2>&1
{ echo "# full runs, 60 wheels, 3 laps, all three jobs"; g S=60 laps=3 $F; g S=60 laps=3; g S=60 laps=3 spin=1.5; 
  echo "# with errors of sensors and strips, strips 30 minutes late, 40 wheels, 2 laps"; g S=40 laps=2 $F $ERR; g S=40 laps=2 $ERR; g S=40 laps=2 spin=1.5 $ERR; } > main.txt 2>&1
{ echo "# flat, middle, steep: 4 start times each, 3 laps"; for r in 400 2500 4750 4975; do g S=4 laps=3 $F ring=$r; done; for r in 800 5000 9500 9950; do g S=4 laps=3 ring=$r; g S=4 laps=3 ring=$r spin=1.5; done; } > rings.txt 2>&1
{ echo "# one job at a time and pairs, 20 wheels, 2 laps, 10,000 rings"; g S=20 heat=0 turn=0; g S=20 heat=0 path=0; g S=20 heat=0; g S=20 heat=1; g S=20 heat=2;
  echo "# older flight plans with all three jobs"; g S=20 rule=0 plan=1 alpha=.2; g S=20 plan=.65 alpha=-.3; g S=20 K=5000 open=open5000.txt plan=.7 alpha=-.2;
  echo "# 5,000 one job at a time"; g S=20 $F heat=0 turn=0; g S=20 $F heat=0 path=0; g S=20 $F spin=1.5; } > jobs.txt 2>&1
# (extra.txt holds the 5,000-ring lines of the last two blocks, run separately)
{ echo "# possible repairs, 10,000 rings, spin 2, 20 wheels, 2 laps"; g S=20 hinge=0; g S=20 mirror=.3; g S=20 mirror=.5; g S=20 rim=.15; g S=20 film=1; g S=20 film=2; g S=20 spin=1.7; g S=20 spin=1.5; g S=20 spin=3; g S=20 open=open10000_black.txt; g S=20 K=5000 plan=.6 open=open5000_black.txt; g S=20 $F film=2; g S=20 $F film=1; for m in .3 .4 .5 .6; do g S=20 $F film=1 mirror=$m; done; } > repairs.txt 2>&1
