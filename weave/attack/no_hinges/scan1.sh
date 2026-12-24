#!/bin/bash
# stuck strips and film without hinges, three jobs at once (place, axis, spin). one thread
cd "$(dirname "$0")/run"
g(){ echo "$* | $(nice -n 15 ../three_x quiet=1 open=open5000.txt K=5000 S=10 laps=2 $* | tail -1 | sed 's/worst 5 d missing [^|]*//; s/| newton.*//')"; }
{ for f in .5 .6 .4 .7; do g plan=.6 stuck=$f st=0; done; for f in .5 .3 .7; do g plan=.6 stuck=$f st=1; done; for f in .5 .3 .7; do g plan=.6 stuck=$f st=2; done; for f in .2 .1 .3 .4; do g plan=.6 stuck=$f st=3; done; g plan=.6 stuck=.3 st=4; g plan=.6 stuck=.5 st=4; g plan=.6 stuck=.3 st=0 knows=0; g plan=.6 stuck=.5 st=0 knows=0; } > ../stuck.txt 2>&1
