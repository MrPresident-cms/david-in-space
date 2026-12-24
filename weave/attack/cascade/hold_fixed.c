// hold_fixed.c = thermo/hold3/hold.c with ONE repair and three switches (24 December 2026, armor/cascade).
// REPAIR: the old program measured the mean shade of a ring by dice at 49 fixed angles, 3.75 degrees apart. The shadow band of one other ring is often only 0.1 to 1 degree wide,
//   so a band that lay on a measuring angle counted for the whole step and the bands between were missed.
//   Now: exact sum without dice. At each place each other ring lets the share 1 - (chord of its wheels / distance of its wheels) through, the shares are multiplied (no two rings keep step),
//   averaged over 19 points of the wheel, 2 x NS places in each of 180 steps of 1 degree. old=1 brings back the old way. The same wheels and start times are used in both.
// SWITCHES: rside=1: dead strips also keep the planned sideways push (old: it stops). rest=-2: dead strips stay as they were at the moment of failure. nat=1: a plan without any sideways push: alpha is chosen ring by ring so that the oval closes by itself (the part of the push that goes with cos f is zero).
// One wheel at a time flies on its ring round the Sun, steered only by sunlight, in the real moving shade of all other wheels. Five planets pull.
// Repaired on 24 December 2026. The old program gave a free push in total darkness, and its flight plan had no reserve. With honest darkness the old plan LOST 24 of 300 wheels.
// Now: the strips are set to a share of the light that is really there, and the plan uses only cb = 65% of the push on average (at most 150% is possible), more far out (alpha < 0).
// foff=60 flen=10: steering dead for 10 days, the strips then rest at the planned push (rest=1: closed). heat=1 herr=.05: the real heat push is 5% stronger than the plan says. lim: how much of the light a recovery may use.
// rule=0 cb=1 alpha=.2 brings back the old plan with the repaired darkness. heat=1: push of the heat glow is in the plan, heat=2: it is a surprise.
// can a wheel stay on its path, steered only by sunlight? sample wheels in the real moving shade of all rings (all other wheels on their ideal paths), planets included. km, s
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define AU 1.495978707e8
#define GM 1.32712440018e11
static double arg(int c,char**v,const char*k,double d){int n=strlen(k);for(int i=1;i<c;i++)if(!strncmp(v[i],k,n)&&v[i][n]=='=')return atof(v[i]+n+1);return d;}
static unsigned long long s_=88172645463325252ULL;static double U(){s_^=s_<<13;s_^=s_>>7;s_^=s_<<17;return (s_>>11)/9007199254740992.0;}
typedef double V[3];static double dot(const double*a,const double*b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
static int K;static float *nx,*ny,*nz;static V*X,*Y,*NN;static double *e,*a,*M0,*n0,*beta;static long*N;
static double solve(double M,double e){M=remainder(M,2*M_PI);double E=M+e*sin(M);for(int i=0;i<5;i++)E-=(E-e*sin(E)-M)/(1-e*cos(E));return E;}
static void pos(int k,double M,double*r,double*v){double E=solve(M,e[k]),c=cos(E),s=sin(E),q=sqrt(1-e[k]*e[k]),x=a[k]*(c-e[k]),y=a[k]*q*s,Ed=n0[k]/(1-e[k]*c);for(int i=0;i<3;i++){r[i]=x*X[k][i]+y*Y[k][i];if(v)v[i]=(-a[k]*s*X[k][i]+a[k]*q*c*Y[k][i])*Ed;}}
static double RW,THR;static double cb=1;static double PX[19],PY[19];static double JIT=0;
static double lit(int me,long idx,const double*r,double t,double R,double thr){double rr=sqrt(dot(r,r)),d[3]={r[0]/rr,r[1]/rr,r[2]/rr};float dx=d[0],dy=d[1],dz=d[2],th=thr;static int L[4096];int m=0;static float h[20000];
 #pragma GCC ivdep
 for(int k=0;k<K;k++)h[k]=fabsf(nx[k]*dx+ny[k]*dy+nz[k]*dz);
 for(int k=0;k<K;k++)if(h[k]<th&&m<4096)L[m++]=k;
 double u[3]={-d[1],d[0],0},l=hypot(d[0],d[1]);if(l<1e-9){u[0]=1;u[1]=0;l=1;}u[0]/=l;u[1]/=l;double w[3]={d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]};unsigned dark=0,full=(1u<<19)-1;double al=R/rr;
 for(int i=0;i<m&&dark!=full;i++){int k=L[i];double x=dot(X[k],d),y=dot(Y[k],d),f=atan2(y,x),rb=a[k]*(1-e[k]*e[k])/(1+e[k]*cos(f));if(rb>=rr)continue;if(k==me)continue;double E=2*atan(sqrt((1-e[k])/(1+e[k]))*tan(f/2)),q=((E-e[k]*sin(E))-M0[k]-n0[k]*t)/(2*M_PI)*N[k],j=floor(q);
  for(int g=-1;g<3;g++){V p;pos(k,M0[k]+n0[k]*t+(j+g)/N[k]*2*M_PI,p,0);if(JIT>0){long w_=((long)(j+g)%N[k]+N[k])%N[k];double q_=k*12.9898+w_*78.233;for(int z_=0;z_<3;z_++)p[z_]+=JIT*sin(q_*(z_+1)+t/86400/(3+z_));}double pr=sqrt(dot(p,p)),z=dot(p,d);if(z<=0)continue;double A=dot(p,u)/z,B=dot(p,w)/z,ar=R/pr;if(A*A+B*B>(al+ar)*(al+ar))continue;for(int c=0;c<19;c++)if(!(dark>>c&1)){double q1=PX[c]*al-A,q2=PY[c]*al-B;if(q1*q1+q2*q2<ar*ar)dark|=1u<<c;}}}
 return (19-__builtin_popcount(dark))/19.;}
