# Visibility tests

Fixed scenes that check what you can and can't see in the 3D view: balls in front of the fence, balls hidden behind the ramp boards, balls in the hives seen from above, balls inside robots, the robot behind the fence, the floor near the camera, and the menu bubble.

Every scene is built the same way on every run, because the clock and the random numbers are fixed. Each one is then checked in two ways:

- **Probes:** points on particular balls must show the ball's colour (`visible`) or must not (`hidden`). A probe failure means a real visibility bug.
- **Picture compare:** the screenshot is compared with the saved one in `baselines/`. A scene fails if more than 2% of its pixels changed. The red areas in `out/<scene>.diff.png` show where.

## Running

From the repo root (needs Playwright with Chromium, so that `require('playwright')` works):

```bash
node tools/vis-tests/run.js
```

To run only the scenes whose name contains a word:

```bash
node tools/vis-tests/run.js fence
```

Open `tools/vis-tests/out/report.html` to see every scene with its screenshot and diff. The command exits with 1 if any scene fails.

## After a change that is meant to change a picture

Check the new screenshots in `out/` first, then save them as the new baselines:

```bash
node tools/vis-tests/run.js --update
```

The probes still run with `--update`, so a probe failure can't be saved over by accident.

## Adding a scene

Add an entry to `SCENES` in `run.js` with:

- `model`: the robot you drive;
- `run(ctx)`: places things and sets the camera with `cam(ctx, eye, at)`. Return a list of balls `[x, y, z, colour, radius]` to probe.
- `expect`: `'visible'` or `'hidden'`, which the returned balls must be.

Then run it with `--update` once and check the screenshot.

The game exposes `BBSIM.test.proj(x, y, z)` (where a point lands on the page) and `BBSIM.test.stored()` (the balls inside your robot) for these tests.

Each scene takes about 20 to 60 seconds with software graphics, so the full set takes a few minutes.
