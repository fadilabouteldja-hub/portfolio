#!/usr/bin/env python3
"""Build output_story_blaban.mp4.   python3 make_story.py [--music music.mp3] [--no-music] [--logo IMG_0131.png]
music.mp3 next to this script is mixed in automatically; a green-screen IMG_0131.png here (or in assets/) replaces the stand-in logo."""
import argparse, os, subprocess as sp, tempfile
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
H = Path(__file__).resolve().parent; A = H/"assets"
DUR, CUT, FPS = 9.0, 6.0, 30

def key_green(src, dst):
    """Soft chroma key + despill for a #00FF00 background."""
    a = np.asarray(Image.open(src).convert("RGBA")).astype(float)
    ex = a[..., 1] - np.maximum(a[..., 0], a[..., 2])          # green excess: 255 on screen, <=0 on navy/white
    al = np.clip(1 - (ex - 12) / 200, 0, 1); al[al < .06] = 0
    bg = np.array([0, 255, 0.]); s = np.maximum(al, .06)[..., None]
    rgb = np.clip((a[..., :3] - (1 - al[..., None]) * bg) / s, 0, 255)      # un-mix screen from edge pixels
    rgb[..., 1] = np.minimum(rgb[..., 1], np.maximum(rgb[..., 0], rgb[..., 2]))
    m = Image.fromarray((al * a[..., 3]).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.6))
    im = Image.merge("RGBA", (*Image.fromarray(rgb.astype(np.uint8)).split(), m))
    im.crop(m.point(lambda v: 255 * (v > 20)).getbbox()).save(dst)

def probe_audio(f):
    return bool(sp.check_output(["ffprobe","-v","error","-select_streams","a","-show_entries","stream=index","-of","csv=p=0",str(f)]).strip())

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--video", default=A/"IMG_0530.mov"); p.add_argument("--logo"); p.add_argument("--music")
    p.add_argument("--no-music", action="store_true"); p.add_argument("--ambient", type=float, default=.35)
    p.add_argument("--out", default=H/"output_story_blaban.mp4"); o = p.parse_args()
    music = None if o.no_music else o.music or next((x for x in (H/"music.mp3", A/"music.mp3") if x.exists()), None)
    t = Path(tempfile.mkdtemp())
    src = o.logo or next((x for x in (H/"IMG_0131.png", A/"IMG_0131.png") if x.exists()), None)
    logo = t/"logo.png"
    if src: key_green(src, logo); print("logo: keyed", src)
    else: logo = A/"logo_white_fallback.png"; print("logo: IMG_0131.png not found, using white logo stand-in")
    env = {**os.environ, "NODE_PATH": sp.check_output(["npm","root","-g"], text=True).strip()}
    sp.run(["node", H/"overlays.cjs", logo, t], check=True, env=env)

    fin = "scale=1080:1920:flags=lanczos:in_range=pc:out_range=tv:out_color_matrix=bt709,setsar=1,eq=contrast=1.06:brightness=0.018:gamma=1.04,unsharp=5:5:0.45:5:5:0,format=yuv420p"
    wide, tight = "crop=624:1110:96:170", "crop=500:888:210:290"     # wide crop starts just below the old burned-in sticker
    f = [f"[0:v]split=3[a][b][c]",
      f"[a]trim=0:2,setpts=PTS-STARTPTS,{wide},{fin},fps={FPS}[s1]",
      f"[b]trim=2:5.5,setpts=(PTS-STARTPTS)/0.85,{wide},minterpolate=fps={FPS}:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,{fin},trim=0:{CUT-2},setpts=PTS-STARTPTS[s2]",
      f"[c]trim=start={6.46-(DUR-CUT)},setpts=PTS-STARTPTS,{tight},{fin},fps={FPS},tpad=stop_mode=clone:stop=3,trim=0:{DUR-CUT},setpts=PTS-STARTPTS[s3]",
      "[s1][s2][s3]concat=n=3:v=1[v0]", "[v0][1:v]overlay=format=auto[v1]"]
    # (input, start, end, slide px); 0.25s cubic ease-out
    for i, (n, s, e, d) in enumerate([(2, .1, 3, 36), (3, 3, 6, 36), (4, 6, None, 0), (5, 6.1, None, 36)], 1):
        out = f",fade=out:st={e-.25}:d=0.25:alpha=1" if e else ""
        f.append(f"[{n}:v]format=rgba,fade=in:st={s}:d=0.25:alpha=1{out}[l{n}]")
        f.append(f"[v{i}][l{n}]overlay=x=0:y='{d}*pow(1-clip((t-{s})/0.25,0,1),3)':format=auto:enable='between(t,{s},{e or DUR})'[v{i+1}]")
    f.append("[v5]format=yuv420p[v]")
    cmd = ["ffmpeg","-y","-v","error","-i",str(o.video)]
    for n in ("base","text1","text2","ctabg","cta"): cmd += ["-loop","1","-framerate",str(FPS),"-t",str(DUR),"-i",str(t/f"{n}.png")]
    cmd += ["-f","lavfi","-t",str(DUR),"-i","anullsrc=r=48000:cl=stereo"]; mix = ["[6:a]"]
    if probe_audio(o.video):   # quiet ambience, same timing as the picture
        f += ["[0:a]asplit=3[x][y][z]","[x]atrim=0:2,asetpts=PTS-STARTPTS[x1]",
              f"[y]atrim=2:5.4,asetpts=PTS-STARTPTS,atempo=0.85[y1]",f"[z]atrim=start={6.46-(DUR-CUT)},asetpts=PTS-STARTPTS[z1]",
              f"[x1][y1][z1]concat=n=3:v=0:a=1,volume={o.ambient}[amb]"]; mix.append("[amb]")
    if music:
        print("music:", music); cmd += ["-stream_loop","-1","-i",str(music)]; f.append("[7:a]volume=0.8[mus]"); mix.append("[mus]")
    f.append(f"{''.join(mix)}amix=inputs={len(mix)}:duration=first:normalize=0,afade=in:d=0.5,afade=out:st={DUR-.9}:d=0.9[aud]")
    cmd += ["-filter_complex",";".join(f),"-map","[v]","-map","[aud]","-t",str(DUR),"-r",str(FPS),"-c:v","libx264","-preset","slow","-crf","16",
            "-maxrate","20M","-bufsize","30M","-profile:v","high","-pix_fmt","yuv420p","-color_range","tv","-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709",
            "-c:a","aac","-b:a","192k","-movflags","+faststart",str(o.out)]
    sp.run(cmd, check=True)
    for s in ("1","4.5","7.5"): sp.run(["ffmpeg","-y","-v","error","-ss",s,"-i",str(o.out),"-frames:v","1",str(Path(o.out).parent/f"preview_{s}s.png")], check=True)
main()
