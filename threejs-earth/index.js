import * as THREE from "three";
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import getStarfield from "./src/getStarfield.js";
import { getFresnelMat } from "./src/getFresnelMat.js";
import { getEarthMat } from "./src/getEarthMat.js";
import getLayer from "./src/getLayer.js";
const EVENTS_ORBIT_RADIUS = 1.8;
const SKYWATCH_ORBIT_RADIUS = 2.4;
const GALLERY_ORBIT_RADIUS = 3.0;
const MEMBERS_ORBIT_RADIUS = 3.6;

const EVENTS_ORBIT_PERIOD = 20; // seconds per full polar orbit
const SKYWATCH_ORBIT_PERIOD = 30; // seconds per full equatorial orbit
const GALLERY_ORBIT_PERIOD = 38; // seconds per full +45 deg tilted orbit
const MEMBERS_ORBIT_PERIOD = 48; // seconds per full -45 deg tilted orbit

const EVENTS_ORBIT_SPEED = (Math.PI * 2) / EVENTS_ORBIT_PERIOD; // rad/s
const SKYWATCH_ORBIT_SPEED = (Math.PI * 2) / SKYWATCH_ORBIT_PERIOD; // rad/s
const GALLERY_ORBIT_SPEED = (Math.PI * 2) / GALLERY_ORBIT_PERIOD; // rad/s
const MEMBERS_ORBIT_SPEED = (Math.PI * 2) / MEMBERS_ORBIT_PERIOD; // rad/s

const GALLERY_ORBIT_TILT = Math.PI / 4; // +45 deg
const MEMBERS_ORBIT_TILT = -Math.PI / 4; // -45 deg

const EVENTS_START_ANGLE = Math.PI; // start on the left
const SKYWATCH_START_ANGLE = 0; // start on the right
const GALLERY_START_ANGLE = Math.PI * 0.35;
const MEMBERS_START_ANGLE = Math.PI * 1.15;

const SMALL_EARTH_SCALE = 0.1;
const ENTER_DURATION = 1200; // ms for intro -> main transition
const BASE_GLOW_SCALE = 1.02;

const AER_ASPECT = 798 / 448;
const SPACE_ASPECT = 849 / 453;

function getIntroCameraPos(aspect) {
  const z = aspect < 1 ? 3.6 / Math.max(aspect, 0.55) : 3.6;
  return new THREE.Vector3(0, 0, z);
}

const MAIN_CAMERA_POS = new THREE.Vector3(0.2, 0, 8.5);

const w = window.innerWidth;
const h = window.innerHeight;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, w / h, 0.01, 1000);
camera.position.copy(getIntroCameraPos(w / h));
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(w, h);
document.body.appendChild(renderer.domElement);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

// const loader = new THREE.TextureLoader();

const sunDirection = new THREE.Vector3(-2, 0.5, 1.5);

const ctrls = new OrbitControls(camera, renderer.domElement);
ctrls.enableDamping = true;
ctrls.enabled = false;

const mainEarthGeometry = new THREE.IcosahedronGeometry(1, 16);
const smallEarthGeometry = new THREE.IcosahedronGeometry(1, 8);
const earthMaterial = getEarthMat(sunDirection);
const atmosphereMat = getFresnelMat();

function createEarth({
  position = [0, 0, 0],
  scale = 1,
  rotationSpeed = 0.002,
  geometry = mainEarthGeometry,
} = {}) {
  const group = new THREE.Group();
  group.rotation.z = -23.4 * Math.PI / 180;
  group.position.set(...position);
  group.scale.setScalar(scale);
  group.userData.rotationSpeed = rotationSpeed;
  group.userData.targetScale = scale;

  const earthMesh = new THREE.Mesh(geometry, earthMaterial);
  group.add(earthMesh);

  const glowMesh = new THREE.Mesh(geometry, atmosphereMat);
  glowMesh.scale.setScalar(BASE_GLOW_SCALE);
  group.add(glowMesh);

  return { group, earthMesh, glowMesh };
}

