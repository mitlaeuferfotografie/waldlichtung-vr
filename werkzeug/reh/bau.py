import sys,os;sys.path.insert(0,'.')
import bpy,bmesh,numpy as np,openvdb as vdb
from form import *
D=np.concatenate([np.load(f'feld{i}.npy') for i in range(4)],1);np.save('feld.npy',D);nx=D.shape[0]
g=vdb.FloatGrid(background=1.);g.copyFromArray(np.clip(np.concatenate([D[::-1],D],0),-.02,.02));P,Q=g.convertToQuads(isovalue=0.)
P=P*H+np.array([-(nx-.5)*H,-.015,-.70])
for x in list(bpy.data.objects):bpy.data.objects.remove(x)
def ob(n,P,F):
    m=bpy.data.meshes.new(n);m.from_pydata([tuple(q) for q in np.asarray(P).tolist()],[],[tuple(int(i) for i in f) for f in F]);m.validate();m.update();m.shade_smooth();x=bpy.data.objects.new(n,m);bpy.context.scene.collection.objects.link(x);return x
def act(o):
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
print('Mitte',np.abs(P[:,0]).min())
keep=P[:,0]>-1e-4;ix=-np.ones(len(P),int);ix[keep]=np.arange(keep.sum());Qh=[ix[q] for q in Q if keep[q].all()];Ph=P[keep];Ph[np.abs(Ph[:,0])<1e-4,0]=0
o=ob('halb',Ph,Qh)
# Kopf und Körper getrennt vereinfachen (Gewicht 0 = bleibt unberührt), damit beide genug Flächen behalten
act(o)
def kopfmaske():
    Q=np.array([v.co for v in o.data.vertices]);return np.linalg.norm(Q-(HEAD+[0,0,-.07]),axis=1)<.15
def weniger(teil,ziel):
    m0=kopfmaske();m0=m0 if teil=='kopf' else ~m0;g=o.vertex_groups.new(name='g');g.add([int(i) for i in np.nonzero(m0)[0]],1.,'REPLACE');g.add([int(i) for i in np.nonzero(~m0)[0]],0.,'REPLACE')
    ges=sum(len(p.vertices)-2 for p in o.data.polygons);tl=sum(len(p.vertices)-2 for p in o.data.polygons if m0[p.vertices[0]])
    m=o.modifiers.new('d','DECIMATE');m.ratio=(ges-tl+ziel)/ges;m.vertex_group='g';m.vertex_group_factor=1.;bpy.ops.object.modifier_apply(modifier='d');o.vertex_groups.clear()
    print(teil,tl,'->',sum(len(p.vertices)-2 for p in o.data.polygons)-(ges-tl))
KO=int(os.environ.get('KOPF','1300'));RU=int(os.environ.get('RUMPF','3000'))
weniger('rumpf',RU*8);weniger('kopf',KO*3);weniger('rumpf',RU);weniger('kopf',KO)
m=o.modifiers.new('t','TRIANGULATE');bpy.ops.object.modifier_apply(modifier='t')
bm=bmesh.new();bm.from_mesh(o.data)
for v in bm.verts:
    if v.is_boundary:v.co.x=0
bm.to_mesh(o.data);bm.free()
Pn=np.array([v.co for v in o.data.vertices]);k=np.linalg.norm(Pn-(HEAD+[0,0,-.08]),axis=1)<.16;print('halb',len(o.data.polygons),'Kopfpunkte',k.sum(),'von',len(k),'Rand x max',max([abs(v.co.x) for v in o.data.vertices if abs(v.co.x)<.002]or[0]))
# Ohr dazu (rechts), eigene Insel
E,EF,Euv,Es=ear();e=ob('ohr',E,EF);act(e);m=e.modifiers.new('t','TRIANGULATE');bpy.ops.object.modifier_apply(modifier='t')
b=e.data.attributes.new('ohr','FLOAT','POINT');b.data.foreach_set('value',(Es+1).astype(np.float32))
o.data.attributes.new('ohr','FLOAT','POINT')
act(o);e.select_set(True);bpy.ops.object.join()
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=.004,area_weight=.6,correct_aspect=True,scale_to_bounds=False)
bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.average_islands_scale()
bpy.ops.uv.pack_islands(margin=.004,rotate=True);bpy.ops.object.mode_set(mode='OBJECT')
me=o.data;V=np.array([v.co for v in me.vertices]);F=np.array([p.vertices[:] for p in me.polygons]);uv=np.array([l.uv for l in me.uv_layers.active.data]).reshape(-1,3,2)
ohr=np.zeros(len(V),np.float32);me.attributes['ohr'].data.foreach_get('value',ohr)
print('uv',uv.min((0,1)),uv.max((0,1)),'Flaeche',.5*np.abs((uv[:,1,0]-uv[:,0,0])*(uv[:,2,1]-uv[:,0,1])-(uv[:,1,1]-uv[:,0,1])*(uv[:,2,0]-uv[:,0,0])).sum())
# ganze Figur fÃ¼r die Knochen-Gewichte (nur KÃ¶rper)
bd=ohr==0;ix=-np.ones(len(V),int);nb=bd.sum();ix[bd]=np.arange(nb);mid=V[bd][:,0]<1e-5;mi=np.where(mid,np.arange(nb),0);mi[~mid]=nb+np.arange((~mid).sum())
VB=np.vstack([V[bd],V[bd][~mid]*[-1,1,1]]);FB=ix[F[bd[F].all(1)]];full=ob('ganz',VB,np.vstack([FB,mi[FB][:,::-1]]))
J=JOINTS;arm=bpy.data.armatures.new('a');ao=bpy.data.objects.new('a',arm);bpy.context.scene.collection.objects.link(ao);act(ao);bpy.ops.object.mode_set(mode='EDIT')
for n,(p,a,t) in J.items():
    eb=arm.edit_bones.new(n);eb.head=a;eb.tail=t
    if p:eb.parent=arm.edit_bones[p]
    if n.startswith('ohr'):eb.use_deform=False
bpy.ops.object.mode_set(mode='OBJECT');act(full);ao.select_set(True);bpy.context.view_layer.objects.active=ao;bpy.ops.object.parent_set(type='ARMATURE_AUTO')
names=list(J);W=np.zeros((len(VB),len(names)))
for v in full.data.vertices:
    for q in v.groups:W[v.index,names.index(full.vertex_groups[q.group].name)]=q.weight
print('Knie',[ (len(V)) ]);print('ohne Gewicht',(W.sum(1)<1e-3).sum())
WV=np.zeros((len(V),len(names)));WV[bd]=W[:nb];WV[~bd,names.index('ohrR')]=1
np.savez('netz.npz',V=V,F=F,uv=uv,ohr=ohr,W=WV,names=np.array(names))
