"""OLD: sums of the dropped collector of 245 m (Rev D). Kept so that weight.py and heat2.py still give their published numbers. The plan of today (205 m) is in mission_calc.py.
Sums for chapters 4 and 5 of the Arc One design book. SI units. Everything the pages print comes from here."""
import math,json
import numpy as np
from scipy.optimize import brentq
from scipy.integrate import quad
C=json.load(open('./calc.json')); g0=9.80665; pi=math.pi; R={}
m1=C['wet']*1e3; dry=C['dryM']*1e3; mst=C['s2'][1]*1e3; prop=C['s2'][2]*1e3
# ---------- release ring
v=.30; D=4.4; r=D/2
# at first release: one collector leaves; the other, the empty stage and the fuel for the way down stay
dn=C['dn']; mrest=m1+400+mst; mstay=mrest*math.exp(dn/370/g0)     # still holds the fuel for the trip down
mu=m1*mstay/(m1+mstay); E=.5*mu*v*v; R.update(m1=m1,mstay=mstay,mu=mu,E=E,Eold=.5*m1*v*v)
ns=12; stroke=.060; k=E*2/ns/stroke**2; F0=k*stroke; R.update(ns=ns,stroke=stroke,k=k,F0=F0,Ftot=F0*ns,Eeach=E/ns)
w=math.sqrt(ns*k/mu); tpush=pi/2/w; R['tpush']=tpush; Rc=2.2; R['Rs']=2.0
# collector inertia across, about its middle: cylinder 6.2 x 4.9 m, evenly filled
def Icyl(m,D,h): return m*(3*(D/2)**2+h*h)/12
I1=Icyl(m1,6.2,4.9); R['I1']=I1
# spring errors: each one 2% strong or weak (matched), 12 at radius 2.0; arm at right angle; random and worst
arm=2.0; J=mu*v; R['J']=J
sig=.02; w_rand=arm*(J/ns)*sig*math.sqrt(ns/2)/I1; w_one=arm*(J/ns)*.10/I1; w_dead=arm*(J/ns)/I1; R.update(w_rand=math.degrees(w_rand),w_one=math.degrees(w_one),w_dead=math.degrees(w_dead))
off=.02; R['w_cg']=math.degrees(J*off/I1)      # push line 20 mm beside the centre of mass
# one latch opens late: the unit turns about the shut latch. springs push at distances r+x from it
I2=Icyl(mstay,6.2,8.1)
xs=[arm*math.cos(2*pi*(i+.5)/ns) for i in range(ns)]
hcg=2.45; Iq=I1+m1*(r*r+hcg**2); Iq2=I2+mstay*(r*r+4.05**2); Ired=1/(1/Iq+1/Iq2)
Ksp=k*sum((r+x)**2 for x in xs); M0=F0*sum(r+x for x in xs); R.update(Iq=Iq,Iq2=Iq2,Ired=Ired,M0=M0)
def late(dt):
    """turning rate between the two parts after dt seconds on one shut latch (all springs still pushing), deg/s; and gap at the far side, m"""
    n=4000; h=dt/n; th=0.; om=0.
    for _ in range(n):
        M=sum(max(0.,F0-k*th*(r+x))*(r+x) for x in xs); om+=M/Ired*h; th+=om*h
    # share of the turning that the collector itself gets
    return math.degrees(om)*Ired/Iq, th*2*r*1e3
