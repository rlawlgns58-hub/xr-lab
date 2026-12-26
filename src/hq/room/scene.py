"""the school laboratory. build() makes every object; tags: 'front' (near the work place, dense texture) and 'room'."""
from lib import *
X0, X1, Z0, Z1, F, C = -3.6, 3.6, -.62, 6.4, -.9, 1.9
def co(t, scale=(1,1,1), rot=(0,0,0)):
    c = t.nodes.new('ShaderNodeTexCoord'); m = N(t, 'ShaderNodeMapping'); m.inputs['Scale'].default_value = scale; m.inputs['Rotation'].default_value = rot; t.links.new(c.outputs['Object'], m.inputs[0]); return m.outputs[0]
def paint(c, sc=260):
    def f(m, t, b):
        p = co(t); n = N(t, 'ShaderNodeTexNoise', Scale=sc, Detail=3); t.links.new(p, n.inputs[0]); bump(t, b, n.outputs[0], .0012, .25)
        q = N(t, 'ShaderNodeTexNoise', Scale=1.3, Detail=5); t.links.new(p, q.inputs[0]); d = tuple(x*.95 for x in c); r = ramp(t, q.outputs[0], [(.35, d), (.65, c)]); t.links.new(r.outputs[0], b.inputs['Base Color'])
    return f
def tiles(m, t, b): # 100 mm glazed tiles on a wall facing +z
    c = t.nodes.new('ShaderNodeTexCoord'); s = N(t, 'ShaderNodeSeparateXYZ'); q = N(t, 'ShaderNodeCombineXYZ'); t.links.new(c.outputs['Object'], s.inputs[0]); t.links.new(s.outputs[0], q.inputs[0]); t.links.new(s.outputs[2], q.inputs[1])
    k = N(t, 'ShaderNodeTexBrick', offset=0.0, Scale=1.0); k.inputs['Color1'].default_value = (*hexc(0xeef0ec), 1); k.inputs['Color2'].default_value = (*hexc(0xe4e8e4), 1); k.inputs['Mortar'].default_value = (*hexc(0xb4b3ac), 1); k.inputs['Mortar Size'].default_value = .0016; k.inputs['Mortar Smooth'].default_value = .35; k.inputs['Brick Width'].default_value = .1; k.inputs['Row Height'].default_value = .1
    t.links.new(q.outputs[0], k.inputs[0]); t.links.new(k.outputs[0], b.inputs['Base Color']); r = N(t, 'ShaderNodeMapRange'); r.inputs[3].default_value = .09; r.inputs[4].default_value = .85; t.links.new(k.outputs[1], r.inputs[0]); t.links.new(r.outputs[0], b.inputs['Roughness'])
    iv = N(t, 'ShaderNodeMath', operation='SUBTRACT'); iv.inputs[0].default_value = 1; t.links.new(k.outputs[1], iv.inputs[1]); w = N(t, 'ShaderNodeTexNoise', Scale=9, Detail=1); t.links.new(c.outputs['Object'], w.inputs[0]); a = N(t, 'ShaderNodeMath', operation='MULTIPLY_ADD'); a.inputs[1].default_value = .35; t.links.new(w.outputs[0], a.inputs[0]); t.links.new(iv.outputs[0], a.inputs[2]); bump(t, b, a.outputs[0], .0016, .8)
def vinyl(m, t, b):
    p = co(t); k = N(t, 'ShaderNodeTexBrick', offset=0.0, Scale=1.0); k.inputs['Color1'].default_value = (*hexc(0xc9c5ba), 1); k.inputs['Color2'].default_value = (*hexc(0xbfbbb0), 1); k.inputs['Mortar'].default_value = (*hexc(0x8d897f), 1); k.inputs['Mortar Size'].default_value = .0014; k.inputs['Brick Width'].default_value = .45; k.inputs['Row Height'].default_value = .45; t.links.new(p, k.inputs[0])
    v = N(t, 'ShaderNodeTexVoronoi', Scale=95); t.links.new(p, v.inputs[0]); r = ramp(t, v.outputs['Color'], [(0, (.62,.6,.56)), (.3, (.95,.95,.95)), (.8, (1,1,1)), (1, (1.1,1.1,1.08))]); mx = N(t, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); mx.inputs[0].default_value = .8; t.links.new(k.outputs[0], mx.inputs[6]); t.links.new(r.outputs[0], mx.inputs[7]); t.links.new(mx.outputs[2], b.inputs['Base Color'])
    n = N(t, 'ShaderNodeTexNoise', Scale=2.2, Detail=6); t.links.new(p, n.inputs[0]); rr = N(t, 'ShaderNodeMapRange'); rr.inputs[1].default_value = .3; rr.inputs[2].default_value = .7; rr.inputs[3].default_value = .2; rr.inputs[4].default_value = .36; t.links.new(n.outputs[0], rr.inputs[0]); t.links.new(rr.outputs[0], b.inputs['Roughness'])
