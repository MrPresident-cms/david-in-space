// DOES A WHEEL FACE THE SUN WITH EVERYTHING SWITCHED OFF? (armor/no_hinges, new program, shade routine from thermo/three/three.c)
// Rigid spinning disc on its planned oval. Its film has a fixed shape, no moving part: every patch leans by "cone" away from the hub (hub nearest to the Sun, like an umbrella)
// and by "twist" round the spoke (propeller). The patches may be narrow strips glued at that angle in a flat wheel, the light force is the same.
// Force on a patch: push x area x (u.m) x [ (1-s) u + 2 s (u.m) m ], s = mirror share, both faces glow the same. Gravity turning moment included.
// mix=m: only the share m of the film is umbrella film, the rest flat cells. tmax: a small switched film may add a moment up to tmax x light (unit push x radius) to brake the swinging (against the turning speed of the axis, gain gd per day)
// K=0 no shade | half=1: one half of the wheel dark for hd days from day h0 | d0: start angle | spin turns per lap | trim=1: spin is held by a separate small trim
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define AU 1.495978707e8
#define GM 1.32712440018e11
static int ac_;static char**av_;static double arg(const char*k,double d){int n=strlen(k);for(int i=1;i<ac_;i++)if(!strncmp(av_[i],k,n)&&av_[i][n]=='=')return atof(av_[i]+n+1);return d;}
static unsigned long long s_=88172645463325252ULL;static double U(){s_^=s_<<13;s_^=s_>>7;s_^=s_<<17;return (s_>>11)/9007199254740992.0;}
typedef double V[3];static double dot(const double*a,const double*b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}static void cr(const double*a,const double*b,double*o){o[0]=a[1]*b[2]-a[2]*b[1];o[1]=a[2]*b[0]-a[0]*b[2];o[2]=a[0]*b[1]-a[1]*b[0];}
static void nrm(double*a){double l=sqrt(dot(a,a));for(int k=0;k<3;k++)a[k]/=l;}
#include "shade.h"
#define NQ 48
static double qx[NQ],qy[NQ];
static int cmpd(const void*a,const void*b){double x=*(double*)a,y=*(double*)b;return x<y?-1:x>y;}
// moment and force of the light, unit: push of light on a black disc (area pi R^2, face on), moment x R. axis n, light direction u, light on patches L (frame e1,e2 fixed to n)
static void light(const double*n,const double*e1,const double*e2,const double*u,const double*L,double phi,double s,double be,double tw,double*F,double*T){
 for(int k=0;k<3;k++)F[k]=T[k]=0;double cb=cos(be),sb=sin(be),ct=cos(tw),st=sin(tw);
 for(int q=0;q<NQ;q++){double r=hypot(qx[q],qy[q]),c=qx[q]/r,z=qy[q]/r;V er,ep,m,x,f,t;for(int k=0;k<3;k++){er[k]=c*e1[k]+z*e2[k];ep[k]=-z*e1[k]+c*e2[k];}for(int k=0;k<3;k++){m[k]=-sb*er[k]+cb*(ct*n[k]+st*ep[k]);x[k]=r*er[k];}
  double mu=dot(m,u);double w=L[q]*phi/NQ;for(int k=0;k<3;k++)f[k]=w*(fabs(mu)*(1-s)*u[k]+2*s*mu*fabs(mu)*m[k]);cr(x,f,t);for(int k=0;k<3;k++){F[k]+=f[k];T[k]+=t[k];}}}
