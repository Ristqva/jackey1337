import * as THREE from "three";
import {
  chainmailTexture,
  clothTexture,
  hairTexture,
  leatherTexture,
  metalTexture,
  skinTexture,
  wrapTexture,
} from "./textures";

export function buildHero(): {
  group: THREE.Group;
  weapon: THREE.Object3D;
  rightArm: THREE.Group;
} {
  const group = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({
    map: skinTexture(),
    color: 0xc9a07a,
    roughness: 0.58,
    metalness: 0.02,
  });
  const leather = new THREE.MeshStandardMaterial({
    map: leatherTexture(),
    color: 0x3a241c,
    roughness: 0.7,
    metalness: 0.1,
  });
  const darkLeather = new THREE.MeshStandardMaterial({
    map: leatherTexture(),
    color: 0x1c1410,
    roughness: 0.76,
    metalness: 0.08,
  });
  const metal = new THREE.MeshStandardMaterial({
    map: metalTexture(),
    color: 0xb7aea4,
    roughness: 0.28,
    metalness: 0.82,
  });
  const gold = new THREE.MeshStandardMaterial({
    map: metalTexture(),
    color: 0xf0cc6a,
    roughness: 0.28,
    metalness: 0.88,
    emissive: 0x6a4a12,
    emissiveIntensity: 0.22,
  });
  const mail = new THREE.MeshStandardMaterial({
    map: chainmailTexture(),
    color: 0x6a5840,
    roughness: 0.4,
    metalness: 0.74,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    map: hairTexture(),
    color: 0x1a120e,
    roughness: 0.88,
    metalness: 0.02,
  });
  const wrap = new THREE.MeshStandardMaterial({
    map: wrapTexture(),
    color: 0x5a1c1c,
    roughness: 0.82,
    metalness: 0.04,
  });
  const cloth = new THREE.MeshStandardMaterial({
    map: clothTexture("#2a1c22"),
    roughness: 0.86,
    metalness: 0.03,
  });

  const hips = mesh(new THREE.BoxGeometry(0.4, 0.2, 0.24), darkLeather, 0, 0.94, 0);
  const belt = mesh(new THREE.TorusGeometry(0.22, 0.035, 8, 16), leather, 0, 1.02, 0);
  belt.rotation.x = Math.PI / 2;
  const buckle = mesh(new THREE.BoxGeometry(0.1, 0.08, 0.04), gold, 0, 1.02, 0.2);
  const skirt = mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.42, 10, 1, true), darkLeather, 0, 0.72, 0);
  const tassetL = mesh(new THREE.BoxGeometry(0.16, 0.28, 0.08), metal, -0.16, 0.78, 0.1);
  const tassetR = mesh(new THREE.BoxGeometry(0.16, 0.28, 0.08), metal, 0.16, 0.78, 0.1);

  const torso = mesh(new THREE.BoxGeometry(0.5, 0.6, 0.3), darkLeather, 0, 1.34, 0);
  const chestPlate = mesh(new THREE.BoxGeometry(0.46, 0.42, 0.12), gold, 0, 1.42, 0.16);
  const chestRidge = mesh(new THREE.BoxGeometry(0.1, 0.38, 0.05), metal, 0, 1.42, 0.23);
  const chestSideL = mesh(new THREE.BoxGeometry(0.08, 0.36, 0.22), gold, -0.24, 1.4, 0.02);
  const chestSideR = mesh(new THREE.BoxGeometry(0.08, 0.36, 0.22), gold, 0.24, 1.4, 0.02);
  const strap = mesh(new THREE.BoxGeometry(0.08, 0.7, 0.04), leather, 0.02, 1.36, 0.18);
  strap.rotation.z = -0.55;
  const cowl = mesh(new THREE.TorusGeometry(0.16, 0.07, 8, 14), cloth, 0, 1.64, 0.02);
  cowl.rotation.x = Math.PI / 2;
  const scarf = mesh(new THREE.BoxGeometry(0.22, 0.28, 0.08), cloth, 0.08, 1.48, 0.16);
  scarf.rotation.z = -0.3;

  const neck = mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.12, 10), skin, 0, 1.7, 0);
  const head = mesh(new THREE.SphereGeometry(0.19, 20, 18), skin, 0, 1.9, 0.01);
  head.scale.set(0.92, 1.08, 0.95);
  const brow = mesh(new THREE.BoxGeometry(0.2, 0.035, 0.06), skin, 0, 1.96, 0.15);
  const nose = mesh(new THREE.BoxGeometry(0.045, 0.07, 0.06), skin, 0, 1.88, 0.18);
  const jaw = mesh(new THREE.BoxGeometry(0.14, 0.06, 0.1), skin, 0, 1.78, 0.08);
  const eyeL = mesh(new THREE.SphereGeometry(0.022, 8, 8), darkLeather, -0.055, 1.93, 0.16);
  const eyeR = mesh(new THREE.SphereGeometry(0.022, 8, 8), darkLeather, 0.055, 1.93, 0.16);

  const hairCap = mesh(new THREE.SphereGeometry(0.2, 14, 12), hairMat, 0, 1.97, -0.03);
  hairCap.scale.set(1.0, 0.62, 1.05);
  const hairBack = mesh(new THREE.CapsuleGeometry(0.1, 0.22, 4, 8), hairMat, 0, 1.78, -0.14);
  const circlet = mesh(new THREE.TorusGeometry(0.185, 0.038, 8, 18), gold, 0, 1.98, 0.01);
  circlet.rotation.x = Math.PI / 2;
  const circletGem = mesh(new THREE.BoxGeometry(0.05, 0.05, 0.04), gold, 0, 1.98, 0.18);

  const pauldronL = mesh(new THREE.SphereGeometry(0.17, 12, 10), gold, -0.35, 1.56, 0);
  pauldronL.scale.set(1.2, 0.72, 1.08);
  const pauldronR = mesh(new THREE.SphereGeometry(0.17, 12, 10), gold, 0.35, 1.56, 0);
  pauldronR.scale.set(1.2, 0.72, 1.08);
  const goldL = mesh(new THREE.BoxGeometry(0.16, 0.05, 0.18), gold, -0.35, 1.62, 0.02);
  const goldR = mesh(new THREE.BoxGeometry(0.16, 0.05, 0.18), gold, 0.35, 1.62, 0.02);
  const mailL = mesh(new THREE.SphereGeometry(0.13, 10, 8), mail, -0.3, 1.46, 0.02);
  mailL.scale.set(1.1, 0.7, 1);
  const mailR = mesh(new THREE.SphereGeometry(0.13, 10, 8), mail, 0.3, 1.46, 0.02);
  mailR.scale.set(1.1, 0.7, 1);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.36, 1.48, 0);
  const leftUpper = limb(leather, 0.08, 0.28);
  leftUpper.position.y = -0.2;
  const leftBracer = mesh(new THREE.CylinderGeometry(0.09, 0.095, 0.3, 10), wrap, 0, -0.48, 0);
  const leftHand = mesh(new THREE.SphereGeometry(0.07, 10, 8), skin, 0, -0.66, 0.02);
  leftArm.add(leftUpper, leftBracer, leftHand);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.36, 1.48, 0);
  const rightUpper = limb(leather, 0.082, 0.28);
  rightUpper.position.y = -0.2;
  const rightBracer = mesh(new THREE.CylinderGeometry(0.092, 0.098, 0.32, 10), wrap, 0, -0.48, 0);
  const rightHand = mesh(new THREE.SphereGeometry(0.072, 10, 8), skin, 0, -0.67, 0.02);
  rightArm.add(rightUpper, rightBracer, rightHand);

  const leftLeg = limb(darkLeather, 0.1, 0.5);
  leftLeg.position.set(-0.13, 0.46, 0);
  const rightLeg = limb(darkLeather, 0.1, 0.5);
  rightLeg.position.set(0.13, 0.46, 0);
  const greaveL = mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.36, 10), gold, -0.13, 0.28, 0.01);
  const greaveR = mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.36, 10), gold, 0.13, 0.28, 0.01);
  const goldGreaveL = mesh(new THREE.BoxGeometry(0.08, 0.22, 0.04), gold, -0.13, 0.3, 0.1);
  const goldGreaveR = mesh(new THREE.BoxGeometry(0.08, 0.22, 0.04), gold, 0.13, 0.3, 0.1);
  const bootL = mesh(new THREE.BoxGeometry(0.15, 0.12, 0.28), darkLeather, -0.13, 0.08, 0.04);
  const bootR = mesh(new THREE.BoxGeometry(0.15, 0.12, 0.28), darkLeather, 0.13, 0.08, 0.04);

  const weapon = new THREE.Group();
  const steel = new THREE.MeshBasicMaterial({
    color: 0xe8eef4,
  });
  const blade = mesh(new THREE.BoxGeometry(0.12, 0.042, 1.42), steel, 0, 0, 0.78);
  const tip = mesh(new THREE.ConeGeometry(0.062, 0.26, 8), steel, 0, 0, 1.56);
  tip.rotation.x = Math.PI / 2;
  const fuller = mesh(new THREE.BoxGeometry(0.016, 0.03, 0.9), darkLeather, 0, 0.004, 0.56);
  const guard = mesh(new THREE.BoxGeometry(0.28, 0.04, 0.055), gold, 0, 0, 0.04);
  const grip = mesh(new THREE.CylinderGeometry(0.028, 0.03, 0.26, 8), darkLeather, 0, 0, -0.12);
  grip.rotation.x = Math.PI / 2;
  const pommel = mesh(new THREE.SphereGeometry(0.042, 8, 8), gold, 0, 0, -0.27);
  weapon.add(blade, tip, fuller, guard, grip, pommel);
  weapon.position.set(0.02, -0.7, 0.08);
  weapon.rotation.x = -0.55;
  weapon.rotation.z = 0.35;
  rightArm.add(weapon);
  rightArm.rotation.x = -0.85;
  rightArm.rotation.z = -0.55;
  leftArm.rotation.x = 0.2;
  const backPlate = mesh(new THREE.BoxGeometry(0.42, 0.46, 0.07), gold, 0, 1.4, -0.17);
  const backRidge = mesh(new THREE.BoxGeometry(0.08, 0.4, 0.04), metal, 0, 1.4, -0.21);
  group.add(backPlate, backRidge);

  group.add(
    hips,
    belt,
    buckle,
    skirt,
    tassetL,
    tassetR,
    torso,
    chestPlate,
    chestRidge,
    chestSideL,
    chestSideR,
    strap,
    cowl,
    scarf,
    neck,
    head,
    brow,
    nose,
    jaw,
    eyeL,
    eyeR,
    hairCap,
    hairBack,
    circlet,
    circletGem,
    pauldronL,
    pauldronR,
    goldL,
    goldR,
    mailL,
    mailR,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    greaveL,
    greaveR,
    goldGreaveL,
    goldGreaveR,
    bootL,
    bootR,
  );
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  return { group, weapon, rightArm };
}

