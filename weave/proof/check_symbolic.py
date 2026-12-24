"""Exact checks: sympy proves identities, z3 proves inequalities over ALL real numbers (unsat = no counterexample exists)."""
import sympy as sp, z3
ok=True
def ident(name,expr):
    global ok; r=sp.simplify(sp.expand_trig(sp.expand(expr)))==0; ok&=r; print(("OK   " if r else "FAIL ")+"identity: "+name)
# generic orbit: normal n (tilt i, node angle O), in-plane angle f from the climbing node
i,O,f,F,E,s,w,th,al,be=sp.symbols('i Omega f F E s w theta alpha beta',positive=True)
z=sp.Matrix([0,0,1]); n=sp.Matrix([sp.sin(i)*sp.sin(O),-sp.sin(i)*sp.cos(O),sp.cos(i)])
N=sp.Matrix([sp.cos(O),sp.sin(O),0]); M=n.cross(N); u=N*sp.cos(f)+M*sp.sin(f); T=n.cross(u)
ident("z x n = sin(i) * node direction",sum(((z.cross(n)-sp.sin(i)*N).applyfunc(sp.simplify)).applyfunc(abs)))
ident("(z x n).u = z.T",(z.cross(n)).dot(u)-z.dot(T))
ident("same p : (X/E)^2+(sin(lat)/sin i)^2=1, X=p/r-1=E cos f",sp.cos(f)**2+(u[2]/sp.sin(i))**2-1)
eta=sp.symbols('eta',real=True)
b=sp.sqrt(1-E**2); x_,y_=sp.cos(eta)-E,b*sp.sin(eta)
ident("same a : r=1-E cos(eta), z=b sin i sin(eta)  =>  ((1-r)/E)^2+(z/H)^2=1",x_**2+y_**2-(1-E*sp.cos(eta))**2)
# exact node gap of e=F z x n : general normals
a1,a2,a3,b1,b2,b3=sp.symbols('a1 a2 a3 b1 b2 b3',real=True)
A=sp.Matrix([a1,a2,a3]);B=sp.Matrix([b1,b2,b3]); lhs=(z.cross(A)-z.cross(B)).dot(A.cross(B))
c=A.dot(B); ident("(e1-e2).(n1xn2) = -F(cos i1+cos i2)(1-n1.n2) for unit normals (written homogeneously)",
      lhs-( c*(a3+b3)-(a3*B.dot(B)+b3*A.dot(A)) ))
# monotone field: e.(n x v) = Y.v with Y=e x n (e, v orthogonal to n)
v=sp.Matrix(sp.symbols('v1:4',real=True)); e=sp.Matrix(sp.symbols('e1:4',real=True))
q=e.dot(A.cross(v))-(e.cross(A)).dot(v); ident("e.(n x v) = (e x n).v",q)
# same-a neighbour condition is a perfect square
ident("w(2E-w(1+E^2)) - E^2(1-w^2) = -(w-E)^2",w*(2*E-w*(1+E**2))-E**2*(1-w**2)+(w-E)**2)
# Jenkins: position (sqrt(1-d^2),0,d), velocity (-d,sqrt(1-d^2),0)
d=sp.symbols('d',positive=True); X=sp.Matrix([sp.sqrt(1-d**2),0,d]);V=sp.Matrix([-d,sp.sqrt(1-d**2),0])
L=X.cross(V); ecc=V.cross(L)-X
ident("Jenkins |e|^2 = d^2(1-d^2)",ecc.dot(ecc)-d**2*(1-d**2)); ident("Jenkins top height^2 = p sin^2 i = d^2",L[0]**2+L[1]**2-d**2)
ident("Jenkins perihelion on the node line",ecc[2]); ident("Jenkins a=1",(2-V.dot(V))-1)
# Hopf circles in the same planes: |x|^2-2c.x=1, c=(z x n)/cos i -> (r-1/r)/2=tan(heading)
ident("Hopf: (z x n).u/cos i = tan(heading), as z.T=cos(lat) sin(al), cos i=cos(lat) cos(al)",sp.cos(be)*sp.sin(al)/(sp.cos(be)*sp.cos(al))-sp.tan(al))

def prove(name,*neg):
    global ok; S=z3.Solver(); S.set("timeout",120000); S.add(*neg); r=S.check(); ok&=(r==z3.unsat)
    print(("OK   z3 proof : " if r==z3.unsat else "NOT PROVED (%s): "%r)+name)
R=z3.Reals
E1,E2,S1,S2,X_,Y_=R('E1 E2 S1 S2 X Y')
prove("nested ellipses: E1<E2, S1<S2 => no common point (gives Theorems 1 and 2)",0<E1,E1<E2,0<S1,S1<S2,
      X_*X_*S1*S1+Y_*Y_*E1*E1==E1*E1*S1*S1, X_*X_*S2*S2+Y_*Y_*E2*E2==E2*E2*S2*S2)
n1,n2,n3,m1,m2,m3,a,bb=R('n1 n2 n3 m1 m2 m3 a b')
prove("core in vectors: n,m unit, both tilts<90, point x=(a,0,b)!=0 on both planes, same z.T => n=m",
      n1*n1+n2*n2+n3*n3==1,m1*m1+m2*m2+m3*m3==1,n3>0,m3>0,a>=0,a*a+bb*bb==1,n1*a+n3*bb==0,m1*a+m3*bb==0,
      n2*a==m2*a, z3.Or(n1!=m1,n2!=m2,n3!=m3))
prove("shell: |c|<cos(lat) => heading with cos i>0 exists (existence)",0<a,a<=1,X_*X_<a*a,z3.ForAll([Y_],z3.Not(z3.And(Y_>0,X_*X_+Y_*Y_==a*a))))
c1,c2,g=R('c1 c2 g')
prove("node gap never zero: cos i1,cos i2>0, n1.n2<1",c1>0,c2>0,g<1,(c1+c2)*(1-g)==0)
D1,D2=R('D1 D2')
prove("Jenkins below sqrt(1/2): size d^2(1-d^2) grows",0<=D1,D1<D2,D2<=0.5,D1*(1-D1)>=D2*(1-D2))
prove("Jenkins above: d and sqrt(1-d^2) always have equal e (they touch on the node line)",0<D1,D1<1,D1*(1-D1)!=(1-D1)*(1-(1-D1)))
FF,s1,s2=R('FF s1 s2')
prove("same a, e=F sin i, F^2<=1/2: top height^2=(1-F^2 s^2)s^2 grows up to 90 deg",0<FF,FF*FF<=0.5,0<=s1,s1<s2,s2<=1,(1-FF*FF*s1*s1)*s1*s1>=(1-FF*FF*s2*s2)*s2*s2)
prove("same a: rule (E1<E2 and H1<H2) sufficient, any E,H",0<E1,E1<E2,E2<1,0<S1,S1<S2,X_*X_*S1*S1+Y_*Y_*E1*E1==E1*E1*S1*S1,X_*X_*S2*S2+Y_*Y_*E2*E2==E2*E2*S2*S2)
prove("necessary: E1<E2, S1>S2 => the two ellipses DO meet",0<E1,E1<E2,0<S2,S2<S1,
      z3.ForAll([X_,Y_],z3.Not(z3.And(X_*S1*S1+Y_*E1*E1==E1*E1*S1*S1,X_*S2*S2+Y_*E2*E2==E2*E2*S2*S2,X_>=0,Y_>=0))))
print("ALL PROVED" if ok else "SOMETHING OPEN")
