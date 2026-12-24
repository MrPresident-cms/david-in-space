#!/bin/bash
# name K packets seed film...
BL="0.636 .92 .9 0 .92 .9 0 .9 .9 0 .276"; BL0="0.636 .92 .9 0 .92 .9 0 .9 .9 0 0"
CL="0.636 .92 .9 0 .15 .15 .77 .8 .8 0 .297"; CL0="0.636 .92 .9 0 .15 .15 .77 .8 .8 0 0"
LB="0.636 .92 .9 0 .15 .15 .77 .8 .05 1 .28"; LF="0.636 .92 .9 0 .15 .15 .77 .1 .9 0 .28"; LFs="0.636 .92 .9 0 .15 .15 .77 .1 .9 1 .28"
r(){ echo "## $1"; shift; nice -n 15 ./glow $*; }
for K in 60 300 1200 5000 10000; do n=1000000; [ $K -le 300 ] && n=6000000; [ $K = 1200 ] && n=2000000; [ $K = 10000 ] && n=300000
 r "black K$K" $K $n 1 $BL 0; r "clear K$K" $K $n 2 $CL 0; done
for K in 1200 5000; do n=500000; r "black noexport K$K" $K $n 3 $BL0 0; r "clear noexport K$K" $K $n 4 $CL0 0; r "lowback K$K" $K $n 5 $LB 0; r "lowfront K$K" $K $n 6 $LF 0; r "lowfront specular K$K" $K $n 7 $LFs 0; r "lowfront hide-random K$K" $K $n 8 $LF 1; r "lowfront hide-best K$K" $K $n 9 $LF 2; r "black hide-random K$K" $K $n 10 $BL 1; done
