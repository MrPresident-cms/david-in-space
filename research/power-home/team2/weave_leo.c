// weave_leo.c : one test satellite per orbital plane.
// Integrator: own explicit 6th-order Butcher Runge-Kutta, fixed step (T/80, or T/$STEPS). Units km, s. Forces: zonals J2..J9, C22/S22, Sun, Moon, drag (exponential).
// Purpose: do the PATHS of different planes cross? gap = r_j - r_k in both common directions of two paths.
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define MU 398600.4418
#define RE 6378.1363
#define PI 3.14159265358979323846
#define D2R (PI/180)
#define WE 7.2921159e-5
static double J[10]={0,0,1.08262668e-3,-2.5326566e-6,-1.6196216e-6,-2.2729608e-7,5.4068124e-7,-3.5235990e-7,-2.0479947e-7,-1.2061691e-7};
static int NZ=3,TESS=0,TB=0; static double BC=0; // BC=Cd*A/m m2/kg
static double rho_tab[][3]={{300,2.0e-11,50},{400,3.0e-12,58},{500,6.0e-13,64},{600,1.4e-13,72},{700,4.0e-14,88},{800,1.5e-14,120},{900,7e-15,180},{1000,4e-15,250},{1500,6e-16,400}};
static double rho(double h){int n=9,k=0;for(int i=0;i<n;i++)if(h>=rho_tab[i][0])k=i;
  double H; if(k<n-1){H=(rho_tab[k+1][0]-rho_tab[k][0])/log(rho_tab[k][1]/rho_tab[k+1][1]);}else H=400; return rho_tab[k][1]*exp(-(h-rho_tab[k][0])/H);}
static void sun(double t,double*s){double d=t/86400,g=(357.5+0.9856003*d)*D2R,L=(280.46+0.9856474*d)*D2R+1.915*D2R*sin(g),e=23.439*D2R,R=1.495979e8*(1-0.0167*cos(g));
  s[0]=R*cos(L);s[1]=R*sin(L)*cos(e);s[2]=R*sin(L)*sin(e);}
static void moon(double t,double*s){double d=t/86400,L=(218.32+13.176396*d)*D2R,M=(134.96+13.064993*d)*D2R,F=(93.27+13.229350*d)*D2R,e=23.439*D2R;
  double l=L+6.289*D2R*sin(M),b=5.128*D2R*sin(F),R=385001-20905*cos(M);double x=R*cos(b)*cos(l),y=R*cos(b)*sin(l),z=R*sin(b);
  s[0]=x;s[1]=y*cos(e)-z*sin(e);s[2]=y*sin(e)+z*cos(e);}
static void acc(double t,const double*y,double*f){
  double x=y[0],Y=y[1],z=y[2],r2=x*x+Y*Y+z*z,r=sqrt(r2),s=z/r,ir=1/r;f[0]=y[3];f[1]=y[4];f[2]=y[5];
  double ux=x*ir,uy=Y*ir,uz=s,g=MU/r2;double ar=-g,az=0;
  double Pm=1,P=s,dPm=0,dP=1,q=RE*ir,qn=q;
  for(int n=2;n<=NZ;n++){double Pn=((2*n-1)*s*P-(n-1)*Pm)/n,dPn=dPm+(2*n-1)*P;qn*=q;double c=J[n]*g*qn;ar+=c*((n+1)*Pn+s*dPn);az-=c*dPn;Pm=P;P=Pn;dPm=dP;dP=dPn;}
  double a0=ar*ux,a1=ar*uy,a2=ar*uz+az;
  if(TESS){double th=WE*t,c=cos(th),sn=sin(th),X=c*x+sn*Y,Yb=-sn*x+c*Y,C=1.5746e-6,S=-9.0387e-7,k=3*MU*RE*RE/(r2*r2*r),Q=C*(X*X-Yb*Yb)+2*S*X*Yb;
    double gx=k*(2*C*X+2*S*Yb-5*Q*X/r2),gy=k*(-2*C*Yb+2*S*X-5*Q*Yb/r2),gz=-5*k*Q*z/r2;a0+=c*gx-sn*gy;a1+=sn*gx+c*gy;a2+=gz;}
  if(TB){static double tc=-1e99,S[3],M[3];if(t!=tc){sun(t,S);moon(t,M);tc=t;}
    for(int b=0;b<2;b++){double*p=b?M:S,m=b?4902.800:1.32712440e11,dx=p[0]-x,dy=p[1]-Y,dz=p[2]-z,d2=dx*dx+dy*dy+dz*dz,d3=d2*sqrt(d2),p2=p[0]*p[0]+p[1]*p[1]+p[2]*p[2],p3=p2*sqrt(p2);
      a0+=m*(dx/d3-p[0]/p3);a1+=m*(dy/d3-p[1]/p3);a2+=m*(dz/d3-p[2]/p3);}}
  if(BC>0){double vx=y[3]+WE*Y,vy=y[4]-WE*x,vz=y[5],v=sqrt(vx*vx+vy*vy+vz*vz),k=-0.5*rho(r-RE)*BC*v*1e3;a0+=k*vx;a1+=k*vy;a2+=k*vz;}
  f[3]=a0;f[4]=a1;f[5]=a2;}
