// Renders transparent 1080x1920 overlay PNGs with Chromium (HarfBuzz shaping + real bidi).
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const [logo, out] = process.argv.slice(2);
const b64 = f => fs.readFileSync(f).toString('base64');
const F = path.join(__dirname, 'assets/fonts');
const faces = ['arabic','latin'].flatMap(s => [600,700,800].map(w =>
 `@font-face{font-family:Baloo${s};font-weight:${w};src:url(data:font/woff2;base64,${b64(`${F}/baloo-bhaijaan-2-${s}-${w}-normal.woff2`)})}`)).join('');
const css = `${faces}*{margin:0;box-sizing:border-box}html,body{width:1080px;height:1920px;background:transparent;overflow:hidden}
body{direction:rtl;font-family:Balooarabic,Baloolatin;color:#fff;position:relative;text-align:center}
.abs{position:absolute;left:70px;right:70px}
.sh{text-shadow:0 3px 6px rgba(11,33,84,.75),0 6px 28px rgba(11,33,84,.75),0 0 60px rgba(11,33,84,.45)}
.grad{position:absolute;left:0;right:0;bottom:0}`;
const layers = {
 base: `<div class="grad" style="height:180px;background:linear-gradient(to top,#0B2154 0%,rgba(11,33,84,.72) 38%,rgba(11,33,84,.25) 72%,rgba(11,33,84,0) 100%)"></div>
  <img src="data:image/png;base64,${b64(logo)}" style="position:absolute;top:120px;left:430px;width:220px;filter:drop-shadow(0 3px 5px rgba(11,33,84,.65)) drop-shadow(0 6px 18px rgba(11,33,84,.5))">`,
 text1: `<div class="abs sh" data-t style="top:300px;font-weight:800;font-size:92px;line-height:1.25">اللحظة اللي كلنا<br>نستناوها…</div>`,
 text2: `<div class="abs sh" data-t style="top:1262px;font-weight:800;line-height:1.25"><div style="font-size:124px;line-height:1.15">ماتيلدا كيك</div><div style="font-size:56px;font-weight:700">غرقانة شوكولاتة<br>على طريقة مملكة الحلو بلبن</div></div>`,
 ctabg: `<div class="grad" style="height:860px;background:linear-gradient(to top,#0B2154 0%,#0B2154 38%,rgba(11,33,84,.9) 58%,rgba(11,33,84,.45) 78%,rgba(11,33,84,.12) 92%,rgba(11,33,84,0) 100%)"></div>`,
 cta: `<div class="abs" data-t style="top:1262px;display:flex;flex-direction:column;align-items:center;gap:14px">
  <div style="font-weight:700;font-size:48px;line-height:1.3">التوصيل يومياً من 11 حتى 2 صباحاً • وهران</div>
  <div dir="ltr" style="display:flex;align-items:center;gap:20px;font-weight:800;font-size:88px;line-height:1;letter-spacing:1px">
   <svg width="68" height="68" viewBox="0 0 24 24" fill="#fff"><path d="M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.02-.24c1.12.37 2.33.57 3.57.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1.02l-2.2 2.2z"/></svg><span style="padding-top:12px">0793722221</span></div>
  <div style="margin-top:8px;background:#1245A8;border-radius:99px;padding:18px 74px 12px;font-weight:800;font-size:52px;line-height:1.2;box-shadow:0 8px 26px rgba(0,0,0,.28)">اطلبوا الآن</div></div>`};
(async () => { const b = await chromium.launch(); const p = await b.newPage({viewport:{width:1080,height:1920}});
 for (const [n,h] of Object.entries(layers)) {
  await p.setContent(`<html lang="ar" dir="rtl"><style>${css}</style><body>${h}</body></html>`); await p.evaluate(() => document.fonts.ready);
  const r = await p.evaluate(() => { const e=document.querySelector('[data-t]'); if(!e) return null; const q=document.createRange(); q.selectNodeContents(e); const c=q.getBoundingClientRect(); return [c.left,c.top,c.right,c.bottom].map(Math.round)});
  if (r) { console.log(n,'box l,t,r,b =',r.join(',')); if (r[1]<250||r[3]>1580||r[0]<40||r[2]>1040) throw Error(n+' leaves the safe zone'); }
  await p.screenshot({path:`${out}/${n}.png`,omitBackground:true}); }
 await b.close(); })().catch(e=>{console.error(e);process.exit(1)});
