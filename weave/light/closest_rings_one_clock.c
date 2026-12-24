// true minimum radial gap between any two rings of face-on discs of width D (any phase): own program
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
typedef double d3[3];
static d3 N[20000],X[20000],Y[20000];static double ec[20000],T[20000],PK[20000];
int main(int c,char**v){int K=atoi(v[1]);int MODE=c>4?atoi(v[4]):0,ORD=c>5?atoi(v[5]):0;double Td=atof(v[2]),Wkm=atof(v[3]),em=.18,p=.565*1.495978707e8,G=M_PI*(3-sqrt(5));
 for(int k=0;k<K;k++){double cT3=pow(cos(Td*M_PI/180),3),s=ORD?sqrt(1-pow(1-(1-cT3)*(k+.5)/K,2./3)):sin(Td*M_PI/180)*sqrt((k+.5)/K),t=asin(s),a=k*G;T[k]=t;ec[k]=MODE?em*sin(t)/sin(Td*M_PI/180):em*sin(t/2)/sin(Td*M_PI/360);PK[k]=MODE?p*(1-ec[k]*ec[k]):p;
  d3 n={s*cos(a),s*sin(a),cos(t)},x={-sin(a),cos(a),0};memcpy(N[k],n,24);memcpy(X[k],x,24);Y[k][0]=n[1]*x[2]-n[2]*x[1];Y[k][1]=n[2]*x[0]-n[0]*x[2];Y[k][2]=n[0]*x[1]-n[1]*x[0];}
 double b0=1e18,b1=1e18;int I=0,J=0;double seps=0;
 for(int i=0;i<K;i++)for(int j=i+1;j<K;j++){double*a=N[i],*b=N[j];d3 d={a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]};double l=sqrt(d[0]*d[0]+d[1]*d[1]+d[2]*d[2]);
  double di[3];for(int q=0;q<3;q++)di[q]=d[q]/l;
  double xi=0,xj=0,yi=0,yj=0;for(int q=0;q<3;q++){xi+=di[q]*X[i][q];xj+=di[q]*X[j][q];yi+=di[q]*Y[i][q];yj+=di[q]*Y[j][q];}
  double g0=1e18;for(int s=-1;s<2;s+=2){double g=fabs(PK[i]/(1+s*ec[i]*xi)-PK[j]/(1+s*ec[j]*xj));if(g<g0)g0=g;}
  if(g0<b0)b0=g0;
  if(g0>3*b1&&g0>3e6)continue; if(g0>b1*2.2&&l>.3)continue;
  // discs: positions u on i, w on j near crossing, angle sep < W/2(1/ri+1/rj)
  double fi=atan2(yi,xi),fj=atan2(yj,xj);
  for(int s=0;s<2;s++){double A=fi+s*M_PI,B=fj+s*M_PI,lim=Wkm/(p/1.18);double span=fmin(M_PI/2,1.2*lim/l);int M=40;
   for(int u=-M;u<=M;u++){double f=A+span*u/M,ri=PK[i]/(1+ec[i]*cos(f));d3 P;for(int q=0;q<3;q++)P[q]=X[i][q]*cos(f)+Y[i][q]*sin(f);
    double xx=0,yy=0,zz=0;for(int q=0;q<3;q++){xx+=P[q]*X[j][q];yy+=P[q]*Y[j][q];zz+=P[q]*N[j][q];}
    double h=asin(fabs(zz)),g=atan2(yy,xx),L=Wkm/2/ri*2;if(h>=L)continue;double m=sqrt(L*L-h*h);
    for(int w=-10;w<=10;w++){double rj=PK[j]/(1+ec[j]*cos(g+m*w/10.));if(h*h+(m*w/10)*(m*w/10)>pow(Wkm/2/ri+Wkm/2/rj,2))continue;double q=fabs(ri-rj);if(q<b1){b1=q;I=i;J=j;seps=acos(a[0]*b[0]+a[1]*b[1]+a[2]*b[2])*180/M_PI;}}}}}
 printf("K %d W %.0f: gap of lines %.0f km, free room for discs at any phase %.0f km (rings %d %d, planes %.1f deg apart)\n",K,Wkm,b0,b1,I,J,seps);}
