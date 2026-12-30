# erst grob, dann fein nur nahe der Haut (rund 10x schneller)
import sys;from form import *
i,n=int(sys.argv[1]),int(sys.argv[2]);nx,ny,nz=76,506,470;x=(np.arange(nx)+.5)*H;y=np.arange(ny)*H-.015;z=np.arange(nz)*H-.70
a,b=ny*i//n,ny*(i+1)//n;y=y[a:b];c=.01
g=[np.arange(v[0],v[-1]+c*1.01,c) for v in(x,y,z)];K=body(np.stack(np.meshgrid(*g,indexing='ij'),-1));A=K
for ax,(v,gg) in enumerate(zip((x,y,z),g)):
    t=(v-gg[0])/c;j=np.minimum(t.astype(int),len(gg)-2);f=(t-j).reshape([-1 if k==ax else 1 for k in range(3)]);A=np.take(A,j,ax)*(1-f)+np.take(A,j+1,ax)*f
A=A.astype(np.float32);I=np.nonzero(np.abs(A)<.016);P=np.stack([x[I[0]],y[I[1]],z[I[2]]],-1);r=np.empty(len(P),np.float32)
o=np.argsort(np.floor(P[:,2]/.05)*1000+np.floor(P[:,1]/.05),kind='stable')
for k in range(0,len(P),40000):r[o[k:k+40000]]=body(P[o[k:k+40000]])
A[I]=r;np.save(f'feld{i}.npy',A)
