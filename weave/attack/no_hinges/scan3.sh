#!/bin/bash
# second sample near the limit
cd "$(dirname "$0")/run"
while pgrep -f scan1.sh >/dev/null; do sleep 3; done
g(){ echo "$* | $(nice -n 15 ../three_x quiet=1 open=open5000.txt K=5000 laps=2 $* | tail -1 | sed 's/worst 5 d missing [^|]*//; s/| newton.*//')"; }
f(){ echo "$* | $(nice -n 15 ../hold_x K=5000 S=30 laps=2 alpha=.2 $* | tail -1 | sed 's/.*sat/sat/; s/| longest.*20 days.*|/|/')"; }
{ g S=22 plan=.6 stuck=.4 st=0; g S=12 plan=.6 stuck=.4 st=1; g S=12 plan=.85 stuck=.5 st=2; g S=12 plan=.6 stuck=.4 st=2; g S=12 plan=.6 stuck=.5 st=3; echo "# place only"; f stuck=.2 cst=.66;f stuck=.4 cst=.66; f stuck=.2 cst=0; f stuck=.4 cst=1.13; f stuck=0; } > ../stuck2.txt 2>&1
