import * as THREE from "three";
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import getStarfield from "./src/getStarfield.js";
import { getFresnelMat } from "./src/getFresnelMat.js";
import { getEarthMat } from "./src/getEarthMat.js";
import getLayer from "./src/getLayer.js";
const EVENTS_ORBIT_RADIUS = 1.8;
const SKYWATCH_ORBIT_RADIUS = 2.4;
const EVENTS_ORBIT_PERIOD = 20; // seconds per full polar orbit
const SKYWATCH_ORBIT_PERIOD = 30; // seconds per full equatorial orbit
const EVENTS_ORBIT_SPEED = (Math.PI * 2) / EVENTS_ORBIT_PERIOD; // rad/s
const SKYWATCH_ORBIT_SPEED = (Math.PI * 2) / SKYWATCH_ORBIT_PERIOD; // rad/s
const EVENTS_START_ANGLE = Math.PI; // start on the left (-1.8, 0, 0)
const SKYWATCH_START_ANGLE = 0; // start on the right (2.4, 0, 0)

const w = window.innerWidth;
const h = window.innerHeight;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, w / h, 0.01, 1000);
camera.position.set(0.2, 0, 6);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(w, h);
document.body.appendChild(renderer.domElement);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

// const loader = new THREE.TextureLoader();

const sunDirection = new THREE.Vector3(-2, 0.5, 1.5);

const ctrls = new OrbitControls(camera, renderer.domElement);
ctrls.enableDamping = true;

const detail = 32;
const earthGeometry = new THREE.IcosahedronGeometry(1, detail);
const earthMaterial = getEarthMat(sunDirection);
const atmosphereMat = getFresnelMat();

function createEarth({
  position = [0, 0, 0],
  scale = 1,
  rotationSpeed = 0.002,
} = {}) {
  const group = new THREE.Group();
  group.rotation.z = -23.4 * Math.PI / 180;
  group.position.set(...position);
  group.scale.setScalar(scale);
  group.userData.rotationSpeed = rotationSpeed;

  const earthMesh = new THREE.Mesh(earthGeometry, earthMaterial);
  group.add(earthMesh);

  const glowMesh = new THREE.Mesh(earthGeometry, atmosphereMat);
  glowMesh.scale.setScalar(1.02);
  group.add(glowMesh);

  return { group, earthMesh, glowMesh };
}

const earths = [
  createEarth({ position: [0, 0, 0], scale: 1, rotationSpeed: 0.002 }),
  createEarth({ position: [-EVENTS_ORBIT_RADIUS, 0, 0], scale: 0.1, rotationSpeed: 0.003 }),
  createEarth({ position: [SKYWATCH_ORBIT_RADIUS, 0, 0], scale: 0.1, rotationSpeed: 0.0014 }),
];

for (const earth of earths) {
  scene.add(earth.group);
}

const earthMeshes = earths.map((earth) => earth.earthMesh);
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const pointerDownPos = new THREE.Vector2();
const currentTargetPos = new THREE.Vector3();
const prevTargetPos = new THREE.Vector3();
const targetDelta = new THREE.Vector3();
const dynamicEndPos = new THREE.Vector3();
const btnEvents = document.getElementById('btn-events');
const btnSkywatch = document.getElementById('btn-skywatch');
let selectedEarth = earths[0];
let activeTransition = null;

selectedEarth.group.getWorldPosition(prevTargetPos);

function applyControlsLimits(earth) {
  const scale = earth.group.scale.x;
  ctrls.minDistance = scale * 1.5;
  ctrls.maxDistance = scale * 15;
}

