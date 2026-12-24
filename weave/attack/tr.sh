cd ./referee
for m in 1 0; do (cd tr$m; nice -n 15 ../hold_fixed S=48 laps=2.02 steer=$m trace=2 > tr.txt 2>err.txt); done; echo done > tr.done
