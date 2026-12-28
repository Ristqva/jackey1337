import * as THREE from "three";
import type { LocationBuild } from "./types";

type Rng = () => number;

function mulberry32(seed: number): Rng {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function randRange(rng: Rng, min: number, max: number): number {
  return min + rng() * (max - min);
}

function canvasTexture(
  size: number,
  paint: (ctx: CanvasRenderingContext2D, size: number) => void,
  repeatX: number,
  repeatY: number,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("2D canvas context unavailable");
  }
  paint(ctx, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

function paintDirtMoss(ctx: CanvasRenderingContext2D, size: number, rng: Rng): void {
  ctx.fillStyle = "#4a3b28";
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1800; i += 1) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 4 + rng() * 18;
    const moss = rng() > 0.42;
    const shade = moss
      ? `rgba(${48 + rng() * 36}, ${72 + rng() * 40}, ${32 + rng() * 22}, ${0.18 + rng() * 0.28})`
      : `rgba(${62 + rng() * 40}, ${46 + rng() * 24}, ${28 + rng() * 16}, ${0.16 + rng() * 0.3})`;
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.55 + rng() * 0.5), rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 900; i += 1) {
    const x = rng() * size;
    const y = rng() * size;
    ctx.fillStyle = `rgba(${30 + rng() * 40}, ${24 + rng() * 22}, ${14 + rng() * 12}, ${0.2 + rng() * 0.35})`;
    ctx.fillRect(x, y, 1 + rng() * 2, 1 + rng() * 2);
  }

  for (let i = 0; i < 70; i += 1) {
    const x = rng() * size;
    const y = rng() * size;
    ctx.strokeStyle = `rgba(36, 48, 22, ${0.18 + rng() * 0.25})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + randRange(rng, -10, 10), y + randRange(rng, -8, 8), x + randRange(rng, -16, 16), y + randRange(rng, -6, 12));
    ctx.stroke();
  }
}

function paintBark(ctx: CanvasRenderingContext2D, size: number, rng: Rng): void {
  ctx.fillStyle = "#4a3424";
  ctx.fillRect(0, 0, size, size);

  for (let x = 0; x < size; x += 3) {
    const wobble = Math.sin(x * 0.11) * 6 + rng() * 4;
    ctx.fillStyle = `rgba(${42 + rng() * 28}, ${28 + rng() * 16}, ${16 + rng() * 10}, 0.55)`;
    ctx.fillRect(x + wobble * 0.15, 0, 1.4 + rng() * 1.6, size);
  }

  for (let i = 0; i < 220; i += 1) {
    const x = rng() * size;
    const y = rng() * size;
    ctx.strokeStyle = `rgba(${22 + rng() * 18}, ${14 + rng() * 10}, ${8 + rng() * 8}, ${0.35 + rng() * 0.4})`;
    ctx.lineWidth = 0.8 + rng() * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + randRange(rng, -3, 3), y + 10 + rng() * 28);
    ctx.stroke();
  }

  for (let i = 0; i < 40; i += 1) {
    ctx.fillStyle = `rgba(58, 78, 36, ${0.12 + rng() * 0.2})`;
    ctx.beginPath();
    ctx.ellipse(rng() * size, rng() * size, 4 + rng() * 10, 2 + rng() * 5, rng(), 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintFoliage(ctx: CanvasRenderingContext2D, size: number, rng: Rng, hueShift: number): void {
  ctx.fillStyle = `rgb(${34 + hueShift}, ${62 + hueShift}, ${28})`;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1400; i += 1) {
    const x = rng() * size;
    const y = rng() * size;
    const g = 58 + rng() * 70 + hueShift;
    const r = 28 + rng() * 40;
    const b = 18 + rng() * 22;
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${0.35 + rng() * 0.45})`;
    ctx.beginPath();
    ctx.ellipse(x, y, 3 + rng() * 8, 2 + rng() * 5, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 80; i += 1) {
    ctx.fillStyle = `rgba(${90 + rng() * 40}, ${70 + rng() * 30}, ${28 + rng() * 16}, ${0.12 + rng() * 0.18})`;
    ctx.beginPath();
    ctx.arc(rng() * size, rng() * size, 2 + rng() * 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintRock(ctx: CanvasRenderingContext2D, size: number, rng: Rng): void {
  ctx.fillStyle = "#5c584e";
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 700; i += 1) {
    const v = 70 + rng() * 50;
    ctx.fillStyle = `rgba(${v}, ${v - 4}, ${v - 12}, ${0.2 + rng() * 0.35})`;
    ctx.beginPath();
    ctx.ellipse(rng() * size, rng() * size, 3 + rng() * 14, 2 + rng() * 10, rng(), 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 90; i += 1) {
    ctx.strokeStyle = `rgba(40, 38, 34, ${0.2 + rng() * 0.3})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(rng() * size, rng() * size);
    ctx.lineTo(rng() * size, rng() * size);
    ctx.stroke();
  }

  for (let i = 0; i < 50; i += 1) {
    ctx.fillStyle = `rgba(52, 74, 34, ${0.16 + rng() * 0.22})`;
    ctx.beginPath();
    ctx.ellipse(rng() * size, rng() * size, 6 + rng() * 12, 3 + rng() * 7, rng(), 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintWoodEnd(ctx: CanvasRenderingContext2D, size: number, rng: Rng): void {
  const cx = size / 2;
  const cy = size / 2;
  ctx.fillStyle = "#6a4a2c";
  ctx.fillRect(0, 0, size, size);
  for (let r = size * 0.48; r > 4; r -= 3 + rng() * 2) {
    ctx.strokeStyle = `rgba(${90 + rng() * 30}, ${62 + rng() * 20}, ${32 + rng() * 12}, 0.7)`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx + rng() * 1.5, cy + rng() * 1.5, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = "#3d2a18";
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fill();
}

function stdMat(opts: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    roughness: 0.88,
    metalness: 0.04,
    ...opts,
  });
}

function markShadow(mesh: THREE.Mesh, cast: boolean, receive: boolean): void {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
}

function jitterGeometry(geo: THREE.BufferGeometry, amount: number, rng: Rng): void {
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 1) {
    v.fromBufferAttribute(pos, i);
    const n = v.clone().normalize();
    const wobble = 1 + (rng() - 0.5) * amount;
    v.multiplyScalar(wobble);
    v.addScaledVector(n, (rng() - 0.5) * amount * 0.35);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
}

function displaceGround(geo: THREE.BufferGeometry, arena: number, rng: Rng): void {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const r = Math.hypot(x, y);
    const inner = arena * 0.82;
    if (r <= inner) {
      pos.setZ(i, (rng() - 0.5) * 0.03);
    } else {
      const t = Math.min(1, (r - inner) / (arena * 0.55));
      const hills =
        Math.sin(x * 0.21) * 0.22 +
        Math.cos(y * 0.17) * 0.18 +
        Math.sin((x + y) * 0.11) * 0.12;
      pos.setZ(i, hills * t + (rng() - 0.5) * 0.08 * t);
    }
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
}

function makeTrunk(
  height: number,
  radiusTop: number,
  radiusBottom: number,
  bark: THREE.Material,
): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 10, 4),
    bark,
  );
  mesh.position.y = height / 2;
  markShadow(mesh, true, true);
  return mesh;
}

function makeCanopyBlob(
  radius: number,
  foliage: THREE.Material,
  rng: Rng,
  flatten: number,
): THREE.Mesh {
  const geo = new THREE.IcosahedronGeometry(radius, 1);
  jitterGeometry(geo, 0.28, rng);
  const mesh = new THREE.Mesh(geo, foliage);
  mesh.scale.set(1 + rng() * 0.18, flatten, 1 + rng() * 0.18);
  markShadow(mesh, true, true);
  return mesh;
}

function makeDeciduousTree(
  bark: THREE.Material,
  foliage: THREE.Material,
  rng: Rng,
  scale: number,
): THREE.Group {
  const tree = new THREE.Group();
  const height = (4.6 + rng() * 2.8) * scale;
  const trunk = makeTrunk(height, 0.16 * scale, 0.28 * scale, bark);
  tree.add(trunk);

  const blobs = 3 + Math.floor(rng() * 3);
  for (let i = 0; i < blobs; i += 1) {
    const blob = makeCanopyBlob((1.15 + rng() * 0.7) * scale, foliage, rng, 0.72 + rng() * 0.16);
    blob.position.set(
      randRange(rng, -0.55, 0.55) * scale,
      height * (0.72 + rng() * 0.22) + i * 0.18 * scale,
      randRange(rng, -0.55, 0.55) * scale,
    );
    tree.add(blob);
  }

  if (rng() > 0.45) {
    const branch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05 * scale, 0.08 * scale, 1.3 * scale, 6),
      bark,
    );
    branch.position.set(0.35 * scale, height * 0.62, 0.1 * scale);
    branch.rotation.z = -0.9;
    branch.rotation.y = rng() * Math.PI;
    markShadow(branch, true, true);
    tree.add(branch);
  }

  tree.rotation.y = rng() * Math.PI * 2;
  return tree;
}

function makePineTree(
  bark: THREE.Material,
  foliage: THREE.Material,
  rng: Rng,
  scale: number,
): THREE.Group {
  const tree = new THREE.Group();
  const height = (5.4 + rng() * 3.2) * scale;
  tree.add(makeTrunk(height * 0.92, 0.1 * scale, 0.24 * scale, bark));

  const layers = 4 + Math.floor(rng() * 2);
  for (let i = 0; i < layers; i += 1) {
    const t = i / (layers - 1);
    const radius = (1.55 - t * 1.05) * scale;
    const coneH = (1.55 - t * 0.35) * scale;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(radius, coneH, 9), foliage);
    cone.position.y = height * 0.28 + i * 0.85 * scale;
    cone.rotation.y = rng() * Math.PI;
    markShadow(cone, true, true);
    tree.add(cone);
  }

  tree.rotation.y = rng() * Math.PI * 2;
  return tree;
}

function makeRock(rockMat: THREE.Material, rng: Rng, scale: number): THREE.Mesh {
  const geo = new THREE.IcosahedronGeometry(scale, 1);
  jitterGeometry(geo, 0.42, rng);
  const mesh = new THREE.Mesh(geo, rockMat);
  mesh.scale.set(1 + rng() * 0.4, 0.55 + rng() * 0.35, 1 + rng() * 0.35);
  mesh.rotation.set(rng() * 0.4, rng() * Math.PI * 2, rng() * 0.3);
  mesh.position.y = scale * 0.38;
  markShadow(mesh, true, true);
  return mesh;
}

function makeFallenLog(
  bark: THREE.Material,
  endMat: THREE.Material,
  rng: Rng,
  length: number,
  radius: number,
): THREE.Group {
  const log = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.92, radius, length, 10, 1), bark);
  body.rotation.z = Math.PI / 2;
  body.position.y = radius * 0.92;
  markShadow(body, true, true);
  log.add(body);

  const capGeo = new THREE.CircleGeometry(radius * 0.92, 12);
  const capA = new THREE.Mesh(capGeo, endMat);
  capA.position.set(-length / 2, radius * 0.92, 0);
  capA.rotation.y = Math.PI / 2;
  markShadow(capA, true, true);
  const capB = new THREE.Mesh(capGeo.clone(), endMat);
  capB.position.set(length / 2, radius * 0.92, 0);
  capB.rotation.y = -Math.PI / 2;
  markShadow(capB, true, true);
  log.add(capA, capB);

  if (rng() > 0.4) {
    const moss = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.7, 8, 6),
      stdMat({ color: 0x3d5a2a, roughness: 0.95 }),
    );
    moss.scale.set(1.6, 0.35, 0.9);
    moss.position.set(randRange(rng, -length * 0.2, length * 0.2), radius * 1.45, 0);
    markShadow(moss, true, true);
    log.add(moss);
  }

  log.rotation.y = rng() * Math.PI * 2;
  return log;
}

function makeStump(bark: THREE.Material, endMat: THREE.Material, rng: Rng, scale: number): THREE.Group {
  const stump = new THREE.Group();
  const h = 0.45 * scale;
  const r = 0.32 * scale;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.95, r * 1.1, h, 10), bark);
  body.position.y = h / 2;
  markShadow(body, true, true);
  const top = new THREE.Mesh(new THREE.CircleGeometry(r * 0.95, 12), endMat);
  top.rotation.x = -Math.PI / 2;
  top.position.y = h + 0.01;
  markShadow(top, false, true);
  stump.add(body, top);
  stump.rotation.y = rng() * Math.PI;
  return stump;
}

function makeBush(foliage: THREE.Material, rng: Rng, scale: number): THREE.Group {
  const bush = new THREE.Group();
  const count = 2 + Math.floor(rng() * 3);
  for (let i = 0; i < count; i += 1) {
    const blob = makeCanopyBlob((0.38 + rng() * 0.22) * scale, foliage, rng, 0.7);
    blob.position.set(randRange(rng, -0.25, 0.25) * scale, 0.28 * scale, randRange(rng, -0.25, 0.25) * scale);
    bush.add(blob);
  }
  return bush;
}

function placeOnRing(
  rng: Rng,
  minR: number,
  maxR: number,
  avoidCenter: number,
): { x: number; z: number } {
  for (let i = 0; i < 12; i += 1) {
    const a = rng() * Math.PI * 2;
    const r = randRange(rng, minR, maxR);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (Math.hypot(x, z) >= avoidCenter) {
      return { x, z };
    }
  }
  const a = rng() * Math.PI * 2;
  return { x: Math.cos(a) * maxR, z: Math.sin(a) * maxR };
}

function buildForest(arena: number): THREE.Group {
  const root = new THREE.Group();
  root.name = "forest-location";
  const rng = mulberry32(0xf0e57 ^ Math.round(arena * 100));

  const dirtTex = canvasTexture(512, (ctx, size) => paintDirtMoss(ctx, size, mulberry32(11)), 10, 10);
  const barkTex = canvasTexture(256, (ctx, size) => paintBark(ctx, size, mulberry32(23)), 1.4, 3.2);
  const leafTexA = canvasTexture(256, (ctx, size) => paintFoliage(ctx, size, mulberry32(41), 0), 2, 2);
  const leafTexB = canvasTexture(256, (ctx, size) => paintFoliage(ctx, size, mulberry32(57), 8), 2, 2);
  const pineTex = canvasTexture(256, (ctx, size) => paintFoliage(ctx, size, mulberry32(73), -6), 2.4, 2.4);
  const rockTex = canvasTexture(256, (ctx, size) => paintRock(ctx, size, mulberry32(89)), 1.6, 1.6);
  const endTex = canvasTexture(128, (ctx, size) => paintWoodEnd(ctx, size, mulberry32(97)), 1, 1);

  const groundMat = stdMat({
    map: dirtTex,
    color: 0xc4b08a,
    roughness: 0.96,
    metalness: 0.02,
  });
  const barkMat = stdMat({ map: barkTex, color: 0x8a6a48, roughness: 0.92 });
  const foliageA = stdMat({ map: leafTexA, color: 0x6f8a4a, roughness: 0.86 });
  const foliageB = stdMat({ map: leafTexB, color: 0x5d7a3c, roughness: 0.88 });
  const pineMat = stdMat({ map: pineTex, color: 0x3f5c32, roughness: 0.9 });
  const rockMat = stdMat({ map: rockTex, color: 0x8a8478, roughness: 0.94, metalness: 0.06 });
  const endMat = stdMat({ map: endTex, color: 0xb08958, roughness: 0.84 });
  const mossPatchMat = stdMat({ color: 0x3f5a2c, roughness: 0.97 });

  const groundRadius = arena * 2.15;
  const groundGeo = new THREE.CircleGeometry(groundRadius, 96);
  displaceGround(groundGeo, arena, rng);
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.castShadow = false;
  root.add(ground);

  const rim = new THREE.Mesh(
    new THREE.RingGeometry(arena * 0.98, arena * 1.08, 80),
    stdMat({ color: 0x3a3224, roughness: 1, metalness: 0 }),
  );
  rim.rotation.x = -Math.PI / 2;
  rim.position.y = 0.015;
  rim.receiveShadow = true;
  root.add(rim);

  for (let i = 0; i < 18; i += 1) {
    const patch = new THREE.Mesh(
      new THREE.CircleGeometry(0.7 + rng() * 1.6, 10),
      mossPatchMat,
    );
    const spot = placeOnRing(rng, arena * 0.2, arena * 0.92, 0);
    patch.rotation.x = -Math.PI / 2;
    patch.position.set(spot.x, 0.02, spot.z);
    patch.receiveShadow = true;
    root.add(patch);
  }

  const treeCount = 28;
  for (let i = 0; i < treeCount; i += 1) {
    const ring = i < 28 ? 0 : 1;
    const minR = ring === 0 ? arena + 1.6 : arena + 6.5;
    const maxR = ring === 0 ? arena + 6.2 : arena + 14.5;
    const pos = placeOnRing(rng, minR, maxR, arena + 1.2);
    const scale = ring === 0 ? 0.92 + rng() * 0.28 : 1.05 + rng() * 0.4;
    const pine = rng() > 0.48;
    const tree = pine
      ? makePineTree(barkMat, pineMat, rng, scale)
      : makeDeciduousTree(barkMat, rng() > 0.5 ? foliageA : foliageB, rng, scale);
    tree.position.set(pos.x, 0, pos.z);
    root.add(tree);
  }

  for (let i = 0; i < 16; i += 1) {
    const pos = placeOnRing(rng, arena + 0.6, arena + 3.4, arena + 0.4);
    const bush = makeBush(rng() > 0.5 ? foliageA : foliageB, rng, 0.9 + rng() * 0.5);
    bush.position.set(pos.x, 0, pos.z);
    root.add(bush);
  }

  for (let i = 0; i < 14; i += 1) {
    const pos = placeOnRing(rng, arena + 1.1, arena + 9, arena + 0.8);
    const rock = makeRock(rockMat, rng, 0.45 + rng() * 0.85);
    rock.position.x = pos.x;
    rock.position.z = pos.z;
    root.add(rock);
  }

  for (let i = 0; i < 8; i += 1) {
    const pos = placeOnRing(rng, arena + 1.4, arena + 8, arena + 1);
    const log = makeFallenLog(barkMat, endMat, rng, 2.2 + rng() * 2.4, 0.22 + rng() * 0.12);
    log.position.set(pos.x, 0, pos.z);
    root.add(log);
  }

  const coverRocks: Array<[number, number, number]> = [
    [0.58, 0.42, 0.72],
    [-0.62, 0.38, 0.64],
    [0.36, -0.64, 0.58],
    [-0.48, -0.55, 0.7],
  ];
  for (const [nx, nz, scale] of coverRocks) {
    const rock = makeRock(rockMat, rng, scale);
    rock.position.x = nx * arena;
    rock.position.z = nz * arena;
    rock.userData.block = scale * 0.95;
    root.add(rock);
  }

  const coverLogs: Array<[number, number, number]> = [
    [0.5, -0.28, 0.7],
    [-0.34, 0.58, -0.4],
  ];
  for (const [nx, nz, yaw] of coverLogs) {
    const log = makeFallenLog(barkMat, endMat, rng, 2.6, 0.26);
    log.position.set(nx * arena, 0, nz * arena);
    log.rotation.y = yaw;
    log.userData.block = 1.15;
    root.add(log);
  }

  const stumps: Array<[number, number]> = [
    [0.22, 0.68],
    [-0.7, -0.18],
  ];
  for (const [nx, nz] of stumps) {
    const stump = makeStump(barkMat, endMat, rng, 1 + rng() * 0.3);
    stump.position.set(nx * arena, 0, nz * arena);
    stump.userData.block = 0.55;
    root.add(stump);
  }

  for (let i = 0; i < 10; i += 1) {
    const pos = placeOnRing(rng, arena * 0.42, arena * 0.78, arena * 0.4);
    if (rng() > 0.45) {
      const rock = makeRock(rockMat, rng, 0.28 + rng() * 0.22);
      rock.position.x = pos.x;
      rock.position.z = pos.z;
      rock.userData.block = 0.42;
      root.add(rock);
    } else {
      const bush = makeBush(foliageB, rng, 0.7 + rng() * 0.25);
      bush.position.set(pos.x, 0, pos.z);
      root.add(bush);
    }
  }

  return root;
}

export const forestLocation: LocationBuild = {
  id: "forest",
  name: "Туманная поляна",
  sky: 0x8a9780,
  fog: 0x7d8a74,
  fogNear: 28,
  fogFar: 82,
  hemiSky: 0xc5d2b4,
  hemiGround: 0x3c3426,
  sun: 0xffe0b4,
  build: buildForest,
};
