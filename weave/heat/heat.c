// Heat in the woven sphere. Thin round discs at the real wheel places of K rings, all facing the star. Lengths in au.
// heat kern   K T km p e fill rays sunpts seed -> view factors between ring groups + sunlight per group (used by heat.py)
// heat packet K T km p e fill packets seed fV afV abV tV afX abX tX epsf epsb etaV spec [file: opened share and cell efficiency per ring group] -> every light and heat packet followed until it leaves
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define AU 1.495978707e8
#define PI M_PI
#define NG 10
#define NB 8
#define NS (NG*NB*2)
#define RS 0.0046505
typedef double V[3];
static unsigned long long s_=88172645463325252ULL;static double U(){s_^=s_<<13;s_^=s_>>7;s_^=s_<<17;return (s_>>11)/9007199254740992.0;}
static double dot(const double*a,const double*b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
static int K;static double p,R;static V*X,*Y,*NN;static double*e,*a,*ph;static long*N;static float *fx[9],*fe,*rr1,*rr2;
static double kep(double M,double e){M=remainder(M,2*PI);double E=M+e*sin(M);for(int i=0;i<6;i++)E-=(E-e*sin(E)-M)/(1-e*cos(E));return E;}
static double centre(int k,long j,double*c){double M=((double)j/N[k]+ph[k])*2*PI,E=kep(M,e[k]),x=a[k]*(cos(E)-e[k]),y=a[k]*sqrt(1-e[k]*e[k])*sin(E);for(int i=0;i<3;i++)c[i]=x*X[k][i]+y*Y[k][i];return sqrt(dot(c,c));}
static int state(int k,double M){int g=(long)k*NG/K,b=fabs(remainder(M,2*PI))/PI*NB;if(b>=NB)b=NB-1;return (g*NB+b)*2;}
// nearest wheel on the ray O+t d, 0<t<tm. gives ring, wheel, t, side (0 front = star side)
static int trace(const double*O,const double*d,int k0,long j0,double tm,int any,int*kk,long*jj,double*tt,int*side){
 float o0=O[0],o1=O[1],o2=O[2],d0=d[0],d1=d[1],d2=d[2],P=p,H=3.2*R;
 #pragma GCC ivdep
 for(int k=0;k<K;k++){float x0=fx[0][k]*o0+fx[1][k]*o1+fx[2][k]*o2,y0=fx[3][k]*o0+fx[4][k]*o1+fx[5][k]*o2,h0=fx[6][k]*o0+fx[7][k]*o1+fx[8][k]*o2,xd=fx[0][k]*d0+fx[1][k]*d1+fx[2][k]*d2,yd=fx[3][k]*d0+fx[4][k]*d1+fx[5][k]*d2,hd=fx[6][k]*d0+fx[7][k]*d1+fx[8][k]*d2,E=fe[k],q=P-E*x0,A=xd*xd+yd*yd-E*E*xd*xd,B=x0*xd+y0*yd+q*E*xd,C=x0*x0+y0*y0-q*q,D=B*B-A*C;D=D>0?D:0;float s=sqrtf(D);A=A>1e-12f?A:1e-12f;float t1=(-B-s)/A,t2=(-B+s)/A,h1=fabsf(h0+hd*t1),h2=fabsf(h0+hd*t2);rr1[k]=(h1<H&&t1>-1e-3f)?t1:-1;rr2[k]=(h2<H&&t2>-1e-3f)?t2:-1;}
 double best=tm;int f=0;
 for(int k=0;k<K;k++)for(int z=0;z<2;z++){double t=z?rr2[k]:rr1[k];if(t==-1||t>best+.01)continue;
  double x0=dot(X[k],O),y0=dot(Y[k],O),xd=dot(X[k],d),yd=dot(Y[k],d),q=p-e[k]*x0,A=xd*xd+yd*yd-e[k]*e[k]*xd*xd,B=x0*xd+y0*yd+q*e[k]*xd,C=x0*x0+y0*y0-q*q,D=B*B-A*C;if(D<0)D=0;t=(-B+(z?1:-1)*sqrt(D))/A;
  double th=atan2(y0+yd*t,x0+xd*t),E=2*atan(sqrt((1-e[k])/(1+e[k]))*tan(th/2)),u=((E-e[k]*sin(E))/(2*PI)-ph[k])*N[k];long j=floor(u);
  for(int g=-1;g<3;g++){long J=((j+g)%N[k]+N[k])%N[k];if(k==k0&&J==j0)continue;V c;double r=centre(k,J,c),dn=dot(d,c)/r;if(fabs(dn)<1e-6)continue;double t2=(r-dot(O,c)/r)/dn;if(t2<=1e-9||t2>=best)continue;double w=0;for(int i=0;i<3;i++){double q=O[i]+t2*d[i]-c[i];w+=q*q;}if(w<R*R){best=t2;f=1;*kk=k;*jj=J;*tt=t2;*side=dn>0?0:1;if(any)return 1;}}}
 return f;}
static void frame(const double*n,double*u,double*w){V h={0,0,1};if(fabs(n[2])>.9){h[0]=1;h[2]=0;}u[0]=h[1]*n[2]-h[2]*n[1];u[1]=h[2]*n[0]-h[0]*n[2];u[2]=h[0]*n[1]-h[1]*n[0];double l=sqrt(dot(u,u));for(int i=0;i<3;i++)u[i]/=l;w[0]=n[1]*u[2]-n[2]*u[1];w[1]=n[2]*u[0]-n[0]*u[2];w[2]=n[0]*u[1]-n[1]*u[0];}
static void lamb(const double*n,double*d){V u,w;frame(n,u,w);double q=U(),f=2*PI*U(),s=sqrt(q),c=sqrt(1-q);for(int i=0;i<3;i++)d[i]=c*n[i]+s*(cos(f)*u[i]+sin(f)*w[i]);}
int main(int c,char**v){K=atoi(v[2]);double T=atof(v[3])*PI/180,D=atof(v[4])/AU,em=atof(v[6]),fill=atof(v[7]);p=atof(v[5]);R=D/2;long n=atol(v[8]);int pk=v[1][0]=='p';int seed=atoi(v[pk?9:10]);double G=PI*(3-sqrt(5));
 X=malloc(K*24);Y=malloc(K*24);NN=malloc(K*24);e=malloc(K*8);a=malloc(K*8);ph=malloc(K*8);N=malloc(K*8);for(int i=0;i<9;i++)fx[i]=aligned_alloc(64,K*4+64);fe=malloc(K*4);rr1=malloc(K*4);rr2=malloc(K*4);
 double tot=0,area[NS]={0};for(int k=0;k<K;k++){double q=sin(T)*sqrt((k+.5)/K),t=asin(q),b=fmod(k*G,2*PI);e[k]=em*sin(t/2)/sin(T/2);NN[k][0]=q*cos(b);NN[k][1]=q*sin(b);NN[k][2]=cos(t);double*m=NN[k];X[k][0]=-sin(b);X[k][1]=cos(b);X[k][2]=0;Y[k][0]=m[1]*X[k][2]-m[2]*X[k][1];Y[k][1]=m[2]*X[k][0]-m[0]*X[k][2];Y[k][2]=m[0]*X[k][1]-m[1]*X[k][0];a[k]=p/(1-e[k]*e[k]);N[k]=floor(2*PI*a[k]*sqrt(1-e[k]*e[k])*sqrt((1-e[k])/(1+e[k]))/D*fill);ph[k]=U();tot+=N[k];for(int i=0;i<3;i++){fx[i][k]=X[k][i];fx[3+i][k]=Y[k][i];fx[6+i][k]=m[i];}fe[k]=e[k];for(int b=0;b<NB;b++)for(int s=0;s<2;s++)area[(k*(long)NG/K*NB+b)*2+s]+=(double)N[k]/NB*PI*R*R;}
 for(int i=0;i<seed*977;i++)U();
 if(!pk){int Q=atoi(v[9]);printf("W %.0f layers %.4f\n",tot,tot*PI*R*R/(4*PI*p*p));
  for(int s=0;s<NS;s++){long hit[NS]={0};double r2=0,hist[21]={0},Ls=0,rm=0;int gb=s/2,g=gb/NB,b=gb%NB,k0=g*K/NG,k1=(g+1)*K/NG;long sun=s&1?0:n/8;
   for(long i=0;i<n;i++){int k=k0+U()*(k1-k0);double M=(b+U())/NB*PI;if(U()<.5)M=-M;long j=((long)floor((M/(2*PI)-ph[k])*N[k]+.5)%N[k]+N[k])%N[k];V C,u,w,O,d,nn;double r=centre(k,j,C);for(int q=0;q<3;q++)nn[q]=C[q]/r;frame(nn,u,w);double rh=R*sqrt(U()),f=2*PI*U();for(int q=0;q<3;q++)O[q]=C[q]+rh*(cos(f)*u[q]+sin(f)*w[q]);r2+=1/(r*r);rm+=r;
    int kk,sd;long jj;double tt;
    if(i<sun){int see=0;for(int z=0;z<Q;z++){double rs=RS*sqrt(U()),fs=2*PI*U();V S;double l=0;for(int q=0;q<3;q++){S[q]=rs*(cos(fs)*u[q]+sin(fs)*w[q])-O[q];l+=S[q]*S[q];}l=sqrt(l);for(int q=0;q<3;q++)d[q]=S[q]/l;if(!trace(O,d,k,j,l,1,&kk,&jj,&tt,&sd))see++;}double L=(double)see/Q;Ls+=L;hist[(int)(L*20+.001)]++;}
    if(!(s&1))for(int q=0;q<3;q++)nn[q]=-nn[q];lamb(nn,d);
    if(trace(O,d,k,j,9,0,&kk,&jj,&tt,&sd))hit[state(kk,((double)jj/N[kk]+ph[kk])*2*PI)+sd]++;}
   printf("S %d %.8e %.6f %.6f %.5f",s,area[s],r2/n,rm/n,sun?Ls/sun:0);for(int q=0;q<21;q++)printf(" %.4f",sun?hist[q]/sun:0);printf("\nP");for(int q=0;q<NS;q++)printf(" %.6f",(double)hit[q]/n);printf("\n");}
  return 0;}
 double fV=atof(v[10]),af[2]={atof(v[11]),atof(v[14])},ab[2]={atof(v[12]),atof(v[15])},tr[2]={atof(v[13]),atof(v[16])},ef=atof(v[17]),eb=atof(v[18]),eta=atof(v[19]),spec=atof(v[20]);static double op[NS/2],et[NS/2];for(int g=0;g<NS/2;g++)op[g]=0,et[g]=eta;if(c>21){FILE*f=fopen(v[21],"r");for(int g=0;g<NS/2;g++)if(fscanf(f,"%lf %lf",op+g,et+g)!=2)return 1;fclose(f);}
 static double solin[NS],abs_[NS],abir[NS],inir[NS],Fsun[NS/2][3],Fir[NS/2][3],Fsc[NS/2][3];double esc[3]={0},el=0,first=0,ev=0,mom[3]={0};
 for(long i=0;i<n;i++){V O,d,m;double z=2*U()-1,f=2*PI*U(),q=sqrt(1-z*z);m[0]=q*cos(f);m[1]=q*sin(f);m[2]=z;lamb(m,d);for(int j=0;j<3;j++)O[j]=RS*m[j];int band=U()<fV?0:1,k=-1,direct=1,ft=1;long j=-1;
  for(int step=0;step<2000;step++){int kk,sd;long jj;double tt;if(!trace(O,d,k,j,9,0,&kk,&jj,&tt,&sd)){esc[band]++;break;}ev++;if(ft)first++,ft=0;
   V C,o;double r=centre(kk,jj,C),M=((double)jj/N[kk]+ph[kk])*2*PI;int s=state(kk,M)+sd,g=s/2;for(int q=0;q<3;q++){O[q]+=tt*d[q];C[q]/=r;}k=kk;j=jj;
   double l=hypot(C[0],C[1]);V no={-C[2]*C[0]/l,-C[2]*C[1]/l,l},ea={-C[1]/l,C[0]/l,0};double sg=C[2]>0?1:-1;double(*F)[3]=band==2?Fir:direct?Fsun:Fsc;
   #define KICK(F,d,w) {F[g][0]+=(w)*dot(d,C);F[g][1]+=(w)*sg*dot(d,no);F[g][2]+=(w)*dot(d,ea);}
   int out=-1;double u=U();if(direct)solin[s]++;
   if(band<2){double al=(sd?ab[band]:af[band])*(1-op[g]),tt_=op[g]+(1-op[g])*tr[band];if(u<tt_)continue;KICK(F,d,1);if(u<tt_+al){if(!sd&&band==0&&U()<et[g]){el++;break;}abs_[s]++;band=2;out=U()<ef/(ef+eb)?0:1;direct=0;V nn;for(int q=0;q<3;q++)nn[q]=out?C[q]:-C[q];lamb(nn,o);memcpy(d,o,24);KICK(Fir,d,-1);continue;}}
   else{inir[s]++;KICK(F,d,1);if(u<(sd?eb:ef)){abir[s]++;out=U()<ef/(ef+eb)?0:1;V nn;for(int q=0;q<3;q++)nn[q]=out?C[q]:-C[q];lamb(nn,o);memcpy(d,o,24);KICK(F,d,-1);continue;}}
   // reflected
   if(U()<spec){double q=dot(d,C);for(int z=0;z<3;z++)o[z]=d[z]-2*q*C[z];}else{V nn;for(int q=0;q<3;q++)nn[q]=sd?C[q]:-C[q];lamb(nn,o);}memcpy(d,o,24);KICK(F,d,-1);direct=0;}}
 printf("E packets %ld first %.5f escape %.5f %.5f %.5f electric %.5f sum %.6f events %.2f\n",n,first/n,esc[0]/n,esc[1]/n,esc[2]/n,el/n,(esc[0]+esc[1]+esc[2]+el)/n,ev/n);
 for(int s=0;s<NS;s++){printf("S %d %.8e %.6e %.6e %.6e %.6e",s,area[s],solin[s]/n,abs_[s]/n,inir[s]/n,abir[s]/n);if(!(s&1)){int g=s/2;for(int q=0;q<3;q++)printf(" %.5e",Fsun[g][q]/n);for(int q=0;q<3;q++)printf(" %.5e",Fsc[g][q]/n);for(int q=0;q<3;q++)printf(" %.5e",Fir[g][q]/n);}printf("\n");}}
