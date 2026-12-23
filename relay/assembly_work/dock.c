/* Two soft panels touch at two boom tips. 3D mass points and springs. SI units.
 usage: dock v dir(0 normal,1 in the plane) miss1x miss1y miss1z miss2x miss2y miss2z k c cap Et T dt filmout(1/0) preswing(m) Aheavy
 miss = place error of the tip pair 1 / 2 when the latch grabs. cap = most force the grab gear passes on (N, 0 = no limit) */
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define G 17
#define NB 8
#define MAXN 700
#define MAXS 3000
static double x[MAXN][3],v[MAXN][3],f[MAXN][3],m[MAXN]; static int n=0;
typedef struct{int a,b;double L,k,c,pre;int ten,kind;}Sp; static Sp s[MAXS]; static int ns=0;
typedef struct{int a,b,c;double l;}Be; static Be be[64]; static int nb=0; static const double EI=1.018e6;
static double S=205,Mtot=11000,Mhub=2400,kgm=1.175,Mtip=5,mu_f; static int tipid[2][4],hub[2]; static int nstart[3];
static void spr(int a,int b,double L,double k,double c,double pre,int ten,int kind){Sp q={a,b,L,k,c,pre,ten,kind};s[ns++]=q;}
static void panel(int id,double cx,double Et,int filmout,double massf){ nstart[id]=n; double Lb=145,mfilm=Mtot-Mhub-4*(kgm*Lb+Mtip); int h=n; hub[id]=h; x[n][0]=cx;x[n][1]=0;x[n][2]=0;m[n]=Mhub+(filmout?0:mfilm);n++;
  double sx[4]={1,1,-1,-1},sy[4]={1,-1,1,-1}; int bn[4][NB]; double l=Lb/NB; for(int j=0;j<4;j++)for(int i=0;i<NB;i++){ double r=l*(i+1)/sqrt(2); x[n][0]=cx+sx[j]*r;x[n][1]=sy[j]*r;x[n][2]=0; m[n]=kgm*l*(i==NB-1?.5:1)+(i==NB-1?Mtip:0); bn[j][i]=n; spr(i?bn[j][i-1]:h,n,l,2e5,60,0,0,1); n++; }
  for(int j=0;j<4;j++){tipid[id][j]=bn[j][NB-1]; for(int i=0;i<NB-1;i++){Be q={i?bn[j][i-1]:h,bn[j][i],bn[j][i+1],l};be[nb++]=q;}} Be q1={bn[0][0],h,bn[3][0],l},q2={bn[1][0],h,bn[2][0],l};be[nb++]=q1;be[nb++]=q2;
  /* keeps the two crossing booms at a right angle */ int o[5]={0,1,3,2,0}; for(int j=0;j<4;j++) spr(bn[o[j]][0],bn[o[j+1]][0],l*sqrt(2),3e4,60,0,0,0);
  if(!filmout) return; double Sf=S-1.4,d=Sf/(G-1); int g[G][G]; double Wsum=0; for(int i=0;i<G;i++)for(int j=0;j<G;j++) Wsum+=((i==0||i==G-1)?.5:1)*((j==0||j==G-1)?.5:1);
  for(int i=0;i<G;i++)for(int j=0;j<G;j++){ double w=((i==0||i==G-1)?.5:1)*((j==0||j==G-1)?.5:1)/Wsum*mfilm; if(i==G/2&&j==G/2){g[i][j]=h;m[h]+=w;continue;} x[n][0]=cx-Sf/2+i*d;x[n][1]=-Sf/2+j*d;x[n][2]=0;m[n]=w;g[i][j]=n;n++; }
  for(int i=0;i<G;i++)for(int j=0;j<G;j++){ double e=(j==0||j==G-1)?.5:1,e2=(i==0||i==G-1)?.5:1; if(i<G-1)spr(g[i][j],g[i+1][j],d,Et*e*.7,20,0,1,2); if(j<G-1)spr(g[i][j],g[i][j+1],d,Et*e2*.7,20,0,1,2); if(i<G-1&&j<G-1){spr(g[i][j],g[i+1][j+1],d*sqrt(2),Et*.35,10,0,1,2);spr(g[i+1][j],g[i][j+1],d*sqrt(2),Et*.35,10,0,1,2);} }
  /* corner ropes: 35 N, soft spring of 50 N/m */ int cg[4]={g[G-1][G-1],g[G-1][0],g[0][G-1],g[0][0]}; for(int j=0;j<4;j++) spr(tipid[id][j],cg[j],0,50,5,35,3,3); }
