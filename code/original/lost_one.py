"""One of N dies. What does the ground lose? Far swarm (every collector has its own beam) against one big radio plate made of N panels. python3 lost_one.py"""
import numpy as np, json
lam=299792458./5.8e9; d=3.6e7; O={}
def plate(nx,ny,w,field_r,ng=241,drop=(),jitter=0.):
    """nx x ny square panels of side w, all in step, aimed at the middle. Power that falls into a round field, share of the power of the full plate. Far-field sum on a grid, checked against the total by a wide grid."""
    X,Y=np.meshgrid((np.arange(nx)-(nx-1)/2)*w,(np.arange(ny)-(ny-1)/2)*w); g=np.linspace(-field_r,field_r,ng); gx,gy=np.meshgrid(g,g); inside=gx**2+gy**2<=field_r**2
    one=np.sinc(w*gx/(lam*d))*np.sinc(w*gy/(lam*d))*w*w/(lam*d)                          # field of one panel with 1 W on each m2, square root of W/m2
    E=np.zeros_like(one,complex)
    for i in range(nx*ny):
        if i in drop: continue
        E+=np.exp(2j*np.pi*(gx*X.flat[i]+gy*Y.flat[i])/(lam*d))
    I=np.abs(E*one)**2; return float(I[inside].sum()*(g[1]-g[0])**2)/(nx*ny*w*w),float(np.abs(E[ng//2,ng//2]*one[ng//2,ng//2])**2)
for (nx,ny,w,r) in ((6,4,205.,1800.),(6,4,205.,2600.),(6,4,205.,5200.),(3,3,245.,2600.)):
    N=nx*ny; f,c=plate(nx,ny,w,r); L=[]; C=[]
    for k in range(N): a,b=plate(nx,ny,w,r,drop=(k,)); L.append(1-a/f); C.append(1-b/c)
    O[f'{N} panels of {w:.0f} m, field {2*r/1e3:.1f} km wide']=dict(share_caught_full=round(f,3),loss_pct_mean=round(100*np.mean(L),2),loss_pct_range=[round(100*min(L),2),round(100*max(L),2)],one_part_in_N_pct=round(100/N,2),twice_that=round(200/N,2),middle_of_field_loses_pct=round(100*np.mean(C),2),rule_1_minus_square=round(100*(1-(1-1/N)**2),2))
# several dead, plate of 24, field 3.6 km
rng=np.random.default_rng(2); f,_=plate(6,4,205.,1800.)
O['plate of 24, more dead (field 3.6 km)']={m:dict(loss_pct=round(100*(1-np.mean([plate(6,4,205.,1800.,ng=121,drop=tuple(rng.choice(24,m,False)))[0] for _ in range(25)])/plate(6,4,205.,1800.,ng=121)[0]),1),far_swarm_pct=round(100*m/24,1),square_rule=round(100*(1-(1-m/24)**2),1)) for m in (1,2,3,6,12)}
json.dump(O,open('lost_one_out.json','w'),indent=1); print(json.dumps(O,indent=1))
