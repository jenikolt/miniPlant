# Converts baked AO (numpy) to black WebP sheets with alpha = 1 - AO. Needs numpy + Pillow.
import numpy as np
from PIL import Image, ImageFilter
import os, tempfile
W = os.path.join(tempfile.gettempdir(), 'miniplant-bake').replace(os.sep, '/') + '/'
os.makedirs(W, exist_ok=True)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'baked')
for n in('floor','left','back','ground'):
    a=1-np.load(W+'ao_'+n+'.npy'); a=np.clip((a-.05)*1.08,0,.9)
    if n=='back':
        h,w=a.shape; x=(np.arange(w)+.5)/w*16.96-8.32; y=5.3-(np.arange(h)+.5)/h*5.3
        a[np.ix_((y>1.1)&(y<4.34),(x>-6.27)&(x<6.27))]=0
    im=Image.fromarray((a*255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.1)); z=Image.new('L',im.size,0)
    Image.merge('RGBA',(z,z,z,im)).save(os.path.join(OUT, 'ao-%s.webp' % n),quality=60,alpha_quality=70,method=6)
