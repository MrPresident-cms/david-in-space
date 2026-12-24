#!/bin/bash
# film without hinges: strips glued at 20 degrees in 4 directions, only the mirror behind them is switched. Three jobs at once
cd "$(dirname "$0")/run"
g(){ echo "$* | $(nice -n 15 ../three_x quiet=1 heat=0 fam=1 tl=20 open=open5000.txt $* | tail -1 | sed 's/worst 5 d missing [^|]*//; s/| newton.*//')"; }
IK="ron=.5 don=.3 rof=.1 dof=.5"
{ echo "# lone wheel, ideal mirror switch (10% to 90%)"; for x in "alc=.1 plan=.97" "alc=.2 plan=.99" "alc=.3 plan=1.01" "alc=.5 plan=1.06"; do g noshade=1 K=1000 light=1 S=4 laps=2 alpha=0 $x; done
echo "# lone wheel, IKAROS film"; for x in "alc=.3 plan=1.04 $IK" "alc=.6 plan=1.13 $IK" "alc=1 plan=1.25 $IK" "alc=1 plan=1.25 spin=1 $IK"; do g noshade=1 K=1000 light=1 S=4 laps=2 alpha=0 $x; done
echo "# 300 rings"; for x in "alc=.3 plan=1.01" "alc=.5 plan=1.04" "alc=.8 plan=1.1" "alc=1 plan=1.25 $IK"; do g K=300 light=.95 S=8 laps=2 alpha=0 $x; done
echo "# 1,200 rings"; for x in "alc=1 plan=1.1"  "alc=.6 plan=1.06"; do g K=1200 light=.85 S=8 laps=2 alpha=0 $x; done
echo "# 5,000 rings"; g K=5000 S=8 laps=2 plan=1.05 alc=1 alpha=0; } > ../fam.txt 2>&1