R['late']=[(d,)+late(d) for d in (.02,.05,.1,.2,.3,.5,1.,2.)]
R['dtmax']=brentq(lambda d: late(d)[0]-.25,.001,3); R['dt05']=brentq(lambda d: late(d)[0]-.5,.001,4) if late(4)[0]>.5 else None
# never opens: all spring energy goes into the swing about the shut latch, then the far side is stopped by nothing
R['never']=math.degrees(math.sqrt(2*E/Ired))*Ired/Iq
R['gap']=[(t,v*t*1e3) for t in (1,5,60)]; R['kmafter2h']=v*7200/1e3
# what tips the package may do before it touches: 100 mm guide cone pins, half gap 6 mm
# latch load: while the stack rides in the rocket, bending wants to open the ring
def ring(Marm,m,nlat,Rl,gax=6.4,glat=2.): M=m*g0*glat*Marm; N=m*g0*gax; return M,N
Mb,Nb=ring(2.45,m1,4,r); T_top=max(0,(2*Mb/(4*r) - 0)); R.update(Mtop=Mb,Ntop=Nb)
M2=(2*m1+400)*g0*2*4.9; N2=(2*m1+400)*g0*6.4; R.update(Mbot=M2,Nbot=N2)
# line load at the 4 400 ring, mean radius 2.2: along and bending; the worst pulling case: 2 g across with the rocket pulling back 1.5 g (engine off, bounce)
la=lambda M,N,rr: (N/(2*pi*rr)/1e3, M/(pi*rr*rr)/1e3)
R['line44']=la(M2,N2,2.2); R['line30']=la((2*m1+400)*g0*2*4.5,N2,1.5)
pull=-1.5; Npull=(2*m1+400)*g0*pull; ln=la((2*m1+400)*g0*2*4.9,Npull,2.2); R['pull44']=-(ln[0]-ln[1]); lnT=la(m1*g0*2*2.45,m1*g0*pull,2.2); R['pull44top']=-(lnT[0]-lnT[1])
tens=1.4*R['pull44']; R['latchF']=tens*1e3*2*pi*2.2/4      # if 4 latches alone had to hold the peak all round (upper bound)
# with 4 latches: tension from moment M on 4 points at 90 deg: worst F = M/(2r) when moment axis passes two of them, + axial/4
F4=1.4*(M2/(2*2.2)+(2*m1+400)*g0*1.5/4); F4t=1.4*(m1*g0*2*2.45/(2*2.2)+m1*g0*1.5/4); R.update(F4=F4,F4t=F4t)
F12=1.4*(2*M2/(12*2.2)+(2*m1+400)*g0*1.5/12); R['F12']=F12; F24=1.4*(2*M2/(24*2.2)+(2*m1+400)*g0*1.5/24); R['F24']=F24
for q in ('F4','F12','F24'): R['d_'+q]=1e3*math.sqrt(4*R[q]/pi/900e6)