def ctile(m, t, b): # acoustic ceiling: 600 mm grid, pin holes
    p = co(t); k = N(t, 'ShaderNodeTexBrick', offset=0.0, Scale=1.0); k.inputs['Color1'].default_value = (*hexc(0xeeeeea), 1); k.inputs['Color2'].default_value = (*hexc(0xe9e9e5), 1); k.inputs['Mortar'].default_value = (*hexc(0xbdbdb8), 1); k.inputs['Mortar Size'].default_value = .006; k.inputs['Brick Width'].default_value = .6; k.inputs['Row Height'].default_value = .6; t.links.new(p, k.inputs[0])
    v = N(t, 'ShaderNodeTexVoronoi', Scale=55); t.links.new(p, v.inputs[0]); r = ramp(t, v.outputs['Distance'], [(.10, (.62,.62,.61)), (.2, (1,1,1))]); mx = N(t, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); mx.inputs[0].default_value = .75; t.links.new(k.outputs[0], mx.inputs[6]); t.links.new(r.outputs[0], mx.inputs[7]); t.links.new(mx.outputs[2], b.inputs['Base Color'])
def wood(c1, c2, along='x'):
    def f(m, t, b):
        p = co(t, (1.2, 22, 22) if along == 'x' else (22, 22, 1.2)); n = N(t, 'ShaderNodeTexNoise', Scale=2.2, Detail=8, Roughness=.6, Distortion=.6); t.links.new(p, n.inputs[0]); r = ramp(t, n.outputs[0], [(.3, c1), (.5, tuple((a+b)/2 for a, b in zip(c1, c2))), (.7, c2)]); t.links.new(r.outputs[0], b.inputs['Base Color']); bump(t, b, n.outputs[0], .0006, .2)
    return f
def epoxy(m, t, b):
    p = co(t); v = N(t, 'ShaderNodeTexVoronoi', Scale=260); t.links.new(p, v.inputs[0]); r = ramp(t, v.outputs['Color'], [(.0, hexc(0x3c4144)), (.22, hexc(0x25292c)), (.9, hexc(0x1f2326)), (1, hexc(0x4b5053))]); t.links.new(r.outputs[0], b.inputs['Base Color'])
def outdoors(m, t, b):
    im = bpy.data.images.load('outdoor.exr'); c = t.nodes.new('ShaderNodeUVMap'); i = t.nodes.new('ShaderNodeTexImage'); i.image = im; i.extension = 'EXTEND'; t.links.new(c.outputs[0], i.inputs[0]); e = t.nodes.new('ShaderNodeEmission'); e.inputs[1].default_value = 2.1; t.links.new(i.outputs[0], e.inputs[0]); t.links.new(e.outputs[0], t.nodes['Material Output'].inputs[0])
def cabinet(x0, x1, z0, z1, y0, y1, M, n, side='+z', dens=1, tag='room', handle='bar', drawers=False):
    """base cabinet with n doors on the side given"""
    w, d = x1-x0, z1-z0; box((x0+x1)/2, (y0+.08+y1)/2, (z0+z1)/2, w, y1-y0-.08, d, M['lam'], .002, 1, dens, tag, drop=('-y','+y')); box((x0+x1)/2, y0+.04, (z0+z1)/2, w-.1 if side[1]=='x' else w-.02, .08, d-.1, M['kick'], 0, 1, dens*.5, tag, drop=('-y','+y'))
    L = w if side[1] == 'z' else d; s = 1 if side[0] == '+' else -1; dw = L/n
    for i in range(n):
        a = -L/2 + dw*(i+.5); parts = [(y0+.10, y1-.17), (y1-.16, y1-.012)] if drawers else [(y0+.10, y1-.012)]
        for (ya, yb) in parts:
            hy = yb-.045 if yb-ya > .3 else (ya+yb)/2
            if side[1] == 'z':
                z = z1 if s > 0 else z0; box((x0+x1)/2+a, (ya+yb)/2, z+s*.0095, dw-.004, yb-ya, .018, M['door'], .0016, 2, dens, tag, drop=('-z' if s > 0 else '+z',))
                hx = (x0+x1)/2+a; pull(hx, hy, z+s*.018, s, 'z', M, dens, tag)
            else:
                x = x1 if s > 0 else x0; box(x+s*.0095, (ya+yb)/2, (z0+z1)/2+a, .018, yb-ya, dw-.004, M['door'], .0016, 2, dens, tag, drop=('-x' if s > 0 else '+x',)); pull(x+s*.018, hy, (z0+z1)/2+a, s, 'x', M, dens, tag)
def pull(x, y, z, s, ax, M, dens, tag, L=.128):
    k = .028*s
    if ax == 'z': P = [(x-L/2, y, z), (x-L/2, y, z+k*.9), (x-L/2+.006, y, z+k), (x+L/2-.006, y, z+k), (x+L/2, y, z+k*.9), (x+L/2, y, z)]
    else: P = [(x, y, z-L/2), (x+k*.9, y, z-L/2), (x+k, y, z-L/2+.006), (x+k, y, z+L/2-.006), (x+k*.9, y, z+L/2), (x, y, z+L/2)]
    tube(P, .005, M['steel'], 8, dens, tag, 4)
