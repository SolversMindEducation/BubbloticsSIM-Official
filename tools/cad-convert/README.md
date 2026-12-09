# CAD → game model (35858)

Turns the team's CAD export (`.glb`, e.g. from Onshape) into the 3D model the game draws for 35858 (`BBD.GLD` in `js/data/robot-35858.js`).

```
npm install @gltf-transform/core@4.1.1 @gltf-transform/extensions@4.1.1 @gltf-transform/functions@4.1.1 draco3d@1.5.7 meshoptimizer@0.22.0
MINSZ=0.02 node convert.mjs Final_ASM.glb gld35858.b64 380000
```
Then paste the contents of `gld35858.b64` in place of the `data:"..."` string of `BBD.GLD` in `js/data/robot-35858.js`.

What it does: expands repeated parts, moves the model 7 cm back to the game's robot centre, turns the turret parts 38° to the game's turret zero,
works out which lift parts belong to the middle and top stage (by matching `oldpts.json`, a point sample of the previous model with the lift up) and raises them,
drops parts under `MINSZ` metres, the ball, the ramp (the game draws its own) and the lift's clear plate, and simplifies the rest to the triangle budget.
Part flags: 1 turret, 2 lift middle stage (moves half), 3 lift top stage.

## Into the Deep models (`itd/field.glb`, `itd/robot.glb`)

`glb-optimize.mjs` makes a CAD GLB light enough for the game: expands repeated parts, drops parts under MIN metres, drops normals
(the game shades flat, like BIOBUZZ) so pieces split at sharp edges weld together, then simplifies every part to one absolute error
chosen to fit a triangle budget, and Draco-compresses it.
```
BUDGET=400000 node glb-optimize.mjs 11329_ITD_Cad.glb robot.glb 0.015 0
BUDGET=600000 node glb-optimize.mjs INTO_THE_DEEP_Full_Field.glb field.glb 0.02 0
```
`itd/samples.json` holds where each sample starts (from the field CAD) and the sample's size; the game draws samples as blocks.

## 12808 RevAmped (developer build only)

`convert-12808.mjs` converts 12808's CAD (Y up, intake at -Z) into `BBD.GLD10`. The output goes in `dev/robot-12808.js`, not `js/data/`:
`/dev/` is only served to developer accounts (middleware.js), and the game loads it after a developer signs in (js/account.js).
```
MINSZ=0.012 node convert-12808.mjs Revamped_12808_Biobuzz.glb gld12808.b64 240000
```
