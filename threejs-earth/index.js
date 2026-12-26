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
ctrls.enableZoom = false; // wheel is reserved for section scrolling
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
  setMembersOrbitPosition(elapsedSec);
}

function setMembersOrbitPosition(elapsedSec) {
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
const heroText = document.getElementById('hero-text');
const earthControls = document.getElementById('earth-controls');
const sectionDotsContainer = document.getElementById('section-dots');
const sectionDotButtons = Array.from(document.querySelectorAll('.section-dot'));
const footerSection = document.getElementById('footer-section');
const membersOverlay = document.getElementById('members-overlay');
const membersTreeStage = document.getElementById('members-tree-stage');
const membersConnectorsSvg = document.getElementById('members-connectors');
const membersBackBtn = document.getElementById('members-back-btn');
const membersLevels = Array.from(document.querySelectorAll('.members-level'));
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

// Section order: 0=Home, 1=Events, 2=Skywatch, 3=Gallery, 4=Members, 5=Footer
const SECTION_ORDER = ['home', 'events', 'skywatch', 'gallery', 'members', 'footer'];
const MEMBERS_SECTION_INDEX = 4;
const FOOTER_SECTION_INDEX = SECTION_ORDER.length - 1;
const SECTION_SCROLL_COOLDOWN = 650; // ms debounce between scroll steps
const MEMBERS_HOLD_DELAY = 1500; // ms orbit continues after focusing Members
const MEMBERS_SLIDE_DURATION = 900; // ms slide-to-side transition
const MEMBERS_CLOSE_DURATION = 800; // ms reverse transition
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Reusable scratch vectors for the Members sequence (zero per-frame allocations)
const membersCamForward = new THREE.Vector3();
const membersCamRight = new THREE.Vector3();
const membersCamUp = new THREE.Vector3();
const membersShiftStartCam = new THREE.Vector3();
const membersShiftStartTarget = new THREE.Vector3();
const membersShiftEndCam = new THREE.Vector3();
const membersShiftEndTarget = new THREE.Vector3();
const membersWorldPos = new THREE.Vector3();
const WORLD_UP = new THREE.Vector3(0, 1, 0);

// App state: 'intro' | 'entering' | 'active'
let appState = 'intro';
let enterTransition = null;
let selectedEarth = earths[0];
let activeTransition = null;
let currentSectionIndex = 0;
let scrollLockedUntil = 0;
let touchStartX = 0;
let touchStartY = 0;
let touchStartTime = 0;

// Members sequence state: 'idle' | 'waiting' | 'sliding' | 'open' | 'closing'
let membersPhase = 'idle';
let membersPhaseStart = 0;
let membersOrbitPaused = false;
let parallaxTargetX = 0;
let parallaxTargetY = 0;
let parallaxCurrentX = 0;
let parallaxCurrentY = 0;
let membersTouchStartX = 0;
let membersTouchStartY = 0;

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

function updateSectionDots(index) {
  for (let i = 0; i < sectionDotButtons.length; i += 1) {
    sectionDotButtons[i].classList.toggle('active', i === index);
  }
}

function setFooterVisible(visible) {
  footerSection.classList.toggle('visible', visible);
  footerSection.setAttribute('aria-hidden', visible ? 'false' : 'true');
}

function setHeroVisible(visible) {
  heroText.classList.toggle('visible', visible);
  heroText.setAttribute('aria-hidden', visible ? 'false' : 'true');
}

function buildMembersConnectors() {
  const wStage = Math.max(1, membersTreeStage.scrollWidth);
  const hStage = Math.max(1, membersTreeStage.scrollHeight);
  membersConnectorsSvg.setAttribute('viewBox', `0 0 ${wStage} ${hStage}`);

  const getOffsetRelativeToStage = (el) => {
    let x = 0;
    let y = 0;
    let node = el;
    while (node && node !== membersTreeStage) {
      x += node.offsetLeft;
      y += node.offsetTop;
      node = node.offsetParent;
    }
    return { x, y };
  };

  const getNodeAnchor = (selector, edge) => {
    const el = membersTreeStage.querySelector(selector);
    if (!el) return null;
    const pos = getOffsetRelativeToStage(el);
    return {
      x: pos.x + el.offsetWidth / 2,
      y: edge === 'top' ? pos.y : pos.y + el.offsetHeight,
    };
  };

  const pairs = [
    ['[data-node="l1-a"]', '[data-node="l2-a"]'],
    ['[data-node="l1-b"]', '[data-node="l2-b"]'],
    ['[data-node="l2-a"]', '[data-node="l3-a"]'],
    ['[data-node="l2-a"]', '[data-node="l3-b"]'],
    ['[data-node="l2-b"]', '[data-node="l3-b"]'],
    ['[data-node="l2-b"]', '[data-node="l3-c"]'],
  ];

  const ns = 'http://www.w3.org/2000/svg';
  while (membersConnectorsSvg.firstChild) {
    membersConnectorsSvg.removeChild(membersConnectorsSvg.firstChild);
  }

  const paths = [];
  for (const [fromSel, toSel] of pairs) {
    const a = getNodeAnchor(fromSel, 'bottom');
    const b = getNodeAnchor(toSel, 'top');
    if (!a || !b) continue;
    const midY = (a.y + b.y) * 0.5;
    const d = `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} V ${midY.toFixed(1)} H ${b.x.toFixed(1)} V ${b.y.toFixed(1)}`;

    const path = document.createElementNS(ns, 'path');
    path.setAttribute('class', 'connector-line');
    path.setAttribute('d', d);
    membersConnectorsSvg.appendChild(path);

    const len = path.getTotalLength();
    path.style.strokeDasharray = `${len}`;
    path.style.strokeDashoffset = prefersReducedMotion ? '0' : `${len}`;
    paths.push(path);

    for (const pt of [a, b]) {
      const dot = document.createElementNS(ns, 'circle');
      dot.setAttribute('class', 'connector-node');
      dot.setAttribute('cx', pt.x.toFixed(1));
      dot.setAttribute('cy', pt.y.toFixed(1));
      dot.setAttribute('r', '3');
      membersConnectorsSvg.appendChild(dot);
    }
  }

  if (!prefersReducedMotion) {
    // Force layout once before animating stroke-dashoffset to 0
    void membersConnectorsSvg.getBoundingClientRect();
    requestAnimationFrame(() => {
      for (const path of paths) {
        path.style.strokeDashoffset = '0';
      }
    });
  }
}

function resetMembersParallax() {
  parallaxTargetX = 0;
  parallaxTargetY = 0;
  parallaxCurrentX = 0;
  parallaxCurrentY = 0;
  membersConnectorsSvg.style.transform = 'translate3d(0, 0, 0)';
  for (const level of membersLevels) {
    level.style.transform = 'translate3d(0, 0, 0)';
  }
}

function startMembersSlideOpen() {
  membersOrbitPaused = true;
  earths[4].group.getWorldPosition(membersWorldPos);

  membersShiftStartCam.copy(camera.position);
  membersShiftStartTarget.copy(ctrls.target);

  membersCamForward.subVectors(ctrls.target, camera.position).normalize();
  membersCamRight.crossVectors(membersCamForward, WORLD_UP);
  if (membersCamRight.lengthSq() < 1e-6) {
    membersCamRight.set(1, 0, 0);
  } else {
    membersCamRight.normalize();
  }
  membersCamUp.crossVectors(membersCamRight, membersCamForward).normalize();

  const isMobile = window.innerWidth < 768;
  // Base viewing position pulled slightly back so the side planet frames crisply
  membersShiftEndTarget.copy(membersWorldPos);
  membersShiftEndCam.copy(membersWorldPos).addScaledVector(membersCamForward, -0.35);

  if (isMobile) {
    // Shift camera target DOWN so the planet slides cleanly to the TOP of the screen
    membersShiftEndTarget.addScaledVector(membersCamUp, -0.15);
    membersShiftEndCam.addScaledVector(membersCamUp, -0.15);
  } else {
    // Shift camera target RIGHT so the planet slides cleanly to the LEFT of the screen
    membersShiftEndTarget.addScaledVector(membersCamRight, 0.2);
    membersShiftEndCam.addScaledVector(membersCamRight, 0.2);
  }

  ctrls.enabled = false;
  membersPhase = 'sliding';
  membersPhaseStart = performance.now();
}

function closeMembersSequence(reverseCamera = false) {
  if (membersPhase === 'idle') {
    return;
  }
  membersOverlay.classList.remove('open');
  membersOverlay.setAttribute('aria-hidden', 'true');
  membersOverlay.scrollTop = 0;
  resetMembersParallax();

  if (!reverseCamera || (membersPhase !== 'open' && membersPhase !== 'sliding')) {
    membersOrbitPaused = false;
    membersPhase = 'idle';
    return;
  }

  earths[4].group.getWorldPosition(membersWorldPos);
  membersShiftStartCam.copy(camera.position);
  membersShiftStartTarget.copy(ctrls.target);

  membersCamForward.subVectors(ctrls.target, camera.position).normalize();
  membersShiftEndTarget.copy(membersWorldPos);
  membersShiftEndCam
    .copy(membersWorldPos)
    .addScaledVector(membersCamForward, -(earths[4].group.userData.targetScale * 3));

  ctrls.enabled = false;
  membersPhase = 'closing';
  membersPhaseStart = performance.now();
}

function goToSection(index) {
  if (appState !== 'active' || activeTransition !== null) {
    return;
  }
  const clamped = Math.max(0, Math.min(FOOTER_SECTION_INDEX, index));
  if (clamped === currentSectionIndex && membersPhase === 'idle') {
    return;
  }
  if (membersPhase !== 'idle') {
    closeMembersSequence(false);
  }
  currentSectionIndex = clamped;
  scrollLockedUntil = performance.now() + SECTION_SCROLL_COOLDOWN;
  updateSectionDots(clamped);
  setHeroVisible(clamped === 0);

  if (clamped === FOOTER_SECTION_INDEX) {
    updateActiveButton(null);
    setFooterVisible(true);
    ctrls.enabled = false;
    return;
  }

  setFooterVisible(false);
  focusEarth(earths[clamped]);
}

function stepSection(direction) {
  if (appState !== 'active' || activeTransition !== null) {
    return;
  }
  const now = performance.now();
  if (now < scrollLockedUntil) {
    return;
  }
  goToSection(currentSectionIndex + direction);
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
  const targetDistance = earth === earths[0]
    ? MAIN_CAMERA_POS.length()
    : earth.group.userData.targetScale * 3;
  const desiredOffset = offsetDir.multiplyScalar(targetDistance);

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
  const selectedIndex = earths.findIndex((earth) => earth.earthMesh === hitMesh);
  if (selectedIndex !== -1) {
    goToSection(selectedIndex);
  }
});

