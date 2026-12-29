"""Small genuinely 3D rosettes at eye level. Use after prepare_herbs.py."""
import bpy,gzip,struct,os
from pathlib import Path
import numpy as np
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
data=bytearray()
for name,detail in [('weed_plant_02',193),('nettle_plant',281),('dandelion_01',466)]:
 base=Path('raw/herbs')/name
 bpy.ops.import_scene.gltf(filepath=str((base/(name+'.gltf')).absolute()))
 bpy.context.view_layer.update()
 meshes=[o for o in bpy.context.selected_objects if o.type=='MESH']
 obj=max(meshes,key=lambda o:o.dimensions.x)
 bpy.ops.object.select_all(action='DESELECT')
 bpy.context.view_layer.objects.active=obj
 obj.select_set(True)
 image=bpy.data.images.load(str((base/'textures'/(name+'_diff_1k.jpg')).absolute()))
 w,h=image.size
 pix=np.empty(w*h*4,dtype=np.float32);image.pixels.foreach_get(pix)
 srgb=pix.reshape((h,w,4))[:,:,:3]**(1/2.2)
 # Paint the original geometry before collapsing very small faces so dense
 # heads retain their petal colour and seam UVs cannot leak into stems.
 before=obj.data
 color=before.color_attributes.new(name='bud',type='FLOAT_COLOR',domain='CORNER')
 uv=before.uv_layers.active.data
 for i in range(len(uv)):
  u,v=uv[i].uv
  k=srgb[int(v*h)%h,int(u*w)%w]
  color.data[i].color=(*k,1)
 mod=obj.modifiers.new(name='small',type='DECIMATE')
 before.calc_loop_triangles()
 mod.ratio=min(1.,detail/len(before.loop_triangles))
 mod.use_collapse_triangulate=True
 bpy.ops.object.modifier_apply(modifier=mod.name)
 mesh=obj.data
 mesh.calc_loop_triangles()
 color=mesh.color_attributes['bud'].data
 coords=np.array([list(obj.matrix_world@v.co) for v in mesh.vertices])
 coords-=coords.min(0)
 dims=coords.max(0)
 vpos=np.clip(np.rint(coords/dims*255),0,255).astype(np.uint8)
 length=len(mesh.loop_triangles)
 print('HERB',name,dims,length)
 data.extend(struct.pack('<H',length))
 for tri in mesh.loop_triangles:
  for v,k in zip(tri.vertices,tri.loops):
   a=np.array(color[k].color[:3])
   # Collapsing seams can extrapolate vertex paint outside the UV island.
   # Repair affected samples rather than turning a single leaf solid black.
   if not np.all(np.isfinite(a)) or np.min(a)<.0 or a.mean()<.078:
    a=np.float32([.21,.286,.073]) if name!='dandelion_01' else np.float32([.301,.324,.089])
   a=np.clip(a,.024,1.)
   a=np.clip(np.rint((.037+np.sqrt(.27*a)*.69+a*.336)*255),0,255).astype(np.uint8)
   data.extend(vpos[v].tobytes()+a.tobytes())
Path('public/art/herbs.bin').write_bytes(gzip.compress(data,compresslevel=9,mtime=0))
