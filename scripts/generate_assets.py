"""Procedurally generates the high-quality textures used by the Reels.
Run:  python3 scripts/generate_assets.py   (needs numpy + Pillow)
Outputs into public/assets/.
"""
import os
import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(__file__), "..", "public", "assets")
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(7)


def resize(a, w, h):
    return np.asarray(Image.fromarray(a.astype(np.float32), "F").resize((w, h), Image.BICUBIC))


def fbm(w, h, base=4, octaves=6, persistence=0.5, seed=0):
    r = np.random.default_rng(seed)
    out = np.zeros((h, w), np.float32)
    amp, total = 1.0, 0.0
    for o in range(octaves):
        f = base * 2 ** o
        gw, gh = max(2, int(f * w / max(w, h)) + 2), max(2, int(f * h / max(w, h)) + 2)
        out += amp * resize(r.random((gh, gw)), w, h)
        total += amp
        amp *= persistence
    out /= total
    return (out - out.min()) / (out.max() - out.min())


def _box(a, r, axis):
    if r < 1:
        return a
    pad = [(0, 0), (0, 0)]
    pad[axis] = (r + 1, r)
    c = np.cumsum(np.pad(a, pad, mode="edge"), axis=axis, dtype=np.float64)
    n = a.shape[axis]
    hi = np.take(c, np.arange(2 * r + 1, 2 * r + 1 + n), axis=axis)
    lo = np.take(c, np.arange(0, n), axis=axis)
    return ((hi - lo) / (2 * r + 1)).astype(np.float32)


def blur(a, radius):
    """Gaussian approximation: three box-blur passes per axis."""
    a = np.asarray(a, np.float32)
    if radius <= 0.3:
        return a
    r = max(1, int(round(radius * 0.87)))
    for _ in range(3):
        a = _box(_box(a, r, 0), r, 1)
    return a


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def save_rgba(rgb, alpha, name):
    rgb = np.clip(rgb, 0, 255)
    # light dithering to avoid banding
    rgb = rgb + rng.uniform(-0.6, 0.6, rgb.shape)
    out = np.dstack([np.clip(rgb, 0, 255), np.clip(alpha * 255, 0, 255)]).astype(np.uint8)
    Image.fromarray(out, "RGBA").save(os.path.join(OUT, name), optimize=True)
    print("wrote", name, out.shape)


def mix(c1, c2, t):
    c1, c2 = np.array(c1, np.float32), np.array(c2, np.float32)
    return c1 + (c2 - c1) * t[..., None]


