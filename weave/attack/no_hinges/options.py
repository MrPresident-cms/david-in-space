# What can each option push and turn? Hand sums. Unit: push of the light that is there on a black disc of the same size; moment = that push x radius. Film 90 %.
import numpy as np
phi=.9;arm=2/(3*np.pi) # arm: moment of a disc whose half is pushed by 1 more
need=lambda spin,R,om:0
# need for turning the axis once per lap: 1/2 sigma R^2 w Om / (P R) per area
P1=4.54e-6;sig=.1;au=.565;lap=158*86400;Om=2*np.pi/lap
def need(R,w,r=au):return .5*sig*R*w*Om/(P1/r**2)
print(f'needed moment: 50,000 km wheel, 2 turns a lap {need(2.5e7,2*Om):.4f}; 1.5 turns {need(2.5e7,1.5*Om):.4f}; 200 m wheel, one turn in 5 min {need(100,2*np.pi/300):.4f}, one turn a minute {need(100,2*np.pi/60):.4f}')
f=lambda s,d:1+s+2/3*d # push on a flat patch: mirror share s, dull reflection d
ik=f(.5,.3)-f(.1,.5);bm=f(.9,0)-f(.1,0)
for n,D in(('IKAROS type film (.5/.3 -> .1/.5)',ik),('ideal black <-> mirror (.1 <-> .9)',bm)):
    print(f'{n}: push changes by {D:.2f}; all film switched: +-{phi*D/2:.3f} away from Sun, moment {phi*D*arm:.4f}; 10 % of the film at the rim: moment {.1*phi*D/2*2/np.pi*.95*1:.4f}')
for asy in(0,.33):
    D=2/3*asy*.3;print(f'solar cells working <-> idle, electricity 30 %, glow front/back unequal by {asy:.2f}: push changes by {D:.3f}, moment {phi*D*arm:.4f}')
print(f'cells: share of heat that changes 0.30; the push changes only through unequal glow')
for mb,x in((.05,.5),(.1,.5),(.1,.39)):print(f'masses of {mb*100:.0f} % of the wheel moved by {x:.2f} R from the hub: moment {mb*x*1.0:.4f} (push 1.0)')
for th in(5,10,20):print(f'lean of the whole wheel by {th} deg: side push {2*.9*np.cos(np.radians(th))**2*np.sin(np.radians(th)):.3f} if all mirror, {2*.05*np.cos(np.radians(th))**2*np.sin(np.radians(th)):.3f} if cells')
for th in(20,35):
    t=np.radians(th);c=np.cos(t)
    for n,s1,d1,s0,d0 in(('ideal',.9,0,.1,0),('IKAROS',.5,.3,.1,.5)):print(f'glued strips at {th} deg, {n}: side push up to {phi/4*(2*(s1-s0)*c*c*np.sin(t)+2/3*(d1-d0)*c*np.sin(t))*4/np.pi:.3f}, moment {phi*arm*((s1-s0)*2*c**3+2/3*(d1-d0)*c*c-(s1+d1-s0-d0)*c+(d1-d0)*c):.3f}')
b=1.5*15e-6*50/25e-6;print(f'two-layer film 25 um, expansion differs by 15e-6, 50 K warmer: bends to a radius of {100/b:.1f} cm; keeping 50 K more costs {1.6*5.67e-8*(523.**4-473.**4):.0f} W per m2 of the bending zone')
