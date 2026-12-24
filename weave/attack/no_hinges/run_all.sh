#!/bin/bash
# builds everything and repeats the main numbers (one thread, about 1 hour; scan1 to scan4 are the long ones)
cd "$(dirname "$0")"; for p in hold_x three_x passive; do gcc -O3 -march=native -ffast-math $p.c -o $p -lm; done
python3 options.py; python3 dust.py; python3 dust_check.py; python3 survive.py; python3 passive_check.py
./passive trim=1 cone=30 s=.9 dt=1800 K=5000 S=40 laps=3; ./passive trim=1 cone=30 s=.9 dt=1800 K=5000 S=20 laps=3 tmax=.005
(cd run; ../hold_x K=5000 S=60 laps=2 dist=1 | tail -1; python3 ../dist.py; ../hold_x K=5000 S=60 laps=2 alpha=.2 dist=1 | tail -1; python3 ../dist.py)
./scan2.sh; ./scan1.sh; ./scan3.sh; ./scan4.sh; python3 figure.py
