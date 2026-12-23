/* Arc One trip: Earth (with its flat shape J2), Moon and Sun as moving bodies, sunlight push, Earth's shadow, small electric push.
   Geocentric frame that does not turn, ecliptic axes. SI units. gcc -O3 -march=native -shared -fPIC -o trip2.so trip2.c -lm
   Sun and Moon places: short formulas of Vallado / Meeus (0.01 and 0.3 degrees). Concept study, no guidance law for a real craft. */
#include <math.h>
#include <string.h>
#include <stdlib.h>
#define PI 3.14159265358979323846
#define D 86400.
static const double GME=3.986004418e14,GMM=4.9048695e12,GMS=1.32712440018e20,RE=6378137.,AU=1.495978707e11,J2=1.08262668e-3,OB=23.4393*PI/180,CL=299792458.;
#define H0 3600.
static double *EP=0; static long NE=0; static double T0=0; /* day table: T0 in days after J2000 */
static double r2(double a){return a*PI/180;}
static void eph(double d,double*S,double*M){ /* d days after J2000; ecliptic of date taken as fixed (error 0.014 deg a year, no matter) */
  double T=d/36525.; double lm=280.460+36000.771*T, Ms=357.5291092+35999.05034*T;
  double l=lm+1.914666471*sin(r2(Ms))+0.019994643*sin(2*r2(Ms)), R=(1.000140612-0.016708617*cos(r2(Ms))-0.000139589*cos(2*r2(Ms)))*AU;
  S[0]=R*cos(r2(l));S[1]=R*sin(r2(l));S[2]=0;
  double a=134.9+477198.85*T,b=259.2-413335.38*T,c=235.7+890534.23*T,e=269.9+954397.70*T,f=357.5+35999.05*T,g=186.6+966404.05*T;
  double L=218.32+481267.8813*T+6.29*sin(r2(a))-1.27*sin(r2(b))+.66*sin(r2(c))+.21*sin(r2(e))-.19*sin(r2(f))-.11*sin(r2(g));
  double B=5.13*sin(r2(93.3+483202.03*T))+.28*sin(r2(228.2+960400.87*T))-.28*sin(r2(318.3+6003.18*T))-.17*sin(r2(217.6-407332.20*T));
  double P=.9508+.0518*cos(r2(a))+.0095*cos(r2(b))+.0078*cos(r2(c))+.0028*cos(r2(e)); double r=RE/sin(r2(P));
  M[0]=r*cos(r2(B))*cos(r2(L));M[1]=r*cos(r2(B))*sin(r2(L));M[2]=r*sin(r2(B)); }
void init(double t0,long n){ free(EP); NE=n;T0=t0; EP=malloc(sizeof(double)*6*(n+3)); for(long i=0;i<n+3;i++) eph(t0+(i-1)*H0/D,EP+6*i,EP+6*i+3); }
static void bod(double t,double*o){ /* t seconds after T0, cubic between hours */
  double x=t/H0; long i=(long)floor(x); if(i<0)i=0; if(i>NE-1)i=NE-1; double u=x-i; const double*p=EP+6*i,*q=p+6,*r=q+6,*s=r+6;
  double w0=-u*(u-1)*(u-2)/6,w1=(u+1)*(u-1)*(u-2)/2,w2=-(u+1)*u*(u-2)/2,w3=(u+1)*u*(u-1)/6; for(int k=0;k<6;k++)o[k]=w0*p[k]+w1*q[k]+w2*r[k]+w3*s[k]; }
