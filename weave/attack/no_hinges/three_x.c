// COPY of ../../thermo/three/three.c (armor/no_hinges) with additions:
//  stuck=f: share f of all strips is stuck for the whole flight. st=0 random angle for every strip, 1 edge-on, 2 spring angle (mirror, 30 deg, umbrella), 3 whole groups dead at one random angle, 4 flat with cells to the Sun. nst = strips in a group (chance spread), knows=1: the controller has learned the push of the stuck ones
//  fam=1: NO MOVING PART. Share alc of the film = strips glued at the angle tl in 4 directions whose mirror can be switched (on: rho_on, dif_on; off: rho_of, dif_of). The rest = flat cells.
// THREE JOBS, ONE SET OF BLINDS. One rigid spinning disc on its ring: path + axis + heat limit, all from the same strips, in the real moving shade.
// Orbits, shade, planned path: same model as ../hold/hold2.c. Units km, s. key=value arguments. Only calculated; the light steers the sail itself.
// Strip: one side cells, one side mirror, turns about its own hinge. Each group of strips = a mix of: cells to the Sun / edge-on (light passes) / mirror at a tilt.
// Every time step: find the mix of every group that gives push (3) + turning moment (3: two that turn the axis, one that keeps the spin) + most power, inside the heat limit.
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define AU 1.495978707e8
#define GM 1.32712440018e11
#define MS 96
#define MC 64
#define NP 4
static int ac_;static char**av_;static double arg(const char*k,double d){int n=strlen(k);for(int i=1;i<ac_;i++)if(!strncmp(av_[i],k,n)&&av_[i][n]=='=')return atof(av_[i]+n+1);return d;}
static const char*sarg(const char*k,const char*d){int n=strlen(k);for(int i=1;i<ac_;i++)if(!strncmp(av_[i],k,n)&&av_[i][n]=='=')return av_[i]+n+1;return d;}
static unsigned long long s_=88172645463325252ULL;static double U(){s_^=s_<<13;s_^=s_>>7;s_^=s_<<17;return (s_>>11)/9007199254740992.0;}
static unsigned long long s2=1234567891011ULL;static double U2(){s2^=s2<<13;s2^=s2>>7;s2^=s2<<17;return (s2>>11)/9007199254740992.0;}static double G2(){return sqrt(-2*log(U2()+1e-300))*cos(2*M_PI*U2());}
typedef double V[3];static double dot(const double*a,const double*b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}static void cr(const double*a,const double*b,double*o){o[0]=a[1]*b[2]-a[2]*b[1];o[1]=a[2]*b[0]-a[0]*b[2];o[2]=a[0]*b[1]-a[1]*b[0];}
static int K;static float *nx,*ny,*nz;static V*X,*Y,*NN;static double *e,*a,*M0,*n0,*beta;static long*N;static double p,R;
static double solve(double M,double e){M=remainder(M,2*M_PI);double E=M+e*sin(M);for(int i=0;i<5;i++)E-=(E-e*sin(E)-M)/(1-e*cos(E));return E;}
static void pos(int k,double M,double*r){double E=solve(M,e[k]),c=cos(E),s=sin(E),q=sqrt(1-e[k]*e[k]),x=a[k]*(c-e[k]),y=a[k]*q*s;for(int i=0;i<3;i++)r[i]=x*X[k][i]+y*Y[k][i];}
// light on nq points (px,py in units of R, axes P1,P2 across the light). 1 = lit
static void shade(int me,const double*r,double t,double thr,const double*u,const double*w,const double*px,const double*py,int nq,double*lit){double rr=sqrt(dot(r,r)),d[3]={r[0]/rr,r[1]/rr,r[2]/rr};float dx=d[0],dy=d[1],dz=d[2],th=thr;static int L[4096];int m=0;static float h[20000];for(int c=0;c<nq;c++)lit[c]=1;
 #pragma GCC ivdep
 for(int k=0;k<K;k++)h[k]=fabsf(nx[k]*dx+ny[k]*dy+nz[k]*dz);
 for(int k=0;k<K;k++)if(h[k]<th&&m<4096)L[m++]=k;double al=R/rr;
 for(int i=0;i<m;i++){int k=L[i];if(k==me)continue;double x=dot(X[k],d),y=dot(Y[k],d),f=atan2(y,x),rb=a[k]*(1-e[k]*e[k])/(1+e[k]*cos(f));if(rb>=rr)continue;double E=2*atan(sqrt((1-e[k])/(1+e[k]))*tan(f/2)),q=((E-e[k]*sin(E))-M0[k]-n0[k]*t)/(2*M_PI)*N[k],j=floor(q);
  for(int g=-1;g<3;g++){V p;pos(k,M0[k]+n0[k]*t+(j+g)/N[k]*2*M_PI,p);double pr=sqrt(dot(p,p)),z=dot(p,d);if(z<=0)continue;double A=dot(p,u)/z,B=dot(p,w)/z,ar=R/pr;if(A*A+B*B>(al+ar)*(al+ar))continue;for(int c=0;c<nq;c++){double q1=px[c]*al-A,q2=py[c]*al-B;if(q1*q1+q2*q2<ar*ar)lit[c]=0;}}}}
