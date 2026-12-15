---
name: v23 motion catalogue
---
# 14. Motion catalogue (generated from the running v23)

Every animation in v23, read from the live page's style sheets and script. Reduced motion (`prefers-reduced-motion: reduce`) turns **all** of them off: every rule below has a reduce rule that sets `animation: none` / `transition: none`, and every scripted move checks `RM` first.

Easing names: `--ease` = `cubic-bezier(.2,.8,.2,1)`, `--ease-out` = `cubic-bezier(.16,1,.3,1)`.

## 14.1 Keyframes (exact)

| Name | Frames |
|---|---|
| `cpop` | `0% { transform: scale(1); } 40% { transform: scale(1.18); text-shadow: rgba(242, 165, 65, 0.8) 0px 0px 18px; } 100% { transform: scale(1); }` |
| `tapfx` | `0% { transform: scale(1); } 40% { transform: scale(0.94); } 100% { transform: scale(1); }` |
| `rowIn` | `0% { opacity: 0; transform: translate3d(0px, 10px, 0px); } 100% { opacity: 1; transform: none; }` |
| `shim` | `100% { transform: translateX(-100%); }` |
| `dots` | `0% { content: ""; } 25% { content: "."; } 50% { content: ".."; } 75% { content: "..."; }` |
| `chkIn` | `0% { opacity: 0; transform: scale(0.3) rotate(-25deg); } 25% { opacity: 1; transform: scale(1.15) rotate(6deg); } 40% { transform: scale(1) rotate(0deg); } 80% { opacity: 1; transform: scale(1); } 100% { opacity: 0; transform: scale(0.9); }` |
| `chkDraw` | `100% { stroke-dashoffset: 0; }` |
| `ayFl` | `0%, 40% { background: color-mix(in srgb,var(--sf2) 45%,transparent); } 100% { background: transparent; }` |
| `vtOut` | `100% { opacity: 0; transform: scale(0.99); }` |
| `vtIn` | `0% { opacity: 0; transform: translate3d(0px, 14px, 0px); }` |
| `tsp` | `0% { box-shadow: rgba(242, 165, 65, 0.7) 0px 0px 0px 0px; } 100% { box-shadow: rgba(242, 165, 65, 0) 0px 0px 0px 30px; }` |
| `lprOk` | `0% { transform: scale(1); } 30% { transform: scale(1.25); } 100% { transform: scale(0.6); opacity: 0; }` |
| `v13hl` | `0%, 35% { background: color-mix(in srgb,var(--sf) 30%,transparent); box-shadow: 0 0 0 3px color-mix(in srgb,var(--sf) 55%,transparent); } 100% { background: transparent; box-shadow: transparent 0px 0px 0px 0px; }` |
| `v13drop` | `0% { opacity: 0; transform: translateY(-26px) scale(0.9); } 100% { opacity: 1; transform: none; }` |
| `plnew` | `0% { box-shadow: rgba(47, 191, 143, 0.8) 0px 0px 0px 0px; } 100% { box-shadow: rgba(47, 191, 143, 0) 0px 0px 0px 14px; }` |
| `crsw` | `0% { transform: translateX(120%); } 55%, 100% { transform: translateX(-120%); }` |
| `crnud` | `50% { transform: translateX(-4px); }` |
| `crdr` | `100% { transform: translate(14vmax, 12vmax) scale(1.18); }` |
| `crdw` | `100% { stroke-dashoffset: 0; }` |
| `crsp` | `100% { transform: rotate(360deg); }` |
| `crw` | `0% { opacity: 0; transform: translateY(0.5em); filter: blur(7px); } 55% { opacity: 1; } 100% { opacity: 1; transform: none; filter: blur(0px); }` |
| `crcar` | `100% { visibility: hidden; }` |
| `crbd` | `0%, 100% { transform: translateY(0px) scale(0.7); opacity: 0.5; } 50% { transform: translateY(-7px) scale(1); opacity: 1; }` |
| `mlup` | `0% { opacity: 0; transform: translateY(14px); } 100% { opacity: 1; transform: none; }` |

## 14.2 Where each keyframe runs