void bodies(double t,double*o){bod(t,o);}
/* switches */ static int MOON=1,SUNG=1,SHAD=1,J2ON=1; void sw(int m,int s,int sh,int j){MOON=m;SUNG=s;SHAD=sh;J2ON=j;}
static double kap=1e-30,REFL=.15; /* share of the light thrown back, the rest is taken in; thrown back in all directions (diffuse) or like a mirror */ static double SPEC=0.;
void optics(double refl,double spec){REFL=refl;SPEC=spec;}
/* shadow: 1 = full sunlight, 0 = none. Earth cone with half shadow */
static double lit(const double*r,const double*S){ if(!SHAD) return 1; double R=sqrt(S[0]*S[0]+S[1]*S[1]+S[2]*S[2]),x=(r[0]*S[0]+r[1]*S[1]+r[2]*S[2])/R; if(x>0) return 1; double rr=r[0]*r[0]+r[1]*r[1]+r[2]*r[2],h=sqrt(fmax(0,rr-x*x)); double u=RE-(-x)*(6.957e8-RE)/R,p=RE+(-x)*(6.957e8+RE)/R; if(h>=p) return 1; if(h<=u) return 0; if(u<0&&h<-u) return 1-(RE/(-x))*(RE/(-x))/((6.957e8/R)*(6.957e8/R)); return (h-u)/(p-u); }
/* gravity plus light push. n = way the lit face looks, A lit area, m kg */
static void grav(double t,const double*r,double A,double m,const double*n,double*a,double*B,double*li){
  bod(t,B); double r2_=r[0]*r[0]+r[1]*r[1]+r[2]*r[2],rr=sqrt(r2_),k=-GME/(r2_*rr); for(int i=0;i<3;i++)a[i]=k*r[i];
  if(J2ON&&rr<1e8){ double ce=cos(OB),se=sin(OB); double y=r[1]*ce-r[2]*se,z=r[1]*se+r[2]*ce; double c=-1.5*J2*GME*RE*RE/(r2_*r2_*rr),q=5*z*z/r2_; double ax=c*r[0]*(1-q),ay=c*y*(1-q),az=c*z*(3-q); a[0]+=ax;a[1]+=ay*ce+az*se;a[2]+=-ay*se+az*ce; }
  for(int b=0;b<2;b++){ if(b==0&&!SUNG)continue; if(b==1&&!MOON)continue; const double*P=B+3*b; double g=b?GMM:GMS; double d[3]={P[0]-r[0],P[1]-r[1],P[2]-r[2]},dd=sqrt(d[0]*d[0]+d[1]*d[1]+d[2]*d[2]),pp=sqrt(P[0]*P[0]+P[1]*P[1]+P[2]*P[2]); 
    /* stable form of the difference */ double qf=(r[0]*(r[0]-2*P[0])+r[1]*(r[1]-2*P[1])+r[2]*(r[2]-2*P[2]))/(pp*pp),fq=qf*(3+3*qf+qf*qf)/(1+pow(1+qf,1.5)); for(int i=0;i<3;i++)a[i]+=-g/(dd*dd*dd)*(r[i]+fq*P[i]); }
  *li=lit(r,B); if(A>0){ double d[3]={B[0]-r[0],B[1]-r[1],B[2]-r[2]},dd=sqrt(d[0]*d[0]+d[1]*d[1]+d[2]*d[2]); double s[3]={d[0]/dd,d[1]/dd,d[2]/dd},c=n?n[0]*s[0]+n[1]*s[1]+n[2]*s[2]:1; const double*nn=n?n:s; if(c>0){ double p=1361./CL*(AU/dd)*(AU/dd)*A*c*(*li)/m; for(int i=0;i<3;i++)a[i]-=p*((1-REFL*SPEC)*s[i]+REFL*(SPEC*2*c+(1-SPEC)*2./3)*nn[i]); } } }
static double nrm(const double*a){return sqrt(a[0]*a[0]+a[1]*a[1]+a[2]*a[2]);}
/* ---- spiral with a steering rule. par: 0 t0 s,1 inc(rad, equator),2 raan,3 place in orbit,4 r0 m,5 m0 kg,6 F N (74 engines),7 ve,8 k = sail power at start / power 74 engines need,9 sail area m2,
   10 loss of power per 32 belt days,11..14 lam at a = 8.4, 20, 60, 200 thousand km,15 wper (lift the low point),16 two way (0/1),17 most lean rad, 18 stop: apogee m, 19 stop day, 20 dt factor, 21 min lit, 22 engine power hub share, 23 stop at distance
   out rows: t,r3,v3,m,n3,thr,k,lit  ; returns rows. sum: 0 belt days,1 shadow h, 2 engine hours at full flow equivalent, 3 revs, 4 max slew rad/s, 5 max slew acc,6 end reason, 7 dv, 8 longest shadow s */
