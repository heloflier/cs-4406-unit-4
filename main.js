import * as THREE from "https://esm.sh/three@0.160.0";
import { OrbitControls } from "https://esm.sh/three@0.160.0/examples/jsm/controls/OrbitControls.js";
import { mergeVertices } from "https://esm.sh/three@0.160.0/examples/jsm/utils/BufferGeometryUtils.js";

// ----------------------------------------------------------------------------
// 1. Renderer: draws the scene into a <canvas> inside #app
// ----------------------------------------------------------------------------

const app = document.getElementById("app");
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
app.appendChild(renderer.domElement);

// ----------------------------------------------------------------------------
// 2. Scene: dark space is simply a black background
// ----------------------------------------------------------------------------

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);

// ----------------------------------------------------------------------------
// 3. Camera and orbit controls (drag to orbit, wheel to zoom, right-drag to pan)
// ----------------------------------------------------------------------------

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 4, 26);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0, 0);
controls.enableDamping = true;

// ----------------------------------------------------------------------------
// 4. Stars: 1500 points on a big sphere. A seeded random number generator
//    makes the same sky every time, so screenshots are repeatable.
// ----------------------------------------------------------------------------

function seededRandom(seed) {
  return function () {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = seededRandom(4406);
const starPositions = [];
for (let i = 0; i < 1500; i++) {
  const v = new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize().multiplyScalar(300);
  starPositions.push(v.x, v.y, v.z);
}
const starGeometry = new THREE.BufferGeometry();
starGeometry.setAttribute("position", new THREE.Float32BufferAttribute(starPositions, 3));
scene.add(new THREE.Points(starGeometry, new THREE.PointsMaterial({ color: 0xffffff, size: 1.5, sizeAttenuation: false })));

// ----------------------------------------------------------------------------
// 5. Lights: one warm "sun" from the left plus a very faint ambient fill.
//    Lit materials need lights, otherwise they render black.
// ----------------------------------------------------------------------------

const sun = new THREE.DirectionalLight(0xfff1dd, 2.2);
sun.position.set(-30, 12, 25);
scene.add(sun);

const ambient = new THREE.AmbientLight(0xffffff, 0.12);
scene.add(ambient);

// ----------------------------------------------------------------------------
// 6. Task 1a: asteroid for flat shading
//    Start from a ball made of triangles, then make it rugged like a small
//    asteroid such as Bennu: wider around the middle, with every corner pushed
//    in or out by a random amount. mergeVertices first joins duplicate corners,
//    so a moved corner stays attached to all its triangles (no cracks) and
//    computeVertexNormals can average the normals for the smooth version.
// ----------------------------------------------------------------------------

const ball = new THREE.IcosahedronGeometry(2.2, 2);
ball.deleteAttribute("normal");
ball.deleteAttribute("uv");
const rock = mergeVertices(ball);

const corners = rock.attributes.position;
const corner = new THREE.Vector3();
for (let i = 0; i < corners.count; i++) {
  corner.fromBufferAttribute(corners, i);
  corner.multiplyScalar(1 + 0.2 * (1 - Math.abs(corner.y) / 2.2)); // wider at the equator
  corner.multiplyScalar(1 + 0.35 * (rand() - 0.5));                // random bumps and dents
  corners.setXYZ(i, corner.x, corner.y, corner.z);
}
rock.computeVertexNormals();

const asteroidMaterial = new THREE.MeshLambertMaterial({ color: 0x8a7f73, flatShading: false });
const asteroid = new THREE.Mesh(rock, asteroidMaterial);
asteroid.position.set(-4, -3, 9);
scene.add(asteroid);

let flatShading = false;
function toggleFlatShading() {
  flatShading = !flatShading;
  asteroidMaterial.flatShading = flatShading;
  asteroidMaterial.needsUpdate = true; // tell three.js to rebuild the shader
}

// ----------------------------------------------------------------------------
// 7. Task 1b: spacecraft built from basic shapes, all with Lambert material
//    Lambert = ambient + diffuse light only: smooth and matte, no shiny spots.
//    The L key swaps the body between Lambert (lit) and Basic (ignores lights).
// ----------------------------------------------------------------------------

const ship = new THREE.Group();
const shipParts = [];

function addPart(geometry, color, x, y, z) {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ color }));
  mesh.position.set(x, y, z);
  ship.add(mesh);
  shipParts.push(mesh);
  return mesh;
}