static void step(double t,double*y,double h){double k[7][6],w[6];
  static const double c[7]={0,1./3,2./3,1./3,1./2,1./2,1};
  static const double a[7][6]={{0},{1./3},{0,2./3},{1./12,1./3,-1./12},{-1./16,9./8,-3./16,-3./8},{0,9./8,-3./8,-3./4,1./2},{9./44,-9./11,63./44,18./11,0,-16./11}};
  static const double b[7]={11./120,0,27./40,27./40,-4./15,-4./15,11./120};
  for(int s=0;s<7;s++){for(int i=0;i<6;i++){double v=y[i];for(int j=0;j<s;j++)v+=h*a[s][j]*k[j][i];w[i]=v;}acc(t+c[s]*h,w,k[s]);}
  for(int i=0;i<6;i++){double v=0;for(int s=0;s<7;s++)v+=b[s]*k[s][i];y[i]+=h*v;}}
#define NS 400
typedef struct{double p[NS+1][6];double u[NS+1];}Tr;   // one revolution, state and argument of latitude (unwrapped)
static double argu(const double*y){double hx=y[1]*y[5]-y[2]*y[4],hy=y[2]*y[3]-y[0]*y[5],hz=y[0]*y[4]-y[1]*y[3],h=sqrt(hx*hx+hy*hy+hz*hz);
  double nx=-hy,ny=hx,n=sqrt(nx*nx+ny*ny);nx/=n;ny/=n;double mx=-hz*ny/h,my=hz*nx/h,mz=(hx*ny-hy*nx)/h;return atan2(y[0]*mx+y[1]*my+y[2]*mz,y[0]*nx+y[1]*ny);}
static void trace(double t,const double*y0,double T,Tr*q){double y[6];memcpy(y,y0,48);double h=T*1.02/NS;for(int i=0;i<=NS;i++){memcpy(q->p[i],y,48);double a=argu(y);if(i){while(a<q->u[i-1]-PI)a+=2*PI;}q->u[i]=a;if(i<NS)step(t+i*h,y,h);}}
static void at(const Tr*q,double u,double*o){ // state at argument of latitude u : Hermite-free 4 point Lagrange in u
  double u0=q->u[0];while(u<u0)u+=2*PI;while(u>=u0+2*PI)u-=2*PI;int lo=0,hi=NS;while(hi-lo>1){int m=(lo+hi)/2;if(q->u[m]<=u)lo=m;else hi=m;}
  int s=lo-2;if(s<0)s=0;if(s>NS-5)s=NS-5;for(int c=0;c<6;c++)o[c]=0;
  for(int i=0;i<6;i++){double L=1;for(int j=0;j<6;j++)if(j!=i)L*=(u-q->u[s+j])/(q->u[s+i]-q->u[s+j]);for(int c=0;c<6;c++)o[c]+=L*q->p[s+i][c];}}
static double nrm(const double*a){return sqrt(a[0]*a[0]+a[1]*a[1]+a[2]*a[2]);}
static void hv(const double*y,double*n){n[0]=y[1]*y[5]-y[2]*y[4];n[1]=y[2]*y[3]-y[0]*y[5];n[2]=y[0]*y[4]-y[1]*y[3];double h=nrm(n);n[0]/=h;n[1]/=h;n[2]/=h;}
static double uof(const double*n,const double*d){double N=sqrt(n[0]*n[0]+n[1]*n[1]),nx=-n[1]/N,ny=n[0]/N;double mx=-n[2]*ny,my=n[2]*nx,mz=n[0]*ny-n[1]*nx;return atan2(d[0]*mx+d[1]*my+d[2]*mz,d[0]*nx+d[1]*ny);}
// signed difference of radius where the two real paths share a direction close to sg*(n1 x n2)
static double gap(const Tr*A,const Tr*B,int sg){double a[6],b[6],n1[3],n2[3],d[3];memcpy(a,A->p[0],48);memcpy(b,B->p[0],48);
  for(int k=0;k<6;k++){hv(a,n1);hv(b,n2);d[0]=n1[1]*n2[2]-n1[2]*n2[1];d[1]=n1[2]*n2[0]-n1[0]*n2[2];d[2]=n1[0]*n2[1]-n1[1]*n2[0];double m=sg/nrm(d);d[0]*=m;d[1]*=m;d[2]*=m;at(A,uof(n1,d),a);at(B,uof(n2,d),b);}
  return nrm(a)-nrm(b);}
// mean elements from one revolution: r(u)=a0+..; ex=-<2 r cos u>/a0 ...
static void meanel(const Tr*q,double*o){int M=360;double a=0,c=0,s=0,in=0;for(int k=0;k<M;k++){double u=q->u[0]+2*PI*k/M,y[6],n[3];at(q,u,y);double r=nrm(y);hv(y,n);a+=r;c+=r*cos(u);s+=r*sin(u);in+=acos(n[2]);}
  a/=M;o[0]=a;o[1]=-2*c/M/a;o[2]=-2*s/M/a;o[3]=in/M/D2R;}
