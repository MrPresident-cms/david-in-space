// light per ring for K rings of face-on wheels: every ray from the star is followed through all rings (real wheel places, Kepler spacing). usage: lit K T km p e rays
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define AU 1.496e8
static unsigned long long s=88172645463325252ULL;static double U(){s^=s<<13;s^=s>>7;s^=s<<17;return (s>>11)/9007199254740992.0;}
int main(int c,char**v){int K=atoi(v[1]);double T=atof(v[2])*M_PI/180,D=atof(v[3])/AU,p=atof(v[4]),em=atof(v[5]);long R=atol(v[6]);double fill=c>7?atof(v[7]):.98;int MODE=c>8?atoi(v[8]):0,ORD=c>9?atoi(v[9]):0;double G=M_PI*(3-sqrt(5));
 double(*n)[3]=malloc(K*24),(*X)[3]=malloc(K*24),(*Y)[3]=malloc(K*24),*e=malloc(K*8),*ph=malloc(K*8),*a=malloc(K*8);long*N=malloc(K*8),*hit=calloc(K,8),*lit=calloc(K,8);double tot=0;
 for(int k=0;k<K;k++){double cT3=pow(cos(T),3),q=ORD?sqrt(1-pow(1-(1-cT3)*(k+.5)/K,2./3)):sin(T)*sqrt((k+.5)/K),t=asin(q),b=fmod(k*G,2*M_PI);e[k]=MODE?em*sin(t)/sin(T):em*sin(t/2)/sin(T/2);n[k][0]=q*cos(b);n[k][1]=q*sin(b);n[k][2]=cos(t);X[k][0]=-sin(b);X[k][1]=cos(b);X[k][2]=0;Y[k][0]=n[k][1]*X[k][2]-n[k][2]*X[k][1];Y[k][1]=n[k][2]*X[k][0]-n[k][0]*X[k][2];Y[k][2]=n[k][0]*X[k][1]-n[k][1]*X[k][0];a[k]=MODE?p:p/(1-e[k]*e[k]);N[k]=floor(2*M_PI*a[k]*sqrt(1-e[k]*e[k])*sqrt((1-e[k])/(1+e[k]))/D*fill);ph[k]=U();tot+=N[k];}
 long any=0,sum=0;for(long i=0;i<R;i++){double z=2*U()-1,f=2*M_PI*U(),w=sqrt(1-z*z),d[3]={w*cos(f),w*sin(f),z};int bk=-1;double br=9;for(int k=0;k<K;k++){double h=n[k][0]*d[0]+n[k][1]*d[1]+n[k][2]*d[2];if(fabs(h)>D/(p/(1+em))*.6)continue;double x=X[k][0]*d[0]+X[k][1]*d[1],y=Y[k][0]*d[0]+Y[k][1]*d[1]+Y[k][2]*d[2],th=atan2(y,x),E=2*atan(sqrt((1-e[k])/(1+e[k]))*tan(th/2)),M=E-e[k]*sin(E),u=(M/(2*M_PI)-ph[k])*N[k],j=floor(u);int ok=0;double rr=0;
   for(int q=0;q<2&&!ok;q++){double m=((j+q)/N[k]+ph[k])*2*M_PI,B=m;for(int g=0;g<6;g++)B-=(B-e[k]*sin(B)-m)/(1-e[k]*cos(B));double px=a[k]*(cos(B)-e[k]),py=a[k]*sqrt(1-e[k]*e[k])*sin(B),r=hypot(px,py),co=(px*x+py*y)/r;if(co>0&&r*sqrt(fmax(0,1/(co*co)-1))<D/2){ok=1;rr=r;}}
   if(ok){hit[k]++;sum++;if(rr<br){br=rr;bk=k;}}}if(bk>=0){any++;lit[bk]++;}}
 printf("K %d km %s wheels %.0f light %.1f%% layers %.2f mean lit %.0f%% |",K,v[3],tot,100.*any/R,(double)sum/R,100.*any/sum);for(int b=0;b<10;b++){long h=0,l=0;for(int k=K*b/10;k<K*(b+1)/10;k++)h+=hit[k],l+=lit[k];printf(" %.0f",100.*l/h);}double mass=tot*M_PI*pow(atof(v[3])*500,2)*.1/3.301e23*100;printf(" (lit %% by ring, flat to steep) mass %.1f%% Mercury\n",mass);}
