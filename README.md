# CS 4406 Unit 4: Space Shading Lab

A small Three.js scene that compares shading models, lights and color handling in a 3D space game setting. Everything is in plain JavaScript (`main.js`), built one commit per task.

**Live demo:** <CodePen link>

## Controls

| Key | What it does | Task |
| --- | --- | --- |
| Drag / wheel | Orbit and zoom the camera | |
| `0` to `6` | Jump to a view: overview, asteroid, spacecraft, probe, planet, moon, nebulae | |
| `F` | Asteroid: smooth shading vs flat shading | 1a |
| `L` | Spacecraft: Lambert (lit) vs Basic (unlit) | 1b |
| `P` | Probe: Phong (highlights) vs Lambert (no highlights) | 1c |
| `A` | Lights: ambient + diffuse, ambient only, diffuse only | 2a |
| `S` | Specular highlights on the moon and probe: on or off | 2b |
| `C` | Color setup: correct, linear output, untagged textures | 2c |

The text box in the top-left corner shows the current state of every toggle.

## What is in the scene

- **Asteroid** (`MeshLambertMaterial`, flat or smooth normals): task 1a
- **Spacecraft** (`MeshLambertMaterial`): task 1b
- **Voyager-style probe** (`MeshPhongMaterial`): tasks 1c and 2b
- **Planet** (`MeshLambertMaterial`) with a glowing atmosphere: tasks 2a and 2c
- **Icy moon** (`MeshPhongMaterial`, white specular): task 2b
- **Nebulae** (additive sprites with canvas textures): task 2c
- **Color swatches** (bottom left): top row drawn by WebGL, bottom row true CSS color

## Screenshots

All screenshots are in the [screenshots](screenshots) folder, in task order (1a to 2c). Each pair or set uses the same camera view so the only difference is the toggle.

## Notes

- Built with Three.js r160, loaded from `esm.sh`. No build step: paste `main.js` into a CodePen JS panel (preprocessor: None) with the HTML panel holding `<div id="app"></div>` and `<pre id="hud"></pre>`.
- The stars and asteroid use a seeded random generator, so the scene looks the same on every load.
- In Three.js r160, `MeshLambertMaterial` is evaluated per pixel, not per vertex. It is used here as the "Gouraud-like" smooth diffuse model the assignment asks for.
