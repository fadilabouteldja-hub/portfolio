import sys, numpy as np
from PIL import Image, ImageFilter, ImageEnhance
from rembg import remove, new_session
prod_path, bg_path, out_path = sys.argv[1:4]
width_frac = float(sys.argv[4]) if len(sys.argv)>4 else 0.62
cx_frac = float(sys.argv[5]) if len(sys.argv)>5 else 0.5
bottom_frac = float(sys.argv[6]) if len(sys.argv)>6 else 0.70
s = new_session('isnet-general-use')
cut = remove(Image.open(prod_path).convert('RGB'), session=s)
a = np.array(cut)
a[...,:3] = np.array(Image.open(prod_path).convert('RGB'))
al = a[...,3].astype(float)
al[al < 60] = 0                       # drop faint haze
al = np.clip((al-60)/(255-60)*255, 0, 255)
import cv2
m = (al>128).astype(np.uint8)
cs,_ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
c = max(cs, key=cv2.contourArea)
hull = np.zeros_like(m); cv2.fillPoly(hull, [cv2.convexHull(c)], 255)
hull = cv2.erode(hull, np.ones((3,3),np.uint8), 1)
hull = cv2.GaussianBlur(hull, (5,5), 0)
a[...,3] = hull
cut = Image.fromarray(a)
cut = cut.crop(cut.getbbox())
bg = Image.open(bg_path).convert('RGBA')
W, H = bg.size
w = int(W*width_frac); h = int(cut.height*w/cut.width)
cut = cut.resize((w,h), Image.LANCZOS)
# subtle grade: slightly cooler, a bit more contrast to match blue scene
rgb = ImageEnhance.Contrast(cut.convert('RGB')).enhance(1.05)
r,g,b = rgb.split()
b = b.point(lambda v: min(255, int(v*1.03)))
rgb = Image.merge('RGB',(r,g,b)); cut = Image.merge('RGBA',(*rgb.split(), cut.split()[3]))
x = int(W*cx_frac - w/2); y = int(H*bottom_frac - h)
# contact shadow
sh = Image.new('L', (W,H), 0)
ell = Image.new('L', (int(w*0.9), int(h*0.12)), 0)
from PIL import ImageDraw
ImageDraw.Draw(ell).ellipse([0,0,ell.width-1,ell.height-1], fill=150)
sh.paste(ell, (int(W*cx_frac-ell.width/2), y+h-int(ell.height*0.6)))
sh = sh.filter(ImageFilter.GaussianBlur(18))
shadow = Image.new('RGBA',(W,H),(10,20,60,0)); shadow.putalpha(sh)
out = bg.copy(); out.alpha_composite(shadow); out.alpha_composite(cut,(x,y))
out.convert('RGB').save(out_path, quality=95)
print('saved', out_path)
