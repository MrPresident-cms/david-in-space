# second check: follow single packets for the chosen designs, compare temperatures, read the push of light and heat
import subprocess,sys,json
from heat import *
def packets(k,film,O,n,seed,K=10000,spec=0,run=True,tag='x'):
    r=solve_open(k,film,O); f=film; o=O[0::2]
    # share of ABSORBED colour-V light that becomes electricity
    np.savetxt(f'op_{tag}.txt',np.c_[o,r['eta']])
    fV=f.get('fV',1.);V=f.get('V',(1,1,0));X=f.get('X',(1,1,0))
    if run: open(f'p_{tag}.txt','w').write(subprocess.run(['nice','./heat','packet',str(K),'84','50000','.565','.18','.8',str(n),str(seed),*map(str,(fV,*V,*X,f['ef'],f['eb'],0,spec)),f'op_{tag}.txt'],capture_output=True,text=True).stdout)
    A,ab,ir,F=[],[],[],[]
    for l in open(f'p_{tag}.txt'):
        w=l.split()
        if w[0]=='E': head=l
        if w[0]=='S':
            A.append(float(w[2]));ab.append(float(w[4]));ir.append(float(w[6]))
            if int(w[1])%2==0:F.append([float(x) for x in w[7:]])
    A,ab,ir,F=map(np.array,(A,ab,ir,F)); a=A[0::2]*AU**2
    q=((ab+ir)[0::2]+(ab+ir)[1::2])*L/a; T=(q/(f['ef']+f['eb'])/SB)**.25-273.15
    P=F*L/C/a[:,None]          # N/m2: sun(radial,to pole,east), scattered light(3), heat(3)
    return r,T,P,a,head.strip()
if __name__=='__main__':
    n=int(sys.argv[1]); res={}
    k=load('k10000.txt'); z=np.zeros(160)
    np.set_printoptions(linewidth=170,precision=3,suppress=True)
    rc=cap(k,200,FILMS['red light goes through (8% absorbed)']); rm=cap(k,200,FILMS[list(FILMS)[4]])
    for tag,film,O in(('cells',FILMS['black film, two-junction cells'],z),('through200',FILMS['red light goes through (8% absorbed)'],np.repeat(rc['open'],2)),('mirror200',FILMS[list(FILMS)[4]],np.repeat(rm['open'],2))):
        r,T,P,a,h=packets(k,film,O,n,5,tag=tag); print(tag,h,'| matrix elec',r['elec'],'heat',r['heat']); d=T-r['T']; print(' T packet-matrix mean %.2f rms %.2f max %.2f'%(d.mean(),d.std(),np.abs(d).max()))
        S0=S1*k['ir2'][0::2]/C
        for nm,i in(('sun',0),('scattered',3),('heat',6)): print(nm,'radial/full sun push\n',(P[:,i]/S0).reshape(10,8)[[0,3,6,9]],'\n poleward\n',(P[:,i+1]/S0).reshape(10,8)[[0,3,6,9]])