| Element (CSS selector) | Animation |
|---|---|
| `.cnum.pop` | `0.5s cubic-bezier(0.2, 0.8, 0.2, 1) 0s 1 normal none running cpop` |
| `.tapfx` | `0.32s cubic-bezier(0.2, 0.8, 0.2, 1) 0s 1 normal none running tapfx` |
| `.it.sub, .it.subi` | `auto ease 0s 1 normal none running none` |
| `.skel i::after` | `shim 1.25s var(--ease) infinite` |
| `.dots::after` | `1.2s steps(4) 0s infinite normal none running dots` |
| `.tschk.on` | `chkIn 1.5s var(--ease-out) both` |
| `.tschk.on path` | `chkDraw .45s .25s var(--ease-out) forwards` |
| `.ay.fl` | `ayFl 1.6s var(--ease-out)` |
| `::view-transition-old(root)` | `0.2s ease-out 0s 1 normal both running vtOut` |
| `::view-transition-new(root)` | `vtIn .42s var(--ease-out) both` |
| `.vin` | `vtIn .42s var(--ease-out) both` |
| `.tsorb.pulse` | `tsp .5s var(--ease-out)` |
| `.lpr.ok` | `0.7s cubic-bezier(0.2, 0.8, 0.2, 1) 0s 1 normal forwards running lprOk` |
| `.vlist .it.hl` | `2.4s ease-out 0s 1 normal none running v13hl` |
| `body.navmin.navopen .nav button` | `0.5s cubic-bezier(0.22, 1, 0.36, 1) 0s 1 normal both running v13drop` |
| `.plnew` | `1.2s ease-out 0s 1 normal none running plnew` |
| `.crp::after` | `3.6s ease-in-out 1s infinite normal none running crsw` |
| `.crpl i` | `1.6s ease-in-out 0s infinite normal none running crnud` |
| `.crglow i` | `13s ease-in-out 0s infinite alternate none running crdr` |
| `.crstar svg` | `48s linear 0s infinite normal none running crsp` |
| `.crv.on .crstar svg *` | `1.5s cubic-bezier(0.4, 0, 0.2, 1) 0.2s 1 normal forwards running crdw` |
| `.crtx .w` | `0.8s cubic-bezier(0.2, 0.75, 0.2, 1) 0s 1 normal both running crw` |
| `.crtx:not(.end)::after` | `1s steps(2, start) 0s infinite normal none running crcar` |
| `.crwait i` | `1.2s ease-in-out 0s infinite normal none running crbd` |
| `.mlsum` | `0.5s cubic-bezier(0.2, 0.8, 0.2, 1) 0s 1 normal both running mlup` |
| `.mlr` | `mlup .45s calc(var(--i,0)*45ms) cubic-bezier(.2,.8,.2,1) both` |

## 14.3 Transitions

| Element (CSS selector) | Transition |
|---|---|
| `.tk i` | `background 0.25s, border-color 0.25s` |
| `#tsRing` | `stroke-dasharray 0.3s` |
| `.dnav .dots i` | `width 0.3s, background 0.3s` |
| `.dok svg` | `fill 0.25s, transform 0.4s` |
| `.dring .fg` | `stroke-dasharray 1.2s cubic-bezier(0.2, 0.8, 0.2, 1)` |
| `.dnav .dd i` | `width 0.3s, background 0.3s` |
| `.pullh` | `opacity 0.2s` |
| `#tsBg` | `transform 0.32s cubic-bezier(0.2, 0.8, 0.2, 1)` |
| `.zoomov` | `none` |
| `.rknob` | `transform 1.3s cubic-bezier(0.2, 0.8, 0.2, 1)` |
| `.pdots i` | `width .35s var(--ease),background .35s` |
| `.caps i` | `height .8s var(--ease-out)` |
| `.bead` | `transform 0.12s` |
| `.ck svg` | `fill 0.25s, stroke 0.25s, transform 0.25s` |
| `.ck i` | `opacity 0.2s` |
| `.cnt` | `transform 0.12s` |
| `summary::before` | `transform 0.2s` |
| `.pbar i` | `width 0.5s cubic-bezier(0.2, 0.8, 0.2, 1)` |
| `.chev svg` | `transform 0.3s` |
| `.subs` | `grid-template-rows 0.35s cubic-bezier(0.2, 0.8, 0.2, 1)` |
| `.shbg` | `opacity 0.3s` |
| `.sheet` | `transform 0.38s cubic-bezier(0.2, 0.8, 0.2, 1)` |
| `.bigc` | `transform 0.12s` |
| `.br .tr i` | `width 0.9s cubic-bezier(0.2, 0.8, 0.2, 1)` |
| `.ch i` | `height 0.8s cubic-bezier(0.2, 0.8, 0.2, 1)` |
| `.tog span` | `background 0.2s` |
| `.tog span::after` | `inset-inline-start 0.2s` |
| `.toast` | `transform 0.35s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.35s, visibility 0.35s` |
| `button` | `transform .18s var(--ease),background-color .25s,color .25s,border-color .25s,box-shadow .25s` |
| `.cat .tile` | `transform .6s var(--ease)` |
| `.nav .ind` | `transform .5s var(--ease-out)` |
| `.nav svg` | `transform .35s var(--ease)` |
| `.tilt` | `transform .5s var(--ease-out),box-shadow .4s,opacity .7s var(--ease-out)` |
| `.tilt.tl-on` | `transform 0.08s linear, box-shadow 0.4s` |
| `.ptm` | `transform .2s var(--ease)` |
| `.ptv` | `clip-path .5s var(--ease-out)` |
| `.ptv .ovin` | `opacity .35s .12s,transform .45s .1s var(--ease-out)` |
| `.qv` | `transform .45s var(--ease-out)` |
| `.ay` | `background 0.25s` |
| `.nav` | `transform .45s var(--ease-out),opacity .3s,visibility 0s` |
| `body.navmin .nav` | `transform .4s var(--ease-out),opacity .25s,visibility 0s .4s` |
| `body.navmin.navopen .nav` | `transform .45s var(--ease-out),opacity .25s,visibility 0s` |
| `.navfab` | `transform .4s var(--ease-out),opacity .25s,bottom .4s var(--ease-out)` |
| `.navfab svg` | `transform .35s var(--ease-out),opacity .2s` |
| `.tsbv` | `transform .45s var(--ease-out)` |
| `.tsprog i` | `width 0.2s` |
| `.dnav button.dt` | `width 0.35s cubic-bezier(0.22, 1, 0.36, 1)` |
| `.dnav .dt i` | `width 0.35s cubic-bezier(0.22, 1, 0.36, 1), background 0.35s, transform 0.35s` |
| `body.navmin .nav` | `transform 0.42s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.25s, visibility 0.42s` |
| `body.navmin.navopen .nav` | `transform 0.42s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s, visibility` |
| `body.navmin .navfab` | `opacity 0.25s, width 0.25s` |
| `#qBody .ay` | `background 2s linear, box-shadow 0.3s` |
| `.gbar .gdf` | `width .5s var(--ease-out)` |
| `.plhold` | `transform 0.55s` |
| `.drg` | `none` |
| `.crp` | `transform .2s var(--ease)` |
| `.crtx .w.q` | `text-shadow 1.4s` |
| `.crft` | `opacity .7s .2s,transform .7s .2s var(--ease-out)` |
| `.bead.hzb::before` | `background 0.3s` |
| `.mlr` | `transform 0.15s` |

