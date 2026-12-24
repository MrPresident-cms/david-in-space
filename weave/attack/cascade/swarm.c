// A whole ring (all its ~7,500 wheels) and its closest neighbour rings fly at the same time. Every live wheel steers itself with the law of thermo/hold3/hold.c.
// All other rings fly on plan and throw their real shadows. Dead wheels fly freely, shade others, are shaded, and touch. A touch kills the wheel that is touched (worst case).
// units km, s. gcc -O3 -march=native -ffast-math swarm.c -o swarm -lm
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define AU 1.495978707e8
#define GM 1.32712440018e11
#define TB 7200
#define NB 180
typedef double V[3];
static double arg(int c,char**v,const char*k,double d){int n=strlen(k);for(int i=1;i<c;i++)if(!strncmp(v[i],k,n)&&v[i][n]=='=')return atof(v[i]+n+1);return d;}
static unsigned long long s_=88172645463325252ULL;static double U(){s_^=s_<<13;s_^=s_>>7;s_^=s_<<17;return (s_>>11)/9007199254740992.0;}
static inline double dot(const double*a,const double*b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
static inline void cross(const double*a,const double*b,double*o){o[0]=a[1]*b[2]-a[2]*b[1];o[1]=a[2]*b[0]-a[0]*b[2];o[2]=a[0]*b[1]-a[1]*b[0];}
static int K;static V*X,*Y,*NN;static double *e,*a,*M0,*n0;static long*N;static float (*DV)[37];static float*nx,*ny,*nz;
static double R,B0,p,thr;
static double solve(double M,double e){M=remainder(M,2*M_PI);double E=M+e*sin(M);for(int i=0;i<5;i++)E-=(E-e*sin(E)-M)/(1-e*cos(E));return E;}
static inline double devf(int k,double f){double z=fabs(f)/M_PI*36;int i=z;if(i>35)i=35;return DV[k][i]+(DV[k][i+1]-DV[k][i])*(z-i);}
// place of a planned wheel of ring k at mean anomaly M (bent oval: Kepler clock, radius changed by the table)
static void pos(int k,double M,double*r){double E=solve(M,e[k]),c=cos(E),s=sin(E),q=sqrt(1-e[k]*e[k]),x=a[k]*(c-e[k]),y=a[k]*q*s,g=1+devf(k,atan2(y,x))/hypot(x,y);for(int i=0;i<3;i++)r[i]=g*(x*X[k][i]+y*Y[k][i]);}
static double PX[19],PY[19];
// ---------- dynamic rings
typedef struct{int k,n;double P,ph,ga,*tx,*ty,*tf,*Ls;double Lb[NB+2];V*d,*vd,*r,*tg;double*tr;char*alive;unsigned*dark;float*fo;int nn;struct ND{int j,dynj;double fi,ha;}*nd;double up[4096+1];}Ring;
static Ring D_[8];static int ND_;static double cb,al0,A0;static int nat;
static double LFb(const double*Lb,double f){double z=acos(cos(f))/M_PI*NB;int i=z;if(i>=NB)i=NB-1;return Lb[i]+(Lb[i+1]-Lb[i])*(z-i);}
#define C0(f) (cb*(1-al0*cos(f)))
// planned bent oval, as in hold3 (nat=1: no sideways push at all, so a wheel with a fixed push would fly it by itself)
static double oval(int k,const double*Lb,double*gam,double*tx,double*ty){double rp=a[k]*(1-e[k]),ra=a[k]*(1+e[k]),v0=sqrt(GM*(1-.5*A0*AU*AU/GM)*rp*(1+e[k]))/rp,ga=0,Pd=0;
 for(int it=0;it<14;it++){double F[3][2];for(int q=0;q<3;q++){double vt=v0*(q==1?1+1e-6:1),g=ga+(q==2?1e-4:0),th=0;int M=1440;double dth=M_PI/M,yv[4]={rp,0,rp*vt,0};for(int n=0;n<M;n++){double k1[4],k2[4],k3[4],k4[4],y2[4];
  #define DER(y,ang,o) {double w_=y[2]/(y[0]*y[0]),l_=LFb(Lb,ang),i2=1/(y[0]*y[0]);o[0]=y[1]/w_;o[1]=(y[2]*y[2]*i2/y[0]-GM*i2+B0*i2*l_*C0(ang))/w_;o[2]=y[0]*B0*i2*l_*g*sin(ang)/w_;o[3]=1/w_;}
  DER(yv,th,k1);for(int z=0;z<4;z++)y2[z]=yv[z]+k1[z]*dth/2;DER(y2,th+dth/2,k2);for(int z=0;z<4;z++)y2[z]=yv[z]+k2[z]*dth/2;DER(y2,th+dth/2,k3);for(int z=0;z<4;z++)y2[z]=yv[z]+k3[z]*dth;DER(y2,th+dth,k4);for(int z=0;z<4;z++)yv[z]+=dth/6*(k1[z]+2*k2[z]+2*k3[z]+k4[z]);th+=dth;}
  F[q][0]=yv[1];F[q][1]=yv[0]-ra;if(!q)Pd=2*yv[3];}
  double F0=F[0][0],F1=F[0][1],a11=(F[1][0]-F0)/1e-6,a12=(F[2][0]-F0)/1e-4,a21=(F[1][1]-F1)/1e-6,a22=(F[2][1]-F1)/1e-4,x,y=0;if(nat){if(fabs(F0)<1e-8)break;x=F0/a11;}else{if(fabs(F1)<5&&fabs(F0)<1e-6)break;double D=a11*a22-a12*a21;x=(F0*a22-F1*a12)/D;y=(a11*F1-a21*F0)/D;}if(x>.02)x=.02;if(x<-.02)x=-.02;if(y>.3)y=.3;if(y<-.3)y=-.3;v0*=1-x;ga-=y;}
 double x=rp,y=0,vx=0,vy=v0;int sub=4;double h=Pd/TB/sub;for(int n=0;n<=TB;n++){tx[n]=x;ty[n]=y;for(int z=0;z<sub;z++){x+=vx*h/2;y+=vy*h/2;double r2=x*x+y*y,rr=sqrt(r2),ff=atan2(y,x),L=LFb(Lb,ff),ar=(-GM+B0*L*C0(ff))/r2,at=B0/r2*L*ga*sin(ff);vx+=h*(ar*x-at*y)/rr;vy+=h*(ar*y+at*x)/rr;x+=vx*h/2;y+=vy*h/2;}}
 *gam=ga;return Pd;}
// ---------- free bodies
typedef struct{int cfg,ring,slot,mode,parent,gen,on,cause;double t0,rad,wab,wm,ph,az,c0,kb,phb;V d,vd,n,nd,r,v;int hown,hx,hoth;double tfirst,tx,maxshade;struct{int id,s;}mem[12];int nm;int lastside;double tret;}Free;
static Free*F;static int nF,MF=60000;
static double t,dt,H,SP=6000;
// which side of disc 2 is disc 1 on? 0 no overlap, +-1, 2 touch
static double RX[43],RY[43];
static int side(const double*c1,const double*n1,double R1,const double*c2,const double*n2,double R2){V q={c1[0]-c2[0],c1[1]-c2[1],c1[2]-c2[2]};double dd=dot(q,q);if(dd>(R1+R2)*(R1+R2)*1.0)return 0;V x1,y1;V h={0,0,1};if(fabs(n1[2])>.9){h[0]=1;h[2]=0;}cross(h,n1,x1);double l=sqrt(dot(x1,x1));for(int i=0;i<3;i++)x1[i]/=l;cross(n1,x1,y1);double lo=1e30,hi=-1e30;
 for(int i=0;i<43;i++){V w;for(int j=0;j<3;j++)w[j]=q[j]+R1*(RX[i]*x1[j]+RY[i]*y1[j]);double z=dot(w,n2),rr=dot(w,w)-z*z;if(rr<R2*R2){if(z<lo)lo=z;if(z>hi)hi=z;}}
 if(hi<lo)return 0;if(lo<H&&hi>-H)return 2;return lo>0?1:-1;}
static inline void disc(const double*n,V x1,V y1){V h={0,0,1};if(fabs(n[2])>.9){h[0]=1;h[2]=0;}cross(h,n,x1);double l=sqrt(dot(x1,x1));for(int i=0;i<3;i++)x1[i]/=l;cross(n,x1,y1);}
// shade of planned ring j on 19 points of a body: points pu,pw are angles in the plane across the light
static inline unsigned shadeRing(int j,int dyn,const double*r,double rr,const double*d,const double*u,const double*w,const double*pu,const double*pw,double al,unsigned dark){double x=dot(X[j],d),y=dot(Y[j],d),f=atan2(y,x),cf=cos(f),sf=sin(f),ej=e[j],q1=1+ej*cf,rk=a[j]*(1-ej*ej)/q1,rb;
 if(dyn>=0){Ring*g=&D_[dyn];double z=(f/(2*M_PI));z-=floor(z);z*=4096;int i=z;double up=g->up[i]+(g->up[i+1]-g->up[i])*(z-i),uf=up*TB;int m=uf;if(m>=TB)m=TB-1;double q0=uf-m,xx=g->tx[m]+(g->tx[m+1]-g->tx[m])*q0,yy=g->ty[m]+(g->ty[m+1]-g->ty[m])*q0;rb=hypot(xx,yy);if(rb>=rr+3e5)return dark;double w0=(up-g->ph-t/g->P)*g->n;long jj=floor(w0);
  for(int s=-1;s<3;s++){long id=((jj+s)%g->n+g->n)%g->n;if(!g->alive[id])continue;double*P=g->r[id],pr=sqrt(dot(P,P)),z=dot(P,d);if(z<=0||pr>=rr)continue;double A=dot(P,u)/z,B=dot(P,w)/z,ar=R/pr;if(A*A+B*B>(al+ar)*(al+ar))continue;for(int c=0;c<19;c++){double a1=pu[c]-A,a2=pw[c]-B;if(a1*a1+a2*a2<ar*ar)dark|=1u<<c;}}return dark;}
 rb=rk+devf(j,f);if(rb>=rr)return dark;double s=sqrt(1-ej*ej),cE=(ej+cf)/q1,sE=s*sf/q1,E=atan2(sE,cE),q=((E-ej*sE)-M0[j]-n0[j]*t)/(2*M_PI)*N[j],jj=floor(q),sc=rb/rk*a[j],ie=1/(1-ej*cE);
 for(int g=-1;g<3;g++){double dM=(jj+g-q)/N[j]*2*M_PI,dE=dM*ie-.5*ej*sE*dM*dM*ie*ie*ie,c2=cE-sE*dE-.5*cE*dE*dE,s2=sE+cE*dE-.5*sE*dE*dE;V P;for(int i=0;i<3;i++)P[i]=sc*((c2-ej)*X[j][i]+s*s2*Y[j][i]);double pr=sqrt(dot(P,P)),z=dot(P,d);if(z<=0)continue;double A=dot(P,u)/z,B=dot(P,w)/z,ar=R/pr;if(A*A+B*B>(al+ar)*(al+ar))continue;for(int c=0;c<19;c++){double a1=pu[c]-A,a2=pw[c]-B;if(a1*a1+a2*a2<ar*ar)dark|=1u<<c;}}
 return dark;}
static inline void basis(const double*r,double rr,V d,V u,V w){d[0]=r[0]/rr;d[1]=r[1]/rr;d[2]=r[2]/rr;double l=hypot(d[0],d[1]);if(l<1e-9){u[0]=1;u[1]=u[2]=0;}else{u[0]=-d[1]/l;u[1]=d[0]/l;u[2]=0;}cross(d,u,w);}
// shadow of a free disc (centre c, normal n, radius Rb) on points of a wheel
static inline unsigned shadeDisc(const double*c,const double*n,double Rb,double rr,const double*d,const double*u,const double*w,const double*pu,const double*pw,double al,unsigned dark){double z=dot(c,d);if(z<=0)return dark;double pr=sqrt(dot(c,c));if(pr>=rr)return dark;double A=dot(c,u)/z,B=dot(c,w)/z,ar=Rb/pr;if(A*A+B*B>(al+ar)*(al+ar))return dark;double cn=dot(n,d);if(fabs(cn)<1e-3)return dark;double nu=dot(n,u)/cn,nw=dot(n,w)/cn;
 for(int k=0;k<19;k++){double a1=pu[k]-A,a2=pw[k]-B,a3=-(a1*nu+a2*nw);if(a1*a1+a2*a2+a3*a3<ar*ar)dark|=1u<<k;}return dark;}
static int dynof(int j){for(int i=0;i<ND_;i++)if(D_[i].k==j)return i;return -1;}
static V PLp[5];static double PLg[5];
static void addgrav(const double*r,double*ac){for(int b=0;b<5;b++){double*o=PLp[b];V z={o[0]-r[0],o[1]-r[1],o[2]-r[2]};double zz=dot(z,z),oo=dot(o,o),z3=1/(zz*sqrt(zz)),o3=1/(oo*sqrt(oo));for(int j=0;j<3;j++)ac[j]+=PLg[b]*(z[j]*z3-o[j]*o3);}}
static void slotplan(Ring*g,double u,double*rn,double*hh,double*r0,double*f){u-=floor(u);double uf=u*TB;int m=uf;if(m>=TB)m=TB-1;double q=uf-m,px=g->tx[m]+(g->tx[m+1]-g->tx[m])*q,py=g->ty[m]+(g->ty[m+1]-g->ty[m])*q;*r0=hypot(px,py);*f=atan2(py,px);for(int j=0;j<3;j++){rn[j]=px*X[g->k][j]+py*Y[g->k][j];hh[j]=(-py*X[g->k][j]+px*Y[g->k][j])/ *r0;}}
static double wmr,wbr,phm,phbr,c_rest,PC;static int failmode,hitmode;static double burst;static float (*EV)[4];static int nEV,g0;static struct{int mode;double wm,wb,pm,pb,c;}SC[64];static int nSC;static double spinw;
static void setmode(Free*f,int mode,const double*u,const double*nor){f->mode=mode;f->rad=R;f->c0=-1;f->wab=1;f->wm=0;f->ph=0;f->az=U()*2*M_PI;f->kb=0;for(int i=0;i<3;i++){f->n[i]=u[i];f->nd[i]=0;}
 if(mode==1){double x=-log(U()),y=-log(U()),z=-log(U()),s=x+y+z;f->wab=x/s;f->wm=y/s;f->ph=U()*M_PI/4;}
 if(mode==2){V h;cross(nor,u,h);double q=U()*2*M_PI;for(int i=0;i<3;i++)f->n[i]=cos(q)*h[i]+sin(q)*nor[i];}
 if(mode==4){f->wab=.1;}
 if(mode==5){f->wab=1;}
 if(mode==6){f->wab=wbr;f->wm=wmr;f->ph=phm;f->phb=phbr;V h;cross(nor,u,h);double w=2*M_PI/(155*86400.);for(int i=0;i<3;i++)f->nd[i]=w*h[i];}
 if(mode==7){f->c0=c_rest;}
 if(mode==8){f->wab=wbr;f->wm=wmr;f->ph=phm;f->az=0;}
 if(mode==10){f->wab=wbr;f->wm=wmr;f->ph=phm;f->az=phbr;}
 if(mode==3){f->rad=R/3;f->c0=.3+.4*U();}}
static int spawn(int ring,int slot,int mode,int parent,int cause){Ring*g=&D_[ring];if(nF+9>MF)return -1;int gen=parent>=0?F[parent].gen+1:0,first=nF,np=mode==3?PC:1;double*r=g->r[slot],rr=sqrt(dot(r,r));V u={r[0]/rr,r[1]/rr,r[2]/rr};g->alive[slot]=0;
 for(int q=0;q<np;q++){Free*f=&F[nF++];memset(f,0,sizeof*f);f->ring=ring;f->slot=slot;f->parent=parent;f->gen=gen;f->on=1;f->cause=cause;f->t0=t;f->tfirst=f->tx=f->tret=-1;memcpy(f->d,g->d[slot],24);memcpy(f->vd,g->vd[slot],24);setmode(f,mode,u,NN[g->k]);memcpy(f->r,r,24);
  if(mode==3){f->parent=q?first:parent;double al=2*M_PI*(q+U()*.5)/np,ro=R*.62;V h;cross(NN[g->k],u,h);for(int i=0;i<3;i++){double e1=cos(al)*h[i]+sin(al)*NN[g->k][i],e2=-sin(al)*h[i]+cos(al)*NN[g->k][i];f->d[i]+=ro*e1;f->vd[i]+=spinw*ro*e2+.005*(U()-.5);}if(burst>0){double a1=2*U()-1,a2=2*M_PI*U(),a3=sqrt(1-a1*a1),bv=burst*1e-3*U();f->vd[0]+=bv*a3*cos(a2);f->vd[1]+=bv*a3*sin(a2);f->vd[2]+=bv*a1;}double z1=2*U()-1,z2=2*M_PI*U(),z3=sqrt(1-z1*z1);f->n[0]=z3*cos(z2);f->n[1]=z3*sin(z2);f->n[2]=z1;}}
 return first;}
static void ev(int ro,int type){if(nEV<2000000&&F[ro].gen==0){EV[nEV][0]=F[ro].cfg;EV[nEV][1]=(t-F[ro].t0)/86400;EV[nEV][2]=type;EV[nEV][3]=ro;nEV++;}}
static int rootof(int i){Free*f=&F[i];return f->mode==3&&f->parent>=0&&F[f->parent].slot==f->slot&&F[f->parent].ring==f->ring?f->parent:i;}
// mean light on ring k, exact, no dice (see hold_fixed.c): every other ring lets 1 - chord/spacing through
static double meanlit(int me,const double*r){double rr=sqrt(dot(r,r)),T[19];V d,u,w;basis(r,rr,d,u,w);for(int c=0;c<19;c++)T[c]=1;double al=R/rr;static float*h=0;if(!h)h=malloc(4*K);float dx=d[0],dy=d[1],dz=d[2];for(int k=0;k<K;k++)h[k]=fabsf(nx[k]*dx+ny[k]*dy+nz[k]*dz);
 for(int k=0;k<K;k++){if(h[k]>thr||k==me)continue;double x=dot(X[k],d),y=dot(Y[k],d),f=atan2(y,x),rk=p/(1+e[k]*cos(f)),rb=rk+devf(k,f);if(rb>=rr)continue;double ar=R/rb,step=2*M_PI/N[k]*sqrt(1-e[k]*e[k])*(a[k]/rk)*(a[k]/rk),h0=dot(NN[k],d),hu=dot(NN[k],u),hw=dot(NN[k],w);for(int c=0;c<19;c++){double q=h0+al*(PX[c]*hu+PY[c]*hw),z=ar*ar-q*q;if(z>0){z=2*sqrt(z)/step;T[c]*=z<1?1-z:0;}}}
 double m=0;for(int c=0;c<19;c++)m+=T[c]/19;return m;}
static void meanring(int k,double*L,int NS){for(int b=0;b<=NB;b++){double sm=0;for(int q=0;q<2*NS;q++){double f=M_PI*(b+((q/2)+.5)/NS-.5)/NB,ff=q&1?-f:f,rn=p/(1+e[k]*cos(ff))+devf(k,ff);V r;for(int j=0;j<3;j++)r[j]=rn*(cos(ff)*X[k][j]+sin(ff)*Y[k][j]);sm+=meanlit(k,r);}L[b]=sm/2/NS;}}
int main(int c,char**v){K=arg(c,v,"K",5000);double T=arg(c,v,"T",84)*M_PI/180,D=arg(c,v,"D",50000);p=arg(c,v,"p",.565)*AU;double em=arg(c,v,"em",.18),fill=arg(c,v,"fill",.8),sig=arg(c,v,"sig",.1),tau=arg(c,v,"tau",2)*86400,eta=.75,lim=arg(c,v,"lim",.5);dt=arg(c,v,"dt",1800);cb=arg(c,v,"cb",.65);al0=arg(c,v,"alpha",-.3);nat=arg(c,v,"nat",0);if(nat)al0=0;H=arg(c,v,"H",1000);int seed=arg(c,v,"seed",1);R=D/2;A0=4.54e-6/sig*1e-3;B0=A0*AU*AU;
 int S0=arg(c,v,"prof",0),k0=arg(c,v,"ring",2500),nd=arg(c,v,"dyn",3);double days=arg(c,v,"days",160);
 X=malloc(K*24);Y=malloc(K*24);NN=malloc(K*24);e=malloc(K*8);a=malloc(K*8);M0=malloc(K*8);n0=malloc(K*8);N=malloc(K*8);DV=calloc(K,sizeof*DV);nx=malloc(K*4);ny=malloc(K*4);nz=malloc(K*4);double G=M_PI*(3-sqrt(5));static const double LT[10]={.35,.37,.39,.42,.44,.48,.51,.55,.59,.64};
 for(int k=0;k<K;k++){double q=sin(T)*sqrt((k+.5)/K),th=asin(q),b=fmod(k*G,2*M_PI);e[k]=em*sin(th/2)/sin(T/2);double*n=NN[k];n[0]=q*cos(b);n[1]=q*sin(b);n[2]=cos(th);nx[k]=n[0];ny[k]=n[1];nz[k]=n[2];X[k][0]=-sin(b);X[k][1]=cos(b);X[k][2]=0;cross(n,X[k],Y[k]);a[k]=p/(1-e[k]*e[k]);N[k]=floor(2*M_PI*a[k]*sqrt(1-e[k]*e[k])*sqrt((1-e[k])/(1+e[k]))/D*fill);M0[k]=2*M_PI*U();double z=(k+.5)/K*10-.5;int i=z<0?0:z>8?8:(int)z;double f=z-i,L=LT[i]*(1-f)+LT[i+1]*f;n0[k]=sqrt((GM-L*B0)/a[k])/a[k];}
 for(int i=0;i<seed*1000;i++)U();
 int q=1;PX[0]=PY[0]=0;for(int i=0;i<6;i++,q++){PX[q]=.5*cos(i*M_PI/3);PY[q]=.5*sin(i*M_PI/3);}for(int i=0;i<12;i++,q++){PX[q]=.84*cos((i+.5)*M_PI/6);PY[q]=.84*sin((i+.5)*M_PI/6);}
 for(int i=0;i<43;i++){double rr=i<1?0:i<7?.5:.999,al=i<7?i*M_PI/3:(i-7)*M_PI/18;RX[i]=rr*cos(al);RY[i]=rr*sin(al);}
 double PG[5]={22032,324859,403503,42828,126686534},Pa[5]={.3871,.7233,1,1.5237,5.2028},Pe[5]={.2056,.0068,.0167,.0934,.0484},Pw[5]={1.35,2.3,1.8,5.86,.26},Pm[5]={1.1,.4,2.2,4,.6};
 thr=R*2.2/(p/(1+em));
 // ---- mean light along rings
 char fn[64];sprintf(fn,arg(c,v,"pf",0)>0?"f40/prof%d.txt":"prof%d.txt",K);
 if(S0){FILE*o=fopen(fn,"w");for(int s=0;s<S0;s++){int k=(int)((s+.5)/S0*K);double L[NB+1];meanring(k,L,3);fprintf(o,"%d",k);for(int b=0;b<=NB;b++)fprintf(o," %.5f",L[b]);fprintf(o,"\n");}fclose(o);return 0;}
 // ---- bent ovals of all rings from the sampled light
 static int id[1000];static double LB[1000][NB+1];static double SD[1000][37];int S=0;{FILE*q=fopen(fn,"r");if(!q){puts("run prof=250 first");return 1;}while(S<1000&&fscanf(q,"%d",&id[S])==1){for(int b=0;b<=NB;b++)if(fscanf(q,"%lf",&LB[S][b])!=1)return 1;S++;}fclose(q);}
 double*tx=malloc(8*TB+8),*ty=malloc(8*TB+8);double*sP=malloc(8*S);
 #define SMOOTH(L) for(int g_=0;g_<3;g_++){double Ls[NB+1];for(int b=0;b<=NB;b++)Ls[b]=(L[abs(b-1)]+2*L[b]+L[b+1>NB?NB-1:b+1])/4;memcpy(L,Ls,sizeof Ls);}
 double mxd=0,mxg=0;for(int s=0;s<S;s++){SMOOTH(LB[s]);double g;int k=id[s];sP[s]=oval(k,LB[s],&g,tx,ty)*n0[k]/(2*M_PI);if(fabs(g)>mxg)mxg=fabs(g);int m=0;for(int b=0;b<=36;b++){double fw=M_PI*b/36;while(m<TB/2&&atan2(ty[m],tx[m])<fw-1e-9&&b<36)m++;if(b==36)m=TB/2;double r=hypot(tx[m],ty[m]),ff=atan2(ty[m],tx[m]);SD[s][b]=r-p/(1+e[k]*cos(ff));if(fabs(SD[s][b])>mxd)mxd=fabs(SD[s][b]);}}
 for(int k=0;k<K;k++){int i=0;while(i<S-2&&id[i+1]<k)i++;double g=(double)(k-id[i])/(id[i+1]-id[i]);g=g<0?0:g>1?1:g;for(int b=0;b<37;b++)DV[k][b]=SD[i][b]*(1-g)+SD[i+1][b]*g;n0[k]/=sP[i]*(1-g)+sP[i+1]*g;}
 // ---- choose dynamic rings: main ring k0 and the ones that come closest
 {double*gp=malloc(8*K);for(int j=0;j<K;j++){gp[j]=1e18;if(j==k0)continue;V x;cross(NN[k0],NN[j],x);double l=sqrt(dot(x,x));for(int s=-1;s<2;s+=2){V dd={s*x[0]/l,s*x[1]/l,s*x[2]/l};double fi=atan2(dot(dd,Y[k0]),dot(dd,X[k0])),fj=atan2(dot(dd,Y[j]),dot(dd,X[j]));double g=fabs(p/(1+e[k0]*cos(fi))+devf(k0,fi)-p/(1+e[j]*cos(fj))-devf(j,fj));if(g<gp[j])gp[j]=g;}}
  ND_=nd;D_[0].k=k0;printf("K %d ring %d tilt %.1f e %.3f wheels %ld | ovals changed by up to %.0f km, side push %.2f | nearest rings:",K,k0,acos(NN[k0][2])*57.2958,e[k0],N[k0],mxd,mxg);for(int i=1;i<nd||i<4;i++){int b=0;for(int j=0;j<K;j++)if(gp[j]<gp[b])b=j;if(i<nd)D_[i].k=b;double an=acos(dot(NN[b],NN[k0]))*57.2958;printf(" %d (gap %.0f km, planes %.1f deg, %.2f km/s)",b,gp[b],an,2*sin(an/2/57.2958)*sqrt(GM/p));gp[b]=1e18;}printf("\n");}
 for(int i=0;i<ND_;i++){Ring*g=&D_[i];int k=g->k,s=0;while(s<S-2&&id[s+1]<k)s++;meanring(k,g->Lb,8);SMOOTH(g->Lb);g->n=N[k];g->tx=malloc(8*TB+8);g->ty=malloc(8*TB+8);g->P=oval(k,g->Lb,&g->ga,g->tx,g->ty);n0[k]=2*M_PI/g->P;g->ph=M0[k]/(2*M_PI);int n=g->n;g->d=calloc(n,24);g->vd=calloc(n,24);g->r=calloc(n,24);g->tg=calloc(n,24);g->alive=malloc(n);memset(g->alive,1,n);g->dark=malloc(4*n);
  int m=0;for(int z=0;z<=4096;z++){double f=2*M_PI*z/4096;while(m<TB-1){double fm=atan2(g->ty[m+1],g->tx[m+1]);if(fm<0||(fm==0&&m>TB/2))fm+=2*M_PI;if(m+1==TB)fm=2*M_PI;if(fm>=f)break;m++;}double f0=atan2(g->ty[m],g->tx[m]);if(f0<-1e-9)f0+=2*M_PI;double f1=m+1==TB?2*M_PI:atan2(g->ty[m+1],g->tx[m+1]);if(f1<0)f1+=2*M_PI;g->up[z]=(m+(f1>f0?(f-f0)/(f1-f0):0))/TB;}g->up[0]=0;g->up[4096]=1;}
 for(int i=0;i<ND_;i++){Ring*g=&D_[i];int k=g->k;g->nd=malloc(sizeof(struct ND)*2*K);g->nn=0;for(int j=0;j<K;j++){if(j==k)continue;V x;cross(NN[k],NN[j],x);double l=sqrt(dot(x,x));for(int s=-1;s<2;s+=2){V dd={s*x[0]/l,s*x[1]/l,s*x[2]/l};double fi=atan2(dot(dd,Y[k]),dot(dd,X[k])),fj=atan2(dot(dd,Y[j]),dot(dd,X[j])),ri=p/(1+e[k]*cos(fi)),rj=p/(1+e[j]*cos(fj)),h=(R/ri+R/rj)*1.03+1e-4;double ha=h/l>=1?M_PI/2:asin(h/l);double extra=ha>.02?3e6:0;if(rj>ri+2e5+extra)continue;g->nd[g->nn++]=(struct ND){j,dynof(j),fi,ha};}}}
 // ---- failures
 failmode=arg(c,v,"mode",1);hitmode=arg(c,v,"hit",1);PC=arg(c,v,"pieces",8);wmr=arg(c,v,"wm",.3);wbr=arg(c,v,"wb",.3);phm=arg(c,v,"phm",30)*M_PI/180;phbr=arg(c,v,"phb",30)*M_PI/180;c_rest=arg(c,v,"crest",.65);double spin=arg(c,v,"spin",2);spinw=spin*2*M_PI/(155*86400.);
 double tstart=arg(c,v,"start",20)*86400,flen=arg(c,v,"flen",1e9)*86400,rate=arg(c,v,"rate",0)/(365.25*86400),trem=arg(c,v,"trem",1e9)*86400;int nf=arg(c,v,"nf",0),cluster=arg(c,v,"cluster",0),react=arg(c,v,"react",0),verb=arg(c,v,"verb",0),kill=arg(c,v,"kill",1),hold0=arg(c,v,"reheal",0);double sense=arg(c,v,"sense",0)*86400;
 if(arg(c,v,"scan",0)>0){FILE*q=fopen(arg(c,v,"scan",0)>1.5?({static char b[32];sprintf(b,"scan%d.txt",(int)arg(c,v,"scan",0));b;}):"scan.txt","r");while(nSC<64&&fscanf(q,"%d %lf %lf %lf %lf %lf",&SC[nSC].mode,&SC[nSC].wm,&SC[nSC].wb,&SC[nSC].pm,&SC[nSC].pb,&SC[nSC].c)==6){SC[nSC].pm*=M_PI/180;SC[nSC].pb*=M_PI/180;nSC++;}fclose(q);}
 EV=malloc(2000000*16);g0=arg(c,v,"gen0",0);burst=arg(c,v,"burst",0);F=malloc(sizeof(Free)*MF);long steps=days*86400/dt;double t00=U()*4e8,T0=t00;t=t00;(void)hold0;
 double mr=0,ma=0,mc=0,sr=0;long sc=0,cown=0,cdyn=0,cst=0,sat=0,moved=0,livewh=0;double powsum=0;long powc=0;double stp=0;int nprim=0;double*pk[8];for(int i=0;i<ND_;i++)pk[i]=calloc(D_[i].n,8);double*slotoff=calloc(20000,8);
 double *tgtA=calloc(20000,8),*tgtR=calloc(20000,8);long nlost=0;FILE*tr=0;if(arg(c,v,"trace",0)>0)tr=fopen("trace.txt","w");
 if(tr){FILE*o=fopen("rings_dump.txt","w");for(int k=0;k<K;k++){fprintf(o,"%.10f %.4f %.10f %.12e %ld %.10f %.10f %.10f",e[k],a[k],M0[k],n0[k],N[k],NN[k][0],NN[k][1],NN[k][2]);for(int b=0;b<37;b++)fprintf(o," %.1f",DV[k][b]);fprintf(o,"\n");}fclose(o);}
 int chk=arg(c,v,"check",0);long chn=0,chb=0;double chl=0;
 for(long st=0;st<steps;st++,t+=dt){double el=st*dt;
  for(int b=0;b<5;b++){double w=sqrt(GM/(Pa[b]*AU))/(Pa[b]*AU),E=solve(Pm[b]+w*t,Pe[b]),x=Pa[b]*AU*(cos(E)-Pe[b]),y=Pa[b]*AU*sqrt(1-Pe[b]*Pe[b])*sin(E);PLp[b][0]=x*cos(Pw[b])-y*sin(Pw[b]);PLp[b][1]=x*sin(Pw[b])+y*cos(Pw[b]);PLp[b][2]=0;PLg[b]=PG[b];}
  // places
  static double*rnA[8],*hhA[8],*r0A[8],*fA[8];
  for(int i=0;i<ND_;i++){Ring*g=&D_[i];if(!rnA[i]){rnA[i]=malloc(24*g->n);hhA[i]=malloc(24*g->n);r0A[i]=malloc(8*g->n);fA[i]=malloc(8*g->n);}double u0=g->ph+t/g->P;for(int w=0;w<g->n;w++){slotplan(g,u0+(double)w/g->n,rnA[i]+3*w,hhA[i]+3*w,r0A[i]+w,fA[i]+w);for(int j=0;j<3;j++)g->r[w][j]=rnA[i][3*w+j]+g->d[w][j];g->dark[w]=0;}}
  // new failures
  if(el>=tstart){if(nf&&nprim==0){Ring*g=&D_[0];int sp=g->n/nf;for(int i=0;i<nf;i++){int m=failmode==9?1+i%3:failmode,q=0;if(nSC){q=i%nSC;m=SC[q].mode;wmr=SC[q].wm;wbr=SC[q].wb;phm=SC[q].pm;phbr=SC[q].pb;c_rest=SC[q].c;burst=m==3?SC[q].c:0;}int z=spawn(0,i*sp,m,-1,0);for(int x=z;x<nF;x++)F[x].cfg=q;}nprim=nF;}
   if(cluster&&nprim==0){for(int i=0;i<cluster;i++)spawn(0,1000+i,failmode,-1,0);nprim=nF;}
   if(rate>0)for(int i=0;i<ND_;i++){Ring*g=&D_[i];double lam=rate*g->n*dt;while(U()<lam){int w=U()*g->n;if(g->alive[w]){spawn(i,w,failmode==9?(U()<.05?3:U()<.5?1:2):failmode,-1,0);nprim++;}lam-=1;if(lam<=0)break;}}}
  // free bodies: position now
  for(int i=0;i<nF;i++){Free*f=&F[i];if(!f->on)continue;if(el-(f->t0-T0)>trem||(flen<1e13&&el-(f->t0-T0)>flen)){f->on=0;if(flen<1e13){Ring*g=&D_[f->ring];g->alive[f->slot]=1;memcpy(g->d[f->slot],f->d,24);memcpy(g->vd[f->slot],f->vd,24);}continue;}double*rn=rnA[f->ring]+3*f->slot;for(int j=0;j<3;j++)f->r[j]=rn[j]+f->d[j];}
  // shadows of all other rings on the wheels of the dynamic rings
  for(int i=0;i<ND_;i++){Ring*g=&D_[i];int n=g->n;double u0=g->ph+t/g->P;for(int z=0;z<g->nn;z++){struct ND*q=&g->nd[z];double fa=(q->fi-q->ha)/(2*M_PI),fb=(q->fi+q->ha)/(2*M_PI),ka=floor(fa),kb=floor(fb),z1=(fa-ka)*4096,z2=(fb-kb)*4096;int i1=z1,i2=z2;double ua=ka+g->up[i1]+(g->up[i1+1]-g->up[i1])*(z1-i1),ub=kb+g->up[i2]+(g->up[i2+1]-g->up[i2])*(z2-i2);long w1=ceil((ua-u0)*n),w2=floor((ub-u0)*n);for(long w=w1;w<=w2;w++){long id=(w%n+n)%n;if(g->dark[id]==(1u<<19)-1)continue;double*r=g->r[id],rr=sqrt(dot(r,r));V d,u,ww;basis(r,rr,d,u,ww);double al=R/rr,pu[19],pw[19];for(int s=0;s<19;s++){pu[s]=PX[s]*al;pw[s]=PY[s]*al;}g->dark[id]=shadeRing(q->j,q->dynj,r,rr,d,u,ww,pu,pw,al,g->dark[id]);}}
   // neighbours on the same ring: shade and touch
   for(int w=0;w<n;w++){if(!g->alive[w])continue;for(int s=1;s<3;s++){int o=(w+s)%n;if(!g->alive[o])continue;double*r1=g->r[w],*r2=g->r[o];V q={r1[0]-r2[0],r1[1]-r2[1],r1[2]-r2[2]};double dd=dot(q,q);if(dd>4*R*R)continue;double a1=sqrt(dot(r1,r1)),a2=sqrt(dot(r2,r2));int in=a1<a2?w:o,ou=a1<a2?o:w;double*r=g->r[ou],rr=a1<a2?a2:a1;V d,u,ww;basis(r,rr,d,u,ww);double al=R/rr,pu[19],pw[19];for(int x=0;x<19;x++){pu[x]=PX[x]*al;pw[x]=PY[x]*al;}V ni;double ra=a1<a2?a1:a2;for(int x=0;x<3;x++)ni[x]=g->r[in][x]/ra;g->dark[ou]=shadeDisc(g->r[in],ni,R,rr,d,u,ww,pu,pw,al,g->dark[ou]);
     V n1={r1[0]/a1,r1[1]/a1,r1[2]/a1},n2={r2[0]/a2,r2[1]/a2,r2[2]/a2};if(side(r1,n1,R,r2,n2,R)==2){int par=-1;for(int z=nF-1;z>=0;z--)if(F[z].on){par=z;break;}cdyn++;if(kill&&el>tstart){spawn(i,w,hitmode,par,3);spawn(i,o,hitmode,par,3);break;}}}}}
  if(chk&&st%200==0)for(int i=0;i<ND_;i++){Ring*g=&D_[i];for(int w=i;w<g->n;w+=37){double*r=g->r[w],rr=sqrt(dot(r,r));V d,u,ww;basis(r,rr,d,u,ww);double al=R/rr,pu[19],pw[19];for(int x=0;x<19;x++){pu[x]=PX[x]*al;pw[x]=PY[x]*al;}unsigned dk=0;for(int j=0;j<K;j++)if(j!=g->k&&fabs(dot(NN[j],d))<thr*1.05)dk=shadeRing(j,dynof(j),r,rr,d,u,ww,pu,pw,al,dk);chn++;chb+=dk!=g->dark[w];chl+=(19-__builtin_popcount(dk))/19.-LFb(g->Lb,fA[i][w]);}}
  // free bodies against the wheels of the dynamic rings: shadow and touch
  if(react){memset(tgtA,0,8*D_[0].n);memset(tgtR,0,8*D_[0].n);}
  int nF0=nF;for(int i=0;i<nF0;i++){Free*f=&F[i];if(!f->on)continue;double fr=sqrt(dot(f->r,f->r));for(int m=0;m<ND_;m++){Ring*g=&D_[m];double h=dot(f->r,NN[g->k]);if(fabs(h)>R*2.3+3000)continue;double ff=atan2(dot(f->r,Y[g->k]),dot(f->r,X[g->k])),z=ff/(2*M_PI);z-=floor(z);z*=4096;int iz=z;double up=g->up[iz]+(g->up[iz+1]-g->up[iz])*(z-iz);long w0=floor((up-g->ph-t/g->P)*g->n);
     for(int s=-2;s<4;s++){int id=((w0+s)%g->n+g->n)%g->n;if(!g->alive[id])continue;double*r=g->r[id];V q={f->r[0]-r[0],f->r[1]-r[1],f->r[2]-r[2]};double rr=sqrt(dot(r,r)),rad=dot(q,r)/rr,la2=dot(q,q)-rad*rad;if((react&2)&&m==0&&la2<9*R*R&&fabs(rad)<1.6e5&&el-(f->t0-T0)>=sense){double cn=dot(f->n,r)/rr,need=f->rad*sqrt(1-cn*cn>0?1-cn*cn:0)+4000,y=need-fabs(rad);if(y>0){double tg=rad>0?-y:y;if(fabs(tg)>fabs(tgtR[id]))tgtR[id]=tg;}}
      if(la2>4.4*R*R)continue;V nw={r[0]/rr,r[1]/rr,r[2]/rr};
      if(fr<rr){V d,u,ww;basis(r,rr,d,u,ww);double al=R/rr,pu[19],pw[19];for(int x=0;x<19;x++){pu[x]=PX[x]*al;pw[x]=PY[x]*al;}double open=f->mode==4?.1:1;unsigned o0=g->dark[id],o1=shadeDisc(f->r,f->n,f->rad,rr,d,u,ww,pu,pw,al,o0);if(open<1){if(U()<open)g->dark[id]=o1;}else g->dark[id]=o1;double sh=__builtin_popcount(o1&~o0)/19.;f->maxshade+=sh*dt/86400;}
      if(fabs(rad)>2.2e5)continue;int key=m*100000+id,sd=side(f->r,f->n,f->rad,r,nw,R),hit=0,e_=-1;for(int x=0;x<f->nm;x++)if(f->mem[x].id==key)e_=x;if(sd==2)hit=1;else if(e_>=0&&sd&&f->mem[e_].s==-sd)hit=1;if(e_<0){e_=f->nm<12?f->nm++:(int)(U()*12);f->mem[e_].id=key;}f->mem[e_].s=sd;
      if(hit&&kill){int ro=rootof(i);F[ro].hown++;if(F[ro].tfirst<0)F[ro].tfirst=t-F[ro].t0;cown++;V rv;for(int x=0;x<3;x++)rv[x]=f->vd[x]-g->vd[id][x];if(verb)printf("  day %.1f touch: body %d (gen %d, age %.1f d) with wheel %d of ring %d, relative speed %.0f m/s\n",el/86400,ro,f->gen,(t-F[ro].t0)/86400,id,m,m==f->ring?1e3*sqrt(dot(rv,rv)):-1.);ev(ro,1);spawn(m,id,hitmode,ro,1);if(g0)F[nF-1].on=0;}
      else if(hit&&!kill){int ro=rootof(i);F[ro].hown++;if(F[ro].tfirst<0)F[ro].tfirst=t-F[ro].t0;cown++;}
     }
     // simple rules for the neighbours
     if(react&&m==0&&f->ring==0){double*rn=rnA[0]+3*f->slot,r0=r0A[0][f->slot],y=dot(f->d,hhA[0]+3*f->slot),x=dot(f->d,rn)/r0,zc=dot(f->d,NN[g->k]);if(el-(f->t0-T0)>=sense&&fabs(zc)<2.1*R&&(react&1)){
       double sl=2*M_PI*r0/g->n; {int a_=((f->slot+1)%g->n);V dq;for(int j=0;j<3;j++)dq[j]=rnA[0][3*a_+j]-rn[j];sl=sqrt(dot(dq,dq));}double need=2*R+SP;
       if(fabs(x)<1.05*R)for(int q=1;q<60;q++){double s1=y+need*q-sl*q,s2=y-need*q+sl*q;int fw=(f->slot+q)%g->n,bw=((f->slot-q)%g->n+g->n)%g->n;int any=0;if(s1>0){if(s1>tgtA[fw])tgtA[fw]=s1;any=1;}if(s2<0){if(s2<tgtA[bw])tgtA[bw]=s2;any=1;}if(!any)break;}}}
    }}
  // fly the live wheels
  for(int i=0;i<ND_;i++){Ring*g=&D_[i];for(int w=0;w<g->n;w++){if(!g->alive[w])continue;double*rn=rnA[i]+3*w,*hh=hhA[i]+3*w,r0=r0A[i][w],f=fA[i][w],*d=g->d[w],*vd=g->vd[w],*r=g->r[w];double rr=sqrt(dot(r,r)),L=(19-__builtin_popcount(g->dark[w]&((1u<<19)-1)))/19.,Lr=LFb(g->Lb,f);V u={r[0]/rr,r[1]/rr,r[2]/rr};double A=B0/rr/rr*L,cr=1;V cx={0,0,0},sh;double fr=B0/r0/r0*Lr*C0(f),ft=B0/r0/r0*Lr*g->ga*sin(f);
    double ta=(react&&i==0)?tgtA[w]:0,trd=(react&&i==0)?tgtR[w]:0;V de;for(int j=0;j<3;j++)de[j]=d[j]-ta*hh[j]-trd*rn[j]/r0;if(ta!=0||trd!=0)moved++;livewh++;
    if(A>0){double Af=B0/rr/rr*(Lr>.05?Lr:.05),ks=lim*Af/(sqrt(dot(de,de))/tau/tau+1e-30);if(ks>1)ks=1;for(int j=0;j<3;j++)sh[j]=C0(f)*rn[j]/r0+g->ga*sin(f)*hh[j]+(-ks*de[j]/tau/tau-2*vd[j]/tau)/Af;double q=dot(sh,u);cr=q;V tv;for(int j=0;j<3;j++)tv[j]=sh[j]-q*u[j];double tm=sqrt(dot(tv,tv)),wx=cr,wy=tm,m0=hypot(cr,tm);
     if(cr<=0||m0>2*eta*cr*cr/(m0*m0)){sat++;double bd=1e300;for(int z=0;z<=60;z++){double th=z*1.2*M_PI/180,mm=2*eta*cos(th)*cos(th),bx=cos(th),by=sin(th),pr=cr*bx+tm*by;pr=pr<0?0:pr>mm?mm:pr;double dd=pow(pr*bx-cr,2)+pow(pr*by-tm,2);if(dd<bd){bd=dd;wx=pr*bx;wy=pr*by;}}}
     cr=wx;for(int j=0;j<3;j++)cx[j]=tm>1e-12?tv[j]*wy/tm:0;double dx=cr-C0(f);stp+=L*(fabs(dx)+wy);powc++;}
    V ac;double g1=GM/(rr*rr*rr),g0=GM/(r0*r0*r0);for(int j=0;j<3;j++)ac[j]=-g1*r[j]+g0*rn[j]-fr*rn[j]/r0-ft*hh[j]+A*(cr*u[j]+cx[j]);addgrav(r,ac);for(int j=0;j<3;j++){vd[j]+=ac[j]*dt;d[j]+=vd[j]*dt;}
    double rad=fabs(dot(d,rn))/r0,crs=fabs(dot(d,NN[g->k])),al=fabs(dot(d,hh));if(rad>mr)mr=rad;if(al>ma)ma=al;if(crs>mc)mc=crs;sr+=rad;sc++;double tot=sqrt(dot(d,d));if(tot>pk[i][w])pk[i][w]=tot;if(rad>1.5e5){nlost++;if(kill&&el>tstart){int par=-1;double bd=1e30;for(int z=0;z<nF;z++)if(F[z].on&&F[z].ring==i){double q=dot(F[z].d,hh)*0+fabs((double)((F[z].slot-w+3*g->n/2)%g->n-g->n/2));if(q<bd){bd=q;par=z;}}spawn(i,w,hitmode,par>=0?rootof(par):-1,4);}}}}
  // fly the free bodies, and check them against all rings on plan
  static float*hh_=0;if(!hh_)hh_=malloc(4*K);
  for(int i=0;i<nF;i++){Free*f=&F[i];if(!f->on)continue;Ring*g=&D_[f->ring];double*rn=rnA[f->ring]+3*f->slot,*hh=hhA[f->ring]+3*f->slot,r0=r0A[f->ring][f->slot],fa=fA[f->ring][f->slot];if(f->r[0]==0&&f->r[1]==0)for(int j=0;j<3;j++)f->r[j]=rn[j]+f->d[j];double*r=f->r,rr=sqrt(dot(r,r));V d,u,ww;basis(r,rr,d,u,ww);
   if(f->c0>=0||f->mode==0||f->mode==7)if(f->mode!=3)for(int j=0;j<3;j++)f->n[j]=d[j];
   V x1,y1;disc(f->n,x1,y1);double al=f->rad/rr,pu[19],pw[19];for(int s=0;s<19;s++){V q;for(int j=0;j<3;j++)q[j]=PX[s]*x1[j]+PY[s]*y1[j];pu[s]=al*dot(q,u);pw[s]=al*dot(q,ww);}
   unsigned dk=0;float dx=d[0],dy=d[1],dz=d[2];for(int j=0;j<K;j++)hh_[j]=fabsf(nx[j]*dx+ny[j]*dy+nz[j]*dz);for(int j=0;j<K;j++)if(hh_[j]<thr)dk=shadeRing(j,dynof(j),r,rr,d,u,ww,pu,pw,al,dk);
   if(nF<400)for(int o=0;o<nF;o++)if(o!=i&&F[o].on){V q={r[0]-F[o].r[0],r[1]-F[o].r[1],r[2]-F[o].r[2]};if(dot(q,q)<1e11)dk=shadeDisc(F[o].r,F[o].n,F[o].rad,rr,d,u,ww,pu,pw,al,dk);}
   double L=(19-__builtin_popcount(dk&((1u<<19)-1)))/19.,A=B0/rr/rr*L;V Fo={0,0,0};
   if(f->mode==0){for(int j=0;j<3;j++)Fo[j]=C0(fa)*d[j];}
   else if(f->mode==3||f->mode==7){for(int j=0;j<3;j++)Fo[j]=f->c0*d[j];}
   else if(f->mode==6){V Tq={0,0,0};for(int z=0;z<12;z++){double al2=z*M_PI/6;V ra;for(int j=0;j<3;j++)ra[j]=cos(al2)*x1[j]+sin(al2)*y1[j];V m1,m2;for(int j=0;j<3;j++){m1[j]=cos(f->ph)*f->n[j]+sin(f->ph)*ra[j];m2[j]=cos(f->phb)*f->n[j]+sin(f->phb)*ra[j];}double q1=dot(m1,d),q2=dot(m2,d);V fo;for(int j=0;j<3;j++){fo[j]=f->wm*2*q1*fabs(q1)*m1[j]+f->wab*fabs(q2)*d[j];Fo[j]+=fo[j]/12;}V tq;cross(ra,fo,tq);for(int j=0;j<3;j++)Tq[j]+=tq[j]/12*2/3;}
     // axis: I = m R^2/4 across, spin H = m R^2/2 * spin rate
     int ss=8;double h=dt/ss;for(int s=0;s<ss;s++){V t1,t2;cross(Tq,f->n,t1);cross(f->n,f->nd,t2);double w2=dot(f->nd,f->nd);for(int j=0;j<3;j++)f->nd[j]+=h*(4*A/R*t1[j]+2*spinw*t2[j]-w2*f->n[j]);for(int j=0;j<3;j++)f->n[j]+=h*f->nd[j];double l=sqrt(dot(f->n,f->n));for(int j=0;j<3;j++)f->n[j]/=l;double q=dot(f->n,f->nd);for(int j=0;j<3;j++)f->nd[j]-=q*f->n[j];}}
   else{double cn=dot(f->n,d),az=f->az+spinw*(t-f->t0);V m1;if(f->mode==8){for(int j=0;j<3;j++)m1[j]=cos(f->ph)*f->n[j]+sin(f->ph)*NN[g->k][j];}else if(f->mode==10){double a_=spinw*(t-f->t0)-f->az;V hx;cross(NN[g->k],f->n,hx);for(int j=0;j<3;j++)m1[j]=cos(f->ph)*f->n[j]+sin(f->ph)*(cos(a_)*NN[g->k][j]+sin(a_)*hx[j]);}else for(int j=0;j<3;j++)m1[j]=cos(f->ph)*f->n[j]+sin(f->ph)*(cos(az)*x1[j]+sin(az)*y1[j]);double q1=dot(m1,d);for(int j=0;j<3;j++)Fo[j]=f->wab*fabs(cn)*d[j]+f->wm*2*q1*fabs(q1)*m1[j];}
   // L was measured on the tilted disc: share of the light that falls on it which is not shaded
   double Lr=LFb(g->Lb,fa),frp=B0/r0/r0*Lr*C0(fa),ft=B0/r0/r0*Lr*g->ga*sin(fa),g1=GM/(rr*rr*rr),g0=GM/(r0*r0*r0);V ac;for(int j=0;j<3;j++)ac[j]=-g1*r[j]+g0*rn[j]-frp*rn[j]/r0-ft*hh[j]+A*Fo[j];addgrav(r,ac);
   // full speed of the body
   V rn2,hh2;double r02,f02;slotplan(g,g->ph+(t+dt)/g->P+(double)f->slot/g->n,rn2,hh2,&r02,&f02);V r2,dn;for(int j=0;j<3;j++){f->vd[j]+=ac[j]*dt;dn[j]=f->d[j]+f->vd[j]*dt;r2[j]=rn2[j]+dn[j];}
   V vm;for(int j=0;j<3;j++)vm[j]=(r2[j]-r[j])/dt;
   double tb[1]={0};(void)tb;double rl=dot(f->d,rn)/r0,yl=dot(f->d,hh),zl=dot(f->d,NN[g->k]);if(tr&&((long)(el/dt+.5)%(long)(21600/dt)==0))fprintf(tr,"%d %.4f %.0f %.0f %.0f %.2f %.3f %.0f %.0f %.0f %.0f %.4f %.4f %.4f\n",i,(t-f->t0)/86400,rl,yl,zl,L,dot(f->n,d),t,r[0],r[1],r[2],f->n[0],f->n[1],f->n[2]);
   float ax=r2[0],ay=r2[1],az_=r2[2];float rf=rr;for(int j=0;j<K;j++){float h1=(nx[j]*dx+ny[j]*dy+nz[j]*dz)*rf,h2=nx[j]*ax+ny[j]*ay+nz[j]*az_;if((h1>0)==(h2>0))continue;if(j==g->k)continue;double q=h1/(h1-h2),tc=t+q*dt;V rc;for(int z=0;z<3;z++)rc[z]=r[z]+(r2[z]-r[z])*q;double rrc=sqrt(dot(rc,rc)),fj=atan2(dot(rc,Y[j]),dot(rc,X[j])),rj=p/(1+e[j]*cos(fj))+devf(j,fj),gapj=rrc-rj;if(fabs(gapj)>3e5+0)continue;
     int dj=dynof(j);V vj,rj0;double E=2*atan(sqrt((1-e[j])/(1+e[j]))*tan(fj/2)),Mj=E-e[j]*sin(E),h=2000;V pa,pb;pos(j,Mj,pa);pos(j,Mj+n0[j]*h,pb);for(int z=0;z<3;z++){vj[z]=(pb[z]-pa[z])/h;rj0[z]=vm[z]-vj[z];}double vr=sqrt(dot(rj0,rj0)),W=2.1*R/vr;int m=80;double q0=(Mj-M0[j]-n0[j]*tc)/(2*M_PI)*N[j];long jj=lround(q0);int done=0;double vabs=vr;
     for(int gg=-3;gg<=3&&!done;gg++){int prev=0;for(int s=-m;s<=m;s++){double tt=s*W/m*1.0;V rb,pj;double i3=GM/(rrc*rrc*rrc);for(int z=0;z<3;z++)rb[z]=rc[z]+vm[z]*tt-.5*i3*rc[z]*tt*tt;double Mw=M0[j]+n0[j]*(tc+tt)+(double)(jj+gg)/N[j]*2*M_PI;
        if(s==-m){V a1,a2,a3;pos(j,Mw,a1);pos(j,Mw+n0[j]*W,a2);double md=1e30;V rbb;for(int z=0;z<3;z++)rbb[z]=rc[z]-a2[z];V vq;for(int z=0;z<3;z++)vq[z]=rj0[z];double tq=-dot(rbb,vq)/dot(vq,vq);for(int z=0;z<3;z++)a3[z]=rbb[z]+vq[z]*tq;md=sqrt(dot(a3,a3));if(md>2.3*R+fabs(gapj)+40000)break;(void)a1;}
        pos(j,Mw,pj);double pr=sqrt(dot(pj,pj));V np={pj[0]/pr,pj[1]/pr,pj[2]/pr};int sd=side(rb,f->n,f->rad,pj,np,R);if(sd==2||(prev&&sd==-prev)){done=1;break;}prev=sd;}
       if(done){int ro=rootof(i);long wj=(((jj+gg)%N[j])+N[j])%N[j];if(dj>=0&&!D_[dj].alive[wj])break;F[ro].hx++;if(F[ro].tx<0)F[ro].tx=t-F[ro].t0;cst++;ev(ro,2);if(verb)printf("  day %.1f CROSS HIT: body %d (gen %d, age %.1f d) with ring %d wheel %ld, %.1f km/s\n",el/86400,ro,f->gen,(t-F[ro].t0)/86400,j,wj,vabs);if(dj>=0&&kill)spawn(dj,wj,3,ro,2);if(kill)f->on=0;}}}
   memcpy(f->d,dn,24);if(sqrt(dot(f->d,f->d))>1.5e8)f->on=0;}
  if(arg(c,v,"report",0)>0&&st%(long)(arg(c,v,"report",0)*86400/dt)==0){int on=0,alive=0;for(int i=0;i<nF;i++)on+=F[i].on;for(int w=0;w<D_[0].n;w++)alive+=D_[0].alive[w];printf("day %.0f alive in ring %d/%d primary %d bodies %d flying %d touches own %ld live-live %ld cross %ld | rad max %.0f along max %.0f\n",el/86400,alive,D_[0].n,nprim,nF,on,cown,cdyn,cst,mr,ma);fflush(stdout);}
 }
 if(chk)printf("check of the shade by brute force: %ld wheels looked at, %ld differ, light minus planned light %.4f\n",chn,chb,chl/chn);
 int prim=0,sec=0;for(int i=0;i<nF;i++)if(rootof(i)==i){if(F[i].cause==0)prim++;else sec++;}
 {int c1=0,c3=0,c4=0;for(int i=0;i<nF;i++)if(rootof(i)==i){c1+=F[i].cause==1||F[i].cause==2;c3+=F[i].cause==3;c4+=F[i].cause==4;}printf("why follow-on wheels died: touched by a dead one %d, by a live one %d, pushed off by its shade %d\n",c1,c3,c4);}
 printf("live wheels: radial mean %.0f max %.0f km, along max %.0f, across max %.0f, limit reached %.4f of time, steering used %.4f, moved aside %.4f, lost %ld\n",sr/sc,mr,ma,mc,(double)sat/powc,stp/powc,(double)moved/livewh,nlost);
 printf("failures %d, follow-on failures in the flown rings %d, touches own ring %ld, live-live %ld, hits on other rings %ld | R = %.3f (follow-on / all), first-generation mean: ",prim,sec,cown,cdyn,cst,(double)(sec)/(prim+sec+1e-9));
 double h1=0,h2=0,hs=0;int np=0;for(int i=0;i<nF;i++)if(rootof(i)==i&&F[i].cause==0){np++;h1+=F[i].hown;h2+=F[i].hx;}for(int i=0;i<nF;i++)if(F[i].cause==0)hs+=F[i].maxshade;printf("own %.3f other rings %.3f shade given %.2f wheel-days\n",h1/(np+1e-9),h2/(np+1e-9),hs/(np+1e-9));
 // per rest position
 #define QS(w,m) for(int i=1;i<m;i++){double x=w[i];int j=i;while(j&&w[j-1]>x){w[j]=w[j-1];j--;}w[j]=x;}
 for(int z=0;z<nSC;z++){double q1[2000],q2[2000],q3[2000],sh=0;int m=0;for(int i=0;i<nF&&m<2000;i++)if(rootof(i)==i&&F[i].cause==0&&F[i].cfg==z){double x=F[i].tfirst<0?999:F[i].tfirst/86400,y=F[i].tx<0?999:F[i].tx/86400;q1[m]=x;q2[m]=y;q3[m]=x<y?x:y;sh+=F[i].maxshade;m++;}QS(q1,m)QS(q2,m)QS(q3,m)printf("CFG mode %d wm %.2f wb %.2f phm %.0f phb %.0f c %.2f | n %d own min %.0f 10%% %.0f 50%% %.0f | other min %.0f 10%% %.0f 50%% %.0f | any min %.0f 5%% %.0f 10%% %.0f 25%% %.0f 50%% %.0f | shade %.2f\n",SC[z].mode,SC[z].wm,SC[z].wb,SC[z].pm*57.2958,SC[z].pb*57.2958,SC[z].c,m,q1[0],q1[m/10],q1[m/2],q2[0],q2[m/10],q2[m/2],q3[0],q3[m/20],q3[m/10],q3[m/4],q3[m/2],sh/m);}
 if(arg(c,v,"curve",0)>0){int m=nSC?nSC:1;for(int z=0;z<m;z++){int n=0;for(int i=0;i<nF;i++)if(rootof(i)==i&&F[i].cause==0&&F[i].cfg==z)n++;for(int ty=1;ty<3;ty++){printf("CURVE cfg %d n %d type %d",z,n,ty);for(int d=5;d<=arg(c,v,"curve",0);d+=5){long q=0;for(int i=0;i<nEV;i++)q+=EV[i][0]==z&&EV[i][2]==ty&&EV[i][1]<=d;printf(" %ld",q);}printf("\n");}}}
 // first touch times
 {double*q=malloc(8*(nF+1)),*q2=malloc(8*(nF+1));int m=0,m2=0;for(int i=0;i<nF;i++)if(rootof(i)==i&&F[i].cause==0){q[m++]=F[i].tfirst<0?1e9:F[i].tfirst/86400;q2[m2++]=F[i].tx<0?1e9:F[i].tx/86400;}
  for(int z=0;z<2;z++){double*w=z?q2:q;for(int i=1;i<m;i++){double x=w[i];int j=i;while(j&&w[j-1]>x){w[j]=w[j-1];j--;}w[j]=x;}printf("%s first day (1e9 = never): min %.4g 5%% %.4g 10%% %.4g 25%% %.4g 50%% %.4g 75%% %.4g | touched %d of %d\n",z?"other ring":"own ring",w[0],w[m/20],w[m/10],w[m/4],w[m/2],w[m*3/4],({int n=0;for(int i=0;i<m;i++)n+=w[i]<1e8;n;}),m);}}
 if(arg(c,v,"near",0)>0&&nf){int sp=D_[0].n/nf;double b[20]={0};for(int i=0;i<nf;i++)for(int s=1;s<20;s++){double x=pk[0][(i*sp+s)%D_[0].n],y=pk[0][(i*sp-s+D_[0].n)%D_[0].n];b[s]+=(x+y)/2/nf;}printf("mean of the largest distance from plan, neighbour 1,2,...:");for(int s=1;s<20;s++)printf(" %.0f",b[s]);printf("\n");}
 return 0;}