long spiral(const double*x0,const double*q,double*out,long nmax,long every,double*sum){
  double t=q[0],m=q[5],r[3],v[3]; if(x0){memcpy(r,x0,24);memcpy(v,x0+3,24);} else { double ci=cos(q[1]),si=sin(q[1]),cO=cos(q[2]),sO=sin(q[2]),cu=cos(q[3]),su=sin(q[3]),V=sqrt(GME/q[4]); double e[3]={q[4]*(cO*cu-sO*su*ci),q[4]*(sO*cu+cO*su*ci),q[4]*su*si},w[3]={V*(-cO*su-sO*cu*ci),V*(-sO*su+cO*cu*ci),V*cu*si}; double ce=cos(OB),se=sin(OB); r[0]=e[0];r[1]=e[1]*ce+e[2]*se;r[2]=-e[1]*se+e[2]*ce; v[0]=w[0];v[1]=w[1]*ce+w[2]*se;v[2]=-w[1]*se+w[2]*ce; }
  double pow_=1,nold[3]={0,0,0},rate=0,told=t; long n=0,st=0; memset(sum,0,80); double sh0=-1,ang=0,ro[3]; double vs=q[7];
  for(;;){ double rr=nrm(r),vv=nrm(v),E=vv*vv/2-GME/rr,h[3]={r[1]*v[2]-r[2]*v[1],r[2]*v[0]-r[0]*v[2],r[0]*v[1]-r[1]*v[0]},hh=nrm(h); double a=E<0?-GME/2/E:1e12,ec=sqrt(fmax(0,1+2*E*hh*hh/GME/GME)),rp=hh*hh/GME/(1+ec),ra=E<0?a*(1+ec):1e12,vp=hh/rp;
    double B[6],g[3],li; bod(t,B); li=lit(r,B); double d[3]={B[0]-r[0],B[1]-r[1],B[2]-r[2]},dd=nrm(d),s[3]={d[0]/dd,d[1]/dd,d[2]/dd};
    /* threshold */ double la=log(a/8.378e6),L; double kn[4]={0,log(20/8.378),log(60/8.378),log(200/8.378)}; if(la<=0)L=q[11];else if(la>=kn[3])L=q[14];else{int i=0;while(la>kn[i+1])i++;L=q[11+i]+(q[12+i]-q[11+i])*(la-kn[i])/(kn[i+1]-kn[i]);}
    double p[3],thh[3]={h[1]*r[2]-h[2]*r[1],h[2]*r[0]-h[0]*r[2],h[0]*r[1]-h[1]*r[0]},tn=nrm(thh); for(int i=0;i<3;i++)p[i]=v[i]/vp+q[15]*ec*(ra<1e12?rr/ra:0)*thh[i]/tn; double pn=nrm(p);
    double u[3]={0,0,0},thr=0,nn[3]={s[0],s[1],s[2]}; double k=q[8]*pow_;
    if(li>q[21]){ double best=0,bps=0; int bs=1; double al=acos(fmax(-1,fmin(1,(p[0]*s[0]+p[1]*s[1]+p[2]*s[2])/pn)));
      for(int sg=1;sg>=(q[16]>0?-1:1);sg-=2){ double A=sg>0?al:PI-al; double hi=fmin(q[17],A); for(int j=0;j<=24;j++){ double ps=hi*j/24; double c=fmin(1,k*li*cos(ps)),val=c*(pn*cos(A-ps)-L); if(val>best){best=val;bps=ps;bs=sg;} }
        if(best>0&&bs==sg){ double st_=hi/24; for(int z=0;z<4;z++){ st_/=2; for(int y=-1;y<=1;y+=2){ double ps=bps+y*st_; if(ps<0||ps>hi)continue; double c=fmin(1,k*li*cos(ps)),val=c*(pn*cos(A-ps)-L); if(val>best){best=val;bps=ps;} } } } }
      /* engines resting: turn already towards the next good direction */ if(best<=0){ bs=1; bps=0; if(al<PI/2){ double b2=-1,hi=fmin(q[17],al); for(int j=0;j<=24;j++){ double ps=hi*j/24,val=fmin(1,k*cos(ps))*cos(al-ps); if(val>b2){b2=val;bps=ps;} } } }
      double c0=(p[0]*s[0]+p[1]*s[1]+p[2]*s[2]),w[3]={bs*(p[0]-c0*s[0]),bs*(p[1]-c0*s[1]),bs*(p[2]-c0*s[2])},wn=nrm(w)+1e-30; for(int i=0;i<3;i++)nn[i]=cos(bps)*s[i]+sin(bps)*w[i]/wn;
      /* the craft can only turn at a limited rate */ if(q[22]>0&&st){ double c=fmax(-1,fmin(1,nold[0]*nn[0]+nold[1]*nn[1]+nold[2]*nn[2])),an=acos(c),mx=q[22]*(t-told); if(an>mx&&an>1e-6){ double f=sin(mx)/sin(an),e=sin(an-mx)/sin(an); for(int i=0;i<3;i++)nn[i]=e*nold[i]+f*nn[i]; double z=nrm(nn); for(int i=0;i<3;i++)nn[i]/=z; } }
      double cs=nn[0]*s[0]+nn[1]*s[1]+nn[2]*s[2],pj=bs*(p[0]*nn[0]+p[1]*nn[1]+p[2]*nn[2]); if(cs>0&&pj>L){ thr=fmin(1,k*li*cs); for(int i=0;i<3;i++)u[i]=bs*nn[i]; } }
    else if(st&&q[22]>0) memcpy(nn,nold,24);
    double alt=rr-RE; double w0=sqrt(rr*rr*rr/GME); double dt=fmin(q[20]*w0,7200.); 
    if(out&&(st%every==0||0)){ if(n<nmax){ double*o=out+14*n; o[0]=t;memcpy(o+1,r,24);memcpy(o+4,v,24);o[7]=m;memcpy(o+8,nn,24);o[11]=thr*(u[0]*nn[0]+u[1]*nn[1]+u[2]*nn[2]<0?-1:1);o[12]=k;o[13]=li;n++; } }
    if(ra>=q[18]||(t-q[0])>=q[19]*D||rr>=q[23]||rr<RE+2e5||m<9000){ sum[6]=ra>=q[18]?1:(t-q[0])>=q[19]*D?2:rr>=q[23]?3:4; if(out&&n<nmax){ double*o=out+14*n; o[0]=t;memcpy(o+1,r,24);memcpy(o+4,v,24);o[7]=m;memcpy(o+8,nn,24);o[11]=thr;o[12]=k;o[13]=li;n++; } break; }
    if((t-q[0])+dt>q[19]*D) dt=fmax(1e-3,q[19]*D-(t-q[0]));
    if(st){ double c=nold[0]*nn[0]+nold[1]*nn[1]+nold[2]*nn[2],w=acos(fmax(-1,fmin(1,c)))/(t-told); if(w>sum[4])sum[4]=w; double ac=fabs(w-rate)/(t-told); if(ac>sum[5])sum[5]=ac; rate=w; } memcpy(nold,nn,24); told=t;
    if(alt>2e6*.98&&alt<2e7){ sum[0]+=dt/D; pow_*=exp(log(1-q[10])*dt/D/32); } if(li<.5){ sum[1]+=dt/3600; if(sh0<0)sh0=t; } else { if(sh0>=0&&t-sh0>sum[8])sum[8]=t-sh0; sh0=-1; } sum[2]+=thr*dt/3600; 
    /* RK4, direction and flow held for the step */ double F=thr*q[6],md=F/vs,K[4][7]; double cc[4]={0,.5,.5,1};
    for(int j=0;j<4;j++){ double y[7]; double z[7]={r[0],r[1],r[2],v[0],v[1],v[2],m}; for(int i=0;i<7;i++)y[i]=z[i]+(j?cc[j]*dt*K[j-1][i]:0); double B2[6],l2; grav(t+cc[j]*dt,y,q[9],y[6],nn,g,B2,&l2); for(int i=0;i<3;i++){K[j][i]=y[3+i];K[j][3+i]=g[i]+F/y[6]*u[i];} K[j][6]=-md; }
    memcpy(ro,r,24); for(int i=0;i<3;i++){ r[i]+=dt/6*(K[0][i]+2*K[1][i]+2*K[2][i]+K[3][i]); v[i]+=dt/6*(K[0][3+i]+2*K[1][3+i]+2*K[2][3+i]+K[3][3+i]); } sum[7]+=vs*log(m/(m-md*dt)); m-=md*dt; t+=dt; st++;
    { double c=(ro[0]*r[0]+ro[1]*r[1]+ro[2]*r[2])/nrm(ro)/nrm(r); ang+=acos(fmax(-1,fmin(1,c))); } sum[3]=ang/2/PI; }
  sum[9]=t; return n; }
