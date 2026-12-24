// glow.c: where does the light and the heat of the swarm go? Forward Monte Carlo over the real rings (own code, not heat.c).
// Lengths in au. Power in units of the Sun's. "scalar" = light that a small ball at that place intercepts, sunlight without swarm = 1.
// usage: glow K packets seed fV aVf aVb tV aXf aXb tX ef eb specIR eta mode [Dkm]
//   f = side to the Sun, b = back. mode 0: strips closed. mode 1: "hide": every wheel whose back can be seen from the Earth turns its strips edge-on to the Earth
//   (axis of strips random in the wheel). mode 2: same, axis of strips always the best one.
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define PI M_PI
#define AU 1.495978707e8
#define RS (695700./AU)
typedef double V[3];
static unsigned long long s_;static inline double U(){s_^=s_<<13;s_^=s_>>7;s_^=s_<<17;return (s_>>11)/9007199254740992.0;}
static inline double dot(const double*a,const double*b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
static inline void cross(const double*a,const double*b,double*c){c[0]=a[1]*b[2]-a[2]*b[1];c[1]=a[2]*b[0]-a[0]*b[2];c[2]=a[0]*b[1]-a[1]*b[0];}
static int K,mode;static double p=.565,R;static V*X,*Y,*Z;static double*e,*a,*ph;static long*N;
static float*qx,*qy,*qz,*ex,*ey,*ez,*t1_,*t2_;
static const V EA={1,0,0};
static double solve(double M,double e){M=remainder(M,2*PI);double E=M+e*sin(M);for(int i=0;i<6;i++)E-=(E-e*sin(E)-M)/(1-e*cos(E));return E;}
static double centre(int k,long j,double*c){double E=solve(2*PI*((double)j/N[k]+ph[k]),e[k]),x=a[k]*(cos(E)-e[k]),y=a[k]*sqrt(1-e[k]*e[k])*sin(E);for(int i=0;i<3;i++)c[i]=x*X[k][i]+y*Y[k][i];return sqrt(dot(c,c));}
typedef struct{int k;long j;V n,a,ns;double t;int side;double r,M;}Hit; // n: wheel normal (outward), a: strip axis, ns: strip normal (outward side = back)
static void strip(Hit*h,const double*c){ // orientation of the strips
  V u,w,z={0,0,1};if(fabs(h->n[2])>.9){z[0]=1;z[2]=0;}cross(z,h->n,u);double l=sqrt(dot(u,u));for(int i=0;i<3;i++)u[i]/=l;cross(h->n,u,w);double f=2*PI*U();
  for(int i=0;i<3;i++){h->a[i]=cos(f)*u[i]+sin(f)*w[i];h->ns[i]=h->n[i];}
  if(mode){V q;double g=0;for(int i=0;i<3;i++){q[i]=EA[i]-c[i];g+=q[i]*q[i];}g=sqrt(g);for(int i=0;i<3;i++)q[i]/=g;if(dot(q,h->n)>0){if(mode==2){cross(h->n,q,u);l=sqrt(dot(u,u));if(l>1e-9)for(int i=0;i<3;i++)h->a[i]=u[i]/l;}
    cross(h->a,q,u);l=sqrt(dot(u,u));if(l>1e-12){double s=dot(u,h->n)>0?1/l:-1/l;for(int i=0;i<3;i++)h->ns[i]=u[i]*s;}}}}
// first wheel that the ray O + t d really meets (open louvres let it pass)
static int trace(const double*O,const double*d,int k0,long j0,double tm,Hit*h){double from=1e-9;V o0;memcpy(o0,O,24);
 float o1=O[0],o2=O[1],o3=O[2],d1=d[0],d2=d[1],d3=d[2],P=p,H=3.2*R;double oo=dot(O,O),od=dot(O,d);float roo=oo,rod=od;
 // surface |x| + e.x = p : an ellipsoid of revolution with the Sun in one focus; the ring is its cut with the orbital plane
 #pragma GCC ivdep
 for(int k=0;k<K;k++){float eo=ex[k]*o1+ey[k]*o2+ez[k]*o3,ed=ex[k]*d1+ey[k]*d2+ez[k]*d3,q=P-eo,A=1-ed*ed,B=rod+q*ed,C=roo-q*q,D=B*B-A*C;D=D>0?D:0;float s=sqrtf(D),x1=(-B-s)/A,x2=(-B+s)/A,ho=qx[k]*o1+qy[k]*o2+qz[k]*o3,hd=qx[k]*d1+qy[k]*d2+qz[k]*d3;
  t1_[k]=(fabsf(ho+hd*x1)<H&&x1>-1e-3f)?x1:-1;t2_[k]=(fabsf(ho+hd*x2)<H&&x2>-1e-3f)?x2:-1;}
 static int ck[80000];static float ct[80000];int m=0;for(int k=0;k<K;k++){if(t1_[k]!=-1&&m<80000){ck[m]=k;ct[m++]=t1_[k];}if(t2_[k]!=-1&&m<80000){ck[m]=k;ct[m++]=t2_[k];}}
 for(int pass=0;pass<4000;pass++){double best=tm;int f=0,fk=0;long fj=0;V fc;double fr=0;
  for(int i=0;i<m;i++){int k=ck[i];double t=ct[i];if(t>best+.004||t<from-.004)continue;V x;for(int q=0;q<3;q++)x[q]=O[q]+t*d[q];
   // place on the ring below this point, and the wheels round it
   double th=atan2(dot(x,Y[k]),dot(x,X[k])),E=2*atan(sqrt((1-e[k])/(1+e[k]))*tan(th/2)),u=((E-e[k]*sin(E))/(2*PI)-ph[k])*N[k];long j=floor(u);
   for(int g=-1;g<=2;g++){long J=((j+g)%N[k]+N[k])%N[k];if(k==k0&&J==j0&&pass==0)continue;V c;double r=centre(k,J,c),dn=dot(d,c)/r;if(fabs(dn)<1e-7)continue;double tt=(r-dot(O,c)/r)/dn;if(tt<=from||tt>=best)continue;
    double w=0;for(int q=0;q<3;q++){double z=O[q]+tt*d[q]-c[q];w+=z*z;}if(w<R*R){best=tt;f=1;fk=k;fj=J;memcpy(fc,c,24);fr=r;}}}
  if(!f)return 0;h->k=fk;h->j=fj;h->t=best;h->r=fr;for(int q=0;q<3;q++)h->n[q]=fc[q]/fr;h->M=2*PI*((double)fj/N[fk]+ph[fk]);strip(h,fc);
  double cv=fabs(dot(h->ns,d)/dot(h->n,d));if(mode==0||cv>=1||U()<cv){h->side=dot(h->ns,d)>0?0:1;return 1;} from=best+1e-9;}
 return 0;}
static void lamb(const double*n,double*d){V u,w,z={0,0,1};if(fabs(n[2])>.9){z[0]=1;z[2]=0;}cross(z,n,u);double l=sqrt(dot(u,u));for(int i=0;i<3;i++)u[i]/=l;cross(n,u,w);double q=U(),f=2*PI*U(),s=sqrt(q),c=sqrt(1-q);for(int i=0;i<3;i++)d[i]=c*n[i]+s*(cos(f)*u[i]+sin(f)*w[i]);}
// ray that leaves a tilted strip: does it hit the next strips of the same wheel? returns side that is hit (0 front,1 back) or -1
static int next(const Hit*h,const double*o,double*xi){if(!mode)return -1;V t,u;cross(h->a,h->ns,t);cross(h->a,h->n,u);double un=dot(u,h->ns),on=dot(o,h->ns),ot=dot(o,t),ut=dot(u,t);if(fabs(un)<1e-9||fabs(on)<1e-12)return -1;int sg=un/on>0?1:-1;
 for(int i=1;i<200;i++){double k=sg*i,s=k*un/on,x=*xi+s*ot-k*ut;if(fabs(x)<.5){*xi=x;return on>0?0:1;}if(i>1&&fabs(x)>3+i)break;}return -1;}
static double af[3],ab[3],tr[3];
#define NBN 10
static const double DP[3]={1.,.7233,1.5237};
static double tal[3][4][NBN],el[4][20],esc[4]; // planet, kind (0 direct V,1 direct X,2 scattered light,3 heat), bin of |sin latitude|
static double peel[4],peel2[4];
static void leave(const double*O,const double*d,int kind){esc[kind]++;for(int q=0;q<3;q++){double B=dot(O,d),C=dot(O,O)-DP[q]*DP[q],t=-B+sqrt(B*B-C);V x;for(int i=0;i<3;i++)x[i]=(O[i]+t*d[i])/DP[q];double c=dot(x,d);int b=fabs(x[2])*NBN;if(b>=NBN)b=NBN-1;tal[q][kind][b]+=1/c;if(q==0&&b==0){int z=acos(c>1?1:c)*180/PI/2.5;if(z<20)el[kind][z]+=1/c;}}}
// next-event estimate at the Earth: a packet of band b leaves O into the half space of nn, evenly (Lambert)
static void toEarth(const double*O,const double*nn,const Hit*h,double xi,int b,int kind){V q;double g=0;for(int i=0;i<3;i++){q[i]=EA[i]-O[i];g+=q[i]*q[i];}g=sqrt(g);for(int i=0;i<3;i++)q[i]/=g;double c=dot(q,nn);if(c<=0)return;double x=xi;if(next(h,q,&x)>=0)return;V o;memcpy(o,O,24);int k=h->k;long j=h->j;double left=g;
 for(;;){Hit z;if(!trace(o,q,k,j,left,&z))break;if(U()>=tr[b])return;for(int i=0;i<3;i++)o[i]+=z.t*q[i];left-=z.t;k=z.k;j=z.j;}
 double w=4*c/(g*g);peel[kind]+=w;peel2[kind]+=w*w;}
int main(int c,char**v){K=atoi(v[1]);long n=atol(v[2]);int seed=atoi(v[3]);double fV=atof(v[4]);af[0]=atof(v[5]);ab[0]=atof(v[6]);tr[0]=atof(v[7]);af[1]=atof(v[8]);ab[1]=atof(v[9]);tr[1]=atof(v[10]);af[2]=atof(v[11]);ab[2]=atof(v[12]);tr[2]=0;double sp=atof(v[13]),eta=atof(v[14]);mode=atoi(v[15]);double D=(c>16?atof(v[16]):50000)/AU,T=84*PI/180,em=.18;R=D/2;s_=88172645463325252ULL^(seed*2654435761ULL);for(int i=0;i<100;i++)U();
 X=malloc(K*24);Y=malloc(K*24);Z=malloc(K*24);e=malloc(K*8);a=malloc(K*8);ph=malloc(K*8);N=malloc(K*8);float**F[8]={&qx,&qy,&qz,&ex,&ey,&ez,&t1_,&t2_};for(int i=0;i<8;i++)*F[i]=aligned_alloc(64,(K*4+127)/64*64);
 double tot=0;for(int k=0;k<K;k++){double q=sin(T)*sqrt((k+.5)/K),t=asin(q),b=fmod(k*PI*(3-sqrt(5)),2*PI);e[k]=em*sin(t/2)/sin(T/2);Z[k][0]=q*cos(b);Z[k][1]=q*sin(b);Z[k][2]=cos(t);X[k][0]=-sin(b);X[k][1]=cos(b);X[k][2]=0;cross(Z[k],X[k],Y[k]);a[k]=p/(1-e[k]*e[k]);N[k]=floor(2*PI*a[k]*sqrt(1-e[k]*e[k])*sqrt((1-e[k])/(1+e[k]))/D*.8);ph[k]=U();tot+=N[k];qx[k]=Z[k][0];qy[k]=Z[k][1];qz[k]=Z[k][2];ex[k]=e[k]*X[k][0];ey[k]=e[k]*X[k][1];ez[k]=e[k]*X[k][2];}
 double el_=0,first=0;static double hs[8],hb[8],Ab[8]; // by distance: sun heat, bath heat
 for(int k=0;k<K;k++)for(int i=0;i<40;i++){double E=solve(2*PI*(i+.5)/40,e[k]),r=a[k]*(1-e[k]*cos(E));int b=(r-.478)/(.690-.478)*8;b=b<0?0:b>7?7:b;Ab[b]+=N[k]/40.*PI*R*R;}
 for(long i=0;i<n;i++){V O,d,m;double z=2*U()-1,f=2*PI*U(),q=sqrt(1-z*z);m[0]=q*cos(f);m[1]=q*sin(f);m[2]=z;lamb(m,d);for(int j=0;j<3;j++)O[j]=RS*m[j];int band=U()<fV?0:1,k0=-1,direct=1,hit1=0;long j0=-1;Hit h;double xi=0;int in=-1;
  for(int step=0;step<5000;step++){
   if(in<0){if(!trace(O,d,k0,j0,9,&h)){leave(O,d,band==2?3:direct?band:2);break;}if(!hit1){hit1=1;first++;}for(int q=0;q<3;q++)O[q]+=h.t*d[q];k0=h.k;j0=h.j;xi=U()-.5;in=h.side;}
   int s=in;in=-1;double al=s?ab[band]:af[band],u=U();int b=(h.r-.478)/(.690-.478)*8;b=b<0?0:b>7?7:b;
   if(u<tr[band]){double x=xi;V z;(void)z;in=next(&h,d,&x);if(in>=0)xi=x;continue;}
   int out,abso=u<tr[band]+al;V nn,o;
   if(abso){if(band==0&&s==0&&U()<eta){el_++;break;}if(direct)hs[b]++;else hb[b]++;band=2;out=U()<af[2]/(af[2]+ab[2])?0:1;}else out=s;
   direct=0;for(int q=0;q<3;q++)nn[q]=out?h.ns[q]:-h.ns[q];
   if(!abso&&band==2&&U()<sp){double w=dot(d,h.ns);for(int q=0;q<3;q++)o[q]=d[q]-2*w*h.ns[q];}
   else{toEarth(O,nn,&h,xi,band,band==2?3:2);lamb(nn,o);}
   memcpy(d,o,24);double x=xi;in=next(&h,d,&x);if(in>=0)xi=x;}}
 printf("K %d wheels %.0f layers %.4f hit first %.4f electric %.4f escape directV %.4f directX %.4f scattered %.4f heat %.4f sum %.6f\n",K,tot,tot*R*R/4/p/p,first/n,el_/n,esc[0]/n,esc[1]/n,esc[2]/n,esc[3]/n,(el_+esc[0]+esc[1]+esc[2]+esc[3])/n);
 const char*nm[3]={"Earth","Venus","Mars"};for(int q=0;q<3;q++){printf("%-6s belt |sin lat|<0.1: directV %.4f directX %.4f scattered %.4f heat %.4f (+-%.4f)",nm[q],tal[q][0][0]/n*NBN,tal[q][1][0]/n*NBN,tal[q][2][0]/n*NBN,tal[q][3][0]/n*NBN,tal[q][3][0]/n*NBN/sqrt(tal[q][3][0]+1));printf(" | heat by |sin lat|:");for(int b=0;b<NBN;b++)printf(" %.3f",tal[q][3][b]/n*NBN);puts("");}
 printf("Earth next-event: scattered %.4f (+-%.4f) heat %.4f (+-%.4f)\n",peel[2]/n,sqrt(peel2[2])/n,peel[3]/n,sqrt(peel2[3])/n);
 printf("heat by angle from the Sun, 2.5 deg steps:");for(int z=0;z<20;z++)printf(" %.4f",el[3][z]/n*NBN);puts("");
 double Ls=3.828e26,SB=5.670374e-8,au=AU*1e3,qf=fV*af[0]*(1-eta)+(1-fV)*af[1];printf("T(mean/full sun, C) by distance:");for(int b=0;b<8;b++){double r=.478+(b+.5)/8*(.69-.478),A=Ab[b]*au*au,ee=(af[2]+ab[2])*SB,x1=(hs[b]+hb[b])/n*Ls/A,x2=hb[b]/n*Ls/A+qf*Ls/(4*PI*r*r*au*au);printf(" %.3f:%.0f/%.0f",r,pow(x1/ee,.25)-273.15,pow(x2/ee,.25)-273.15);}puts("");}
