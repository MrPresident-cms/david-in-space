// do the changed ovals still never meet? all pairs of 10,000 rings of discs 50,000 km. change of each oval interpolated between 400 sampled rings, smoothed
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#define KK 10000
typedef double d3[3];static d3 N[KK],X[KK],Y[KK];static double ec[KK],D[KK][37];static double p=.565*1.495978707e8;static int use=1;
static double R(int k,double f){f=fabs(remainder(f,2*M_PI));double z=f/M_PI*36;int i=z;if(i>35)i=35;double c=cos(f);return p/(1+ec[k]*c)+(use?D[k][i]+(D[k][i+1]-D[k][i])*(z-i):0);}
int main(int c,char**v){int K=KK;use=atoi(v[1]);int sm=atoi(v[2]);double W=50000,G=M_PI*(3-sqrt(5));static double S[400][37],Q[400][37];static int id[400];FILE*f=fopen("shape.txt","r");for(int i=0;i<400;i++){int g;double P;if(fscanf(f,"%d %d",&id[i],&g)!=2)return 1;for(int j=0;j<37;j++)if(fscanf(f,"%lf",&S[i][j])!=1)return 1;if(fscanf(f,"%lf",&P)!=1)return 1;}
 for(int i=0;i<400;i++)for(int j=0;j<37;j++){double a=0,b=0;for(int h=-sm;h<=sm;h++){int q=i+h;if(q<0||q>399)continue;double w=1+sm-abs(h);a+=w*S[q][j];b+=w;}Q[i][j]=a/b;}
 for(int k=0;k<K;k++){int i=0;while(i<398&&id[i+1]<k)i++;double g=(double)(k-id[i])/(id[i+1]-id[i]);g=g<0?0:g>1?1:g;for(int j=0;j<37;j++)D[k][j]=Q[i][j]*(1-g)+Q[i+1][j]*g;double s=sin(84*M_PI/180)*sqrt((k+.5)/K),t=asin(s),a=k*G;ec[k]=.18*sin(t/2)/sin(42*M_PI/180);d3 n={s*cos(a),s*sin(a),cos(t)},x={-sin(a),cos(a),0};for(int q=0;q<3;q++){N[k][q]=n[q];X[k][q]=x[q];}Y[k][0]=n[1]*x[2]-n[2]*x[1];Y[k][1]=n[2]*x[0]-n[0]*x[2];Y[k][2]=n[0]*x[1]-n[1]*x[0];}
 double b0=1e18,b1=1e18;int I=0,J=0;long bad=0;for(int i=0;i<K;i++)for(int j=i+1;j<K;j++){double*a=N[i],*b=N[j];d3 d={a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]};double l=sqrt(d[0]*d[0]+d[1]*d[1]+d[2]*d[2]),xi=0,xj=0,yi=0,yj=0;for(int q=0;q<3;q++){xi+=d[q]*X[i][q];xj+=d[q]*X[j][q];yi+=d[q]*Y[i][q];yj+=d[q]*Y[j][q];}double fi=atan2(yi,xi),fj=atan2(yj,xj);
  // order must stay as in the pure weave: sign of gap
  double g1=R(i,fi)-R(j,fj),g2=R(i,fi+M_PI)-R(j,fj+M_PI);if(g1*g2>=0)bad++;double g=fmin(fabs(g1),fabs(g2));if(g<b0)b0=g;if(g>b1*2.2&&l>.3)continue;if(g>3*b1&&g>3e6)continue;
  for(int s=0;s<2;s++){double A=fi+s*M_PI,B=fj+s*M_PI,lim=W/(p/1.18),span=fmin(M_PI/2,1.2*lim/l);int M=30;for(int u=-M;u<=M;u++){double ff=A+span*u/M,ri=R(i,ff);d3 P;for(int q=0;q<3;q++)P[q]=X[i][q]*cos(ff)+Y[i][q]*sin(ff);double x=0,y=0,z=0;for(int q=0;q<3;q++){x+=P[q]*X[j][q];y+=P[q]*Y[j][q];z+=P[q]*N[j][q];}double h=asin(fabs(z)),gg=atan2(y,x),L=W/ri;if(h>=L)continue;double m=sqrt(L*L-h*h);for(int w=-6;w<=6;w++){double rj=R(j,gg+m*w/6);if(h*h+(m*w/6)*(m*w/6)>pow(W/2/ri+W/2/rj,2))continue;double q=fabs(ri-rj);if(q<b1){b1=q;I=i;J=j;}}}(void)B;}}
 printf("changed ovals %d smooth %d: gap of lines %.0f km, free for discs %.0f km (rings %d %d), pairs not linked %ld\n",use,sm,b0,b1,I,J,bad);}
