#!/bin/bash
. /dev/stdin <<<"$(grep -E '^(BL|CL|LB|r\(\))' runs.sh)"
for K in 5000 1200; do n=200000; [ $K = 1200 ] && n=400000
 r "clear noexport K$K" $K $n 4 $CL0 0; r "lowback K$K" $K $n 5 $LB 0; r "lowfront K$K" $K $n 6 $LF 0; r "lowfront specular K$K" $K $n 7 $LFs 0; r "lowfront hide-random K$K" $K $n 8 $LF 1; r "lowfront hide-best K$K" $K $n 9 $LF 2; done
r "black noexport K5000" 5000 200000 3 $BL0 0; r "clear K10000" 10000 100000 2 $CL 0; 
for q in "3 7" "2 5" "4 9"; do STRIDE=100 nice -n 15 ./window gap 5000 6471 $q 3000; done >> gap.txt
STRIDE=100 nice -n 15 ./window gap 5000 42164 3 7 10000 >> gap.txt; STRIDE=100 nice -n 15 ./window gap 5000 386137 3 7 3000 >> gap.txt; STRIDE=100 nice -n 15 ./window gap 5000 6471 1 2 3000 >> gap.txt; echo done >> gap.txt