function setOrbitPositions(elapsedSec) {
  // Polar (vertical) orbit in the world XY plane around (0, 0, 0)
  const eventsAngle = EVENTS_START_ANGLE + elapsedSec * EVENTS_ORBIT_SPEED;
  earths[1].group.position.set(
    Math.cos(eventsAngle) * EVENTS_ORBIT_RADIUS,
    Math.sin(eventsAngle) * EVENTS_ORBIT_RADIUS,
    0
  );

  // Equatorial (horizontal) orbit in the world XZ plane around (0, 0, 0)
  const skywatchAngle = SKYWATCH_START_ANGLE + elapsedSec * SKYWATCH_ORBIT_SPEED;
  earths[2].group.position.set(
    Math.cos(skywatchAngle) * SKYWATCH_ORBIT_RADIUS,
    0,
    Math.sin(skywatchAngle) * SKYWATCH_ORBIT_RADIUS
  );

  // +45 deg tilted orbit (XZ plane rotated +45 deg around world Z)
  const galleryAngle = GALLERY_START_ANGLE + elapsedSec * GALLERY_ORBIT_SPEED;
  const gx = Math.cos(galleryAngle) * GALLERY_ORBIT_RADIUS;
  const gz = Math.sin(galleryAngle) * GALLERY_ORBIT_RADIUS;
  earths[3].group.position.set(
    gx * Math.cos(GALLERY_ORBIT_TILT),
    gx * Math.sin(GALLERY_ORBIT_TILT),
    gz
  );

  // -45 deg tilted orbit (XZ plane rotated -45 deg around world Z)
  const membersAngle = MEMBERS_START_ANGLE + elapsedSec * MEMBERS_ORBIT_SPEED;
  const mx = Math.cos(membersAngle) * MEMBERS_ORBIT_RADIUS;
  const mz = Math.sin(membersAngle) * MEMBERS_ORBIT_RADIUS;
  earths[4].group.position.set(
    mx * Math.cos(MEMBERS_ORBIT_TILT),
    mx * Math.sin(MEMBERS_ORBIT_TILT),
    mz
  );
}

const earths = [
  createEarth({ position: [0, 0, 0], scale: 1, rotationSpeed: 0.002, geometry: mainEarthGeometry }),
  createEarth({ position: [-EVENTS_ORBIT_RADIUS, 0, 0], scale: SMALL_EARTH_SCALE, rotationSpeed: 0.003, geometry: smallEarthGeometry }),
  createEarth({ position: [SKYWATCH_ORBIT_RADIUS, 0, 0], scale: SMALL_EARTH_SCALE, rotationSpeed: 0.0014, geometry: smallEarthGeometry }),
  createEarth({ position: [0, 0, 0], scale: SMALL_EARTH_SCALE, rotationSpeed: 0.0024, geometry: smallEarthGeometry }),
  createEarth({ position: [0, 0, 0], scale: SMALL_EARTH_SCALE, rotationSpeed: 0.0018, geometry: smallEarthGeometry }),
];

// Hide small Earths and start them at scale 0 during the intro
for (let i = 1; i < earths.length; i += 1) {
  earths[i].group.visible = false;
  earths[i].group.scale.setScalar(0);
}
setOrbitPositions(0);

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
const projCenter = new THREE.Vector3();
const projEdge = new THREE.Vector3();
const introProjCam = new THREE.PerspectiveCamera(75, w / h, 0.01, 1000);

const rippleContainer = document.getElementById('ripple-container');
const introHint = document.getElementById('intro-hint');
const earthControls = document.getElementById('earth-controls');
const logoAer = document.getElementById('logo-aer');
const logoSpace = document.getElementById('logo-space');
const logoO = document.getElementById('logo-o');
logoO.style.backgroundImage = "url('./textures/earth-daymap-2k.jpg')";

introHint.textContent = 'Loading...';
THREE.DefaultLoadingManager.onLoad = () => {
  if (appState === 'intro') {
    introHint.textContent = 'Click the Earth to enter';
  }
};

const navButtons = [
  { el: document.getElementById('btn-events'), earth: earths[1] },
  { el: document.getElementById('btn-skywatch'), earth: earths[2] },
  { el: document.getElementById('btn-gallery'), earth: earths[3] },
  { el: document.getElementById('btn-members'), earth: earths[4] },
];

// App state: 'intro' | 'entering' | 'active'
let appState = 'intro';
let enterTransition = null;
let selectedEarth = earths[0];
let activeTransition = null;

