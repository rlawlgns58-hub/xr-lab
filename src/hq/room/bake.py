"""bake.py font size samples : light + reflections as seen from the seat -> out/{front,room}.npy + room.glb"""
import sys, time; sys.path.insert(0, '.')
from scene import *
import numpy as np, os
SZ0, SP = int(sys.argv[2]), int(sys.argv[3]); OUT = 'out/'; os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; build(sys.argv[1]); light(); vl = bpy.context.view_layer
c = bpy.data.cameras.new('c'); co_ = bpy.data.objects.new('c', c); S.collection.objects.link(co_); co_.location = B(0, .42, .5); S.camera = co_
S.cycles.max_bounces = 10; S.cycles.sample_clamp_indirect = 5; S.cycles.caustics_reflective = False; S.cycles.use_adaptive_sampling = False
for o in OBJ:
    if o['tag'] == 'front': o['tag'] = 'room'; o['dens'] = o['dens']*2.2
J = {}; LS = {t: [o for o in OBJ if o['tag'] == t] for t in ('near', 'room')}
for tag, os_ in LS.items():
    for o in os_:
        me = o.data
        if 'img' not in me.uv_layers: me.uv_layers.new(name='img')
        at = me.attributes.new('dens', 'FLOAT', 'FACE'); at.data.foreach_set('value', [o['dens']]*len(me.polygons)); me.uv_layers.new(name='bake')
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in os_]; vl.objects.active = os_[0]; bpy.ops.object.join(); o = vl.objects.active; o.name = tag; J[tag] = o; me = o.data; me.uv_layers.active = me.uv_layers['bake']
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(70), island_margin=0, scale_to_bounds=False); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
    d = np.zeros(len(me.polygons), 'f'); me.attributes['dens'].data.foreach_get('value', d); lt = np.zeros(len(me.polygons), 'i'); me.polygons.foreach_get('loop_total', lt); uv = np.zeros(len(me.loops)*2, 'f'); me.uv_layers['bake'].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)*np.repeat(d, lt)[:, None]; me.uv_layers['bake'].data.foreach_set('uv', uv.ravel())
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, rotate_method='AXIS_ALIGNED', scale=True, margin_method='FRACTION', margin=3/4096, shape_method='CONVEX'); bpy.ops.object.mode_set(mode='OBJECT')
    me.uv_layers['bake'].data.foreach_get('uv', uv2 := np.zeros(len(me.loops)*2, 'f')); u = uv2.reshape(-1, 2)
    a = np.zeros(len(me.polygons), 'f'); me.polygons.foreach_get('area', a); ua = 0
    ls = np.zeros(len(me.polygons), 'i'); me.polygons.foreach_get('loop_start', ls)
    ar = np.zeros(len(me.polygons)); 
    for k in range(1, lt.max()-1): m = lt > k+1; p0, p1, p2 = u[ls[m]], u[ls[m]+k], u[ls[m]+k+1]; ar[m] += .5*((p1-p0)[:, 0]*(p2-p0)[:, 1]-(p1-p0)[:, 1]*(p2-p0)[:, 0])
    print(tag, 'faces', len(me.polygons), 'used', round(float(np.abs(ar).sum()), 3), 'px/m at dens 1:', round((2048 if tag == 'front' else 4096)*math.sqrt(np.abs(ar).sum()/(a*d*d).sum())), flush=True)
def bake(tag, kind, sp):
    SZ = SZ0//2 if tag == 'front' else SZ0
    o = J[tag]; im = bpy.data.images.new(tag+kind, SZ, SZ, float_buffer=True, alpha=True); im.colorspace_settings.name = 'Linear Rec.709'
    for m in o.data.materials:
        t = m.node_tree; n = t.nodes.get('BK') or t.nodes.new('ShaderNodeTexImage'); n.name = 'BK'; n.image = im; t.nodes.active = n
        for q in t.nodes: q.select = q == n
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); vl.objects.active = o; S.cycles.samples = sp; b = S.render.bake; b.view_from = 'ACTIVE_CAMERA'; b.margin = 6; b.margin_type = 'EXTEND'
    b.use_pass_direct = b.use_pass_indirect = b.use_pass_diffuse = b.use_pass_glossy = b.use_pass_transmission = b.use_pass_emit = b.use_pass_color = True
    if kind == 'C': bpy.ops.object.bake(type='COMBINED', margin=6)
    elif kind == 'A': b.use_pass_direct = b.use_pass_indirect = False; b.use_pass_color = True; bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'}, margin=6)
    a = np.zeros(SZ*SZ*4, 'f'); im.pixels.foreach_get(a); a = a.reshape(SZ, SZ, 4)[:, :, :3]; np.save(OUT+tag+kind+'.npy', a.astype('f2')); print(tag, kind, a.mean(), time.strftime('%X'), flush=True); bpy.data.images.remove(im)
# geometry first
for o in OBJ[:0]: pass
bpy.ops.object.select_all(action='DESELECT')
for tag in J:
    o = J[tag]; k = o.copy(); k.data = o.data.copy(); S.collection.objects.link(k); k.name = tag+'X'
    for n in [x.name for x in k.data.uv_layers if x.name != 'bake']: k.data.uv_layers.remove(k.data.uv_layers[n])
    at = k.data.attributes.get('dens'); k.data.attributes.remove(at); k.data.materials.clear(); k.data.update()
    k.data.calc_loop_triangles(); T = k.data.loop_triangles; L = np.zeros(len(T)*3, 'i'); T.foreach_get('loops', L); lv = np.zeros(len(k.data.loops), 'i'); k.data.loops.foreach_get('vertex_index', lv); P = np.zeros(len(k.data.vertices)*3, 'f'); k.data.vertices.foreach_get('co', P); P = P.reshape(-1, 3); U = np.zeros(len(k.data.loops)*2, 'f'); k.data.uv_layers['bake'].data.foreach_get('uv', U); U = U.reshape(-1, 2)
    P = P[lv[L]]; P = np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1); U = U[L]; q = np.concatenate([np.round(P*20000).astype('i4'), np.round(U*65535).astype('i4')], 1); uq, ix, inv = np.unique(q, axis=0, return_index=True, return_inverse=True); inv = inv.ravel()
    if len(sys.argv) > 4 and tag not in sys.argv[4].split(','): continue
    np.savez(OUT+tag+'_geo.npz', p=P[ix], u=U[ix], i=inv.astype('u4')); print(tag, 'verts', len(ix), 'tris', len(inv)//3, flush=True); bpy.data.objects.remove(k)
TAGS = sys.argv[4].split(',') if len(sys.argv) > 4 else list(J)
for tag in TAGS: bake(tag, 'A', 6); bake(tag, "C", SP*(2 if tag == "near" else 1))
