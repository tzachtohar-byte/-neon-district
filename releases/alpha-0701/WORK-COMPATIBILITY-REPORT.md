# NEON DISTRICT Alpha 0.70.1 — Work browser compatibility report

Tested 2026-12-18 (Israel time). Browser: Chromium 156, Linux x86_64, remote sandbox, 1363×936.
Production: https://neon-district.tzachtohar.workers.dev/
Browser mode: https://neon-district.tzachtohar.workers.dev/browser/
QA mode: https://neon-district.tzachtohar.workers.dev/?qa=1
Game source commit: ba4e4b8c69948571571bebf21b3047fd56e1b1c6
Cloudflare deployment: 5ab5943a571b4ebd93c1c8e4d8b1d8; previous release 070 remains bound as LUNA_RELEASE070.

## Live findings
| Test | Result |
|---|---|
| Archive Alpha 0.60 | 7 WebGL attempts failed; same GL_VENDOR/GL_RENDERER Disabled error |
| 0.70.1 main | Three.js stage reached; graphic compatibility stage 2/6 failed around 121 ms, no first frame |
| 0.70.1 browser mode | No manifest, registration skipped, stage 2/6 failed around 145 ms, firstFrameMs null |
| Network HEAD probes | 200 for Three.js, GLTFLoader.js, lion.glb, city-bus.glb, with matching MIME types |
| 0.70.1 QA | Entered city; free walking HUD, map, jobs, life, weather, quality and QA controls visible. Canvas 2D only; external avatar model failed to load, fallback avatar available. |
| Local boot harness | Initialisation passed; 4 rides, 2435 geometries, 136 batches, 106 colliders, 14 walkable elements. This is not a GPU rendering test. |

Exact error reported by browser in all seven context attempts (auto/default, WebGL 2, WebGL 1, experimental WebGL):
```
Could not create a WebGL context, VENDOR = 0xffff, DEVICE = 0xffff, GL_VENDOR = Disabled, GL_RENDERER = Disabled, Sandboxed = yes, ... ErrorMessage = BindToCurrentSequence failed: .
```
The Three.js module loaded before the failure; the reported failure originates in createRenderer(). HEAD success does not prove every model fully downloads or renders. Browser-mode report: registrationSkipped=true, manifest=false, an existing root service-worker controller remained active (not unregistered to preserve the PWA). Updated root service worker bypasses browser-mode requests. The same browser failed even without registering PWA. No evidence that PWA caused the WebGL failure. Earlier source inspection: Alpha 0.59 had no serviceWorker.register; 0.60, 0.62 and 0.70 did; WebGL creation attempts existed in all of them. Cannot verify the historical environment in which Work reportedly rendered older versions. No physical tablet or real GPU test performed.

## Release scope
Same game code and same storage namespace nd-alpha065, same origin for both routes; no deletion or migration of saves. QA uses in-memory isolated saves. Existing PWA remains; ordinary-site path skips registration and strips manifest/install metadata. New diagnostic reports phase history, frame, graphics attempts, JS/resource errors, network probes, device information and active service workers. Reports stay local unless copied. No paid product enabled. Prior versions preserved.