selectedEarth.group.getWorldPosition(prevTargetPos);

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function getIntroLogoLayout() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  introProjCam.aspect = vw / vh;
  introProjCam.position.copy(
    appState === 'intro' ? camera.position : getIntroCameraPos(vw / vh)
  );
  introProjCam.lookAt(0, 0, 0);
  introProjCam.updateMatrixWorld();
  introProjCam.updateProjectionMatrix();

  projCenter.set(0, 0, 0).project(introProjCam);
  projEdge.set(BASE_GLOW_SCALE, 0, 0).project(introProjCam);

  const cx = (projCenter.x * 0.5 + 0.5) * vw;
  const cy = (-projCenter.y * 0.5 + 0.5) * vh;
  const earthR = Math.abs(projEdge.x - projCenter.x) * 0.5 * vw;

  const gap = earthR * (vw < 600 ? 0.8 : 0.86);
  const maxLettersW = Math.max(80, vw * 0.92 - gap * 2);
  let heroH = earthR * 1.16;
  if (heroH * (AER_ASPECT + SPACE_ASPECT) > maxLettersW) {
    heroH = maxLettersW / (AER_ASPECT + SPACE_ASPECT);
  }
  const aerW = heroH * AER_ASPECT;
  const spaceW = heroH * SPACE_ASPECT;

  return {
    earthCx: cx,
    earthCy: cy,
    earthR,
    aer: { x: cx - gap - aerW, y: cy - heroH / 2, w: aerW, h: heroH },
    space: { x: cx + gap, y: cy - heroH / 2, w: spaceW, h: heroH },
    o: { x: cx - earthR * 0.4, y: cy - earthR * 0.4, w: earthR * 0.8, h: earthR * 0.8 },
  };
}

function getCompactLogoLayout() {
  const vw = window.innerWidth;
  const compactH = Math.max(24, Math.min(38, vw * 0.036));
  const oSize = compactH * 0.72;
  const gap = compactH * 0.1;
  const aerW = compactH * AER_ASPECT;
  const spaceW = compactH * SPACE_ASPECT;
  const totalW = aerW + gap + oSize + gap + spaceW;
  const marginRight = vw < 600 ? 12 : 20;
  const marginTop = vw < 600 ? 14 : 18;
  const startX = vw - marginRight - totalW;
  const cy = marginTop + compactH / 2;

  return {
    aer: { x: startX, y: cy - compactH / 2, w: aerW, h: compactH },
    o: { x: startX + aerW + gap, y: cy - oSize / 2, w: oSize, h: oSize },
    space: { x: startX + aerW + gap + oSize + gap, y: cy - compactH / 2, w: spaceW, h: compactH },
  };
}

function applyPiece(el, rect) {
  el.style.width = `${rect.w}px`;
  el.style.height = `${rect.h}px`;
  el.style.transform = `translate3d(${rect.x}px, ${rect.y}px, 0)`;
}

function lerpRect(a, b, t) {
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    w: lerp(a.w, b.w, t),
    h: lerp(a.h, b.h, t),
  };
}

function updateLogoLayout(progress = appState === 'active' ? 1 : 0) {
  const intro = getIntroLogoLayout();
  const compact = getCompactLogoLayout();

  if (progress <= 0) {
    applyPiece(logoAer, intro.aer);
    applyPiece(logoSpace, intro.space);
    applyPiece(logoO, intro.o);
    logoO.style.opacity = '0';

    const ringSize = intro.earthR * 2;
    rippleContainer.style.left = `${intro.earthCx}px`;
    rippleContainer.style.top = `${intro.earthCy}px`;
    rippleContainer.style.width = `${ringSize}px`;
    rippleContainer.style.height = `${ringSize}px`;

    introHint.style.left = `${intro.earthCx}px`;
    introHint.style.top = `${intro.earthCy + intro.earthR * 1.28}px`;
  } else if (progress >= 1) {
    applyPiece(logoAer, compact.aer);
    applyPiece(logoSpace, compact.space);
    applyPiece(logoO, compact.o);
    logoO.style.opacity = '1';
  } else {
    applyPiece(logoAer, lerpRect(intro.aer, compact.aer, progress));
    applyPiece(logoSpace, lerpRect(intro.space, compact.space, progress));
    applyPiece(logoO, lerpRect(intro.o, compact.o, progress));
    const oOpacity = Math.max(0, Math.min(1, (progress - 0.35) / 0.55));
    logoO.style.opacity = `${oOpacity}`;
  }
}

updateLogoLayout(0);

function applyControlsLimits(earth) {
  const scale = earth.group.userData.targetScale;
  ctrls.minDistance = scale * 1.5;
  ctrls.maxDistance = scale * 18;
}

function updateActiveButton(earth) {
  for (const { el, earth: target } of navButtons) {
    el.classList.toggle('active', earth === target);
  }
}

function startEnterSequence() {
  if (appState !== 'intro') {
    return;
  }
  appState = 'entering';
  rippleContainer.classList.add('hidden');
  introHint.classList.add('hidden');
  renderer.domElement.style.cursor = 'default';

  for (let i = 1; i < earths.length; i += 1) {
    earths[i].group.visible = true;
    earths[i].group.scale.setScalar(0);
  }

  enterTransition = {
    startCamPos: camera.position.clone(),
    endCamPos: MAIN_CAMERA_POS.clone(),
    startGlowScale: earths[0].glowMesh.scale.x,
    startTime: performance.now(),
    duration: ENTER_DURATION,
  };
}