/* ---- flight with a given list of pushes. y: r3 v3 m; nseg pieces of equal time T; u[3*nseg] in the Sun frame (towards Sun, along the ecliptic, north), share of F. A lit area. dtf step factor, dtmax s. out: rows t,r,v,m */
static void frame(const double*r,const double*B,double M[3][3]){ double d[3]={B[0]-r[0],B[1]-r[1],B[2]-r[2]},n=nrm(d); for(int i=0;i<3;i++)M[0][i]=d[i]/n; double c=-M[0][1],e=M[0][0],h=sqrt(c*c+e*e); M[1][0]=c/h;M[1][1]=e/h;M[1][2]=0; M[2][0]=M[0][1]*M[1][2]-M[0][2]*M[1][1];M[2][1]=M[0][2]*M[1][0]-M[0][0]*M[1][2];M[2][2]=M[0][0]*M[1][1]-M[0][1]*M[1][0]; }
long fly(double*y,double t,double T,int nseg,const double*u,double F,double ve,double A,double fz,double dtf,double dtmax,double*out,long nmax){
  long n=0; for(int s=0;s<nseg;s++){ double te=t+T/nseg; const double*us=u?u+3*s:0; double un=us?sqrt(us[0]*us[0]+us[1]*us[1]+us[2]*us[2]):0;
    double left=te-t; while(left>1e-6){ double rr=nrm(y),dt=fmin(dtf*sqrt(rr*rr*rr/GME),dtmax); int ns=(int)ceil(left/dt-1e-9); if(ns<1)ns=1; dt=left/ns; 
      if(out&&n<nmax){ out[8*n]=t; memcpy(out+8*n+1,y,56); n++; }
      double K[4][7],cc[4]={0,.5,.5,1}; for(int j=0;j<4;j++){ double z[7]; for(int i=0;i<7;i++)z[i]=y[i]+(j?cc[j]*dt*K[j-1][i]:0); double B[6],g[3],l,M[3][3],n_[3],*np=0; if(us&&un>1e-9){ bod(t+cc[j]*dt,B); frame(z,B,M); for(int i=0;i<3;i++)n_[i]=(us[0]*M[0][i]+us[1]*M[1][i]+us[2]*M[2][i])/un; if(A<8000&&us[0]>0)np=n_; } grav(t+cc[j]*dt,z,A,z[6],np,g,B,&l); 
        for(int i=0;i<3;i++){K[j][i]=z[3+i];K[j][3+i]=g[i]+(us&&un>1e-9?F*un/z[6]*n_[i]:0);} K[j][5]+=fz*z[2]; K[j][6]=us?-F*un/ve:0; }
      for(int i=0;i<7;i++)y[i]+=dt/6*(K[0][i]+2*K[1][i]+2*K[2][i]+K[3][i]); t+=dt; left-=dt; } t=te; }
  if(out&&n<nmax){ out[8*n]=t; memcpy(out+8*n+1,y,56); n++; } return n; }
