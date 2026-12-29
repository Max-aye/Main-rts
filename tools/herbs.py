"""Orthographic grass and herb cut-outs for ground-level scatter.
Fetch the CC0 glTF sources using prepare_herbs.py. Run in Blender 4.3.
"""
import bpy
import os,random,math
from mathutils import Vector
from math import cos,sin,pi
from pathlib import Path
random.seed(3313)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES'
sc.cycles.samples=6
sc.cycles.max_bounces=2
sc.cycles.transparent_max_bounces=12
sc.cycles.use_denoising=False
sc.cycles.use_adaptive_sampling=True
sc.render.film_transparent=True
sc.render.resolution_x=sc.render.resolution_y=1536
sc.render.resolution_percentage=100
sc.render.image_settings.file_format='PNG'
sc.render.image_settings.color_mode='RGBA'
sc.render.image_settings.color_depth='8'
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
sc.view_settings.exposure=-.08
world=bpy.data.worlds.new('Overcast')
sc.world=world
world.use_nodes=True
world.node_tree.nodes.get('Background').inputs[0].default_value=(.82,.91,1.,1.)
world.node_tree.nodes.get('Background').inputs[1].default_value=.911
for rot,en in [((.51,.27,-.8),1.731),((.63,-.68,1.3),.771)]:
 bpy.ops.object.light_add(type='SUN',rotation=rot)
 bpy.context.object.data.energy=en
 bpy.context.object.data.angle=.34
# Tilt each patch at the same angle. The atlas image has consistent roots.
bpy.ops.object.camera_add(location=(0,-50,0),rotation=(pi/2,0,0))
cam=bpy.context.object
sc.camera=cam
cam.data.type='ORTHO'
cam.data.ortho_scale=4
catalog=[]
for name in ['grass_medium_01','grass_medium_02','weed_plant_02','nettle_plant','dandelion_01']:
 bpy.ops.import_scene.gltf(filepath=os.path.abspath(f'raw/herbs/{name}/{name}.gltf'))
 bpy.context.view_layer.update()
 objects=[o for o in bpy.context.selected_objects if o.type=='MESH']
 objects.sort(key=lambda o:-o.dimensions.z)
 for obj in objects:obj.hide_render=True
 catalog.append(objects)
# Compact low grass; mixed fine blades; tall plants and flowers; ground flora.
arrangements=[
 (0,8,2,.73),(0,4,4,.72),(1,3,5,.72),(0,11,3,.69),
 (0,0,1,.84),(0,2,2,.82),(1,0,3,.854),(1,2,5,.824),
 (3,0,3,.85),(3,3,2,.82),(4,1,1,.806),(4,0,2,.81),
 (2,1,1,.824),(2,0,2,.815),(0,6,2,.717),(1,1,2,.728)
]
for i,(species,index,count,h) in enumerate(arrangements):
 cx=(i%4)-1.5
 cz=1.5-(i//4)
 elements=[]
 for j in range(count):
  original=catalog[species][(index+j)%len(catalog[species])]
  o=original.copy()
  o.hide_render=False
  sc.collection.objects.link(o)
  o.location=(0,0,0)
  o.rotation_euler.z=random.uniform(-pi,pi)
  if j:o.scale*=random.uniform(.62,.95)
  o.location.x=(j-.5*(count-1))*.065
  o.location.y=random.uniform(-.041,.051)
  elements.append(o)
 bpy.context.view_layer.update()
 coords=[o.matrix_world@v.co for o in elements for v in o.data.vertices]
 xmin=min(v.x for v in coords);xmax=max(v.x for v in coords)
 zmin=min(v.z for v in coords);zmax=max(v.z for v in coords)
 height=zmax-zmin
 width=xmax-xmin
 # Normalise width and height independently. World scale is restored when
 # instancing. Bake a light tilt so broad weeds retain their visible leaves.
 from mathutils import Matrix
 orient=Matrix.Rotation(-.309 if species==2 else -.094,4,'X')
 scale=Matrix.Diagonal((.902/width,.72/width,h/height,1))
 pivot=Matrix.Translation((-(xmin+xmax)*.5,0,-zmin))
 placed=Matrix.Translation((cx,0,cz-.423 if species!=2 else cz-.315))
 for o in elements:o.matrix_world=placed@orient@scale@pivot@o.matrix_world
sc.render.filepath=os.path.abspath('raw/herbs/meadow.png')
bpy.ops.render.render(write_still=True)