# ---------------------------------------------------------------- cloud
def make_cloud(name, w, h, n_puffs, seed, width_frac=0.78):
    """Cumulus built from hundreds of individually lit puffs, composited back to front."""
    r = np.random.default_rng(seed)
    rgb = np.zeros((h, w, 3), np.float32)
    alpha = np.zeros((h, w), np.float32)
    L = np.array([-0.45, -0.75, 0.5]); L /= np.linalg.norm(L)
    cx, base_y = w / 2, h * 0.72
    half = w * width_frac / 2
    puffs = []
    for _ in range(n_puffs):
        u = r.uniform(-1, 1)
        # dome envelope: taller in the middle, flat base
        top = base_y - (h * 0.55) * (1 - u ** 2) ** 0.55 * r.uniform(0.8, 1.0)
        x = cx + u * half
        y = r.uniform(top, base_y)
        depth = (y - top) / max(1, base_y - top)
        rad = w * r.uniform(0.022, 0.07) * (1.15 - 0.5 * abs(u)) * (0.75 + 0.5 * depth)
        if depth > 0.7:
            rad *= 1.25
        puffs.append((x, min(y, base_y - rad * 0.35), rad))
    # draw lower / inner puffs first, the bright crowning puffs last
    puffs.sort(key=lambda p: -p[1])
    shadow = np.array((196, 204, 232), np.float32)  # soft navy-reflected shadow
    mid = np.array((246, 244, 241), np.float32)
    lit = np.array((255, 255, 255), np.float32)
    for x, y, rad in puffs:
        x0, x1 = int(max(0, x - rad - 2)), int(min(w, x + rad + 2))
        y0, y1 = int(max(0, y - rad - 2)), int(min(h, y + rad + 2))
        yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
        dx, dy = (xx - x) / rad, (yy - y) / rad
        d2 = dx ** 2 + dy ** 2
        inside = d2 < 1
        nz = np.sqrt(np.clip(1 - d2, 0, 1))
        lam = np.clip(dx * L[0] + dy * L[1] + nz * L[2], 0, 1)
        # vertical position in the cloud: lower = more self-shadowed
        vert = np.clip((yy - (base_y - h * 0.55)) / (h * 0.6), 0, 1)
        sh = np.clip(0.3 + 0.7 * lam, 0, 1) * (1 - 0.5 * vert) + 0.14
        sh = np.clip(sh, 0, 1)
        col = np.where(sh[..., None] < 0.55,
                       shadow + (mid - shadow) * (sh / 0.55)[..., None],
                       mid + (lit - mid) * ((sh - 0.55) / 0.45)[..., None])
        a = smoothstep(1.0, 0.55, np.sqrt(d2)) * inside
        sub_a = alpha[y0:y1, x0:x1]
        rgb[y0:y1, x0:x1] = col * a[..., None] + rgb[y0:y1, x0:x1] * (1 - a[..., None])
        alpha[y0:y1, x0:x1] = a + sub_a * (1 - a)
    # erode the silhouette with noise for wispy, cauliflower edges
    n = fbm(w, h, base=10, octaves=6, persistence=0.55, seed=seed + 3)
    soft_a = blur(alpha, 6)
    alpha = smoothstep(0.32, 0.62, soft_a + 0.22 * (n - 0.5))
    alpha = blur(alpha, 1.0)
    # fluffy internal billow shading
    fl = fbm(w, h, base=16, octaves=5, persistence=0.55, seed=seed + 5)
    rgb = np.dstack([blur(rgb[..., i], 2.5) for i in range(3)])
    rgb = rgb * (0.93 + 0.1 * fl[..., None])
    # premultiplied colour -> straight colour
    pa = np.clip(blur(np.clip(soft_a, 0, 1), 1), 0.05, 1)
    rgb = np.clip(rgb / np.maximum(pa, 0.6)[..., None], 0, 255)
    # un-premultiply edge darkening, then silver lining on thin edges
    rim = 1 - smoothstep(0.0, 0.6, alpha)
    rgb = rgb + (255 - rgb) * (rim * 0.7)[..., None]
    # faint fine texture inside the cloud
    tex = fbm(w, h, base=24, octaves=4, seed=seed + 8)
    rgb = rgb * (0.97 + 0.06 * tex[..., None])
    save_rgba(rgb, alpha, name)


make_cloud("cloud.png", 2000, 1300, 700, seed=11)
make_cloud("cloud-small.png", 1200, 800, 260, seed=23, width_frac=0.7)


# ---------------------------------------------------------------- mist wisps
def make_mist(name, w, h, seed):
    n = fbm(w, h, base=3, octaves=7, persistence=0.58, seed=seed)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    vign = np.exp(-(((xx - w / 2) / (w * 0.42)) ** 2 + ((yy - h / 2) / (h * 0.42)) ** 2))
    a = smoothstep(0.38, 0.85, n) * vign
    a = blur(a, 6) * 0.9
    rgb = mix((255, 248, 231), (255, 255, 255), np.clip(n, 0, 1))
    save_rgba(rgb, a, name)


make_mist("mist-1.png", 1400, 1400, 31)
make_mist("mist-2.png", 1400, 1400, 47)


