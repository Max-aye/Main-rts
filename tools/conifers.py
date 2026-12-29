"""Bake a fir and a high-crowned pine together into the old conifer slot.
blender -b -t 3 --python tools/conifers.py
python3 tools/conifers.py
"""
from pathlib import Path
import math
import sys
import random as rng
if 'bpy' not in sys.modules and Path(sys.executable).name.startswith('python'):
    from PIL import Image
    out=Image.new('RGBA',(512,512))
    for k in (0,1):
        a=Image.open('raw/trees/evergreen'+str(k)+'.png')
        a=a.crop((224,0,672,896)).resize((256,512),Image.Resampling.LANCZOS)
        out.paste(a,(256*k,0))
    out.save('public/art/tiles/23.webp',quality=93,method=6)
    sys.exit()

sys.path.insert(0,str(Path(__file__).resolve().parent))
import bake_trees as base
import bpy
from mathutils import Vector
from bake_trees import segment,vec,leaf,rr
pi=math.pi
def build(pine):
    rng.seed(33888+pine*871)
    base.verts=[];base.faces=[];base.indices=[]
    base.sc.cycles.samples=10
    height=12.03
    start=3.48 if pine else 1.01
    count=9 if pine else 14
    def stem(h):
        r=h/height
        return Vector((.24*math.sin(5.1*r)*r,.22*math.sin(2.5*r)*r,h))
    palette=[(.04,.081,.015),(.064,.094,.022),(.096,.153,.032),(.111,.162,.042),
            (.031,.099,.042),(.053,.133,.071),(.035,.107,.041),(.092,.149,.061)]
    mats=[base.material('Bark',(.139,.086,.053))]
    for c in palette:mats.append(base.material('Shoot',c,True))
    pos=stem(-.6)
    for h in range(1,21):
        tip=stem(h*height/20)
        segment(pos,tip,.216*(1.-(h-1)/20)+.011,.218*(1-h/20)+.01,8,0)
        pos=tip
    def tuft(pt,v,j,L):
        z=rr(.011,.043)
        for k in range(5):
            tail=(v*rr(.214,.596)+vec(j+2.41*k,rr(.04,.561))).normalized()
            a=pt-v*.124
            end=pt+tail*rr(.21,.57)*L
            segment(a,end,z,.008,3,0)
            for i in range(18):
                p=pt.lerp(end,(i+.2)/18)
                u=(tail*rr(.01,2.4)+vec(2.396*i+rr(-.19,.18),rr(-1.11,1.173))).normalized()
                leaf(p,u,rr(.041,.107)*(.71+.34*L),1+(0 if pine else 4)+rng.randrange(4))
    phase=0
    for j in range(count):
        u=j/count
        height0=start+(height-start)*u
        density=rr(.78,1.04)
        length=(.94+1.53*(1-u)**.721)*density
        if not pine:length=2.652*(1-u*.934)**.795*density
        if j==count-1:length*=.62
        for i in range(6 if not pine else 5):
            phase+=1.02+rr(-.171,.19)
            tail=stem(height0+rr(-.216,.372))
            r0=rr(.031,.067)*(1-u*.68)
            L=length*rr(.742,1.114)
            spread=vec(phase,rr(-.04,.49)+u*.12 if pine else rr(-.29,.185))
            elbow=tail+L*.52*spread-Vector((0,0,L*.028))
            end=tail+L*spread+Vector((0,0,L*(.18 if pine else .037)))
            segment(tail,elbow,r0,r0*.67,5,0)
            segment(elbow,end,r0*.67,.011,4,0)
            for k in range(7):
                if rng.random()<(.081 if pine else .032):continue
                t=(k+rr(.31,.74))/7
                root=tail.lerp(end,.199+.8*t)
                a=phase+(-1 if k%2 else 1)*rr(.397,1.28)
                side=vec(a,rr(-.112,.483) if pine else rr(-.92,-.1))
                reach=rr(.285,.71)*min(1.13,L)*(1-t*.587)
                q=root+side*reach
                segment(root,q,r0*.419,.006,3,0)
                tuft(q,side,a,min(1.189,.447+.442*L))
                if L>1.3:tuft(root,spread,phase,.78)
            tuft(end,spread,phase,min(1.,L+.055))
    for i in range(9):tuft(stem(11.37+.079*i),vec(2.397*i,.76+rr(-.5,.4)),i,.77)
    for i in range(17):
        loc=stem(rr(.914,start+.5))
        segment(loc,loc+vec(i*2.39,rr(-.43,.57))*rr(.115,.574),.027,.007,4,0)
    fx=3.136/max(abs(v.x) for v in base.verts)
    fy=12.415/max(v.z for v in base.verts)
    for v in base.verts:v.x*=min(fx,1.026);v.z*=fy
    mesh=bpy.data.meshes.new('Whorls')
    mesh.from_pydata(base.verts,[],base.faces)
    for mat in mats:mesh.materials.append(mat)
    mesh.polygons.foreach_set('material_index',base.indices)
    ob=bpy.data.objects.new('Pine',mesh)
    base.sc.collection.objects.link(ob)
    base.sc.render.filepath=base.P+'/evergreen'+str(pine)+'.png'
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(ob,do_unlink=True);bpy.data.meshes.remove(mesh)
for k in (1,0):build(k)
