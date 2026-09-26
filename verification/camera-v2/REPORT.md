# Camera navigation implementation and evidence — 26 September 2026

Local implementation is complete and committed as `bb5c8487eb9152311082980ee2c481f78580623c` on `codex/camera-navigation-v2`, in `D:\AI-Workstation\Battleground-builder-camera-v2`. This report and its evidence are a separate follow-up commit. Nothing was pushed, merged or deployed. The reported three-second stall was **not reproduced** in the isolated hardware-accelerated Chrome sessions; it remains an acceptance issue to check in the user's normal browsing session.

[Local production preview](http://127.0.0.1:5186/) · [Interactive projection comparison](http://127.0.0.1:5185/verification/camera-v2/projection-comparison.html) · [Implemented cube](implemented-cube.png) · [Interior floor 2](interior-floor-2.png) · [Live battle](live-battle.png)

## 1. Verified baseline and boundaries

- The remote release and previous camera branches both remain at `46fc2e0629805ddc2fd2ad914c5b98e02db6bc74`. Remote `main` is `ae1b78047f44524241e4839865cae8ab4bb222d2`.
- The authenticated Render dashboard identified `46fc2e0` as **Deploy succeeded | Live**, triggered by Auto-Deploy. Settings confirmed `release/public-beta-prep` as the deployment branch and the 0.5 CPU / 512 MB instance. No Render settings were changed. [Service settings](https://dashboard.render.com/web/srv-darbjcgjo6nc739354jg/settings)
- The authenticated hosted page still has the rectangular orientation-button grid. Hosted rendering was inspected visually, not instrumented for comparable timing.
- The baseline was built from the unmodified release commit, copied to a temporary static directory, and served through the repository production server on localhost:5184. The changed build used the same production server on localhost:5186. This is a local production build comparison, not a container or hosted performance claim.
- All benchmark saves are synthetic, in disposable Playwright browser contexts. The user Chrome preview uses a separate localhost origin; no hosted saves were changed. The original checkout retains its two pre-existing untracked planning files; the release and previous camera worktrees remain clean.

## 2. Confirmed causes and implemented changes

**Resize reset:** The release fit effect depends on canvas width and height and overwrites camera position, zoom, target and projection pan. A production experiment first orbited, panned and zoomed, then resized 1440×900 to 1024×720. Ground-ruler coordinates relative to the viewport centre moved by up to **440.027 px** in the baseline; the changed build's maximum difference was **0.000082 px**. [Before coordinates](resize-before.json), [after coordinates](resize-after.json).

Fitting now runs only for Home, explicit board loading/creation, or changed board dimensions. Resizing updates the orthographic frustum and its full-size view-offset dimensions together, preserving pose, target, CSS-pixel scale and pan. Face/corner presets preserve pan and zoom; Home intentionally restores framing. Pan remains a screen-space projection translation around the fixed board-centred orbit pivot.

**Preset and orientation errors:** Front/Back/Left/Right were elevated, not side-on. They are now axis-aligned. Top and Bottom use OrbitControls' numerical pole tolerance of approximately 0.000001 radians. Manual navigation derives the displayed orientation from the actual camera direction; arbitrary poses say CUSTOM rather than falsely claiming ISO. Inertial damping was removed for immediate response and no post-release drift, consistently in both display modes. Snaps are immediate, including with reduced motion enabled.

**Unnecessary work:** The release drew the scene continuously while idle, recomputed fixed-light shadow maps on camera movement, retained the drawing buffer, and updated the cursor store during navigation. The implementation renders on demand, refreshes shadows on geometry/cutaway/battle-state changes, removes drawing-buffer retention, and skips editor cursor/raycast processing during pure camera gestures. Bloom, antialiasing, shadow resolution and the existing DPR cap remain enabled. The composer now tracks DPR as well as viewport dimensions and invalidates when glow/clean settings change.

**Exact side picking:** A ground-plane intersection is undefined or numerically unstable when looking exactly sideways. Editor and battle selection now still raycast visible models at those angles, while refusing ground-plane placement/dragging with a nearly parallel ray. No gameplay rules, simulation calculations or persisted coordinates were changed.

**Actual orientation cube:** The former button grid was replaced by a projected solid cube: 3D face vertices are transformed using the inverse real camera quaternion, with back-face rejection and face-attached lettering. It is rendered as an SVG HUD, not a second WebGL canvas. Faces, 12 edges and 8 corners snap; dragging or arrow keys orbit; Home resets. The Views disclosure offers all directions as ordinary keyboard-operable buttons. DOM pointer capture isolates gestures from scene placement/selection. Compact and inspector layouts have dedicated spacing.

Drei's installed GizmoHelper/GizmoViewcube were evaluated in source. Their default HUD render priority conflicts with the application's priority-1 composer, and their R3F click handlers run after the existing native canvas capture handlers. They also do not provide the requested cube dragging themselves. A separate projected-geometry HUD avoids these issues and avoids a second GL context or full-scene rerender for the cube.

## 3. Comparable performance measurements

Final runs were sequential, in **headed Chrome 154.0.8037.57**, with an isolated profile, WebGL reporting **ANGLE / NVIDIA GeForce RTX 4060 / Direct3D11**. Viewport 1440×900, DPR approximately 1, drawing buffer and CSS canvas 1365×788. The empty board, default 8-structure board, and synthetic 80×80 board with 64 buildings / 128 openings were measured with effects on and Clean display on. Each scenario used the same three 40-event orbit gestures, nine panel switches and an idle sample. [Raw baseline](before.json), [raw changed build](after.json).

Effects-on results:

| Measurement | Empty before → after | Default before → after | Complex before → after |
|---|---:|---:|---:|
| Idle rendered frames in 1 second | 61 → 0 | 60 → 0 | 61 → 0 |
| Median GL draw calls per rendered frame | 19 → 19 | 62 → 54 | 847 → 787 |
| React commits during orbit workload | 63 → 5 | 66 → 18 | 105 → 64 |
| RAF interval p95, ms | 16.8 → 16.8 | 16.8 → 16.8 | 16.8 → 16.8 |
| Input event to first GL draw submission p95, ms | 1.2 → 1.0 | 1.3 → 1.1 | 2.5 → 2.1 |
| Median panel click event duration to next paint, ms | 64 → 32 | 64 → 32 | 40 → 32 |
| Main-thread TaskDuration over orbit workload, ms | 219 → 312 | 237 → 313 | 610 → 687 |

Clean display draw calls were 5→5, 48→40 and 833→773; idle rendering also fell to zero. No long tasks ≥50 ms or camera-related network requests occurred during the recorded orbit/panel workloads. Both versions had zero estimated missed 60 Hz **RAF** slots in these samples. This is not a measurement of compositor-presented/dropped GPU frames.

**Tradeoff:** The interactive SVG cube adds layout/style work; sampled active main-thread time increased despite fewer React commits and shadow draws. These results support reduced idle/GPU work and faster sampled panel response, not a universal orbit speedup. The three-second reported delay was absent from these runs, including the baseline.

**Latency limits:** Browser Event Timing supplies the panel measurements, quantized by Chrome. GL submission timing does not include GPU completion or display scanout. An additional ruler-movement-plus-next-RAF proxy is retained in the raw data: p95 roughly 18–22 ms before and 34 ms after. That observer incurs an extra scheduling opportunity with demand rendering and can see an earlier damped movement in the baseline; it is not a reliable before/after photon-latency claim. Instrumentation itself adds layout reads and timing overhead. Screenshot capture times and automation round trips were not used as latency measurements.

The browser tool blocked `chrome://gpu`; no workaround was used. Consequently the user's normal Chrome acceleration configuration was not inspected. Local cube dragging and Home were also visually checked in the user's existing Chrome through the browser tool, without instrumented timing. The isolated Chrome GPU result must not be generalized to that browsing session.

## 4. Distortion and rotating the board

Runtime tests confirm an orthographic camera, equal horizontal/vertical pixel scale, parallel opposite board edges under projection, and matching buffer/display aspect ratios at tested sizes and DPR 1/2. No steady-state aspect stretch was found. The resize-induced pose/framing change was reproduced and fixed. Normal oblique foreshortening remains: the ground outline becomes a parallelogram or narrows near edge-on. This does **not** satisfy a literal square-on-screen-at-every-angle requirement, and is not presented as doing so.

A camera orbit about the board centre and the corresponding inverse rotation of the whole scene produce the same projected vertices; a unit test checks this equivalence numerically. A scene turntable can change the feel of controls or use a different pivot, but cannot remove foreshortening. A production scene-turntable implementation would require explicit world/local transforms for picking and placement, and deliberate lighting treatment. Board coordinates and simulation data should remain in their existing coordinate system. There is no projection benefit that justifies introducing that extra coordinate transform here.

The isolated [comparison](projection-comparison.html) demonstrates camera orbit, the equivalent fixed-camera turntable, and a square-preserving inverse screen transform. The last keeps all ground attachments together, but shears/stretches buildings and becomes singular as the ground goes edge-on; its panel is withheld below approximately 5 degrees. This is an illustration, not an alternative production editor. The choice between rigid 3D and that stylised direction was presented for user input. No compensating projection, overhead lock, billboarding or saved-geometry warp was applied.

## 5. Verification and remaining limits

- `npm test`: **57 files / 440 tests passed**, including camera projection, orientation and orbit/turntable equivalence.
- `npm run test:server`: **57 passed**.
- Type checking and production build passed, including a rebuild carrying implementation commit `bb5c848`.
- **13 focused browser tests passed** on the Vite server: actual camera matrices/target/zoom/pan over resize; face/edge/corner snapping; synchronization, drag and keyboard isolation; picking and placement after navigation; exact side picking; idle sleep; 1440/1024/768 layouts; reduced motion/DPR 2; live battle tokens; deployment; interior preview/floor selection/editing; selection and display persistence.
- **6 black-box browser tests passed against the production build**: cube keyboard controls, orbit/pan stability, deployment, interior editing, selection and display settings. Matrix-level introspection tests use the Vite environment; they are not claimed to run against production bundles.
- Screenshots: [cube](implemented-cube.png), [1440 inspector](inspector-1440.png), [1024 inspector](inspector-1024.png), [768 inspector](inspector-768.png), [interior](interior-floor-2.png), [battle](live-battle.png). Before/after effects and Clean samples are alongside this report.
- Scene frame callbacks were audited: there are no time-driven scene animations to keep ticking; overlays, preview edits, camera events, display changes and battle state cause redraws. CSS animations remain independent. Tested interior/deployment/live-battle paths redraw correctly. This is not exhaustive validation of every battle rule or simulation mode.
- Not covered: true optical latency, compositor dropped-frame counts, mobile touch devices, long-duration stress, extreme boards beyond the representative fixture, or instrumented authenticated hosted performance. No container rebuild/deploy was performed.

## 6. Review and promotion handoff

Use the [local production preview](http://127.0.0.1:5186/) in the normal Chrome session to check whether the reported lag persists. Navigation remains right-drag in Select and battle modes, left-drag in Build, middle-drag pan, wheel zoom. The cube works in all modes. Views preserves framing; Home refits.

The implementation commit is `bb5c8487eb9152311082980ee2c481f78580623c`; the follow-up evidence commit is discoverable with `git log -2` on `codex/camera-navigation-v2`. Release remains `46fc2e0`. Approval is still required before any push, release merge or deployment. A release push can trigger Render automatically.

Reproduce measurements with Node 24 and dependencies installed: run `node testing/profile-camera.mjs` with `CAMERA_URL` and `CAMERA_LABEL` pointing to an isolated production build; `DPR=2` is optional. The baseline must be built separately from `46fc2e0`. `testing/measure-camera-resize.mjs` compares local ports 5184/5186. These scripts always launch disposable browser contexts and do not attach to the user's profile.
