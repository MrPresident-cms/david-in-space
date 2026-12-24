// REFEREE: what does a wheel do when its steering stops? Own program (24 Dec 2026). Place, attitude (rigid spinning disc) and real shade of all rings together.
// Nothing copied from swarm.c or passive.c except the recipe of the swarm (paper, section 2). Planets, heat push, other rings as obstacles: left out.
// Plan of every wheel: no sideways push, 0.65 of the light that is there. Units km, s. Build: gcc -O3 -march=native -ffast-math rest.c -o rest -lm
// shape = shares of the film: u umbrella (cone 30 deg, mirror), n north strips (45 deg, mirror, all pointing the same way), b flat black; the rest stands edge-on.
// axis=1: axis moved by the light on its 48 parts, axis=0: axis fixed among the stars. all=1: all wheels of a string of W die at once, all=0: one dies, neighbours stay on plan.
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define AU 1.495978707e8
#define GM 1.32712440018e11
#define Q 48
typedef double V[3];
static int ac;static char**av;static double A(const char*k,double d){int n=strlen(k);for(int i=1;i<ac;i++)if(!strncmp(av[i],k,n)&&av[i][n]=='=')return atof(av[i]+n+1);return d;}
static unsigned long long z_=0x9E3779B97F4A7C15ULL;static double U(){z_+=0x9E3779B97F4A7C15ULL;unsigned long long z=z_;z=(z^(z>>30))*0xBF58476D1CE4E5B9ULL;z=(z^(z>>27))*0x94D049BB133111EBULL;z^=z>>31;return (z>>11)/9007199254740992.0;}
static double dt(const double*a,const double*b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}static void cr(const double*a,const double*b,double*o){o[0]=a[1]*b[2]-a[2]*b[1];o[1]=a[2]*b[0]-a[0]*b[2];o[2]=a[0]*b[1]-a[1]*b[0];}
static double unit(double*a){double l=sqrt(dt(a,a));for(int i=0;i<3;i++)a[i]/=l;return l;}
static int K;static double p,R=25000,A0;static V*X,*Y,*N;static float*fx,*fy,*fz;static double*e,*a,*M0,*mm;static int*nw;
static double kep(double M,double e){M=remainder(M,2*M_PI);double E=M+e*sin(M)/(1-sin(M+e)+sin(M));if(e>0)for(int i=0;i<6;i++)E-=(E-e*sin(E)-M)/(1-e*cos(E));else E=M;return E;}
// light on points g (Sun-centred places) near direction d
static void light(int me,const double*c,double t,V*g,int n,double*L){V d={c[0],c[1],c[2]};double rr=unit(d);float dx=d[0],dy=d[1],dz=d[2],th=2.15*R/(p/1.18);static float h[20000];for(int i=0;i<n;i++)L[i]=1;
 #pragma GCC ivdep
 for(int k=0;k<K;k++)h[k]=fabsf(fx[k]*dx+fy[k]*dy+fz[k]*dz);
 for(int k=0;k<K;k++){if(h[k]>th||k==me)continue;double x=dt(X[k],d),y=dt(Y[k],d),f=atan2(y,x),rk=p/(1+e[k]*cos(f));if(rk>rr-500)continue;double E=atan2(sqrt(1-e[k]*e[k])*sin(f),e[k]+cos(f)),m=E-e[k]*sin(E),s=2*M_PI/nw[k],q=(m-M0[k]-mm[k]*t)/s,j=floor(q+.5);
  for(int w=-2;w<=2;w++){double E2=kep(M0[k]+mm[k]*t+(j+w)*s,e[k]),xx=a[k]*(cos(E2)-e[k]),yy=a[k]*sqrt(1-e[k]*e[k])*sin(E2);V P;for(int i=0;i<3;i++)P[i]=xx*X[k][i]+yy*Y[k][i];double pr=unit(P);for(int i=0;i<n;i++)if(L[i]){double b=dt(g[i],P);if(b<=0)continue;double l2=dt(g[i],g[i])-b*b;if(l2*pr*pr<R*R*b*b&&b>pr)L[i]=0;}}}}