for (let i = 0; i < navButtons.length; i += 1) {
  const sectionIndex = i + 1; // 1=Events, 2=Skywatch, 3=Gallery, 4=Members
  navButtons[i].el.addEventListener('click', () => {
    goToSection(sectionIndex);
  });
}

for (let i = 0; i < sectionDotButtons.length; i += 1) {
  sectionDotButtons[i].addEventListener('click', () => {
    goToSection(i);
  });
}

membersBackBtn.addEventListener('click', () => {
  closeMembersSequence(true);
});

window.addEventListener('pointermove', (event) => {
  if (membersPhase !== 'open' || prefersReducedMotion) {
    return;
  }
  const vw = Math.max(1, window.innerWidth);
  const vh = Math.max(1, window.innerHeight);
  parallaxTargetX = ((event.clientX / vw) * 2 - 1) * 14;
  parallaxTargetY = ((event.clientY / vh) * 2 - 1) * 10;
});

membersOverlay.addEventListener(
  'touchstart',
  (event) => {
    if (event.touches.length === 1) {
      membersTouchStartX = event.touches[0].clientX;
      membersTouchStartY = event.touches[0].clientY;
    }
  },
  { passive: true }
);

membersOverlay.addEventListener(
  'touchmove',
  (event) => {
    if (membersPhase !== 'open' || prefersReducedMotion || event.touches.length !== 1) {
      return;
    }
    const dx = event.touches[0].clientX - membersTouchStartX;
    const dy = event.touches[0].clientY - membersTouchStartY;
    parallaxTargetX = Math.max(-14, Math.min(14, dx * 0.12));
    parallaxTargetY = Math.max(-10, Math.min(10, dy * 0.08));
  },
  { passive: true }
);