addPart(new THREE.CylinderGeometry(0.6, 0.6, 3, 24).rotateZ(Math.PI / 2), 0xe8e8ee, 0, 0, 0);          // hull
addPart(new THREE.ConeGeometry(0.6, 1.3, 24).rotateZ(-Math.PI / 2), 0xe8e8ee, 2.15, 0, 0);              // nose
addPart(new THREE.SphereGeometry(0.45, 24, 16).scale(1.2, 0.7, 0.9), 0x2a4a8a, 1.0, 0.5, 0);            // cockpit
addPart(new THREE.BoxGeometry(1.0, 0.08, 1.1), 0xc0392b, -1.1, 0, 0.95).rotation.y = -0.6;              // left wing, swept back
addPart(new THREE.BoxGeometry(1.0, 0.08, 1.1), 0xc0392b, -1.1, 0, -0.95).rotation.y = 0.6;              // right wing, swept back
addPart(new THREE.BoxGeometry(0.9, 0.9, 0.08), 0xc0392b, -1.2, 0.6, 0);                                 // tail fin
addPart(new THREE.CylinderGeometry(0.4, 0.5, 0.5, 24).rotateZ(Math.PI / 2), 0x555a63, -1.75, 0, 0);     // engine

// Engine glow: an unlit disc, so it always shows its full color
const glow = new THREE.Mesh(
  new THREE.CircleGeometry(0.32, 24).rotateY(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: 0x4fc3ff, side: THREE.DoubleSide })
);
glow.position.set(-2.02, 0, 0);
ship.add(glow);

ship.position.set(12, -2, 8);
ship.rotation.y = 0.5;
scene.add(ship);

let shipLit = true;
function toggleShipLighting() {
  shipLit = !shipLit;
  for (const part of shipParts) {
    const color = part.material.color;
    part.material = shipLit ? new THREE.MeshLambertMaterial({ color }) : new THREE.MeshBasicMaterial({ color });
  }
}

// ----------------------------------------------------------------------------
// 8. Task 1c: metallic probe with Phong material
//    A simplified deep-space probe in the style of NASA's Voyager: a big dish,
//    a small square gold body, and long booms. Phong = ambient + diffuse +
//    specular. The specular part adds bright highlights that depend on where
//    the viewer is, and "shininess" makes them smaller and sharper. The P key
//    swaps every part between Phong and Lambert.
// ----------------------------------------------------------------------------

const probe = new THREE.Group();
const probeParts = [];

function addProbePart(geometry, color, x, y, z) {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshPhongMaterial({
    color, specular: 0xffffff, shininess: 120, side: THREE.DoubleSide
  }));
  mesh.userData.lambert = new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide });
  mesh.userData.phong = mesh.material;
  mesh.position.set(x, y, z);
  probe.add(mesh);
  probeParts.push(mesh);
  return mesh;
}

// Dish: the bottom cap of a sphere, opened upward
const dish = new THREE.SphereGeometry(2.4, 48, 16, 0, Math.PI * 2, Math.PI - 0.65, 0.65).translate(0, 2.4, 0);
addProbePart(dish, 0xdfe3e8, 0, 0, 0);                                                                      // dish
addProbePart(new THREE.BoxGeometry(1.2, 0.7, 1.2), 0xc9a24a, 0, -0.45, 0);                                  // gold body
addProbePart(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 8), 0x9aa3ad, 0, 0.6, 0);                          // dish feed rod
addProbePart(new THREE.SphereGeometry(0.1, 16, 12), 0x9aa3ad, 0, 1.25, 0);                                  // feed tip
addProbePart(new THREE.CylinderGeometry(0.04, 0.04, 3, 8).rotateZ(Math.PI / 2), 0x9aa3ad, 2.2, -0.3, 0);    // power boom
addProbePart(new THREE.CylinderGeometry(0.14, 0.14, 0.9, 16).rotateZ(Math.PI / 2), 0x4a4f57, 3.6, -0.3, 0); // power units
addProbePart(new THREE.CylinderGeometry(0.04, 0.04, 3.4, 8).rotateZ(Math.PI / 2), 0x9aa3ad, -2.1, -0.3, 0); // science boom
addProbePart(new THREE.BoxGeometry(0.4, 0.3, 0.3), 0x4a4f57, -3.9, -0.3, 0);                                // instruments

