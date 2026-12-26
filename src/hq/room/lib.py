"""helpers: lab frame (x right, y up, z towards the seat) -> Blender (x, -z, y)"""
import bpy, bmesh, math, random
from mathutils import Vector, Matrix
R = random.Random(7)
def B(x, y, z): return Vector((x, -z, y))
MAT = {}
def mat(name, col=(.8,.8,.8), rough=.5, metal=0, coat=0, spec=.5, build=None, **k):
    if name in MAT: return MAT[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; b = n['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat; b.inputs['Specular IOR Level'].default_value = spec
    if 'emit' in k: b.inputs['Emission Color'].default_value = (*k['emit'], 1); b.inputs['Emission Strength'].default_value = k.get('strength', 1)
    if k.get('trans'): b.inputs['Transmission Weight'].default_value = k['trans']
    if build: build(m, m.node_tree, b)
    MAT[name] = m; return m
def hexc(h):
    c = [(h >> s & 255) / 255 for s in (16, 8, 0)]; return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)
def N(t, kind, **inp):
    n = t.nodes.new(kind)
    for k, v in inp.items():
        if k in n.inputs: n.inputs[k].default_value = v
        else: setattr(n, k, v)
    return n
def ramp(t, src, stops):
    r = t.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
    while len(e) < len(stops): e.new(.5)
    for q, (p, c) in zip(e, stops): q.position = p; q.color = (*c, 1) if len(c) == 3 else c
    t.links.new(src, r.inputs[0]); return r
def bump(t, b, h, dist=.001, st=.3):
    q = t.nodes.new('ShaderNodeBump'); q.inputs['Strength'].default_value = st; q.inputs['Distance'].default_value = dist; t.links.new(h, q.inputs['Height']); t.links.new(q.outputs[0], b.inputs['Normal'])
OBJ = []
def add(me, m, name='o', dens=1, tag='room'):
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    if m: me.materials.append(m)
    o['dens'] = dens; o['tag'] = tag; OBJ.append(o); return o
def box(cx, cy, cz, w, h, d, m, bev=.002, seg=2, dens=1, tag='room', ry=0, drop=()):
    """w,h,d along lab x,y,z. drop: faces nobody sees, e.g. '-y'"""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts)
    if drop:
        D = {'+x': (1,0,0), '-x': (-1,0,0), '+y': (0,0,1), '-y': (0,0,-1), '+z': (0,-1,0), '-z': (0,1,0)}; bm.normal_update()
        bad = [f for f in bm.faces if any(f.normal.dot(Vector(D[k])) > .9 for k in drop)]
    else: bad = []
    if bev: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if not any(f in bad for f in e.link_faces)], offset=min(bev, w/2.1, h/2.1, d/2.1), segments=seg, affect='EDGES', profile=.5)
    if drop:
        bm.normal_update(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if any(f.normal.dot(Vector(D[k])) > .999 for k in drop)], context='FACES')
    if ry: bmesh.ops.rotate(bm, matrix=Matrix.Rotation(ry, 3, 'Z'), verts=bm.verts)
    bmesh.ops.translate(bm, vec=B(cx, cy, cz), verts=bm.verts); me = bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(40)); return add(me, m, 'box', dens, tag)
def quad(p, m, dens=1, tag='room', name='q'):
    me = bpy.data.meshes.new('q'); me.from_pydata([B(*q) for q in p], [], [(0,1,2,3)]); me.update(); return add(me, m, name, dens, tag)
def lathe(cx, cy, cz, prof, m, n=32, dens=1, tag='room', cap=False):
    if tag != 'near': n = max(12, int(n*(.45 if tag == 'room' else .6))//2*2)
    v, f = [], []
    for r, y in prof:
        for k in range(n): a = 2*math.pi*k/n; v.append(B(cx + r*math.cos(a), cy + y, cz + r*math.sin(a)))
    for j in range(len(prof)-1):
        for k in range(n): k1 = (k+1) % n; f.append((j*n+k, (j+1)*n+k, (j+1)*n+k1, j*n+k1))
    if cap: f.append(tuple((len(prof)-1)*n + k for k in range(n))[::-1])
    me = bpy.data.meshes.new('l'); me.from_pydata(v, [], f); me.update(); me.validate()
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(38)); return add(me, m, 'lathe', dens, tag)
def tube(pts, r, m, n=12, dens=1, tag='room', res=8):
    c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; s = c.splines.new('NURBS'); s.points.add(len(pts)-1)
    for q, p in zip(s.points, pts): q.co = (*B(*p), 1)
    s.use_endpoint_u = True; s.order_u = 3; c.bevel_depth = r; c.bevel_resolution = n//4 if tag == 'near' else 1; c.resolution_u = res if tag == 'near' else max(2, res//2); c.use_fill_caps = True
    o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o)
    for p in me.polygons: p.use_smooth = True
    me.materials.clear(); return add(me, m, 'tube', dens, tag)
