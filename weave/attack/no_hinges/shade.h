// taken unchanged from ../../thermo/three/three.c: orbits and shade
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