static void start(double a,double ex,double ey,double i,double O,double*y){ // osculating at u=0
  double p=a*(1-ex*ex-ey*ey),r=p/(1+ex),vr=sqrt(MU/p)*(-ey),vt=sqrt(MU/p)*(1+ex);double c=cos(i),s=sin(i);
  double P[3]={cos(O),sin(O),0},Q[3]={-sin(O)*c,cos(O)*c,s};for(int k=0;k<3;k++){y[k]=r*P[k];y[k+3]=vr*P[k]+vt*Q[k];}}
static void design(double t,double a,double ex,double ey,double i,double O,double*y){double A=a,X=ex,Y=ey,I=i;static Tr q;for(int k=0;k<8;k++){start(A,X,Y,I,O,y);double T=2*PI*sqrt(a*a*a/MU),o[4];trace(t,y,T,&q);meanel(&q,o);A+=a-o[0];X+=ex-o[1];Y+=ey-o[2];I+=i-o[3]*D2R;}start(A,X,Y,I,O,y);}
int main(int c,char**v){ // K a inc_deg ex ey days dtout_days NZ TESS TB BC mode(0 weave,1 nested step km in ex slot)
  if(c<13){puts("args");return 1;}int K=atoi(v[1]);double a=atof(v[2]),inc=atof(v[3])*D2R,ex=atof(v[4]),ey=atof(v[5]),days=atof(v[6]),dto=atof(v[7]);NZ=atoi(v[8]);TESS=atoi(v[9]);TB=atoi(v[10]);BC=atof(v[11]);int mode=atoi(v[12]);
  double T=2*PI*sqrt(a*a*a/MU),h=T/(getenv("STEPS")?atof(getenv("STEPS")):80);double(*Y)[6]=malloc(K*48);Tr*tr=malloc(K*sizeof(Tr));
  int SZ=NZ,ST=TESS,SB=TB;double SBC=BC;
  for(int k=0;k<K;k++){double O=2*PI*k/K,ak=a,X=ex,E=ey;if(mode==1){ak=a+(((k*7)%K)-(K-1)/2.)*ex;X=0;E=ey;}
    double ii=inc;if(mode==2){/* sunflower (B): golden angle, e=ex sin i/sin I, equal p; ey is scaled by sin i */double cI=cos(inc),c3=1-(1-cI*cI*cI)*(k+.5)/K;ii=acos(cbrt(c3));double f=sin(ii)/sin(inc);O=k*137.50776405*D2R;X=ex*f;E=ey*f;ak=a*(1+X*X/2)-J[2]*RE*RE/(4*a)*sin(ii)*sin(ii);}
    if(mode==3){/* nested, all inclinations mixed, slots of ex km */double z=1-(1-cos(inc))*(k+.5)/K;ii=acos(z);O=k*137.50776405*D2R;X=0;E=ey*sin(ii)/sin(inc);ak=a+(((k*7)%K)-(K-1)/2.)*ex-J[2]*RE*RE/(4*a)*sin(ii)*sin(ii);}
    TESS=0;TB=0;BC=0;design(0,ak,X,E,ii,O,Y[k]);TESS=ST;TB=SB;BC=SBC;}
  int NP=K*(K-1)/2;signed char*sg0=calloc(NP*2,1);long steps=lrint(dto*86400/h);double hh=dto*86400/steps;double t=0;long totx=0;double firstx=-1;
  printf("# day  mean_r  ex ey (plane0)  incl  min|gap|km  linked pairs/all  pairs changed order so far\n");char*chg=calloc(NP,1);
  for(int o=0;;o++){for(int k=0;k<K;k++)trace(t,Y[k],T,&tr[k]);double m[4];meanel(&tr[0],m);double g=1e9;int lk=0,id=0,nc=0;
    for(int j=0;j<K;j++)for(int k=j+1;k<K;k++,id++){double g1=gap(&tr[j],&tr[k],1),g2=gap(&tr[j],&tr[k],-1);if(fabs(g1)<g)g=fabs(g1);if(fabs(g2)<g)g=fabs(g2);if(g1*g2<0)lk++;int s1=g1>0?1:-1,s2=g2>0?1:-1;if(!o){sg0[2*id]=s1;sg0[2*id+1]=s2;}else if(sg0[2*id]!=s1||sg0[2*id+1]!=s2)chg[id]=1;nc+=chg[id];}
    if(nc&&firstx<0)firstx=t/86400;
    printf("%8.1f %9.3f %10.6f %10.6f %8.4f %9.4f %d/%d %d\n",t/86400,m[0],m[1],m[2],m[3],g,lk,NP,nc);fflush(stdout);
    if(t/86400>=days-1e-6)break;for(int k=0;k<K;k++)for(long s=0;s<steps;s++)step(t+s*hh,Y[k],hh);t+=steps*hh;}
  printf("# first order change by day %.1f\n",firstx);return 0;}