probe.position.set(16, 4, -10);
probe.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-0.5, 0.3, 0.81).normalize()); // aim the dish
scene.add(probe);

let probeIsPhong = true;
function toggleProbeMaterial() {
  probeIsPhong = !probeIsPhong;
  for (const part of probeParts) {
    part.material = probeIsPhong ? part.userData.phong : part.userData.lambert;
  }
}

// ----------------------------------------------------------------------------
// 9. Task 2a: planet that shows ambient and diffuse light
//    One big Lambert sphere. Ambient light reaches every side equally, so
//    alone it gives a flat disc with no depth. Diffuse light depends on the
//    angle between the surface and the sun (cosine law): bright facing the
//    sun, fading to dark at the edge of the night side. The A key cycles
//    through: both, ambient only, diffuse only. (The lights are global, so
//    the other objects change too.)
// ----------------------------------------------------------------------------

const planet = new THREE.Mesh(
  new THREE.SphereGeometry(5, 64, 48),
  new THREE.MeshLambertMaterial({ color: 0x4f7fa8 })
);
planet.position.set(-16, 2, -12);
scene.add(planet);

const lightModes = [
  { name: "BOTH (ambient + diffuse)", ambient: 0.12, sun: 2.2 },
  { name: "AMBIENT ONLY (flat, no depth)", ambient: 1.0, sun: 0 },
  { name: "DIFFUSE ONLY (depth, black night side)", ambient: 0, sun: 2.2 }
];
let lightMode = 0;
function cycleLightMode() {
  lightMode = (lightMode + 1) % lightModes.length;
  ambient.intensity = lightModes[lightMode].ambient;
  sun.intensity = lightModes[lightMode].sun;
}

// ----------------------------------------------------------------------------
// 10. Task 2b: icy moon and specular highlights
//     The moon uses Phong with a bright white specular color and fairly high
//     shininess, like smooth ice. The S key turns specular on and off for the
//     moon and the probe by switching their specular color between white and
//     black. Diffuse light stays the same, only the shiny spot disappears.
// ----------------------------------------------------------------------------

const moonMaterial = new THREE.MeshPhongMaterial({ color: 0xcfe6f2, specular: 0xffffff, shininess: 100 });
const moon = new THREE.Mesh(new THREE.SphereGeometry(1.2, 48, 32), moonMaterial);
moon.position.set(-7, 5.5, -5);
scene.add(moon);

const shinyMaterials = [moonMaterial, ...probeParts.map((part) => part.userData.phong)];
let specularOn = true;
function toggleSpecular() {
  specularOn = !specularOn;
  for (const material of shinyMaterials) {
    material.specular.setHex(specularOn ? 0xffffff : 0x000000);
  }
}

// ----------------------------------------------------------------------------
// 11. Task 2c: nebulae, planet atmosphere and color management
//     Nebulae are big flat sprites with soft cloud textures drawn on a canvas,
//     blended additively (colors add up like light). The atmosphere is three
//     slightly larger shells around the planet, drawn from the inside so only
//     a soft glowing rim shows. The C key cycles three color setups:
//       CORRECT: textures marked as sRGB, output converted back to sRGB
//       LINEAR OUTPUT: output not converted, so everything looks too dark
//       UNTAGGED TEXTURES: textures not marked as sRGB, so they look washed out
//     The two rows of swatches at the bottom left are the check: the top row
//     is drawn by WebGL and the bottom row is the true CSS color.
// ----------------------------------------------------------------------------