# ---------- 24 linked hooks, 4 drives
nh=24; pre=1.2*F24/1.4; mu_b=.01; Fh=pre*mu_b*15/60 if False else pre*.01*.25; R.update(pre=pre,Fh=Fh,Fdrive=6*Fh,Fneed=2*3*6*Fh)
tol=.3; spd=20.; R['spread']=tol/spd; R['w_spread']=late(R['spread'])[0]
# friction of one hook: pivot pin (needle rollers) and the roller in the jaw; the cam slot moves the tail 36.7 mm for 60 mm of ring travel
th=math.radians(30); tail=50-(50*math.cos(th)-60*math.sin(th)); slope=tail/60
Fp=pre*.01*15/60; Fj=pre*.01*8/20*90/60; Fh=(Fp+Fj)*slope; R.update(tail=tail,Fp=Fp,Fj=Fj,Fh=Fh,Fdrive=6*Fh,Fneed=2*3*6*Fh,Favail=40e3,dsig=(F24*47/(60*40**2/6)+F24/2400),hertz=.418*math.sqrt(pre*2e5/60/20),power=6*Fh*.02)
R['mring']=90e-3*10e-3*2*pi*2.255*2700; R['mrel']=24*4+R['mring']+32+24
# ---------- springs for the second release: collector against the empty stage
mst2=(400+mst)*math.exp(dn/370/g0); mu2=m1*mst2/(m1+mst2); R.update(mst2=mst2,E2=.5*mu2*v*v,v2same=math.sqrt(2*E/mu2),vstage=v*mu2/mst2)
# ---------- engine pod hinge
mp=C['mass']['engines']*1.2e3/4; Ip=mp*(2.**2+.5**2)/3; om=math.radians(.25); Ta=Ip*om/5; Tf=2.; Th=8.; Tl=C['T']/4*1.0; R.update(mp=mp,Ip=Ip,Tpod_need=2*(1.1*Ta+3*Tf+3*Th)+1.25*Tl,Tpod_acc=Ta,Tpod_load=Tl,pod_g=mp*g0*1.0,pod_t45=45/.25/60,pod_t95=95/.25/60,Fpod=mp*g0*6.4*1.4)
# ---------- boom section: two cosine shells 500 x 440 with two lips of 50
b_=.25; hh=.22; t=.5e-3; Eb=90e9; ds=lambda x:math.sqrt(1+(hh*pi/2/b_*math.sin(pi*x/2/b_))**2); Y=lambda x:hh*math.cos(pi*x/2/b_)
arc=quad(ds,-b_,b_)[0]; I_x=2*quad(lambda x:Y(x)**2*ds(x)*t,-b_,b_)[0]; I_y=2*quad(lambda x:x*x*ds(x)*t,-b_,b_)[0]+4*t*.05*.275**2; Acs=2*arc*t+4*t*.05
EI=1.508e6; L=C['boom']; R.update(arc=arc,flat=arc+.1,Ismall=I_x,Ibig=I_y,Itube=pi*hh**3*t,EIsmall=Eb*I_x,EIbig=Eb*I_y,Acs=Acs,kgm_bare=Acs*1600,kgm_12=Acs*1600*1.2)
def coil(ri,L=L,tt=2*t,pk=.85): return math.sqrt(ri**2+L*tt/pk/pi)
R.update(coil300=2*coil(.15),coil600=2*coil(.30),turns=(coil(.30)-.30)/(2*t/.85)); 
Dp=Eb*t**3/12/(1-.09); rs=hh; Uflat=2*.5*Dp*quad(lambda x:(hh*(pi/2/b_)**2*math.cos(pi*x/2/b_)/ds(x)**3)**2*ds(x),-b_,b_)[0]; Ucoil=lambda rr:2*.5*Dp*(arc+.1)/rr**2; R.update(Uflat=Uflat,Uc_out=Ucoil(coil(.3)),Uc_in=Ucoil(.3),Ucoil_all=(Uflat+Ucoil(.345))*L,strain=t/2/.3*100,strain_flat=t/2*hh*(pi/2/b_)**2*100)
R['T_roll']=40*.05; R['T_out']=40*coil(.3); R['T_in']=40*.3; R['slip_in']=40*coil(.3)/.3; R['n_roll']=.025/.05/2/pi*60
buck=lambda l:pi**2*EI/4/l**2; R.update(buck=buck(L),buck35=buck(C['small']/2**.5),fac35=buck(L)/35,fac40=buck(L)/40,fac52=buck(L)/52,buck80=.8*buck(L))
R['adh']=(40-12)/(2*1.25)
# ---------- swinging
film=(C['mass']['film']+C['mass']['tiles']+C['mass']['harness'])*1e3; sigf=film/245**2; lb=1.33
def freqs(l,push=35.):
    a=l*2**.5; mf=sigf*a*a; k_=3*EI/l**3; m0=.24*lb*l+.25*mf/4+5; f0=math.sqrt(k_/m0)/2/pi
    Mg=.24*lb*l+mf/8+5                                    # film hangs from the four tips, all tips move together: per boom, half of one quarter from each side
    P_=(4*(.392*lb*l+5)+2*mf/3); Mt=dry; Me=4*Mg-P_**2/Mt; f1=math.sqrt(4*k_/Me)/2/pi; q=math.sqrt(max(0,1-push/buck(l))); return f0*1e3,f1*1e3,f1*q*1e3,math.sqrt(k_/Mg)/2/pi*1e3
