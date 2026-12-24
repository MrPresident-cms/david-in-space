/* Largest smallest distance of K oriented lines {e+s n}, e perp n, |e|<=1 (unit eps), all pairs with ONE sign.
   signed gap g_ij=(e_i-e_j).(n_i x n_j)/|n_i x n_j| must be >0.   L-BFGS on (1/p) log sum g^-p, p rising.
   usage: opt K tiltmax_deg mode seed start [out]     prints K mode ... gap*sqrt(K)  used tilt
   mode F: n and e free;  S: e = n x z / sin(tiltmax) (law of arrangement B), n free;  U: n fixed (equal solid angle spiral), e free (convex problem)
   start 0: spiral (B); 1: hexagonal twisted bundle with tilt tiltmax/2 ; 2: random jitter of (B) */
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define M 12
static int K,D; static double T; static char mode; static double *n,*e,*gn,*ge; static double p,last;
static double *N0;
static void unpack(const double*x){ for(int k=0;k<K;k++){ double*nn=n+3*k,*ee=e+3*k; const double*q=x+4*k;
  if(mode=='U') memcpy(nn,N0+3*k,24); else { double a=hypot(q[0],q[1])+1e-300,i=T*sin(a),s=sin(i)/a; nn[0]=q[0]*s;nn[1]=q[1]*s;nn[2]=cos(i);}
  if(mode=='S'){ee[0]=nn[1]/sin(T);ee[1]=-nn[0]/sin(T);ee[2]=0;}
  else { double a=hypot(q[2],q[3])+1e-300,s=sin(a)/a,w0=q[2]*s,w1=q[3]*s,c=(w0*nn[0]+w1*nn[1])/(1+nn[2]); ee[0]=w0-c*nn[0];ee[1]=w1-c*nn[1];ee[2]=-c*(1+nn[2]);} } }
static double mingap(void){ double m=1e99; for(int i=0;i<K;i++)for(int j=0;j<i;j++){double*a=n+3*i,*b=n+3*j,*u=e+3*i,*v=e+3*j;
  double c0=a[1]*b[2]-a[2]*b[1],c1=a[2]*b[0]-a[0]*b[2],c2=a[0]*b[1]-a[1]*b[0];
  double g=((u[0]-v[0])*c0+(u[1]-v[1])*c1+(u[2]-v[2])*c2)/sqrt(c0*c0+c1*c1+c2*c2+1e-300); if(g<m)m=g;} return m;}
