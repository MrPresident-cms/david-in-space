#!/bin/bash
# does the cable net (../hold/netreal, unchanged) also hold with the slower spin, and with 5,000 rings? real shade of one ring each. shadows.bin stays in tmp/s
cd "$(dirname "$0")"; mkdir -p tmp/s; cd tmp/s
[ -x ../../hold2 ] || gcc -O3 -march=native -ffast-math ../../../hold/hold2.c -o ../../hold2 -lm
one(){ K=$1; r=$2; sh="$3"; l=$(nice -n 10 ../../hold2 K=$K dumpring=$r laps=2.1 sts=300); e=$(echo $l|awk '{print $4}'); a=$(echo $l|awk '{print $6}'); for sp in $sh; do echo "== $K rings, ring $r, a=$a e=$e, spin $sp, 2 laps"; nice -n 10 ../../../hold/netreal a=$a e=$e D=50000 sig=100 spin=$sp phi=.9 uneven=.05 rings=16 laps=2 file=1 sts=300 | cut -c1-330; done; }
{ one 10000 800 "1.5"; one 10000 5000 "1.5"; one 10000 9500 "2 1.5"; one 5000 400 "2"; one 5000 4975 "2"; }  > ../../net_more.txt 2>&1; rm -f shadows.bin
