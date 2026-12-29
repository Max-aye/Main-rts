"""Small leaf sprays. Run Blender without an interface, from the project root.
blender -b -t 3 --python tools/branchlets.py
python3 tools/branchlets.py
"""
from pathlib import Path
import math,sys,random
from math import sin,cos,pi
P=Path('raw/branchlets')
if __name__=='__main__' and 'bpy' not in sys.modules:
    from PIL import Image
    for i in range(3):
        im=Image.open(P/f'{i}.png')
        im.resize((512,512),Image.Resampling.LANCZOS).save(f'public/art/tiles/{63+i}.webp',quality=90,method=6)
    sys.exit()

import bpy
from mathutils import Vector
P.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES'
sc.cycles.samples=6
sc.cycles.max_bounces=2
sc.cycles.transparent_max_bounces=16
sc.cycles.use_denoising=False
sc.cycles.use_adaptive_sampling=True
sc.render.film_transparent=True
sc.render.resolution_x=sc.render.resolution_y=1152
sc.render.resolution_percentage=100
sc.render.image_settings.file_format='PNG'
sc.render.image_settings.color_mode='RGBA'
sc.render.image_settings.color_depth='8'
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
sc.view_settings.exposure=.33
sc.world=bpy.data.worlds.new('Cloudy light')
sc.world.use_nodes=True
sc.world.node_tree.nodes.get('Background').inputs[0].default_value=(.82,.91,1.,1.)
sc.world.node_tree.nodes.get('Background').inputs[1].default_value=.926
bpy.ops.object.camera_add(location=(0,-30,.5),rotation=(pi/2,0,0))
cam=bpy.context.object
sc.camera=cam
cam.data.type='ORTHO'
cam.data.ortho_scale=1
for rot,en in [((.791,.523,-.68),2.146),((-.5,-.4,1.3),.65)]:
    bpy.ops.object.light_add(type='SUN',rotation=rot)
    bpy.context.object.data.energy=en
    bpy.context.object.data.angle=.31

def material(color):
    m=bpy.data.materials.new('Surface')
    m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*color,1)
    p.inputs['Roughness'].default_value=.787
    p.inputs['Specular IOR Level'].default_value=.19
    return m

mats=list(map(material,[(.093,.062,.032),(.125,.167,.031),(.047,.094,.009),
    (.095,.163,.012),(.136,.214,.026),(.167,.227,.028),(.196,.299,.037),
    (.272,.346,.056),(.249,.209,.029),(.091,.118,.008),(.09,.131,.056),
    (.03,.084,.036),(.031,.085,.023),(.063,.123,.053),(.098,.156,.036)]))
v=Vector
rr=random.uniform
fwd=v((0,-1,0))
up=v((0,0,1))
def face(points,c):
    base=len(verts)
    verts.extend(point.copy() for point in points)
    faces.append(tuple(range(base,base+len(points))))
    indices.append(c)
def shoot(a,b,r,s):
    d=(b-a).normalized()
    p=fwd.cross(d).normalized()
    q=d.cross(p)
    for i in range(3):
        t=i*2*pi/3
        f=cos(t)*p+sin(t)*q
        t+=2*pi/3
        g=cos(t)*p+sin(t)*q
        face([a+f*r,b+f*s,b+g*s,a+g*r],0 if s>.0018 else 1)

def leaf(root,tip,width,birch):
    axis=tip-root
    p=axis.normalized().cross(fwd).normalized()
    q=axis.normalized().cross(p)
    twist=rr(-1.166,1.203)
    span=(p*cos(twist)+q*sin(twist))*width
    normal=(q*cos(twist)-p*sin(twist))*width
    c=random.choices([2,3,4,5,6,7,8,9],[3,12,17,18,14 if birch else 8,5 if birch else 2,1,6])[0]
    # Two sides of the leaf and its crease catch different incident light.
    mid=root+axis*.41
    tip+=normal*rr(-.35,.49)
    for s in (-1,1):
        a,b=((.251,.51) if birch else (.343,.62))
        edge=span*s+normal*rr(.12,.426)
        face([root,root+axis*a+edge,mid],c)
        face([mid,root+axis*a+edge,root+axis*b+edge*.834,tip],c)
    face([root-span*.034,root+span*.033,mid-normal*.025,tip],7)
