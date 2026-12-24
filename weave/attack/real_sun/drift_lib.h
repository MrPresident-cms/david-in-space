// How far does ONE disturbance push a wheel off its ideal Kepler ring, without steering? Own integrator:
// Kepler steps (exact) + kicks of the disturbance (Wisdom-Holman type). Units km, s. Reference = the undisturbed ring.
// gcc -O3 -march=native -ffast-math drift.c -o drift -lm ; ./drift mode years
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define AU 1.495978707e8
#define GM 1.32712440018e11
#define CL 299792.458
#define YR 31557600.
#define D2 (M_PI/180)
static unsigned long long S_=88172645463325252ULL;static double U(){S_^=S_<<13;S_^=S_>>7;S_^=S_<<17;return (S_>>11)/9007199254740992.0;}static double G(){return sqrt(-2*log(U()+1e-300))*cos(2*M_PI*U());}
static double kep(double M,double e){M=remainder(M,2*M_PI);double E=M+e*sin(M)*(1+e*cos(M));for(int i=0;i<6;i++)E-=(E-e*sin(E)-M)/(1-e*cos(E));return E;}
// planets: mean elements J2000 with rates per century (JPL approximate positions), then turned into the invariable plane
static const double PL[8][13]={{22031.87,.38709927,.20563593,7.00497902,252.25032350,77.45779628,48.33076593,.00000037,.00001906,-.00594749,149472.67411175,.16047689,-.12534081},
{324858.59,.72333566,.00677672,3.39467605,181.97909950,131.60246718,76.67984255,.0000039,-.00004107,-.0007889,58517.81538729,.00268329,-.27769418},
{403503.24,1.00000261,.01671123,-.00001531,100.46457166,102.93768193,0,.00000562,-.00004392,-.01294668,35999.37244981,.32327364,0},
{42828.38,1.52371034,.0933941,1.84969142,-4.55343205,-23.94362959,49.55953891,.00001847,.00007882,-.00813131,19140.30268499,.44441088,-.29257343},
{126712764.8,5.202887,.04838624,1.30439695,34.39644051,14.72847983,100.47390909,-.00011607,-.00013253,-.00183714,3034.74612775,.21252668,.20469106},
{37940585.2,9.53667594,.05386179,2.48599187,49.95424423,92.59887831,113.66242448,-.0012506,-.00050991,.00193609,1222.49362201,-.41897216,-.28867794},
{514,0},{0}};
static void inv(double*v){double O=107.582222*D2,I=1.578694*D2;double x=v[0]*cos(O)+v[1]*sin(O),y=-v[0]*sin(O)+v[1]*cos(O),z=v[2];v[0]=x;v[1]=y*cos(I)+z*sin(I);v[2]=-y*sin(I)+z*cos(I);}
static void planet(int b,double t,double*r){const double*p=PL[b];double T=t/YR/100,a=(p[1]+p[7]*T)*AU,e=p[2]+p[8]*T,i=(p[3]+p[9]*T)*D2,L=(p[4]+p[10]*T)*D2,w=(p[5]+p[11]*T)*D2,O=(p[6]+p[12]*T)*D2;double E=kep(L-w,e),x=a*(cos(E)-e),y=a*sqrt(1-e*e)*sin(E),u=w-O,c=cos(u),s=sin(u);double X=x*c-y*s,Y=x*s+y*c;r[0]=X*cos(O)-Y*sin(O)*cos(i);r[1]=X*sin(O)+Y*cos(O)*cos(i);r[2]=Y*sin(i);inv(r);}
static double dot(const double*a,const double*b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
// exact Kepler step with f and g
static void drift(double*r,double*v,double dt){double r0=sqrt(dot(r,r)),v2=dot(v,v),a=1/(2/r0-v2/GM),n=sqrt(GM/a)/a,ec=1-r0/a,es=dot(r,v)/sqrt(GM*a),dM=n*dt;dM=remainder(dM,2*M_PI);double dt_=dM/n,x=dM;for(int i=0;i<8;i++){double c=cos(x),s=sin(x);double F=x-ec*s+es*(1-c)-dM,Fp=1-ec*c+es*s;double d=F/Fp;x-=d;if(fabs(d)<1e-15)break;}
 double c=cos(x),s=sin(x),f=1-a/r0*(1-c),g=dt_-(x-s)/n;double R[3];for(int j=0;j<3;j++)R[j]=f*r[j]+g*v[j];double r1=sqrt(dot(R,R)),fd=-sqrt(GM*a)/(r1*r0)*s,gd=1-a/r1*(1-c);for(int j=0;j<3;j++){v[j]=fd*r[j]+gd*v[j];r[j]=R[j];}}
static double A0=4.54e-8*AU*AU; // light push of black film 100 g/m2 at 1 AU, km/s2 * r^2
static int mode;static double ou=0,extra=0,T0=0;static double pole[3];
#define NW 6
static const char*NM[]={"general relativity","flat Sun (J2)","Mercury","Venus","Earth+Moon","Jupiter","Saturn","light: 11-year cycle (0.05% up/down)","light: sunspots and noise (0.1% rms)","light: film 1% off plan","light: big flare (0.03%, 1 h)","solar wind, mean","solar wind, gusts","ordinary CME (20 nPa at 1 AU, 10 h)","1859 type CME","light brake (Poynting-Robertson)","heat of swarm, 5% error","dust, steady upper bound","swarm mass, smooth","one neighbour wheel","magnetic and charge","sideways 1e-9 m/s2 (test)","Mars"};
static double wmean=2.1e-9*1e-3/.1; // km/s2 at 1 AU for 100 g/m2
static double storm_p=0,storm_t=0;
static void acc(double t,const double*r,const double*v,double*a){double r2=dot(r,r),q=sqrt(r2),q3=q*r2;a[0]=a[1]=a[2]=0;int m=mode;
 if(m==0){double v2=dot(v,v),rv=dot(r,v),k=GM/(CL*CL*q3);for(int j=0;j<3;j++)a[j]=k*((4*GM/q-v2)*r[j]+4*rv*v[j]);}
 else if(m==1){double J=2.2e-7,R=695700,z=dot(r,pole)/q,k=1.5*J*GM*R*R/(r2*r2);for(int j=0;j<3;j++)a[j]=k*((5*z*z-1)*r[j]/q-2*z*pole[j]);}
 else if((m>=2&&m<=6)||m==22){int b=m==22?3:m<=4?m-2:m-1;double o[3];planet(b,t,o);double z[3]={o[0]-r[0],o[1]-r[1],o[2]-r[2]},z3=pow(dot(z,z),-1.5),o3=pow(dot(o,o),-1.5);for(int j=0;j<3;j++)a[j]=PL[b][0]*(z[j]*z3-o[j]*o3);}
 else {double rad=0,tr=0;double L=A0/r2;double vt=sqrt(dot(v,v)-pow(dot(r,v)/q,2)),vr=dot(r,v)/q;
  if(m==7)rad=5e-4*L*sin(2*M_PI*t/(11*YR)+T0);if(m==8)rad=1e-3*ou*L;if(m==9)rad=.01*L;if(m==10)rad=(t-T0>0&&t-T0<3600)?3e-4*L:0;
  if(m==11){rad=wmean*AU*AU/r2;tr=-rad*vt/430;}
  if(m==12)rad=wmean*AU*AU/r2*(exp(.8*ou-.32)-1);
  if(m==13||m==14)rad=(t-T0>0&&t-T0<storm_t)?storm_p/.1*1e-3*pow(AU/q,2.3):0;
  if(m==15){rad=-2*L*vr/CL;tr=-L*vt/CL;}
  if(m==16)rad=.05*.35*L;
  if(m==17){tr=-5e-12*pow(.565*AU/q,2);}
  if(m==18){double M=(q/AU-.479)/.21;M=M<0?0:M>1?1:M;rad=-514*M/r2;}
  if(m==19){tr=3.35e-15;}
  if(m==20)tr=4e-16;
  if(m==21)tr=1e-12;
  double h[3]={v[0]-vr*r[0]/q,v[1]-vr*r[1]/q,v[2]-vr*r[2]/q},hn=sqrt(dot(h,h));for(int j=0;j<3;j++)a[j]=rad*r[j]/q+tr*h[j]/hn;}}
int main_drift(int c,char**V){mode=atoi(V[1]);double Y=atof(V[2]);int K=5000;double I=84*D2,p=.565*AU;{double O=75.77*D2,i=7.25*D2;pole[0]=sin(i)*sin(O);pole[1]=-sin(i)*cos(O);pole[2]=cos(i);inv(pole);}
 if(mode==13){storm_p=20e-9;storm_t=36000;}if(mode==14){storm_p=c>3?atof(V[3]):3.6e-6;storm_t=c>4?atof(V[4])*3600:7200;}
 double marks[6]={5*86400,0,10*YR,100*YR,1000*YR,1e99};double best[5][3]={{0}},amax=0,asum=0;long an=0;int rk[NW]={50,1000,2500,3500,4500,4990};
 for(int w=0;w<NW;w++)for(int ph=0;ph<2;ph++){double si=sin(I)*sqrt((rk[w]+.5)/K),i=asin(si),e=.18*sin(i/2)/sin(I/2),a=p/(1-e*e),n=sqrt(GM/a)/a,P=2*M_PI/n,b=fmod(rk[w]*M_PI*(3-sqrt(5)),2*M_PI);double N[3]={si*cos(b),si*sin(b),cos(i)},X[3]={-sin(b),cos(b),0},Q[3]={N[1]*X[2]-N[2]*X[1],N[2]*X[0]-N[0]*X[2],N[0]*X[1]-N[1]*X[0]};
  double M0=2*M_PI*U(),r[3],v[3];marks[1]=P;{double E=kep(M0,e),x=a*(cos(E)-e),y=a*sqrt(1-e*e)*sin(E),vf=n*a/(1-e*cos(E));for(int j=0;j<3;j++){r[j]=x*X[j]+y*Q[j];v[j]=vf*(-sin(E)*X[j]+sqrt(1-e*e)*cos(E)*Q[j]);}}
  T0=(mode==10||mode==13||mode==14)?0:(mode==7?2*M_PI*U():0);ou=G();double dt=P/128;long st=Y*YR/dt+1;double t=0,al=0,wo=0,win=0;int mk=0;double wmaxO=0,wmaxA=0;double kO=0,kA=0;
  // the first 5 days in fine steps
  double dtf=c>5?atof(V[5]):1800;if(dtf>dt)dtf=dt;long fine=86400*20/dtf;
  for(long s=0;s<st+fine&&mk<5;s++){double h=s<fine?dtf:dt;double rho=exp(-h/86400.);if(mode==8)rho=exp(-h/(5*86400.));drift(r,v,h/2);t+=h/2;double A[3];ou=rho*ou+sqrt(1-rho*rho)*G();acc(t,r,v,A);if(mode==0||mode==15){double v1[3];for(int j=0;j<3;j++)v1[j]=v[j]+A[j]*h/2;acc(t,r,v1,A);}double am=sqrt(dot(A,A));if(am>amax)amax=am;asum+=am;an++;for(int j=0;j<3;j++)v[j]+=A[j]*h;drift(r,v,h/2);t+=h/2;
   double x=dot(r,X),y=dot(r,Q),z=dot(r,N),f=atan2(y,x),rr=hypot(x,y),dr=(rr-p/(1+e*cos(f)));double sl=e*sin(f)/(1+e*cos(f));double off=hypot(dr/sqrt(1+sl*sl),z);
   double E=2*atan(sqrt((1-e)/(1+e))*tan(f/2)),dm=remainder(E-e*sin(E)-M0-n*t,2*M_PI);al=al+remainder(dm-al,2*M_PI);double av=fabs(al)*p; // along in km near mean distance, not wrapped
   if(t>marks[mk]-P*(mk>1)){if(off>kO)kO=off;if(av>kA)kA=av;}else if(mk<2){if(off>kO)kO=off;if(av>kA)kA=av;}
   if(t>=marks[mk]){if(kO>best[mk][0])best[mk][0]=kO;if(kA>best[mk][1])best[mk][1]=kA;mk++;if(mk>1)kO=kA=0;}}}
 printf("%-42s | a mean %.2e max %.2e m/s2 | off ring km:",NM[mode],asum/an*1e3,amax*1e3);for(int m=0;m<5;m++)printf(" %.3g",best[m][0]);printf(" | along km:");for(int m=0;m<5;m++)printf(" %.3g",best[m][1]);printf("\n");}
