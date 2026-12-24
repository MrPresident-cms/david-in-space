#!/bin/bash
cd "$(dirname "$0")/run"
while pgrep -x scan3.sh >/dev/null; do sleep 3; done
g(){ echo "$* | $(nice -n 15 ../three_x quiet=1 open=open5000.txt K=5000 laps=2 $* | tail -1 | sed 's/worst 5 d missing [^|]*//; s/| newton.*//')"; }
{ g S=22 plan=.6 stuck=.3 st=0; g S=12 plan=.6 stuck=.2 st=1; g S=22 plan=.6 stuck=0; } > ../stuck3.txt 2>&1
