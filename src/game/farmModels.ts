import * as THREE from 'three';
import { CropId } from './types';

export interface BarnRig {
  group: THREE.Group;
  windowMaterials: THREE.MeshStandardMaterial[];
  siloGroup: THREE.Group;
  lanternLight: THREE.PointLight;
  setLevelVisuals: (level: number) => void;
}

export interface WindmillRig {
  group: THREE.Group;
  sailsPivot: THREE.Group;
}

export interface CropRig {
  group: THREE.Group;
  updateGrowth: (progress: number, time: number, phaseOffset: number, watered: boolean) => void;
  dispose: () => void;
}

export interface AnimalRig {
  group: THREE.Group;
  body: THREE.Group;
  legs: THREE.Mesh[];
  head?: THREE.Group;
}

/**
 * Classic composite Red Barn with gambrel roof, white X-cross doors,
 * cupola, flanking steel grain silo, and warm glowing night windows.
 */
export function createBarnComplex(
  barnWoodTex: THREE.Texture,
  shadowTex: THREE.Texture
): BarnRig {
  const group = new THREE.Group();

  const redWoodMat = new THREE.MeshStandardMaterial({
    map: barnWoodTex,
    roughness: 0.78,
    metalness: 0.04,
  });
  const whiteTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf5f5f0,
    roughness: 0.62,
    metalness: 0.04,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x3b3f4a,
    roughness: 0.66,
    metalness: 0.28,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x7a7870,
    roughness: 0.92,
  });
  const siloMetalMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.86,
    roughness: 0.26,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.75,
    roughness: 0.38,
  });
  const winMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    emissive: new THREE.Color(0xffb85c),
    emissiveIntensity: 0.0,
    roughness: 0.2,
    metalness: 0.1,
  });
  const windowMaterials = [winMat];

  // Soft foundation contact shadow
  const shGeo = new THREE.PlaneGeometry(14.5, 11.5);
  shGeo.rotateX(-Math.PI / 2);
  const sh = new THREE.Mesh(
    shGeo,
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.52,
    })
  );
  sh.position.set(0.6, 0.03, 0);
  group.add(sh);

  // Stone foundation
  const foundation = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.6, 7.6), stoneMat);
  foundation.position.set(0, 0.3, 0);
  foundation.receiveShadow = true;
  foundation.castShadow = true;
  group.add(foundation);

  // Gambrel barn cross-section extruded along Z
  const barnShape = new THREE.Shape();
  barnShape.moveTo(-4.5, 0);
  barnShape.lineTo(4.5, 0);
  barnShape.lineTo(4.5, 3.8);
  barnShape.lineTo(2.9, 6.2);
  barnShape.lineTo(0, 7.45);
  barnShape.lineTo(-2.9, 6.2);
  barnShape.lineTo(-4.5, 3.8);
  barnShape.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(barnShape, {
    depth: 7.0,
    bevelEnabled: false,
  });
  bodyGeo.translate(0, 0, -3.5);
  const bodyMesh = new THREE.Mesh(bodyGeo, redWoodMat);
  bodyMesh.position.y = 0.6;
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  group.add(bodyMesh);

  // Gambrel roof overhang slabs
  const roofPanels: Array<{ x: number; y: number; w: number; rz: number }> = [
    { x: -3.88, y: 5.7, w: 3.15, rz: 0.98 },
    { x: 3.88, y: 5.7, w: 3.15, rz: -0.98 },
    { x: -1.52, y: 7.48, w: 3.35, rz: 0.41 },
    { x: 1.52, y: 7.48, w: 3.35, rz: -0.41 },
  ];
  for (const p of roofPanels) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(p.w, 0.24, 7.9), roofMat);
    slab.position.set(p.x, p.y, 0);
    slab.rotation.z = p.rz;
    slab.castShadow = true;
    slab.receiveShadow = true;
    group.add(slab);
  }

  // White corner trims
  for (const sx of [-4.52, 4.52]) {
    for (const sz of [-3.52, 3.52]) {
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.9, 0.24), whiteTrimMat);
      trim.position.set(sx, 2.55, sz);
      group.add(trim);
    }
  }

  // Front double barn doors with X cross-bracing
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(3.45, 3.25, 0.22), whiteTrimMat);
  doorFrame.position.set(0, 2.2, 3.56);
  group.add(doorFrame);

  for (const side of [-0.82, 0.82]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.48, 2.95, 0.14), redWoodMat);
    panel.position.set(side, 2.15, 3.63);
    group.add(panel);

    const bar1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.15, 0.12), whiteTrimMat);
    bar1.position.set(side, 2.15, 3.68);
    bar1.rotation.z = 0.46;
    const bar2 = bar1.clone();
    bar2.rotation.z = -0.46;
    group.add(bar1, bar2);
  }

  // Loft window + glowing side windows
  const loftFrame = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.5, 0.22), whiteTrimMat);
  loftFrame.position.set(0, 5.25, 3.56);
  const loftGlass = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.12, 0.16), winMat);
  loftGlass.position.set(0, 5.25, 3.61);
  group.add(loftFrame, loftGlass);

  for (const sx of [-2.85, 2.85]) {
    const wf = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.15, 0.2), whiteTrimMat);
    wf.position.set(sx, 2.75, 3.54);
    const wg = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.84, 0.16), winMat);
    wg.position.set(sx, 2.75, 3.58);
    group.add(wf, wg);
  }

  // Warm porch lantern right above the barn door
  const lanternBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.48, 0.42),
    winMat
  );
  lanternBody.position.set(0, 4.15, 3.85);
  group.add(lanternBody);

  const lanternLight = new THREE.PointLight(0xffb55a, 0, 18, 1.6);
  lanternLight.position.set(0, 4.0, 4.6);
  group.add(lanternLight);

  // Roof Cupola
  const cupolaBase = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.4, 1.75), redWoodMat);
  cupolaBase.position.set(0, 8.45, 0);
  cupolaBase.castShadow = true;
  const cupolaRoof = new THREE.Mesh(new THREE.ConeGeometry(1.55, 1.25, 4), roofMat);
  cupolaRoof.position.set(0, 9.75, 0);
  cupolaRoof.rotation.y = Math.PI / 4;
  cupolaRoof.castShadow = true;
  group.add(cupolaBase, cupolaRoof);

  // Flanking Steel Grain Silo
  const siloGroup = new THREE.Group();
  siloGroup.position.set(6.4, 0, -1.0);

  const siloBase = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.25, 0.65, 20), stoneMat);
  siloBase.position.y = 0.32;
  const siloDrum = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.05, 9.2, 24), siloMetalMat);
  siloDrum.position.y = 5.2;
  siloDrum.castShadow = true;
  siloDrum.receiveShadow = true;
  const siloDome = new THREE.Mesh(
    new THREE.SphereGeometry(2.08, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    siloMetalMat
  );
  siloDome.position.y = 9.8;
  siloDome.castShadow = true;
  siloGroup.add(siloBase, siloDrum, siloDome);

  // Silo reinforcing hoops
  for (let i = 0; i < 4; i++) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(2.08, 0.06, 8, 24), darkMetalMat);
    hoop.rotation.x = Math.PI / 2;
    hoop.position.y = 2.0 + i * 2.2;
    siloGroup.add(hoop);
  }
  group.add(siloGroup);

  // Golden star/banner plaque that appears as barn upgrades!
  const badgeGeo = new THREE.OctahedronGeometry(0.45, 0);
  const badgeMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.9,
    roughness: 0.18,
  });
  const badges: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(badgeGeo, badgeMat);
    b.position.set((i - 1) * 1.15, 6.75, 3.65);
    b.visible = false;
    group.add(b);
    badges.push(b);
  }

  const setLevelVisuals = (level: number) => {
    siloGroup.scale.set(1, 0.92 + level * 0.09, 1);
    badges.forEach((b, idx) => {
      b.visible = idx < level - 1;
    });
  };

  return { group, windowMaterials, siloGroup, lanternLight, setLevelVisuals };
}

