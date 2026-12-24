# All cascade runs again (about 1 to 2 hours of one core). Results go to out/. runs.txt: name | arguments
cd "$(dirname "$0")"; gcc -O3 -march=native -ffast-math swarm.c -o swarm -lm; ./swarm prof=500; ./swarm K=10000 prof=500; mkdir -p f40; ./swarm fill=.4 pf=1 prof=500
while IFS='|' read -r n a; do nice -n 15 ./swarm $a > out/$n.txt; done < runs.txt
python3 -B rnumber.py; python3 -B figure.py; python3 -B check.py; python3 -B contact.py
# steering table: gcc -O3 -march=native -ffast-math hold_fixed.c -o hold_fixed -lm; bash steer/table.sh