int main(int c_,char**v_){ac_=c_;av_=v_;K=arg("K",5000);double T=arg("T",84)*M_PI/180,D=arg("D",50000),em=arg("em",.18),fill=arg("fill",.8),sig=arg("sig",.1),laps=arg("laps",3),dt=arg("dt",3600);p=arg("p",.565)*AU;R=D/2;
 double phi=arg("phi",.9),s=arg("s",.1),be=arg("cone",0)*M_PI/180,tw=arg("twist",0)*M_PI/180,spin=arg("spin",2),d0=arg("d0",0)*M_PI/180,half=arg("half",0),h0=arg("h0",60),hd=arg("hd",5),tn=arg("tn",0)*86400,grav=arg("grav",1);int trim=arg("trim",0);double mixs=arg("mix",1),tmax=arg("tmax",0),gd=arg("gd",.1)/86400,kc=0;int S=arg("S",20),tr=arg("trace",0),shad=K>0;if(!shad)K=1000;
 for(int i=0,q=0;i<4;i++)for(int j=0;j<12;j++,q++){double a=2*M_PI*(j+.5*(i&1))/12,r=2./3*(pow((i+1)/4.,1.5)-pow(i/4.,1.5))*4;qx[q]=r*cos(a);qy[q]=r*sin(a);} // 4 belts of equal area, mean radius
 nx=malloc(K*4);ny=malloc(K*4);nz=malloc(K*4);X=malloc(K*24);Y=malloc(K*24);NN=malloc(K*24);e=malloc(K*8);a=malloc(K*8);M0=malloc(K*8);n0=malloc(K*8);beta=malloc(K*8);N=malloc(K*8);double G=M_PI*(3-sqrt(5)),B0=4.54e-6/sig*1e-3*AU*AU;
 for(int k=0;k<K;k++){double q=sin(T)*sqrt((k+.5)/K),t=asin(q),b=fmod(k*G,2*M_PI);e[k]=em*sin(t/2)/sin(T/2);double*n=NN[k];n[0]=q*cos(b);n[1]=q*sin(b);n[2]=cos(t);nx[k]=n[0];ny[k]=n[1];nz[k]=n[2];X[k][0]=-sin(b);X[k][1]=cos(b);X[k][2]=0;cr(n,X[k],Y[k]);a[k]=p/(1-e[k]*e[k]);N[k]=floor(2*M_PI*a[k]*sqrt(1-e[k]*e[k])*sqrt((1-e[k])/(1+e[k]))/D*fill);M0[k]=2*M_PI*U();beta[k]=.64*B0/GM;n0[k]=sqrt(GM*(1-beta[k])/a[k])/a[k];}
 double thr=R*2.2/(p/(1+em));
 if(arg("slope",0)>0){V n={0,0,1},e1={1,0,0},e2={0,1,0};double L[NQ];for(int q=0;q<NQ;q++)L[q]=1;double z=.001;V u={sin(z),0,cos(z)},F,Tq;light(n,e1,e2,u,L,phi,s,be,tw,F,Tq);printf("moment per radian of lean: turning back %.4f, damping %.4f | spin moment %.5f | push %.4f\n",Tq[1]/z,-Tq[0]/z,Tq[2],F[2]);return 0;}
 {V n={0,0,1},e1={1,0,0},e2={0,1,0};double L[NQ];for(int q=0;q<NQ;q++)L[q]=1;double z=.001;V u={sin(z),0,cos(z)},F,Tq;light(n,e1,e2,u,L,phi,s,be,tw,F,Tq);kc=mixs*Tq[1]/z;}
 double *mx=malloc(S*8),*rm=malloc(S*8),*sm=malloc(S*8),*cl=malloc(S*8);int lost=0;static double hist[1000];long hn=0;
 for(int w_=0;w_<S;w_++){int k=arg("ring",-1)>=0?arg("ring",0):(int)((w_+U())/S*K);double t0=U()*4e8,Pd=2*M_PI/n0[k],nm=n0[k],w0=spin*nm,ph=0;long st=laps*Pd/dt;V n,H,u,r;const double Ia=.5,It=.25;double mo=0,so=0,smn=1,smx=1,cs=0;int gone=0;long stn=0;
  for(long i=0;i<st;i++){double t=t0+i*dt;pos(k,M0[k]+n0[k]*t,r);double rr=sqrt(dot(r,r));for(int j=0;j<3;j++)u[j]=r[j]/rr;V P1,P2;cr(NN[k],u,P1);nrm(P1);cr(u,P1,P2);double thd=nm*pow(a[k]/rr,2)*sqrt(1-e[k]*e[k]);
   if(!i){double q=2*M_PI*U();for(int j=0;j<3;j++)n[j]=cos(d0)*u[j]+sin(d0)*(cos(q)*P1[j]+sin(q)*P2[j]);V dn,om;cr(NN[k],n,dn);for(int j=0;j<3;j++)dn[j]*=thd;cr(n,dn,om);for(int j=0;j<3;j++)H[j]=Ia*w0*n[j]+It*om[j];}
   double L[NQ];V e1,e2;{double z=dot(P1,n);for(int j=0;j<3;j++)e1[j]=P1[j]-z*n[j];nrm(e1);cr(n,e1,e2);}
   if(shad)shade(k,r,t,thr,P1,P2,qx,qy,NQ,L);else for(int q=0;q<NQ;q++)L[q]=1;
   double day=i*dt/86400;if(half>0&&day>h0&&day<h0+hd)for(int q=0;q<NQ;q++)if((half==1?qx[q]:qy[q])>0)L[q]=0;
   V F,Tq;light(n,e1,e2,u,L,phi,s,be,tw,F,Tq);if(mixs<1){V F2,T2;light(n,e1,e2,u,L,phi,.05,0,0,F2,T2);for(int j=0;j<3;j++){F[j]=mixs*F[j]+(1-mixs)*F2[j];Tq[j]=mixs*Tq[j]+(1-mixs)*T2[j];}}double B=B0/rr/rr/R; // (rad/s2) per unit of moment, M R^2 = 1
   if(tmax>0){double Lm=0;for(int q=0;q<NQ;q++)Lm+=L[q]/NQ;V w;double hn=dot(H,n);for(int j=0;j<3;j++)w[j]=-gd*It/B*((H[j]-hn*n[j])/It-thd*P2[j]);double z=dot(w,n);for(int j=0;j<3;j++)w[j]-=z*n[j];z=sqrt(dot(w,w));double lm=tmax*Lm,sc=z>lm?lm/(z+1e-30):1;for(int j=0;j<3;j++)Tq[j]+=sc*w[j];}
   if(trim){double z=dot(Tq,n);for(int j=0;j<3;j++)Tq[j]-=z*n[j];}V gm;cr(u,n,gm);double co=dot(u,n),gg=grav*3*GM/(rr*rr*rr)*(Ia-It)*co;
   for(int j=0;j<3;j++)H[j]+=dt*(B*Tq[j]+gg*gm[j]);
   double hl=sqrt(dot(H,H)),an=hl/It*dt,c1=cos(an),s1=sin(an);V hu,cx;for(int j=0;j<3;j++)hu[j]=H[j]/hl;cr(hu,n,cx);double dd=dot(hu,n);for(int j=0;j<3;j++)n[j]=n[j]*c1+cx[j]*s1+hu[j]*dd*(1-c1);if(tn>0)for(int j=0;j<3;j++)n[j]+=dt/tn*(hu[j]-n[j]);nrm(n);
   double of=acos(co>1?1:co<-1?-1:co)*180/M_PI,sp=dot(H,n)/Ia/w0;if(of>mo)mo=of;so+=of*of;cs+=F[0]*u[0]+F[1]*u[1]+F[2]*u[2];stn++;if(sp<smn)smn=sp;if(sp>smx)smx=sp;hist[of>179?179:(int)of]++;hn++;
   if(tr&&i%(long)(86400*tr/dt)==0)printf("T %.1f off %.2f (%.2f %.2f) spin %.3f\n",day,of,dot(n,P1)*57.3,dot(n,P2)*57.3,sp);if(of>90){gone=1;break;}}
  lost+=gone;mx[w_]=mo;rm[w_]=sqrt(so/stn);sm[w_]=fabs(smx-1)>fabs(smn-1)?smx:smn;cl[w_]=cs/stn;(void)ph;}
 double ms=0,mc=0;for(int i=0;i<S;i++){if(fabs(sm[i]-1)>fabs(ms))ms=sm[i]-1;mc+=cl[i]/S;}qsort(mx,S,8,cmpd);qsort(rm,S,8,cmpd);
 printf("off Sun max: median %.1f worst %.1f deg | rms median %.1f worst %.1f | spin change %+.3f | turned away %d of %d\n",mx[S/2],mx[S-1],rm[S/2],rm[S-1],ms,lost,S);}