function focusEarth(earth, duration = 1500) {
  if (appState !== 'active') {
    return;
  }
  selectedEarth = earth;
  earth.group.getWorldPosition(currentTargetPos);

  const offsetDir = camera.position.clone().sub(currentTargetPos);
  if (offsetDir.lengthSq() === 0) {
    offsetDir.set(0, 0, 1);
  }
  offsetDir.normalize();
  const desiredOffset = offsetDir.multiplyScalar(earth.group.userData.targetScale * 3);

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

function updatePointerNDC(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
}

renderer.domElement.addEventListener('pointermove', (event) => {
  if (appState !== 'intro') {
    return;
  }
  updatePointerNDC(event);
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObject(earths[0].earthMesh, false);
  renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'default';
});

renderer.domElement.addEventListener('pointerdown', (event) => {
  pointerDownPos.set(event.clientX, event.clientY);
});

renderer.domElement.addEventListener('pointerup', (event) => {
  if (appState === 'entering') {
    return;
  }
  const dx = event.clientX - pointerDownPos.x;
  const dy = event.clientY - pointerDownPos.y;
  if (Math.hypot(dx, dy) > 5) {
    return;
  }

  updatePointerNDC(event);
  raycaster.setFromCamera(pointer, camera);

  if (appState === 'intro') {
    const hits = raycaster.intersectObject(earths[0].earthMesh, false);
    if (hits.length > 0) {
      startEnterSequence();
    }
    return;
  }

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

for (const { el, earth } of navButtons) {
  el.addEventListener('click', () => {
    focusEarth(earth);
  });
}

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
let introSeconds = 0;
let orbitSeconds = 0;

function animate(t = 0) {
  requestAnimationFrame(animate);

  const now = performance.now();
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  // Spin all visible Earths on their own tilted axis (frame-rate independent)
  for (const { group, earthMesh, glowMesh } of earths) {
    if (!group.visible) {
      continue;
    }
    const deltaAngle = group.userData.rotationSpeed * 60 * dt;
    earthMesh.rotation.y += deltaAngle;
    glowMesh.rotation.y += deltaAngle;
  }

  if (appState === 'intro') {
    introSeconds += dt;
    // Gentle breathing of the main Earth's atmosphere glow
    const breath = BASE_GLOW_SCALE + (Math.sin(introSeconds * 2.2) * 0.5 + 0.5) * 0.025;
    earths[0].glowMesh.scale.setScalar(breath);
  } else if (appState === 'entering') {
    const elapsed = now - enterTransition.startTime;
    const progress = Math.min(elapsed / enterTransition.duration, 1);
    const eased = easeInOutCubic(progress);

    camera.position.lerpVectors(enterTransition.startCamPos, enterTransition.endCamPos, eased);
    camera.lookAt(0, 0, 0);
    earths[0].glowMesh.scale.setScalar(
      lerp(enterTransition.startGlowScale, BASE_GLOW_SCALE, eased)
    );

    for (let i = 1; i < earths.length; i += 1) {
      earths[i].group.scale.setScalar(earths[i].group.userData.targetScale * eased);
    }

    updateLogoLayout(eased);

    if (progress >= 1) {
      camera.position.copy(enterTransition.endCamPos);
      ctrls.target.set(0, 0, 0);
      earths[0].glowMesh.scale.setScalar(BASE_GLOW_SCALE);
      for (let i = 1; i < earths.length; i += 1) {
        earths[i].group.scale.setScalar(earths[i].group.userData.targetScale);
      }
      updateLogoLayout(1);
      selectedEarth = earths[0];
      selectedEarth.group.getWorldPosition(prevTargetPos);
      applyControlsLimits(earths[0]);
      enterTransition = null;
      appState = 'active';
      orbitSeconds = 0;
      ctrls.enabled = true;
      ctrls.update();
      earthControls.classList.add('visible');
    }
  } else {
    orbitSeconds += dt;
    setOrbitPositions(orbitSeconds);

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
  }

  stars.userData.update(t);
  renderer.render(scene, camera);
}

animate();

function handleWindowResize () {
  const newW = window.innerWidth;
  const newH = window.innerHeight;
  camera.aspect = newW / newH;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(newW, newH);
  if (appState === 'intro') {
    camera.position.copy(getIntroCameraPos(newW / newH));
    camera.lookAt(0, 0, 0);
    updateLogoLayout(0);
  } else if (appState === 'active') {
    updateLogoLayout(1);
  }
}
window.addEventListener('resize', handleWindowResize, false);