#define TB 4400
// plan: one open path through the mean light (not closed after a lap, not needed for 80 days). All wheels of the ring fly the same path, shifted in time.
static double lb[91],px[TB+1],py[TB+1];static const double HP=1800,T0P=-6*86400.;static double LF(double f){double z=fabs(remainder(f,2*M_PI))/M_PI*90;int i=z;if(i>89)i=89;return lb[i]+(lb[i+1]-lb[i])*(z-i);}
static double al0=0,gam=0; // plan: along the light .65 (1 - al0 cos f), sideways gam sin f. plan=0: constant .65. plan=1: no sideways push, al0 chosen per ring so that the oval closes. plan=2: published plan, al0=-.3 and sideways push
#define FR(X_,Y_,sx,sy) {double r2=X_*X_+Y_*Y_,rr=sqrt(r2),ff=atan2(Y_,X_),l=LF(ff),q=(-GM+A0*AU*AU*.65*(1-al0*cos(ff))*l)/(r2*rr),w_=A0*AU*AU*l*gam*sin(ff)/(r2*rr);sx=q*X_-w_*Y_;sy=q*Y_+w_*X_;}
static void path(int k,double f0){double r=p/(1+e[k]*cos(f0)),g=sqrt(GM*(1-.65*.55*A0*AU*AU/GM)/p),x=r*cos(f0),y=r*sin(f0),vx=-g*sin(f0),vy=g*(e[k]+cos(f0));int n0=-T0P/HP;for(int d=-1;d<2;d+=2){double X_=x,Y_=y,U_=vx,V_=vy,h=d*HP/6;px[n0]=x;py[n0]=y;for(int n=n0+d;n>=0&&n<=TB;n+=d){for(int s=0;s<6;s++){for(int w=0;w<2;w++){double sx,sy;FR(X_,Y_,sx,sy)U_+=sx*h/2;V_+=sy*h/2;if(!w){X_+=U_*h;Y_+=V_*h;}}}px[n]=X_;py[n]=Y_;}}}
static void plan(int k,double tau,V r,V v){double z=(tau-T0P)/HP;int i=z;if(i<1)i=1;if(i>TB-2)i=TB-2;double g=z-i,h=HP;int i0=i-1,i1=i,i2=i+1,i3=i+2;double c[4]={-.5*g+g*g-.5*g*g*g,1-2.5*g*g+1.5*g*g*g,.5*g+2*g*g-1.5*g*g*g,-.5*g*g+.5*g*g*g},d[4]={-.5+2*g-1.5*g*g,-5*g+4.5*g*g,.5+4*g-4.5*g*g,-g+1.5*g*g};int I[4]={i0,i1,i2,i3};double x=0,y=0,vx=0,vy=0;for(int q=0;q<4;q++){x+=c[q]*px[I[q]];y+=c[q]*py[I[q]];vx+=d[q]*px[I[q]]/h;vy+=d[q]*py[I[q]]/h;}for(int j=0;j<3;j++){r[j]=x*X[k][j]+y*Y[k][j];if(v)v[j]=vx*X[k][j]+vy*Y[k][j];}}
static double qx[Q],qy[Q];
typedef struct{V r,v,H,n,b1;double u,no,b,ph,az;signed char prev[600];double hit;double o5r,o5a,o10r,o10a,o45r,o45a,an[4];}W;
static void frame(const double*n,V e1,V e2){V h={0,0,1};if(fabs(n[2])>.8){h[0]=1;h[2]=0;}cr(h,n,e1);unit(e1);cr(n,e1,e2);}
// lowest and highest height of disc 1 over disc 2 where they overlap; 0 none, +-1 side, 2 touch
static int side(const double*r1,const double*n1,const double*r2,const double*n2){double lo=1e30,hi=-1e30;V q={r1[0]-r2[0],r1[1]-r2[1],r1[2]-r2[2]};if(dt(q,q)>4.2*R*R)return 0;V e1,e2;frame(n1,e1,e2);for(int i=0;i<97;i++){double s=i<1?0:i<25?.35:i<49?.7:1,al=i*2*M_PI/(i<49?24:48);V w;for(int j=0;j<3;j++)w[j]=q[j]+R*s*(cos(al)*e1[j]+sin(al)*e2[j]);double z=dt(w,n2);if(dt(w,w)-z*z<R*R){if(z<lo)lo=z;if(z>hi)hi=z;}}if(hi<lo)return 0;if(lo<1000&&hi>-1000)return 2;return lo>0?1:-1;}
static int cmp(const void*a,const void*b){double x=*(double*)a,y=*(double*)b;return (x>y)-(x<y);}
int main(int c,char**v){setvbuf(stdout,0,_IOLBF,0);ac=c;av=v;K=A("K",5000);p=.565*AU;A0=4.54e-8;double T=84*M_PI/180,em=.18,ga=M_PI*(3-sqrt(5));X=malloc(24*K);Y=malloc(24*K);N=malloc(24*K);fx=malloc(4*K);fy=malloc(4*K);fz=malloc(4*K);e=malloc(8*K);a=malloc(8*K);M0=malloc(8*K);mm=malloc(8*K);nw=malloc(4*K);
 for(int i=0;i<100*A("seed",1);i++)U();
 for(int k=0;k<K;k++){double s=sin(T)*sqrt((k+.5)/K),i=asin(s),b=k*ga;e[k]=em*sin(i/2)/sin(T/2);N[k][0]=s*cos(b);N[k][1]=s*sin(b);N[k][2]=cos(i);X[k][0]=-sin(b);X[k][1]=cos(b);X[k][2]=0;cr(N[k],X[k],Y[k]);fx[k]=N[k][0];fy[k]=N[k][1];fz[k]=N[k][2];a[k]=p/(1-e[k]*e[k]);nw[k]=2*M_PI*a[k]*(1-e[k])/50000*.8;M0[k]=2*M_PI*U();double l=.55;mm[k]=sqrt((GM-l*.65*A0*AU*AU)/a[k])/a[k];}
 for(int i=0,q=0;i<4;i++)for(int j=0;j<12;j++,q++){double al=2*M_PI*(j+.5*(i&1))/12,r=sqrt((i+.5)/4);qx[q]=r*cos(al);qy[q]=r*sin(al);}
 double su=A("u",0),sn=A("n",.45),sb=A("b",.35),fz_=A("days",80),h=A("dt",3600),az0=A("az",15)*M_PI/180;int rnd=A("random",0),axis=A("axis",1),all=A("all",0),S=A("S",60),w=all?A("W",8):1,B=A("rings",12);double var=A("var",0);double*first=malloc(8*S*w);int nf=0;double*d5=malloc(8*S*w),*d10=malloc(8*S*w),*s5=malloc(8*S*w),*s10=malloc(8*S*w),*r45=malloc(8*S*w),*s45=malloc(8*S*w),*an[4];for(int i=0;i<4;i++)an[i]=malloc(8*S*w);double farmax45=0;int strings=0;double sf=1e9;int nd=0;double Lsum=0;long Ln=0;
 double mg=1e18;for(int g=0;g<B;g++){int k=(g+U())/B*K;
  for(int b=0;b<=90;b++){double sm=0;int M=160;for(int q=0;q<M;q++){double f=M_PI*(b+U()-.5)/90*(q&1?1:-1),r=p/(1+e[k]*cos(f));V c0,e1,e2,pt[7];for(int j=0;j<3;j++)c0[j]=r*(cos(f)*X[k][j]+sin(f)*Y[k][j]);V d={c0[0],c0[1],c0[2]};unit(d);frame(d,e1,e2);for(int i=0;i<7;i++)for(int j=0;j<3;j++)pt[i][j]=c0[j]+(i?.75*R*(cos(i*M_PI/3)*e1[j]+sin(i*M_PI/3)*e2[j]):0);double L[7];light(k,c0,U()*4e8,pt,7,L);for(int i=0;i<7;i++)sm+=L[i]/7;}lb[b]=sm/M;}
  for(int q=0;q<3;q++){double o[91];for(int b=0;b<91;b++)o[b]=(lb[b?b-1:1]+2*lb[b]+lb[b<90?b+1:89])/4;memcpy(lb,o,sizeof o);}
  {int pl=A("plan",1);double c1=0,c2=0,lm=0;for(int q=0;q<720;q++){double f=(q+.5)*M_PI/720,L=LF(f);c1+=L*cos(f);c2+=L*cos(f)*cos(f);lm+=L/720;}al0=pl==0?0:pl==1?c1/c2:-.3;gam=pl<2?0:.65*(c1-al0*c2)/360/(2*lm);if(A("verb",0))printf("al0 %.2f side %.2f\n",al0,gam);}
  double P=2*M_PI/mm[k];if(A("verb",0))printf("ring %d e %.3f lap %.1f d, light near %.2f far %.2f\n",k,e[k],P/86400,lb[0],lb[90]);
  for(int s=0;s<S/B;s++){double t0=U()*4e8,sp=P/nw[k];{double M=2*M_PI*U(),E=kep(M,e[k]);path(k,atan2(sqrt(1-e[k]*e[k])*sin(E),cos(E)-e[k]));}W wh[64];memset(wh,0,sizeof wh);double w0=2*2*M_PI/P*A("spin",1);double sfirst=1e9;
   for(int q=0;q<w;q++){W*o=&wh[q];V d;plan(k,q*sp,o->r,o->v);memcpy(d,o->r,24);{double rr=unit(d),ff=atan2(dt(o->r,Y[k]),dt(o->r,X[k]));for(int j=0;j<3;j++)o->v[j]-=h/2*d[j]*(-GM+A0*AU*AU*.65*(1-al0*cos(ff))*LF(ff))/(rr*rr);}/* leapfrog: speed half a step back */memcpy(o->n,d,24);V tr;cr(N[k],d,tr);for(int j=0;j<3;j++)o->b1[j]=cos(az0)*N[k][j]-sin(az0)*tr[j]*-1*-1;/* starts 15 deg off north, turns through it */double th=dt(o->v,tr)/sqrt(dt(o->r,o->r));for(int j=0;j<3;j++)o->H[j]=.5*w0*d[j]+.25*th*N[k][j];/* R=1,M=1: along .5, across .25 */
     o->u=su;o->no=sn;o->b=sb;o->ph=M_PI/4;o->az=0;if(rnd){double x=-log(U()),y=-log(U()),z=-log(U());o->b=x/(x+y+z);o->no=y/(x+y+z);o->u=0;o->ph=U()*M_PI/4;double q1=2*M_PI*U();V b2;cr(d,N[k],b2);for(int j=0;j<3;j++)o->b1[j]=cos(q1)*N[k][j]+sin(q1)*b2[j];}if(var>0){double g_=1+var*sqrt(-2*log(U()+1e-300))*cos(2*M_PI*U());o->u*=g_;o->no*=g_;o->b*=g_;}o->hit=1e9;}
   for(long i=0;i<fz_*86400/h;i++){double t=t0+i*h,day=i*h/86400;for(int q=0;q<w;q++){W*o=&wh[q];V d={o->r[0],o->r[1],o->r[2]};double rr=unit(d);V b2,pt[Q];cr(o->n,o->b1,b2);for(int z=0;z<Q;z++)for(int j=0;j<3;j++)pt[z][j]=o->r[j]+R*(qx[z]*o->b1[j]+qy[z]*b2[j]);double L[Q];light(k,o->r,t,pt,Q,L);
      V F={0,0,0},Tq={0,0,0};double cn=dt(o->n,d);V mN;for(int j=0;j<3;j++)mN[j]=cos(o->ph)*o->n[j]+sin(o->ph)*o->b1[j];double qN=dt(mN,d);
      for(int z=0;z<Q;z++)if(L[z]>0){double rh=hypot(qx[z],qy[z]);V er,m,f,x,tq;for(int j=0;j<3;j++){er[j]=(qx[z]*o->b1[j]+qy[z]*b2[j])/rh;x[j]=rh*er[j];m[j]=cos(M_PI/6)*o->n[j]-.5*er[j];}double qu=dt(m,d);for(int j=0;j<3;j++){f[j]=(o->u*2*qu*fabs(qu)*m[j]+o->no*2*qN*fabs(qN)*mN[j]+o->b*fabs(cn)*d[j])/Q;F[j]+=f[j];}cr(x,f,tq);for(int j=0;j<3;j++)Tq[j]+=tq[j];}
      for(int z=0;z<Q;z++){Lsum+=L[z];Ln++;}
      double B0=A0*AU*AU/(rr*rr);for(int j=0;j<3;j++)o->v[j]+=h*(-GM/(rr*rr)*d[j]+B0*F[j]);
      if(axis){V gg;cr(d,o->n,gg);double g3=3*GM/(rr*rr*rr)*.25*cn;for(int j=0;j<3;j++)o->H[j]+=h*(B0/R*Tq[j]+g3*gg[j]);
       // free turning of a symmetric disc: omega = H/It + (H.n)(1/Ia-1/It) n
       V om;double hn=dt(o->H,o->n);for(int j=0;j<3;j++)om[j]=o->H[j]/.25+hn*(1/.5-1/.25)*o->n[j];double l=unit(om)*h,C=cos(l),Sn=sin(l);for(int y=0;y<2;y++){double*g_=y?o->b1:o->n;V x;cr(om,g_,x);double dd=dt(om,g_)*(1-C);for(int j=0;j<3;j++)g_[j]=g_[j]*C+x[j]*Sn+om[j]*dd;}}
      else{double l=w0*h,C=cos(l),Sn=sin(l);V x;cr(o->n,o->b1,x);for(int j=0;j<3;j++)o->b1[j]=o->b1[j]*C+x[j]*Sn;}
      unit(o->n);double y_=dt(o->n,o->b1);for(int j=0;j<3;j++)o->b1[j]-=y_*o->n[j];unit(o->b1);
      for(int j=0;j<3;j++)o->r[j]+=h*o->v[j];}
     // measure and look for touches (leapfrog places are at t+h)
     double t2=(i+1)*h;for(int q=0;q<w;q++){W*o=&wh[q];V rp,vp,d={o->r[0],o->r[1],o->r[2]};unit(d);plan(k,q*sp+t2,rp,vp);V df={o->r[0]-rp[0],o->r[1]-rp[1],o->r[2]-rp[2]},rh={rp[0],rp[1],rp[2]},hh;unit(rh);cr(N[k],rh,hh);double rad=fabs(dt(df,rh)),alo=fabs(dt(df,hh)),D=(i+1)*h/86400;(void)day;if(fabs(D-5)<h/172800)o->o5r=rad,o->o5a=alo;if(fabs(D-45)<h/172800)o->o45r=rad,o->o45a=alo;if(fabs(D-10)<h/172800)o->o10r=rad,o->o10a=alo;static const double AD[4]={10,20,30,45};for(int z=0;z<4;z++)if(fabs(D-AD[z])<h/172800)o->an[z]=acos(fmin(1,fabs(dt(o->n,d))))*57.29578*(dt(o->n,d)<0?-1:1);
      if(all){for(int y=q+1;y<w&&y<q+3;y++){V rn;int sd=side(o->r,o->n,wh[y].r,wh[y].n);int id=y-q;if(sd==2||(sd&&o->prev[id]==-sd)){if(o->hit>1e8)o->hit=D;if(D<sfirst)sfirst=D;}o->prev[id]=sd;V dd={o->r[0]-wh[y].r[0],o->r[1]-wh[y].r[1],o->r[2]-wh[y].r[2]};double g_=sqrt(dt(dd,dd))-2*R;if(y==q+1&&D<=14&&g_<mg)mg=g_;}}
      else if(o->hit>1e8){int jj=lround(dt(df,hh)/(sqrt(dt(vp,vp))*sp));for(int y=jj-3;y<=jj+3;y++){if(y==0||y<-290||y>290)continue;V rn,nn;plan(k,t2+y*sp,rn,0);memcpy(nn,rn,24);unit(nn);int sd=side(o->r,o->n,rn,nn),id=y+295;if(sd==2||(sd&&o->prev[id]==-sd)){o->hit=D;}o->prev[id]=sd;}}}}
   for(int q=0;q<w;q++){W*o=&wh[q];first[nd]=o->hit;d5[nd]=o->o5r;s5[nd]=o->o5a;d10[nd]=o->o10r;s10[nd]=o->o10a;r45[nd]=o->o45r;s45[nd]=o->o45a;for(int z=0;z<4;z++)an[z][nd]=fabs(o->an[z]);nd++;}for(int q=0;q<w;q++)if(A("who",0)&&wh[q].hit<1e8)printf("hit ring %d day %.1f\n",k,wh[q].hit);if(sfirst<1e8)strings++;if(sfirst<sf)sf=sfirst;}}
 (void)nf;(void)farmax45;qsort(first,nd,8,cmp);double*AR[10]={d5,s5,d10,s10,an[0],an[1],an[2],an[3],r45,s45};for(int i=0;i<10;i++)qsort(AR[i],nd,8,cmp);
 for(int i=1;i<c;i++)printf("%s ",v[i]);printf("| wheels %d light %.2f | first touch %.1f, touched by day 10: %.3f 20: %.3f 30: %.3f 45: %.3f 60: %.3f 80: %.3f",nd,Lsum/Ln,first[0],0.,0.,0.,0.,0.,0.);
 printf("\r");for(int i=1;i<c;i++)printf("%s ",v[i]);printf("| wheels %d light %.2f | first touch %.1f d; touched by day",nd,Lsum/Ln,first[0]>1e8?-1:first[0]);for(int q=0;q<6;q++){double D[6]={10,20,30,45,60,80};int n=0;while(n<nd&&first[n]<=D[q])n++;printf(" %.0f:%.3f",D[q],(double)n/nd);}
 printf(" | off plan max 5 d %.0f/%.0f, 10 d %.0f/%.0f, 45 d %.0f/%.0f (median %.0f/%.0f) km | axis to Sun median/max day 10 %.0f/%.0f, 20 %.0f/%.0f, 30 %.0f/%.0f, 45 %.0f/%.0f deg",d5[nd-1],s5[nd-1],d10[nd-1],s10[nd-1],r45[nd-1],s45[nd-1],r45[nd/2],s45[nd/2],an[0][nd/2],an[0][nd-1],an[1][nd/2],an[1][nd-1],an[2][nd/2],an[2][nd-1],an[3][nd/2],an[3][nd-1]);if(all)printf(" | strings with a contact %d of %d, first %.1f, smallest gap in 14 d %.0f km",strings,nd/w,sf>1e8?-1:sf,mg);puts("");}
