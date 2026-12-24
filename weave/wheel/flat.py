# scan without shadows: smallest share of blinds that keeps the wheel (10 laps, light 5% uneven)
import subprocess,re,sys,json,os,time
def run(**k):
    o=subprocess.run(["./net"]+["%s=%s"%z for z in k.items()],capture_output=True,text=True).stdout.strip().split("\n")[-1]
    g=lambda p:float(re.search(p,o).group(1)) if re.search(p,o) else None
    return dict(k,offmax=g(r"off Sun max (\S+)"),offrms=g(r"off Sun max \S+ rms (\S+)"),flat=g(r"flat max (\S+)"),flatrms=g(r"flat max \S+ rms (\S+)"),wmin=g(r"width (\d\.\d+)"),cosmin=g(r"angle min (\S+)"),cosmean=g(r"angle min \S+ mean (\S+)"),darkmean=g(r"dark (\S+)"),stress=g(r"stress (\S+)"),slack=g(r"slack (\S+)"),sat=g(r"saturated (\d\.\d+)"),lim=g(r"push rms \S+ of (\S+)"),folded="FOLDED" in o,t30=g(r"30deg at lap (\S+)"))
def ok(r):return not r["folded"] and r["offmax"]<10 and r["flat"]<.1 and r["stress"]<1750
if __name__=="__main__":
    a,sig,s=float(sys.argv[1]),float(sys.argv[2]),float(sys.argv[3]);fn="flat.json";J=json.load(open(fn)) if os.path.exists(fn) else []
    for D in map(float,sys.argv[4].split(",")):
        for e in (0,.1,.2):
            g1=(1.99099e-7*a**-1.5)**2*D*500;a0=4.54e-6/a/a/(sig*1e-3);lo=.589*2*s*g1/(.95*a0);r=None
            for phi in (.1,.15,.2,.3,.4,.5,.6,.7,.8,.9,1):
                if phi<lo*1.03:continue
                r=run(a=a,D=D,sig=sig,spin=s,e=e,phi=phi,laps=10,uneven=.05,rings=16)
                r["theory"]=lo;r["ok"]=ok(r);J.append(r)
                if r["ok"]:break
            print("a=%.3f sig=%3.0f spin=%.1f D=%3.0fk e=%.1f theory %.2f "%(a,sig,s,D/1e3,e,lo)+("impossible (over 1)" if r is None else "blinds %.2f %s off Sun %.1f flat %.3f rms %.4f width %.3f stress %.0f slack %.2f"%(r["phi"],"OK" if r["ok"] else "FAILS",r["offmax"],r["flat"],r["flatrms"],r["wmin"],r["stress"],r["slack"])),flush=True)
            json.dump(J,open(fn,"w"))
