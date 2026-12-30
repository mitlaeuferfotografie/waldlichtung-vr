# Fellbilder und GLB: Farbe mit Strähnen entlang der Haarrichtung, Normalenbild im selben Rahmen
import sys,json,struct,time,os;import numpy as np
from PIL import Image
from form import *
t0=time.time();N=int(os.environ.get('BILD','2048'));Z=np.load('netz.npz',allow_pickle=True);V,F,uv,ohr,W=Z['V'],Z['F'],Z['uv'],Z['ohr'],Z['W'];names=[str(n) for n in Z['names']]
D=np.load('feld.npy',mmap_mode='r');D=np.array(D);O=np.array([0,-.015,-.70])
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
nrm=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
def feld(p):
    q=np.empty_like(p);q[:,0]=np.abs(p[:,0])/H-.5;q[:,1:]=(p[:,1:]-O[1:])/H
    neg=q[:,0]<0;q[:,0]=np.where(neg,0,q[:,0]);q=np.clip(q,0,np.array(D.shape)-1.001);i=q.astype(int);f=q-i;r=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1): r=r+D[i[:,0]+a,i[:,1]+b,i[:,2]+c]*(np.abs(1-a-f[:,0])*np.abs(1-b-f[:,1])*np.abs(1-c-f[:,2]))
    return r
def grad(p,e=.003):
    g=np.stack([feld(p+d)-feld(p-d) for d in np.eye(3)*e],-1)
    return nrm(g)
hp=lambda p:p-HEAD
Q=cr(NECK,6)[:,:3]
def flow(p,oh):
    h=hp(p);d=np.zeros_like(p)
    d[:]=(0,-.4,1);d[:,1]-=.6*ss(.72,.55,p[:,1])
    k=np.argmin(((p[:,None]-Q[None])**2).sum(-1),1);T=nrm(np.gradient(Q,axis=0))[k];wn=(ss(.74,.88,p[:,1])*(p[:,2]<-.15))[:,None];d=nrm(d)*(1-wn)+(-T+[0,-.1,.15])*wn
    wh=(ss(-.02,-.06,h[:,2]-.35*np.minimum(h[:,1]+.03,0))*ss(1.05,1.09,p[:,1]))[:,None]; wh=np.maximum(wh,(ss(.06,.0,np.linalg.norm(h-[0,.03,0],axis=1)))[:,None])
    d=nrm(d)*(1-wh)+nrm(np.stack([p[:,0]*0,.25*ss(0,.03,h[:,1])-.15,p[:,0]*0+1],-1))*wh
    wl=(ss(.55,.40,p[:,1]))[:,None];d=nrm(d)*(1-wl)+np.array([0,-1,.12])*wl
    E=rot(*EAR_ROT)@np.array([0,1,0]);d[oh>0]=E
    return d
