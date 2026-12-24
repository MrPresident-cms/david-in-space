// back.c: second method. Rays go BACKWARDS from the Earth and from random places on the 1 au circle through the ring code of thermo/heat/heat.c (not glow.c).
// 1) direct sunlight: share of the Sun's disc that is free. 2) first surface met inside a cone of 46 deg: which group of rings, which step of the oval, which face.
// back K nplaces nsunrays nsky seed  -> "D free" and 160 numbers: solid angle in sr per group. back.py multiplies with the glow J of each group from heat.py.
#define main heat_main
#include "../../thermo/heat/heat.c"
#undef main
int main(int c,char**v){K=atoi(v[1]);long np=atol(v[2]),ns=atol(v[3]),nk=atol(v[4]);int seed=atoi(v[5]);double T=84*PI/180,D=50000/AU,em=.18,fill=.8;p=.565;R=D/2;double G=PI*(3-sqrt(5));for(int i=0;i<seed*977;i++)U();
 X=malloc(K*24);Y=malloc(K*24);NN=malloc(K*24);e=malloc(K*8);a=malloc(K*8);ph=malloc(K*8);N=malloc(K*8);for(int i=0;i<9;i++)fx[i]=aligned_alloc(64,K*4+64);fe=malloc(K*4);rr1=malloc(K*4);rr2=malloc(K*4);
 for(int k=0;k<K;k++){double q=sin(T)*sqrt((k+.5)/K),t=asin(q),b=fmod(k*G,2*PI);e[k]=em*sin(t/2)/sin(T/2);NN[k][0]=q*cos(b);NN[k][1]=q*sin(b);NN[k][2]=cos(t);double*m=NN[k];X[k][0]=-sin(b);X[k][1]=cos(b);X[k][2]=0;Y[k][0]=m[1]*X[k][2]-m[2]*X[k][1];Y[k][1]=m[2]*X[k][0]-m[0]*X[k][2];Y[k][2]=m[0]*X[k][1]-m[1]*X[k][0];a[k]=p/(1-e[k]*e[k]);N[k]=floor(2*PI*a[k]*sqrt(1-e[k]*e[k])*sqrt((1-e[k])/(1+e[k]))/D*fill);ph[k]=U();for(int i=0;i<3;i++){fx[i][k]=X[k][i];fx[3+i][k]=Y[k][i];fx[6+i][k]=m[i];}fe[k]=e[k];}
 double tot=0,t2=0;for(long i=0;i<np;i++){double f=2*PI*U();V O={cos(f),sin(f),0};int see=0;for(long s=0;s<ns;s++){double rs=RS*sqrt(U()),g=2*PI*U();V d={0,0,0};d[0]=-O[0]-rs*cos(g)*O[1];d[1]=-O[1]+rs*cos(g)*O[0];d[2]=rs*sin(g);double l=sqrt(dot(d,d));for(int q=0;q<3;q++)d[q]/=l;int kk,sd;long jj;double tt;if(!trace(O,d,-1,-1,l,1,&kk,&jj,&tt,&sd))see++;}double x=(double)see/ns;tot+=x;t2+=x*x;}
 printf("D %.4f sd %.4f n %ld\n",tot/np,sqrt(t2/np-tot*tot/np/np),np);
 static long h[NS];double cm=cos(46*PI/180),om=2*PI*(1-cm);for(long i=0;i<nk;i++){double f=2*PI*U(),cz=1-U()*(1-cm),sz=sqrt(1-cz*cz),g=2*PI*U();V O={cos(f),sin(f),0},d;d[0]=-cz*O[0]-sz*cos(g)*O[1];d[1]=-cz*O[1]+sz*cos(g)*O[0];d[2]=sz*sin(g);int kk,sd;long jj;double tt;if(trace(O,d,-1,-1,9,0,&kk,&jj,&tt,&sd))h[state(kk,((double)jj/N[kk]+ph[kk])*2*PI)+sd]++;}
 for(int s=0;s<NS;s++)printf("%.6e ",h[s]*om/nk);puts("");}
