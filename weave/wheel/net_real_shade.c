// Spinning wheel as a net, written new (knot layout idea from ../wheel/net.c). Knots, lines that only pull, real stiffness.
// Unit: length a (orbit size), time lap/2pi, middle of the orbit exact Kepler, exact 1/r^2 pull. key=value arguments.
// Light: dark film (1-phi): push a0*c along the light; blinds phi: open 0, closed mirror 1.9*a0*c^2 along the axis, resting at half.
// The middle push is taken out (the wheel's own orbit keeping is not part of this program; its size is printed as "drift push").
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#define NM 2200
#define EM 7000
#define SM 40
static double x[NM][3],v[NM][3],f[NM][3],m[NM],ax[NM],ay[NM],eta[NM],lit[NM],kn[NM];static int rg[NM],ea[EM],eb[EM];static double l0[EM],ks[EM],cd[EM];
static double arg(int c,char**a,const char*k,double d){int n=strlen(k);for(int i=1;i<c;i++)if(!strncmp(a[i],k,n)&&a[i][n]=='=')return atof(a[i]+n+1);return d;}
static double rnd(void){return (rand()+.5)/(RAND_MAX+1.);}
static double dot(const double*a,const double*b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
static void cr(const double*a,const double*b,double*o){o[0]=a[1]*b[2]-a[2]*b[1];o[1]=a[2]*b[0]-a[0]*b[2];o[2]=a[0]*b[1]-a[1]*b[0];}
static double nrm(double*a){double l=sqrt(dot(a,a));for(int k=0;k<3;k++)a[k]/=l;return l;}
typedef struct{double x,y,vx,vy,left;}Sh;
int main(int c,char**A){
 double a=arg(c,A,"a",1),D=arg(c,A,"D",200000)*1e3,e=arg(c,A,"e",0),sig=arg(c,A,"sig",100)*1e-3,s=arg(c,A,"spin",3),phi=arg(c,A,"phi",.3),fc=arg(c,A,"share",.05),E=arg(c,A,"E",2.3e11),rho=1800,laps=arg(c,A,"laps",10),
  un=arg(c,A,"uneven",.03),wob=arg(c,A,"wobble",1),zet=arg(c,A,"zeta",.02),g=arg(c,A,"g",3),kn1=arg(c,A,"kn",6),kp=arg(c,A,"kp",300),kd=arg(c,A,"kd",30),lean=arg(c,A,"lean",0)*M_PI/180,toff=arg(c,A,"offlap",1e9),ton=arg(c,A,"onlap",1e9);
 // shadows: ns0 independent streams of round shadows, radius sr*R, speed vs km/s (+-30%), share of time dark "dark" (all streams together), depth
 double vs=arg(c,A,"vs",0),sr=arg(c,A,"sr",1),dk=arg(c,A,"dark",0),dep=arg(c,A,"depth",1);int NS=arg(c,A,"streams",1),Kr=arg(c,A,"rings",17),dump=arg(c,A,"dump",0),seed=arg(c,A,"seed",3);
 double sp0=arg(c,A,"spell0",0),spd=arg(c,A,"spelldays",0),spe=arg(c,A,"spellevery",0),spdep=arg(c,A,"spelldepth",.8); // whole-wheel dark spells: first at lap spell0, length, repeat (laps)
 double AU=1.495978707e11*a,OM=1.99099e-7*pow(a,-1.5),g1=OM*OM*AU,a0=4.54e-6/(a*a)/sig/g1,R=D/2/AU;srand(seed);
 int n=0,st[64],ne=0;for(int k=0;k<=Kr;k++){st[k]=n;int q=k?6*k:1;for(int j=0;j<q;j++){double p=2*M_PI*j/q,r=R*k/Kr;ax[n]=r*cos(p);ay[n]=r*sin(p);rg[n++]=k;}}
 for(int k=1;k<=Kr;k++){int q=6*k;for(int j=0;j<q;j++){ea[ne]=st[k]+j;eb[ne++]=st[k]+(j+1)%q;int S=j/k,i=j%k,qi=k>1?6*(k-1):1,in=k==1?0:st[k-1]+(S*(k-1)+i)%qi;ea[ne]=st[k]+j;eb[ne++]=in;if(i){ea[ne]=st[k]+j;eb[ne++]=st[k-1]+(S*(k-1)+i-1)%qi;}}}
 double w=0,h=R/Kr,Ls=0,mr=sig*M_PI*D*D/4;for(int i=0;i<n;i++){int k=rg[i];m[i]=k==0?M_PI*h*h/4:k==Kr?M_PI*(R*R-pow(R-h/2,2))/(6*Kr):M_PI*(pow((k+.5)*h,2)-pow((k-.5)*h,2))/(6*k);w+=m[i];}
 for(int i=0;i<n;i++)m[i]/=w;for(int j=0;j<ne;j++){l0[j]=hypot(ax[ea[j]]-ax[eb[j]],ay[ea[j]]-ay[eb[j]]);Ls+=l0[j]*AU;}
 double Ac=fc*mr/(rho*Ls),Fu=mr*OM*OM*AU,wm=0;for(int j=0;j<ne;j++){ks[j]=E*Ac/Fu/l0[j];cd[j]=2*zet*sqrt(ks[j]/(1/m[ea[j]]+1/m[eb[j]]));kn[ea[j]]+=ks[j];kn[eb[j]]+=ks[j];}
 for(int i=0;i<n;i++)if(kn[i]/m[i]>wm)wm=kn[i]/m[i];wm=sqrt(2*wm);double dt=arg(c,A,"cfl",.8)/wm;long ns=2*M_PI*laps/dt+1,pl;if(ns>arg(c,A,"maxsteps",2.5e7)){printf("too many steps %ld\n",ns);return 1;}dt=2*M_PI*laps/ns;pl=ns/laps;
 {double q[12][3],s2=0;for(int k=0;k<12;k++){q[k][0]=(rnd()*2-1)*6/R;q[k][1]=(rnd()*2-1)*6/R;q[k][2]=rnd()*6.28;}for(int i=0;i<n;i++){for(int k=0;k<12;k++)eta[i]+=cos(q[k][0]*ax[i]+q[k][1]*ay[i]+q[k][2]);s2+=eta[i]*eta[i];}s2=sqrt(s2/n);for(int i=0;i<n;i++)eta[i]*=un/s2;}
 {double W=wob*M_PI/180,n0[3]={cos(lean),sin(W),-sin(lean)},e1[3],e2[3],Z[3]={0,0,1},nd=sqrt(1-e*e)/pow(1-e,2);nrm(n0);cr(Z,n0,e1);nrm(e1);cr(n0,e1,e2);
  double om[3],dn[3];cr(Z,n0,dn);for(int k=0;k<3;k++)dn[k]*=nd;cr(n0,dn,om);for(int k=0;k<3;k++)om[k]+=s*n0[k];
  for(int i=0;i<n;i++){for(int k=0;k<3;k++)x[i][k]=ax[i]*e1[k]+ay[i]*e2[k];cr(om,x[i],v[i]);}}
 double VU=1e3/(AU*OM),Rs=sr*R;Sh sh[SM];double pdk=1-pow(1-dk,1./NS);
 // mean crossing: shadow with side offset uniform in +-(Rs+R): the wheel middle is dark for Rs*pi/2/... ; gap time is set so that the mean over the film is pdk
 double area=M_PI*Rs*Rs,wid=2*(Rs+R),lenm=pdk>0?area/(wid*pdk):0;           // mean distance between shadow middles along the stream
 for(int q=0;q<NS&&vs>0;q++)sh[q].left=-1,sh[q].x=0;
 double mxh=0,shr=0,mxT=0,ptm=0,pts=0,lm=9,ls=0,us=0,wl=9,wh=0,slk=0,dks=0,lcs=0,sats=0,drift=0;long nst=0,nk=0,nl=0;double bad=-1,t30=-1;static double gap[SM];
 for(int q=0;q<NS&&vs>0;q++){double b=rnd()*2*M_PI;double V=vs*VU*(.7+.6*rnd());sh[q].vx=V*cos(b);sh[q].vy=V*sin(b);double off=(rnd()*2-1)*(Rs+R),p=(rnd()-.5)*lenm;sh[q].x=p*cos(b)-off*sin(b);sh[q].y=p*sin(b)+off*cos(b);gap[q]=lenm;}
 int SF=arg(c,A,"file",0);double STS=arg(c,A,"sts",200);long SN=0,si=0;int*SM_=0;long*SO_=0;float*SD=0;if(SF){FILE*f=fopen("shadows.bin","rb");long cap=4000000,tot=0;SM_=malloc(cap*4);SO_=malloc(cap*8);SD=malloc(4L*3*24*3000000/4);int m;float b[80];while(SN<cap&&fread(&m,4,1,f)==1){if(m)if(fread(b,4,3*m,f)!=(size_t)(3*m))break;SM_[SN]=m;SO_[SN]=tot;for(int q=0;q<3*m;q++)SD[3*tot+q]=b[q]*1e3/AU;tot+=m;SN++;}fclose(f);if(vs<=0)vs=1e-9;}
 double pm=0,po=0,pl0=0,wv[3]={0},d0=arg(c,A,"d0",0)*2*M_PI;int ctl=arg(c,A,"ctl",1);double wcl=arg(c,A,"wcl",1.5),tq=arg(c,A,"tq",.05);double fu0=arg(c,A,"full0",1e9)*2*M_PI,fu1=fu0+arg(c,A,"fulldays",0)*86400*OM;double soft=.05*R;
 for(long it=0;it<=ns;it++){double t=it*dt,M=fmod(t,2*M_PI),Ec=M;if(e>0)for(int q=0;q<40;q++){double d=(Ec-e*sin(Ec)-M)/(1-e*cos(Ec));Ec-=d;if(fabs(d)<1e-14)break;}
  double r0=1-e*cos(Ec),X0[3]={cos(Ec)-e,sqrt(1-e*e)*sin(Ec),0},nd=sqrt(1-e*e)/(r0*r0),ir3=1/(r0*r0*r0),S[3]={X0[0]/r0,X0[1]/r0,0},Y[3]={-S[1],S[0],0};
  double cm[3]={0},cv[3]={0};for(int i=0;i<n;i++)for(int k=0;k<3;k++){cm[k]+=m[i]*x[i][k];cv[k]+=m[i]*v[i][k];}
  double U[3]={0},V[3]={0},Ud[3]={0},Vd[3]={0};for(int i=0;i<n;i++)for(int k=0;k<3;k++){U[k]+=m[i]*ax[i]*x[i][k];V[k]+=m[i]*ay[i]*x[i][k];Ud[k]+=m[i]*ax[i]*v[i][k];Vd[k]+=m[i]*ay[i]*v[i][k];}
  double na[3],q1[3],q2[3],dn[3];cr(U,V,na);cr(Ud,V,q1);cr(U,Vd,q2);double lA=nrm(na);for(int k=0;k<3;k++)dn[k]=(q1[k]+q2[k])/lA;double dd=dot(dn,na);for(int k=0;k<3;k++)dn[k]-=dd*na[k];
  double nt[3]={cos(lean)*S[0],cos(lean)*S[1],-sin(lean)},zn[3]={-na[1],na[0],0},er[3],cmd[3];double cc=dot(nt,na);for(int k=0;k<3;k++)er[k]=nt[k]-cc*na[k];double el=sqrt(dot(er,er)),gl=cc<0?1:el;double sc=el>1e-12?g*gl/el:0;if(sc*el>1.)sc=1./el;for(int k=0;k<3;k++)cmd[k]=nd*zn[k]+sc*er[k];
  double ca=dot(na,S),pt=acos(cc>1?1:cc<-1?-1:cc),lr=1/(r0*r0),df=1;if(spd>0&&t>=sp0*2*M_PI){double u=t-sp0*2*M_PI;if(spe>0)u=fmod(u,spe*2*M_PI);if(u<spd*86400*OM)df=1-spdep;}
  if(SF){si=(long)(t/OM/STS);if(si>=SN)si=SN-1;}
  int steer=t<toff*2*M_PI||t>ton*2*M_PI,late=it>pl/4;
  if(vs>0)for(int q=0;q<NS;q++){Sh*z=sh+q;z->x+=z->vx*dt;z->y+=z->vy*dt;double sp=hypot(z->vx,z->vy),al=(z->x*z->vx+z->y*z->vy)/sp;if(al>gap[q]/2){double V1=vs*VU*(.7+.6*rnd()),b=rnd()*2*M_PI,off=(rnd()*2-1)*(Rs+R),ng=2*(Rs+R),ex=lenm-ng;ng=ex>0?ng-ex*log(rnd()):lenm;gap[q]=ng;z->vx=V1*cos(b);z->vy=V1*sin(b);z->x=-ng/2*cos(b)-off*sin(b);z->y=-ng/2*sin(b)+off*cos(b);}}
  double qw=wv[0]*wv[0]+wv[1]*wv[1]+wv[2]*wv[2],wl_=wcl*(1+8*el)*.95*phi*a0*lr/R;if(ctl){double z=dot(wv,na);for(int k=0;k<3;k++)wv[k]-=z*na[k];if(qw>wl_*wl_)for(int k=0;k<3;k++)wv[k]*=wl_/sqrt(qw);}double res[3]={0};
  double fm[3]={0},hm=0,h2=0,lt=0,uu=0;int nsat=0,nlit=0;
  for(int i=0;i<n;i++){double*xi=x[i],d[3],dv[3];for(int k=0;k<3;k++){d[k]=xi[k]-cm[k];dv[k]=v[i][k]-cv[k];}
   double L=df;if(vs>0&&!(t>fu0&&t<fu1)){double p1=dot(d,Y),p2=d[2];if(SF){for(int q=0;q<SM_[si];q++){float*w=SD+3*(SO_[si]+q);double z=(hypot(p1-w[0],p2-w[1])-w[2])/soft;L*=(z<-1?0:z>1?1:.5+.5*z);}}else for(int q=0;q<NS;q++){double z=(hypot(p1-sh[q].x,p2-sh[q].y)-Rs)/soft;L*=1-dep*(z<-1?1:z>1?0:.5-.5*z);}}
   lit[i]=L;lt+=m[i]*L;double al=a0*lr*L,hh=dot(d,na),hd=dot(dv,na)+dot(d,dn);if(fabs(hh)>hm)hm=fabs(hh);h2+=m[i]*hh*hh;
   double u=0,ud=0;if(steer){double dS=dot(d,S);u=-2*dot(cmd,dv)-3*ir3*dS*ca-kp*hh-kd*hd;double q[3]={dn[0]-cmd[0],dn[1]-cmd[1],dn[2]-cmd[2]};u+=kn1*dot(q,d);ud=u+kp*hh+kd*hd;if(ctl)u+=dot(wv,d);double am=.95*phi*al*ca*ca;if(L>.05){nlit++;}if(u>am){u=am;nsat+=L>.05;}if(u<-am){u=-am;nsat+=L>.05;}}
   uu+=m[i]*u*u;if(late&&al>0){double am=.95*phi*al*ca*ca+1e-30;if(u>0)pm+=m[i]*L*u/am;else po-=m[i]*L*u/am;pl0+=m[i]*L;}double ld=al*(1-phi)*fabs(ca)*(1+eta[i]),lb=(ca>0?1:-1)*al*.95*phi*ca*ca*(1+eta[i])+u;
   if(ctl&&steer){double z=m[i]*(ud-ld*ca-lb);for(int k=0;k<3;k++)res[k]+=z*d[k];}
   double q=(xi[0]*(xi[0]+2*X0[0])+xi[1]*(xi[1]+2*X0[1])+xi[2]*xi[2])*lr,q15=(1+q)*sqrt(1+q),Fq=-q*(3+3*q+q*q)/((1+q15)*q15);
   for(int k=0;k<3;k++){double l=ld*S[k]+lb*na[k];fm[k]+=m[i]*l;f[i][k]=-(xi[k]+Fq*(X0[k]+xi[k]))*ir3+l;}}
  if(ctl&&steer)for(int k=0;k<3;k++)wv[k]+=dt/tq*res[k]/(R*R/4);
  for(int i=0;i<n;i++)for(int k=0;k<3;k++)f[i][k]-=fm[k];if(late)drift+=dot(fm,S);
  double sx=0;int sl=0;for(int j=0;j<ne;j++){int p=ea[j],b=eb[j];double d[3]={x[b][0]-x[p][0],x[b][1]-x[p][1],x[b][2]-x[p][2]},l=sqrt(dot(d,d)),z=l-l0[j];if(z<=0){sl++;continue;}
   double T=ks[j]*z+cd[j]*((v[b][0]-v[p][0])*d[0]+(v[b][1]-v[p][1])*d[1]+(v[b][2]-v[p][2])*d[2])/l;if(T<0)T=0;if(z/l0[j]>sx)sx=z/l0[j];for(int k=0;k<3;k++){double y=T*d[k]/l;f[p][k]+=y/m[p];f[b][k]-=y/m[b];}}
  double deg=pt*180/M_PI;if(t30<0&&t>=(toff<1e8?toff:0)*2*M_PI&&deg>30)t30=t/2/M_PI;
  if(late){nst++;if(hm>mxh)mxh=hm;shr+=h2;if(sx>mxT)mxT=sx;if(deg>ptm)ptm=deg;pts+=deg*deg;double lg=fabs(ca)*sqrt(1);if(lg<lm)lm=lg;ls+=lg*lt;lcs+=lt;us+=uu;slk+=(double)sl/ne;dks+=1-lt;if(nlit)sats+=(double)nsat/nlit;}
  if(it%(pl/24)==0||(dump&&t>d0&&it%(pl*dump/400)==0)){double lo=9,hi=0;for(int j=0;j<3*Kr;j++){double*p=x[st[Kr]+j],*b=x[st[Kr]+j+3*Kr],d=sqrt(pow(p[0]-b[0],2)+pow(p[1]-b[1],2)+pow(p[2]-b[2],2))/(2*R);if(d<lo)lo=d;if(d>hi)hi=d;}if(late){if(lo<wl)wl=lo;if(hi>wh)wh=hi;}
   if(dump&&t>d0&&it%(pl*dump/400)==0)printf("  lap %6.3f off Sun %6.2f deg flat %.2e width %.4f..%.4f slack %.2f stress %.3g light %.2f\n",t/2/M_PI,deg,hm/R,lo,hi,(double)sl/ne,sx*E/1e6,lt);
   if(!(lo>.5&&hi<3)){bad=t/2/M_PI;break;}}
  for(int i=0;i<n;i++)for(int k=0;k<3;k++){v[i][k]+=dt*f[i][k];x[i][k]+=dt*v[i][k];}}
 double lim=.95*phi*a0/R;
 printf("a=%.2f D=%.0f e=%.2f sig=%.0f spin=%.1f phi=%.2f un=%.2f laps=%.0f N=%d | off Sun max %.1f rms %.1f deg | flat max %.2e rms %.1e width %.3f..%.3f | light angle min %.3f mean %.3f dark %.3f | stress %.3g MPa slack %.3f | push rms %.2f of %.2f need %.2f saturated %.2f%s",
  a,D/1e6,e,sig*1e3,s,phi,un,laps,n,ptm,sqrt(pts/nst),mxh/R,sqrt(shr/nst)/R,wl,wh,lm,ls/lcs,dks/nst,mxT*E/1e6,slk/nst,sqrt(us/nst)/R,lim,2*s*(1+0*e),sats/nst,bad>0?" FOLDED":"");
 if(bad>0)printf(" at lap %.2f",bad);if(t30>0)printf(" 30deg at lap %.3f",t30);printf(" | middle push %.2e m/s2, all blinds closed/open at full light %.2e/%.2e",drift/nst*g1,a0*g1*(1-phi+1.9*phi),a0*g1*(1-phi));printf(" | light on blinds used as mirror %.3f, let through %.3f, loss of all light on the wheel %.3f\n",pm/pl0,po/pl0,phi*(pm+po)/pl0);return 0;}
