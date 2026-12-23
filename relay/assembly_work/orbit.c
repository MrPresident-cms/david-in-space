/* relay near 36,000 km: Earth with J2 and J22, Moon, Sun, sunlight on a flat two-faced plate, Earth's shadow. RK4. Uses the force code of research/solve2/trip2.c */
#include "../../research/solve2/trip2.c"
#include <stdio.h>
#define AG 42164170.
static double AM,RHO=.15; static int LAW;
static void toeq(const double*e,double*q){double c=cos(OB),s=sin(OB);q[0]=e[0];q[1]=e[1]*c-e[2]*s;q[2]=e[1]*s+e[2]*c;}
static void toec(const double*q,double*e){double c=cos(OB),s=sin(OB);e[0]=q[0];e[1]=q[1]*c+q[2]*s;e[2]=-q[1]*s+q[2]*c;}
static double gst(double t){double d=T0+t/D;return fmod(280.46061837+360.98564736629*d,360.)*PI/180;}
static double SP[3],VV[3]; static double srp(const double*r,const double*B,double*a){ /* returns lit */
  double d[3]={B[0]-r[0],B[1]-r[1],B[2]-r[2]},dd=nrm(d),s[3],e[3],rr=nrm(r),n[3]; double l=lit(r,B); double P=1361./CL*(AU/dd)*(AU/dd)*AM*l; double se=0; for(int i=0;i<3;i++){s[i]=d[i]/dd;e[i]=-r[i]/rr;se+=s[i]*e[i];} memcpy(SP,s,24);
  if(LAW==3){ for(int i=0;i<3;i++)a[i]=-P*.5*(1+RHO*4./9)*s[i]; return l; } /* tumbling: half of the area */
  if(LAW==4){ /* sail away: face to the Sun only while flying away from it */ if(VV[0]*s[0]+VV[1]*s[1]+VV[2]*s[2]>0){a[0]=a[1]=a[2]=0;return l;} } if(LAW==0||LAW==4) memcpy(n,s,24); else { double g=se>=0?1:-1; for(int i=0;i<3;i++)n[i]=s[i]+g*e[i]; double q=nrm(n); for(int i=0;i<3;i++)n[i]/=q; }
  double c=n[0]*s[0]+n[1]*s[1]+n[2]*s[2]; for(int i=0;i<3;i++)a[i]=-P*c*(s[i]+RHO*2./3*n[i]); return l; }
static double acc(double t,const double*r,double*a){ double B[6],li,p[3]; grav(t,r,0,1,0,a,B,&li); double q[3]; toeq(r,q); double g=gst(t),x=q[0]*cos(g)+q[1]*sin(g),y=-q[0]*sin(g)+q[1]*cos(g),z=q[2],r2v=x*x+y*y+z*z,r5=r2v*r2v*sqrt(r2v),K=3*GME*RE*RE; const double C22=1.57446e-6,S22=-9.03868e-7; double U=C22*(x*x-y*y)+2*S22*x*y; double ax=K/r5*(2*C22*x+2*S22*y-5*x/r2v*U),ay=K/r5*(-2*C22*y+2*S22*x-5*y/r2v*U),az=K/r5*(-5*z/r2v*U); double w[3]={ax*cos(g)-ay*sin(g),ax*sin(g)+ay*cos(g),az},ec[3]; toec(w,ec); double l=srp(r,B,p); for(int i=0;i<3;i++)a[i]+=ec[i]+p[i]; return l; }
/* x0: equator frame elements a,e,i,raan,arg of perigee, true anomaly. out rows every "every" steps: t, r3(eq), v3(eq), lit */
long run(double t0,const double*el,double days,double dt,double am,int law,double*out,long every,double*sum){ AM=am;LAW=law; double a=el[0],e=el[1],ci=cos(el[2]),si=sin(el[2]),cO=cos(el[3]),sO=sin(el[3]),u=el[4]+el[5],p=a*(1-e*e),rr=p/(1+e*cos(el[5])),h=sqrt(GME*p),vr=GME/h*e*sin(el[5]),vt=h/rr; double cu=cos(u),su=sin(u),R[3]={cO*cu-sO*su*ci,sO*cu+cO*su*ci,su*si},W[3]={-cO*su-sO*cu*ci,-sO*su+cO*cu*ci,cu*si},rq[3],vq[3]; for(int i=0;i<3;i++){rq[i]=rr*R[i];vq[i]=vr*R[i]+vt*W[i];}
  double y[6]; toec(rq,y);toec(vq,y+3); init(t0,(long)(days*24)+10); long n=0,N=(long)(days*D/dt+.5); double dark=0,cur=0,mx=0,sp=0; int inn=0,ev=0;
  for(long k=0;k<=N;k++){ double t=k*dt,K[4][6],cc[4]={0,.5,.5,1},l0=1; for(int j=0;j<4;j++){double z[6];for(int i=0;i<6;i++)z[i]=y[i]+(j?cc[j]*dt*K[j-1][i]:0);double g[3];memcpy(VV,z+3,24);double l=acc(t+cc[j]*dt,z,g);if(!j){l0=l;double B[6],pp[3];bod(t,B);srp(z,B,pp);sp+=nrm(pp)*dt;}for(int i=0;i<3;i++){K[j][i]=z[3+i];K[j][3+i]=g[i];}}
    dark+=(1-l0)*dt; if(l0<.5){cur+=dt;if(!inn){inn=1;ev++;}}else{if(cur>mx)mx=cur;cur=0;inn=0;}
    if(k%every==0){double*o=out+9*n;o[0]=t;toeq(y,o+1);toeq(y+3,o+4);o[7]=l0;o[8]=gst(t);n++;}
    for(int i=0;i<6;i++)y[i]+=dt/6*(K[0][i]+2*K[1][i]+2*K[2][i]+K[3][i]); }
  sum[0]=dark;sum[1]=mx;sum[2]=ev;sum[3]=sp; return n; }
void sundir(double t0,double*s){double S[3],M[3],q[3];eph(t0,S,M);toeq(S,q);double r=nrm(q);for(int i=0;i<3;i++)s[i]=q[i]/r;}