# ---------------------------------------------------------------- velvet cream
def make_cream(name, w, h, seed):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    wx = fbm(w, h, base=2, octaves=4, seed=seed) - 0.5
    wy = fbm(w, h, base=2, octaves=4, seed=seed + 1) - 0.5
    soft = fbm(w, h, base=5, octaves=5, seed=seed + 2) - 0.5
    velvet = fbm(w, h, base=60, octaves=3, seed=seed + 3) - 0.5
    u = yy + 300 * wy + 120 * np.sin(xx / 330.0)
    v = xx + 300 * wx
    # broad, lazy folds, like thick cream settling after a pour
    f = (np.sin(u / 210.0 + 5.0 * wx) * 0.6 +
         np.sin((u * 0.55 + v * 0.4) / 300.0) * 0.4 +
         np.sin((v * 0.9 - u * 0.25) / 380.0) * 0.25)
    hgt = np.tanh(f * 1.5) + 0.25 * soft
    hgt = blur(hgt, 3.5) + 0.01 * velvet
    gy, gx = np.gradient(hgt * 95.0)
    nl = np.sqrt(gx ** 2 + gy ** 2 + 1)
    nx, ny, nz = -gx / nl, -gy / nl, 1 / nl
    L = np.array([-0.3, -0.6, 0.74]); L /= np.linalg.norm(L)
    diff = np.clip(nx * L[0] + ny * L[1] + nz * L[2], 0, 1)
    # matte, velvety: wrap lighting + very soft broad sheen
    wrap = (diff + 0.35) / 1.35
    H = L + np.array([0, 0, 1.0]); H /= np.linalg.norm(H)
    sheen = np.clip(nx * H[0] + ny * H[1] + nz * H[2], 0, 1) ** 9
    ao = smoothstep(-1.2, 0.8, hgt)
    shade = np.clip(0.2 + 0.85 * wrap * (0.7 + 0.3 * ao), 0, 1)
    deep = (226, 210, 172)    # soft ivory shadow
    ivory = (255, 246, 218)   # cream of the real cake
    light = (255, 251, 240)
    rgb = np.where(shade[..., None] < 0.72,
                   mix(deep, ivory, shade / 0.72),
                   mix(ivory, light, (shade - 0.72) / 0.28))
    rgb = rgb + sheen[..., None] * 10
    save_rgba(rgb, np.ones_like(shade), name)


make_cream("cream.png", 1300, 2300, 61)


# ---------------------------------------------------------------- cream swirl clip
def make_cream_swirl(name, frames=150, fps=30):
    """A glossy spoon swirl in thick ivory cream that slowly turns and settles."""
    import subprocess, tempfile
    W, H = 1080, 1920
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    wx = fbm(W, H, base=2, octaves=4, seed=5) - 0.5
    wy = fbm(W, H, base=2, octaves=4, seed=6) - 0.5
    micro = fbm(W, H, base=90, octaves=2, seed=9) - 0.5
    fbm_soft = fbm(W, H, base=3, octaves=4, seed=12) - 0.5

    def frame(t):  # t in [0,1]
        cx, cy = W * 0.52, H * 0.47
        dx = xx - cx + 70 * wx
        dy = yy - cy + 70 * wy
        r = np.sqrt(dx * dx + dy * dy)
        th = np.arctan2(dy, dx) + t * 0.5
        # spacing widens outward, like a spoon dragged through thick cream
        rr = r + 0.00012 * r * r
        phi = 2 * np.pi * (rr / 135.0) - 2 * th + 3.0 * wx + 2.0 * wy
        # rounded ridges with sharp creases, like thick cream after a spoon swirl
        ridge = np.abs(np.sin(phi / 2)) ** 0.8
        amp = (0.95 - 0.25 * t) * smoothstep(0, 120, r) * (0.25 + 0.75 * np.exp(-r / 650))
        peak = 0.9 * np.exp(-(r / 70.0) ** 2)  # soft tip where the spoon lifted
        hgt = ridge * amp + peak + 0.45 * fbm_soft
        hgt = blur(hgt, 2.0) + 0.004 * micro
        gy, gx = np.gradient(hgt * 120.0)
        nl = np.sqrt(gx ** 2 + gy ** 2 + 1)
        nx, ny, nz = -gx / nl, -gy / nl, 1 / nl
        L = np.array([-0.35, -0.6, 0.72]); L /= np.linalg.norm(L)
        diff = np.clip(nx * L[0] + ny * L[1] + nz * L[2], 0, 1)
        Hh = L + np.array([0, 0, 1.0]); Hh /= np.linalg.norm(Hh)
        nh = np.clip(nx * Hh[0] + ny * Hh[1] + nz * Hh[2], 0, 1)
        spec = 0.5 * nh ** 80 + 0.1 * nh ** 14   # glossy highlight + satin sheen
        ao = smoothstep(0.0, 0.6, ridge)
        shade = np.clip(0.18 + 0.9 * diff * (0.6 + 0.4 * ao), 0, 1)
        deep = (226, 212, 182); ivory = (255, 248, 230); light = (255, 253, 247)
        rgb = np.where(shade[..., None] < 0.75, mix(deep, ivory, shade / 0.75), mix(ivory, light, (shade - 0.75) / 0.25))
        rgb = rgb + spec[..., None] * 255 * np.array([1, 0.99, 0.95])
        # gentle vignette for depth
        v = np.sqrt(((xx - W / 2) / W) ** 2 + ((yy - H / 2) / H) ** 2)
        rgb *= (1 - 0.12 * smoothstep(0.25, 0.75, v))[..., None]
        return np.clip(rgb, 0, 255).astype(np.uint8)

    with tempfile.TemporaryDirectory() as tmp:
        for i in range(frames):
            Image.fromarray(frame(i / (frames - 1))).save(os.path.join(tmp, f"f{i:04d}.png"))
        subprocess.run([
            "ffmpeg", "-v", "error", "-y", "-framerate", str(fps), "-i", os.path.join(tmp, "f%04d.png"),
            "-c:v", "libx264", "-crf", "14", "-preset", "slow", "-pix_fmt", "yuv420p",
            os.path.join(OUT, name)], check=True)
    print("wrote", name)


