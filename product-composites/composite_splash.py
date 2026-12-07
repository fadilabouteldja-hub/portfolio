"""Place a product bowl into the reference milk-splash scene, replacing the bowl there.
usage: comp2.py REF_IMAGE OUT_DIR PRODUCT_IMAGE[:name] ...
The first product listed that is the same as the reference bowl can be used to
calibrate colour (--calib PRODUCT_IMAGE)."""
import sys, numpy as np, cv2
from PIL import Image
from rembg import remove, new_session
S = new_session('isnet-general-use')

RIM_RATIO = None
def cut(img):
    """return RGBA cutout (original pixels) and the cup-only shape mask"""
    rgb = np.array(img.convert('RGB'))
    al = np.array(remove(img.convert('RGB'), session=S))[..., 3].astype(float)
    m = (al > 128).astype(np.uint8)
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    c = max(cs, key=cv2.contourArea)
    comp = np.zeros_like(m); cv2.drawContours(comp, [c], -1, 1, -1)
    hull = np.zeros_like(m); cv2.fillPoly(hull, [cv2.convexHull(c)], 255)
    yw = int(np.argmax(comp.sum(1)))
    xs = np.where(comp[yw])[0]; x0, x1 = xs.min(), xs.max(); cx = (x0+x1)/2; ra = (x1-x0)/2
    bs = []
    for x in range(int(x0), int(x1)+1):
        t = abs(x-cx)/ra
        if 0.55 < t < 0.95:
            col = np.where(comp[:, x])[0]
            if len(col): bs.append((yw-col.min())/np.sqrt(1-t*t))
    rb = float(np.percentile(bs, 30)) if bs else ra*0.3
    global LAST_RATIO; LAST_RATIO = rb/ra
    # on light studio backgrounds, trace the rim's outer edge and fit an exact ellipse to it
    g = cv2.GaussianBlur(rgb.mean(2), (0, 0), 1.5); Hh, Ww = g.shape
    bgv = np.median(g[int(Hh*0.15):int(Hh*0.25), int(cx)-100:int(cx)+100])
    if bgv > 200:
        diff = np.abs(g - bgv) > 10
        y_start = max(0, int(yw - 1.2*ra)); pts = []
        for x in range(int(cx-0.9*ra), int(cx+0.9*ra), 6):          # top edge
            hit = np.where(diff[y_start:yw, x])[0]
            if len(hit): pts.append((x, y_start+hit[0]))
        lo, hi = max(0, int(cx-1.15*ra)), min(Ww, int(cx+1.15*ra))
        for y in range(y_start, yw+1, 6):                             # left / right edges
            row = np.where(diff[y, lo:hi])[0]
            if len(row): pts += [(lo+row[0], y), (lo+row[-1], y)]
        pts = np.array(pts, np.float32)
        if len(pts) > 20:
            (ex, ey), (ew, eh), ang = cv2.fitEllipse(pts)
            if abs(ang-90) < 15 or abs(ang) < 15 or abs(ang-180) < 15:
                a2, b2 = (max(ew, eh)/2, min(ew, eh)/2)
                cx, yw, ra, rb = ex, int(round(ey)), a2, b2
    shape = hull.copy(); shape[:yw] = 0
    cv2.ellipse(shape, (int(cx), yw), (int(ra), int(rb)), 0, 0, 360, 255, -1)
    sc, _ = cv2.findContours((shape > 0).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    shape = np.zeros_like(shape); cv2.fillPoly(shape, [cv2.convexHull(np.vstack(sc))], 255)  # cup is convex: no notches
    shape = cv2.erode(shape, np.ones((3,3), np.uint8), 1)
    alpha = np.maximum(shape, (al > 128).astype(np.uint8)*255)
    alpha = cv2.GaussianBlur(alpha, (5,5), 0)
    return np.dstack([rgb, alpha]), shape

def bbox(m):
    ys, xs = np.where(m > 128); return xs.min(), ys.min(), xs.max()+1, ys.max()+1

def fit(rgba, shape, refbox, size):
    """scale/translate so the cup shape matches the reference cup box"""
    x0, y0, x1, y1 = bbox(shape); rx0, ry0, rx1, ry1 = refbox
    sx = (rx1-rx0)/(x1-x0); sy = (ry1-ry0)/(y1-y0)   # stretch so every cup has the exact reference shape
    tx = rx0 - x0*sx; ty = ry0 - y0*sy
    M = np.float32([[sx, 0, tx], [0, sy, ty]])
    W, H = size
    out = cv2.warpAffine(rgba, M, (W, H), flags=cv2.INTER_LANCZOS4, borderValue=(0,0,0,0))
    sh = cv2.warpAffine(shape, M, (W, H), flags=cv2.INTER_LINEAR)
    return out, sh

args = sys.argv[1:]
calib = None
if args[0] == '--calib': calib = args[1]; args = args[2:]
ref_path, out_dir, prods = args[0], args[1], args[2:]
ref = Image.open(ref_path).convert('RGB'); W, H = ref.size
refrgb = np.array(ref)
_, refshape = cut(ref)
RIM_RATIO = LAST_RATIO; print('rim ratio', round(RIM_RATIO,3))
refbox = bbox(refshape)
# clean plate: remove the reference bowl
hole = cv2.dilate((refshape > 0).astype(np.uint8)*255, np.ones((15,15), np.uint8))
plate = cv2.inpaint(refrgb, hole, 9, cv2.INPAINT_TELEA)

# colour calibration: per-channel mean/std match of same product vs reference bowl
gain, bias = np.ones(3), np.zeros(3)
if calib:
    rgba, shp = cut(Image.open(calib)); fitted, fs = fit(rgba, shp, refbox, (W, H))
    region = cv2.erode(((fs > 128) & (refshape > 128)).astype(np.uint8), np.ones((9,9), np.uint8)) > 0
    src = fitted[..., :3][region].astype(float); dst = refrgb[region].astype(float)
    gain = dst.std(0)/src.std(0); bias = dst.mean(0) - src.mean(0)*gain
    print('calib gain', gain.round(3), 'bias', bias.round(1))

for p in prods:
    path, name = (p.split(':') + [None])[:2]
    name = name or path.rsplit('/', 1)[-1].rsplit('.', 1)[0]
    rgba, shp = cut(Image.open(path)); fitted, _ = fit(rgba, shp, refbox, (W, H))
    col = np.clip(fitted[..., :3].astype(float)*gain + bias, 0, 255)
    a = fitted[..., 3:4].astype(float)/255
    out = plate*(1-a) + col*a
    Image.fromarray(out.astype(np.uint8)).save(f'{out_dir}/{name}.jpg', quality=95)
    print('saved', name)