R.update(film=film,sigf=sigf,fr=freqs(L),fr_small=freqs(C['small']/2**.5),fr41=freqs(L,41.))
# ---------- film
Tn=35/((245-49)*2**.5); R['Tn_small']=10/(49*2**.5); R.update(Tn=Tn,film_mode=1/(2**.5*245)*math.sqrt(Tn/sigf)*1e3,corner1=35/1.285,corner1MPa=35/1.285/17e-6/1e6,shrink=18e-6*(59.5+116.3)*L)
p=C['light']/245**2; R.update(p=p,belly=.0737*p*245**2/Tn); B=4e9*(17e-6)**3/12/.91; lam=2*math.sqrt(pi)*(B/Tn)**.25*math.sqrt(122.5); R.update(wave=lam,slope=math.degrees(2*math.sqrt(1e-3)),wloss=(2*math.sqrt(1e-3))**2/4*100,wamp=lam/pi*math.sqrt(1e-3)*1e3)
# spool: 98 layers at the middle, none at the ends, two arms wound together
# two pieces: small sail 49 x 49 m less the 12 m hub opening, and a frame from 49 to 245 m round it. 25% packing as before
lay=6.5/245**2; sig12=film*1.2/245**2; Hh=122.5
def spool(area,width,ri,half,inner,n=4001):
    """rolled pack of one quarter: outer radius, turns, layers in the middle, thickness of the pack in the middle"""
    A=area*lay/width; ro=math.sqrt(ri*ri+A/pi); x=np.linspace(0,half,n); st=np.minimum((half-inner)/width,(half-x)/width); t=st*lay; k=A/2/np.trapezoid(t,x); c=np.concatenate([[0],np.cumsum((t[1:]+t[:-1])/2*np.diff(x))])*k; rr=np.sqrt(ri*ri+2/pi*c)
    return ro,float(np.trapezoid(1/(2*pi*rr),x)),(half-inner)/width,(half-inner)/width*lay*1e3
Abig=(245**2-49**2)/4; Asm=(49**2-12**2)/4; ri=.1476; ro,tu,ly,pm=spool(Abig,1.25,ri,Hh,24.5); R.update(ro=ro,ri=ri,layer=lay*1e3,packmid=pm,layers=ly,spool_turns=tu,mspool=Abig*sig12)
ris=.075; ros,tus,lys,pms=spool(Asm,1.0,ris,24.5,6.); ros55=math.sqrt(ris**2+(55**2-144)/4*lay/1.0/pi); ros15=math.sqrt(ris**2+Asm*lay*25/15/1.0/pi)
# hardware of one small spool, kg: carbon core tube 150 x 1.5, two flanges, brake motor with bearings, bracket with ride pin, cable twist box
hw=dict(core=pi*.15*1.5e-3*1.08*1600,flanges=2*pi/4*.34**2*2.0,motor=1.5,bracket=1.6,box=1.5); mhw=sum(hw.values()); coll=2.5; cords=.5
R.update(sm=dict(ro=ros,turns=tus,layers=lys,pack=pms,film=Asm*sig12,film0=Asm*sig12/1.2,hw=mhw,all1=Asm*sig12+mhw,extra=4*(mhw+coll+cords),ro55=ros55,ro15=ros15,area=4*Asm,kW=4*Asm*1361*.19/1e3,F=(Asm*sig12+mhw)*g0*6.4*1.4,cone=math.hypot(0,0)+2010-(2200-1.4*160+8/.581),out=3100-math.hypot(3090,170),empty=None))
R['Fspool']=(R['mspool'])*g0*6.4; R['Fspool_side']=R['mspool']*g0*2; R['fibres_spool']=9600/4; R['bundle']=2*math.sqrt(2400*pi/4*.25**2/.6/pi)
# how the film comes out: folds run along the outer edge, the middle of the pack sits on the spool. e = tip position along x and y
H=122.5; rsp=2.39
def filmout(d):
    e=d/2**.5; need=math.hypot(e,e-rsp)
    if need<H: return need,rsp,e
    return H,e-math.sqrt(max(0,H*H-e*e)),e
