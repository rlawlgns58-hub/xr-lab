"""what the bench sees: equirect hdr for reflections; and the light falling on the bench top (lightmap)"""
import sys; sys.path.insert(0, '.')
from scene import *
import numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; build(sys.argv[1]); light(); O = 'out/'
top = bpy.data.objects['worktop']
c = bpy.data.cameras.new('c'); c.type = 'PANO'; c.panorama_type = 'EQUIRECTANGULAR'; c.clip_start = .01; o = bpy.data.objects.new('c', c); S.collection.objects.link(o); o.location = B(0, .16, 0); o.rotation_euler = (math.radians(90), 0, 0); S.camera = o
for l in bpy.data.objects: 
    if l.type == 'LIGHT' and l.name.startswith('win'): l.visible_camera = False
S.cycles.samples = 256; S.cycles.use_denoising = True; S.cycles.denoiser = 'OPENIMAGEDENOISE'; S.cycles.max_bounces = 8; S.cycles.sample_clamp_indirect = 5; S.cycles.caustics_reflective = False
S.render.resolution_x = 1024; S.render.resolution_y = 512; S.render.image_settings.file_format = 'OPEN_EXR'; S.render.image_settings.color_depth = '16'; S.render.filepath = O+'env.exr'; bpy.ops.render.render(write_still=True)
# bench top light: a plane just over the top, white, diffuse only
p = quad([(-.85,.0006,.29),(.85,.0006,.29),(.85,.0006,-.62),(-.85,.0006,-.62)], mat('lm', (1,1,1), 1, spec=0), 1, 'x'); u = p.data.uv_layers.new(name='b')
for li, q in zip(range(4), [(0,0),(1,0),(1,1),(0,1)]): u.data[li].uv = q
im = bpy.data.images.new('lm', 256, 136, float_buffer=True); im.colorspace_settings.name = 'Linear Rec.709'; t = p.data.materials[0].node_tree; n = t.nodes.new('ShaderNodeTexImage'); n.image = im; t.nodes.active = n
bpy.ops.object.select_all(action='DESELECT'); p.select_set(True); bpy.context.view_layer.objects.active = p; S.cycles.samples = 2048; bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT','INDIRECT'}, margin=0)
a = np.zeros(256*136*4, 'f'); im.pixels.foreach_get(a); a = a.reshape(136, 256, 4)[:, :, :3]; np.save(O+'bench.npy', a); print('bench', a.mean((0,1)), a[::27, ::51].mean(-1).round(2))