make_cream_swirl("cream-swirl.mp4")


# ---------------------------------------------------------------- crumbs
def make_crumb(name, s, seed):
    r = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:s, 0:s].astype(np.float32)
    cx = cy = s / 2
    ang = np.arctan2(yy - cy, xx - cx)
    dist = np.hypot(xx - cx, yy - cy) / (s * 0.36)
    edge = np.ones_like(ang)
    for k in range(2, 7):
        edge += r.uniform(0.01, 0.06) * np.sin(k * ang + r.uniform(0, 6.28))
    edge *= r.uniform(0.75, 1.0)
    a = smoothstep(edge, edge - 0.08, dist)
    pores = fbm(s, s, base=6, octaves=4, seed=seed + 5)
    holes = smoothstep(0.6, 0.7, pores)
    lightg = np.clip(1.15 - ((xx - s * 0.35) ** 2 + (yy - s * 0.32) ** 2) ** 0.5 / (s * 0.5), 0, 1)
    tex = fbm(s, s, base=12, octaves=3, seed=seed + 9)
    base = mix((16, 10, 7), (48, 30, 21), np.clip(0.15 + 0.85 * lightg, 0, 1))
    base = mix(base.reshape(-1, 3), (80, 54, 40), (lightg ** 3 * 0.45 * tex).reshape(-1)).reshape(s, s, 3)
    base = mix(base.reshape(-1, 3), (12, 7, 5), (holes * 0.85).reshape(-1)).reshape(s, s, 3)
    if seed % 2 == 0:  # a fleck of cream / sugar on some crumbs
        fleck = smoothstep(0.84, 0.9, fbm(s, s, base=6, octaves=3, seed=seed + 21)) * smoothstep(0.9, 0.5, dist)
        base = mix(base.reshape(-1, 3), (255, 246, 222), (fleck * 0.9).reshape(-1)).reshape(s, s, 3)
    a = blur(a, 0.6)
    save_rgba(base, a, name)


for i in range(6):
    make_crumb(f"crumb-{i}.png", 128, 100 + i * 13)


# ---------------------------------------------------------------- background
def make_bg(name, w, h):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.sqrt(((xx - w * 0.5) / (w * 0.75)) ** 2 + ((yy - h * 0.45) / (h * 0.55)) ** 2)
    t = smoothstep(0.0, 1.25, d)
    centre = np.array((24, 52, 128), np.float32)
    navy = np.array((11, 30, 91), np.float32)
    edge = np.array((5, 15, 52), np.float32)
    rgb = np.where(t[..., None] < 0.6, mix(centre, navy, t / 0.6), mix(navy, edge, (t - 0.6) / 0.4))
    # soft nebulous haze for depth
    haze = fbm(w, h, base=3, octaves=5, seed=77)
    rgb += (haze[..., None] - 0.5) * np.array([6, 9, 18])
    rgb += rng.uniform(-1.2, 1.2, rgb.shape)  # dither = no banding
    Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8), "RGB").save(os.path.join(OUT, name))
    print("wrote", name)


make_bg("bg-navy.png", 1080, 1920)


print("done")
