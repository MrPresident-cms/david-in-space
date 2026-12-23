// Monte Carlo light in a cloud of flat reflectors whose normals point at the star.
// Star radius Rs absorbs everything that comes back and sends it out again (Lambert), so no energy is lost.
// K thin shells between r1 and r2; crossing one = hit with probability q (area covered; the same at every angle for a flat plate).
// kind 0 mirror (specular), 1 black plate that glows equally on both sides. A cap of half angle capdeg may have another optical depth.
// out: per shell  push = momentum per plate area x r^2, in units of L/(4 pi c) (1 = black plate in bare starlight), and light through cap and rest.
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <stdint.h>
static uint64_t s[2]={88172645463325252ULL,1181783497276652981ULL};
static double U(){uint64_t a=s[0],b=s[1];s[0]=b;a^=a<<23;s[1]=a^b^(a>>17)^(b>>26);return ((s[1]+b)>>11)*(1.0/9007199254740992.0);}
static void lam(const double*n,double*d){ // cosine law about unit n
  double u=U(),c=sqrt(u),q=sqrt(1-u),p=2*M_PI*U(),a[3]={0,0,0},e[3],f[3];int k=fabs(n[0])<.6?0:1;a[k]=1;
  double t=a[0]*n[0]+a[1]*n[1]+a[2]*n[2],m=0;for(int i=0;i<3;i++){e[i]=a[i]-t*n[i];m+=e[i]*e[i];}m=sqrt(m);for(int i=0;i<3;i++)e[i]/=m;
  f[0]=n[1]*e[2]-n[2]*e[1];f[1]=n[2]*e[0]-n[0]*e[2];f[2]=n[0]*e[1]-n[1]*e[0];
  for(int i=0;i<3;i++)d[i]=c*n[i]+q*(cos(p)*e[i]+sin(p)*f[i]);}
int main(int c,char**v){int kind=atoi(v[1]),K=atoi(v[2]);double Rs=atof(v[3]),r1=atof(v[4]),r2=atof(v[5]),tau=atof(v[6]),cap=cos(atof(v[7])*M_PI/180),tc=atof(v[8]);long N=atol(v[9]);
  double R[400],P[400]={0},Pc[400]={0};for(int k=0;k<K;k++)R[k]=K>1?r1+(r2-r1)*k/(K-1.):r1;
  double q=1-exp(-tau/K),qc=1-exp(-tc/K);long oc=0,back=0;double wc=0;
  for(long n=0;n<N;n++){double x[3],d[3],h[3];double z=2*U()-1,p=2*M_PI*U(),w=sqrt(1-z*z);h[0]=w*cos(p);h[1]=w*sin(p);h[2]=z;for(int i=0;i<3;i++)x[i]=Rs*h[i];lam(h,d);
    int reg=0; // region: photon sits between shell reg-1 and shell reg
    for(;;){double b=x[0]*d[0]+x[1]*d[1]+x[2]*d[2],r=x[0]*x[0]+x[1]*x[1]+x[2]*x[2];
      double in=reg>0?R[reg-1]:Rs,D=b*b-r+in*in,L;int go;
      if(b<0&&D>0){L=-b-sqrt(D);go=-1;}else if(reg==K){go=2;}else{L=-b+sqrt(b*b-r+R[reg]*R[reg]);go=1;}
      if(go==2){ // escaped: which side
        if(d[2]>cap)oc++;break;}
      for(int i=0;i<3;i++)x[i]+=L*d[i];double rr=go==1?R[reg]:in;{double g=0;for(int i=0;i<3;i++)g+=x[i]*x[i];g=1/sqrt(g);for(int i=0;i<3;i++)h[i]=x[i]*g;}
      if(go==-1&&reg==0){back++;lam(h,d);continue;}
      int k=go==1?reg:reg-1,ic=h[2]>cap;
      if(U()<(ic?qc:q)){double mu=d[0]*h[0]+d[1]*h[1]+d[2]*h[2],mo;
        if(kind==0){double g=0;for(int i=0;i<3;i++){d[i]-=2*mu*h[i];g+=d[i]*d[i];}g=1/sqrt(g);for(int i=0;i<3;i++)d[i]*=g;mo=2*mu;/* stays in region */}
        else{double o[3];int side=U()<.5?1:-1;for(int i=0;i<3;i++)o[i]=side*h[i];lam(o,d);mo=mu; /* mean recoil of glow is zero: both sides equal */
          reg=side>0?k+1:k;for(int i=0;i<3;i++)x[i]=h[i]*rr*(1+side*1e-12);P[k]+=mo;if(ic)Pc[k]+=mo;continue;}
        P[k]+=mo;if(ic)Pc[k]+=mo;for(int i=0;i<3;i++)x[i]=h[i]*rr*(1-go*1e-12);continue;}
      reg+=go;for(int i=0;i<3;i++)x[i]=h[i]*rr*(1+go*1e-12);}}
  double fc=(1-cap)/2,fr=1-fc;
  printf("{\"back_per_photon\":%.4f,\"flux_cap\":%.4f,\"flux_rest\":%.4f,\"r\":[",(double)back/N,oc/(double)N/fc,(N-oc)/(double)N/fr);
  for(int k=0;k<K;k++)printf("%s%.4f",k?",":"",R[k]);printf("],\"push_rest\":[");
  for(int k=0;k<K;k++)printf("%s%.4f",k?",":"",(P[k]-Pc[k])/N/q/fr);printf("],\"push_cap\":[");
  for(int k=0;k<K;k++)printf("%s%.4f",k?",":"",Pc[k]/N/qc/fc);printf("]}\n");}