/**
 * Classic rotating wooden windmill overlooking the pasture.
 */
export function createWindmill(timberTex: THREE.Texture, shadowTex: THREE.Texture): WindmillRig {
  const group = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8a877d, roughness: 0.9 });
  const woodMat = new THREE.MeshStandardMaterial({ map: timberTex, roughness: 0.78 });
  const sailMat = new THREE.MeshStandardMaterial({
    color: 0xf5f0e1,
    roughness: 0.85,
    side: THREE.DoubleSide,
  });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x3f434f, roughness: 0.65, metalness: 0.25 });

  const shGeo = new THREE.PlaneGeometry(7, 7);
  shGeo.rotateX(-Math.PI / 2);
  const sh = new THREE.Mesh(
    shGeo,
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.45 })
  );
  sh.position.y = 0.03;
  group.add(sh);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.2, 2.4, 8), stoneMat);
  base.position.y = 1.2;
  base.castShadow = true;
  base.receiveShadow = true;
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.7, 6.8, 8), woodMat);
  tower.position.y = 5.8;
  tower.castShadow = true;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(1.45, 2.0, 8), capMat);
  cap.position.y = 10.1;
  cap.castShadow = true;
  group.add(base, tower, cap);

  const sailsPivot = new THREE.Group();
  sailsPivot.position.set(0, 8.6, 1.28);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.6, 12), capMat);
  hub.rotation.x = Math.PI / 2;
  sailsPivot.add(hub);

  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI) / 2;

    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.4, 0.14), woodMat);
    beam.position.y = 2.2;
    beam.castShadow = true;

    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 3.35), sailMat);
    cloth.position.set(0.54, 2.45, 0.08);
    cloth.rotation.y = 0.12;
    cloth.castShadow = true;

    arm.add(beam, cloth);
    sailsPivot.add(arm);
  }
  group.add(sailsPivot);

  return { group, sailsPivot };
}

