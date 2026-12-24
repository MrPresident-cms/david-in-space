cd ./referee
run(){ nice -n 15 ./rest "$@" | tr '\r' '\n' | tail -1; }
for pl in 1 2; do echo "## plan=$pl (1: no sideways push, 2: published plan)"
run plan=$pl S=360 rings=12 u=0 random=1
run plan=$pl S=360 rings=12 u=0 n=.45 b=.35
run plan=$pl S=360 rings=12 u=.5 n=0 b=0
run plan=$pl S=360 rings=12 u=.5 n=0 b=0 var=.1
run plan=$pl S=360 rings=12 u=.3 n=.35 b=0
done
