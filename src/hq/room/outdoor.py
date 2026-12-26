"""school yard seen through the windows -> pano strip out_strip.png (4096 x 1024, lat -20..+40, lon centred on -x)"""
import sys; sys.path.insert(0, '.')
from lib import *
import numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'
W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; t = W.node_tree; bg = t.nodes['Background']
sky = t.nodes.new('ShaderNodeTexSky'); print(sky.bl_rna.properties['sky_type'].enum_items.keys())
sky.sun_elevation = math.radians(38); sky.sun_rotation = math.radians(140); sky.sun_disc = False
# soft clouds
co = t.nodes.new('ShaderNodeTexCoord'); mp = N(t, 'ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.2, 1.2, 4); t.links.new(co.outputs['Generated'], mp.inputs[0]); nz = N(t, 'ShaderNodeTexNoise', Scale=2.6, Detail=9, Roughness=.55); t.links.new(mp.outputs[0], nz.inputs[0]); cr = ramp(t, nz.outputs[0], [(.5, (0,0,0)), (.72, (.85,.85,.85))])
mx = N(t, 'ShaderNodeMix', data_type='RGBA'); t.links.new(cr.outputs[0], mx.inputs[0]); t.links.new(sky.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = (6, 6.1, 6.3, 1); t.links.new(mx.outputs[2], bg.inputs[0]); bg.inputs[1].default_value = .16
sun = bpy.data.lights.new('s', 'SUN'); sun.energy = 3.2; sun.angle = .02; sun.color = (1, .93, .82); so = bpy.data.objects.new('s', sun); S.collection.objects.link(so); so.rotation_euler = (math.radians(48), 0, math.radians(140+90))
def grass(m, t, b):
    n = N(t, 'ShaderNodeTexNoise', Scale=.9, Detail=8); r = ramp(t, n.outputs[0], [(.35, hexc(0x4d6b2f)), (.65, hexc(0x7f9a4a))]); t.links.new(r.outputs[0], b.inputs['Base Color'])
def field(m, t, b):
    n = N(t, 'ShaderNodeTexNoise', Scale=.5, Detail=9); r = ramp(t, n.outputs[0], [(.35, hexc(0xb79b78)), (.65, hexc(0xcdb492))]); t.links.new(r.outputs[0], b.inputs['Base Color'])
def brick(m, t, b):
    c = t.nodes.new('ShaderNodeTexCoord'); k = N(t, 'ShaderNodeTexBrick', Scale=1.0); k.inputs['Color1'].default_value = (*hexc(0xa8664a), 1); k.inputs['Color2'].default_value = (*hexc(0xbd7b5b), 1); k.inputs['Mortar'].default_value = (*hexc(0xb9a999), 1); k.inputs['Mortar Size'].default_value = .012; k.inputs['Brick Width'].default_value = .3; k.inputs['Row Height'].default_value = .1
    s = N(t, 'ShaderNodeSeparateXYZ'); q = N(t, 'ShaderNodeCombineXYZ'); a = N(t, 'ShaderNodeMath', operation='ADD'); t.links.new(c.outputs['Object'], s.inputs[0]); t.links.new(s.outputs[0], a.inputs[0]); t.links.new(s.outputs[1], a.inputs[1]); t.links.new(a.outputs[0], q.inputs[0]); t.links.new(s.outputs[2], q.inputs[1]); t.links.new(q.outputs[0], k.inputs[0]); t.links.new(k.outputs[0], b.inputs['Base Color'])
F = -8.5 # second floor window: ground far below
quad([(-200, F, 200), (200, F, 200), (200, F, -200), (-200, F, -200)], mat('grass', rough=1, build=grass)); quad([(-34, F+.03, 24), (-11, F+.03, 24), (-11, F+.03, -26), (-34, F+.03, -26)], mat('field', rough=1, build=field))
quad([(-9, F+.03, 60), (-5, F+.03, 60), (-5, F+.03, -60), (-9, F+.03, -60)], mat('path', hexc(0x9a9c9c), .9))
# the building opposite
bx = -44; box(bx, F+7.5, -4, 10, 15, 58, mat('brick', rough=.9, build=brick), .01); wh = mat('white', hexc(0xe6e4de), .7); gl = mat('gl', hexc(0x31424c), .06, spec=1)
for fl in range(4):
    box(bx+5.05, F+3.55*(fl+1)-.15, -4, .35, .35, 58.2, wh, .01)
    for i in range(16):
        z = -31 + i*3.5; box(bx+4.98, F+3.55*fl+1.75, z, .12, 1.75, 2.5, wh, .01)
        for s in (-.61, .61): box(bx+5.04, F+3.55*fl+1.75, z+s, .06, 1.6, 1.14, gl, .004)
box(bx, F+15.2, -4, 10.6, .5, 58.6, wh, .02)
for k, (x, z, h) in enumerate([(-95, -60, 34), (-105, -30, 42), (-110, 22, 38), (-98, 50, 30), (-120, 0, 52), (-90, 78, 36), (-92, -92, 40)]):
    box(x, F+h/2, z, 14, h, 20, mat('apt%d' % (k % 3), hexc([0xd9d6cf, 0xc9cfd3, 0xe2dccf][k % 3]), .8), .05)
    for f in range(int(h//3)): box(x+7.03, F+1.8+3*f, z, .1, 1.3, 18, mat('aptw', hexc(0x59666e), .2), 0)
import mathutils
def hills(rad, h0, col, sd):
    n = 200; V = []; 
    for i in range(n+1):
        a = math.pi*(i/n)*1.2-math.pi*.6; h = h0*(.55+.9*mathutils.noise.fractal(Vector((a*2.2+sd, sd, 0)), 1, 2, 5)); x, z = -rad*math.cos(a), rad*math.sin(a); V += [B(x, F-2, z), B(x*1.05, F+max(4, h), z*1.05)]
    me = bpy.data.meshes.new('h'); me.from_pydata(V, [], [(2*i, 2*i+2, 2*i+3, 2*i+1) for i in range(n)]); me.update(); add(me, mat('hill%d' % sd, hexc(col), 1), 'hill')
hills(190, 60, 0x8fa9b0, 3); hills(165, 30, 0x71907a, 8)
# trees: trunk + clumps of leaves
def leafm(m, t, b):
    oi = t.nodes.new('ShaderNodeObjectInfo'); g = t.nodes.new('ShaderNodeNewGeometry'); r = ramp(t, g.outputs['Random Per Island'], [(0, hexc(0x3d5f22)), (.6, hexc(0x5f8432)), (1, hexc(0x9aae4c))]); t.links.new(r.outputs[0], b.inputs['Base Color']); b.inputs['Transmission Weight'].default_value = 0
    tr = t.nodes.new('ShaderNodeBsdfTranslucent'); t.links.new(r.outputs[0], tr.inputs[0]); ms = t.nodes.new('ShaderNodeMixShader'); ms.inputs[0].default_value = .35; o = t.nodes['Material Output']; t.links.new(b.outputs[0], ms.inputs[1]); t.links.new(tr.outputs[0], ms.inputs[2]); t.links.new(ms.outputs[0], o.inputs[0])
lm = mat('leaf', rough=.55, build=leafm); bark = mat('bark', hexc(0x5b4a3c), .95); rng = np.random.default_rng(3)
def tree(n=26000):
    h = 8.5; cl = [(rng.normal(0, 1.5), rng.uniform(3.2, 8.6), rng.normal(0, 1.5), rng.uniform(.8, 1.5)) for _ in range(26)]; V, Fc = [], []
    for i in range(n):
        c = cl[rng.integers(len(cl))]; d = rng.normal(size=3); d /= np.linalg.norm(d); r = c[3]*rng.uniform(.65, 1.02); p = np.array([c[0], c[2], c[1]]) + d*r*np.array([1.15, 1.15, .8]); a, b = rng.normal(size=3), rng.normal(size=3); a /= np.linalg.norm(a); b -= a*a.dot(b); b /= np.linalg.norm(b); s = rng.uniform(.07, .13); k = len(V); V += [p-a*s, p+b*s*.55, p+a*s, p-b*s*.55]; Fc.append((k, k+1, k+2, k+3))
    me = bpy.data.meshes.new('leaf'); me.from_pydata([tuple(v) for v in V], [], Fc); me.materials.append(lm); return me
TM = [tree() for _ in range(3)]
for i in range(44):
    x, z = (-10.6-R.uniform(0, 1.5), -28+i*4.6) if i < 13 else (-37+R.uniform(-1, 1), -34+(i-13)*4.2) if i < 30 else (-30-R.uniform(0,20), 34+(i-30)*5); s = R.uniform(.72, 1.02) * (1 if i >= 13 else .95); o = bpy.data.objects.new('tr', TM[i % 3]); S.collection.objects.link(o); o.location = B(x, F, z); o.scale = (s, s, s); o.rotation_euler[2] = R.uniform(0, 6.3); lathe(x, F, z, [(.2*s, 0), (.15*s, 2*s), (.09*s, 6*s)], bark, 10)
cam = bpy.data.cameras.new('c'); cam.type = 'PANO'
try: cam.panorama_type = 'EQUIRECTANGULAR'
except Exception: cam.cycles.panorama_type = 'EQUIRECTANGULAR'
C = cam if hasattr(cam, 'latitude_min') else cam.cycles; C.latitude_min = math.radians(-30); C.latitude_max = math.radians(30); C.longitude_min = math.radians(-90); C.longitude_max = math.radians(90)
co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); co.location = B(-1.5, .35, 1.2); co.rotation_euler = (math.radians(90), 0, math.radians(90)); S.camera = co
q = float(sys.argv[1]) if len(sys.argv) > 1 else 1; S.render.resolution_x = int(4096*q); S.render.resolution_y = int(1365*q); S.cycles.samples = int(96 if q == 1 else 24); S.cycles.use_denoising = True; S.cycles.denoiser = 'OPENIMAGEDENOISE'; S.cycles.max_bounces = 6
S.view_settings.view_transform = 'Standard'; S.render.image_settings.file_format = 'OPEN_EXR'; S.render.image_settings.color_depth = '16'; S.render.filepath = 'outdoor.exr'
bpy.ops.render.render(write_still=True); S.render.image_settings.file_format = 'JPEG'; bpy.data.images['Render Result'].save_render('outdoor.jpg')