static double meanlit(int me,const double*r){double rr=sqrt(dot(r,r)),d[3]={r[0]/rr,r[1]/rr,r[2]/rr},T[19];for(int c=0;c<19;c++)T[c]=1;double l=hypot(d[0],d[1]),u[3]={-d[1]/l,d[0]/l,0},w[3]={d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]},al=RW/rr;static float h[20000];float dx=d[0],dy=d[1],dz=d[2];
 #pragma GCC ivdep
 for(int k=0;k<K;k++)h[k]=fabsf(nx[k]*dx+ny[k]*dy+nz[k]*dz);
 for(int k=0;k<K;k++){if(h[k]>THR||k==me)continue;double x=dot(X[k],d),y=dot(Y[k],d),f=atan2(y,x),rb=a[k]*(1-e[k]*e[k])/(1+e[k]*cos(f));if(rb>=rr)continue;double ar=RW/rb,step=2*M_PI/N[k]*sqrt(1-e[k]*e[k])*(a[k]/rb)*(a[k]/rb),h0=dot(NN[k],d),hu=dot(NN[k],u),hw=dot(NN[k],w);
  for(int c=0;c<19;c++){double q=h0+al*(PX[c]*hu+PY[c]*hw),z=ar*ar-q*q;if(z>0){z=2*sqrt(z)/step;T[c]*=z<1?1-z:0;}}}
 double m=0;for(int c=0;c<19;c++)m+=T[c]/19;return m;}
