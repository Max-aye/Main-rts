"""Generate original equirectangular shop interiors for parallax behind glass.
Run blender -b -t 4 --python tools/retail.py -- 6 7 8
No reference photography is copied. Shelves and other objects are modelled here.
"""
import bpy, sys, os, random, math
from math import sin, cos, pi
from pathlib import Path
import subprocess
target=Path('public/art')
def build(index):
    rng=random.Random(92127 + index)
    pharmacy=index==7
    wine=index==8
    grocery=index==6
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene
    s.render.engine='CYCLES'
    s.cycles.samples=20
    s.cycles.max_bounces=4
    s.cycles.use_denoising=False
    s.cycles.adaptive_threshold=.055
    s.render.resolution_x=2048
    s.render.resolution_y=1024
    s.render.resolution_percentage=100
    s.view_settings.view_transform='AgX'
    s.view_settings.look='AgX - Medium High Contrast'
    s.view_settings.exposure=-.25
    s.render.image_settings.file_format='PNG'
    s.render.image_settings.color_mode='RGB'
    cam=bpy.data.cameras.new('Window')
    cam.type='PANO'
    if hasattr(cam,'panorama_type'):cam.panorama_type='EQUIRECTANGULAR'
    else: cam.cycles.panorama_type='EQUIRECTANGULAR'
    s.camera=bpy.data.objects.new('Street',cam)
    s.collection.objects.link(s.camera)
    s.camera.location=(0,-1.7,1.46)
    s.camera.rotation_euler=(pi*.5,0,0)
    colors={}
    verts,faces,slots=[],[],[]
    def mat(c):
        if c in colors:return colors[c][0]
        M=bpy.data.materials.new(str(c))
        M.use_nodes=True
        shader=M.node_tree.nodes.get('Principled BSDF')
        v=abs(c)
        rgb=tuple(((v>>i&255)/255.)**2.2 for i in [16,8,0])+(1,)
        shader.inputs['Base Color'].default_value=rgb
        shader.inputs['Roughness'].default_value=.22 if c in (0x4a5421,0x414129,0x322323,0x35312d,0xc0c1bf,0x2d3723) else .55
        if c<0:
            shader.inputs['Emission Color'].default_value=rgb
            shader.inputs['Emission Strength'].default_value=5
        colors[c]=(len(colors),M)
        return len(colors)-1
    def box(x,y,z,w,d,h,c):
        n=len(verts)
        verts.extend((x+a*w*.5,y+b*d*.5,z+v) for v in [0,h] for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)])
        i=mat(c)
        for f in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:
            faces.append(tuple(n+j for j in f));slots.append(i)
    def cylinder(x,y,z,r,h,col):
        n=len(verts);k=7;i=mat(col)
        verts.extend((x+r*cos(a*2*pi/k),y+r*sin(a*2*pi/k),z+v) for v in [0,h] for a in range(k))
        for j in range(k):
            l=(j+1)%k
            faces.append((n+j,n+l,n+l+k,n+j+k));slots.append(i)
        faces.append(tuple(n+j+k for j in range(k)));slots.append(i)
    def light(x,y,z,p,size,color=(1,.92,.82),orient=0):
        lamp=bpy.data.lights.new('Softbox','AREA')
        lamp.shape='RECTANGLE';lamp.size=size;lamp.size_y=.78;lamp.energy=p;lamp.color=color
        ob=bpy.data.objects.new('Light',lamp);s.collection.objects.link(ob)
        ob.location=(x,y,z);ob.rotation_euler=(orient,0,0)
    wall=0x9c7951 if wine else 0xf1eddd
    stripe=0x672223 if wine else 0x009b85 if pharmacy else 0xc53521
    rack=0x714e35 if wine else 0xdbdddf if pharmacy else 0x91857a
    board=0x36302a if wine else 0xefefed
    tile=0xaba9a4 if wine else 0xc0c1bf
    # shell and tiled floor
    box(0,2,-.12,12,11,.12,0x676762)
    for i in range(-10,10):
        for j in range(-5,12): box(.6*i+.3,.6*j+.3,0,.595,.595,.012,tile)
    box(0,2,3.54,12,11,.15,board)
    for i in [-1,1]:
        box(i*5.35,2,0,.15,10.6,3.6,wall)
        box(0,1.9+i*5,0,11,.15,3.6,wall)
        box(i*5.24,2,2.4,.15,10.6,.24,stripe)
        box(0,1.9+i*4.9,2.4,11,.15,.24,stripe)
    for i in range(-9,10):
        box(i*.6,2,3.5,.022,10.5,.05,0x8b8b88)
        box(0,.6*i+1.8,3.51,11,.022,.04,0x8b8b88)
    warm=(1,.74,.38) if wine else (.88,.975,1) if pharmacy else (1,.905,.8)
    for i in [-3.3,0,3.3]:
        for j in [-1.5,2.1,5.7]:
            box(i,j,3.46,2.38,.26,.07,-0xffe6bc if wine else -0xfffff8)
            light(i,j,3.42,170 if wine else 245,2.32,warm)
    light(0,-2.8,1.92,400,7,(.79,.93,1),1.57)
    bright=[0xd3452e,0x49367f,0x98702e,0xfabb2a,0x999538,0xe68c2f,0x2353ae,0x208050,0xf2eee8]
    packs=[0xf2efe9,0xdee3eb,0xe7dedd,0x84a8c0,0xb7eae4,0xe0edca] if pharmacy else bright
    def bay(x,y,z,height,width,normal=0,low=False):
        # normal = 0 back wall, 1 right, -1 left, with products facing the aisle
        def at(a,b):return (x+a,y-b) if not normal else (x-b*normal,y-a*normal)
        def panel(a,b,h,w,d,v,color):
            X,Y=at(a,b)
            box(X,Y,z+h,d if normal else w,w if normal else d,v,color)
        panel(0,0,0,width,.08,height,rack)
        panel(0,.2,0,width,.41,.13,rack)
        panel(0,.22,height-.04,width,.44,.062,rack)
        panel(0,.424,height-.08,width,.054,.096,stripe)
        for side in (-1,1): panel(side*(width*.5-.028),.18,0,.054,.40,height,rack)
        shelves=3 if low else 5 if wine else 7 if pharmacy else 6
        step=(height-.2)/shelves
        for row in range(shelves):
            bottom=.128+step*row
            panel(0,.2,bottom,width,.44,.03,board)
            panel(0,.42,bottom,width,.03,.044,rack if wine or pharmacy else 0xb24528)
            a=-width*.5+.058
            while a<width*.5-.085:
                w=rng.uniform(.09,.17) if not wine else rng.uniform(.076,.097)
                q=rng.randrange(2,7)
                height1=step*rng.uniform(.56,.82)
                main=rng.choice(packs);accent=rng.choice(bright)
                for k in range(q):
                    if a+w>=width*.5-.026:break
                    pos=a+w*.5
                    y1=.33+rng.uniform(-.027,.007)
                    if wine:
                        X,Y=at(pos,y1)
                        col=rng.choice([0x4a5421,0x414129,0x322323,0x2d3723])
                        H=step*.65
                        cylinder(X,Y,z+bottom+.032,w*.455,H,col)
                        cylinder(X,Y,z+bottom+H,w*.237,H*.44,col)
                        cylinder(X,Y,z+bottom+.061,w*.462,H*.49,main if k%4==0 else 0xe9d8b8)
                        cylinder(X,Y,z+bottom+H*1.35,w*.239,.033,accent)
                    else:
                        panel(pos,y1-.043,bottom+.032,w-.006,.147,height1,main)
                        panel(pos,y1+.034,bottom+.034+height1*.54,w-.005,.012,height1*.21,accent if pharmacy else 0xfaf2d8)
                        panel(pos,y1+.035,bottom+.034+height1*.26,w*.76,.012,height1*.08,0x45323a if pharmacy else accent)
                    a+=w+.006
                panel(a-w*.5,.444,bottom+.008,.079,.014,.036,0xe1e1dc if rng.random()>.15 else 0xffc526)
                if width*.5-a<=w+.03:break
    for i in range(-2,3):
        bay(i*1.94,6.65,0,2.3,1.94)
    for sign in (-1,1):
        for i in range(-1,4):bay(5.15*sign,.1+1.86*i,0,2.2,1.86,sign)
        for i in range(2):
            X=sign*2.15
            bay(X,1.42+i*2.26,0,1.52 if not pharmacy else 1.24,2.26,sign,True)
            bay(X,1.42+i*2.26,0,1.52 if not pharmacy else 1.24,2.26,-sign,True)
        bay(sign*2.15,.28,0,1.52 if not pharmacy else 1.24,.94,0,True)
        for i in range(2):
            y1=1.36+i*3.1
            box(2.15*sign,y1,2.38,1.6,.045,.36,stripe)
            box(2.15*sign,y1-.026,2.45,.78,.02,.018,board)
            for x1 in range(10):
                box(2.15*sign+(x1-4.5)*.117,y1-.026,2.53,rng.uniform(.024,.095),.02,.108,0xf8f2e7)
            for x1 in [-.53,.53]:
                box(2.15*sign+x1,y1,2.7,.012,.012,.84,0x414042)
    if pharmacy:
        box(0,4.47,0,4,.72,.95,0xe0e8e4)
        box(0,4.47,.90,4.1,.79,.055,0x098978)
        box(0,4.47,.24,4.04,.74,.19,stripe)
        for x in [-1.2,1.2]:
            box(x,4.43,.95,.1,.16,.29,0x252324)
            box(x,4.43,1.13,.53,.06,.36,0x232222)
    data=bpy.data.meshes.new('Retail')
    data.from_pydata(verts,[],faces)
    for _,m in colors.values():data.materials.append(m)
    data.polygons.foreach_set('material_index',slots)
    data.update()
    s.collection.objects.link(bpy.data.objects.new('Retail',data))
    out='raw/shop-'+str(index)+'.png'
    s.render.filepath=os.path.abspath(out)
    bpy.ops.render.render(write_still=True)
    subprocess.run(['convert',out,'-resize','1024x512!','-quality','88',str(target/f'room{index}.webp')],check=True)
for idx in sys.argv[sys.argv.index('--')+1:]:build(int(idx))
