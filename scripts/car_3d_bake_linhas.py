import json,struct,sys,time,numpy as np,DracoPy,fast_simplification,xatlas
from scipy import sparse,ndimage as nd
from scipy.spatial import cKDTree
from PIL import Image
# Uso: python car_3d_bake_linhas.py <malha_pesada.glb> <faces_leves> [resolucao=4096]
# Escreve linhas.webp e leve.glb no diretório atual.
T0=time.time()
R = int(sys.argv[3]) if len(sys.argv) > 3 else 4096
b=open(sys.argv[1],'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);bin=b[28+n:]
bv=j['bufferViews'][j['meshes'][0]['primitives'][0]['extensions']['KHR_draco_mesh_compression']['bufferView']]
m=DracoPy.decode(bin[bv.get('byteOffset',0):][:bv['byteLength']]);del b,bin
P=np.asarray(m.points,np.float32);F=np.asarray(m.faces,np.int32);del m
# junta vertices duplicados
_,first,inv=np.unique(np.round(P,5),axis=0,return_index=True,return_inverse=True);P=P[first];F=inv.ravel()[F].astype(np.int32)
F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]
print('alta',len(F),'tris',len(P),'verts',flush=True)
def vnormals(P,F):
    fn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]])
    N=np.stack([np.bincount(F.ravel(),np.repeat(fn[:,k],3),len(P)) for k in range(3)],1).astype(np.float32)
    return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
N=vnormals(P,F)
# vincos: diferenca entre a normal quase original e a normal muito alisada
i=np.concatenate([F[:,0],F[:,1],F[:,2]]);k=np.concatenate([F[:,1],F[:,2],F[:,0]])
A=sparse.csr_matrix((np.ones(len(i),np.float32),(i,k)),shape=(len(P),)*2);del i,k
A=A+sparse.identity(len(P),np.float32,format='csr');A=sparse.diags((1/np.asarray(A.sum(1)).ravel()).astype(np.float32))@A
S=N.copy()
for it in range(40):
    S=A@S
    if it==1: small=S/(np.linalg.norm(S,axis=1,keepdims=True)+1e-12)
S/=np.linalg.norm(S,axis=1,keepdims=True)+1e-12
line=np.linalg.norm(small-S,axis=1);del A,S,small
line=np.clip((line-.09)/.35,0,1);print('vincos ok',round(time.time()-T0),'s',flush=True)
LP,LF=fast_simplification.simplify(P,F,target_count=int(sys.argv[2]));LP=LP.astype(np.float32);LF=LF.astype(np.int32)
LN=vnormals(LP,LF)
atlas=xatlas.Atlas();atlas.add_mesh(LP,LF,LN);po=xatlas.PackOptions();po.resolution=R;po.padding=4;atlas.generate(pack_options=po)
vm,UF,UV=atlas[0];QP=LP[vm];QN=LN[vm];print('leve',len(UF),'tris',round(time.time()-T0),'s atlas',atlas.width,atlas.height,'res',R,flush=True)
# bake: posicao 3D de cada texel -> valor do vinco no ponto mais proximo da malha pesada
tex=np.zeros((R,R),np.float32);done=np.zeros((R,R),bool)
T=UV[UF]*(R-1);tree=cKDTree(P,balanced_tree=False)
pos=[];pix=[]
for t,f in zip(T,UF):
    x0,y0=np.floor(t.min(0)).astype(int);x1,y1=np.ceil(t.max(0)).astype(int)
    xs,ys=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1));xs=xs.ravel();ys=ys.ravel()
    d=(t[1,1]-t[2,1])*(t[0,0]-t[2,0])+(t[2,0]-t[1,0])*(t[0,1]-t[2,1])
    if abs(d)<1e-9: continue
    a=((t[1,1]-t[2,1])*(xs-t[2,0])+(t[2,0]-t[1,0])*(ys-t[2,1]))/d
    c=((t[2,1]-t[0,1])*(xs-t[2,0])+(t[0,0]-t[2,0])*(ys-t[2,1]))/d
    w=np.stack([a,c,1-a-c],1);ins=(w>=-.02).all(1)
    if ins.any(): pos.append(w[ins]@QP[f]);pix.append(ys[ins]*R+xs[ins])
pos=np.concatenate(pos).astype(np.float32);pix=np.concatenate(pix)
_,nn=tree.query(pos,k=4,workers=-1);tex.ravel()[pix]=line[nn].max(1);done.ravel()[pix]=True
near=nd.distance_transform_edt(~done,return_distances=False,return_indices=True);tex=tex[tuple(near)]
Image.fromarray((tex*255).astype(np.uint8),'L').save('linhas.webp',quality=82)
# GLB leve (sem compressao; o Draco e aplicado a seguir)
blobs=[QP.astype('<f4').tobytes(),QN.astype('<f4').tobytes(),UV.astype('<f4').tobytes(),UF.astype('<u4').tobytes()]
views=[];off=0
for x in blobs: views.append({'buffer':0,'byteOffset':off,'byteLength':len(x)});off+=len(x)
g={'asset':{'version':'2.0'},'buffers':[{'byteLength':off}],'bufferViews':views,'accessors':[
 {'bufferView':0,'componentType':5126,'count':len(QP),'type':'VEC3','min':QP.min(0).tolist(),'max':QP.max(0).tolist()},
 {'bufferView':1,'componentType':5126,'count':len(QN),'type':'VEC3'},{'bufferView':2,'componentType':5126,'count':len(UV),'type':'VEC2'},
 {'bufferView':3,'componentType':5125,'count':UF.size,'type':'SCALAR'}],
 'meshes':[{'primitives':[{'attributes':{'POSITION':0,'NORMAL':1,'TEXCOORD_0':2},'indices':3}]}],'nodes':[{'mesh':0}],'scenes':[{'nodes':[0]}],'scene':0}
js=json.dumps(g).encode();js+=b' '*(-len(js)%4);bb=b''.join(blobs)
open('leve.glb','wb').write(struct.pack('<4sII',b'glTF',2,28+len(js)+len(bb))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(bb),b'BIN\0')+bb)
print('total',round(time.time()-T0),'s')
