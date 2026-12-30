# Reh aus einem Guss. Achsen wie in der Waldlichtung: x = rechts, y = oben, Blick nach -z. Meter.
import numpy as np, math, os
H=float(os.environ.get('RASTER','0.0025'))
def cr(P,n):
    P=np.array(P,float); out=[]
    Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]])
    for i in range(1,len(Q)-2):
        for t in np.arange(n)/n:
            a,b,c,d=Q[i-1],Q[i],Q[i+1],Q[i+2]
            out.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    out.append(P[-1]); return np.array(out)
def smin(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
def seg_d(p,A,B):
    a,b=A[:3],B[:3]; ab=b-a; L=np.dot(ab,ab); t=np.clip(((p-a)@ab)/L,0,1)[...,None]
    q=p-(a+ab*t); w=A[3]+(B[3]-A[3])*t[...,0]; h=A[4]+(B[4]-A[4])*t[...,0]
    T=ab/math.sqrt(L); X=np.array([1.,0,0]); X=X-T*T[0]; X/=np.linalg.norm(X); Y=np.cross(T,X); m=np.minimum(w,h)
    u,v,c=q@X,q@Y,q@T
    k0=np.sqrt((u/w)**2+(v/h)**2+(c/m)**2)+1e-9; k1=np.sqrt((u/w**2)**2+(v/h**2)**2+(c/m**2)**2)+1e-9
    return k0*(k0-1)/k1
def ell(p,c,r):
    q=p-np.array(c); r=np.array(r); k0=np.sqrt(((q/r)**2).sum(-1))+1e-9; k1=np.sqrt(((q/r**2)**2).sum(-1))+1e-9; return k0*(k0-1)/k1
HEAD=np.array([0,1.145,-.46])
TRUNK=[(0,.655,-.385,.028,.04),(0,.66,-.35,.062,.095),(0,.655,-.27,.092,.143),(0,.655,-.17,.106,.15),(0,.652,-.05,.114,.146),(0,.655,.08,.114,.135),(0,.683,.2,.103,.116),(0,.70,.29,.096,.106),(0,.703,.345,.08,.09),(0,.70,.38,.056,.066),(0,.697,.40,.02,.028)]
NECK=[(0,.70,-.23,.07,.125),(0,.80,-.31,.06,.10),(0,.92,-.375,.047,.073),(0,1.04,-.428,.040,.056),(0,1.12,-.452,.037,.047)]
HD=[(0,.008,.045,.026,.028),(0,.011,.018,.040,.043),(0,.008,-.02,.0455,.047),(0,.001,-.052,.043,.0455),(0,-.0067,-.087,.0335,.0407),(0,-.014,-.12,.0258,.0355),(0,-.0198,-.15,.0222,.0302),(0,-.0233,-.175,.0212,.0252),(0,-.0255,-.19,.0172,.0195),(0,-.0265,-.198,.008,.009)]
SHO=[(.052,.745,-.19,.030,.062),(.066,.68,-.245,.036,.06),(.072,.61,-.295,.036,.048),(.068,.55,-.235,.032,.048),(.062,.46,-.24,.0215,.031),(.059,.385,-.246,.0155,.0205),(.058,.335,-.25,.0165,.0195),(.058,.30,-.25,.0135,.0155)]
FORE=[(.058,.30,-.25,.0132,.0152),(.058,.2,-.249,.0092,.0122),(.058,.12,-.249,.0098,.013),(.058,.09,-.25,.0135,.0152),(.058,.055,-.263,.0112,.0125),(.058,.04,-.27,.0125,.014)]
HAU=[(.044,.72,.265,.052,.095),(.060,.625,.275,.054,.118),(.070,.535,.238,.042,.090),(.069,.465,.252,.030,.058),(.065,.405,.31,.0195,.034),(.062,.345,.366,.0152,.0225),(.062,.30,.372,.0125,.0175)]
HIND=[(.062,.30,.372,.0125,.0172),(.062,.2,.37,.0098,.0135),(.062,.12,.366,.0102,.0135),(.062,.09,.363,.0138,.0158),(.062,.055,.348,.0115,.0128),(.062,.04,.341,.0128,.0143)]
def body(p,ears=False):
    """Abstand zur Haut; p (...,3), linke Seite wird gespiegelt"""
    p=p.copy(); p[...,0]=np.abs(p[...,0]); D=np.full(p.shape[:-1],1.,np.float64)
    def put(fn,lo,hi,k,sub=False,pad=.05):
        nonlocal D
        lo=np.array(lo)-pad; hi=np.array(hi)+pad
        M=np.all((p>=lo)&(p<=hi),-1)
        if not M.any(): return
        d=fn(p[M]); D[M]=smax(D[M],-d,k) if sub else smin(D[M],d,k)
    def sweep(P,k,n=4,off=0):
        Q=cr(P,n); Q[:,:3]+=off; r=max(Q[:,3].max(),Q[:,4].max())
        # erst die Kette für sich, dann einmal weich mit dem Körper verbinden
        def f(x):
            d=np.full(len(x),1.)
            for a,b in zip(Q[:-1],Q[1:]): d=np.minimum(d,seg_d(x,a,b))
            return d
        put(f,Q[:,:3].min(0)-r,Q[:,:3].max(0)+r,k)
    E=lambda c,r,k,sub=False:put(lambda x:ell(x,c,r),np.array(c)-r,np.array(c)+r,k,sub)
    sweep(TRUNK,.001,8); sweep(NECK,.07,8)
    sweep(SHO,.03,8); sweep(HAU,.05,8)
    E((0,.60,-.345),(.045,.055,.05),.03)             # Brustbein
    E((.034,.785,-.17),(.02,.028,.07),.03)           # Widerrist
    E((.03,.79,.24),(.032,.018,.07),.045)             # Hüfthöcker
    E((.024,.70,-.375),(.012,.10,.014),.02)          # Halsmuskel zur Brust
    sweep(FORE,.006); sweep(HIND,.006)
    sweep([(.064,.46,.322,.008,.012),(.063,.40,.360,.0075,.011),(.062,.350,.392,.0088,.0095),(.062,.31,.383,.0072,.008)],.022) # Achillessehne, Fersenbein
    for z,dz in((-.27,-1),(.341,-1)):
        x0=.058 if z<0 else .062
        for s in(-1,1): # zwei Schalen
            put(lambda q:smax(seg_d(q,np.array([x0+s*.0068,.036,z,.0085,.0125]),np.array([x0+s*.0072,.006,z-.017,.009,.0165])),-q[...,1]+0.0005,.002),(x0-.02,-.01,z-.05),(x0+.02,.06,z+.02),.0025)
            E((x0+s*.0085,.071,z+.031),(.0045,.0075,.0055),.004) # Afterklauen
    sweep(HD,.03,8,HEAD)
    h=lambda *c:HEAD+np.array(c)
    E(h(.0335,.031,-.044),(.012,.0085,.021),.012)      # Augenbraue
    E(h(.029,-.020,-.012),(.016,.028,.034),.018)       # Kaumuskel
    E(h(.008,.008,-.10),(.010,.010,.05),.02)         # Nasenbein
    E(h(.011,-.044,-.155),(.009,.0085,.028),.01)       # Unterkiefer
    E(h(.032,-.004,-.075),(.008,.006,.022),.012)       # Jochbein
    E(h(.033,.046,.012),(.013,.016,.013),.014)         # Ohransatz
    E(h(.0505,.0125,-.055),(.0115,.0098,.0145),.004,True) # Augenhöhle
    E(h(.0125,-.0215,-.1975),(.0045,.0035,.006),.003,True)  # Nüstern
    return D
def field():
    nx,ny,nz=[round(v*.0025/H) for v in(76,506,470)]; x=(np.arange(nx)+.5)*H; y=np.arange(ny)*H-.015; z=np.arange(nz)*H-.70
    D=np.empty((nx,ny,nz),np.float32)
    for j in range(0,ny,46):
        G=np.stack(np.meshgrid(x,y[j:j+46],z,indexing='ij'),-1); D[:,j:j+46]=body(G)
    return D,np.array([x[0],y[0],z[0]])

def rot(rx,ry,rz): # Reihenfolge XYZ wie in three.js
    a,b,c=np.cos([rx,ry,rz]); d,e,f=np.sin([rx,ry,rz])
    return np.array([[1,0,0],[0,a,-d],[0,d,a]])@np.array([[b,0,e],[0,1,0],[-e,0,b]])@np.array([[c,-f,0],[f,c,0],[0,0,1]])
EAR0=np.array([.036,.043,.014]); EAR_ROT=(.22,.25,-.72)
def ear(nu=9,nv=17):
    """rechtes Ohr als geschlossene Tüte: Vorder- und Rückseite; liefert Punkte, Flächen, uv, Seite (0 innen, 1 außen)"""
    V=np.linspace(0,1,nv); w=np.interp(V,[0,.12,.3,.5,.7,.86,.95,1],[.013,.019,.027,.0305,.0265,.0165,.0085,.0012]); L=.142
    cup=np.interp(V,[0,.25,.6,1],[1.9,1.35,.75,.2]); P=[];F=[];S=[];UV=[]
    for side in(0,1):
        b=len(P)
        for j,v in enumerate(V):
            for i in range(nu):
                a=(i/(nu-1)*2-1); th=a*cup[j]; R=w[j]/max(math.sin(min(cup[j],1.57)),.2)
                x=R*math.sin(th); z=-R*(1-math.cos(th)); t=.0022*(1-a*a)**.5*(1-v*.6) if abs(a)<1 else 0
                n=np.array([math.sin(th),0,math.cos(th)])
                q=np.array([x,v*L,z+.010*(1-v)**2+.018*v*v])+n*(t if side else -t*.6)
                P.append(q);S.append(side);UV.append((i/(nu-1),v))
        for j in range(nv-1):
            for i in range(nu-1):
                q=[b+j*nu+i,b+j*nu+i+1,b+(j+1)*nu+i+1,b+(j+1)*nu+i]; F.append(q if side else q[::-1])
    P=np.array(P)@rot(*EAR_ROT).T+EAR0+HEAD
    return P,F,np.array(UV),np.array(S)
# Knochen: Name -> (Eltern, Anfang, Ende). Drehpunkte wie die bisherigen Gelenke
JOINTS={'rumpf':(None,(0,.68,.30),(0,.68,.0)),'brust':('rumpf',(0,.68,0),(0,.70,-.24)),
 'hals1':('brust',(0,.76,-.30),(0,.90,-.366)),'hals2':('hals1',(0,.90,-.366),(0,1.03,-.42)),'hals3':('hals2',(0,1.03,-.42),(0,1.145,-.46)),
 'kopf':('hals3',(0,1.145,-.46),(0,1.12,-.655)),'ohrL':('kopf',tuple(EAR0*[-1,1,1]+HEAD),tuple(EAR0*[-1,1,1]+HEAD+[-.08,.1,0])),'ohrR':('kopf',tuple(EAR0+HEAD),tuple(EAR0+HEAD+[.08,.1,0]))}
for _s,_n in((-1,'L'),(1,'R')):
    JOINTS['vo'+_n]=('brust',(_s*.062,.62,-.25),(_s*.058,.325,-.25)); JOINTS['vu'+_n]=('vo'+_n,(_s*.058,.325,-.25),(_s*.058,.088,-.25)); JOINTS['vf'+_n]=('vu'+_n,(_s*.058,.088,-.25),(_s*.058,.01,-.28))
    JOINTS['ho'+_n]=('rumpf',(_s*.062,.68,.27),(_s*.062,.325,.37)); JOINTS['hu'+_n]=('ho'+_n,(_s*.062,.325,.37),(_s*.062,.088,.363)); JOINTS['hf'+_n]=('hu'+_n,(_s*.062,.088,.363),(_s*.062,.01,.33))
