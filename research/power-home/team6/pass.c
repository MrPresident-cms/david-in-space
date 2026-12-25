// pass.c : energy bookkeeping only. One flat mirror on a circular orbit, one year, list of real solar parks.
// Orbit: circular, J2 drift of plane and phase. Sun: simple almanac formula. Shadow: cylinder of the Earth.
// Input (stdin): nfarm, then lat lon radius_km peakW_per_m2_land ; args: h_km inc_deg node(deg from Sun, or 999=earth fixed lon) lon step_s dead_s elmin_deg sunmax_deg area_m2
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#define PI 3.14159265358979323846
#define D (PI/180)
#define MU 398600.4418
#define RE 6378.137
#define J2 1.08262668e-3
#define AL 0.00465  /* Sun half width, rad */
static double overlap(double a,double b,double r){ // ellipse a>=b and circle r, same middle, km2
  double m=a<r?a:r,s=0;int n=40;for(int i=0;i<n;i++){double t=(i+.5)/n*PI/2,x=m*sin(t),y1=b*sqrt(fmax(0,1-x*x/a/a)),y2=sqrt(fmax(0,r*r-x*x));s+=fmin(y1,y2)*m*cos(t);}return 4*s*PI/2/n;}
int main(int c,char**v){double h=atof(v[1]),inc=atof(v[2])*D,node=atof(v[3]),lon0=atof(v[4]),dt=atof(v[5]),dead=atof(v[6]),em=atof(v[7]),sm=sin(atof(v[8])*D),A=atof(v[9]);int nf;
  if(scanf("%d",&nf)!=1)return 1;double la[64],lo[64],rf[64],de[64];for(int i=0;i<nf;i++)if(scanf("%lf%lf%lf%lf",la+i,lo+i,rf+i,de+i)!=4)return 1;
  double a=RE+h,n=sqrt(MU/a/a/a),k=1.5*J2*RE*RE/a/a*n,Od=-k*cos(inc),ud=n+k*(4*cos(inc)*cos(inc)-1);double se=sin(em*D);
  double Tlit=0,Tserve=0,Eref=0,Eair=0,Eland=0,Eel=0,Epk=0,wpk=0,Edusk=0,Edawn=0,cosm=0,catchm=0,slm=0;long passes=0;double passT=0,passMax=0;int cur=-1;double wait=0;int seen[64]={0};double farmsday=0;long day=-1;int days=0;double ef[64]={0};double run[64]={0};long vis_n=0;double vis_T=0;
  double Edirect=0; double sumEl=0;
  for(double t=0;t<365*86400.;t+=dt){double d=9496.5+t/86400;/* days since J2000 at 2026-01-01 0h */
    long dd=(long)(t/86400);if(dd!=day){for(int i=0;i<nf;i++){farmsday+=seen[i];seen[i]=0;}day=dd;days++;}
    double g=(357.529+.98560028*d)*D,q=(280.459+.98564736*d)*D,L=q+(1.915*sin(g)+.02*sin(2*g))*D,e=23.439*D;double S[3]={cos(L),cos(e)*sin(L),sin(e)*sin(L)};
    double gm=fmod(280.46061837+360.98564736629*d,360)*D,O,u;
    static double ra0=-9;if(ra0<-8)ra0=atan2(S[1],S[0]);
    if(node>900){O=0;u=gm+lon0*D;}else{O=ra0+node*D+Od*t;u=lon0*D+ud*t;}
    double cO=cos(O),sO=sin(O),cu=cos(u),su=sin(u),ci=cos(inc),si=sin(inc);double r[3]={a*(cO*cu-sO*su*ci),a*(sO*cu+cO*su*ci),a*su*si};if(node>900){r[0]=a*cu;r[1]=a*su;r[2]=0;}
    double rs=r[0]*S[0]+r[1]*S[1]+r[2]*S[2];int lit=rs>0||a*a-rs*rs>RE*RE;if(lit)Tlit+=dt;
    if(wait>0)wait-=dt;
    double best=0;int bi=-1;double bv[8]={0};int curok=0;double cv[8];
    for(int i=0;i<nf;i++){double th=gm+lo[i]*D,cl=cos(la[i]*D),N[3]={cl*cos(th),cl*sin(th),sin(la[i]*D)};double w[3]={r[0]-RE*N[0],r[1]-RE*N[1],r[2]-RE*N[2]};double s2=w[0]*w[0]+w[1]*w[1]+w[2]*w[2],s=sqrt(s2),sl=(w[0]*N[0]+w[1]*N[1]+w[2]*N[2])/s;double sf=S[0]*N[0]+S[1]*N[1]+S[2]*N[2];
      int ok=lit&&sl>se&&sf<sm;
      if(ok)run[i]+=dt;else if(run[i]>0){passes++;passT+=run[i];if(run[i]>passMax)passMax=run[i];run[i]=0;}
      if(!ok)continue;
      double cq=-(w[0]*S[0]+w[1]*S[1]+w[2]*S[2])/s; // angle at the mirror between Sun and target
      double ct=sqrt(fmax(0,(1+cq)/2));double tau=.1283+.7559*exp(-.3878/sl);double R=s*AL+.5*sqrt(4*A/PI)/1000*sqrt(ct); // km
      double P=1361*A*ct*.90;double En=P*tau/(PI*R*R*1e6);double ov=overlap(R/sl,R,rf[i]);double land=En*sl*ov*1e6;
      double E3[3]={-sin(th),cos(th),0},ee=(w[0]*E3[0]+w[1]*E3[1])/s,tr=sqrt(ee*ee+sl*sl);
      double el=En/1000*de[i]*tr*ov*1e6; // peak W per m2 land
      double mx=land*.21;if(el>mx)el=mx;
      double hr=0;{double ce=S[0]*E3[0]+S[1]*E3[1];hr=ce;}
      double val[8]={el,P,P*tau,land,En,ct,s,hr};if(i==cur){curok=1;for(int z=0;z<8;z++)cv[z]=val[z];}
      if(el>best){best=el;bi=i;for(int z=0;z<8;z++)bv[z]=val[z];}}
    Edirect+=best*dt;
    if(cur>=0&&!curok){cur=-1;wait=dead;}
    if(cur<0&&wait<=0&&bi>=0){cur=bi;for(int z=0;z<8;z++)cv[z]=bv[z];curok=1;}
    if(cur>=0&&curok){seen[cur]=1;Tserve+=dt;Eel+=cv[0]*dt;Eref+=cv[1]*dt;Eair+=cv[2]*dt;Eland+=cv[3]*dt;cosm+=cv[5]*dt;slm+=cv[6]*dt;Epk+=cv[4]*dt;if(cv[4]>wpk)wpk=cv[4];ef[cur]+=cv[0]*dt;if(cv[7]<0)Edusk+=cv[0]*dt;else Edawn+=cv[0]*dt;}
  }
  double y=3.6e9; // J->MWh
  printf("{\"lit_share\":%.4f,\"serve_h_per_day\":%.3f,\"refl_MWh\":%.2f,\"after_air_MWh\":%.2f,\"on_parks_MWh\":%.2f,\"dc_MWh\":%.3f,\"dc_MWh_no_gap\":%.3f,\"mean_W_m2\":%.4f,\"best_W_m2\":%.4f,\"mean_cos\":%.3f,\"mean_dist_km\":%.0f,\"passes_per_park_day\":%.3f,\"min_per_pass\":%.2f,\"max_min_per_pass\":%.2f,\"parks_per_day\":%.2f,\"evening_share\":%.3f,\"per_park_MWh\":[",
   Tlit/365/86400,Tserve/365/3600,Eref/y,Eair/y,Eland/y,Eel/y,Edirect/y,Tserve?Epk/Tserve:0,wpk,Tserve?cosm/Tserve:0,Tserve?slm/Tserve:0,passes/365./nf,passes?passT/passes/60:0,passMax/60,farmsday/365,Eel?Edusk/Eel:0);
  for(int i=0;i<nf;i++)printf("%s%.2f",i?",":"",ef[i]/y);printf("]}\n");return 0;}
