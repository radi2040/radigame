# Renaissance: Black Veil — Engineering Audit & Repair Report

Verified with: `tsc --noEmit` (clean), `vite build` (clean), `npx cap sync android`, and headless-Chromium
end-to-end runs (hardware render path, 915x412 @2.6 DPR touch device). Not verified: real Android hardware
and the Gradle APK build (no Android SDK in the audit environment) — see "Needs on-device confirmation".

## Defects found and fixed

| Sev | Defect | Fix |
|-----|--------|-----|
| HIGH | Joystick output shrank toward 0 when the thumb was dragged past the ring (direction was divided by the unclamped distance: 316px drag -> 0.146 speed). | Unit vector taken from the unclamped offset; only the knob visual is clamped. (TouchControls.tsx) |
| HIGH | Every Object3D in all 13 districts (visible or not) recomposed its matrix every frame (~1,300 objects). | Static objects frozen (986/1,299), animated rigs/props listed explicitly, hidden districts skipped, matrices refreshed when a district becomes visible. Validated: 0 frozen objects drifted after 3 full tours of all districts. (noirEngine.ts) |
| HIGH | Adaptive resolution could only go down, never recover, had no warm-up/spike filtering. | Windowed controller: 2 slow windows to step down, 6 fast windows + 8 s to step up, 60 s upscale back-off after a failed upscale, ignores >250 ms stalls, resets on mode/teleport/resume. Floor 0.6x. Simulation-tested. |
| HIGH | Wasted MSAA backbuffer on Medium/High (scene is rendered into a non-MSAA composer target) and therefore *no* AA at all. | Context created with `antialias:false`; High quality gets a 4x MSAA composer target. |
| HIGH | Large tablets rendered multi-megapixel frames. | Pixel budget per quality tier on touch devices. |
| HIGH | Render loop kept firing (and rendering) in background/suspended/context-lost states. | Single guarded rAF chain; stops when hidden, suspended (native pause) or context lost; restarts on visibility / resume / `webglcontextrestored`. `setSuspended()` wired to Capacitor pause/resume. |
| MED | After WebGL context restore the PMREM environment map (render target) was blank. | Environment is rebuilt on restore. |
| MED | An instant teleport (load slot / new game / continue) did not cancel an in-flight fade, so the stale callback could later teleport the player to the old destination. Slot loads could also be silently dropped during a fade. | Instant teleports cancel the fade; slot load is a hard cut. |
| MED | Joystick/look/focus/dust could stick if pointer capture failed and the finger lifted outside the control. | Window-level pointerup/pointercancel safety net; reset on pagehide/orientationchange/blur. |
| MED | Jump fired on `click` (late, can be eaten by touch handling). | Fires on pointerdown. |
| MED | First visit to a district hitched while shaders compiled. | `renderer.compile()` runs while the screen is faded to black, once per district. |
| MED | Per-frame `new Set()` x2 in interaction scan; dust progress and focus markers re-rendered the whole App 30-60x/s. | Cached sets; dust progress reported in 40 steps; markers throttled to 20 Hz and skipped when unchanged. |
| MED | Touch-screen laptops lost mouse-drag look / saw touch UI. | Primary-pointer detection (coarse vs fine); first real touch still enables touch UI. |
| MED | Fonts came from Google Fonts: missing offline in the Android app. | Bundled locally via @fontsource-variable; Google links removed. |
| LOW | Service worker registered inside the native Capacitor shell (second cache layer). | Registered only in the browser build; unregistered in native. |
| LOW | Context lost/restored left `WebGL: delete: object does not belong to this context` warning. | No longer disposes dead-context objects. |
| LOW | Stale hashed web assets in `android/app/src/main/assets/public`. | Refreshed via `cap sync`. |
| LOW | Native listeners could throw into the bridge. | Wrapped in try/catch. |

## Verified OK (no change needed)
- Data integrity: all 13 spawns, 31 door destinations, 35 evidence, terminals, puzzle panels and NPC patrol points are
  inside bounds, outside colliders and reachable; every district reachable from the plaza with progress.
- No GPU leak: after the first visit to each district, geometries (830), textures (62) and programs (196) stay constant over
  3 full tours. Resident GPU data ~40 MB textures + ~1 MB geometry, so district eviction was judged not worth the regression risk.
- Door interact x3 in one frame -> exactly one transition and one save; dust -> evidence collected exactly once.
- Context loss -> restore recovers; hidden/suspend stops the loop; resume restarts exactly one loop.
- Android Back, immersive mode, landscape lock, safe areas already correct.

## Decisions
- `requestAnimationFrame` kept (not `setAnimationLoop`): the engine needs a stoppable loop, a software-GL fence path and
  throttled modal rendering; there is no XR requirement.

## Needs on-device confirmation
Real GPU frame times and the effect of the adaptive thresholds; APK build (`npm run build && npx cap sync android && cd android && ./gradlew assembleDebug`).