window.addEventListener('deviceorientation', (event) => {
  if (membersPhase !== 'open' || prefersReducedMotion) {
    return;
  }
  if (event.gamma !== null && event.beta !== null) {
    parallaxTargetX = Math.max(-14, Math.min(14, event.gamma * 0.45));
    parallaxTargetY = Math.max(-10, Math.min(10, (event.beta - 45) * 0.3));
  }
});

window.addEventListener(
  'wheel',
  (event) => {
    if (appState !== 'active') {
      return;
    }
    if (membersPhase === 'open' || membersPhase === 'sliding' || membersPhase === 'closing') {
      return; // allow normal scrolling inside the hierarchy overlay
    }
    event.preventDefault();
    if (Math.abs(event.deltaY) < 12) {
      return;
    }
    stepSection(event.deltaY > 0 ? 1 : -1);
  },
  { passive: false }
);

window.addEventListener('keydown', (event) => {
  if (appState !== 'active') {
    return;
  }
  if (event.key === 'Escape' && membersPhase !== 'idle') {
    event.preventDefault();
    closeMembersSequence(true);
    return;
  }
  if (membersPhase === 'open' || membersPhase === 'sliding' || membersPhase === 'closing') {
    return;
  }
  if (event.key === 'ArrowDown' || event.key === 'PageDown') {
    event.preventDefault();
    stepSection(1);
  } else if (event.key === 'ArrowUp' || event.key === 'PageUp') {
    event.preventDefault();
    stepSection(-1);
  }
});