/**
 * Vintage red farm tractor parked beside the courtyard.
 */
export function createTractor(shadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  const redMat = new THREE.MeshPhysicalMaterial({
    color: 0xc92a2a,
    metalness: 0.45,
    roughness: 0.28,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1f242c, roughness: 0.72, metalness: 0.3 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.4 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x181a1d, roughness: 0.9 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x9ec5fe,
    transparent: true,
    opacity: 0.55,
    roughness: 0.08,
  });

  const shGeo = new THREE.PlaneGeometry(3.4, 4.8);
  shGeo.rotateX(-Math.PI / 2);
  const sh = new THREE.Mesh(
    shGeo,
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.52 })
  );
  sh.position.y = 0.04;
  g.add(sh);

  // Chassis & Engine hood
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.45, 3.0), darkMat);
  chassis.position.set(0, 0.72, 0);
  chassis.castShadow = true;
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.9, 1.9), redMat);
  hood.position.set(0, 1.32, 0.55);
  hood.castShadow = true;
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.05, 10), darkMat);
  exhaust.position.set(0.36, 2.08, 1.05);
  exhaust.castShadow = true;

  // Cab roof + pillars + glass
  const cabBase = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.42, 1.25), redMat);
  cabBase.position.set(0, 1.18, -0.82);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.02, 1.06), glassMat);
  glass.position.set(0, 1.88, -0.82);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.16, 1.4), redMat);
  roof.position.set(0, 2.46, -0.82);
  roof.castShadow = true;

  // Big rear wheels + smaller front wheels
  const rearTireGeo = new THREE.CylinderGeometry(0.78, 0.78, 0.46, 16);
  rearTireGeo.rotateZ(Math.PI / 2);
  const rearRimGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.49, 12);
  rearRimGeo.rotateZ(Math.PI / 2);

  for (const sx of [-0.95, 0.95]) {
    const t = new THREE.Mesh(rearTireGeo, tireMat);
    t.position.set(sx, 0.78, -0.8);
    t.castShadow = true;
    const r = new THREE.Mesh(rearRimGeo, rimMat);
    t.add(r);
    g.add(t);
  }

  const frontTireGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.3, 14);
  frontTireGeo.rotateZ(Math.PI / 2);
  const frontRimGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.33, 10);
  frontRimGeo.rotateZ(Math.PI / 2);

  for (const sx of [-0.78, 0.78]) {
    const t = new THREE.Mesh(frontTireGeo, tireMat);
    t.position.set(sx, 0.46, 1.15);
    t.castShadow = true;
    const r = new THREE.Mesh(frontRimGeo, rimMat);
    t.add(r);
    g.add(t);
  }

  g.add(chassis, hood, exhaust, cabBase, glass, roof);
  return g;
}

/**
 * Stone water well with wooden roof and hanging bucket.
 */
