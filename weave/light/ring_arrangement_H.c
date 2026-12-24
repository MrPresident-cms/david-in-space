/* Arrangement (H): law of (B), e = r = sin i/sin I (unit eps). Lines sit on rings; a band = consecutive rings with the same number n, each ring
   turned by half a step. Exact for every K, because gap(i1,i2,angle th of normals)=(cos i1+cos i2)tan(th/2)/sin I grows with th, and is >= |r1-r2|:
   ring: azimuth 2pi/n; neighbour rings of a band: azimuth pi/n; rings two apart and rings of different bands: |r1-r2|>=d.
   Dynamic programming over the start radius finds the bands with most lines for given d. usage: rings I_deg fine K...   Checks all pairs directly for K<=20000 */
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
static double S,d; static double C(double r){return sqrt(fmax(0,1-S*S*r*r));}
static double g(double r1,double r2,double cp){double a=C(r1),b=C(r2),ct=a*b+S*S*r1*r2*cp;return (a+b)*sqrt(fmax(0,1-ct)/(1+ct))/S;}
typedef struct{double v;int n,m,nx;}St; static St*V; static int L; static double h;
static int nmax(double r){ double t=d*S/2/C(r),s=t/sqrt(1+t*t)/(S*r+1e-300); return s>1?1:(int)(M_PI/asin(s)+1e-9);}
static double next(double r,double r2,double cp){ /* largest radius below r allowed for the next ring; -1 if none */
  double lo=fmax(0,r-d),hi=r; if(g(r,lo,cp)<d)return -1; for(int k=0;k<34;k++){double m=(lo+hi)/2;if(g(r,m,cp)>=d)lo=m;else hi=m;} return r2>0?fmin(lo,r2-d):lo;}
static double solve(int fine){ h=d/fine;L=(int)ceil(1/h);V=realloc(V,(L+1)*sizeof(St));
  for(int j=0;j<=L;j++){ double r0=1-(L-j)*h; if(r0<0){V[j]=(St){0,0,0,-1};continue;} St b={1,1,1,-1}; if(j&&V[j-1].v>=b.v){b=V[j-1];b.n=0;b.nx=j-1;}
    int nm=nmax(r0); for(int n=nm;n>1&&n>=nm*3/4;n--){ if(n==nm+0||1){ double r=r0,r2=-1,cp=cos(M_PI/n); for(int m=1;m<300;m++){
          int nx=(int)floor((r-d-1)/h+L+1e-9); double v=(double)n*m+(nx>=0?V[nx].v:0); if(v>b.v)b=(St){v,n,m,nx};
          double q=next(r,r2,cp); if(q<=0||nmax(q)<n)break; r2=r;r=q; } } }
    V[j]=b; } return V[L].v;}
int main(int c,char**a){ S=sin(atof(a[1])*M_PI/180); int fine=atoi(a[2]); double cI=sqrt(1-S*S); printf("limit %.5f\n",sqrt(2/sqrt(3)*2*M_PI*(1-cI*cI*cI)/3/S/S));
  for(int q=3;q<c;q++){ int K=atoi(a[q]); double lo=.9/sqrt(K),hi=1.7/sqrt(K); for(int t=0;t<11;t++){d=(lo+hi)/2; if(solve(fine)>=K)lo=d;else hi=d;} d=lo; double tot=solve(fine);
    int N=0,bands=0,rg=0; double*x=malloc(sizeof(double)*3*(int)(tot+9)); int j=L; while(j>=0&&V[j].v>0){St s=V[j]; if(s.n){bands++; double r=1-(L-j)*h,r2=-1; for(int m=0;m<s.m;m++){rg++;
          if(K<=1200){if(m)printf(" %.5f",r);else printf("\n   n=%d r=%.5f",s.n,r);} 
          for(int k=0;k<s.n;k++){double p=2*M_PI*(k+.5*(m&1))/s.n;x[3*N]=S*r*cos(p);x[3*N+1]=S*r*sin(p);x[3*N+2]=C(r);N++;} double z=next(r,r2,cos(M_PI/s.n));r2=r;r=z;}} j=s.nx;}
    double mn=9e9; if(N<=20000)for(int i=0;i<N;i++)for(int k=0;k<i;k++){double*u=x+3*i,*v=x+3*k,c0=u[1]*v[2]-u[2]*v[1],c1=u[2]*v[0]-u[0]*v[2],c2=u[0]*v[1]-u[1]*v[0];
      double w=((u[1]-v[1])*c0-(u[0]-v[0])*c1)/S/sqrt(c0*c0+c1*c1+c2*c2); if(w<mn)mn=w;}
    {FILE*q=fopen("rings.txt","w");for(int i=0;i<N;i++)fprintf(q,"%.9f %.9f\n",hypot(x[3*i],x[3*i+1]),atan2(x[3*i+1],x[3*i]));fclose(q);}printf("\nK=%d (has %d lines) constant %.4f, direct check of all pairs %.4f, %d bands, %d rings\n",K,N,d*sqrt(K),mn<9e8?mn*sqrt(K):NAN,bands,rg); fflush(stdout); free(x);} }
