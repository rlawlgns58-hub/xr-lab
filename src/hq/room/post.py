"""denoise the bakes, expose and tone them like the page does (Khronos neutral), write webp"""
import numpy as np, sys
try: import pyoidn
except Exception: pyoidn = None
from PIL import Image
O="out/"; EXPO=1.2; WB=np.array([.955, 1, 1.075], 'f')
def neutral(c):
    c = c.copy(); x = c.min(-1); off = np.where(x < .08, x-6.25*x*x, .04); c -= off[..., None]; p = c.max(-1); st = .8-.04; d = 1-st; n = 1-d*d/(p+d-st); k = p >= st; g = 1-1/(.15*(p-n)+1); r = c*(n/np.maximum(p, 1e-6))[..., None]; r = r*(1-g)[..., None]+n[..., None]*g[..., None]; return np.where(k[..., None], r, c)
def srgb(c): c = np.clip(c, 0, 1); return np.where(c <= .0031308, c*12.92, 1.055*c**(1/2.4)-.055)
def dn(col, alb):
    d = pyoidn.Device(); d.commit(); f = pyoidn.Filter(d, 'RT'); out = np.zeros_like(col); f.set_image('color', col, pyoidn.OIDN_FORMAT_FLOAT3, col.shape[1], col.shape[0]); f.set_image('albedo', alb, pyoidn.OIDN_FORMAT_FLOAT3, col.shape[1], col.shape[0]); f.set_image('output', out, pyoidn.OIDN_FORMAT_FLOAT3, col.shape[1], col.shape[0]); f.set_bool('hdr', True); f.commit(); f.execute(); e = d.get_error() if hasattr(d, 'get_error') else None; print('oidn', e); return out
if __name__ == "__main__":
    EXPO = float(sys.argv[1]) if len(sys.argv) > 1 else 1.2
    for t in (sys.argv[2].split(',') if len(sys.argv) > 2 else ('near','front','room')):
        c = np.ascontiguousarray(np.load(O+t+'C.npy').astype('f4')); a = np.ascontiguousarray(np.clip(np.load(O+t+'A.npy').astype('f4'), 0, 1)); o = dn(c, a); print(t, c.mean(), o.mean())
        g = np.load(O+t+'_geo.npz'); u = g['u']; vm = u[:, 1].max(); H = o.shape[0]; crop = int(np.ceil((vm*H+4)/64)*64) if vm < .8 else H; o = o[:crop]; u = u.copy(); u[:, 1] *= H/crop
        with open(O+t+'.bin', 'wb') as f: p = g['p'].astype('<f4'); i = g['i'].astype('<u4'); np.array([len(p), len(i)], '<u4').tofile(f); p.tofile(f); np.round(np.clip(u, 0, 1)*65535).astype('<u2').tofile(f); i.tofile(f)
        print(t, 'v range', vm, o.shape, len(p), len(i)//3)
        im = (srgb(neutral(np.maximum(o, 0)*WB*EXPO))*255+.5).astype('u1')[::-1]; Image.fromarray(im).save(O+t+'.webp', quality=90, method=5); Image.fromarray(im).resize((1000,1000*im.shape[0]//im.shape[1])).save('/tmp/at_%s.jpg' % t)