function updateActiveButton(earth) {
  btnEvents.classList.toggle('active', earth === earths[1]);
  btnSkywatch.classList.toggle('active', earth === earths[2]);
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function focusEarth(earth, duration = 1500) {
  selectedEarth = earth;
  earth.group.getWorldPosition(currentTargetPos);

  const offsetDir = camera.position.clone().sub(currentTargetPos);
  if (offsetDir.lengthSq() === 0) {
    offsetDir.set(0, 0, 1);
  }
  offsetDir.normalize();
  const desiredOffset = offsetDir.multiplyScalar(earth.group.scale.x * 3);

  activeTransition = {
    earth,
    startPos: camera.position.clone(),
    startTarget: ctrls.target.clone(),
    desiredOffset,
    startTime: performance.now(),
    duration,
  };

  ctrls.enabled = false;
  updateActiveButton(earth);
}

applyControlsLimits(earths[0]);

renderer.domElement.addEventListener('pointerdown', (event) => {
  pointerDownPos.set(event.clientX, event.clientY);
});

renderer.domElement.addEventListener('pointerup', (event) => {
  const dx = event.clientX - pointerDownPos.x;
  const dy = event.clientY - pointerDownPos.y;
  if (Math.hypot(dx, dy) > 5) {
    return;
  }

  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(earthMeshes, false);
  if (hits.length === 0) {
    return;
  }

  const hitMesh = hits[0].object;
  const selected = earths.find((earth) => earth.earthMesh === hitMesh);
  if (selected) {
    focusEarth(selected);
  }
});

btnEvents.addEventListener('click', () => {
  focusEarth(earths[1]);
});

btnSkywatch.addEventListener('click', () => {
  focusEarth(earths[2]);
});

// add twinkle
const stars = getStarfield({numStars: 2000});
scene.add(stars);

const sunLight = new THREE.DirectionalLight(0xffffff, 4.0);
sunLight.position.copy(sunDirection);
scene.add(sunLight);
const sunGeo = new THREE.SphereGeometry(1, 32, 32);
const sunMat = new THREE.MeshBasicMaterial({ color: 0xffff00 });
const sunMesh = new THREE.Mesh(sunGeo, sunMat);
sunMesh.position.copy(sunDirection).multiplyScalar(5);
scene.add(sunMesh);

const nebula = getLayer({ path: './textures/rad-grad.png'});
scene.add(nebula);

let lastTime = performance.now();
let elapsedSeconds = 0;

function animate(t = 0) {
  requestAnimationFrame(animate);

  const now = performance.now();
  const dt = (now - lastTime) / 1000;
  lastTime = now;
  elapsedSeconds += dt;

  // Polar (vertical) orbit in the world XY plane around (0, 0, 0)
  const eventsAngle = EVENTS_START_ANGLE + elapsedSeconds * EVENTS_ORBIT_SPEED;
  earths[1].group.position.set(
    Math.cos(eventsAngle) * EVENTS_ORBIT_RADIUS,
    Math.sin(eventsAngle) * EVENTS_ORBIT_RADIUS,
    0
  );

  // Equatorial (horizontal) orbit in the world XZ plane around (0, 0, 0)
  const skywatchAngle = SKYWATCH_START_ANGLE + elapsedSeconds * SKYWATCH_ORBIT_SPEED;
  earths[2].group.position.set(
    Math.cos(skywatchAngle) * SKYWATCH_ORBIT_RADIUS,
    0,
    Math.sin(skywatchAngle) * SKYWATCH_ORBIT_RADIUS
  );

  for (const { group, earthMesh, glowMesh } of earths) {
    const speed = group.userData.rotationSpeed;
    earthMesh.rotation.y += speed;
    glowMesh.rotation.y += speed;
  }

  if (activeTransition !== null) {
    const elapsed = now - activeTransition.startTime;
    const progress = Math.min(elapsed / activeTransition.duration, 1);
    const eased = easeInOutCubic(progress);

    activeTransition.earth.group.getWorldPosition(currentTargetPos);
    dynamicEndPos.copy(currentTargetPos).add(activeTransition.desiredOffset);

    camera.position.lerpVectors(activeTransition.startPos, dynamicEndPos, eased);
    ctrls.target.lerpVectors(activeTransition.startTarget, currentTargetPos, eased);
    camera.lookAt(ctrls.target);

    if (progress >= 1) {
      camera.position.copy(dynamicEndPos);
      ctrls.target.copy(currentTargetPos);
      prevTargetPos.copy(currentTargetPos);
      applyControlsLimits(activeTransition.earth);
      camera.lookAt(ctrls.target);
      activeTransition = null;
      ctrls.enabled = true;
      ctrls.update();
    }
  } else {
    selectedEarth.group.getWorldPosition(currentTargetPos);
    targetDelta.subVectors(currentTargetPos, prevTargetPos);
    camera.position.add(targetDelta);
    ctrls.target.add(targetDelta);
    prevTargetPos.copy(currentTargetPos);
    ctrls.update();
  }

  stars.userData.update(t);
  renderer.render(scene, camera);
}

animate();

function handleWindowResize () {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', handleWindowResize, false);
