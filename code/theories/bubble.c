// Bubble of films that hang on light (no orbit). M equal patches of sky, n films in each, radial motion, units: r=1, Omega=1 (one year = 2 pi at 1 AU).
// law 0: only one film moves, cloud frozen (McInnes 2026 test).  law 1: all move, blocked light vanishes (Beer-Lambert), each film has beta=exp(tau0).
// law 2: all move, light conserved: mirrors, light sent back to the star is shared by all patches; push = T_j/<T>, T=1/(1+tau_j).
// steer: accel -(2 w v + w^2 dr) limited to +-amax (in units of gravity).
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
static double U(){return rand()/(RAND_MAX+1.0);} static double G(){return sqrt(-2*log(U()+1e-300))*cos(2*M_PI*U());}
int M,n,law;double tau,*r,*v,*a,*b,*r0;int *id;
static void acc(){static double*T=0;if(!T)T=malloc(M*sizeof*T);double m=0,w=tau/n;
  if(law==2){for(int j=0;j<M;j++){double t=0;for(int i=0;i<n;i++){double x=r[j*n+i];t+=w/(x*x);}T[j]=1/(1+t);m+=T[j];}m/=M;
    for(int j=0;j<M;j++)for(int i=0;i<n;i++){int k=j*n+i;a[k]=(T[j]/m-1)/(r[k]*r[k]);}}
  else for(int j=0;j<M;j++){int*o=id+j*n;for(int i=1;i<n;i++){int x=o[i];int h=i-1;while(h>=0&&r[o[h]]>r[x]){o[h+1]=o[h];h--;}o[h+1]=x;}
    double t=0;for(int i=0;i<n;i++){int k=o[i];double d=w/(r[k]*r[k]);a[k]=(b[k]*exp(-(t+.5*d))-1)/(r[k]*r[k]);t+=d;}}}
int main(int c,char**q){law=atoi(q[1]);M=atoi(q[2]);n=atoi(q[3]);tau=atof(q[4]);double th=atof(q[5]),T=atof(q[6]),kick=atof(q[7]);int mode=atoi(q[8]);double w=atof(q[9]),amax=atof(q[10]);int out=atoi(q[11]);
  int N=M*n;r=malloc(8*N);v=calloc(N,8);a=malloc(8*N);b=malloc(8*N);r0=malloc(8*N);id=malloc(4*N);srand(7);
  for(int j=0;j<M;j++){double t=0,u=kick*G();for(int i=0;i<n;i++){int k=j*n+i;id[k]=k;r[k]=r0[k]=1-th/2+th*(i+.5)/n;double d=tau/n/(r[k]*r[k]);b[k]=exp(t+.5*d);t+=d;
     v[k]=mode==0?u:mode==1?kick*G():kick;}} // mode 0 each patch its own kick, 1 each film its own, 2 whole bubble outward
  double dt=.005;int S=T/dt,ev=S/out;if(ev<1)ev=1;acc();
  for(int s=0;s<=S;s++){if(s%ev==0){double m=0,e=0,in=9,ex=0;int lost=0;for(int k=0;k<N;k++)m+=r[k]-r0[k];m/=N;
      for(int j=0;j<M;j++){double p=0;for(int i=0;i<n;i++)p+=r[j*n+i]-r0[j*n+i];p/=n;e+=p*p;if(p<in)in=p;if(p>ex)ex=p;if(fabs(p)>.2)lost++;}
      printf("%.4f %.6e %.6e %.4f %.4f %.4f\n",s*dt,m,sqrt(e/M),in,ex,lost/(double)M);}
    for(int k=0;k<N;k++){v[k]+=.5*dt*a[k];r[k]+=dt*v[k];if(r[k]<.05){r[k]=.05;v[k]=0;}}
    acc();if(w>0)for(int k=0;k<N;k++){double u=-(2*w*v[k]+w*w*(r[k]-r0[k])),L=amax/(r[k]*r[k]);a[k]+=u>L?L:u<-L?-L:u;}
    for(int k=0;k<N;k++)v[k]+=.5*dt*a[k];}}