export function createWaterWell(timberTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8d8b82, roughness: 0.9 });
  const woodMat = new THREE.MeshStandardMaterial({ map: timberTex, roughness: 0.78 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x7a342a, roughness: 0.72 });
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e6091,
    roughness: 0.1,
    metalness: 0.2,
    clearcoat: 1,
  });

  const wall = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.22, 1.1, 14), stoneMat);
  wall.position.y = 0.55;
  wall.castShadow = true;
  wall.receiveShadow = true;

  const water = new THREE.Mesh(new THREE.CircleGeometry(0.95, 14), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.95;

  const postGeo = new THREE.BoxGeometry(0.18, 2.2, 0.18);
  const pL = new THREE.Mesh(postGeo, woodMat);
  pL.position.set(-0.98, 1.85, 0);
  pL.castShadow = true;
  const pR = pL.clone();
  pR.position.x = 0.98;

  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.78, 1.15, 4), roofMat);
  roof.position.y = 3.35;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;

  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.32, 10), woodMat);
  bucket.position.set(0, 1.85, 0);

  g.add(wall, water, pL, pR, roof, bucket);
  return g;
}

/**
 * Small wooden chicken coop near the fenced poultry yard.
 */
export function createChickenCoop(timberTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ map: timberTex, roughness: 0.8 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x9b3025, roughness: 0.7 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1c1410, roughness: 0.95 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(3.1, 1.9, 2.2), woodMat);
  body.position.y = 1.15;
  body.castShadow = true;
  body.receiveShadow = true;

  const roofL = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.16, 1.75), roofMat);
  roofL.position.set(0, 2.42, -0.62);
  roofL.rotation.x = -0.52;
  roofL.castShadow = true;
  const roofR = roofL.clone();
  roofR.position.z = 0.62;
  roofR.rotation.x = 0.52;

  const door = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.95, 0.12), darkMat);
  door.position.set(0, 0.68, 1.1);

  const ramp = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.1, 1.1), woodMat);
  ramp.position.set(0, 0.16, 1.55);
  ramp.rotation.x = 0.32;

  g.add(body, roofL, roofR, door, ramp);
  return g;
}

/**
 * Composite 3D Chicken with waddling animation support.
 */
export function createChicken(): AnimalRig {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const featherMat = new THREE.MeshStandardMaterial({ color: 0xf8f8f2, roughness: 0.86 });
  const combMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.5 });

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), featherMat);
  torso.scale.set(0.92, 0.9, 1.25);
  torso.position.y = 0.42;
  torso.castShadow = true;

  const head = new THREE.Group();
  head.position.set(0, 0.66, 0.28);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), featherMat);
  skull.castShadow = true;
  const comb = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.22), combMat);
  comb.position.set(0, 0.18, 0.02);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 6), beakMat);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, -0.02, 0.24);
  head.add(skull, comb, beak);

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.32, 6), featherMat);
  tail.position.set(0, 0.58, -0.36);
  tail.rotation.x = -0.7;

  body.add(torso, head, tail);

  const legGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.22, 6);
  const legL = new THREE.Mesh(legGeo, beakMat);
  legL.position.set(-0.11, 0.11, 0);
  const legR = legL.clone();
  legR.position.x = 0.11;
  group.add(legL, legR);

  return { group, body, head, legs: [legL, legR] };
}

/**
 * Composite 3D woolly Sheep grazing peacefully in the meadow.
 */
export function createSheep(): AnimalRig {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const woolMat = new THREE.MeshStandardMaterial({ color: 0xf4f3eb, roughness: 0.95 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x2d2a2e, roughness: 0.78 });

  const puffPositions: Array<[number, number, number, number]> = [
    [0, 0.88, 0, 0.56],
    [-0.28, 0.9, 0.24, 0.42],
    [0.28, 0.9, 0.24, 0.42],
    [-0.26, 0.88, -0.28, 0.42],
    [0.26, 0.88, -0.28, 0.42],
    [0, 1.02, -0.05, 0.46],
  ];
  for (const [x, y, z, r] of puffPositions) {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), woolMat);
    puff.position.set(x, y, z);
    puff.castShadow = true;
    body.add(puff);
  }

  const head = new THREE.Group();
  head.position.set(0, 0.98, 0.62);
  const face = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.5), skinMat);
  face.castShadow = true;
  const earGeo = new THREE.BoxGeometry(0.18, 0.08, 0.12);
  const earL = new THREE.Mesh(earGeo, skinMat);
  earL.position.set(-0.28, 0.08, -0.06);
  earL.rotation.z = 0.25;
  const earR = earL.clone();
  earR.position.x = 0.28;
  earR.rotation.z = -0.25;
  head.add(face, earL, earR);
  body.add(head);

  const legGeo = new THREE.CylinderGeometry(0.08, 0.07, 0.62, 7);
  const legs: THREE.Mesh[] = [];
  for (const [lx, lz] of [
    [-0.28, 0.34],
    [0.28, 0.34],
    [-0.28, -0.34],
    [0.28, -0.34],
  ]) {
    const leg = new THREE.Mesh(legGeo, skinMat);
    leg.position.set(lx, 0.31, lz);
    leg.castShadow = true;
    group.add(leg);
    legs.push(leg);
  }

  return { group, body, head, legs };
}

