# Belaban: كيكة الغيمة (Cloud Cake), Instagram Reels teasers

A Remotion project. Every Reel is its own composition: 1080×1920, 30 fps, 20 s, exported as H.264 MP4 into `out/`.

## Setup
```bash
npm install
npm run studio          # preview in the browser
npm run render:video1   # → out/video1.mp4
```
To render any composition: `npx remotion render <CompositionId> out/<name>.mp4`.

## Concept
The product isn't out yet, so the cake never appears. The reels only hint at it: soft ivory cream, dark cookie crumbs, powdered sugar.

## Structure
- `src/theme.ts`: brand colours (navy #0B1E5B, white, cream #FFF8E7, crumb brown #3B2418), soft easing curves, Cairo Bold font
- `src/components/`: Background, Crumbs (cookie crumbs + sugar dust), FadeText (RTL Arabic), Logo
- `scripts/generate_assets.py`: procedurally renders the textures in `public/assets/` (lit cumulus cloud, mist, velvety ivory cream, chocolate-cookie crumbs, dithered navy background). Re-run with `python3 scripts/generate_assets.py` (needs numpy + Pillow).
- `src/videos/Video1TheCloud.tsx`: Video 1 "The Cloud"
- `public/logo.png`: the Belaban logo with a transparent background (made from `public/logo-original.jpg`)
- `public/fonts/`: Cairo Bold (Google Fonts), bundled so renders work offline

## Adding videos 2–4
Create `src/videos/VideoN....tsx`, register it in `src/Root.tsx`, and add a `render:videoN` script.