static double f(const double*x,double*gr){ unpack(x); double m=mingap(); last=m; if(!(m>0))return INFINITY;
  memset(gn,0,24*K);memset(ge,0,24*K); double S=0;
  for(int i=0;i<K;i++)for(int j=0;j<i;j++){double*a=n+3*i,*b=n+3*j,*u=e+3*i,*v=e+3*j;
    double c0=a[1]*b[2]-a[2]*b[1],c1=a[2]*b[0]-a[0]*b[2],c2=a[0]*b[1]-a[1]*b[0],l=1/sqrt(c0*c0+c1*c1+c2*c2+1e-300);
    c0*=l;c1*=l;c2*=l; double d0=u[0]-v[0],d1=u[1]-v[1],d2=u[2]-v[2],g=d0*c0+d1*c1+d2*c2; double r=m/g;
    if(p*log(r)<-34)continue; double t=pow(r,p); S+=t; double w=-t/g;
    ge[3*i]+=w*c0;ge[3*i+1]+=w*c1;ge[3*i+2]+=w*c2;ge[3*j]-=w*c0;ge[3*j+1]-=w*c1;ge[3*j+2]-=w*c2;
    if(mode=='U')continue; double h0=(d0-g*c0)*l*w,h1=(d1-g*c1)*l*w,h2=(d2-g*c2)*l*w;
    gn[3*i]+=b[1]*h2-b[2]*h1;gn[3*i+1]+=b[2]*h0-b[0]*h2;gn[3*i+2]+=b[0]*h1-b[1]*h0;
    gn[3*j]+=h1*a[2]-h2*a[1];gn[3*j+1]+=h2*a[0]-h0*a[2];gn[3*j+2]+=h0*a[1]-h1*a[0]; }
  for(int k=0;k<K;k++){ double*nn=n+3*k,*G=ge+3*k,*H=gn+3*k; const double*q=x+4*k; double*o=gr+4*k; o[0]=o[1]=o[2]=o[3]=0;
    double h[3]={H[0]/S,H[1]/S,H[2]/S},G0=G[0]/S,G1=G[1]/S,G2=G[2]/S;
    if(mode=='S'){h[0]-=G1/sin(T);h[1]+=G0/sin(T);}
    else { double a=hypot(q[2],q[3])+1e-300,s=sin(a)/a,w0=q[2]*s,w1=q[3]*s,z=1+nn[2],wn=w0*nn[0]+w1*nn[1],t=G0*nn[0]+G1*nn[1]+G2*z;
      double k0=G0-t/z*nn[0],k1=G1-t/z*nn[1]; double ds=(cos(a)-s)/(a*a),kq=k0*q[2]+k1*q[3]; o[2]=k0*s+ds*kq*q[2];o[3]=k1*s+ds*kq*q[3];
      h[0]-=t*w0/z+wn/z*G0;h[1]-=t*w1/z+wn/z*G1;h[2]-=-t*wn/(z*z)+wn/z*G2; }
    if(mode!='U'){ double a=hypot(q[0],q[1])+1e-300,i=T*sin(a),di=T*cos(a),s=sin(i)/a; double u0=q[0]/a,u1=q[1]/a,hr=h[0]*u0+h[1]*u1,ht=-h[0]*u1+h[1]*u0;
      double ra=hr*cos(i)*di-h[2]*sin(i)*di,ta=ht*s; o[0]=ra*u0-ta*u1;o[1]=ra*u1+ta*u0; } }
  return log(S)/p-log(m); }
static double dot(const double*a,const double*b){double s=0;for(int i=0;i<D;i++)s+=a[i]*b[i];return s;}
static double lbfgs(double*x,int it){ double*g=malloc(8*D),*y=malloc(8*D),*h=malloc(8*D),*d=malloc(8*D); static double*Sx[M],*Y[M];double rho[M],al[M];
  for(int i=0;i<M;i++)if(!Sx[i]){Sx[i]=malloc(8*D);Y[i]=malloc(8*D);} int c=0; double F=f(x,g),best=last; 
  for(int t=0;t<it;t++){ memcpy(d,g,8*D); int m=c<M?c:M; for(int k=1;k<=m;k++){int i=(c-k)%M;al[i]=rho[i]*dot(Sx[i],d);for(int j=0;j<D;j++)d[j]-=al[i]*Y[i][j];}
    if(m){int i=(c-1)%M;double s=1/(rho[i]*dot(Y[i],Y[i]));for(int j=0;j<D;j++)d[j]*=s;} else {double s=.1/sqrt(K)/sqrt(dot(d,d)/K+1e-300)*.1;for(int j=0;j<D;j++)d[j]*=s;}
    for(int k=m;k>=1;k--){int i=(c-k)%M;double b=rho[i]*dot(Y[i],d);for(int j=0;j<D;j++)d[j]+=Sx[i][j]*(al[i]-b);}
    double gd=-dot(g,d); if(gd>=0){c=0;if(m==0)break;continue;} double mx=0;for(int j=0;j<D;j++)mx=fmax(mx,fabs(d[j])); double st=fmin(1,.3/sqrt(K)/mx),Fn; int ok=0;
    for(int b=0;b<30;b++,st*=.4){for(int j=0;j<D;j++)y[j]=x[j]-st*d[j]; Fn=f(y,h); if(Fn<=F+1e-4*st*gd){ok=1;break;}}
    if(!ok){if(m==0)break;c=0;continue;} int i=c%M; double sy=0; for(int j=0;j<D;j++){Sx[i][j]=y[j]-x[j];Y[i][j]=h[j]-g[j];sy+=Sx[i][j]*Y[i][j];}
    double dF=F-Fn; memcpy(x,y,8*D);memcpy(g,h,8*D);F=Fn; if(last>best)best=last; if(sy>1e-300){rho[i]=1/sy;c++;} else c=0; if(dF<1e-9&&t>20)break; }
  f(x,g); free(g);free(y);free(h);free(d); return best; }
