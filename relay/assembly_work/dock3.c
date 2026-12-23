/* Relay: a soft panel meets its neighbour at two boom tips. 3D mass points and springs, SI. Panel of DESIGN.md: 13.7 t, strips with 0.3 N/m, booms EI 906,300.
 usage: dock3 key=value ...   v (m/s) dir (0 from above, 1 in the plane) k c (grab spring) stop (m, travel of the coil, then hard) dx1 dz1 dx2 dz2 dy1 dy2 (misfit m, taken out during ramp s)
 one (1: only the first corner grabs) roll (1: sheet still rolled up) sw (tips swing by m) ei (share of boom stiffness) fz fx (N, engine stuck on, on the middle) free (1: other side is one free panel) cap (N, the winch slips above this) T dt out */
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define G 17
#define NB 8
#define MN 700
#define MS 4000
static double x[MN][3],v[MN][3],f[MN][3],m[MN];static int n;
typedef struct{int a,b,kind;double L,k,c,pre,tr;}Sp;static Sp s[MS];static int ns;typedef struct{int a,b,c;}Be;static Be be[64];static int nb;
static double S=205,M=13700,Mh=3082,kg=1.351,Mt=8,EI=906300,Tl=.3,l=205./16*1.41421356237;static int tip[2][4],hub[2],st[3];
static void sp(int a,int b,int kind,double L,double k,double c,double pre,double tr){Sp q={a,b,kind,L,k,c,pre,tr};s[ns++]=q;}
static void panel(int id,double cx,int roll){st[id]=n;double Ms=M-Mh-4*(kg*145+Mt),d=S/(G-1);int h=n,g[G][G],q=G/2,bn[4][NB+1];hub[id]=h;
  for(int i=0;i<G;i++)for(int j=0;j<G;j++)g[i][j]=-1; x[n][0]=cx;x[n][1]=x[n][2]=0;m[n]=Mh+(roll?Ms:0);n++;g[q][q]=h;
  int sx[4]={1,1,-1,-1},sy[4]={1,-1,1,-1};
  for(int j=0;j<4;j++){bn[j][0]=h;for(int i=1;i<=NB;i++){x[n][0]=cx+sx[j]*i*d;x[n][1]=sy[j]*i*d;x[n][2]=0;m[n]=kg*l*(i==NB?.5:1)+(i==NB?Mt:0);bn[j][i]=n;g[q+sx[j]*i][q+sy[j]*i]=n;sp(bn[j][i-1],n,1,l,5e5,300,0,0);n++;}tip[id][j]=bn[j][NB];for(int i=1;i<NB;i++){Be e={bn[j][i-1],bn[j][i],bn[j][i+1]};be[nb++]=e;}}
  Be e1={bn[0][1],h,bn[3][1]},e2={bn[1][1],h,bn[2][1]};be[nb++]=e1;be[nb++]=e2;int o[5]={0,1,3,2,0};for(int j=0;j<4;j++)sp(bn[o[j]][1],bn[o[j+1]][1],0,2*d,3e4,60,0,0);
  if(roll)return; double W=0;
  for(int i=0;i<G;i++)for(int j=0;j<G;j++)W+=((i%(G-1))?1:.5)*((j%(G-1))?1:.5);
  for(int i=0;i<G;i++)for(int j=0;j<G;j++){double w=((i%(G-1))?1:.5)*((j%(G-1))?1:.5)/W*Ms;if(g[i][j]<0){x[n][0]=cx+(i-q)*d;x[n][1]=(j-q)*d;x[n][2]=0;g[i][j]=n++;}m[g[i][j]]+=w;}
  /* strips run round in squares; at the booms sits the end spring: +-50 mm of soft travel, then hard */
  double ns_=d/2.5;for(int r=1;r<=q;r++){double w=r<q?1:.5,T=Tl*d*w;for(int u=-r;u<r;u++){int A[4][2]={{g[q+r][q+u],g[q+r][q+u+1]},{g[q-r][q+u],g[q-r][q+u+1]},{g[q+u][q+r],g[q+u+1][q+r]},{g[q+u][q-r],g[q+u+1][q-r]}};int end=(u==-r||u==r-1);for(int z=0;z<4;z++)sp(A[z][0],A[z][1],end?3:2,d,end?15*ns_*w*(r==1?.5:1):3e4*w,end?.6:20,T,.05);}}
  /* loose cords between neighbour strips: slack 50 mm */ for(int i=0;i<G;i++)for(int j=0;j<G;j++){int a=abs(i-q),b=abs(j-q);if(a>b&&a<q)sp(g[i][j],g[i+(i>q?1:-1)][j],4,d+.05,200,10,0,0);if(b>a&&b<q)sp(g[i][j],g[i][j+(j>q?1:-1)],4,d+.05,200,10,0,0);}}