def spray(p,d,w,birch):
    last=p
    count=random.randrange(5,9)
    side=1
    for i in range(1,count+1):
        a=i/count
        where=p+d*a+v((rr(-.005,.005),rr(-.01,.01),0))+fwd*(.046*sin(pi*a))
        shoot(last,where,.00246*(1-a)+.0008,.00102)
        side=-side
        for sign in ([side] if i%3==1 else [side,-side]):
            u=d.normalized()
            direction=(fwd.cross(u)*sign*rr(.27,1.364)+u*rr(.21,1.08)+v((rr(-.45,.45),rr(-.74,.72),rr(-.47,.56))))
            end=where+direction.normalized()*w*rr(.057,.107)
            leaf(where,end,(end-where).length*(.38 if birch else .321)*rr(.8,1.12),birch)
        last=where
    leaf(last,last+d.normalized()*.075*w,.025*w,birch)
def broad(birch):
    pos=v((0,0,.0))
    total=8 if birch else 10
    for i in range(total):
        a=(i+.88)/total
        anchor=v((.034*sin(7*a),.019*cos(11*a),.604*a))
        shoot(pos,anchor,.007*(1-a)+.004,.006*(1-a)+.002)
        pos=anchor
        side=(-1)**i
        d=v((side*rr(.167,.32)*(1-.421*a),rr(-.135,.19),rr(.047,.252)))
        prev=pos
        for j in range(1,5):
            p=anchor+d*(j/4)+v((0,.042*sin(j),.073*sin(j*pi/4)))
            shoot(prev,p,.0037-.0004*j,.0026-.00033*j)
            prev=p
            for k in range(random.randint(1,2)):
                length=rr(.128,.273)
                ax=v((side*rr(-.51,1.19),rr(-.621,.643),rr(.54,1.09) if birch else rr(-.52,1.2)))
                spray(p,ax.normalized()*length,rr(.587,.975) if birch else rr(.67,.974),birch)
        spray(prev,d.normalized()*.189,.97,birch)
    spray(pos,up*.183,.81,birch)
def needles(root,end,w):
    d=end-root
    a=d.normalized()
    b=a.cross(fwd).normalized()
    c=b.cross(a)
    for i in range(50):
        t=i*.02
        angle=2.399*i+rr(-.417,.563)
        p=root+t*d
        length=rr(.029,.053)*(1.-.41*t)
        r=(cos(angle)*b+sin(angle)*c)
        tip=p+(a*rr(.36,1.08)+r*rr(.46,1.12))*length
        width=r.cross(a)*w
        face([p-width,p+width,tip+width*.57,tip-width*.47],random.choice([10,11,11,12,12,12,13,13,14]))
def conifer():
    base=v((0,0,.0))
    for j in range(11):
        t=(j+1)/11
        stem=v((.028*sin(3*t),.013*sin(t*7),.76*t))
        shoot(base,stem,.008-.005*t,.007-.005*t)
        needles(base,stem,.00271)
        for side in (-1,1):
            d=v((rr(.175,.371)*side*(1-t*.786),rr(-.075,.069),rr(.105,.234)))
            tip=stem+d
            shoot(stem,tip,.004,.0015)
            needles(stem,tip,.00248)
            for i in range(1,7):
                root=stem+d*(i/6)
                end=root+v((side*rr(.013,.083),rr(-.061,.053),(-1)**i*rr(.048,.151)))*(1-.658*t)
                shoot(root,end,.0016,.00071)
                needles(root,end,.00211)
        base=stem

for k in range(3):
    verts=[];faces=[];indices=[]
    random.seed(751312+k*63)
    if k==2:conifer()
    else:broad(k==1)
    size=max(max(abs(p.x) for p in verts)*2,max(p.z for p in verts))
    for p in verts:
        p*=.957/size
        p.z+=.023
    mesh=bpy.data.meshes.new('Twigs')
    mesh.from_pydata(verts,[],faces)
    for mat in mats:mesh.materials.append(mat)
    mesh.polygons.foreach_set('material_index',indices)
    ob=bpy.data.objects.new('Spray',mesh);sc.collection.objects.link(ob)
    sc.render.filepath=str(P/f'{k}.png')
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(ob,do_unlink=True)
    bpy.data.meshes.remove(mesh)
