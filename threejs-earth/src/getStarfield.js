import * as THREE from "three";

export default function getStarfield({ numStars = 500 } = {}) {
  function randomSpherePoint() {
    const radius = Math.random() * 25 + 25;
    const u = Math.random();
    const v = Math.random();
    const theta = 2 * Math.PI * u;
    const phi = Math.acos(2 * v - 1);
    let x = radius * Math.sin(phi) * Math.cos(theta);
    let y = radius * Math.sin(phi) * Math.sin(theta);
    let z = radius * Math.cos(phi);
    const rate = Math.random() * 0.005;
    const prob = Math.random();
    const light = Math.random();
    function update(t) {
      // refine me
      const lightness = prob > 0.9 ? light + Math.sin(t * rate) * 1 : light;
      return lightness;
    }
    return {
      pos: new THREE.Vector3(x, y, z),
      update,
      twinkles: prob > 0.9,
      minDist: radius,
    };
  }
  const verts = [];
  const colors = [];
  const positions = [];
  let col;
  for (let i = 0; i < numStars; i += 1) {
    let p = randomSpherePoint();
    const { pos } = p;
    positions.push(p);
    col = new THREE.Color().setHSL(0.6, 0.2, Math.random());
    verts.push(pos.x, pos.y, pos.z);
    colors.push(col.r, col.g, col.b);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
  const colorAttr = new THREE.Float32BufferAttribute(colors, 3);
  geo.setAttribute("color", colorAttr);
  const mat = new THREE.PointsMaterial({
    size: 0.2,
    vertexColors: true,
    map: new THREE.TextureLoader().load(
      "./textures/stars/circle.png"
    ),
  });

  const points = new THREE.Points(geo, mat);
  const scratchColor = new THREE.Color();
  const twinkleIndices = [];
  for (let i = 0; i < numStars; i += 1) {
    if (positions[i].twinkles) {
      twinkleIndices.push(i);
    }
  }

  function update(t) {
    points.rotation.y -= 0.0002;
    const arr = colorAttr.array;
    for (let k = 0; k < twinkleIndices.length; k += 1) {
      const i = twinkleIndices[k];
      const bright = positions[i].update(t);
      scratchColor.setHSL(0.6, 0.2, bright);
      const offset = i * 3;
      arr[offset] = scratchColor.r;
      arr[offset + 1] = scratchColor.g;
      arr[offset + 2] = scratchColor.b;
    }
    colorAttr.needsUpdate = true;
  }
    


  points.userData = { update };
  return points;
}