void many(double*y,int k,double t,double T,int nseg,const double*u,double F,double ve,double A,double fz,double dtf,double dtmax){ for(int i=0;i<k;i++) fly(y+7*i,t,T,nseg,u,F,ve,A,fz,dtf,dtmax,0,0); }
/* all pieces with a small change in each control: gives end state and the table of first derivatives (central differences by pieces and the chain rule) */
void grad(const double*y0,double t,double T,int N,const double*u,double F,double ve,double A,double dtf,double dtmax,double*yN,double*Ju,double*Jy){
  double *P=malloc(sizeof(double)*49*N),*Q=malloc(sizeof(double)*21*N),y[7]; memcpy(y,y0,56); double h[7]={1e4,1e4,1e4,1e-2,1e-2,1e-2,1.};
  for(int s=0;s<N;s++){ double ts=t+s*T/N; for(int j=0;j<7;j++){ double a[7],b[7]; memcpy(a,y,56);memcpy(b,y,56);a[j]+=h[j];b[j]-=h[j]; fly(a,ts,T/N,1,u+3*s,F,ve,A,0,dtf,dtmax,0,0);fly(b,ts,T/N,1,u+3*s,F,ve,A,0,dtf,dtmax,0,0); for(int i=0;i<7;i++)P[49*s+7*i+j]=(a[i]-b[i])/2/h[j]; }
    for(int j=0;j<3;j++){ double a[7],b[7],ua[3],ub[3]; memcpy(a,y,56);memcpy(b,y,56);memcpy(ua,u+3*s,24);memcpy(ub,u+3*s,24);ua[j]+=1e-3;ub[j]-=1e-3; fly(a,ts,T/N,1,ua,F,ve,A,0,dtf,dtmax,0,0);fly(b,ts,T/N,1,ub,F,ve,A,0,dtf,dtmax,0,0); for(int i=0;i<7;i++)Q[21*s+3*i+j]=(a[i]-b[i])/2e-3; }
    fly(y,ts,T/N,1,u+3*s,F,ve,A,0,dtf,dtmax,0,0); }
  memcpy(yN,y,56); double M[49]; for(int i=0;i<49;i++)M[i]=(i%8==0); for(int s=N-1;s>=0;s--){ for(int i=0;i<7;i++)for(int j=0;j<3;j++){ double z=0; for(int l=0;l<7;l++)z+=M[7*i+l]*Q[21*s+3*l+j]; Ju[(3*N)*i+3*s+j]=z; } double M2[49]; for(int i=0;i<7;i++)for(int j=0;j<7;j++){double z=0;for(int l=0;l<7;l++)z+=M[7*i+l]*P[49*s+7*l+j];M2[7*i+j]=z;} memcpy(M,M2,sizeof M); } memcpy(Jy,M,sizeof M); free(P);free(Q); }