function mesh(
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  return m;
}

function limb(mat: THREE.Material, radius: number, length: number): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 4, 8), mat);
  mesh.castShadow = true;
  return mesh;
}

export function buildCreature(kind: "slime" | "runner" | "brute" | "boss"): THREE.Group {
  const g = new THREE.Group();
  if (kind === "boss") {
    const hide = new THREE.MeshStandardMaterial({
      map: clothTexture("#5a4034"),
      roughness: 0.7,
      metalness: 0.08,
      emissive: 0x000000,
    });
    const bone = new THREE.MeshStandardMaterial({ color: 0xd9c7a4, roughness: 0.55 });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.7, 1.15, 6, 12), hide);
    body.position.y = 1.85;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.48, 16, 16), hide);
    head.position.set(0, 2.95, 0.28);
    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.7, 8), bone);
    hornL.position.set(-0.28, 3.35, 0.18);
    hornL.rotation.z = 0.4;
    const hornR = hornL.clone();
    hornR.position.x = 0.28;
    hornR.rotation.z = -0.4;
    const armL = limb(hide, 0.2, 0.9);
    armL.position.set(-0.85, 1.85, 0.1);
    const armR = limb(hide, 0.2, 0.9);
    armR.position.set(0.85, 1.85, 0.1);
    const legL = limb(hide, 0.24, 0.85);
    legL.position.set(-0.32, 0.6, 0);
    const legR = limb(hide, 0.24, 0.85);
    legR.position.set(0.32, 0.6, 0);
    g.add(body, head, hornL, hornR, armL, armR, legL, legR);
  } else if (kind === "brute") {
    const hide = new THREE.MeshStandardMaterial({
      map: clothTexture("#6a5340"),
      roughness: 0.8,
      emissive: 0x000000,
    });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.7, 5, 10), hide);
    body.position.y = 1.15;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), hide);
    head.position.set(0, 1.78, 0.12);
    const armL = limb(hide, 0.14, 0.55);
    armL.position.set(-0.48, 1.15, 0.08);
    const armR = limb(hide, 0.14, 0.55);
    armR.position.set(0.48, 1.15, 0.08);
    const legL = limb(hide, 0.16, 0.55);
    legL.position.set(-0.2, 0.42, 0);
    const legR = limb(hide, 0.16, 0.55);
    legR.position.set(0.2, 0.42, 0);
    g.add(body, head, armL, armR, legL, legR);
  } else if (kind === "runner") {
    const fur = new THREE.MeshStandardMaterial({
      map: clothTexture("#6b3a2a"),
      roughness: 0.85,
      emissive: 0x000000,
    });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.62, 4, 8), fur);
    body.rotation.x = Math.PI / 2;
    body.position.y = 0.52;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), fur);
    head.position.set(0, 0.58, 0.48);
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 8), fur);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 0.54, 0.66);
    for (const [x, z] of [
      [-0.14, 0.22],
      [0.14, 0.22],
      [-0.14, -0.22],
      [0.14, -0.22],
    ] as const) {
      const leg = limb(fur, 0.06, 0.28);
      leg.position.set(x, 0.22, z);
      g.add(leg);
    }
    g.add(body, head, snout);
  } else {
    const hide = new THREE.MeshStandardMaterial({
      map: clothTexture("#4d5a38"),
      roughness: 0.88,
      emissive: 0x000000,
    });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 0.42, 5, 10), hide);
    body.position.y = 0.85;
    body.rotation.x = 0.35;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 12), hide);
    head.position.set(0, 1.22, 0.28);
    const armL = limb(hide, 0.1, 0.42);
    armL.position.set(-0.4, 0.85, 0.12);
    armL.rotation.z = 0.5;
    const armR = limb(hide, 0.1, 0.42);
    armR.position.set(0.4, 0.85, 0.12);
    armR.rotation.z = -0.5;
    const legL = limb(hide, 0.12, 0.38);
    legL.position.set(-0.16, 0.32, 0);
    const legR = limb(hide, 0.12, 0.38);
    legR.position.set(0.16, 0.32, 0);
    g.add(body, head, armL, armR, legL, legR);
  }

  g.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  return g;
}