/**
 * Multi-part procedural crop cluster that smoothly animates from sprout to ripe harvest!
 */
export function createCropMesh(cropId: CropId): CropRig {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  const stemMat = track(new THREE.MeshStandardMaterial({ color: 0x3b8c2a, roughness: 0.8 }));
  const leafMat = track(new THREE.MeshStandardMaterial({ color: 0x4ca634, roughness: 0.78 }));
  const ripeFruits: THREE.Mesh[] = [];

  if (cropId === 'trigo') {
    const headMat = track(new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.72 }));
    const stalkGeo = track(new THREE.CylinderGeometry(0.032, 0.04, 1.05, 5));
    const headGeo = track(new THREE.CapsuleGeometry(0.07, 0.28, 4, 6));

    for (let i = 0; i < 9; i++) {
      const gx = ((i % 3) - 1) * 0.52 + (Math.random() - 0.5) * 0.16;
      const gz = (Math.floor(i / 3) - 1) * 0.52 + (Math.random() - 0.5) * 0.16;
      const stalk = new THREE.Mesh(stalkGeo, stemMat);
      stalk.position.set(gx, 0.52, gz);
      stalk.castShadow = true;
      const head = new THREE.Mesh(headGeo, headMat);
      head.position.set(0, 0.56, 0);
      stalk.add(head);
      group.add(stalk);
      ripeFruits.push(head);
    }
  } else if (cropId === 'cenoura') {
    const rootMat = track(new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.68 }));
    const rootGeo = track(new THREE.ConeGeometry(0.18, 0.34, 8));
    rootGeo.rotateX(Math.PI);
    const frondGeo = track(new THREE.ConeGeometry(0.14, 0.55, 5));

    for (let i = 0; i < 4; i++) {
      const cx = (i % 2 === 0 ? -1 : 1) * 0.48;
      const cz = (i < 2 ? -1 : 1) * 0.48;
      const root = new THREE.Mesh(rootGeo, rootMat);
      root.position.set(cx, 0.11, cz);
      const f1 = new THREE.Mesh(frondGeo, leafMat);
      f1.position.set(cx, 0.42, cz);
      f1.castShadow = true;
      const f2 = new THREE.Mesh(frondGeo, stemMat);
      f2.position.set(cx + 0.08, 0.38, cz - 0.05);
      f2.rotation.z = -0.35;
      group.add(root, f1, f2);
      ripeFruits.push(root);
    }
  } else if (cropId === 'tomate') {
    const stakeMat = track(new THREE.MeshStandardMaterial({ color: 0x7c5332, roughness: 0.9 }));
    const fruitMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0xdc2626,
        roughness: 0.28,
        clearcoat: 0.8,
        clearcoatRoughness: 0.15,
      })
    );
    const stakeGeo = track(new THREE.CylinderGeometry(0.04, 0.045, 1.15, 6));
    const bushGeo = track(new THREE.DodecahedronGeometry(0.32, 0));
    const tomatoGeo = track(new THREE.SphereGeometry(0.12, 10, 10));

    for (let i = 0; i < 4; i++) {
      const tx = (i % 2 === 0 ? -1 : 1) * 0.5;
      const tz = (i < 2 ? -1 : 1) * 0.5;
      const stake = new THREE.Mesh(stakeGeo, stakeMat);
      stake.position.set(tx, 0.56, tz);
      stake.castShadow = true;
      const bush = new THREE.Mesh(bushGeo, leafMat);
      bush.position.set(tx, 0.55, tz);
      bush.castShadow = true;
      group.add(stake, bush);

      for (let k = 0; k < 3; k++) {
        const ang = (k / 3) * Math.PI * 2 + i;
        const tom = new THREE.Mesh(tomatoGeo, fruitMat);
        tom.position.set(tx + Math.cos(ang) * 0.24, 0.52 + (k % 2) * 0.18, tz + Math.sin(ang) * 0.24);
        group.add(tom);
        ripeFruits.push(tom);
      }
    }
  } else if (cropId === 'milho') {
    const cobMat = track(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55 }));
    const stalkGeo = track(new THREE.CylinderGeometry(0.06, 0.08, 1.75, 7));
    const leafGeo = track(new THREE.BoxGeometry(0.55, 0.06, 0.14));
    const cobGeo = track(new THREE.CapsuleGeometry(0.09, 0.24, 4, 6));

    for (let i = 0; i < 4; i++) {
      const mx = (i % 2 === 0 ? -1 : 1) * 0.48;
      const mz = (i < 2 ? -1 : 1) * 0.48;
      const stalk = new THREE.Mesh(stalkGeo, stemMat);
      stalk.position.set(mx, 0.86, mz);
      stalk.castShadow = true;

      for (let l = 0; l < 2; l++) {
        const leaf = new THREE.Mesh(leafGeo, leafMat);
        leaf.position.set(l === 0 ? 0.25 : -0.25, 0.1 + l * 0.25, 0);
        leaf.rotation.z = l === 0 ? -0.32 : 0.32;
        stalk.add(leaf);
      }

      const cob = new THREE.Mesh(cobGeo, cobMat);
      cob.position.set(0.14, 0.12, 0.08);
      cob.rotation.z = -0.38;
      stalk.add(cob);

      group.add(stalk);
      ripeFruits.push(cob);
    }
  } else {
    // Abóbora
    const pumpkinMat = track(new THREE.MeshStandardMaterial({ color: 0xd95f02, roughness: 0.52 }));
    const gourdGeo = track(new THREE.SphereGeometry(0.42, 12, 10));
    const stemGeo = track(new THREE.CylinderGeometry(0.05, 0.07, 0.26, 6));
    const vineGeo = track(new THREE.TorusGeometry(0.62, 0.045, 6, 16));
    vineGeo.rotateX(Math.PI / 2);

    const vine = new THREE.Mesh(vineGeo, leafMat);
    vine.position.y = 0.05;
    group.add(vine);

    for (let i = 0; i < 2; i++) {
      const px = i === 0 ? -0.38 : 0.38;
      const pz = i === 0 ? -0.18 : 0.22;
      const gourd = new THREE.Mesh(gourdGeo, pumpkinMat);
      gourd.scale.set(1.08, 0.72, 1.08);
      gourd.position.set(px, 0.28, pz);
      gourd.castShadow = true;

      const capStem = new THREE.Mesh(stemGeo, stemMat);
      capStem.position.set(0, 0.42, 0);
      capStem.rotation.z = 0.18;
      gourd.add(capStem);

      group.add(gourd);
      ripeFruits.push(gourd);
    }
  }

  // Subtle ready-to-harvest golden halo ring floating gently when progress === 1
  const readyRingGeo = track(new THREE.RingGeometry(0.75, 0.92, 20));
  readyRingGeo.rotateX(-Math.PI / 2);
  const readyRingMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const readyRing = new THREE.Mesh(readyRingGeo, readyRingMat);
  readyRing.position.y = 0.08;
  group.add(readyRing);

  const updateGrowth = (progress: number, time: number, phaseOffset: number) => {
    const p = Math.max(0.05, Math.min(1, progress));
    const scale = 0.22 + p * 0.88;
    const isReady = progress >= 1;

    group.scale.set(
      0.35 + p * 0.65,
      scale,
      0.35 + p * 0.65
    );

    // Gentle wind sway
    const sway = Math.sin(time * 2.1 + phaseOffset) * (0.025 + p * 0.035);
    group.rotation.z = sway;

    // Color ripening for wheat
    if (cropId === 'trigo') {
      const col = ripeFruits[0]?.material as THREE.MeshStandardMaterial | undefined;
      if (col) {
        col.color.setRGB(
          THREE.MathUtils.lerp(0.45, 0.95, p),
          THREE.MathUtils.lerp(0.75, 0.78, p),
          THREE.MathUtils.lerp(0.2, 0.14, p)
        );
      }
    }

    // Show fruits cleanly once mid-growth reached
    ripeFruits.forEach((f) => {
      if (cropId === 'trigo') {
        f.scale.setScalar(0.4 + p * 0.65);
      } else {
        const fruitScale = p < 0.35 ? 0.01 : Math.min(1, (p - 0.35) / 0.55);
        f.scale.setScalar(fruitScale);
        f.visible = fruitScale > 0.05;
      }
    });

    readyRingMat.opacity = isReady ? 0.35 + Math.sin(time * 4.2 + phaseOffset) * 0.2 : 0;
  };

  return {
    group,
    updateGrowth,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