/* ---- a dead craft: no push, lit area A (mean for tumbling), long flight. rec: rows every rd days: day, distance km, sunward/heliocentric distance km. ret: closest distance to Earth's middle after day skip, day of it, closest in all; stops below 6,478 km or at Moon hit */
long drift(double*y,double t0,double days,double A,double skip,double dtf,double dtmax,double rd,double*rec,long nmax,double*ret){
  double t=0,next=0; long n=0; ret[0]=1e30;ret[1]=0;ret[2]=1e30;ret[3]=0;ret[4]=1e30; while(t<days*D){ double rr=nrm(y); if(rr<ret[2])ret[2]=rr; if(t>skip*D&&rr<ret[0]){ret[0]=rr;ret[1]=t/D;} double B[6]; bod(t0+t,B); double h[3]={y[0]-B[0],y[1]-B[1],y[2]-B[2]},m[3]={y[0]-B[3],y[1]-B[4],y[2]-B[5]}; double dm=nrm(m); if(dm<ret[4])ret[4]=dm;
    if(t>=next&&n<nmax){ rec[3*n]=t/D;rec[3*n+1]=rr/1e3;rec[3*n+2]=nrm(h)/1e3;n++;next+=rd*D; } if(rr<6.478e6){ret[3]=1;break;} if(dm<1.7374e6){ret[3]=2;break;}
    double dt=fmin(dtf*sqrt(rr*rr*rr/GME),fmin(dtmax,.05*sqrt(dm*dm*dm/GMM)+60)); double K[4][6],cc[4]={0,.5,.5,1}; for(int j=0;j<4;j++){ double z[6]; for(int i=0;i<6;i++)z[i]=y[i]+(j?cc[j]*dt*K[j-1][i]:0); double B2[6],g[3],l; grav(t0+t+cc[j]*dt,z,A,y[6],0,g,B2,&l); for(int i=0;i<3;i++){K[j][i]=z[3+i];K[j][3+i]=g[i];} }
    for(int i=0;i<6;i++)y[i]+=dt/6*(K[0][i]+2*K[1][i]+2*K[2][i]+K[3][i]); t+=dt; } ret[5]=t/D; return n; }
void driftmany(double*y,int k,const double*A,double t0,double days,double skip,double dtf,double dtmax,double rd,double*rec,long nr,double*ret){ for(int i=0;i<k;i++) drift(y+7*i,t0,days,A[i],skip,dtf,dtmax,rd,rec+3*nr*i,nr,ret+6*i); }