function makeCloudTexture(color) {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const g = canvas.getContext("2d");
  for (let i = 0; i < 7; i++) {
    const x = size / 2 + (rand() - 0.5) * size * 0.35;
    const y = size / 2 + (rand() - 0.5) * size * 0.35;
    const r = size * (0.12 + 0.16 * rand());
    const gradient = g.createRadialGradient(x, y, 0, x, y, r);
    gradient.addColorStop(0, color + "cc"); // color plus alpha, fades to nothing
    gradient.addColorStop(1, color + "00");
    g.fillStyle = gradient;
    g.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace; // canvas pixels are sRGB
  return texture;
}

const nebulaTextures = [];
const nebulaSprites = [];
const nebulae = [
  { color: "#8a3ffc", x: -35, y: 18, z: -90, size: 90 },
  { color: "#20c4b0", x: 30, y: -5, z: -100, size: 80 },
  { color: "#e0408f", x: 5, y: 25, z: -110, size: 70 }
];
for (const n of nebulae) {
  const texture = makeCloudTexture(n.color);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texture, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.5
  }));
  sprite.position.set(n.x, n.y, n.z);
  sprite.scale.set(n.size, n.size, 1);
  scene.add(sprite);
  nebulaTextures.push(texture);
  nebulaSprites.push(sprite);
}

// Atmosphere: shells a little bigger than the planet, seen from the inside (BackSide)
for (const [radius, opacity] of [[5.15, 0.3], [5.4, 0.15], [5.75, 0.07]]) {
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 48, 32),
    new THREE.MeshBasicMaterial({
      color: 0x6fb7ff, side: THREE.BackSide, blending: THREE.AdditiveBlending,
      transparent: true, opacity, depthWrite: false
    })
  );
  shell.position.copy(planet.position);
  scene.add(shell);
}

const colorModes = [
  { name: "CORRECT (sRGB textures, sRGB output)", output: THREE.SRGBColorSpace, textures: THREE.SRGBColorSpace },
  { name: "LINEAR OUTPUT (too dark)", output: THREE.LinearSRGBColorSpace, textures: THREE.SRGBColorSpace },
  { name: "UNTAGGED TEXTURES (washed out)", output: THREE.SRGBColorSpace, textures: THREE.NoColorSpace }
];
let colorMode = 0;
function cycleColorMode() {
  colorMode = (colorMode + 1) % colorModes.length;
  const mode = colorModes[colorMode];
  renderer.outputColorSpace = mode.output;
  for (const texture of nebulaTextures) {
    texture.colorSpace = mode.textures;
    texture.needsUpdate = true;
  }
  for (const root of [scene, overlayScene]) {
    root.traverse((object) => {
      if (object.material) object.material.needsUpdate = true; // rebuild shaders
    });
  }
}

// Color check: true colors drawn two ways. The top row is rendered by WebGL in
// a second pass on top of the scene, the bottom row is plain CSS (always correct).
const swatches = [
  { name: "gray", hex: 0x808080 },
  { name: "planet", hex: 0x4f7fa8 },
  { name: "air", hex: 0x6fb7ff },
  { name: "purple", hex: 0x8a3ffc },
  { name: "teal", hex: 0x20c4b0 }
];
const swatchSize = 56, swatchGap = 12, swatchLeft = 20, swatchBottom = 20, labelHeight = 16;

const overlayScene = new THREE.Scene();
const overlayCamera = new THREE.OrthographicCamera(0, window.innerWidth, window.innerHeight, 0, -1, 1);

const swatchBar = document.createElement("div");
Object.assign(swatchBar.style, {
  position: "fixed", left: swatchLeft + "px", bottom: swatchBottom + "px",
  display: "flex", gap: swatchGap + "px", font: "11px monospace", color: "#ddd", pointerEvents: "none"
});
document.body.appendChild(swatchBar);

swatches.forEach((swatch, i) => {
  const css = "#" + swatch.hex.toString(16).padStart(6, "0");

  const item = document.createElement("div");
  item.style.width = swatchSize + "px";
  item.innerHTML = '<div style="height:' + swatchSize + "px;background:" + css + '"></div>' + swatch.name;
  swatchBar.appendChild(item);

  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(swatchSize, swatchSize),
    new THREE.MeshBasicMaterial({ color: swatch.hex })
  );
  plate.position.set(
    swatchLeft + i * (swatchSize + swatchGap) + swatchSize / 2,
    swatchBottom + labelHeight + swatchSize + 6 + swatchSize / 2,
    0
  );
  overlayScene.add(plate);
});