int main(int c,char**v){ K=atoi(v[1]);T=atof(v[2])*M_PI/180;mode=*v[3];srand48(atoi(v[4]));int st=atoi(v[5]);D=4*K;
  n=malloc(24*K);e=malloc(24*K);gn=malloc(24*K);ge=malloc(24*K);N0=malloc(24*K);double*x=malloc(8*D),*b=malloc(8*D); double G=M_PI*(3-sqrt(5));
  double *hx=malloc(16*K); if(st==1){ /* K points of the hexagonal lattice nearest to a random centre */
    int R=2+sqrt(K);double (*L)[3]=malloc(24*(2*R+1)*(2*R+1));int m=0;double o0=drand48(),o1=drand48();for(int i=-R;i<=R;i++)for(int j=-R;j<=R;j++){double a=i+o0+.5*(j+o1),q=(j+o1)*sqrt(.75);L[m][0]=a*a+q*q;L[m][1]=a;L[m][2]=q;m++;}
    int cmp(const void*a,const void*b){double d=*(double*)a-*(double*)b;return (d>0)-(d<0);} qsort(L,m,24,cmp);double r=sqrt(L[K-1][0])*1.0001;for(int k=0;k<K;k++){hx[2*k]=L[k][1]/r;hx[2*k+1]=L[k][2]/r;}}
  for(int k=0;k<K;k++){ double i,az,r; if(st==1){az=atan2(hx[2*k+1],hx[2*k]);r=hypot(hx[2*k],hx[2*k+1]);i=mode=='S'?asin(sin(T)*fmin(r,.9999)):atan(tan(T/2)*r);}
    else {az=k*G; i=acos(cbrt(1-(1-pow(cos(T),3))*(k+.5)/K)); r=sin(i)/sin(T);
      if(mode=='U'){i=acos(1-(1-cos(T))*(k+.5)/K);r=sin(i/2)/sin(T/2);} N0[3*k]=sin(i)*cos(az);N0[3*k+1]=sin(i)*sin(az);N0[3*k+2]=cos(i);
      if(st==2){az+=.3/sqrt(k+1.)*(drand48()-.5);} }
    double a=asin(fmin(1,i/T));x[4*k]=a*cos(az);x[4*k+1]=a*sin(az); 
    double q=asin(fmin(r,.9999)); x[4*k+2]=q*sin(az);x[4*k+3]=-q*cos(az);
  }
  unpack(x);double g0=mingap(),best=g0; memcpy(b,x,8*D); int it=c>7?atoi(v[7]):400; if(g0<=0){printf("start not feasible %g\n",g0);return 1;}
  for(p=6;p<40000;p*=2){ double*y=malloc(8*D); lbfgs(x,it); unpack(x);double g=mingap(); if(g>best){best=g;memcpy(b,x,8*D);} free(y);}
  unpack(b); double mt=0,me=0,av=0;for(int k=0;k<K;k++){double i=acos(n[3*k+2])*180/M_PI;av+=i/K;mt=fmax(mt,i);me=fmax(me,sqrt(e[3*k]*e[3*k]+e[3*k+1]*e[3*k+1]+e[3*k+2]*e[3*k+2]));}
  printf("K=%d mode %c T=%s seed %s start %d: begin %.4f best %.4f  | gap %.6g, mean tilt %.2f, largest tilt %.2f, largest e %.6f | exact ceiling 2sqrtK/(sqrtK-1)=%.4f\n",K,mode,v[2],v[4],st,g0*sqrt(K),mingap()*sqrt(K),mingap(),av,mt,me,2*sqrt(K)/(sqrt(K)-1));
  if(c>6&&v[6][0]!='-'){FILE*F=fopen(v[6],"w");for(int k=0;k<K;k++)fprintf(F,"%.17g %.17g %.17g %.17g %.17g %.17g\n",n[3*k],n[3*k+1],n[3*k+2],e[3*k],e[3*k+1],e[3*k+2]);fclose(F);}
}