de=brentq(lambda d: math.hypot(d/2**.5,d/2**.5-rsp)-H,50,170); R['empty_at']=de; R['empty_pc']=de/L*100
es=C['small']/2; R['small_arm']=filmout(C['small']/2**.5)[0]; R['small_area']=8*.5*es*rsp; R['small_kW']=R['small_area']*1361*.95*.2/1e3; R['small_plan']=C['smallP']
R['snap']=[(q,.025/2**.5*(1+(H-q)/math.sqrt(H*H-(H-q)**2))*1e3) for q in (10,1,.1)]
R['Tarm']=12/2/math.cos(pi/4); R['Tspool']=2*R['Tarm']*R['ro']
# ---------- cooling wings and cover
ths=.8; mw=C['mass']['radiators']*1.2e3/8; R.update(mw=mw,mpanel=mw/42,cable0=2*ths/1.25*41/42,cable5=2*ths/1.25*41/42/math.sin(math.radians(5)),wt=52.5/.1/60,Ewing=41*ths*pi,vfree=math.sqrt(2*41*ths*pi/(mw/3)))
mc=pi*2.14**2*3; Ic=5/4*mc*2.14**2; wc=math.radians(1.75); R.update(mc=mc,Ic=Ic,Tc=Ic*wc/10,Tc_need=2*(1.1*Ic*wc/10+3*1.0+3*.5),tc=112/1.75)
# ---------- open craft
k_=3*EI/L**3; mag=1/(1-35/buck(L)); tip=C['light']/4*2/3; R.update(ktip=k_,mag=mag,Ftip=tip,d_sun=tip/k_*mag); xf=(59.5+273.15)**4; a_=(.85/(2-.85))/.85; x1=xf/(1+a_/(1+a_)); x2=a_/(1+a_)*x1; T1,T2=x1**.25,x2**.25; R.update(T1=T1-273.15,T2=T2-273.15); R['d_heat']=.5e-6*(T1-T2)/.5*L*L/2*mag
mt=film/4*2/3+3/8*lb*L+5; R.update(mt=mt,acc_open=C['T']/dry,d_eng=C['T']/dry*mt/k_*mag); Mg=.24*lb*L+film/8+5; al=.5*k_/mag/(Mg*L); Iz=film*245**2/12+2*lb*L**3/3; R.update(alpha=al,Itilt=Iz,Mturn=al*Iz,t001=math.radians(.01)/al,rootM=35*(R['d_heat']+.3)+tip*L); W=2*.5*Eb*t/hh*.6*.5; R['wallwr']=.6*.5*Eb*t/hh/1e6; R['rootS']=R['rootM']/(pi*hh**2*t)/1e6
# ---------- core wall: skin with ribs. smeared orthotropic cylinder, NASA SP-8007
Ea=68.9e9; nu=.33; rho=2700; Rc=1.5; Lc=3.5; Fy=240e6
def wall(ts,b1,h1,s1,b2,h2,s2,inside=True):
    Q=Ea/(1-nu**2); G=Ea/2/(1+nu); A1=b1*h1; A2=b2*h2; e1=(ts+h1)/2; e2=(ts+h2)/2      # ribs outside positive, skin middle as reference
    Ex=Q*ts+Ea*A1/s1; Ey=Q*ts+Ea*A2/s2; Exy=nu*Q*ts; Gxy=G*ts; D_=Q*ts**3/12
    Dx=D_+Ea*(b1*h1**3/12+A1*e1**2)/s1; Dy=D_+Ea*(b2*h2**3/12+A2*e2**2)/s2; Dxy=4*G*ts**3/12+2*nu*D_+G*(h1*b1**3/3/s1+h2*b2**3/3/s2); Cx=-Ea*A1/s1*e1; Cy=-Ea*A2/s2*e2     # ribs inside
    best=(9e99,0,0); sg_=1 if inside else -1; Cx*=sg_; Cy*=sg_
    for m in range(1,40):
        for n in range(0,60):
            a=m*pi/Lc; c=n/Rc; a11=Ex*a*a+Gxy*c*c; a22=Ey*c*c+Gxy*a*a; a33=Dx*a**4+Dxy*a*a*c*c+Dy*c**4+Ey/Rc**2+2*Cy/Rc*c*c; a12=(Exy+Gxy)*a*c; a23=Ey/Rc*c+Cy*c**3; a31=Exy/Rc*a+Cx*a**3
            if n==0: N=(a33-a31**2/a11)/a**2
            else: N=(np.linalg.det([[a11,a12,a31],[a12,a22,a23],[a31,a23,a33]])/(a11*a22-a12**2))/a**2
            if N<best[0]: best=(N,m,n)
    nax=lambda E,A,e,D: D-A*e*e
    cx=Ea*A1/s1*e1/Ex; Dxn=Dx-Ex*cx**2; cy=Ea*A2/s2*e2/Ey; Dyn=Dy-Ey*cy**2; phi=1/29.8*math.sqrt(Rc/(Dxn*Dyn/Ex/Ey)**.25); gam=1-.901*(1-math.exp(-phi)); sg=1/(ts+A1/s1)
    skin=4*pi**2*Ea*ts**2/12/(1-nu**2)/s1**2; rib=.43*pi**2*Ea/12/(1-nu**2)*(b1/h1)**2
    return dict(N=best[0]/1e3,m=best[1],n=best[2],gam=gam,Nd=best[0]*gam/1e3,tax=(ts+A1/s1)*1e3,skin=skin/1e6,rib=rib/1e6,teq=(ts+A1/s1+A2/s2)*1e3)