int main(int c,char**v){K=arg(c,v,"K",10000);double T=arg(c,v,"T",84)*M_PI/180,D=arg(c,v,"D",50000),p=arg(c,v,"p",.565)*AU,em=arg(c,v,"em",.18),fill=arg(c,v,"fill",.8),sig=arg(c,v,"sig",.1),laps=arg(c,v,"laps",3),dt=arg(c,v,"dt",1800),tau=arg(c,v,"tau",2)*86400,cmin=arg(c,v,"cmin",.5),cmax=arg(c,v,"cmax",1.6),ct=arg(c,v,"ct",.3),late=arg(c,v,"late",0)*86400;JIT=arg(c,v,"jit",0);int S=arg(c,v,"S",300),steer=arg(c,v,"steer",1),part=arg(c,v,"part",0),tr=arg(c,v,"trace",0);int rule=arg(c,v,"rule",1);double lim=arg(c,v,"lim",.5),rest=arg(c,v,"rest",-1),herr=arg(c,v,"herr",0);cb=arg(c,v,"cb",.65);double zeta=arg(c,v,"zeta",1);double foff=arg(c,v,"foff",-1)*86400,flen=arg(c,v,"flen",0)*86400;
 nx=malloc(K*4);ny=malloc(K*4);nz=malloc(K*4);X=malloc(K*24);Y=malloc(K*24);NN=malloc(K*24);e=malloc(K*8);a=malloc(K*8);M0=malloc(K*8);n0=malloc(K*8);beta=malloc(K*8);N=malloc(K*8);double G=M_PI*(3-sqrt(5)),R=D/2,A0=4.54e-6/sig*1e-3; // km/s2 at 1 au, absorbing
 static const double LT[10]={.35,.37,.39,.42,.44,.48,.51,.55,.59,.64};double lt=arg(c,v,"light",-1);
 for(int k=0;k<K;k++){double q=sin(T)*sqrt((k+.5)/K),t=asin(q),b=fmod(k*G,2*M_PI);e[k]=em*sin(t/2)/sin(T/2);NN[k][0]=nx[k]=q*cos(b);NN[k][1]=ny[k]=q*sin(b);NN[k][2]=nz[k]=cos(t);NN[k][0]=q*cos(b);NN[k][1]=q*sin(b);NN[k][2]=cos(t);double*n=NN[k];nx[k]=n[0];ny[k]=n[1];nz[k]=n[2];X[k][0]=-sin(b);X[k][1]=cos(b);X[k][2]=0;Y[k][0]=n[1]*X[k][2]-n[2]*X[k][1];Y[k][1]=n[2]*X[k][0]-n[0]*X[k][2];Y[k][2]=n[0]*X[k][1]-n[1]*X[k][0];
  a[k]=p/(1-e[k]*e[k]);N[k]=floor(2*M_PI*a[k]*sqrt(1-e[k]*e[k])*sqrt((1-e[k])/(1+e[k]))/D*fill);M0[k]=2*M_PI*U();double z=(k+.5)/K*10-.5;int i=z<0?0:z>8?8:(int)z;double f=z-i,L=LT[i]*(1-f)+LT[i+1]*f;if(lt>0)L=lt;beta[k]=L*A0*AU*AU/GM;n0[k]=sqrt(GM*(1-beta[k])/a[k])/a[k];}
 int q=0;PX[q]=PY[q]=0;q++;for(int i=0;i<6;i++,q++){PX[q]=.5*cos(i*M_PI/3);PY[q]=.5*sin(i*M_PI/3);}for(int i=0;i<12;i++,q++){PX[q]=.84*cos((i+.5)*M_PI/6);PY[q]=.84*sin((i+.5)*M_PI/6);}
 // planets: circular except Mercury; gm, a, e, start
 struct{double g,a,e,w,m;}P[5]={{22032,.3871,.2056,1.35,1.1},{324859,.7233,.0068,2.3,.4},{403503,1,.0167,1.8,2.2},{42828,1.5237,.0934,5.86,4},{126686534,5.2028,.0484,.26,.6}};
 double thr=R*2.2/(p/(1+em));RW=R;THR=thr;int old=arg(c,v,"old",0),nat=arg(c,v,"nat",0),rside=arg(c,v,"rside",0),NS=arg(c,v,"NS",6);double cdead=1,eR=0,eA=0;for(int i=0;i<part*S;i++)U();
 double wr=0,wa=0,wc=0,sumL=0,sat=0;long cnt=0;double *mr=malloc(S*8),*ma=malloc(S*8),*mc=malloc(S*8),*sp=malloc(S*8),*w20=malloc(S*8);int lost=0;double worstV=0;


 if(arg(c,v,"dumpring",-1)>=0){int k=arg(c,v,"dumpring",0);double sts=arg(c,v,"sts",200),t0=arg(c,v,"t0",1e8);FILE*o=fopen("shadows.bin","wb");double per=2*M_PI/n0[k];long n_=laps*per/sts;double mean=0;t0+=remainder(-(M0[k]+n0[k]*t0),2*M_PI)/n0[k];for(long i=0;i<=n_;i++){double t=t0+i*sts;V r;pos(k,M0[k]+n0[k]*t,r,0);double rr=sqrt(dot(r,r)),d[3]={r[0]/rr,r[1]/rr,r[2]/rr};double y[3]={NN[k][1]*d[2]-NN[k][2]*d[1],NN[k][2]*d[0]-NN[k][0]*d[2],NN[k][0]*d[1]-NN[k][1]*d[0]};float out[3*24];int m=0;
   for(int q=0;q<K;q++){if(q==k||fabs(nx[q]*d[0]+ny[q]*d[1]+nz[q]*d[2])>thr*1.15)continue;double x=dot(X[q],d),yy=dot(Y[q],d),f=atan2(yy,x),rb=a[q]*(1-e[q]*e[q])/(1+e[q]*cos(f));if(rb>=rr)continue;double E=2*atan(sqrt((1-e[q])/(1+e[q]))*tan(f/2)),w=((E-e[q]*sin(E))-M0[q]-n0[q]*t)/(2*M_PI)*N[q],j=floor(w);for(int g=-1;g<3;g++){V p;pos(q,M0[q]+n0[q]*t+(j+g)/N[q]*2*M_PI,p,0);double pr=sqrt(dot(p,p)),z=dot(p,d);if(z<=0)continue;double A=dot(p,y)/z*rr,B=dot(p,NN[k])/z*rr,Rb=R*rr/pr;if(hypot(A,B)>R*1.1+Rb||m>=24)continue;out[3*m]=A;out[3*m+1]=B;out[3*m+2]=Rb;m++;}}
   int mm=m;fwrite(&mm,4,1,o);fwrite(out,4,3*m,o);}fclose(o);printf("ring %d e %.4f a %.6f au lap %.3f days steps %ld dt %.0f\n",k,e[k],a[k]/AU,per/86400,n_,sts);return 0;}
 double eta=arg(c,v,"eta",.75),al0=arg(c,v,"alpha",-.3),*dev=malloc(S*8),*gam=malloc(S*8),*pw=malloc(S*8),*off=malloc(S*8);int heat=arg(c,v,"heat",0);static double HT[10][8];if(heat){FILE*q=fopen("heat_push.txt","r");if(!q)return 1;for(int i=0;i<80;i++)if(fscanf(q,"%lf",&HT[i/8][i%8])!=1)return 1;fclose(q);}int NB=old?48:180,Q=arg(c,v,"Q",600),TB=7200;double*tx=malloc(TB*8+8),*ty=malloc(TB*8+8);FILE*prof=fopen("profile.txt",part?"a":"w");int nofix=arg(c,v,"nofix",0);
 for(int s=0;s<S;s++){int k=(int)((s+U())/S*K);if(k>=K)k=K-1;double B0=A0*AU*AU,Lb[200]={0};
  // 1. mean light along this ring
  if(!old){for(int q=0;q<49*Q;q++)U();for(int b=0;b<=NB;b++){double sm=0;for(int q=0;q<2*NS;q++){double f=M_PI*(b+((q/2)+.5)/NS-.5)/NB,ff=q&1?-f:f,rn=a[k]*(1-e[k]*e[k])/(1+e[k]*cos(ff));V r;for(int j=0;j<3;j++)r[j]=rn*(cos(ff)*X[k][j]+sin(ff)*Y[k][j]);sm+=meanlit(k,r);}Lb[b]=sm/2/NS;}}
  else for(int b=0;b<=NB;b++){double f=M_PI*b/NB,sm=0;for(int q=0;q<Q;q++){double ff=q&1?-f:f,rn=a[k]*(1-e[k]*e[k])/(1+e[k]*cos(ff));V r;for(int j=0;j<3;j++)r[j]=rn*(cos(ff)*X[k][j]+sin(ff)*Y[k][j]);sm+=lit(k,0,r,U()*4e8,R,thr);}Lb[b]=sm/Q;}
  double Ls[200];for(int g=0;g<3;g++){for(int b=0;b<=NB;b++)Ls[b]=(Lb[abs(b-1)]+2*Lb[b]+Lb[b+1>NB?NB-1:b+1])/4;memcpy(Lb,Ls,sizeof Ls);}
  #define LF(f) ({double z=acos(cos(f))/M_PI*NB;int i=z;if(i>=NB)i=NB-1;Lb[i]+(Lb[i+1]-Lb[i])*(z-i);})
  #define C0(f) (cb*(1-al0*cos(f)))
  double Hb[200];{double z=(k+.5)/K*10-.5;int i=z<0?0:z>8?8:(int)z;double w=z-i;w=w<0?0:w>1?1:w;for(int b=0;b<=NB;b++){double f=M_PI*b/NB,E=2*atan2(sqrt(1-e[k])*sin(f/2),sqrt(1+e[k])*cos(f/2)),M=(E-e[k]*sin(E))/M_PI*8-.5;int j=M<0?0:M>6?6:(int)M;double y=M-j;y=y<0?0:y>1?1:y;Hb[b]=(HT[i][j]*(1-y)+HT[i][j+1]*y)*(1-w)+(HT[i+1][j]*(1-y)+HT[i+1][j+1]*y)*w;}}
  #define HF(f) ({double z=acos(cos(f))/M_PI*NB;int i=z;if(i>=NB)i=NB-1;Hb[i]+(Hb[i+1]-Hb[i])*(z-i);})
  #define HP(f) (heat==1?HF(f):0)
  if(nat){double c1=0,c2=0;for(int q=0;q<720;q++){double f=(q+.5)*M_PI/720,L=LF(f);c1+=(L*cb+HP(f))*cos(f);c2+=L*cb*cos(f)*cos(f);}al0=c1/c2;static double am=0;if(fabs(al0)>am){am=fabs(al0);fprintf(stderr,"nat: share of the push that follows cos f, up to %.2f\n",am);}}
  // 2. the changed oval: same nearest and farthest distance, closes on itself. unknown: start speed, sideways push gamma
  double rp=a[k]*(1-e[k]),ra=a[k]*(1+e[k]),v0=sqrt(GM*(1-.5*A0*AU*AU/GM)*rp*(1+e[k]))/rp,ga=0,Pd=0;int good=0;
  double F0=0,F1=0;for(int it=0;it<14;it++){double F[3][2];for(int q=0;q<3;q++){double vt=v0*(q==1?1+1e-6:1),g=ga+(q==2?1e-4:0),r=rp,th=0,vr=0,t=0,h=400;double w=vt/r,L=r*vt;
     // integrate in angle with RK4 on (r,vr,L,t)
     int M=1440;double dth=M_PI/M;double yv[4]={r,vr,L,0};for(int n=0;n<M;n++){double k1[4],k2[4],k3[4],k4[4],y2[4];
      #define DER(y,ang,o) {double w_=y[2]/(y[0]*y[0]),l_=LF(ang),i2=1/(y[0]*y[0]);o[0]=y[1]/w_;o[1]=(y[2]*y[2]*i2/y[0]-GM*i2+B0*i2*(l_*C0(ang)+HP(ang)))/w_;o[2]=y[0]*B0*i2*l_*g*sin(ang)/w_;o[3]=1/w_;}
      DER(yv,th,k1);for(int z=0;z<4;z++)y2[z]=yv[z]+k1[z]*dth/2;DER(y2,th+dth/2,k2);for(int z=0;z<4;z++)y2[z]=yv[z]+k2[z]*dth/2;DER(y2,th+dth/2,k3);for(int z=0;z<4;z++)y2[z]=yv[z]+k3[z]*dth;DER(y2,th+dth,k4);for(int z=0;z<4;z++)yv[z]+=dth/6*(k1[z]+2*k2[z]+2*k3[z]+k4[z]);th+=dth;}
     F[q][0]=yv[1];F[q][1]=(yv[0]-ra);if(!q)Pd=2*yv[3];(void)h;(void)w;(void)t;(void)vr;}
    F0=F[0][0];F1=F[0][1];if(fabs(F1)<5&&(nat||fabs(F0)<1e-6)){good=1;break;}double a11=(F[1][0]-F0)/1e-6,a12=(F[2][0]-F0)/1e-4,a21=(F[1][1]-F1)/1e-6,a22=(F[2][1]-F1)/1e-4,D_=a11*a22-a12*a21;double x=(F0*a22-F1*a12)/D_,y=(a11*F1-a21*F0)/D_;if(nat){x=F1/a21;y=0;}if(x>.02)x=.02;if(x<-.02)x=-.02;if(y>.3)y=.3;if(y<-.3)y=-.3;v0*=1-x;ga-=y;}
  // table of the path in equal time steps, by leapfrog with small steps
  double x=rp,y=0,vx=0,vy=v0;int sub=4;double h=Pd/TB/sub;dev[s]=0;double maxd=0;for(int n=0;n<=TB;n++){tx[n]=x;ty[n]=y;double r=hypot(x,y),f=atan2(y,x),rk=a[k]*(1-e[k]*e[k])/(1+e[k]*cos(f));if(fabs(r-rk)>fabs(maxd))maxd=r-rk;for(int z=0;z<sub;z++){x+=vx*h/2;y+=vy*h/2;double r2=x*x+y*y,rr=sqrt(r2),ff=atan2(y,x),L=LF(ff),ar=(-GM+B0*(L*C0(ff)+HP(ff)))/r2,at=B0/r2*L*ga*sin(ff);vx+=h*(ar*x-at*y)/rr;vy+=h*(ar*y+at*x)/rr;x+=vx*h/2;y+=vy*h/2;}}
  dev[s]=maxd;gam[s]=ga;if(arg(c,v,"shape",0)>0){static FILE*sh=0;if(!sh)sh=fopen("shape.txt","w");fprintf(sh,"%d %d",k,good);int m=0;for(int b=0;b<=36;b++){double fw=M_PI*b/36;while(m<TB/2&&atan2(ty[m],tx[m])<fw-1e-9&&!(b==36))m++;if(b==36)m=TB/2;double r=hypot(tx[m],ty[m]),ff=atan2(ty[m],tx[m]);fprintf(sh," %.0f",r-a[k]*(1-e[k]*e[k])/(1+e[k]*cos(ff)));}fprintf(sh," %.6e\n",Pd);fflush(sh);mr[s]=ma[s]=mc[s]=sp[s]=pw[s]=0;w20[s]=1;continue;}fprintf(prof,"%d %.4f good %d gamma %.3f dev %.0f close %.0f | light",k,e[k],good,ga,maxd,hypot(tx[TB]-tx[0],ty[TB]-ty[0]));for(int b=0;b<=NB;b+=NB/8)fprintf(prof," %.2f",Lb[b]);fprintf(prof,"\n");
  // 3. fly it
  double t0=U()*4e8,ph=U();V d={0,0,0},vd={0,0,0};long st=laps*Pd/dt;mr[s]=ma[s]=mc[s]=sp[s]=0;w20[s]=1;double run=0,ps=0;int W=20*86400/dt;double*hist=calloc(W,8),hs=0;
  for(long i=0;i<st;i++){double t=t0+i*dt,u_=ph+i*dt/Pd;u_=(u_-floor(u_))*TB;int m=u_;double g=u_-m;if(m>=TB)m=TB-1,g=1;double px=tx[m]+(tx[m+1]-tx[m])*g,py=ty[m]+(ty[m+1]-ty[m])*g,r0=hypot(px,py),f=atan2(py,px),Lr=LF(f);V rn,r,hh;for(int j=0;j<3;j++){rn[j]=px*X[k][j]+py*Y[k][j];r[j]=rn[j]+d[j];hh[j]=(-py*X[k][j]+px*Y[k][j])/r0;}
   double rr=sqrt(dot(r,r)),L=lit(k,0,r,t,R,thr);sumL+=L;cnt++;V u={r[0]/rr,r[1]/rr,r[2]/rr};double A=B0/rr/rr*L,cr=1;V cx={0,0,0},cmd;double fr=B0/r0/r0*Lr*C0(f),ft=B0/r0/r0*Lr*ga*sin(f);for(int j=0;j<3;j++)cmd[j]=fr*rn[j]/r0+ft*hh[j]-d[j]/tau/tau-2*vd[j]/tau;
   if(steer&&A>0){V sh;if(rule){double Af=B0/rr/rr*(Lr>.05?Lr:.05),ks=lim*Af/(sqrt(dot(d,d))/tau/tau+1e-30);if(ks>1)ks=1;for(int j=0;j<3;j++)sh[j]=C0(f)*rn[j]/r0+ga*sin(f)*hh[j]+(-ks*d[j]/tau/tau-2*zeta*vd[j]/tau)/Af;}else for(int j=0;j<3;j++)sh[j]=cmd[j]/A;double q=dot(sh,u);cr=q;V tv;for(int j=0;j<3;j++)tv[j]=sh[j]-q*u[j];double tm=sqrt(dot(tv,tv)),wx=cr,wy=tm;
    // real slats: push along the slat normal, at most 2*eta*cos^2 of its angle, less by letting light pass; the rest of the film (1-eta) absorbs or is edge on
    double m0=hypot(cr,tm);if(cr<=0||m0>2*eta*cr*cr/(m0*m0)){sat++;double bd=1e300;for(int z=0;z<=60;z++){double th=z*1.2*M_PI/180,mm=2*eta*cos(th)*cos(th),bx=cos(th),by=sin(th),pr=cr*bx+tm*by;pr=pr<0?0:pr>mm?mm:pr;double dd=pow(pr*bx-cr,2)+pow(pr*by-tm,2);if(dd<bd){bd=dd;wx=pr*bx;wy=pr*by;}}}
    cr=wx;for(int j=0;j<3;j++)cx[j]=tm>0?tv[j]*wy/tm:0;if(foff>=0&&i*dt>foff&&i*dt<foff+flen){cr=rest<-1.5?cdead:rest<0?C0(f):rest;for(int j=0;j<3;j++)cx[j]=rside?ga*sin(f)*hh[j]:0;}else if(i*dt<=foff)cdead=C0(f);
    double lo=0,hi=1;for(int z=0;z<12;z++){double al=(lo+hi)/2,x=cr-al,y=wy,m=hypot(x,y);int okk=m<1e-6||(x>0&&m<=(1-al)*2*x*x/(m*m));if(okk)lo=al;else hi=al;}ps+=L*lo;}
   V ac;double g1=GM/(rr*rr*rr),g0=GM/(r0*r0*r0);for(int j=0;j<3;j++)ac[j]=-g1*r[j]+g0*rn[j]-fr*rn[j]/r0-ft*hh[j]+A*(cr*u[j]+cx[j])+(heat==2?B0/rr/rr*HF(f)*u[j]:heat?herr*B0/rr/rr*HF(f)*u[j]:0);
   for(int b=0;b<5;b++){double w=sqrt(GM/(P[b].a*AU))/(P[b].a*AU),E=solve(P[b].m+w*t,P[b].e),x=P[b].a*AU*(cos(E)-P[b].e),y=P[b].a*AU*sqrt(1-P[b].e*P[b].e)*sin(E);V o={x*cos(P[b].w)-y*sin(P[b].w),x*sin(P[b].w)+y*cos(P[b].w),0},z;for(int j=0;j<3;j++)z[j]=o[j]-r[j];double z3=pow(dot(z,z),-1.5),o3=pow(dot(o,o),-1.5);for(int j=0;j<3;j++)ac[j]+=P[b].g*(z[j]*z3-o[j]*o3);}
   for(int j=0;j<3;j++){vd[j]+=ac[j]*dt;d[j]+=vd[j]*dt;}
   if(L<.1){run+=dt;if(run>sp[s])sp[s]=run;}else run=0;hs+=L-hist[i%W];hist[i%W]=L;if(i>=W&&hs/W<w20[s])w20[s]=hs/W;
   double rad=dot(d,rn)/r0,crs=dot(d,NN[k]),al=dot(d,hh);if(foff>=0&&i*dt<foff+flen){if(fabs(rad)>eR)eR=fabs(rad);if(fabs(al)>eA)eA=fabs(al);}if(fabs(rad)>mr[s])mr[s]=fabs(rad);if(fabs(al)>ma[s])ma[s]=fabs(al);if(fabs(crs)>mc[s])mc[s]=fabs(crs);
   if(tr&&i%(long)(86400*tr/dt)==0)printf("T %d %.1f f %.0f rad %.0f al %.0f cr %.0f L %.2f Lr %.2f c %.2f\n",k,i*dt/86400,f*57.3,rad,al,crs,L,Lr,cr);if(fabs(rad)>3e7){lost++;break;}}
  pw[s]=ps/st;free(hist);fprintf(prof,"   ring %d stays within radial %.0f along %.0f across %.0f, power light %.2f\n",k,mr[s],ma[s],mc[s],pw[s]);}
 fclose(prof);{double z=0,q=0,g=0;for(int s=0;s<S;s++){z+=pw[s]/S;if(fabs(dev[s])>q)q=fabs(dev[s]);if(fabs(gam[s])>g)g=fabs(gam[s]);}printf("changed oval differs by up to %.0f km, side push used by plan %.2f, light left for power %.2f of full\n",q,g,z);}
 #define SRT(q) for(int i=1;i<S;i++){double x=q[i];int j=i;while(j&&q[j-1]>x){q[j]=q[j-1];j--;}q[j]=x;}
 SRT(mr)SRT(ma)SRT(mc)SRT(sp)SRT(w20) 
 printf("steer %d S %d laps %.1f tau %.0fd c %.2f-%.2f side %.2f | mean light %.2f sat %.3f | radial median %.0f 95%% %.0f max %.0f km | along %.0f %.0f %.0f | across %.0f %.0f %.0f | longest dark (<10%% lit) %.1f %.1f %.1f d | darkest 20 days: median %.2f, 5%% %.2f, min %.2f | gone %d\n",steer,S,laps,tau/86400,cmin,cmax,ct,sumL/cnt,sat/cnt,mr[S/2],mr[S*95/100],mr[S-1],ma[S/2],ma[S*95/100],ma[S-1],mc[S/2],mc[S*95/100],mc[S-1],sp[S/2]/86400,sp[S*95/100]/86400,sp[S-1]/86400,w20[S/2],w20[S/20],w20[0],lost);if(foff>=0)printf("up to the end of the dead time only: radial %.0f along %.0f km\n",eR,eA);}