static double Mmax,Nmax,Tmax,Rmax; 
static void forces(double al,int rec){ memset(f,0,sizeof(double)*3*n); for(int i=0;i<ns;i++){Sp*q=s+i; double d[3],L2=0,vr=0; for(int k=0;k<3;k++){d[k]=x[q->b][k]-x[q->a][k];L2+=d[k]*d[k];} double L=sqrt(L2)+1e-12; for(int k=0;k<3;k++)vr+=(v[q->b][k]-v[q->a][k])*d[k]/L; double T;
    if(q->ten==3) T=L>.0?q->pre+q->k*(L-1.0)+q->c*vr:0; else T=q->pre+q->k*(L-q->L)+q->c*vr; if(q->ten&&T<0)T=0; if(q->ten==1&&L<q->L)T=0;
    if(rec){ if(q->kind==1&&-T>Nmax)Nmax=-T; if(q->kind==2){double w=T/(S/(G-1)*.7); if(w>Tmax)Tmax=w;} if(q->kind==3&&T>Rmax)Rmax=T; }
    for(int k=0;k<3;k++){double F=T*d[k]/L;f[q->a][k]+=F;f[q->b][k]-=F;} }
  for(int i=0;i<nb;i++){Be*q=be+i; double M=0,c=EI/(q->l*q->l*q->l); double cd=c*.35; /* about 1% of critical at the first swing */ for(int k=0;k<3;k++){double g=x[q->a][k]-2*x[q->b][k]+x[q->c][k],gd=v[q->a][k]-2*v[q->b][k]+v[q->c][k];double F=c*g+cd*gd; f[q->a][k]-=F;f[q->b][k]+=2*F;f[q->c][k]-=F;M+=g*g;} M=sqrt(M)*EI/(q->l*q->l); if(rec&&M>Mmax)Mmax=M; }
  if(al>0)for(int i=0;i<n;i++)for(int k=0;k<3;k++)f[i][k]-=al*m[i]*v[i][k]; }
int main(int c,char**a){ double A[24]={0};for(int i=1;i<c&&i<24;i++)A[i-1]=atof(a[i]); double V=A[0];int dir=(int)A[1];double*ms=A+2,k=A[8],cc=A[9],cap=A[10],Et=A[11],T=A[12],dt=A[13];int fo=(int)A[14];double pre=A[15];int fixA=(int)A[16]; int out=(int)A[17]; double ramp=A[18];
  panel(0,0,Et,1,1); panel(1,S+.0,Et,fo,1); nstart[2]=n;
  /* settle the pulled film */ for(double t=0;t<240;t+=dt){forces(.08,0);for(int i=0;i<n;i++)for(int q=0;q<3;q++){v[i][q]+=dt*f[i][q]/m[i];x[i][q]+=dt*v[i][q];}} memset(v,0,sizeof v);
  forces(0,1); double M0=Mmax,N0=Nmax,T0=Tmax,R0=Rmax; Mmax=Nmax=Tmax=Rmax=0;
  /* pairs: tips of A at +x (0:+y,1:-y), tips of B at -x (2:+y,3:-y) */ int pa[2]={tipid[0][0],tipid[0][1]},pb[2]={tipid[1][2],tipid[1][3]}; double off[2][3]; 
  double ap=dir==0?0:0; (void)ap;
  /* B comes with speed V; tip pair j is grabbed at time 0 with error ms. off = tip distance that the latch wants to remove */
  double z0[2]; for(int j=0;j<2;j++)for(int q=0;q<3;q++)off[j][q]=x[pb[j]][q]-x[pa[j]][q]; (void)z0;
  for(int i=nstart[1];i<n;i++){ if(dir==0)v[i][2]=-V; else v[i][0]=-V; }
  if(pre>0){ /* boom tips of B already swing up and down at 9 mHz, all four together, hub the other way: shape r^2 */ double w=2*M_PI*.009,Mb=0,P=0; for(int i=nstart[1];i<n;i++){double r=hypot(x[i][0]-S,x[i][1])/145;double u=-w*pre*r*r;v[i][2]+=u;P+=m[i]*u;Mb+=m[i];} for(int i=nstart[1];i<n;i++)v[i][2]-=P/Mb*0; }
  double Fl[2]={0,0},strk=0,tm=0; double hz0=x[hub[1]][2]; int NT=(int)(T/dt); double tipd=0; double tA=0; 
  for(int it=0;it<NT;it++){ forces(0,it%5==0); for(int j=0;j<2;j++){ double g[3],F=0,gl=0; for(int q=0;q<3;q++){ double e=x[pb[j]][q]-x[pa[j]][q]-off[j][q]+ms[3*j+q]*(ramp>0?fmin(1,it*dt/ramp):1),ed=v[pb[j]][q]-v[pa[j]][q]; g[q]=k*e+cc*ed; F+=g[q]*g[q]; gl+=e*e; } F=sqrt(F); gl=sqrt(gl); if(gl>strk)strk=gl; double r=(cap>0&&F>cap)?cap/F:1; for(int q=0;q<3;q++){f[pa[j]][q]+=r*g[q];f[pb[j]][q]-=r*g[q];} F*=r; if(F>Fl[j]){Fl[j]=F;tm=it*dt;} }
    for(int i=0;i<n;i++){ if(fixA&&(i==pa[0]||i==pa[1])){v[i][0]=v[i][1]=v[i][2]=0;continue;} for(int q=0;q<3;q++){v[i][q]+=dt*f[i][q]/m[i];x[i][q]+=dt*v[i][q];} }
    for(int p=0;p<2;p++)for(int j=0;j<4;j++){ double d=fabs(x[tipid[p][j]][2]-x[hub[p]][2]); if(d>tipd)tipd=d; } 
    if(out&&it%(int)(10/dt)==0)printf("t %.0f hubB z %.3f tipB %.3f %.3f far %.3f hubA %.3f\n",it*dt,x[hub[1]][2]-hz0,x[pb[0]][2],x[pb[1]][2],x[tipid[1][0]][2],x[hub[0]][2]);
    if(!(fabs(x[0][2])<1e4)){printf("nan\n");return 1;} }
  printf("%.4g %.4g %.4g %.4g %.4g %.4g %.4g %.4g %.4g %.4g %.4g %.4g\n",Fl[0],Fl[1],strk,Mmax,Nmax,Tmax,Rmax,tipd,M0,N0,T0,R0); return 0; }
