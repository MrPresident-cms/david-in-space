#!/bin/bash
. /dev/stdin <<<"$(grep -E '^(BL|CL|LB|r\(\))' runs.sh)"
r "clear hide-random K1200" 1200 300000 11 $CL 1; r "clear hide-random K5000" 5000 150000 12 $CL 1
for K in 60 500; do n=3000000; [ $K = 500 ] && n=1000000; r "lowfront hide-random K$K" $K $n 13 $LF 1; done
r "black K500" 500 1000000 14 $BL 0; r "clear K500" 500 1000000 15 $CL 0
r "lowfront hide-random K5000 seed2" 5000 100000 77 $LF 1