// ---- groups of strips
static int ns,nc,HM;static double ws[MS],sx[MS],sy[MS],col[MS][MC][6],pw[MS][MC],op[MS][MC],ct_[MS][MC];static int kind[MS][MC],cnt[MS],pt0[MS];static double qx[MS*NP],qy[MS*NP];static int nq;
static void addc(int s,int kd,double th,double ps,double al,double rho){int j=cnt[s]++;double c=cos(th),q=sin(th),F[3];if(kd==0){memset(col[s][j],0,48);pw[s][j]=0;op[s][j]=1;ct_[s][j]=0;kind[s][j]=0;return;}F[2]=c*al+2*rho*c*c*c;F[0]=2*rho*c*c*q*cos(ps);F[1]=2*rho*c*c*q*sin(ps);double*o=col[s][j];o[0]=F[0];o[1]=F[1];o[2]=F[2];o[3]=sy[s]*F[2];o[4]=-sx[s]*F[2];o[5]=sx[s]*F[1]-sy[s]*F[0];pw[s][j]=kd==1?c:0;op[s][j]=1-c;ct_[s][j]=c;kind[s][j]=kd;}
// ---- best mix: max power - W/2 |A x - b|^2 - del/2 |x|^2, x in simplex for every group. Dual in 6 numbers, Newton with line search.
static double WI=2e-4,DEL=.02,PM=1,TOL=1e-8;static double xs[MS][MC];static long itn=0,calls=0;
static double WV[6]={2e-4,2e-4,2e-4,2e-4,2e-4,2e-4}; // price of a miss for each of the 6 demands: small = important
static double cT[MS][6][MC];static void turnc(){for(int s=0;s<ns;s++)for(int j=0;j<cnt[s];j++)for(int i=0;i<6;i++)cT[s][i][j]=col[s][j][i];}
static double SC[MS][MC],ZP[MS][MC];static double AT[MS][6][MC];static void prep(const double*L,double hs,double hc){for(int s=0;s<ns;s++){int n=cnt[s];if(L[s]<=0)continue;for(int j=0;j<n;j++){SC[s][j]=kind[s][j]==1&&ct_[s][j]>hc?hs*hc/ct_[s][j]:hs;ZP[s][j]=PM*pw[s][j]*SC[s][j]/DEL;}for(int i=0;i<6;i++)for(int j=0;j<n;j++)AT[s][i][j]=cT[s][i][j]*SC[s][j];}}
static double dual(const double*y,const double*b,const double*L,double*g,double(*H)[6]){double v=0;for(int i=0;i<6;i++){if(g)g[i]=WV[i]*y[i]-b[i];v+=.5*WV[i]*y[i]*y[i]-y[i]*b[i];}if(H){memset(H,0,288);for(int i=0;i<6;i++)H[i][i]=WV[i];}double di=1/DEL,y0=y[0]*di,y1=y[1]*di,y2=y[2]*di,y3=y[3]*di,y4=y[4]*di,y5=y[5]*di;
 for(int s=0;s<ns;s++){double w=ws[s]*L[s];if(w<=0)continue;int n=cnt[s];double z[MC],*x=xs[s],(*A)[MC]=AT[s];
  for(int j=0;j<n;j++)z[j]=ZP[s][j]+y0*A[0][j]+y1*A[1][j]+y2*A[2][j]+y3*A[3][j]+y4*A[4][j]+y5*A[5][j];
  // projection on "shares add up to 1": raise the level until it fits (exact after a few rounds)
  double mx=z[0];for(int j=1;j<n;j++)if(z[j]>mx)mx=z[j];double la=mx-1;for(int r=0;r<MC;r++){double su=0,nn=0;for(int j=0;j<n;j++){double o=z[j]>la?1.:0.;su+=o*z[j];nn+=o;}double l2=(su-1)/nn;if(l2<=la+1e-12)break;la=l2;}
  double q=0;for(int j=0;j<n;j++){double t=z[j]-la;t=t>0?t:0;x[j]=t;q+=z[j]*t-.5*t*t;}v+=w*DEL*q;
  if(g)for(int i=0;i<6;i++){double t=0;for(int j=0;j<n;j++)t+=A[i][j]*x[j];g[i]+=w*t;}
  if(H){double mean[6]={0};int nn=0;for(int j=0;j<n;j++)if(x[j]>0){nn++;for(int i=0;i<6;i++){double ci=A[i][j];mean[i]+=ci;for(int k=0;k<=i;k++)H[i][k]+=w*di*ci*A[k][j];}}for(int i=0;i<6;i++)for(int k=0;k<=i;k++)H[i][k]-=w*di*mean[i]*mean[k]/nn;}}
 return v;}
static void mix(const double*b,const double*L,double hs,double hc,double*y){prep(L,hs,hc);double g[6],H[6][6],v=dual(y,b,L,g,H);calls++;for(int it=0;it<60;it++){itn++;double q=0;for(int i=0;i<6;i++)q+=g[i]*g[i];double yy=0;for(int i=0;i<6;i++)yy+=WV[i]*y[i]*y[i];if(q<TOL*(1+yy))break;double C[6][6],d[6];for(int i=0;i<6;i++)for(int k=0;k<=i;k++){double t=H[i][k]+(i==k?1e-6:0);for(int l=0;l<k;l++)t-=C[i][l]*C[k][l];C[i][k]=i==k?sqrt(t>1e-12?t:1e-12):t/C[k][k];}
  for(int i=0;i<6;i++){double t=-g[i];for(int l=0;l<i;l++)t-=C[i][l]*d[l];d[i]=t/C[i][i];}for(int i=5;i>=0;i--){double t=d[i];for(int l=i+1;l<6;l++)t-=C[l][i]*d[l];d[i]=t/C[i][i];}
  double gd=0;for(int i=0;i<6;i++)gd+=g[i]*d[i];double st=1,y2[6],v2=v;int ok=0;for(int z=0;z<30;z++){for(int i=0;i<6;i++)y2[i]=y[i]+st*d[i];v2=dual(y2,b,L,0,0);if(v2<=v+1e-4*st*gd){ok=1;break;}st/=2;}if(!ok)break;memcpy(y,y2,48);v=dual(y,b,L,g,H);}
 dual(y,b,L,g,0);}
