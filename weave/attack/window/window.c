// window.c: which wheels stand between the Sun and the Earth? Real rings of swarm.tex, all wheels move, the Earth moves (circle, 1 au, in the middle plane or tilted).
// A wheel counts if its disc touches any straight line from the Sun's disc to a ball of radius Rb round the Earth.
// window snap  K Rb_km tilt_deg nsnap seed        -> number of wheels in the way, light, flicker; with open blinds that still block share q and x% stuck
// window pass  K Rb_km tilt_deg years             -> every passage of every wheel: how long, how often
// window gap   K Rb_km num den margin_km [arr]    -> one lap time = num/den years for all rings: share of places that must stay empty for ever
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define PI M_PI
#define AU 1.495978707e8
#define GM 1.32712440018e11
#define YR (365.25636*86400)
#define RS 695700.
typedef double V[3];static unsigned long long s_=88172645463325252ULL;static double U(){s_^=s_<<13;s_^=s_>>7;s_^=s_<<17;return (s_>>11)/9007199254740992.0;}
static double dot(const double*a,const double*b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
static int K;static double *e,*a,*ph,*w;static V*X,*Y,*Z;static long*N;static double Rw=25000,p=.565*AU,tl;
static double solve(double M,double e){M=remainder(M,2*PI);double E=M+e*sin(M);for(int i=0;i<7;i++)E-=(E-e*sin(E)-M)/(1-e*cos(E));return E;}
static double at(int k,double M,double*c){double E=solve(M,e[k]),x=a[k]*(cos(E)-e[k]),y=a[k]*sqrt(1-e[k]*e[k])*sin(E);for(int i=0;i<3;i++)c[i]=x*X[k][i]+y*Y[k][i];return a[k]*(1-e[k]*cos(E));}
static void earth(double t,double*u){double f=2*PI*t/YR;u[0]=cos(f);u[1]=sin(f)*cos(tl);u[2]=sin(f)*sin(tl);}
static double tube(double z,double Rb){return RS*(1-z/AU)+Rb*z/AU;} // radius of the bundle of lines at distance z from the Sun
static void rings(double T,double lap){for(int k=0;k<K;k++){double q=sin(T)*sqrt((k+.5)/K),t=asin(q),b=fmod(k*PI*(3-sqrt(5)),2*PI);Z[k][0]=q*cos(b);Z[k][1]=q*sin(b);Z[k][2]=cos(t);X[k][0]=-sin(b);X[k][1]=cos(b);X[k][2]=0;double*n=Z[k];Y[k][0]=n[1]*X[k][2]-n[2]*X[k][1];Y[k][1]=n[2]*X[k][0]-n[0]*X[k][2];Y[k][2]=n[0]*X[k][1]-n[1]*X[k][0];
  if(lap>0){a[k]=pow(GM*pow(lap/2/PI,2),1/3.);e[k]=.18*q/sin(T);}else{e[k]=.18*sin(t/2)/sin(T/2);a[k]=p/(1-e[k]*e[k]);}
  N[k]=floor(2*PI*a[k]*sqrt(1-e[k]*e[k])*sqrt((1-e[k])/(1+e[k]))/(2*Rw)*.8);ph[k]=2*PI*U();w[k]=sqrt(GM/a[k])/a[k];}}
static double meanat(int k,const double*u){double f=atan2(dot(u,Y[k]),dot(u,X[k])),E=2*atan(sqrt((1-e[k])/(1+e[k]))*tan(f/2));return E-e[k]*sin(E);}
int main(int c,char**v){int SD=getenv("STRIDE")?atoi(getenv("STRIDE")):1;K=atoi(v[2]);double Rb=atof(v[3]);e=malloc(K*8);a=malloc(K*8);ph=malloc(K*8);w=malloc(K*8);N=malloc(K*8);X=malloc(K*24);Y=malloc(K*24);Z=malloc(K*24);double T=84*PI/180;
 if(v[1][0]=='s'){tl=atof(v[4])*PI/180;int S=atoi(v[5]);int sd=atoi(v[6]);for(int i=0;i<sd*1000;i++)U();rings(T,0);double tot=0;for(int k=0;k<K;k++)tot+=N[k];
  double m=0,m2=0,mi=9e9,ma=0,L=0,L2=0,Lmin=1,ov=0,ov2=0;const int NP=500;double px[500],py[500];for(int i=0;i<NP;i++){double r=sqrt((i+.5)/NP),f=i*2.399963;px[i]=r*cos(f);py[i]=r*sin(f);}
  double qv[4]={.001,.005,.01,.03},Q1[4]={0},Q2[4]={0},st[3]={.001,.01,.1},S1[3]={0},S2[3]={0},SW[3]={0};
  for(int s=0;s<S;s++){double t=U()*300*YR;V u;earth(t,u);V b={-u[1],u[0],0};double l=hypot(b[0],b[1]);b[0]/=l;b[1]/=l;V g={u[1]*b[2]-u[2]*b[1],u[2]*b[0]-u[0]*b[2],u[0]*b[1]-u[1]*b[0]};int n=0;double lay[500]={0};int dark[500]={0};int stuck[3][500];memset(stuck,0,sizeof stuck);
   for(int k=0;k<K;k++){double r0=p*1.3;if(fabs(dot(Z[k],u))*r0>7.5e5+Rb)continue;double M=meanat(k,u),j=floor((M-ph[k]-w[k]*t)/(2*PI)*N[k]);int J=(7e5+Rb)/50000*1.3+3;for(int z=-J;z<=J;z++){V q;at(k,ph[k]+w[k]*t+(j+z)*2*PI/N[k],q);double d=dot(q,u),A=dot(q,b),B=dot(q,g);if(d<0)continue;if(hypot(A,B)>tube(d,Rb)+Rw)continue;n++;
      double uu[3]={U(),0,0};for(int i=0;i<NP;i++){double f=1-d/AU,x=px[i]*RS*f-A,y=py[i]*RS*f-B;if(x*x+y*y<Rw*Rw){lay[i]++;dark[i]=1;for(int o=0;o<3;o++)if(uu[0]<st[o])stuck[o][i]=1;}}}}
   double li=0,la=0;for(int i=0;i<NP;i++){li+=!dark[i];la+=lay[i];}li/=NP;la/=NP;m+=n;m2+=(double)n*n;if(n<mi)mi=n;if(n>ma)ma=n;L+=li;L2+=li*li;if(li<Lmin)Lmin=li;ov+=la;ov2+=la*la;
   for(int o=0;o<4;o++){double z=0;for(int i=0;i<NP;i++)z+=pow(1-qv[o],lay[i]);z/=NP;Q1[o]+=z;Q2[o]+=z*z;}for(int o=0;o<3;o++){double z=0;for(int i=0;i<NP;i++)z+=!stuck[o][i];z/=NP;S1[o]+=z;S2[o]+=z*z;}}
  m/=S;L/=S;ov/=S;printf("K %d wheels %.0f ball %.0f km tilt %.1f: wheels in the way %.1f sd %.1f (%.0f to %.0f) | all closed: light at the Earth's centre %.4f sd %.4f min %.3f, layers %.3f\n",K,tot,Rb,tl*57.2958,m,sqrt(m2/S-m*m),mi,ma,L,sqrt(L2/S-L*L),Lmin,ov);
  printf("  tube radius at .479/.565/.689 au: %.0f %.0f %.0f km\n",tube(.479*AU,Rb),tube(.565*AU,Rb),tube(.689*AU,Rb));
  for(int o=0;o<4;o++){Q1[o]/=S;printf("  open wheel still blocks %.1f%%: light lost %.3f%%, flicker sd %.4f%%\n",qv[o]*100,100*(1-Q1[o]),100*sqrt(fabs(Q2[o]/S-Q1[o]*Q1[o])));}
  for(int o=0;o<3;o++){S1[o]/=S;printf("  %.1f%% of wheels stuck closed: light lost %.3f%%, flicker sd %.3f%%\n",st[o]*100,100*(1-S1[o]),100*sqrt(fabs(S2[o]/S-S1[o]*S1[o])));}return 0;}
 if(v[1][0]=='p'){tl=atof(v[4])*PI/180;double Ye=atof(v[5]);rings(T,0);double ev=0,time=0,tot=0;static double hist[60];double*iv=calloc(K,8);double dt=1200;static char in[400];
  int KL=getenv("LAST")?atoi(getenv("LAST")):K;for(int k=(SD>1?SD/2:0);k<KL;k+=SD){tot+=N[k]*SD;double evk=0;/* walk in time; jump while the line is far from the plane of the ring */double t=0;memset(in,0,sizeof in);static double dur[20000];static char on[20000];memset(on,0,sizeof on);double t0_=time;
   while(t<Ye*YR){V u;earth(t,u);double h=fabs(dot(Z[k],u))*p*1.25,lim=tube(.45*AU,Rb)+Rw;if(h>lim*1.05){double jump=(h-lim)/(1.25*p*2*PI/YR);t+=jump>dt?jump:dt;continue;}
    double M=meanat(k,u),j=floor((M-ph[k]-w[k]*t)/(2*PI)*N[k]);int J=(7e5+Rb)/50000*1.3+4;for(int z=-J;z<=J;z++){V q;at(k,ph[k]+w[k]*t+(j+z)*2*PI/N[k],q);long W=(((long)j+z)%N[k]+N[k])%N[k];double d=dot(q,u);V r;for(int i=0;i<3;i++)r[i]=q[i]-d*u[i];int is=sqrt(dot(r,r))<tube(d,Rb)+Rw;
       if(is){if(!on[W]){on[W]=1;dur[W]=0;evk++;}dur[W]+=dt;time+=dt;}else if(on[W]){on[W]=0;int b=dur[W]/3600;if(b>59)b=59;hist[b]++;}}
    t+=dt;}
   ev+=evk*SD;time+=(time-t0_)*(SD-1);iv[k]=evk>0?N[k]*Ye/evk:1e9;}
  printf("K %d ball %.0f tilt %.1f, %.0f years: passages per year %.0f, mean time in the way %.2f h, mean wheels in the way %.1f, one wheel must open once in %.0f years\n",K,Rb,tl*57.2958,Ye,ev/Ye,time/ev/3600,time/Ye/YR,tot*Ye/ev);
  printf("  share of a wheel's life %.2e. years between two openings, ring 1, 5, 50, 500, middle, last: %.1f %.1f %.1f %.1f %.0f %.0f\n  hours in the way, histogram 1 h:",time/Ye/YR/tot,iv[0],iv[4],iv[49],iv[499],iv[SD>1?K/2+SD/2:K/2],iv[SD>1?K-SD/2:K-1]);double s=0;for(int i=0;i<60;i++)s+=hist[i];for(int i=0;i<30;i++)printf(" %.3f",hist[i]/s);puts("");return 0;}
 // resonance: lap = num/den years. After num years everything repeats. A place is forbidden if it ever touches the bundle.
 {double num=atof(v[4]),den=atof(v[5]),mar=atof(v[6]);rings(T,num/den*YR);double tot=0,bad=0,worst=0;static char f[20000];double q[5]={0};int over=0;
  for(int k=0;k<K;k+=k<200?1:SD){memset(f,0,sizeof f);int NN=8000;double t=0,dt=1200;while(t<num*YR){V u;earth(t,u);double h=fabs(dot(Z[k],u))*a[k]*1.2,lim=tube(.45*AU,Rb)+Rw+mar;if(h>lim*1.05){double jump=(h-lim)/(1.2*a[k]*2*PI/YR);t+=jump>dt?jump:dt;continue;}
     double M=meanat(k,u),j=floor((M-w[k]*t)/(2*PI)*NN);int J=(7e5+Rb+mar)/50000*1.6*1.3+5;for(int z=-J;z<=J;z++){V r;at(k,w[k]*t+(j+z)*2*PI/NN,r);double d=dot(r,u);long W=(((long)j+z)%NN+NN)%NN;if(f[W])continue;for(int i=0;i<3;i++)r[i]-=d*u[i];if(sqrt(dot(r,r))<tube(d,Rb)+Rw+mar)f[W]=1;}t+=dt;}
    double b=0;for(int i=0;i<NN;i++)b+=f[i];b/=NN;double W_=k<200?1:SD;tot+=N[k]*W_;bad+=N[k]*b*W_;if(b>.2)over+=W_;int z=5.*k/K;q[z]+=b*5/K*W_;if(b>worst)worst=b;}
  printf("lap %g/%g year = %.2f d, a %.4f au, r %.3f to %.3f: places that must stay empty %.2f%% (by fifth of rings, flat to steep: %.1f %.1f %.1f %.1f %.1f%%), rings that need more than 20%%: %d of %d, worst %.0f%%\n",num,den,num/den*YR/86400,a[0]/AU,a[0]/AU*.82,a[0]/AU*1.18,100*bad/tot,100*q[0],100*q[1],100*q[2],100*q[3],100*q[4],over,K,100*worst);}
}
