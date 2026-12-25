/* Brute force: N equal elliptical blocks on one exact circular orbit, star with quadratic limb darkening.
   No Fourier, no strips: throws a polar grid of points on every block. Independent of ringmodel.py
   gcc -O2 -o ring ring.c -lm
   ./ring N rho(=block half height/R*) asp(half length/half height) aR(=orbit/R*) b u1 u2 nphase expfrac(exposure/beat) jitter(in spacings) [seed]
   prints the mean dimming, then the harmonics 1..4 (ppm, signed cosine and sine) and half peak-to-peak (ppm) */
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
static double u1,u2;
static inline double I(double x,double y){double m2=1-x*x-y*y;if(m2<=0)return 0;double m=sqrt(m2);return 1-u1*(1-m)-u2*(1-m)*(1-m);}
static double gauss(void){double a=(rand()+1.)/(RAND_MAX+2.),b=(rand()+1.)/(RAND_MAX+2.);return sqrt(-2*log(a))*cos(2*M_PI*b);}
int main(int c,char**v){
  if(c<11){puts("see the head of ring.c");return 1;}
  long N=atol(v[1]);double rho=atof(v[2]),asp=atof(v[3]),aR=atof(v[4]),b=atof(v[5]);u1=atof(v[6]);u2=atof(v[7]);
  int np=atoi(v[8]);double ef=atof(v[9]),jit=atof(v[10]);srand(c>11?atoi(v[11]):1);
  double tot=M_PI*(1-u1/3-u2/6),*F=calloc(np,8);
  long J=(long)(N*asin(fmin(1,(1+2*rho*fmax(1,asp))/aR))/(2*M_PI))+2; if(J>N/2)J=N/2;
  int nr=N>100000?12:40,nt=N>100000?24:80,ne=ef>0?9:1;
  double*dj=calloc(2*J+1,8);if(jit>0)for(long j=0;j<=2*J;j++)dj[j]=jit*gauss();
  for(int p=0;p<np;p++)for(int e=0;e<ne;e++){
    double ph=(double)p/np+(ne>1?ef*((e+.5)/ne-.5):0),S=0;
    for(long j=-J;j<=J;j++){double th=2*M_PI*(j+ph+dj[j+J])/N,X=aR*sin(th),Y=b*cos(th);
      if(fabs(X)>1+2*rho*fmax(1,asp))continue;
      double cx=fabs(cos(th)); /* a flat block that faces the star is seen slightly foreshortened near the limb */
      for(int i=0;i<nr;i++){double q=sqrt((i+.5)/nr)*rho;for(int k=0;k<nt;k++){double t=2*M_PI*(k+.5*(i&1))/nt;S+=I(X+asp*cx*q*cos(t),Y+q*sin(t));}}}
    F[p]+=S*M_PI*rho*rho*asp/(nr*nt)/tot/ne;}
  double m=0,lo=1e9,hi=-1e9;for(int p=0;p<np;p++){m+=F[p]/np;if(F[p]<lo)lo=F[p];if(F[p]>hi)hi=F[p];}
  printf("%.8f",m);
  for(int k=1;k<=4;k++){double C=0,S=0;for(int p=0;p<np;p++){C+=2*F[p]*cos(2*M_PI*k*p/np)/np;S+=2*F[p]*sin(2*M_PI*k*p/np)/np;}printf(" %.4f %.4f",1e6*C,1e6*S);}
  printf(" %.4f\n",1e6*(hi-lo)/2);return 0;}
