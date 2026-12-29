"""Bake the distant tree impostors in Blender. Full 3D near trees are built by trees.js.
blender -b -t 4 --python tools/bake_trees.py -- 0 1 2 3 4 5 6 7
"""
import bpy, math, sys, os, random
from mathutils import Vector
from math import sin,cos,pi
P=os.path.abspath('raw/trees')
os.makedirs(P,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES'
sc.cycles.samples=6
sc.cycles.max_bounces=2
sc.cycles.transparent_max_bounces=24
sc.cycles.use_denoising=False
sc.cycles.use_adaptive_sampling=True
sc.render.film_transparent=True
sc.render.resolution_x=sc.render.resolution_y=896
sc.render.resolution_percentage=100
sc.render.image_settings.file_format='PNG'
sc.render.image_settings.color_mode='RGBA'
sc.render.image_settings.color_depth='8'
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
sc.view_settings.exposure=.5
world=bpy.data.worlds.new('Overcast')
sc.world=world
world.use_nodes=True
world.node_tree.nodes.get('Background').inputs[0].default_value=(.82,.91,1.,1.)
world.node_tree.nodes.get('Background').inputs[1].default_value=.92
bpy.ops.object.camera_add(location=(0,-50,6.1),rotation=(pi/2,0,0))
cam=bpy.context.object
sc.camera=cam
cam.data.type='ORTHO'
cam.data.ortho_scale=13
for rot,en in [((.51,.27,-.8),2.3),((.3,.5,1.3),.52)]:
 bpy.ops.object.light_add(type='SUN',rotation=rot)
 bpy.context.object.data.energy=en
 bpy.context.object.data.angle=.3

def material(name,color,leaves=False):
 m=bpy.data.materials.new(name);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF')
 p.inputs['Base Color'].default_value=(*color,1)
 p.inputs['Roughness'].default_value=.85
 if leaves:p.inputs['Specular IOR Level'].default_value=.15
 return m

mats=[material('Oak',(.111,.078,.052)),material('Birch',(.55,.53,.49)),material('Pine',(.117,.079,.053))]
palettes=[[(.081,.167,.022),(.143,.24,.041),(.18,.28,.05),(.068,.135,.015)],[(.11,.204,.026),(.21,.32,.052),(.145,.26,.033),(.09,.17,.025)],[(.048,.136,.021),(.13,.21,.03),(.084,.179,.032),(.052,.15,.038)],[(.025,.097,.046),(.051,.128,.052),(.044,.109,.043),(.023,.062,.032)],[(.07,.145,.02),(.132,.193,.038),(.19,.254,.029),(.07,.17,.036)]]
for p in palettes:
 for col in p:mats.append(material('leaf',col,True))
def basis(axis):
 u=axis.normalized().orthogonal().normalized()
 v=axis.normalized().cross(u).normalized()
 return u,v

def segment(a,b,r,s,n=5,col=0):
 u,v=basis(b-a)
 base=len(verts)
 for i in range(n):
  t=2*pi*i/n;d=cos(t)*u+sin(t)*v
  verts.extend([a+r*d,b+s*d])
 for i in range(n):
  j=base+i*2;k=base+(i+1)%n*2
  faces.append((j,k,k+1,j+1));indices.append(col)
def leaf(p,axis,r,col):
 u,v=basis(axis)
 t=random.random()*2*pi
 w=(cos(t)*u+sin(t)*v)*r
 h=axis.normalized()*r
 i=len(verts)
 verts.extend([p-w*.72,p+h*1.35-w*.52,p+h*1.87,p+h*1.2+w*.73,p+w*.71,p-h*.36])
 faces.append(tuple(range(i,i+6)));indices.append(col)
def vec(a,b):return Vector((cos(a)*cos(b),sin(a)*cos(b),sin(b)))
rr=random.uniform
def foliage(k,p,u,ss=1):
 t=rr(0,6.28);cl=3+k*4
 for j in range(13 if k!=3 else 22):
  t+=2.399
  d=vec(t,rr(-.96,1.07))
  at=p+u*(j/13-.36)*.3*ss+d*rr(.01,.263)*ss
  leaf(at,d+u*.36,rr(.048,.108)*ss if k!=3 else rr(.034,.092),cl+random.randrange(4))
def branch(k,p,axis,length,r,level,t):
 end=p+axis*length
 middle=p+axis*length*.54+vec(t*3,rr(-.52,.52))*length*.135
 segment(p,middle,r,r*.79,6 if level>1 else 4,1 if k==1 and level>1 else 0)
 segment(middle,end,r*.79,r*.5,5 if level>1 else 3,1 if k==1 and level>1 else 0)
 if level<=1:
  for i in range(3 if k!=3 else 4):
   foliage(k,p+axis*(i+1)/3*length,axis,1.06 if k==0 else .9)
 if level<=0:return
 n=4 if level==2 else 3
 for i in range(n):
  t+=2.4
  t1=t+rr(-.36,.36)
  a=vec(t1,rr(-.52,1.37) if k!=3 else rr(-1.04,.57))
  d=axis*.48+a*.89
  d.z+=.13 if k not in (1,3) else -.19
  if k==2:d.z+=.34
  loc=p.lerp(end,(i+rr(.65,1))/n)
  branch(k,loc,d.normalized(),length*rr(.46,.79),r*.54,level-1,t1)

def make(k):
 global verts,faces,indices
 verts=[];faces=[];indices=[]
 random.seed(4532+107*k)
 t=0
 if k>=5:
  ptype=[0,1,3][k-5]
  for i in range(6):
   t+=2.399
   u=vec(t,rr(.68,1.31))
   branch(ptype,Vector((0,0,.0)),u,rr(.95,1.38),.022,3,t)
 elif k==4:
  for i in range(33):
   t+=2.399
   u=vec(t,rr(.36,1.45));p=vec(t,0)*rr(.28,2.1)
   branch(k,p,u,rr(1.47,2.68),.054,3,t)
 else:
  base=Vector((0,0,-.55))
  layers=[18,18,23,22][k]
  for j in range(layers):
   a=j/layers;h=(j+1)*11.28/layers
   end=Vector((.29*sin(4*a),.37*cos(4*a)-.34,h))
   r=(1-a)*[.247,.174,.198,.223][k]+.014
   segment(base,end,r,r-.007,10,1 if k==1 else 0)
   base=end
   if h<[2.7,2.55,1.94,.76][k]:continue
   n=[2,2,2,6][k]
   for i in range(n):
    t+=2.395
    angle=t+rr(-.3,.3)
    s=max(.12,(1-a))
    length=[rr(1.94,3.54)*(.46+s),rr(1.42,2.53)*(.51+s),rr(1.57,2.31)*(.56+s),rr(2.1,2.65)*(.12+s**1.6)][k]
    el=[rr(.08,.99),rr(.18,.91),rr(.73,1.21),rr(-.32,.24)][k]
    axis=vec(angle,el)
    branch(k,base,axis,length,r*rr(.22,.46),3 if k!=3 else 2,angle)
 # Fit the whole crown. Origin remains at ground level.
 if k>=4:
  floor=min(v.z for v in verts)
  for v in verts:v.z-=floor
 top=max(v.z for v in verts)
 fac=min(12.38/top,6.35/max(abs(v.x) for v in verts))
 for v in verts:v*=fac
 print('tree',k,len(verts),len(faces),fac,flush=True)
 mesh=bpy.data.meshes.new('Crown')
 mesh.from_pydata(verts,[],faces)
 for mat in mats:mesh.materials.append(mat)
 mesh.polygons.foreach_set('material_index',indices)
 ob=bpy.data.objects.new('Tree',mesh);sc.collection.objects.link(ob)
 sc.render.filepath=P+'/'+str(k)+'.png'
 bpy.ops.render.render(write_still=True)
 bpy.data.objects.remove(ob,do_unlink=True);bpy.data.meshes.remove(mesh)
if __name__=='__main__':
 for k in sys.argv[sys.argv.index('--')+1:]:make(int(k))
