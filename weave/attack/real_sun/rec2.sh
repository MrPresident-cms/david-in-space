cd ./real_sun; mkdir -p r2; cd r2; cp ../heat_push.txt .
go(){ N=$1;m=$2;S=$3;W=$4; echo "dead $N days, $m, S $S W $W: $(nice -n 15 ../storm K=5000 S=$S W=$W Q=60 toff=20 dt=1800 var=.02 P=3600 hours=2 dead=$N after=45 $m | awk -f ../rec.awk)"; }
go 5 frz=1 80 12; go 6 frz=1 60 12; go 7 frz=0 30 6; go 10 frz=0 30 6; go 14 frz=0 30 6; go 20 frz=0 30 6