## 14.4 Scripted moves (Web Animations, `el.animate(...)`)

Line numbers are in `reference/v23/index.html`. Read the line for the full call.

| Line | Function | Call (start) |
|---|---|---|
| 2089 | `cfgChanged` | `.animate([{strokeDashoffset:100},{strokeDashoffset:0}],{duration:HOLD,easing:'linear',fill:'forwards'});` |
| 2092 | `cfgChanged` | `.animate([{transform:'scale(1)'},{transform:'scale(1.04)'},{transform:'scale(1)'}],{duration:420,easing:'cubic-bezier(.2,.8,.2,1)'});` |
| 2119 | `goView` | `.animate([{transform:'translateY(0%) rotateX(0deg) scale(1)',opacity:1},{transform:`translateY(${-100*dy}%) rotateX(${45*dy}deg) scale(.9)`,opacity:0}],{duration:D,easing:E});` |
| 2120 | `goView` | `.animate([{transform:`translateY(${100*dy}%) rotateX(${-45*dy}deg) scale(.9)`},{transform:'translateY(0%) rotateX(0deg) scale(1)'}],{duration:D,easing:E});` |
| 2140 | `patchTodayOld` | `.animate([{transform:'scale(.6) rotate(-30deg)'},{transform:'scale(1.18) rotate(30deg)'},{transform:'scale(1) rotate(22.5deg)'}],{duration:520,easing:'cubic-bezier(.2,.8,.2,1)'})}` |
| 2161 | `commit` | `.animate([{transform:'scale(1)'},{transform:'scale(.92)'},{transform:'scale(1)'}],{duration:220,easing:'cubic-bezier(.2,.8,.2,1)'})}` |
| 2168 | `commit` | `.animate([{transform:'scale(1)'},{transform:'scale(.88)'},{transform:'scale(1.04)'},{transform:'scale(1)'}],{duration:320,easing:'cubic-bezier(.2,.8,.2,1)'})}}` |
| 2431 | `tsCelebrate` | `.animate([{transform:'scale(1)',opacity:1,filter:'none'},{transform:'translateY(-18px) scale(1.25)',opacity:1,offset:.35},{transform:'translateY(-90px) scale(1.9)',opacity:0,filter:'blur(2px)'}],{dura` |
| 2432 | `tsCelebrate` | `.animate([{transform:'translateY(36px) scale(.9)',opacity:0},{transform:'none',opacity:1}],{duration:450,easing:'cubic-bezier(.16,1,.3,1)'}),1250);` |
| 2435 | `tsCelebrate` | `.animate([{transform:'translate(0,0) scale(.2) rotate(0)',opacity:1},{transform:`translate(${Math.cos(ang)*dist*.6}px,${Math.sin(ang)*dist*.6}px) scale(${sc}) rotate(${(Math.random()*180)\|0}deg)`,opac` |
| 2437 | `tsCelebrate` | `.animate([{boxShadow:'0 0 0 0 rgba(255,217,141,.9)'},{boxShadow:'0 0 0 60px rgba(255,217,141,0)'}],{duration:900,easing:'ease-out'})}` |
| 2629 | `ovIn` | `.animate([{transform:`scale(${sc})`,opacity:0},{transform:'scale(1)',opacity:1}],{duration:440,easing:'cubic-bezier(.2,.85,.25,1)'});` |
| 2630 | `ovIn` | `.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:360,delay:140,easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'})})}` |
| 2634 | `ovOut` | `.animate([{transform:'scale(1)',opacity:1},{transform:`scale(${sc})`,opacity:0}],{duration:320,easing:'cubic-bezier(.4,0,.6,1)',fill:'forwards'});` |
| 2636 | `deckSwap` | `.animate([{opacity:0,transform:'translateY(10px) scale(.97)'},{opacity:1,transform:'none'}],{duration:380,easing:'cubic-bezier(.16,1,.3,1)'})}` |
| 2653 | `deckFlip` | `.animate([{transform:'none'},{transform:'translateY(-8px)'},{transform:'none'}],{duration:280,easing:'cubic-bezier(.2,.8,.2,1)'});return}` |
| 2663 | `deckFlip` | `.animate([{transform:Q+'rotateY(0deg) scale(1)',filter:'brightness(1)'},{transform:Q+'rotateY(0deg) scale(1.03)',filter:'brightness(1.06)',offset:.18},{transform:Q+'rotateY(-90deg) scale(.95)',filter:` |
| 2664 | `deckFlip` | `.animate([{transform:Q+'rotateY(90deg) scale(.95)',filter:'brightness(.8)'},{transform:Q+'rotateY(90deg) scale(.95)',filter:'brightness(.8)',offset:.5},{transform:Q+'rotateY(-6deg) scale(1.01)',filter` |
| 2667 | `deckFlip` | `.animate([{transform:P+'translateY(0) rotateX(0deg) scale(1)',opacity:1},{transform:P+`translateY(${fw?-100:100}%) rotateX(${fw?45:-45}deg) scale(.9)`,opacity:0}],{duration:D,easing:E,fill:'forwards'}` |
| 2668 | `deckFlip` | `.animate([{transform:P+`translateY(${fw?100:-100}%) rotateX(${fw?-45:45}deg)`,opacity:.3},{transform:P+'translateY(0) rotateX(0deg)',opacity:1}],{duration:D,easing:E});` |
| 2680 | `doneGlow` | `.animate([{boxShadow:'0 0 0 0 rgba(244,180,70,0)'},{boxShadow:'0 0 0 6px rgba(244,180,70,.55),0 0 38px 6px rgba(244,180,70,.45)',offset:.4},{boxShadow:'0 0 0 0 rgba(244,180,70,0)'}],{duration:520,easi` |
| 2681 | `doneGlow` | `.animate([{transform:'scale(1)'},{transform:'scale(1.12)',offset:.35},{transform:'scale(.97)',offset:.7},{transform:'scale(1)'}],{duration:420,easing:'cubic-bezier(.2,.8,.2,1)'})}` |
| 2731 | `sparkle` | `.animate([{transform:'translate(0,0) scale(.2) rotate(0)',opacity:1},{transform:`translate(${Math.cos(a)*dist*.6}px,${Math.sin(a)*dist*.6}px) scale(${sc}) rotate(${(Math.random()*180)\|0}deg)`,opacity:` |
| 2733 | `sparkle` | `.animate([{transform:'scale(1)',boxShadow:'0 0 0 0 rgba(242,165,65,.85)',filter:'brightness(1)'},{transform:'scale(1.12)',boxShadow:'0 0 34px 10px rgba(255,217,141,.75)',filter:'brightness(1.25)',offs` |
| 2782 | `patchToday` | `.animate([{transform:'scale(1)'},{transform:'scale(.92)'},{transform:'scale(1.03)'},{transform:'scale(1)'}],{duration:240,easing:'cubic-bezier(.2,.8,.2,1)'})}}` |
| 2812 | `openLd` | `.animate([{transform:`translate(${r.left}px,${r.top}px) scale(${(r.width/W).toFixed(4)},${(r.height/H).toFixed(4)})`,opacity:.6},{transform:'none',opacity:1}],{duration:480,easing:'cubic-bezier(.2,.85` |
| 2813 | `openLd` | `.animate([{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'none'}],{duration:400,delay:170+j*50,easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'}))}` |
| 2817 | `closeLd` | `.animate([{transform:'none',opacity:1},{transform:`translate(${r.left}px,${r.top}px) scale(${(r.width/W).toFixed(4)},${(r.height/H).toFixed(4)})`,opacity:.3}],{duration:380,easing:'cubic-bezier(.4,0,.` |