static double BS[MS][6],BP[MS],FG[MS]; // constant push of the part that cannot move, per group and light; its power; its share
static void colv(double*o,int s,double th,double ps,double al,double rho,double dif){double c=fabs(cos(th)),q=c>0?sin(th)*(cos(th)<0?-1:1):0,F[3];F[2]=c*(al+dif)+2*rho*c*c*c+2./3*dif*c*c;double sd=2*rho*c*c*q+2./3*dif*c*q;F[0]=sd*cos(ps);F[1]=sd*sin(ps);o[0]=F[0];o[1]=F[1];o[2]=F[2];o[3]=sy[s]*F[2];o[4]=-sx[s]*F[2];o[5]=sx[s]*F[1]-sy[s]*F[0];}
static double OPT[10][8];static double omin(int k,double f){double E=2*atan2(sqrt(1-e[k])*sin(f/2),sqrt(1+e[k])*cos(f/2)),M=fabs(E-e[k]*sin(E))/M_PI*8-.5,z=(k+.5)/K*10-.5;int i=z<0?0:z>8?8:(int)z,j=M<0?0:M>6?6:(int)M;double w=z-i,y=M-j;w=w<0?0:w>1?1:w;y=y<0?0:y>1?1:y;return (OPT[i][j]*(1-y)+OPT[i][j+1]*y)*(1-w)+(OPT[i+1][j]*(1-y)+OPT[i+1][j+1]*y)*w;}
static int cmpd(const void*a,const void*b){double x=*(double*)a,y=*(double*)b;return x<y?-1:x>y;}
int main(int c_,char**v_){ac_=c_;av_=v_;K=arg("K",10000);double T=arg("T",84)*M_PI/180,D=arg("D",50000),em=arg("em",.18),fill=arg("fill",.8),sig=arg("sig",.1),laps=arg("laps",2),dt=arg("dt",1800),tau=arg("tau",2)*86400;p=arg("p",.565)*AU;R=D/2;
 for(int i=1;i<c_;i++)for(int j=1;j<i;j++){const char*q=strchr(v_[i],61);if(q&&!strncmp(v_[i],v_[j],q-v_[i]+1)){printf("key given twice: %s\n",v_[i]);return 1;}}int S=arg("S",30),ring=arg("ring",-1),noshade=arg("noshade",0),SEC=arg("sec",12),hinge=arg("hinge",1),film=arg("film",0),heat=arg("heat",1),path=arg("path",1),turn=arg("turn",1),tr=arg("trace",0),Q=arg("Q",300),dumpq=arg("dumpq",0),wait=arg("quiet",0);
 double phi=arg("phi",.9),rho=arg("rho",.9),spin=arg("spin",2),kap=arg("plan",.5),al0=arg("alpha",.2),ga_=1/(arg("tg",8)*86400),kk_=1/(arg("tk",4)*86400),ks_=1/(arg("ts",5)*86400),wT=arg("wT",2),adp=arg("adp",.2),rule=arg("rule",1),trule=arg("trule",0),Tc=arg("tc",1)*86400,jcap=arg("jcap",4),MM=arg("mirror",0),rim=arg("rim",0),un=arg("uneven",0);
 double epos=arg("epos",0),evel=arg("evel",0),eax=arg("eax",0)*M_PI/180,erate=arg("erate",0)*M_PI/180/86400,delay=arg("delay",0)*3600,ldel=arg("ldelay",0)*3600,lfl=arg("lfloor",.1),ocap=arg("openadd",0);int fam=arg("fam",0),st=arg("st",0),knows=arg("knows",1);double stuck=arg("stuck",0),nst=arg("nst",400),alc=arg("alc",.5),tl_=arg("tl",35)*M_PI/180,ron=arg("ron",.9),don=arg("don",0),rof=arg("rof",.1),dof=arg("dof",0);WI=arg("WI",2e-4);for(int z=0;z<6;z++)WV[z]=WI;DEL=arg("del",.04);TOL=arg("tol",1e-6);
 {const char*f=sarg("open","open10000.txt");FILE*q=fopen(f,"r");if(heat){if(!q){printf("no %s\n",f);return 1;}for(int i=0;i<80;i++)if(fscanf(q,"%lf",&OPT[i/8][i%8])!=1)return 1;fclose(q);}}
 nx=malloc(K*4);ny=malloc(K*4);nz=malloc(K*4);X=malloc(K*24);Y=malloc(K*24);NN=malloc(K*24);e=malloc(K*8);a=malloc(K*8);M0=malloc(K*8);n0=malloc(K*8);beta=malloc(K*8);N=malloc(K*8);double G=M_PI*(3-sqrt(5)),A0=4.54e-6/sig*1e-3,B0=A0*AU*AU;
 static const double LT[10]={.35,.37,.39,.42,.44,.48,.51,.55,.59,.64};double lt=arg("light",-1);
 for(int k=0;k<K;k++){double q=sin(T)*sqrt((k+.5)/K),t=asin(q),b=fmod(k*G,2*M_PI);e[k]=em*sin(t/2)/sin(T/2);double*n=NN[k];n[0]=q*cos(b);n[1]=q*sin(b);n[2]=cos(t);nx[k]=n[0];ny[k]=n[1];nz[k]=n[2];X[k][0]=-sin(b);X[k][1]=cos(b);X[k][2]=0;cr(n,X[k],Y[k]);
  a[k]=p/(1-e[k]*e[k]);N[k]=floor(2*M_PI*a[k]*sqrt(1-e[k]*e[k])*sqrt((1-e[k])/(1+e[k]))/D*fill);M0[k]=2*M_PI*U();double z=(k+.5)/K*10-.5;int i=z<0?0:z>8?8:(int)z;double f=z-i,L=LT[i]*(1-f)+LT[i+1]*f;if(lt>0)L=lt;beta[k]=L*B0/GM;n0[k]=sqrt(GM*(1-beta[k])/a[k])/a[k];}
 struct{double g,a,e,w,m;}P[5]={{22032,.3871,.2056,1.35,1.1},{324859,.7233,.0068,2.3,.4},{403503,1,.0167,1.8,2.2},{42828,1.5237,.0934,5.86,4},{126686534,5.2028,.0484,.26,.6}};double thr=R*2.2/(p/(1+em));
 // strip groups: SEC sectors x 2 rings of equal area (x2 hinge directions, x2 if cell strips and mirror strips are separate); rim>0: outermost belt with this share of the area is mirror strips only
 double ca_=film==0?1:.64,cr_=film==0?0:film==1?.087:.36;ns=0;{int RN=rim>0?3:2;double b[4]={0,sqrt((1-rim)/2),sqrt(1-rim),1};for(int i=0;i<RN;i++)for(int s=0;s<SEC;s++){double w=(b[i+1]*b[i+1]-b[i]*b[i])/SEC,h=M_PI/SEC,rm=2./3*(pow(b[i+1],3)-pow(b[i],3))/(b[i+1]*b[i+1]-b[i]*b[i]),az=2*h*s,rc=rm*sin(h)/h;int q0=nq;
   for(int z=0;z<NP;z++){double r2=b[i]*b[i]+(b[i+1]*b[i+1]-b[i]*b[i])*((z/2)*.5+.25),an=az+h*((z&1)-.5);qx[nq]=sqrt(r2)*cos(an);qy[nq++]=sqrt(r2)*sin(an);}
   if(fam){for(int g_=0;g_<4;g_++){int g=ns++;ws[g]=w*phi/4;sx[g]=rc*cos(az);sy[g]=rc*sin(az);pt0[g]=q0;cnt[g]=0;double th=(g_&1?-1:1)*tl_,ps=az+(g_&2?M_PI/2:0);for(int z=0;z<2;z++){int j=cnt[g]++;colv(col[g][j],g,th,ps,z?1-ron-don:1-rof-dof,z?ron:rof,z?don:dof);pw[g][j]=0;op[g][j]=0;ct_[g][j]=cos(th);kind[g][j]=2;}FG[g]=1-alc;double o[6];colv(o,g,0,0,.95,.05,0);for(int z=0;z<6;z++)BS[g][z]=(1-alc)*o[z];BP[g]=(1-alc);}continue;}
   int HN=hinge?2:1;for(int hh=0;hh<HN;hh++)for(int ty=0;ty<(MM>0?2:1);ty++){int g=ns++;double share=MM>0?(ty?MM:1-MM):1;ws[g]=w*phi*share/HN;sx[g]=rc*cos(az);sy[g]=rc*sin(az);pt0[g]=q0;cnt[g]=0;int cel=(MM>0?!ty:1)&&i<2,mir=MM>0?ty:1;if(i==2)mir=1;addc(g,0,0,0,0,0);
     double tl[5]={15,28,40,52,66},tf[4]={18,35,50,65};if(cel){addc(g,1,0,0,ca_,cr_);if(cr_>0.05){if(hinge)for(int z=0;z<5;z++)for(int m=-1;m<2;m+=2)addc(g,1,m*tl[z]*M_PI/180,az+(hh?0:M_PI/2),ca_,cr_);else for(int z=0;z<3;z++)for(int m=0;m<6;m++)addc(g,1,tf[z]*M_PI/180,az+m*M_PI/3,ca_,cr_);}}
     if(mir){addc(g,2,0,0,1-rho,rho);if(hinge)for(int z=0;z<5;z++)for(int m=-1;m<2;m+=2)addc(g,2,m*tl[z]*M_PI/180,az+(hh?0:M_PI/2),1-rho,rho);else for(int z=0;z<4;z++)for(int m=0;m<8;m++)addc(g,2,tf[z]*M_PI/180,az+m*M_PI/4,1-rho,rho);}}}}
 if(ns>MS)return 2;
 if(stuck>0&&!fam)for(int g=0;g<ns;g++){double az=atan2(sy[g],sx[g]),ps=az+(g&1?0:M_PI/2),f=stuck;double o[6],m[6]={0},v[6]={0},pm=0;int n_=360;if(st==3){f=U2()<stuck?1:0;double th=2*M_PI*U2()-M_PI;int mir=U2()<.5;colv(m,g,th,ps,mir?1-rho:1,mir?rho:0,0);pm=mir?0:fabs(cos(th));}
   else if(st==1){}else if(st==4){colv(m,g,0,ps,1,0,0);pm=1;}else if(st==2){colv(m,g,-30*M_PI/180,az,1-rho,rho,0);}else{for(int q=0;q<n_;q++){double th=2*M_PI*(q/2+.5)/(n_/2)-M_PI;int mir=q&1;colv(o,g,th,ps,mir?1-rho:1,mir?rho:0,0);for(int z=0;z<6;z++)m[z]+=o[z]/n_,v[z]+=o[z]*o[z]/n_;pm+=mir?0:fabs(cos(th))/n_;}for(int z=0;z<6;z++)m[z]+=sqrt((v[z]-m[z]*m[z]>0?v[z]-m[z]*m[z]:0)/(nst*f+1))*G2();}
   FG[g]=f;BP[g]=f*pm;for(int z=0;z<6;z++)BS[g][z]=f*m[z];}
 turnc();for(int g_=0;g_<ns;g_++)for(int j=0;j<cnt[g_];j++)for(int z=0;z<6;z++)cT[g_][z][j]*=z>2?(turn?1:0):path?1:0; // path=0: push is free, turn=0: moment is free
 if(dumpq){ // solver test: random light and demand, written for a check by an independent linear program (check.py)
  FILE*o=fopen("mixtest.txt","w");for(int q=0;q<dumpq;q++){double L[MS],b[6],y[6]={0},hs=1,hc=1;double lm=U2();for(int s=0;s<ns;s++)L[s]=U2()<lm?1:0;if(q%3==1)hs=1-.47*U2();if(q%3==2)hc=1-.47*U2();b[0]=.2*G2();b[1]=.2*G2();b[2]=1.2*U2();b[3]=.06*G2();b[4]=.06*G2();b[5]=.02*G2();mix(b,L,hs,hc,y);double F[6]={0},pp=0;for(int s=0;s<ns;s++)for(int j=0;j<cnt[s];j++){double f=hs*(kind[s][j]==1&&ct_[s][j]>hc?hc/ct_[s][j]:1);pp+=ws[s]*L[s]*xs[s][j]*f*pw[s][j];for(int i=0;i<6;i++)F[i]+=ws[s]*L[s]*xs[s][j]*f*col[s][j][i];}
   fprintf(o,"T %g %g",hs,hc);for(int i=0;i<6;i++)fprintf(o," %.9g",b[i]);for(int i=0;i<6;i++)fprintf(o," %.9g",F[i]);fprintf(o," %.9g\nL",pp);for(int s=0;s<ns;s++)fprintf(o," %g",L[s]);fprintf(o,"\n");}
  for(int s=0;s<ns;s++)for(int j=0;j<cnt[s];j++){fprintf(o,"C %d %d %.9g %.9g %.9g",s,kind[s][j],ws[s],ct_[s][j],pw[s][j]);for(int i=0;i<6;i++)fprintf(o," %.9g",col[s][j][i]);fprintf(o,"\n");}fclose(o);printf("groups %d states %d newton steps per call %.1f\n",ns,cnt[0],(double)itn/calls);return 0;}
 int NB=48,TB=7200;double*tx=malloc(TB*8+8),*ty=malloc(TB*8+8);double *res[16];for(int i=0;i<16;i++)res[i]=calloc(S,8);int lost=0;
 for(int s=0;s<S;s++){int k=ring>=0?ring:(int)((s+U())/S*K);if(k>=K)k=K-1;double Lb[64]={0};V u,w;
  static double p1[19],p2[19];{int q=0;p1[q]=p2[q]=0;q++;for(int i=0;i<6;i++,q++){p1[q]=.5*cos(i*M_PI/3);p2[q]=.5*sin(i*M_PI/3);}for(int i=0;i<12;i++,q++){p1[q]=.84*cos((i+.5)*M_PI/6);p2[q]=.84*sin((i+.5)*M_PI/6);}}
  if(noshade)for(int b=0;b<=NB;b++)Lb[b]=1;else for(int b=0;b<=NB;b++){double f=M_PI*b/NB,sm=0,li[19];for(int q=0;q<Q;q++){double ff=q&1?-f:f,rn=a[k]*(1-e[k]*e[k])/(1+e[k]*cos(ff));V r;for(int j=0;j<3;j++)r[j]=rn*(cos(ff)*X[k][j]+sin(ff)*Y[k][j]);for(int j=0;j<3;j++)u[j]=r[j]/rn;cr(NN[k],u,w);shade(k,r,U()*4e8,thr,w,NN[k],p1,p2,19,li);for(int z=0;z<19;z++)sm+=li[z]/19;}Lb[b]=sm/Q;}
  double Ls[64];for(int g=0;g<3;g++){for(int b=0;b<=NB;b++)Ls[b]=(Lb[abs(b-1)]+2*Lb[b]+Lb[b+1>NB?NB-1:b+1])/4;memcpy(Lb,Ls,sizeof Ls);}
  // room for planning: the plan asks the push kap*(1-alpha cos f) x mean light
  #define LF(f) ({double z=acos(cos(f))/M_PI*NB;int i=z;if(i>=NB)i=NB-1;Lb[i]+(Lb[i+1]-Lb[i])*(z-i);})
  #define C0(f) (kap*(1-al0*cos(f)))
  double rp=a[k]*(1-e[k]),ra=a[k]*(1+e[k]),v0=sqrt(GM*(1-.5*B0/GM)*rp*(1+e[k]))/rp,ga=0,Pd=0;
  for(int it=0;it<14;it++){double F[3][2];for(int q=0;q<3;q++){double vt=v0*(q==1?1+1e-6:1),g=ga+(q==2?1e-4:0),th=0;int M=1440;double dth=M_PI/M;double yv[4]={rp,0,rp*vt,0};for(int n=0;n<M;n++){double k1[4],k2[4],k3[4],k4[4],y2[4];
      #define DER(y,ang,o) {double w_=y[2]/(y[0]*y[0]),l_=LF(ang),i2=1/(y[0]*y[0]);o[0]=y[1]/w_;o[1]=(y[2]*y[2]*i2/y[0]-GM*i2+B0*i2*l_*C0(ang))/w_;o[2]=y[0]*B0*i2*l_*g*sin(ang)/w_;o[3]=1/w_;}
      DER(yv,th,k1);for(int z=0;z<4;z++)y2[z]=yv[z]+k1[z]*dth/2;DER(y2,th+dth/2,k2);for(int z=0;z<4;z++)y2[z]=yv[z]+k2[z]*dth/2;DER(y2,th+dth/2,k3);for(int z=0;z<4;z++)y2[z]=yv[z]+k3[z]*dth;DER(y2,th+dth,k4);for(int z=0;z<4;z++)yv[z]+=dth/6*(k1[z]+2*k2[z]+2*k3[z]+k4[z]);th+=dth;}
     F[q][0]=yv[1];F[q][1]=yv[0]-ra;if(!q)Pd=2*yv[3];}
    double F0=F[0][0],F1=F[0][1];if(fabs(F1)<5&&fabs(F0)<1e-6)break;double a11=(F[1][0]-F0)/1e-6,a12=(F[2][0]-F0)/1e-4,a21=(F[1][1]-F1)/1e-6,a22=(F[2][1]-F1)/1e-4,D_=a11*a22-a12*a21,x=(F0*a22-F1*a12)/D_,y=(a11*F1-a21*F0)/D_;if(x>.02)x=.02;if(x<-.02)x=-.02;if(y>.3)y=.3;if(y<-.3)y=-.3;v0*=1-x;ga-=y;}
  double x=rp,y=0,vx=0,vy=v0;double maxd=0;{int sub=4;double h=Pd/TB/sub;for(int n=0;n<=TB;n++){tx[n]=x;ty[n]=y;double r=hypot(x,y),f=atan2(y,x),rk=a[k]*(1-e[k]*e[k])/(1+e[k]*cos(f));if(fabs(r-rk)>fabs(maxd))maxd=r-rk;for(int z=0;z<sub;z++){x+=vx*h/2;y+=vy*h/2;double r2=x*x+y*y,rr=sqrt(r2),ff=atan2(y,x),L=LF(ff),ar=(-GM+B0*L*C0(ff))/r2,at=B0/r2*L*ga*sin(ff);vx+=h*(ar*x-at*y)/rr;vy+=h*(ar*y+at*x)/rr;x+=vx*h/2;y+=vy*h/2;}}}
  // ---- fly. H = angular momentum / (M R^2), body: spin moment 1/2, cross moment 1/4
  double nm=2*M_PI/Pd,w0=spin*nm;const double Ia=.5,It=.25;double t0=arg("t0",U()*4e8),ph=arg("ph",U()),phase=0;V d={0,0,0},vd={0,0,0},n,H;long st=laps*Pd/dt;int first=1;double yd[6]={0,0,-1,0,0,0};
  long unF=0,unT=0,unA=0,lit5=0,cur[3]={0},lon[3]={0};double sP=0,sL=0,sM=0,sO=0,sNeed=0,mr=0,ma=0,mc=0,mo=0,so=0,wmin=9,wmax=0,bT=0,bF=0;int W5=5*86400/dt;double*q5=calloc(W5*4,8),c5[4]={0},w5F=0,w5T=0;
  int DB=delay/dt,LD=ldel/dt;double*hb=calloc((DB+1)*11,8);double*lb=calloc((LD+1)*ns,8);double gn[MS];for(int g=0;g<ns;g++)gn[g]=1+un*G2();double ou[9],obi[9];for(int i=0;i<9;i++)ou[i]=G2(),obi[i]=G2();double ke=exp(-dt/86400.),kq=sqrt(1-ke*ke);double J[3]={0};int gone=0;
  for(long i=0;i<st;i++){double t=t0+i*dt,u_=ph+i*dt/Pd;u_=(u_-floor(u_))*TB;int m=u_;double g=u_-m;if(m>=TB)m=TB-1,g=1;double px=tx[m]+(tx[m+1]-tx[m])*g,py=ty[m]+(ty[m+1]-ty[m])*g,r0=hypot(px,py),f=atan2(py,px),Lr=LF(f),tvx=(tx[m+1]-tx[m])/(Pd/TB),tvy=(ty[m+1]-ty[m])/(Pd/TB),thd=(px*tvy-py*tvx)/r0/r0,rd=(px*tvx+py*tvy)/r0,thdd=-2*rd*thd/r0;V rn,r,hh;for(int j=0;j<3;j++){rn[j]=px*X[k][j]+py*Y[k][j];r[j]=rn[j]+d[j];}
   double rr=sqrt(dot(r,r));V P1,P2;for(int j=0;j<3;j++){u[j]=r[j]/rr;hh[j]=(-py*X[k][j]+px*Y[k][j])/r0;}cr(NN[k],u,P1);{double l=sqrt(dot(P1,P1));for(int j=0;j<3;j++)P1[j]/=l;}cr(u,P1,P2);
   if(first){first=0;for(int j=0;j<3;j++)n[j]=u[j];for(int j=0;j<3;j++)H[j]=Ia*w0*u[j]+It*thd*P2[j];}
   double B=B0/rr/rr,cp=cos(phase),sp=sin(phase),L[MS],lq[MS*NP],qa[MS*NP],qb[MS*NP];double Lm=0;
   if(noshade)for(int z=0;z<nq;z++)lq[z]=1;else{for(int z=0;z<nq;z++){qa[z]=cp*qx[z]-sp*qy[z];qb[z]=sp*qx[z]+cp*qy[z];}shade(k,r,t,thr,P1,P2,qa,qb,nq,lq);}
   double co=dot(n,u);double cob=co>0?co:0;for(int z=0;z<ns;z++){double q=0;for(int j=0;j<NP;j++)q+=lq[pt0[z]+j];L[z]=q/NP*cob;Lm+=L[z]*ws[z]/phi;}
   // light map the strips react to: LD steps late. Strips in shadow wait in the position they would need next (counted with 1% light), not open.
   double*lnow=lb+(i%(LD+1))*ns;memcpy(lnow,L,ns*8);double*lold=i>=LD?lb+((i+1)%(LD+1))*ns:lb,luse[MS],Lu=0;for(int z=0;z<ns;z++){luse[z]=lold[z]<lfl?lfl:lold[z];Lu+=luse[z]*ws[z]/phi;}
   // what the controller knows: errors to the plan, DB steps old, with sensor error
   double wv[3],hn=dot(H,n);for(int j=0;j<3;j++)wv[j]=(H[j]-hn*n[j])/It+hn/Ia*n[j];double ws_=hn/Ia;double*now=hb+(i%(DB+1))*11;for(int z=0;z<9;z++)ou[z]=ke*ou[z]+kq*G2();
   #define ER(z) ((ou[z]+obi[z])*.70711)
   for(int j=0;j<3;j++){now[j]=d[j]+epos*ER(j);now[3+j]=vd[j]+evel*ER(3+j);}double nu=co;(void)nu;now[6]=dot(n,P1)+eax*ER(6);now[7]=dot(n,P2)+eax*ER(7);double wt[3];for(int j=0;j<3;j++)wt[j]=wv[j]-hn/Ia*n[j];now[8]=dot(wt,P1)+erate*ou[8];now[9]=dot(wt,P2)-thd+erate*ou[7];now[10]=ws_;double*old=i>=DB?hb+((i+1)%(DB+1))*11:hb;
   double e1=old[6],e2=old[7],el=hypot(e1,e2);if(co<0){double z=el>1e-9?1/el:1;e1*=z;e2*=z;}double sl=el>.35?.35/el:1,wd1=ga_*e2*sl,wd2=-ga_*e1*sl;
   double fr=B0/r0/r0*Lr*C0(f),ft=B0/r0/r0*Lr*ga*sin(f);V cmd;for(int j=0;j<3;j++)cmd[j]=fr*rn[j]/r0+ft*hh[j]-old[j]/tau/tau-2*old[3+j]/tau;
   double b[6];b[0]=dot(cmd,P1)/B;b[1]=dot(cmd,P2)/B;b[2]=dot(cmd,u)/B;double Lx=Lr>.05?Lr:.05;
   // rule 1 (from ../hold3/hold.c): the wanted push is a share of the light that is really there; corrections are divided by the mean light of this place, not by the light of the moment
   if(rule){V sh;for(int j=0;j<3;j++)sh[j]=C0(f)*rn[j]/r0+ga*sin(f)*hh[j]+(-old[j]/tau/tau-2*old[3+j]/tau)/(B*Lx);b[0]=Lu*dot(sh,P1);b[1]=Lu*dot(sh,P2);b[2]=Lu*dot(sh,u);}
   // moment wanted / (M R^2), axes P1,P2,u: turn the spin at the lap rate + correct, minus the pull of gravity on a tilted disc
   double gg=3*GM/(rr*rr*rr)*(Ia-It);double t1=Ia*old[10]*(thd+wd2)+It*kk_*(wd1-old[8])+gg*e2,t2=-Ia*old[10]*wd1+It*thdd+It*kk_*(wd2-old[9])-gg*e1,t3=Ia*ks_*(w0-old[10]);// (thd P2 + wd) x spin u ; gravity moment = gg (u x n) is taken off
   double FT=R/B;double t0_[3]={t1,t2,t3};if(Tc>0){t1+=J[0]/Tc;t2+=J[1]/Tc;t3+=J[2]/Tc;}if(trule){double q=Lm/Lx;t1=t0_[0]*q+(t1-t0_[0]);t2=t0_[1]*q+(t2-t0_[1]);t3=t0_[2]*q+(t3-t0_[2]);}b[3]=t1*FT;b[4]=t2*FT;b[5]=t3*FT; // J = moment that was missed in the dark, repaid within Tc
   if(!path){b[0]=b[1]=0;b[2]=0;}if(!turn)b[3]=b[4]=b[5]=0;double raw[6];memcpy(raw,b,48);if(rule&&path)for(int j=0;j<3;j++)raw[j]*=Lm/(Lu>1e-12?Lu:1);double lim=1.71*phi/.9;if(rule)lim*=Lu;{double q=sqrt(b[0]*b[0]+b[1]*b[1]+b[2]*b[2]);if(q>lim)for(int j=0;j<3;j++)b[j]*=lim/q;q=hypot(b[3],b[4]);if(q>.36)b[3]*=.36/q,b[4]*=.36/q;}
   // into the turning frame of the wheel
   double c6[6]={cp*b[0]+sp*b[1],-sp*b[0]+cp*b[1],b[2],cp*b[3]+sp*b[4],-sp*b[3]+cp*b[4],b[5]};
   double o_=heat?omin(k,f)+ocap:0;if(o_>1)o_=1;double hs=heat==1?1-o_:1,hc=heat==2?1-o_:1;
   // weights: push error and moment error in the same unit; wT > 1 makes the moment more important
   double F[6]={0},pp=0,mi=0,opn=0,lw=0;
   if(Lm>1e-9){double bs[6];for(int z=0;z<6;z++)bs[z]=c6[z]*(z>2?1:path?1:0);
    // the job that is behind gets the say: axis by its debt and error, path by its error
    double wa=wT*(1+adp*(sqrt(J[0]*J[0]+J[1]*J[1])/(.05*Ia*w0)+hypot(old[6],old[7])/.05)),wp=1+adp*sqrt(old[0]*old[0]+old[1]*old[1]+old[2]*old[2])/2000;if(wa>30)wa=30;if(wp>30)wp=30;for(int z=0;z<6;z++)WV[z]=WI/(z>2?wa*wa:wp*wp);double lw_[MS];for(int g_=0;g_<ns;g_++){lw_[g_]=luse[g_]*(1-FG[g_]);if(knows)for(int z=0;z<6;z++)bs[z]-=ws[g_]*luse[g_]*BS[g_][z]*(z>2?(turn?1:0):path?1:0);}mix(bs,lw_,hs,hc,yd);
    for(int g_=0;g_<ns;g_++){double w=ws[g_]*L[g_];if(w<=0)continue;lw+=w;pp+=w*BP[g_];for(int z=0;z<6;z++)F[z]+=w*gn[g_]*BS[g_][z];w*=1-FG[g_];if(w<=0)continue;if(luse[g_]<=0)for(int j=0;j<cnt[g_];j++)xs[g_][j]=j==0;for(int j=0;j<cnt[g_];j++)if(xs[g_][j]>0){double f_=hs*(kind[g_][j]==1&&ct_[g_][j]>hc?hc/ct_[g_][j]:1),q=w*xs[g_][j]*f_;pp+=q*pw[g_][j];if(kind[g_][j]==2)mi+=q;opn+=w*xs[g_][j]*(1-f_*ct_[g_][j]);for(int z=0;z<6;z++)F[z]+=q*gn[g_]*col[g_][j][z];}}}
   double T1=cp*F[3]-sp*F[4],T2=sp*F[3]+cp*F[4],F1=cp*F[0]-sp*F[1],F2=sp*F[0]+cp*F[1];
   if(Tc>0&&turn){double g_[3]={T1/FT,T2/FT,F[5]/FT},jm=.05*Ia*w0;for(int z=0;z<3;z++)J[z]+=dt*(t0_[z]-g_[z]);double q=sqrt(J[0]*J[0]+J[1]*J[1]+J[2]*J[2]);if(q>jm*jcap)for(int z=0;z<3;z++)J[z]*=jm*jcap/q;}
   sP+=pp;sL+=Lm;sM+=mi;sO+=opn;sNeed+=hypot(raw[3],raw[4]);
   double eF=sqrt(pow(F1-raw[0],2)+pow(F2-raw[1],2)+pow(F[2]-raw[2],2)),dF=sqrt(raw[0]*raw[0]+raw[1]*raw[1]+raw[2]*raw[2]),eT=hypot(T1-raw[3],T2-raw[4]),dT=hypot(raw[3],raw[4]);int bad[3];bad[0]=path&&eF>.1*dF+.01;bad[1]=turn&&eT>.1*dT+.002;bad[2]=bad[0]||bad[1];unF+=bad[0];unT+=bad[1];unA+=bad[2];for(int z=0;z<3;z++){if(bad[z]){if(++cur[z]>lon[z])lon[z]=cur[z];}else cur[z]=0;}
   {double*q=q5+(i%W5)*4;double nw[4]={raw[2],F[2],raw[3],T1};for(int z=0;z<4;z++){c5[z]+=nw[z]-q[z];q[z]=nw[z];}if(i>=W5&&i%8==0){double q1=1-c5[1]/c5[0],q2=1-c5[3]/c5[2];if(q1>w5F)w5F=q1;if(q2>w5T)w5T=q2;}}
   // ---- motion
   V acc;double g1=GM/(rr*rr*rr),g0=GM/(r0*r0*r0);for(int j=0;j<3;j++)acc[j]=-g1*r[j]+g0*rn[j]-fr*rn[j]/r0-ft*hh[j]+(path?B*(F[2]*u[j]+F1*P1[j]+F2*P2[j]):fr*rn[j]/r0+ft*hh[j]-d[j]/tau/tau-2*vd[j]/tau);
   for(int b=0;b<5;b++){double w=sqrt(GM/(P[b].a*AU))/(P[b].a*AU),E=solve(P[b].m+w*t,P[b].e),x=P[b].a*AU*(cos(E)-P[b].e),y=P[b].a*AU*sqrt(1-P[b].e*P[b].e)*sin(E);V o={x*cos(P[b].w)-y*sin(P[b].w),x*sin(P[b].w)+y*cos(P[b].w),0},z;for(int j=0;j<3;j++)z[j]=o[j]-r[j];double z3=pow(dot(z,z),-1.5),o3=pow(dot(o,o),-1.5);for(int j=0;j<3;j++)acc[j]+=P[b].g*(z[j]*z3-o[j]*o3);}
   if(turn){V gm;cr(u,n,gm);double q=3*GM/(rr*rr*rr)*(Ia-It)*co;for(int j=0;j<3;j++)H[j]+=dt*(q*gm[j]+(T1*P1[j]+T2*P2[j]+F[5]*u[j])/FT);double hl=sqrt(dot(H,H)),an=hl/It*dt,c1=cos(an),s1=sin(an);V hu,cx;for(int j=0;j<3;j++)hu[j]=H[j]/hl;cr(hu,n,cx);double dd=dot(hu,n);for(int j=0;j<3;j++)n[j]=n[j]*c1+cx[j]*s1+hu[j]*dd*(1-c1);dd=sqrt(dot(n,n));for(int j=0;j<3;j++)n[j]/=dd;phase+=(hn/Ia)*dt;}
   else{for(int j=0;j<3;j++){n[j]=u[j];H[j]=Ia*w0*u[j]+It*thd*P2[j];}phase+=w0*dt;}
   for(int j=0;j<3;j++){vd[j]+=acc[j]*dt;d[j]+=vd[j]*dt;}
   double rad=fabs(dot(d,rn)/r0),crs=fabs(dot(d,NN[k])),al=fabs(dot(d,hh)),of=acos(co>1?1:co<-1?-1:co)*180/M_PI;if(rad>mr)mr=rad;if(al>ma)ma=al;if(crs>mc)mc=crs;if(of>mo)mo=of;so+=of*of;if(ws_/w0<wmin)wmin=ws_/w0;if(ws_/w0>wmax)wmax=ws_/w0;
   if(tr&&i%(long)(86400*tr/dt)==0)printf("T %d %.1f f %.0f rad %.0f al %.0f cr %.0f off %.2f (%.2f %.2f) L %.2f open %.2f | want %.2f %.2f %.2f / %.3f %.3f %.3f got %.2f %.2f %.2f / %.3f %.3f %.3f P %.2f spin %.3f\n",k,i*dt/86400,f*57.3,rad,al,crs,of,dot(n,P1)*57.3,dot(n,P2)*57.3,Lm,o_,raw[0],raw[1],raw[2],raw[3],raw[4],raw[5],F1,F2,F[2],T1,T2,F[5],pp,ws_/w0);
   if(rad>1e6||al>1e6||of>90){gone=1;st=i+1;break;}}
  lost+=gone;double Z=st;double o[16]={mr,ma,mc,mo,sqrt(so/Z),unF/Z,unT/Z,unA/Z,lon[0]*dt/86400,lon[1]*dt/86400,sP/Z,sL/Z,sM/Z/(sL/Z*phi),sO/Z/(sL/Z*phi),w5F,w5T};for(int z=0;z<16;z++)res[z][s]=o[z];
  if(!wait){printf("ring %5d lap %.1f d plan off ellipse %7.0f km side %.2f | rad %6.0f along %6.0f across %5.0f km | axis max %5.1f rms %4.1f deg spin %.2f..%.2f | not met: push %.2f moment %.2f longest %.1f / %.1f d, missing over worst 5 d %.2f / %.2f | light %.3f power %.3f mirror %.2f open %.2f%s\n",k,Pd/86400,maxd,ga,mr,ma,mc,mo,o[4],wmin,wmax,o[5],o[6],o[8],o[9],w5F,w5T,o[11],o[10],o[12],o[13],gone?" GONE":"");fflush(stdout);}
  free(q5);free(hb);free(lb);}
 for(int z=0;z<16;z++)qsort(res[z],S,8,cmpd);double mn[16]={0};for(int z=0;z<16;z++)for(int s=0;s<S;s++)mn[z]+=res[z][s]/S;
 #define Q3(z) res[z][S/2],res[z][S*95/100],res[z][S-1]
 printf("SUM S %d gone %d | rad %.0f %.0f %.0f | along %.0f %.0f %.0f | across %.0f %.0f %.0f km | axis max %.1f %.1f %.1f rms %.1f deg | not met push %.2f moment %.2f any %.2f longest %.1f / %.1f d worst 5 d missing %.2f / %.2f | light %.3f power %.3f mirror %.2f open %.2f | newton %.1f\n",S,lost,Q3(0),Q3(1),Q3(2),Q3(3),mn[4],mn[5],mn[6],mn[7],res[8][S-1],res[9][S-1],res[14][S-1],res[15][S-1],mn[11],mn[10],mn[12],mn[13],(double)itn/(calls+1e-9));}
