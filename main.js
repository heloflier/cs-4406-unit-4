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
asteroid.position.set(-4, -1, 3);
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

ship.position.set(7, 0, 6);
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
// 8. Camera shortcuts: key 0 shows everything, 1 the asteroid, 2 the spacecraft
// ----------------------------------------------------------------------------

const views = {
  Digit0: { target: [0, 0, 0], position: [0, 4, 26] },
  Digit1: { target: [-4, -1, 3], position: [-4, 0.5, 10] },
  Digit2: { target: [7, 0, 6], position: [7.5, 2.5, 11] }
};

function goToView(name) {
  const v = views[name];
  controls.target.set(...v.target);
  camera.position.set(...v.position);
}

// ----------------------------------------------------------------------------
// 9. Keyboard
// ----------------------------------------------------------------------------

window.addEventListener("keydown", (e) => {
  if (views[e.code]) goToView(e.code);
  if (e.code === "KeyF") toggleFlatShading();
  if (e.code === "KeyL") toggleShipLighting();
});

// ----------------------------------------------------------------------------
// 10. HUD: a small readout that later steps will fill in
// ----------------------------------------------------------------------------

const hud = document.getElementById("hud");
function updateHud() {
  hud.textContent =
    "Space shading lab\n" +
    "Drag: orbit   Wheel: zoom   0: overview   1: asteroid   2: spacecraft\n" +
    "1a  F  asteroid shading: " + (flatShading ? "FLAT (one normal per triangle)" : "SMOOTH (averaged normals)") + "\n" +
    "1b  L  spacecraft material: " + (shipLit ? "LAMBERT (lit, smooth)" : "BASIC (unlit, flat color)");
}

// ----------------------------------------------------------------------------
// 11. Resize and render loop
// ----------------------------------------------------------------------------

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  updateHud();
  renderer.render(scene, camera);
}
animate();
