"""env.exr -> env.bin (rgb9e5, bottom row first), outdoor.exr -> outdoor.webp, copy all into the repository"""
import os, sys, shutil; os.environ['OPENCV_IO_ENABLE_OPENEXR'] = '1'
import numpy as np, bpy; sys.argv = sys.argv; from post import neutral, srgb, WB; from PIL import Image
D = '../../../hq/'; O = 'out/'
def load(p): i = bpy.data.images.load(p); i.colorspace_settings.name = 'Linear Rec.709'; a = np.zeros(i.size[0]*i.size[1]*4, 'f'); i.pixels.foreach_get(a); return a.reshape(i.size[1], i.size[0], 4)[:, :, :3]
def e9(c):
    c = np.clip(c, 0, 65408); m = c.max(-1); e = np.maximum(-16, np.floor(np.log2(np.maximum(m, 1e-20))))+16; d = 2.0**(e-24); e = np.where(np.floor(m/d+.5) == 512, e+1, e); d = 2.0**(e-24); q = np.floor(c/d[..., None]+.5).astype('u4'); return q[..., 0] | q[..., 1] << 9 | q[..., 2] << 18 | e.astype('u4') << 27
def outdoor(k=2.1, ex=1.2):
    a = load('outdoor.exr')*k*ex; g = a.mean(-1, keepdims=True); a = g+(a-g)*.86; Image.fromarray((srgb(neutral(a))*255+.5).astype('u1')[::-1]).resize((3072, 1024), Image.LANCZOS).save(D+'outdoor.webp', quality=88, method=5)
if __name__ == '__main__':
    env = load(O+'env.exr')*WB; print('env', env.shape, env.mean(), env.max()); np.minimum(env, 60).shape; e9(np.minimum(env, 60)).astype('<u4').tofile(D+'env.bin'); outdoor()
    for t in ('near', 'front', 'room'):
        for x in ('.webp', '.bin'): shutil.copy((sys.argv[1] if len(sys.argv) > 1 else O)+t+x, D)