// Captions to the right of each row, so it is clear which row is which
function addCaption(text, centerFromBottom) {
  const note = document.createElement("div");
  note.textContent = text;
  Object.assign(note.style, {
    position: "fixed", left: swatchLeft + swatches.length * (swatchSize + swatchGap) + "px",
    bottom: centerFromBottom - 7 + "px", font: "11px monospace", color: "#ddd", pointerEvents: "none"
  });
  document.body.appendChild(note);
}
addCaption("\u2190 rendered by WebGL (changes with C)", swatchBottom + labelHeight + swatchSize + 6 + swatchSize / 2);
addCaption("\u2190 true CSS color (the reference)", swatchBottom + labelHeight + swatchSize / 2);

// ----------------------------------------------------------------------------
// 12. Camera shortcuts: key 0 shows everything, 1 the asteroid, 2 the
//     spacecraft, 3 the probe, 4 the planet, 5 the moon, 6 the nebulae
// ----------------------------------------------------------------------------

const views = {
  Digit0: { target: [0, 0, 0], position: [0, 4, 26] },
  Digit1: { target: [-4, -3, 9], position: [-7, 2, 15] },
  Digit2: { target: [12, -2, 8], position: [12.5, 0.5, 13] },
  Digit3: { target: [16, 4, -10], position: [22, 5.5, -2] },
  Digit4: { target: [-11, 3.5, -8.5], position: [-7, 9, 16] },
  Digit5: { target: [-7, 6.3, -5], position: [-10.5, 4.2, -9.5] },
  Digit6: { target: [0, 8, -70], position: [0, 6, 12] }
};

function goToView(name) {
  const v = views[name];
  controls.target.set(...v.target);
  camera.position.set(...v.position);
}

// ----------------------------------------------------------------------------
// 13. Keyboard
// ----------------------------------------------------------------------------

window.addEventListener("keydown", (e) => {
  if (views[e.code]) goToView(e.code);
  if (e.code === "KeyF") toggleFlatShading();
  if (e.code === "KeyL") toggleShipLighting();
  if (e.code === "KeyP") toggleProbeMaterial();
  if (e.code === "KeyA") cycleLightMode();
  if (e.code === "KeyS") toggleSpecular();
  if (e.code === "KeyC") cycleColorMode();
});

// ----------------------------------------------------------------------------
// 14. HUD: a small readout of what each key does and its current state
// ----------------------------------------------------------------------------

const hud = document.getElementById("hud");
function updateHud() {
  hud.textContent =
    "Space shading lab\n" +
    "Drag: orbit   Wheel: zoom   0: overview   1: asteroid   2: spacecraft   3: probe   4: planet   5: moon   6: nebulae\n" +
    "1a  F  asteroid shading: " + (flatShading ? "FLAT (one normal per triangle)" : "SMOOTH (averaged normals)") + "\n" +
    "1b  L  spacecraft material: " + (shipLit ? "LAMBERT (lit, smooth)" : "BASIC (unlit, flat color)") + "\n" +
    "1c  P  probe material: " + (probeIsPhong ? "PHONG (diffuse + specular highlight)" : "LAMBERT (no highlight)") + "\n" +
    "2a  A  lights: " + lightModes[lightMode].name + "\n" +
        "2b  S  specular (moon + probe): " + (specularOn ? "ON (white highlight)" : "OFF (no highlight)") + "\n" +
    "2c  C  color setup: " + colorModes[colorMode].name;
}

// ----------------------------------------------------------------------------
// 15. Resize and render loop
// ----------------------------------------------------------------------------

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  overlayCamera.right = window.innerWidth;
  overlayCamera.top = window.innerHeight;
  overlayCamera.updateProjectionMatrix();
});

renderer.autoClear = false; // we draw two passes: the scene, then the swatches on top

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  updateHud();
  renderer.clear();
  renderer.render(scene, camera);
  renderer.clearDepth();
  renderer.render(overlayScene, overlayCamera);
}
animate();
