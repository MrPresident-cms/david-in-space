# all numbers of heat.md -> heat.json
from check import *
np.set_printoptions(linewidth=170,precision=3,suppress=True)
D={K:load(f'k{K}.txt') for K in(1200,2500,5000,7500,10000)};D['far']=load('kfar.txt');k=D[10000];N=list(FILMS);out={}
black,cells,dull,_,mirror,through=[FILMS[n] for n in N]
def G(x): return np.asarray(x).reshape(10,8).round(1).tolist()
r=solve(k,**black);rc=solve(k,**cells)
out['ring_groups']=dict(note='10 groups of rings, flat to steep; 8 steps from near point to far point (equal time); Celsius',distance_au=np.round(k['r'][0::2].reshape(10,8),3).tolist(),mean_light=np.round(k['L'][0::2].reshape(10,8),2).tolist(),
 black={x:G(r[x]) for x in('T','lit','dark')},cells={x:G(rc[x]) for x in('T','lit','dark')})
des={}
def add(n,K,film,c=None,scale=1.):
    r=cap(D[K],c,film,scale) if c else solve(D[K],scale=scale,**film); q=row(r); q['layers']=round(D[K]['lay'],2)
    if c: q['blinds_open_mean']=round(float(np.average(r['open'],weights=r['a'])),2);q['blinds_open_max']=round(float(r['open'].max()),2)
    des[n]=q; print(n,q); return r
for n,f in FILMS.items(): add('10000 rings, '+n,10000,f)
for K in(1200,2500,5000,7500):
    for n in(N[1],N[4],N[5]): add(f'{K} rings, '+n,K,FILMS[n])
RC={}
for K in(5000,7500,10000):
    for c in(200,150):
        for n in(N[1],N[4],N[5]): RC[K,c,n]=add(f'{K} rings, blinds keep {c} C, '+n,K,FILMS[n],c)
def bath(r,kk): # heat glow that falls on a small ball in the middle region, W per m2 of its surface
    w=kk['A'][0::2]*r['S']*kk['L'][0::2]; return float(r['catch']*np.average(r['J'][0::2],weights=w))
for p in(1.19,2.6,5.2*2):
    for n in(N[1],N[5]):
        r=add(f'10000 rings, p={p} au, e<=0.13, '+n,'far',FILMS[n],None,p/1.19); b=bath(r,D['far']); des[f'10000 rings, p={p} au, e<=0.13, '+n].update(heat_on_earth_W_m2=round(b,1),earth_warming_K=round(255*((239+b)/239)**.25-255,1)); print('   Earth bath',b)
# what if the materials are worse
sens={}
for nm,ch in {'eps 0.8 both':dict(ef=.8,eb=.8),'eps 0.7 both':dict(ef=.7,eb=.7),'eps 0.5 both':dict(ef=.5,eb=.5),'eps 0.9 front 0.5 back':dict(eb=.5),'red absorbed 20%':dict(X=(.2,.2,.7)),'red absorbed 30%':dict(X=(.3,.3,.6)),'power stays inside the sphere (all becomes heat)':dict(eta0=0.,kT=0.)}.items():
    f=dict(through);f.update(ch);
    for K in(5000,10000): r=solve(D[K],**f);sens[f'{K} rings, red goes through, '+nm]=dict(hottest_lit=round(float(r['lit'].max())),mean=round(r['mean']),electric=round(r['elec'],3))