# Eckpunkte
fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);vn=np.zeros_like(V)
for c in range(3):np.add.at(vn,F[:,c],fn)
vn=nrm(vn);b=ohr==0;g=grad(V[b]);vn[b]=np.where((g*vn[b]).sum(1,keepdims=True)>.3,g,vn[b]);mid=b&(np.abs(V[:,0])<1e-5);vn[mid,0]=0;vn=nrm(vn)
vf=flow(V,ohr);vf[mid,0]=0;vf=nrm(vf-vn*(vf*vn).sum(1,keepdims=True))
# Rastern
px=uv*N;TI=-np.ones((N,N),int);BC=np.zeros((N,N,3),np.float32)
for ring in(3.,0.): # erst mit Rand, dann genau
    for i,t in enumerate(px):
        lo=np.maximum(np.floor(t.min(0)-ring).astype(int),0);hi=np.minimum(np.ceil(t.max(0)+ring).astype(int)+1,N)
        X,Y=np.meshgrid(np.arange(lo[0],hi[0])+.5,np.arange(lo[1],hi[1])+.5);a,b_,c=t;den=(b_[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b_[1]-a[1])
        if abs(den)<1e-9:continue
        u=((X-a[0])*(c[1]-a[1])-(c[0]-a[0])*(Y-a[1]))/den;v=((b_[0]-a[0])*(Y-a[1])-(X-a[0])*(b_[1]-a[1]))/den;w=1-u-v
        L=max(np.linalg.norm(a-b_),np.linalg.norm(b_-c),np.linalg.norm(a-c));hgt=abs(den)/L;m=np.minimum(np.minimum(u,v),w)>=-(ring/hgt+1e-4)
        if ring:m&=(TI[lo[1]:hi[1],lo[0]:hi[0]]<0)
        TI[lo[1]:hi[1],lo[0]:hi[0]][m]=i;BC[lo[1]:hi[1],lo[0]:hi[0]][m]=np.stack([w,u,v],-1)[m]
print('Raster',time.time()-t0,(TI>=0).mean())
M=TI>=0;ti=TI[M];bc=BC[M][...,None];bc=np.clip(bc,-.5,1.5);ip=lambda A:(A[F[ti]]*bc).sum(1)
p=ip(V);n0=nrm(ip(vn));fl=ip(vf);fl=nrm(fl-n0*(fl*n0).sum(1,keepdims=True));bi=np.cross(n0,fl);oh=ohr[F[ti,0]]
isb=oh==0;n=n0.copy();ao=np.ones(len(p));n[isb]=grad(p[isb],.0025)
a=0
for d,wt in((.008,.3),(.02,.35),(.045,.35),(.08,.3)):a=a+wt*np.clip((d-feld(p[isb]+n[isb]*d))/d,0,1)
ao[isb]=np.clip(1-a*.85,.25,1)
# Strähnen: Rauschen im Raum, entlang der Haarrichtung verschmiert
rg=np.random.default_rng(7);vol=rg.random((96,96,96),np.float32)
def lic(q,cell,L,st):
    r=np.zeros(len(q),np.float32);ws=0
    for s in np.linspace(-1,1,st):
        i=np.floor((q+fl*s*L)/cell).astype(np.int32)%96;w=1-abs(s)*.8;r+=w*vol[i[:,0],i[:,1],i[:,2]];ws+=w
    return (r/ws-.5)*np.sqrt(st)*2.6
le=np.where(p[:,1]<.3,.5,1)*np.where(hp(p)[:,2]<-.03,.55,1)*np.where((oh>0),.6,1);le=np.where(p[:,1]>1.0,np.minimum(le,.8),le)
fl_=fl;fl=fl*le[:,None]
s1=lic(p,.0011,.011,14);s2=lic(p+.3,.0035,.02,14);s3=lic(p+.7,.012,.03,8)
e=.0009;dh=lic(p+bi*e,.0022,.012,12)-lic(p-bi*e,.0022,.012,12);fl=fl_;print('Haare',time.time()-t0)
# Farben (linear)
C=lambda *c:np.array(c);FUR,BACK,PALE,WHITE,DARK,SHANK=C(.30,.138,.056),C(.185,.088,.039),C(.42,.31,.20),C(.72,.66,.56),C(.014,.011,.010),C(.29,.175,.095)
x=np.abs(p[:,0]);y=p[:,1];z=p[:,2];h=hp(p);hy,hz=h[:,1],h[:,2];j=s3*.012+s2*.004
mx=lambda c,d,w:c+(d-c)*np.clip(w,0,1)[:,None]
c=np.repeat(FUR[None],len(p),0);tr=ss(.45,.55,y)
c=mx(c,BACK,ss(.35,.95,n[:,1]+j*6)*tr*.85);c=mx(c,FUR*1.18,ss(.70,.60,y+j)*.5)
c=mx(c,PALE,ss(-.25,-.75,n[:,1]+j*5)*ss(.40,.48,y)*(y<.72));c=mx(c,PALE*.95,ss(-.2,-.8,n[:,0]+j*4)*ss(.36,.46,y)*(y<.66)*.85) # Bauch, Innenseiten
c=mx(c,SHANK,ss(.46,.33,y+j));c=mx(c,SHANK*.72,ss(.3,.9,-n[:,2])*ss(.40,.30,y)*.5)
nk=(y>.70)&(z<-.2)&(hz>-.03-.5*(y<1.09));c=mx(c,PALE*.8,nk*ss(.45,.95,-n[:,2]+j*4)*.6)
rm=np.sqrt((x/.074)**2+((y-.672)/np.where(y>.672,.085,.115))**2);c=mx(c,WHITE,ss(1.1,.82,rm+j*7)*ss(.325,.355,z+j))
hd=(h[:,2]<.06)&(y>1.05);hw=hd*ss(.035,-.01,hz+.6*np.maximum(-hy-.03,0))
c=mx(c,C(.235,.145,.080),hw*.9);c=mx(c,C(.135,.085,.05),hw*ss(.5,.95,n[:,1]+j*4)*ss(-.13,-.06,hz)*.8)
c=mx(c,PALE,hw*ss(-.022,-.040,hy-.0*hz+j)*ss(-.02,-.05,hz)*.8)
ey=np.sqrt(((hz+.0555)/1.25)**2+(hy-.0125)**2+(np.maximum(.030-x,0))**2);c=mx(c,PALE,hd*ss(.0235,.0165,ey+j*.3)*.6);c=mx(c,DARK,hd*ss(.0145,.0118,ey))
c=mx(c,C(.05,.035,.026),hd*ss(-.135,-.172,hz+j*.4)*ss(-.034,-.020,hy)*.7)     # dunkle Binde
c=mx(c,WHITE,hd*ss(.0095,.0055,np.sqrt((hz+.176)**2+(hy+.017)**2)+(x<.012)*.01+j*.35)*0) # heller Fleck an der Nase
c=mx(c,WHITE,hd*ss(-.0375,-.0415,hy)*ss(-.11,-.14,hz))                          # Kinn
ml=np.abs(hy+.0385-.10*(hz+.19));c=mx(c,DARK,hd*ss(.0016,.0006,ml)*ss(-.118,-.128,hz)*.9)
nose=hd*ss(-.1805,-.1840,hz+np.maximum(hy+.013,0)*.6+np.maximum(x-.008,0)*.5)*ss(-.0385,-.0365,hy);c=mx(c,DARK*1.3,nose)
hoof=ss(.044,.040,y+j*.15);hoof=np.maximum(hoof,ss(.0095,.0075,np.sqrt((y-.071)**2+np.minimum(np.abs(z+.236),np.abs(z-.375))**2)));c=mx(c,C(.022,.017,.014),hoof)
# Ohr
L=(p-EAR0-HEAD)@rot(*EAR_ROT);lv=L[:,1]/.142;lw=np.interp(lv,[0,.12,.3,.5,.7,.86,.95,1],[.013,.019,.027,.0305,.0265,.0165,.0085,.0012]);er=np.abs(L[:,0])/lw
oi,oa=oh==1,oh==2;c[oi]=mx(mx(np.repeat(C(.40,.31,.235)[None],oi.sum(),0),WHITE*.85,(ss(.35,.9,er[oi]+s2[oi]*.05)*.55)),C(.05,.035,.028),np.maximum(ss(.86,1.,er[oi]+s2[oi]*.04),ss(.86,1,lv[oi]))*.9)
c[oa]=mx(np.repeat(C(.20,.125,.075)[None],oa.sum(),0),C(.05,.035,.028),np.maximum(ss(.78,1.,er[oa]),ss(.8,1.,lv[oa]))*.8);ao[oi]=1-.6*ss(.45,.0,lv[oi])
sm=1-np.maximum(nose,hoof)*.9;amp=np.where(oh==1,.45,np.where(hd,.75,1))*sm
c=c*np.exp(amp*(s1*.20+s2*.17+s3*.10))[:,None];c=mx(c,c*1.25+.012,sm*ss(.5,1.6,s1)*.35)
c*=(1-(1-ao)*.75)[:,None]
rauh=np.where(nose>.5,.35,np.where(hoof>.5,.45,.9))
# Normalen im Rahmen (Haarrichtung, quer, Haut)
nn=nrm(n-bi*(dh*.16*sm*np.where(hd,.6,1))[:,None]+fl*(s1*.03*sm)[:,None]);q=np.stack([(nn*fl).sum(1),(nn*bi).sum(1),(nn*n0).sum(1)],-1);q[:,2]=np.maximum(q[:,2],.25);q=nrm(q)
srgb=lambda v:np.where(v<.0031308,v*12.92,1.055*np.clip(v,1e-6,1)**(1/2.4)-.055)
A=np.empty((N,N,3));A[:]=srgb(FUR);A[M]=srgb(np.clip(c,0,1));B=np.empty((N,N,3));B[:]=(.5,.5,1);B[M]=np.stack([q[:,0]*.5+.5,q[:,1]*.5+.5,rauh],-1)
A=Image.fromarray((np.clip(A,0,1)*255+.5).astype(np.uint8));B=Image.fromarray((np.clip(B,0,1)*255+.5).astype(np.uint8))
A.save('reh.webp',quality=86,method=5);B.save('reh_n.webp',quality=84,method=5);A.save('reh.png');B.save('reh_n.png');print('Bilder',time.time()-t0,[os.path.getsize(f)//1024 for f in('reh.webp','reh_n.webp')])
# Haarlängen je Punkt
hv=hp(V);X=np.abs(V[:,0]);Y=V[:,1];ZZ=V[:,2];hl=.013+.010*ss(.34,.39,ZZ)*(Y>.55);hl=np.where(Y<.52,np.minimum(hl,.012*ss(.33,.50,Y)),hl)
kopf=np.linalg.norm(hv-[0,-.01,-.06],axis=1)<.15;hk=.0065*ss(-.15,-.10,hv[:,2]);ed=np.sqrt(((hv[:,2]+.0555)/1.25)**2+(hv[:,1]-.0125)**2);hk*=np.where(X>.028,ss(.013,.021,ed),1)
w=ss(.02,-.03,hv[:,2]);hl=np.where(kopf&(Y>1.04),hl*(1-w)+hk*w,hl);hl[ohr==1]=.0045;hl[ohr==2]=.004;hl[hl<.0008]=0
# spiegeln, an uv-Nähten teilen
key={};vi=[];tri=[]
for f,t in zip(F,uv):
    r=[]
    for a,q_ in zip(f,t):
        k=(int(a),round(q_[0]*65535),round(q_[1]*65535))
        if k not in key:key[k]=len(vi);vi.append(k)
        r.append(key[k])
    tri.append(r)
vi=np.array(vi);tri=np.array(tri);a=vi[:,0];S=lambda A:np.vstack([A[a],A[a]*[-1,1,1]]);nv=len(a)
Wm=W.copy();sw=[names.index(n[:-1]+{'L':'R','R':'L'}[n[-1]]) if n[-1] in'LR' else i for i,n in enumerate(names)];WW=np.vstack([W[a],W[a][:,sw]])
o4=np.argsort(-WW,1)[:,:4];w4=np.take_along_axis(WW,o4,1);w4/=w4.sum(1,keepdims=True);w8=np.round(w4*255).astype(int);w8[:,0]+=255-w8.sum(1);o4[w8==0]=0
I=np.vstack([tri,tri[:,::-1]+nv]).astype(np.uint16).ravel()
acc=[];buf=b''
def add(arr,ct,ty,norm=False,tgt=34962,mm=False):
    global buf
    buf+=b'\0'*(-len(buf)%4);v=dict(buffer=0,byteOffset=len(buf),byteLength=arr.nbytes,target=tgt)
    if tgt==34962:v['byteStride']=arr.itemsize*arr.shape[1]
    views.append(v);buf+=arr.tobytes();q=dict(bufferView=len(views)-1,componentType=ct,count=len(arr),type=ty)
    if norm:q['normalized']=True
    if mm:q['min']=arr.min(0).tolist();q['max']=arr.max(0).tolist()
    acc.append(q);return len(acc)-1
views=[];sh=lambda A:np.round(np.clip(A,-1,1)*32767).astype(np.int16);pad=lambda A,v:np.hstack([A,np.full((len(A),1),v)])
at=dict(POSITION=add(S(V).astype(np.float32),5126,'VEC3',mm=True),NORMAL=add(pad(sh(S(vn)),0).astype(np.int16)[:,:4],5122,'VEC4',True),
 TANGENT=add(np.hstack([sh(S(vf)),np.vstack([np.full((nv,1),32767),np.full((nv,1),-32767)])]).astype(np.int16),5122,'VEC4',True),
 TEXCOORD_0=add(np.vstack([vi[:,1:]]*2).astype(np.uint16),5123,'VEC2',True),_HAAR=add(np.concatenate([hl[a]]*2).astype(np.float32)[:,None],5126,'SCALAR'),
 JOINTS_0=add(o4.astype(np.uint8),5121,'VEC4'),WEIGHTS_0=add(w8.astype(np.uint8),5121,'VEC4',True))
acc[at['NORMAL']]['type']='VEC3';views[acc[at['NORMAL']]['bufferView']]['byteStride']=8
ii=add(I,5123,'SCALAR',tgt=34963);par=[names.index(JOINTS[n][0]) if JOINTS[n][0] else -1 for n in names]
G=dict(asset=dict(version='2.0',generator='reh back.py'),extensionsUsed=['KHR_mesh_quantization'],extensionsRequired=['KHR_mesh_quantization'],scene=0,scenes=[dict(nodes=[0])],
 nodes=[dict(mesh=0,name='reh',extras=dict(knochen=[[n,pa,*[round(float(v),4) for v in JOINTS[n][1]]] for n,pa in zip(names,par)],kopf=HEAD.tolist(),ohr=list(EAR_ROT)))],meshes=[dict(primitives=[dict(attributes=at,indices=ii)])],accessors=acc,bufferViews=views,buffers=[dict(byteLength=len(buf))])
js=json.dumps(G,separators=(',',':')).encode();js+=b' '*(-len(js)%4);buf+=b'\0'*(-len(buf)%4)
open('reh.glb','wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(buf))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(buf),0x004E4942)+buf)
print('Punkte',nv*2,'Dreiecke',len(I)//3,'KB',os.path.getsize('reh.glb')//1024,'Zeit',time.time()-t0)