def tap(x, y, z, M, dens, tag, s=1):
    lathe(x, y, z, [(.026,0),(.026,.006),(.016,.012),(.013,.02),(.013,.06)], M['chrome'], 24, dens, tag); tube([(x, y+.05, z), (x, y+.27, z), (x, y+.34, z+.02*s), (x, y+.345, z+.09*s), (x, y+.31, z+.135*s), (x, y+.25, z+.14*s)], .0095, M['chrome'], 12, dens, tag, 12)
    lathe(x, y+.228, z+.14*s, [(.006,0),(.008,.004),(.0105,.026)], M['chrome'], 16, dens, tag); tube([(x-.012, y+.045, z), (x-.05, y+.05, z)], .006, M['chrome'], 8, dens, tag); box(x-.062, y+.055, z, .03, .012, .014, M['blue'], .004, 2, dens, tag)
def sink(x, y, z, w, d, M, dens, tag):
    "basin seen as a dark steel tray standing in the top"
    for (cx, cz, a, b) in [(x, z-d/2, w+.03, .015), (x, z+d/2, w+.03, .015), (x-w/2, z, .015, d), (x+w/2, z, .015, d)]: box(cx, y+.002, cz, a, .006, b, M['steel'], .002, 1, dens, tag, drop=('-y',))
    h = .16; x0, x1, z0, z1 = x-w/2, x+w/2, z-d/2, z+d/2
    quad([(x0,y-h,z1),(x1,y-h,z1),(x1,y-h,z0),(x0,y-h,z0)], M['sinkm'], dens, tag); quad([(x0,y-h,z0),(x1,y-h,z0),(x1,y,z0),(x0,y,z0)], M['sinkm'], dens, tag); quad([(x1,y-h,z1),(x0,y-h,z1),(x0,y,z1),(x1,y,z1)], M['sinkm'], dens, tag); quad([(x0,y-h,z1),(x0,y-h,z0),(x0,y,z0),(x0,y,z1)], M['sinkm'], dens, tag); quad([(x1,y-h,z0),(x1,y-h,z1),(x1,y,z1),(x1,y,z0)], M['sinkm'], dens, tag)
def topslab(x0, x1, z0, z1, y, M, dens, tag, hole=None):
    if not hole: box((x0+x1)/2, y-.0175, (z0+z1)/2, x1-x0, .035, z1-z0, M['epoxy'], .003, 2, dens, tag); return
    a, b, c, d = hole
    for (p, q, r, s) in [(x0, a, z0, z1), (b, x1, z0, z1), (a, b, z0, c), (a, b, d, z1)]: box((p+q)/2, y-.0175, (r+s)/2, q-p, .035, s-r, M['epoxy'], 0, 1, dens, tag)
def stool(x, z, M, tag='room'):
    y = F; h = .47; lathe(x, y+h, z, [(.14,0),(.152,.004),(.155,.016),(.15,.028),(.13,.033),(0,.034)], M['seat'], 32, 1, tag); tube([(x+.115*math.cos(a), y+.2, z+.115*math.sin(a)) for a in [i*math.pi/8 for i in range(17)]], .006, M['steel'], 8, 1, tag, 3)
    for i in range(4): a = math.pi/4+i*math.pi/2; tube([(x+.105*math.cos(a), y+h, z+.105*math.sin(a)), (x+.15*math.cos(a), y+.004, z+.15*math.sin(a))], .009, M['steel'], 8, 1, tag, 2)
