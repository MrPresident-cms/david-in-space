"""How often does the Earth hide the collectors from a relay 35,786 km up? Bunch against collectors spread round their loop. python3 shadow.py
Circular Earth orbit, collectors on a halo-like ellipse round the balance point (period 178 days), relay in a circular 24 h orbit. Straight light rays, Earth 6,378 km + 100 km of air."""
import numpy as np, json
R=6478e3; RG=42164e3; OB=np.radians(23.44); Y=365.25; D0=1.5e9; PL=178.; DT=2.                    # DT minutes
t=np.arange(0,Y*1440,DT)/1440; lam=2*np.pi*t/Y                                                      # Sun's ecliptic longitude, 0 = March
s=np.array([np.cos(lam),np.sin(lam),0*lam]); tg=np.array([-np.sin(lam),np.cos(lam),0*lam]); z=np.array([0,0,1.])
def relay(inc=0.,node=0.,ph=0.):
    a=2*np.pi*t/.99727+ph; u,i=np.radians(node),np.radians(inc)
    x=np.array([np.cos(a),np.sin(a)*np.cos(i),np.sin(a)*np.sin(i)]); x=np.array([x[0]*np.cos(u)-x[1]*np.sin(u),x[0]*np.sin(u)+x[1]*np.cos(u),x[2]])   # equator frame
    return RG*np.array([x[0],x[1]*np.cos(OB)+x[2]*np.sin(OB),-x[1]*np.sin(OB)+x[2]*np.cos(OB)])      # ecliptic frame
def hidden(rel,Ay,Az,ph):
    th=2*np.pi*t/PL+ph; c=(D0+Ay/3.2*np.cos(th))*s+(-Ay*np.sin(th))*tg+Az*np.cos(th)*z[:,None]       # collector seen from the Earth
    d=c-rel; L=np.sqrt((d*d).sum(0)); u=d/L; k=-(rel*u).sum(0); m2=(rel*rel).sum(0)-k*k; return (k>0)&(m2<R*R)      # ray passes the Earth closer than R
def runs(x):
    e=np.flatnonzero(np.diff(np.r_[0,x.astype(int),0])); return (e[1::2]-e[::2])*DT
def stat(H,note):                                                                                    # H: collectors x time
    f=H.mean(0); day=int(1440/DT); nd=len(f)//day; perday=f[:nd*day].reshape(nd,day).sum(1)*DT/60
    # longest stretch with all dark, deepest dip, energy missing on the worst day in hours of full power, share of year energy lost
    r=runs(f>.999); return dict(note=note,deepest_dip=round(float(f.max()),3),longest_total_dark_min=float(r.max()) if len(r) else 0.,total_dark_hours_year=round(float((f>.999).sum()*DT/60),1),energy_lost_share=round(float(f.mean()),4),worst_day_missing_h=round(float(perday.max()),2),days_with_loss=int((perday>0).sum()),days_total_dark=int((f[:nd*day].reshape(nd,day)>.999).any(1).sum()))
O={}
if __name__=='__main__':
    e0=relay(); O['one point, relay over the equator']=stat(hidden(e0,0,0,0)[None],'collectors all at the balance point')
    N=24; ph=2*np.pi*np.arange(N)/N
    for Ay in (100e6,200e6,300e6,400e6,500e6,666.7e6):
        Az=.18*Ay; B=[stat(hidden(e0,Ay,Az,p)[None],'') for p in ph[::4]]
        S=[stat(np.array([hidden(e0,Ay,Az*sg,p+q) for p in ph]),'') for sg in (1,-1) for q in (0,.13)]
        O[f'loop {Ay/1e6:.0f} thousand km to each side']=dict(bunch_longest_dark_min=[min(b['longest_total_dark_min'] for b in B),max(b['longest_total_dark_min'] for b in B)],bunch_dark_hours=[min(b['total_dark_hours_year'] for b in B),max(b['total_dark_hours_year'] for b in B)],spread_deepest_dip=max(b['deepest_dip'] for b in S),spread_total_dark_min=max(b['longest_total_dark_min'] for b in S),spread_energy_lost=max(b['energy_lost_share'] for b in S),spread_worst_day_missing_h=max(b['worst_day_missing_h'] for b in S),spread_days=max(b['days_with_loss'] for b in S))
    r20=relay(20,180); r20b=relay(20,0)
    for nm,r in (('tilt 20 node 180',r20),('tilt 20 node 0',r20b)):
        O[nm]=dict(point=stat(hidden(r,0,0,0)[None],''),spread_666=stat(np.array([hidden(r,666.7e6,120e6,p) for p in ph]),''))
    # collectors needed for the smooth dip
    for N in (4,8,12,24,48): O[f'spread of {N}, loop 666.7']=max(stat(np.array([hidden(e0,666.7e6,120e6,2*np.pi*k/N+q) for k in range(N)]),'')['deepest_dip'] for q in (0,.1,.2))
    # geometry by hand
    th=np.degrees(np.arcsin(R/RG)); O['by hand']=dict(earth_half_width_deg=round(float(th),2),longest_min=round(float(2*th/360*1436.07),1),loop_half_width_deg=round(float(np.degrees(np.arctan(666.7/1500))),1),wider_than_shadow_from_Ay_km=round(float(np.tan(np.radians(th))*1.5e6)),sun_fade_seconds=round(2*np.radians(.2666)*RG/3074.7),one_collector_1km_relay_s=round(1000/3074.7,2),air_layer_100km_s=round(100/3.0747))
    json.dump(O,open('shadow_out.json','w'),indent=1); print(json.dumps(O,indent=1))