static double Mm,Nm,Tm,Em;
static void F(double al,int rec){memset(f,0,24*n);for(int i=0;i<ns;i++){Sp*q=s+i;double d[3],L2=0,vr=0;for(int k=0;k<3;k++){d[k]=x[q->b][k]-x[q->a][k];L2+=d[k]*d[k];}double L=sqrt(L2);for(int k=0;k<3;k++)vr+=(v[q->b][k]-v[q->a][k])*d[k]/L;double e=L-q->L,T=q->pre+q->k*e+q->c*vr;
    if(q->kind==3&&e>q->tr)T+=2e4*(e-q->tr); if(q->kind>=2&&T<0)T=0;if(q->kind==4&&e<0)T=0;
    if(rec){if(q->kind==1&&-T>Nm)Nm=-T;if(q->kind==3){if(fabs(e)>Em)Em=fabs(e);double w=q->pre>0?T/q->pre:0;if(w>Tm)Tm=w;}}
    for(int k=0;k<3;k++){double p=T*d[k]/L;f[q->a][k]+=p;f[q->b][k]-=p;}}
  double c=EI/(l*l*l),cd=c*.35;for(int i=0;i<nb;i++){Be*q=be+i;double B=0;for(int k=0;k<3;k++){double g=x[q->a][k]-2*x[q->b][k]+x[q->c][k],gd=v[q->a][k]-2*v[q->b][k]+v[q->c][k],p=c*g+cd*gd;f[q->a][k]-=p;f[q->b][k]+=2*p;f[q->c][k]-=p;B+=g*g;}B=sqrt(B)*EI/(l*l);if(rec&&B>Mm)Mm=B;}
  if(al>0)for(int i=0;i<n;i++)for(int k=0;k<3;k++)f[i][k]-=al*m[i]*v[i][k];}
static int C;static char**V;static double arg(const char*k,double d){size_t L=strlen(k);for(int i=1;i<C;i++)if(!strncmp(V[i],k,L)&&V[i][L]=='=')return atof(V[i]+L+1);return d;}
int main(int c,char**a){C=c;V=a;double vv=arg("v",.005),k=arg("k",20),cc=arg("c",20),stop=arg("stop",.1),T=arg("T",500),dt=arg("dt",.003),ramp=arg("ramp",600),fz=arg("fz",0),fx=arg("fx",0),sw=arg("sw",0),cap=arg("cap",0);int dir=arg("dir",1),one=arg("one",0),out=arg("out",0),fr=arg("free",0);EI*=arg("ei",1);
  double ms[2][3]={{arg("dx1",0),arg("dy1",0),arg("dz1",0)},{arg("dx2",0),arg("dy2",0),arg("dz2",0)}};panel(0,0,0);panel(1,S+.5,arg("roll",0));st[2]=n;
  for(double t=0;t<200;t+=dt){F(.15,0);for(int i=0;i<n;i++)for(int q=0;q<3;q++){v[i][q]+=dt*f[i][q]/m[i];x[i][q]+=dt*v[i][q];}}memset(v,0,sizeof v);F(0,1);double N0=Nm,M0=Mm;Mm=Nm=Tm=Em=0;
  int pa[2]={tip[0][0],tip[0][1]},pb[2]={tip[1][2],tip[1][3]};double of[2][3];for(int j=0;j<2;j++)for(int q=0;q<3;q++)of[j][q]=x[pb[j]][q]-x[pa[j]][q];
  for(int i=st[1];i<n;i++){v[i][dir?0:2]=-vv;if(sw>0){double r=hypot(x[i][0]-S-.5,x[i][1])/145;v[i][2]+=-2*M_PI*.00305*sw*r*r;}}
  double Fg=0,sk=0,td=0,hz=x[hub[1]][2],hx=x[hub[1]][0],mz=0,mx=0,g2=0,back=0;long N=T/dt;
  for(long it=0;it<N;it++){double t=it*dt;F(0,it%4==0);for(int j=0;j<2;j++){double g[3],L=0,e[3];double rr=ramp>0?fmin(1,t/ramp):1;for(int q=0;q<3;q++){e[q]=x[pb[j]][q]-x[pa[j]][q]-of[j][q]+ms[j][q]*rr;L+=e[q]*e[q];}L=sqrt(L)+1e-12;if(j&&one){if(L>g2)g2=L;continue;}double kk=k+(L>stop?2e5*(L-stop)/L:0),P=0;for(int q=0;q<3;q++){g[q]=kk*e[q]+cc*(v[pb[j]][q]-v[pa[j]][q]);P+=g[q]*g[q];}P=sqrt(P);if(cap>0&&P>cap){for(int q=0;q<3;q++)g[q]*=cap/P;P=cap;}if(P>Fg)Fg=P;if(L>sk)sk=L;for(int q=0;q<3;q++){f[pa[j]][q]+=g[q];f[pb[j]][q]-=g[q];}}
    f[hub[1]][2]+=fz;f[hub[1]][0]-=fx;
    for(int i=0;i<n;i++){if(!fr&&(i==pa[0]||i==pa[1])){v[i][0]=v[i][1]=v[i][2]=0;continue;}for(int q=0;q<3;q++){v[i][q]+=dt*f[i][q]/m[i];x[i][q]+=dt*v[i][q];}}
    for(int j=0;j<4;j++){double d=fabs(x[tip[1][j]][2]-x[hub[1]][2]);if(d>td)td=d;}double z=fabs(x[hub[1]][2]-hz),y=fabs(x[hub[1]][0]-hx);if(z>mz)mz=z;if(y>mx)mx=y;
    if(out&&it%(long)(20/dt)==0)printf("t %.0f hub x %.4f z %.3f vx %.4f tips z %.3f %.3f %.3f %.3f\n",t,x[hub[1]][0]-hx,x[hub[1]][2]-hz,v[hub[1]][0],x[tip[1][0]][2],x[tip[1][1]][2],x[tip[1][2]][2],x[tip[1][3]][2]);
    if(!(fabs(x[0][2])<1e4)){printf("nan\n");return 1;}}
  /* grab N, coil travel m, boom bend Nm, boom push N, strip pull x normal, strip end travel m, tip swing m, middle z m, middle x m, loose corner m, before: push, bend */
  printf("%.4g %.4g %.4g %.4g %.4g %.4g %.4g %.4g %.4g %.4g %.4g %.4g\n",Fg,sk,Mm,Nm,Tm,Em,td,mz,mx,g2,N0,M0);return 0;}