Nd=C['line']; best=None
W0=(2.6e-3,5e-3,34e-3,pi*3/112,5e-3,34e-3,250e-3); R['wallgeo']=W0; w_=wall(*W0); R['wall']=w_; R['wall_out']=wall(*W0,inside=False); R['wall_sig']=Nd/w_['tax']; R['weld']=Nd/7; R['weldlim']=Nd/1.4/7
R['mwall']=pi*3*Lc*w_['teq']*1e-3*rho
# ---------- cone and hoop rings
al_=math.atan(.7/.5); R['cone_deg']=math.degrees(al_); q30=1.4*sum(R['line30']); q44=1.4*sum(R['line44']); R.update(q30=q30,q44=q44,cone_s=q30/math.cos(al_),cone_t=q30/math.cos(al_)/240)
H30=q30*math.tan(al_)*1.5; H44=q44*math.tan(al_)*2.2; R.update(H30=H30,H44=H44,A30=H30*1e3/240,A44=H44*1e3/240)
a2=math.atan(.7/.3); lt=la(m1*g0*2*(2.45+1.2),m1*g0*6.4,1.5); lt44=la(m1*g0*2*(2.45+.9),m1*g0*6.4,2.2); q3t=1.4*sum(lt); q4t=1.4*sum(lt44); R.update(top_deg=math.degrees(a2),q3t=q3t,q4t=q4t,H3t=q3t*math.tan(a2)*1.5,H4t=q4t*math.tan(a2)*2.2)
rings=[('lower, 3 000',H30,1.5),('lower, 4 400',H44,2.2),('upper, 3 000',R['H3t'],1.5),('upper, 4 400',R['H4t'],2.2)]
R['rings']=[(n,round(H),round(H*1e3/240),round(H*1e3/240*1e-6*2*pi*r_*2700),round(H*1e3/500),round(H*1e3/500*1e-6*2*pi*r_*1600)) for n,H,r_ in rings]   # aluminium at 240 MPa; carbon hoop at 500 MPa (assumed)
# spool brackets
Ms=R['Fspool']*(2.39-1.5)*1.4; Pr=Ms/1.35; R.update(Mspool=Ms,Pring=Pr,Mring=.1366*Pr*1.5,Zring=.1366*Pr*1.5/Fy*1e6)
cone=pi*(1.5+2.2)*math.hypot(.5,.7)*R['cone_t']*1e-3*rho; tcone2=q3t/math.cos(a2)/240; cone2=pi*3.7*math.hypot(.3,.7)*tcone2*1e-3*rho; skirt=2*pi*2.17*.9*9.6; R.update(mcone=cone,tcone2=tcone2,mcone2=cone2,mskirt=skirt)
fr=2.1e-3*2*pi*1.45*rho; R['mframe']=fr
al_r=sum(x[3] for x in R['rings']); cf_r=sum(x[5] for x in R['rings']); parts=dict(wall=R['mwall'],lower_cone=cone,upper_cone=cone2,skirt=skirt,frames=4*fr,brackets=120.,joints=.08*(R['mwall']+cone+cone2)); R['parts']=parts; R['core_al']=sum(parts.values())+al_r; R['core_cf']=sum(parts.values())+cf_r
R['ball_F']=C['argon']*1e3/2*g0*6.4*1.4
# ---------- bolts between cone and 4 400 ring
nb=120; Fb=1.4*R['pull44']*1e3*2*pi*2.2/nb; R.update(nb=nb,Fb=Fb,bolt=Fb/ (84.3e-6)/1e6)
if __name__=='__main__':
    for a,b in R.items(): print(a,b)