window.addEventListener(
  'touchstart',
  (event) => {
    if (appState !== 'active' || event.touches.length !== 1) {
      return;
    }
    if (membersPhase !== 'idle') {
      return;
    }
    touchStartX = event.touches[0].clientX;
    touchStartY = event.touches[0].clientY;
    touchStartTime = performance.now();
  },
  { passive: true }
);

window.addEventListener(
  'touchend',
  (event) => {
    if (appState !== 'active' || event.changedTouches.length !== 1) {
      return;
    }
    if (membersPhase !== 'idle') {
      return;
    }
    const dx = event.changedTouches[0].clientX - touchStartX;
    const dy = event.changedTouches[0].clientY - touchStartY;
    const elapsed = performance.now() - touchStartTime;
    if (elapsed < 500 && Math.abs(dy) >= 60 && Math.abs(dy) > Math.abs(dx) * 1.6) {
      stepSection(dy < 0 ? 1 : -1);
    }
  },
  { passive: true }
);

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
let membersOrbitSeconds = 0;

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
      currentSectionIndex = 0;
      orbitSeconds = 0;
      ctrls.enabled = true;
      ctrls.update();
      earthControls.classList.add('visible');
      sectionDotsContainer.classList.add('visible');
      updateSectionDots(0);
      setHeroVisible(true);
    }
  } else {
    orbitSeconds += dt;
    if (!membersOrbitPaused) {
      membersOrbitSeconds += dt;
    }

    // Update first 3 orbiting Earths from orbitSeconds, Members from membersOrbitSeconds
    const eventsAngle = EVENTS_START_ANGLE + orbitSeconds * EVENTS_ORBIT_SPEED;
    earths[1].group.position.set(
      Math.cos(eventsAngle) * EVENTS_ORBIT_RADIUS,
      Math.sin(eventsAngle) * EVENTS_ORBIT_RADIUS,
      0
    );

    const skywatchAngle = SKYWATCH_START_ANGLE + orbitSeconds * SKYWATCH_ORBIT_SPEED;
    earths[2].group.position.set(
      Math.cos(skywatchAngle) * SKYWATCH_ORBIT_RADIUS,
      0,
      Math.sin(skywatchAngle) * SKYWATCH_ORBIT_RADIUS
    );

    const galleryAngle = GALLERY_START_ANGLE + orbitSeconds * GALLERY_ORBIT_SPEED;
    const gx = Math.cos(galleryAngle) * GALLERY_ORBIT_RADIUS;
    const gz = Math.sin(galleryAngle) * GALLERY_ORBIT_RADIUS;
    earths[3].group.position.set(
      gx * Math.cos(GALLERY_ORBIT_TILT),
      gx * Math.sin(GALLERY_ORBIT_TILT),
      gz
    );

    setMembersOrbitPosition(membersOrbitSeconds);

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
        const finishedEarth = activeTransition.earth;
        camera.position.copy(dynamicEndPos);
        ctrls.target.copy(currentTargetPos);
        prevTargetPos.copy(currentTargetPos);
        applyControlsLimits(finishedEarth);
        camera.lookAt(ctrls.target);
        activeTransition = null;
        ctrls.enabled = true;
        ctrls.update();

        if (finishedEarth === earths[MEMBERS_SECTION_INDEX]) {
          membersPhase = 'waiting';
          membersPhaseStart = now;
        }
      }
    } else if (membersPhase === 'waiting') {
      selectedEarth.group.getWorldPosition(currentTargetPos);
      targetDelta.subVectors(currentTargetPos, prevTargetPos);
      camera.position.add(targetDelta);
      ctrls.target.add(targetDelta);
      prevTargetPos.copy(currentTargetPos);
      ctrls.update();

      if (now - membersPhaseStart >= MEMBERS_HOLD_DELAY) {
        startMembersSlideOpen();
      }
    } else if (membersPhase === 'sliding') {
      const progress = Math.min((now - membersPhaseStart) / MEMBERS_SLIDE_DURATION, 1);
      const eased = easeInOutCubic(progress);
      camera.position.lerpVectors(membersShiftStartCam, membersShiftEndCam, eased);
      ctrls.target.lerpVectors(membersShiftStartTarget, membersShiftEndTarget, eased);
      camera.lookAt(ctrls.target);

      if (progress >= 1) {
        camera.position.copy(membersShiftEndCam);
        ctrls.target.copy(membersShiftEndTarget);
        camera.lookAt(ctrls.target);
        membersPhase = 'open';
        membersOverlay.classList.add('open');
        membersOverlay.setAttribute('aria-hidden', 'false');
        buildMembersConnectors();
      }
    } else if (membersPhase === 'open') {
      if (!prefersReducedMotion) {
        const scrollShift = -membersOverlay.scrollTop * 0.04;
        parallaxCurrentX += (parallaxTargetX - parallaxCurrentX) * 0.08;
        parallaxCurrentY += (parallaxTargetY - parallaxCurrentY) * 0.08;
        membersConnectorsSvg.style.transform = `translate3d(${(parallaxCurrentX * 0.35).toFixed(2)}px, ${(parallaxCurrentY * 0.35 + scrollShift * 0.35).toFixed(2)}px, 0)`;
        for (let i = 0; i < membersLevels.length; i += 1) {
          const depth = parseFloat(membersLevels[i].dataset.depth) || 1;
          const tx = (parallaxCurrentX * depth).toFixed(2);
          const ty = (parallaxCurrentY * depth + scrollShift * (depth - 0.6)).toFixed(2);
          membersLevels[i].style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
        }
      }
    } else if (membersPhase === 'closing') {
      const progress = Math.min((now - membersPhaseStart) / MEMBERS_CLOSE_DURATION, 1);
      const eased = easeInOutCubic(progress);
      camera.position.lerpVectors(membersShiftStartCam, membersShiftEndCam, eased);
      ctrls.target.lerpVectors(membersShiftStartTarget, membersShiftEndTarget, eased);
      camera.lookAt(ctrls.target);

      if (progress >= 1) {
        camera.position.copy(membersShiftEndCam);
        ctrls.target.copy(membersShiftEndTarget);
        earths[4].group.getWorldPosition(prevTargetPos);
        applyControlsLimits(earths[4]);
        camera.lookAt(ctrls.target);
        membersOrbitPaused = false;
        membersPhase = 'idle';
        ctrls.enabled = true;
        ctrls.update();
      }
    } else {
      selectedEarth.group.getWorldPosition(currentTargetPos);
      targetDelta.subVectors(currentTargetPos, prevTargetPos);
      camera.position.add(targetDelta);
      ctrls.target.add(targetDelta);
      prevTargetPos.copy(currentTargetPos);
      if (currentSectionIndex !== FOOTER_SECTION_INDEX) {
        ctrls.update();
      }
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
    if (membersPhase === 'open') {
      buildMembersConnectors();
    }
  }
}
window.addEventListener('resize', handleWindowResize, false);
