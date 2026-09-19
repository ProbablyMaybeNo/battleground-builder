# Minimal reproduction — BUG-20260918-1922 (D15)

**Repro rate:** 1/1 observed. The formal 3× repeat required by the QA process is
**outstanding** unless stated otherwise above.

## Setup

A Chrome instance launched with `--disable-webgl --disable-webgl2 --disable-3d-apis`, with a fresh profile.

## Steps

1. Open the app in that browser.
2. The 3D area is blank black, and the status bar reads "Workspace ready…". There is no "The 3D workspace could not start" and no "Reload workspace".
3. The console shows "THREE.WebGLRenderer: Error creating WebGL context." as an uncaught page error.
