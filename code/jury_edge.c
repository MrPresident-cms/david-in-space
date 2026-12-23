/* Does a dead flat sheet really end up edge on to the wind? Turning motion of a stiff sheet with a ball-like hub on a round orbit.
   Turning forces: pull of the Earth, air, sunlight (with shadow), and a small friction (time tau) against the frame that turns with the orbit.
   Left out: bending of the film, tilt of the orbit plane changing, changing air. Start: random direction, random slow tumble.
   gcc -O3 -o jury_edge jury_edge.c -lm && ./jury_edge 10 25 60 12 90 1     prints shown area as a share of that of an evenly tumbling sheet (1 = tumbling, near 0 = edge on) */
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#define MU 3.986004418e14
#define RE 6378137.
static double rnd(void){return rand()/(RAND_MAX+1.);}
static double I1,I3,n0,qa,ps,dz,dx,tau,beta;
static void rot(const double*q,const double*v,double*o){ /* space to body */
  double w=q[0],x=q[1],y=q[2],z=q[3];
  o[0]=(1-2*(y*y+z*z))*v[0]+2*(x*y+w*z)*v[1]+2*(x*z-w*y)*v[2];
  o[1]=2*(x*y-w*z)*v[0]+(1-2*(x*x+z*z))*v[1]+2*(y*z+w*x)*v[2];
  o[2]=2*(x*z+w*y)*v[0]+2*(y*z-w*x)*v[1]+(1-2*(x*x+y*y))*v[2];}
static double f(double t,const double*s,double*d){
  double c=cos(n0*t),b=sin(n0*t),R[3]={c,b,0},V[3]={-b,c,0},Z[3]={0,0,1},l=1.991e-7*t,S[3]={cos(beta)*cos(l),cos(beta)*sin(l),sin(beta)},r[3],v[3],z[3],u[3];
  rot(s,R,r);rot(s,V,v);rot(s,Z,z);rot(s,S,u); const double*w=s+4;
  double T[3]={3*n0*n0*r[1]*r[2]*(I3-I1),3*n0*n0*r[2]*r[0]*(I1-I3),0};
  double k=qa*fabs(v[2]),F[3]={-k*v[0],-k*v[1],-k*v[2]};
  double x=R[0]*S[0]+R[1]*S[1]+R[2]*S[2],a=cbrt(MU/n0/n0); if(!(x<0&&a*sqrt(1-x*x)<RE)){double g=ps*fabs(u[2]);for(int i=0;i<3;i++)F[i]-=g*u[i];}
  T[0]+=-dz*F[1]; T[1]+=dz*F[0]-dx*F[2]; T[2]+=dx*F[1];
  if(tau>0){T[0]-=I1/tau*(w[0]-n0*z[0]);T[1]-=I1/tau*(w[1]-n0*z[1]);T[2]-=I3/tau*(w[2]-n0*z[2]);}
  d[4]=(T[0]+(I1-I3)*w[1]*w[2])/I1; d[5]=(T[1]+(I3-I1)*w[2]*w[0])/I1; d[6]=T[2]/I3;
  d[0]=.5*(-s[1]*w[0]-s[2]*w[1]-s[3]*w[2]); d[1]=.5*(s[0]*w[0]+s[2]*w[2]-s[3]*w[1]); d[2]=.5*(s[0]*w[1]-s[1]*w[2]+s[3]*w[0]); d[3]=.5*(s[0]*w[2]+s[1]*w[1]-s[2]*w[0]);
  return fabs(v[2]);}
int main(int c,char**v){ /* side m, mass of film and booms kg, turning weight of the hub kg m2, starts, days, light 0 or 1 */
  double H[]={400,500,600,800},rho[]={2.78e-12,5.17e-13,1.13e-13,1.13e-14}; /* mean Sun, 1000 K */
  if(c<7){puts("usage: jury_edge side mass hub starts days light");return 1;}
  double side=atof(v[1]),m=atof(v[2]),hub=atof(v[3]),days=atof(v[5]),li=atof(v[6]),OFF[]={.1,.5,1.},TAU[]={0,30*86400.,10*86400.}; int K=atoi(v[4]); if(K>64)K=64; srand(4);
  printf("%g m sheet, %g kg of film and booms, light %g. Last third of %g days, %d starts: middle [lowest, highest] share, and how many are below 0.3\n",side,m,li,days,K);
  for(int it=0;it<3;it++)for(int io=0;io<3;io++){ printf("friction time %s, offset %.1f m:",it==0?"none":it==1?"30 days":"10 days",OFF[io]);
    for(int ih=0;ih<4;ih++){ double a=RE+H[ih]*1e3,res[64];int low=0; n0=sqrt(MU/a/a/a); I1=m*side*side/12+hub; I3=2*m*side*side/12+hub; qa=.5*rho[ih]*MU/a*2.2*side*side; ps=li*4.54e-6*1.5*side*side; dz=OFF[io]; dx=.1*dz; tau=TAU[it];
      for(int j=0;j<K;j++){ beta=(rnd()-.5)*2.0; double s[7],q=0; for(int i=0;i<4;i++){s[i]=sqrt(-2*log(rnd()+1e-12))*cos(6.2832*rnd());q+=s[i]*s[i];} for(int i=0;i<4;i++)s[i]/=sqrt(q); for(int i=4;i<7;i++)s[i]=(rnd()-.5)*6*n0;
        double t=0,dt=20,sum=0,N=0,k1[7],k2[7],k3[7],k4[7],y[7],end=days*86400.;
        while(t<end){double g=f(t,s,k1); if(t>end*2/3){sum+=g;N++;} for(int i=0;i<7;i++)y[i]=s[i]+.5*dt*k1[i]; f(t+.5*dt,y,k2); for(int i=0;i<7;i++)y[i]=s[i]+.5*dt*k2[i]; f(t+.5*dt,y,k3); for(int i=0;i<7;i++)y[i]=s[i]+dt*k3[i]; f(t+dt,y,k4);
          for(int i=0;i<7;i++)s[i]+=dt/6*(k1[i]+2*k2[i]+2*k3[i]+k4[i]); q=0;for(int i=0;i<4;i++)q+=s[i]*s[i];q=sqrt(q);for(int i=0;i<4;i++)s[i]/=q; t+=dt;}
        res[j]=sum/N/.5; if(res[j]<.3)low++; for(int i=j;i>0&&res[i]<res[i-1];i--){double z=res[i];res[i]=res[i-1];res[i-1]=z;} }
      printf("  %g km %.2f [%.2f, %.2f] %d/%d",H[ih],res[K/2],res[0],res[K-1],low,K); } printf("\n"); fflush(stdout);} return 0;}