f=dict(cells);f.update(eta0=0.,kT=0.)
for K in(5000,10000): r=solve(D[K],**f);sens[f'{K} rings, black cells, power stays inside']=dict(hottest_lit=round(float(r['lit'].max())),mean=round(r['mean']))
print(json.dumps(sens,indent=0))
# seeds / second method
T,l,x=layers();ir=np.average(k['ir2'][0::2],weights=k['A'][0::2]);b1=solve(k,ef=1.,eb=1.)
o=np.argsort(k['r'][0::2]);cs=np.cumsum(k['A'][0::2][o]);q=np.searchsorted(cs/cs[-1],[.05,.5,.95])
eps1=[round(float(np.average(b1['T'][o][max(0,i-4):i+5],weights=k['A'][0::2][o][max(0,i-4):i+5]))) for i in q]
rr=[float(k['r'][0::2][o][i]) for i in q]
sh=[round(float((T[int(z*399)]+273.15)*(0.565/y)**.5-273.15)) for z,y in zip((.05,.5,.95),rr)]
m2=float(((T+273.15)**4).mean()**.25-273.15)
out['second_method']=dict(what='400 thin see-through shells with the same 1.69 layers, black',shells_mean=round(m2),rays_mean=round(b1['mean']),shells_inner_middle_outer=sh,rays_inner_middle_outer=eps1,shells_light=round(1-np.exp(-1.69),3),rays_light=round(b1['catch'],3));print(out['second_method'])
# push of the heat
push={}
al=.0077*4.54/4.54 # push/gravity of full sunlight, 100 g/m2 absorbing: 4.54e-5 / 5.93e-3
psi=(np.arange(8)+.5)*np.pi/8
for tag,film,O in(('cells',cells,np.zeros(160)),('through200',through,np.repeat(RC[10000,200,N[5]]['open'],2)),('mirror200',mirror,np.repeat(RC[10000,200,N[4]]['open'],2))):
    r,T,P,a,h=packets(k,film,O,0,5,run=False,tag=tag);S0=S1*k['ir2'][0::2]/C;U=P/S0[:,None]
    sun=(U[:,0]+U[:,3]).reshape(10,8);heat=U[:,6].reshape(10,8);side=(U[:,1]+U[:,4]+U[:,7]).reshape(10,8);
    # simple check of the heat push from the matrix: diffuse light and glow on both faces, 2/3 each
    Gf,Gb=r['Gf'],r['Gb'];Jf,Jb=r['J'][0::2],r['J'][1::2];chk=((2/3*(Gf+Jf-Gb-Jb))/C/S0).reshape(10,8)
    # slow turning of the oval in one lap from a push that differs between near and far point (first order, Gauss): shift = a * integral beta cos f df
    e=np.array([.18*np.sin(np.arcsin(np.sin(np.radians(84))*np.sqrt((g+.5)/10))/2)/np.sin(np.radians(42)) for g in range(10)])
    sh=[]
    for u in(sun,sun+heat):
        o_=[]
        for g in range(10):
            M=np.linspace(0,np.pi,2001);E=M.copy()
            for _ in range(20):E=M+e[g]*np.sin(E)
            f=2*np.arctan(np.sqrt((1+e[g])/(1-e[g]))*np.tan(E/2));f[-1]=np.pi;b=al*np.interp(M,psi,u[g]);o_.append(2*np.trapezoid(b*np.cos(f),f)*.565*1.496e8)
        sh.append(np.array(o_))
    push[tag]=dict(sun_near=sun[:,0].round(2).tolist(),sun_far=sun[:,7].round(2).tolist(),heat_near=heat[:,0].round(2).tolist(),heat_far=heat[:,7].round(2).tolist(),heat_over_sun_far=(heat[:,7]/sun[:,7]).round(1).tolist(),heat_mean=round(float(np.average(heat.ravel(),weights=a)),2),sun_mean=round(float(np.average(sun.ravel(),weights=a)),2),share_film_heat_more_than_sun=round(float((a*(heat.ravel()>sun.ravel())).sum()/a.sum()),2),side_max=round(float(np.abs(side).max()),3),side_over_light_max=round(float(np.abs(side/k['L'][0::2].reshape(10,8)).max()),2),matrix_check_rms=round(float((chk-heat).std()),3),matrix_check_mean=round(float((chk-heat).mean()),3),oval_shift_km_per_lap_sun_only=sh[0].round(-3).tolist(),oval_shift_with_heat=sh[1].round(-3).tolist())
    print(tag,json.dumps(push[tag]))
mis=2/3*.1*SB*(np.array([r['T'].max(),r['T'].min()])+273.15)**4
push['face_mismatch_0.1']='own glow pushes %.1f%% of full sunlight at the hot end, %.1f%% at the cool end'%tuple(100*mis/np.array([S1*k['ir2'][0::2].max(),S1*k['ir2'][0::2].min()]));print(push['face_mismatch_0.1'])
out.update(designs=des,worse_material=sens,push=push,sunlight_shares={'below 0.87 micron':round(bbfrac(.87),3),'below 1.1':round(bbfrac(1.1),3),'below 1.8':round(bbfrac(1.8),3)},single_plate_black={str(d):round((S1/d**2/2/SB)**.25-273.15) for d in(.479,.565,.689)})
print(out['single_plate_black']);json.dump(out,open('heat.json','w'),indent=1,default=float)
# the film we would really recommend: cautious values (glow 0.8, 15% of the red absorbed)
real=dict(ef=.8,eb=.8,V=(.92,.9,0),X=(.15,.15,.75),**CELL); RR={}
REC={}
for K,c in((5000,None),(5000,200),(5000,150),(7500,None),(7500,200),(10000,None),(10000,200),(10000,150)):
    r=cap(D[K],c,real) if c else solve_open(D[K],real,np.zeros(160)); RR[K,c]=r; q=row(r); q['blinds_open_mean']=round(float(np.average(r['open'],weights=r['a'])),2) if c else 0; q['blinds_open_max']=round(float(r['open'].max()),2) if c else 0; REC[f'{K} rings, '+(f'blinds keep {c} C' if c else 'no blinds')]=q; print('REC',K,c,q)
for K,c,n in((5000,None,400000),(10000,200,400000)):
    O=np.repeat(RR[K,c]['open'],2) if c else np.zeros(160); import os
    tg=f'real{K}'; r,T,P,a,h=packets(D[K],real,O,n,9,K=K,run=not os.path.exists(f'p_{tg}.txt'),tag=tg); d=T-r['T']; print('CHECK',K,h,'| matrix elec %.4f heat %.4f'%(r['elec'],r['heat']),'T diff mean %.2f rms %.2f'%(d.mean(),d.std())); REC[f'packet check {K}']=dict(text=h,rms_K=round(float(d.std()),1))
    REC[f'groups {K}']={x:G(r[x]) for x in('T','lit','dark')}
r=solve(D[5000],**dict(real,eta0=0.,kT=0.));REC['5000 rings, power stays inside']=round(float(r['lit'].max()))
out['cautious_film']=REC;json.dump(out,open('heat.json','w'),indent=1,default=float)