def bottle(x, y, z, r, h, m, cap, dens, tag, label=None):
    lathe(x, y, z, [(0,0),(r*.93,0),(r,r*.06),(r,h*.62),(r*.93,h*.70),(r*.6,h*.78),(r*.42,h*.83),(r*.4,h*.9)], m, 36, dens, tag); lathe(x, y+h*.88, z, [(r*.5,0),(r*.52,.002),(r*.52,h*.11),(r*.47,h*.12),(0,h*.12)], cap, 30, dens, tag)
    if label: # paper label: a bent sheet
        n = 14; V = [(x+(r+.0004)*math.sin(a), y+yy, z+(r+.0004)*math.cos(a)) for yy in (h*.14, h*.52) for a in [(-1+2*i/n)*1.05+math.atan2(-x, .5-z)*.9 for i in range(n+1)]]; me = bpy.data.meshes.new('lb'); me.from_pydata([B(*v) for v in V], [], [(i, i+1, n+2+i, n+1+i) for i in range(n)]); me.update()
        for p in me.polygons: p.use_smooth = True
        uv = me.uv_layers.new(name='img')
        for p in me.polygons:
            for li in p.loop_indices: v = me.loops[li].vertex_index; uv.data[li].uv = ((v % (n+1))/n, v // (n+1))
        add(me, label, 'label', dens*1.3, tag)
def flask(x, y, z, s, M, col, dens, tag, fill=.42): # Erlenmeyer, the liquid is a solid touching the glass
    lathe(x, y, z, [(p*s, q*s) for p, q in [(0,0),(.040,0),(.0432,.0025),(.0428,.008),(.017,.092),(.0145,.1),(.0143,.128),(.0165,.1335),(.0152,.1345),(.0131,.129),(.0131,.1),(.0156,.091),(.0412,.0085),(.0395,.002),(0,.002)]], M['glass'], 48, dens, tag)
    yb = .092*fill; rt = .0412-(yb-.0085)/(.091-.0085)*(.0412-.0156); lathe(x, y, z, [(p*s, q*s) for p, q in [(0,.0022),(.0393,.0022),(.0410,.0087),(rt, yb),(0, yb)]], mat('liq%x' % col, hexc(col), .02, trans=1), 48, dens, tag)
def beaker(x, y, z, r, h, M, dens, tag):
    lathe(x, y, z, [(0,0),(r*.92,0),(r,r*.08),(r,h*.97),(r*1.05,h),(r*1.03,h*1.004),(r*.955,h*.97),(r*.955,r*.1),(r*.9,.002),(0,.002)], M['glass'], 40, dens, tag)
def label_mat(name, title, sub, col):
    from PIL import Image, ImageDraw, ImageFont; import glob
    im = Image.new('RGB', (512, 300), (250, 249, 244)); d = ImageDraw.Draw(im); fp = LFONT; fit = lambda t, m: ImageFont.truetype(fp, int(min(m, m*330/max(1, ImageFont.truetype(fp, m).getlength(t))))); f1, f2 = fit(title, 104), fit(sub, 62); d.rectangle([0, 0, 512, 46], fill=col); d.text((256, 125), title, font=f1, anchor='mm', fill=(25, 28, 30)); d.text((256, 226), sub, font=f2, anchor='mm', fill=(60, 64, 66)); p = '/tmp/lb_%s.png' % name; im.save(p)
    def f(m, t, b): i = t.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(p); u = t.nodes.new('ShaderNodeUVMap'); u.uv_map = 'img'; t.links.new(u.outputs[0], i.inputs[0]); t.links.new(i.outputs[0], b.inputs['Base Color'])
    return mat('lb_'+name, rough=.65, build=f)
LFONT = None
def build(font):
    global LFONT; LFONT = font
    M = dict(wall=mat('wall', rough=.85, build=paint(hexc(0xebe8df))), tile=mat('tile', build=tiles), floor=mat('floor', build=vinyl, spec=.45), ceil=mat('ceil', rough=.95, build=ctile), lam=mat('lam', hexc(0xdcdcd6), .45), door=mat('door', hexc(0xe7e6df), .33), kick=mat('kick', hexc(0x3b3d3e), .6), steel=mat('steel', (.62,.62,.61), .28, 1), sinkm=mat('sinkm', (.70,.71,.71), .42, .55), chrome=mat('chrome', (.85,.85,.85), .07, 1), alu=mat('alu', (.72,.73,.74), .38, 1), epoxy=mat('epoxy', rough=.24, build=epoxy, spec=.5),
        blue=mat('blue', hexc(0x2362b5), .35), seat=mat('seat', rough=.4, build=wood(hexc(0xb98a5a), hexc(0xd0a673))), wood=mat('wood', rough=.42, build=wood(hexc(0xc79f70), hexc(0xdcbb8e)), coat=.25), black=mat('black', hexc(0x17191a), .4), white=mat('whitep', hexc(0xeeeeea), .35), glass=mat('glass', (1,1,1), .0, trans=1), amber=mat('amber', hexc(0x9a4f14), .04, trans=.92), led=mat('led', (1,1,1), .5, emit=(1,.965,.91), strength=8.0), chalk=mat('chalk', hexc(0x21483b), .75, build=None), red=mat('red', hexc(0xb81f1c), .3, coat=.6), sill=mat('sill', hexc(0xd9d7cf), .3), rub=mat('rub', hexc(0x4a4d4f), .8), blind=mat('blind', hexc(0xe3ddcc), .9), green=mat('grn', hexc(0x1f8a56), .5), cork=mat('cork', hexc(0xb28a5c), .95))
    M['glass'].node_tree.nodes['Principled BSDF'].inputs['IOR'].default_value = 1.47
    # ------- shell
    fr = lambda a, b, c, d, m, dn, tg, z=Z0: quad([(a, c, z), (b, c, z), (b, d, z), (a, d, z)], m, dn, tg)
    fr(-1.9, 1.9, .42, 1.4, M['wall'], 1, 'near'); fr(-1.9, 1.9, 1.4, C, M['wall'], .4, 'front'); fr(X0, -1.9, .42, C, M['wall'], .35, 'front'); fr(1.9, X1, .42, C, M['wall'], .35, 'front'); fr(-1.7, 1.7, -.02, .42, M['tile'], 1, 'near', Z0+.006); fr(X0, -1.7, -.02, .42, M['tile'], .55, 'front', Z0+.006); fr(1.7, X1, -.02, .42, M['tile'], .55, 'front', Z0+.006); box(0, .4225, Z0+.005, 3.4, .008, .012, M['alu'], .001, 1, .6, 'near', drop=('-z',)); [box(q*2.65, .4225, Z0+.005, 1.9, .008, .012, M['alu'], .001, 1, .6, 'front', drop=('-z',)) for q in (-1, 1)]
    fr(X0, X1, F, -.02, M['wall'], .1, 'front')
    quad([(X0,F,Z1),(X1,F,Z1),(X1,F,Z0),(X0,F,Z0)], M['floor'], 1); quad([(X0,C,Z0),(X1,C,Z0),(X1,C,Z1),(X0,C,Z1)], M['ceil'], .62)
    quad([(X1,F,Z0),(X1,F,Z1),(X1,C,Z1),(X1,C,Z0)], M['wall'], .8); quad([(X1,F,Z1),(X0,F,Z1),(X0,C,Z1),(X1,C,Z1)], M['wall'], .8)
    # ------- window wall (left): piers, sill, head
    ys, yh = .06, 1.62; W = [(.25, 2.05), (2.35, 4.15), (4.45, 6.1)]; E = [Z0] + [v for w in W for v in w] + [Z1]
    lw = lambda a, b, c, d: quad([(X0,c,b),(X0,c,a),(X0,d,a),(X0,d,b)], M['wall'], 1)
    lw(Z0, Z1, F, ys); lw(Z0, Z1, yh, C)
    for i in range(0, len(E), 2): lw(E[i], E[i+1], ys, yh)
    for a, b in W:
        m, D = (a+b)/2, .2; xo = X0-D
        quad([(X0,ys,b),(xo,ys,b),(xo,ys,a),(X0,ys,a)][::-1], M['sill'], 1); quad([(X0,yh,a),(xo,yh,a),(xo,yh,b),(X0,yh,b)][::-1], M['wall'], 1); quad([(X0,ys,a),(xo,ys,a),(xo,yh,a),(X0,yh,a)][::-1], M['wall'], 1); quad([(xo,ys,b),(X0,ys,b),(X0,yh,b),(xo,yh,b)][::-1], M['wall'], 1)
        box(X0+.012, ys-.012, m, .06, .024, b-a+.08, M['sill'], .004, 2, 1)
        x = xo+.05
        for (y, z, h, d) in [(ys+.025, m, .05, b-a), (yh-.025, m, .05, b-a), ((ys+yh)/2, a+.025, yh-ys, .05), ((ys+yh)/2, b-.025, yh-ys, .05)]: box(x, y, z, .09, h, d, M['alu'], .002, 1, 1)
        for z0, z1, xx in [(a+.05, m+.03, x-.012), (m-.03, b-.05, x+.022)]:
            for (y, z, h, d) in [(ys+.075, (z0+z1)/2, .05, z1-z0), (yh-.07, (z0+z1)/2, .04, z1-z0), ((ys+yh)/2, z0+.02, yh-ys-.1, .04), ((ys+yh)/2, z1-.02, yh-ys-.1, .04)]: box(xx, y, z, .028, h, d, M['alu'], .002, 1, 1)
        box(x+.045, (ys+yh)/2-.1, m-.01, .014, .09, .02, M['black'], .003, 2, 1)
        dz = .34 if a < 1 else .52; box(X0+.03, yh-.02, m, .06, .07, b-a+.04, M['white'], .006, 2, 1); box(X0+.03, yh-.05-dz/2, m, .0016, dz, b-a-.02, M['blind'], 0, 1, 1); lathe(X0+.03, yh-.05-dz-.012, 0, [(0,0)], M['white'], 4) if 0 else box(X0+.03, yh-.05-dz, m, .014, .022, b-a-.02, M['white'], .004, 2, 1)
    # outside view on a bent sheet, equirect strip lat -30..30, lon -90..90 about -x seen from (-1.5,.35,1.2)
    n = 48; V, Fc, U = [], [], []; R0 = 14
    for j in range(9):
        for i in range(n+1):
            lo = math.radians(-88+176*i/n); la = math.radians(-29.5+59*j/8); V.append(B(-1.5-R0*math.cos(la)*math.cos(lo), .35+R0*math.sin(la), 1.2-R0*math.cos(la)*math.sin(lo))); U.append(((math.degrees(lo)+90)/180, (math.degrees(la)+30)/60))
    for j in range(8):
        for i in range(n): k = j*(n+1)+i; Fc.append((k, k+1, k+n+2, k+n+1))
    me = bpy.data.meshes.new('out'); me.from_pydata(V, [], Fc); me.update(); u = me.uv_layers.new(name='UVMap')
    for p in me.polygons:
        for li in p.loop_indices: u.data[li].uv = U[me.loops[li].vertex_index]
    o = add(me, mat('outdoors', build=outdoors), 'outdoor', 1, 'none'); o.visible_diffuse = False; o.visible_shadow = False
    # ------- work place: cabinet under the top (the top itself is drawn live; a stand-in is kept for light and reflections)
    cabinet(-.82, .82, -.6, .22, F, -.035, M, 4, '+z', .5, 'front', drawers=True); st = box(0, -.0175, -.165, 1.7, .035, .91, M['epoxy'], .004, 2, 1, 'none'); st.name = 'worktop'
    # ------- counters along the front wall
    for s in (-1, 1):
        a, b = (X0, -.853) if s < 0 else (.853, X1); cabinet(a, b, Z0, -.06, F, -.035, M, 5, '+z', .4, 'front', drawers=True)
        sx = -1.95 if s < 0 else 2.75; topslab(a, b, Z0, -.03, -.0, M, .55, 'front', (sx-.25, sx+.25, -.48, -.14)); sink(sx, 0, -.31, .5, .34, M, .4, 'front'); tap(sx+.0, 0, -.55, M, .6, 'front')
    # shelf over the work place
    box(0, .43, -.515, 1.5, .022, .2, M['wood'], .003, 2, 1, 'near')
    for x in (-.55, 0, .55): box(x, .36, -.608, .024, .12, .006, M['steel'], .001, 1, 1, 'near'); tube([(x, .31, -.6), (x, .4, -.47), (x, .417, -.44)], .005, M['steel'], 8, 1, 'near')
    g = lambda n, a, b, c: label_mat(n, a, b, c); D = 1.15; y = .4412
    bottle(-.68, y, -.53, .036, .165, M['amber'], M['black'], D, 'near', g('hcl', '염산', 'HCl', (190,40,36))); bottle(-.59, y, -.515, .036, .165, M['amber'], M['black'], D, 'near', g('nh3', '암모니아수', 'NH₃', (190,40,36))); bottle(-.505, y, -.535, .032, .145, M['white'], M['blue'], D, 'near', g('naoh', '수산화 나트륨', 'NaOH', (36,90,170)))
    flask(-.405, y, -.52, 1.0, M, 0x2f6fe0, D, 'near'); beaker(.375, y, -.53, .034, .09, M, D, 'near'); beaker(.375, y+.003, -.53, .025, .068, M, D, 'near'); flask(.465, y, -.515, 1.0, M, 0xf0b81c, D, 'near'); flask(.565, y, -.53, 1.12, M, 0xd8357f, D, 'near', .34); bottle(.665, y, -.525, .034, .155, M['white'], M['red'], D, 'near', g('cuso4', '황산 구리', 'CuSO₄', (36,90,170)))
    # wall cabinets with glass doors
    def wallcab(a, b, y0, y1, seed, tag='front', dens=.45):
        d = .32; z = Z0+d; r = random.Random(seed); t = .018; m = (a+b)/2
        for (x, y, w, h) in [(a+t/2, (y0+y1)/2, t, y1-y0), (b-t/2, (y0+y1)/2, t, y1-y0), (m, y0+t/2, b-a, t), (m, y1-t/2, b-a, t)]: box(x, y, Z0+d/2, w, h, d, M['lam'], .001, 1, dens, tag)
        fr(a, b, y0, y1, M['lam'], dens*.7, tag, Z0+.004); ym = (y0+y1)/2; box(m, ym, Z0+d/2-.01, b-a-.03, .012, d-.04, M['lam'], .001, 1, dens, tag); nd = max(2, round((b-a)/.5)); w = (b-a)/nd
        for i in range(nd):
            cx = a+w*(i+.5)
            for (x, y, ww, h) in [(cx-w/2+.022, ym, .04, y1-y0-.004), (cx+w/2-.022, ym, .04, y1-y0-.004), (cx, y0+.022, w-.084, .04), (cx, y1-.022, w-.084, .04)]: box(x, y, z+.009, ww, h, .018, M['door'], .0014, 1, dens, tag)
            pull(cx + (.5*w-.022)*(1 if i % 2 == 0 else -1), y0+.12, z+.018, 1, 'z', M, dens, tag, .014)
        for yy in (y0+t, ym+.006):
            x = a+.09
            while x < b-.09:
                k = r.random(); q = z-.13-r.random()*.07
                if k < .3: bottle(x, yy, q, .034, .15, M['amber'], M['black'], dens, tag)
                elif k < .5: bottle(x, yy, q, .032, .14, M['white'], M[r.choice(['blue','red','green'])], dens, tag)
                elif k < .75: beaker(x, yy, q, .036, .1, M, dens, tag)
                else: flask(x, yy, q, 1.05, M, r.choice([0x2f6fe0, 0x31a06a, 0xf0b81c, 0xffffff]), dens, tag, .3)
                x += .1+r.random()*.05
    wallcab(-3.42, -1.42, .62, 1.34, 5); wallcab(1.86, 3.46, .62, 1.34, 9)
    # sockets, clock, things on the side counters
    for x in (-1.2, 1.25, -.95): box(x, .24, Z0+.012, .12, .075, .012, M['white'], .004, 2, .8, 'near', drop=('-z',)); [lathe(x+dx, .24, 0, [(0,0)], M['black'], 3) if 0 else box(x+dx, .24, Z0+.0185, .026, .026, .002, M['kick'], .0009, 1, .8, 'near') for dx in (-.027, .027)]
    cx, cy, cz = -.78, 1.13, Z0+.02
    def disc(r0, r1, z, m, d=.8): # ring on the wall
        k = 64; V = [B(cx+r*math.cos(a), cy+r*math.sin(a), z) for r in (r0, r1) for a in [2*math.pi*i/k for i in range(k)]]; me = bpy.data.meshes.new('d'); me.from_pydata(V, [], [(i, (i+1) % k, k+(i+1) % k, k+i) for i in range(k)][::1]); me.update(); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bm.to_mesh(me); bm.free(); me.flip_normals(); add(me, m, 'disc', d, 'near')
    disc(.0001, .142, cz+.004, M['white']); tube([(cx+.145*math.cos(a), cy+.145*math.sin(a), cz+.004) for a in [2*math.pi*i/40 for i in range(41)]], .011, M['black'], 12, .8, 'near', 2)
    for i in range(60):
        a = math.pi*2*i/60; L = .016 if i % 5 == 0 else .006; w = .0042 if i % 5 == 0 else .0014; r = .124; p = lambda rr, s: (cx+rr*math.sin(a)+s*math.cos(a), cy+rr*math.cos(a)-s*math.sin(a), cz+.0052); quad([p(r-L, -w/2), p(r-L, w/2), p(r, w/2), p(r, -w/2)], M['black'], .8, 'near')
    for a, L, w in [(math.radians(305+5), .07, .0065), (math.radians(60), .104, .0045)]: p = lambda rr, s: (cx+rr*math.sin(a)+s*math.cos(a), cy+rr*math.cos(a)-s*math.sin(a), cz+.008); quad([p(-.018, -w/2), p(-.018, w/2), p(L, w/2), p(L, -w/2)], M['black'], .8, 'near')
    # test tube rack, drying rack, microscope-like covers on the side counters
    for x in (-1.32,): 
        box(x, .012, -.38, .24, .012, .07, M['wood'], .002, 1, .7, 'front'); box(x, .085, -.38, .24, .01, .07, M['wood'], .002, 1, .7, 'front'); [box(x+s*.115, .05, -.38, .01, .09, .07, M['wood'], .001, 1, .7, 'front') for s in (-1, 1)]
        for i in range(6): lathe(x-.09+i*.036, .02, -.38, [(0,0),(.006,.002),(.009,.009),(.009,.13),(.0105,.132),(.008,.131),(.008,.01),(0,.003)], M['glass'], 20, .7, 'front'); lathe(x-.09+i*.036, .0225, -.38, [(0,0),(.0055,.001),(.0078,.008),(.0078,.05),(0,.05)], mat('tl%d' % i, hexc([0xd23b3b,0xe08a2b,0xe0c72b,0x3b9e55,0x2f6fd0,0x6b45b5][i]), .02, trans=1), 20, .7, 'front')
    lathe(-2.6, 0, -.33, [(.06,0),(.07,.004),(.07,.19),(.066,.2),(0,.2)], M['white'], 36, .5, 'front'); box(1.35, .09, -.42, .27, .18, .2, M['white'], .012, 3, .6, 'front'); box(1.35, .12, -.3185, .16, .06, .003, M['black'], .001, 1, .6, 'front'); lathe(1.30, .18, -.42, [(.06,0),(.07,.002),(.07,.012),(.066,.014),(0,.014)], M['steel'], 40, .6, 'front'); beaker(1.72, 0, -.35, .045, .12, M, .6, 'front'); beaker(1.86, 0, -.42, .035, .095, M, .6, 'front'); beaker(1.80, 0, -.25, .028, .075, M, .6, 'front')
    # ------- ceiling: LED panels, air conditioner, sprinklers
    for z in (.3, 2.1, 3.9, 5.7):
        for x in (-2.1, 0, 2.1): box(x, C-.006, z, 1.24, .012, .34, M['white'], .002, 1, .7, drop=('+y',)); quad([(x-.6,C-.0125,z-.15),(x+.6,C-.0125,z-.15),(x+.6,C-.0125,z+.15),(x-.6,C-.0125,z+.15)], M['led'], .3)
    box(0, C-.018, 3.0, .95, .036, .95, M['white'], .012, 3, .8, drop=('+y',)); box(0, C-.04, 3.0, .5, .01, .5, M['lam'], .004, 2, .8)
    for s in (-1, 1): box(s*.36, C-.0375, 3.0, .06, .004, .62, M['kick'], .001, 1, .8); box(0, C-.0375, 3.0+s*.36, .62, .004, .06, M['kick'], .001, 1, .8)
    for x, z in [(-1.1, 1.2), (1.1, 1.2), (-1.1, 4.8), (1.1, 4.8)]: lathe(x, C-.03, z, [(0,0),(.02,.002),(.024,.014),(.045,.028),(.045,.03)], M['white'], 24, .8)
    # ------- student benches
    for cz in (2.45, 4.45):
        for cx in (-1.75, 1.75):
            topslab(cx-.95, cx+.95, cz-.45, cz+.45, -.06, M, 1.1, 'room', (cx-.2, cx+.2, cz-.15, cz+.15)); sink(cx, -.06, cz, .4, .3, M, .7, 'room'); tap(cx+.27, -.06, cz, M, 1, 'room', 1); cabinet(cx-.85, cx+.85, cz-.3, cz+.3, F, -.095, M, 4, '-z', .9, 'room'); box(cx, -.49, cz+.3095, 1.69, .73, .018, M['door'], .002, 1, .6)
            for i in range(3): stool(cx-.6+.6*i, cz-.62+R.uniform(-.04,.04), M); stool(cx-.6+.6*i, cz+.62+R.uniform(-.04,.04), M)
            r = random.Random(cz*10+cx); beaker(cx-.5, -.06, cz+.1, .04, .11, M, 1.2, 'room'); flask(cx-.63, -.06, cz-.05, 1.2, M, r.choice([0x2f6fe0,0x31a06a,0xd8357f]), 1.2, 'room')
            x, z = cx+.62, cz-.02; box(x, -.054, z, .2, .012, .13, M['black'], .002, 1, 1.1); tube([(x-.06, -.05, z), (x-.06, .5, z)], .006, M['steel'], 8, 1.1); tube([(x-.075, .22, z), (x+.05, .22, z)], .005, M['steel'], 8, 1.1); tube([(x+.05+.035*math.cos(a), .22, z+.035*math.sin(a)) for a in [math.pi*i/8 for i in range(17)]], .003, M['steel'], 8, 1.1, 'room', 3)
    # ------- back wall: chalkboard; right wall: door, notice board, tall cabinet
    z = Z1-.03; box(0, .45, z, 3.9, 1.22, .03, M['chalk'], .002, 1, 1, drop=('+z',))
    for (x, y, w, h) in [(0, 1.075, 4.0, .04), (0, -.175, 4.0, .04), (-1.98, .45, .04, 1.25), (1.98, .45, .04, 1.25)]: box(x, y, z, w, h, .05, M['alu'], .003, 1, .9)
    box(0, -.2, z-.05, 3.9, .012, .09, M['alu'], .002, 1, .9); [box(-1+i*.09, -.186, z-.05, .06, .012, .012, mat('ch%d' % (i % 3), hexc([0xf4f4f0,0xf2d24a,0xe88ca0][i % 3]), .9), .003, 1, 1) for i in range(5)]
    x = X1; ry = lambda y0, y1, z0, z1, d, m, b=.003, dn=.9: box(x-d/2, (y0+y1)/2, (z0+z1)/2, d, y1-y0, z1-z0, m, b, 1, dn, 'room', drop=('+x',))
    doorm = mat('doorw', rough=.45, build=wood(hexc(0xb98f62), hexc(0xcba57a), 'y')); ry(F, F+2.12, 4.95, 6.05, .05, M['alu']); ry(F+.01, F+2.06, 5.0, 6.0, .06, doorm); ry(.15, .75, 5.25, 5.5, .064, M['black']); tube([(x-.06, -.0, 5.1), (x-.1, -.0, 5.1), (x-.1, .0, 5.22)], .009, M['steel'], 8, 1); ry(-.05, 1.05, 2.6, 4.4, .03, M['cork']); [ry(q0, q1, z0, z1, .034, mat('pp%d' % i, hexc([0xf7f5ec,0xdfeaf5,0xf6e7b8,0xf5f5f5,0xd7ecd9][i]), .8), 0) for i, (q0, q1, z0, z1) in enumerate([(.45,.85,2.75,3.05),(.35,.78,3.2,3.5),(.5,.9,3.65,3.95),(.02,.35,2.85,3.1),(.05,.4,3.75,4.2)])]
    for (y, z, h, d) in [(1.05, 3.5, .03, 1.86), (-.05, 3.5, .03, 1.86), (.5, 2.6, 1.13, .03), (.5, 4.4, 1.13, .03)]: box(x-.02, y, z, .04, h, d, M['alu'], .002, 1, .9)
    cabinet(X1-.45, X1, .15, 2.1, F, -.0, M, 4, '-x', .8); 
    for (y, h) in [(.9, .02), (.012, .02)]: box(X1-.225, y, 1.125, .45, h, 1.95, M['lam'], .002, 1, .8)
    for z_ in (.16, 1.125, 2.09): box(X1-.225, .46, z_, .44, .88, .018, M['lam'], .001, 1, .8)
    box(X1-.24, .46, 1.125, .4, .016, 1.9, M['lam'], .001, 1, .8)
    r = random.Random(4)
    for yy in (.024, .47):
        z_ = .3
        while z_ < 2.0:
            if abs(z_-1.125) > .07: h = r.uniform(.16, .3); box(X1-.2, yy+h/2, z_, r.uniform(.18,.26), h, .035+r.random()*.03, mat('bk%d' % r.randrange(7), hexc([0x9c3b35,0x2d5f8f,0x3d7a57,0xd2a93e,0x6a5a88,0xe5e0d2,0x44525c][r.randrange(7)]), .6), .002, 1, .8)
            z_ += .07
    lathe(X1-.14, F, 4.72, [(.07,0),(.08,.01),(.08,.4),(.06,.46),(.025,.49),(.02,.52),(0,.52)], M['red'], 32, 1); box(X1-.14, F+.54, 4.72, .03, .05, .1, M['black'], .005, 2, 1)
    box(X0+.09, F+.42, 1.15, .1, .55, 1.5, M['white'], .01, 2, .8); [box(X0+.145, F+.42, .45+i*.05, .012, .5, .03, M['white'], .004, 1, .8) for i in range(29)]
    # skirting
    for (cx, cz, w, d) in [(0, Z1-.006, 7.2, .012), (X1-.006, 3.5, .012, 5.8), (X0+.006, 3.1, .012, 6.6)]: box(cx, F+.05, cz, w, .1, d, M['rub'], .002, 1, .7)
    return M
def light(sky=1, sun=1):
    S = bpy.context.scene; W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (0,0,0,1)
    for a, b in [(.25, 2.05), (2.35, 4.15), (4.45, 6.1)]:
        l = bpy.data.lights.new('win', 'AREA'); l.shape = 'RECTANGLE'; l.size = b-a-.1; l.size_y = 1.46; l.energy = 50*sky*(b-a)/1.8; l.color = (.84,.92,1); o = bpy.data.objects.new('win', l); S.collection.objects.link(o); o.location = B(X0-.24, .84, (a+b)/2); o.rotation_euler = (math.radians(90), 0, math.radians(-90)); o.visible_camera = False; o.visible_glossy = False; o.visible_transmission = False
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = 4.6*sun; l.angle = .009; l.color = (1,.92,.8); o = bpy.data.objects.new('sun', l); S.collection.objects.link(o); d = B(math.cos(.72)*.93, -math.sin(.72), -.36*math.cos(.72)); o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
