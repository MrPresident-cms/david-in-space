import numpy as np
"""share of the beam that lands on one fixed field, plate of N x N, evenly lit, 5.8 GHz, field round, 6.2 km wide; the ground sees the field tilted? no: straight from above (simple)"""
lam=.0517; R=3.75e7
def share(N,D=6200.,W1=205.5):
    W=N*W1; n=801; x=np.linspace(-D/2,D/2,n); X,Y=np.meshgrid(x,x); q=X*X+Y*Y<=(D/2)**2; p=(np.sinc(W*X/lam/R)*np.sinc(W*Y/lam/R))**2*(W/lam/R)**2; d=x[1]-x[0]; return float((p*q).sum()*d*d),float((W/lam/R)**2)
if __name__=='__main__':
    for N in(1,2,3,4,5): print(N,share(N))
