import * as THREE from "three";
import type { ProceduralTextureSet } from "./proceduralTextures.ts";

export type CropVariant = "sunflower" | "tomato" | "citrus" | "tulip";

export interface DroneRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  propellers: THREE.Group[];
  teamAccentMeshes: THREE.Mesh[];
  targetRing: THREE.Mesh;
  contactShadow: THREE.Mesh;
  waterBeam: THREE.Mesh;
  setTeamColor: (hex: string) => void;
}

export interface CropPlotRig {
  id: number;
  root: THREE.Group;
  plantGroup: THREE.Group;
  leaves: THREE.Mesh[];
  bloomGroup: THREE.Group;
  waterBeacon: THREE.Group;
  waterBeaconBaseY: number;
  progressRing: THREE.Mesh;
  soilMesh: THREE.Mesh;
  variant: CropVariant;
  position: THREE.Vector3;
  hydration: number;
  state: "thirsty" | "watered";
  bloomAnim: number;
  respawnTimer: number;
}

export interface FarmEnvironment {
  clouds: THREE.Group[];
  windmillBlades: THREE.Group;
}

export function createDroneRig(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): DroneRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = 0;
  root.add(bodyGroup);

  // Materials with distinct roughness/metalness contrast
  const shellMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.28,
    metalness: 0.12,
  });
  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.62,
    metalness: 0.38,
  });
  const teamMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.35,
    metalness: 0.22,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    roughness: 0.22,
    metalness: 0.85,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0284c7,
    emissiveIntensity: 0.55,
    roughness: 0.15,
    metalness: 0.5,
  });
  const tankMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    roughness: 0.1,
    metalness: 0.0,
    transmission: isSoftwareGl ? 0 : 0.72,
    transparent: true,
    opacity: isSoftwareGl ? 0.55 : 0.92,
    ior: 1.35,
    thickness: 0.4,
    clearcoat: 1.0,
  });

  // 1. Primary beveled hull (ExtrudeGeometry)
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-0.55, -0.75);
  hullShape.lineTo(0.55, -0.75);
  hullShape.lineTo(0.7, 0.15);
  hullShape.lineTo(0.38, 0.82);
  hullShape.lineTo(-0.38, 0.82);
  hullShape.lineTo(-0.7, 0.15);
  hullShape.closePath();

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.07,
    bevelSegments: 3,
  });
  hullGeo.rotateX(Math.PI / 2);
  hullGeo.center();

  const hullMesh = new THREE.Mesh(hullGeo, shellMat);
  hullMesh.castShadow = !isSoftwareGl;
  bodyGroup.add(hullMesh);

  // 2. Top aerodynamic canopy + team stripe
  const canopyGeo = new THREE.SphereGeometry(0.46, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const canopyMesh = new THREE.Mesh(canopyGeo, teamMat);
  canopyMesh.scale.set(1.0, 0.65, 1.35);
  canopyMesh.position.set(0, 0.16, 0.05);
  canopyMesh.castShadow = !isSoftwareGl;
  bodyGroup.add(canopyMesh);

  // 3. Front directional LED visor + AI camera lens
  const visorGeo = new THREE.BoxGeometry(0.56, 0.1, 0.16);
  const visorMesh = new THREE.Mesh(visorGeo, visorMat);
  visorMesh.position.set(0, 0.06, -0.82);
  bodyGroup.add(visorMesh);

  const camHousing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.13, 0.18, 16),
    carbonMat,
  );
  camHousing.rotation.x = Math.PI / 2;
  camHousing.position.set(0, -0.1, -0.76);
  bodyGroup.add(camHousing);

  // 4. Translucent water tank under belly
  const tankGeo = new THREE.CylinderGeometry(0.36, 0.32, 0.42, 20);
  const tankMesh = new THREE.Mesh(tankGeo, tankMat);
  tankMesh.position.set(0, -0.34, 0.05);
  bodyGroup.add(tankMesh);

  // 5. Brass spray nozzle (LatheGeometry)
  const nozzlePts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.14, 0.0),
    new THREE.Vector2(0.09, -0.1),
    new THREE.Vector2(0.16, -0.18),
    new THREE.Vector2(0.04, -0.18),
  ];
  const nozzleGeo = new THREE.LatheGeometry(nozzlePts, 16);
  const nozzleMesh = new THREE.Mesh(nozzleGeo, brassMat);
  nozzleMesh.position.set(0, -0.54, 0.05);
  bodyGroup.add(nozzleMesh);

  // 6. Landing skids
  for (const side of [-1, 1]) {
    const skidCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.56, -0.58, -0.55),
      new THREE.Vector3(side * 0.56, -0.58, 0.55),
    ]);
    const skidGeo = new THREE.TubeGeometry(skidCurve, 8, 0.04, 8, false);
    const skid = new THREE.Mesh(skidGeo, carbonMat);
    bodyGroup.add(skid);

    for (const zOff of [-0.32, 0.32]) {
      const strut = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.03, 0.46, 8),
        carbonMat,
      );
      strut.position.set(side * 0.48, -0.35, zOff);
      strut.rotation.z = side * -0.25;
      bodyGroup.add(strut);
    }
  }

  // 7. Four motor arms, motor pods, and spinning propellers
  const propellers: THREE.Group[] = [];
  const teamAccentMeshes: THREE.Mesh[] = [canopyMesh];
  const armOffsets = [
    { x: -1.05, z: -0.95 },
    { x: 1.05, z: -0.95 },
    { x: -1.05, z: 0.95 },
    { x: 1.05, z: 0.95 },
  ];

  const bladeGeo = new THREE.BoxGeometry(1.18, 0.025, 0.13);
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.35,
    metalness: 0.25,
  });
  const propHubMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.25,
    metalness: 0.6,
  });

  armOffsets.forEach((pos) => {
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(pos.x * 0.35, 0.05, pos.z * 0.35),
      new THREE.Vector3(pos.x, 0.22, pos.z),
    ]);
    const armGeo = new THREE.TubeGeometry(armCurve, 6, 0.065, 8, false);
    const armMesh = new THREE.Mesh(armGeo, carbonMat);
    armMesh.castShadow = !isSoftwareGl;
    bodyGroup.add(armMesh);

    const motorPod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.13, 0.24, 14),
      teamMat,
    );
    motorPod.position.set(pos.x, 0.24, pos.z);
    motorPod.castShadow = !isSoftwareGl;
    bodyGroup.add(motorPod);
    teamAccentMeshes.push(motorPod);

    // Propeller guard ring
    const guardRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.028, 8, 24),
      shellMat,
    );
    guardRing.rotation.x = Math.PI / 2;
    guardRing.position.set(pos.x, 0.36, pos.z);
    bodyGroup.add(guardRing);

    const propGroup = new THREE.Group();
    propGroup.position.set(pos.x, 0.39, pos.z);
    const blade1 = new THREE.Mesh(bladeGeo, bladeMat);
    const blade2 = new THREE.Mesh(bladeGeo, bladeMat);
    blade2.rotation.y = Math.PI / 2;
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.07, 0.07, 10),
      propHubMat,
    );
    propGroup.add(blade1, blade2, hub);
    bodyGroup.add(propGroup);
    propellers.push(propGroup);
  });

  // 8. Soft contact shadow + Ground Water Target Ring (projected onto y=0.04)
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 3.4),
    new THREE.MeshBasicMaterial({
      map: textures.shadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.45,
    }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.03;
  root.add(contactShadow);

  const targetRing = new THREE.Mesh(
    new THREE.PlaneGeometry(5.8, 5.8),
    new THREE.MeshBasicMaterial({
      map: textures.targetRingMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
    }),
  );
  targetRing.rotation.x = -Math.PI / 2;
  targetRing.position.y = 0.05;
  root.add(targetRing);

  // Subtle translucent water spray cone beneath nozzle
  const waterBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 2.3, 3.5, 20, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  waterBeam.position.set(0, 1.85, 0.05);
  waterBeam.visible = false;
  root.add(waterBeam);

  return {
    root,
    bodyGroup,
    propellers,
    teamAccentMeshes,
    targetRing,
    contactShadow,
    waterBeam,
    setTeamColor: (hex: string) => {
      teamMat.color.set(hex);
    },
  };
}

export function createCropPlot(
  id: number,
  x: number,
  z: number,
  variant: CropVariant,
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): CropPlotRig {
  const root = new THREE.Group();
  root.position.set(x, 0, z);

  // 1. Timber border + raised soil bed (bottom-center grounded)
  const borderMat = new THREE.MeshStandardMaterial({
    map: textures.woodMap,
    color: 0xe6b88a,
    roughness: 0.85,
    metalness: 0.0,
  });
  const soilMat = new THREE.MeshStandardMaterial({
    map: textures.soilMap,
    color: 0xd2a87e, // Dry pale soil initially
    roughness: 0.95,
    metalness: 0.0,
  });

  const frameMesh = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.34, 2.3), borderMat);
  frameMesh.position.y = 0.17;
  frameMesh.castShadow = !isSoftwareGl;
  frameMesh.receiveShadow = !isSoftwareGl;
  root.add(frameMesh);

  const soilMesh = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.38, 2.04), soilMat);
  soilMesh.position.y = 0.19;
  soilMesh.receiveShadow = !isSoftwareGl;
  root.add(soilMesh);

  // 2. Hydration ground ring
  const progressGeo = new THREE.RingGeometry(1.38, 1.62, 28);
  const progressMat = new THREE.MeshBasicMaterial({
    color: 0x0ea5e9,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const progressRing = new THREE.Mesh(progressGeo, progressMat);
  progressRing.rotation.x = -Math.PI / 2;
  progressRing.position.y = 0.06;
  root.add(progressRing);

  // 3. Plant Group (stem + leaves + flower/fruit)
  const plantGroup = new THREE.Group();
  plantGroup.position.y = 0.38;
  root.add(plantGroup);

  const stemMat = new THREE.MeshStandardMaterial({
    color: 0xa3a352, // Thirsty olive-yellow initially
    roughness: 0.72,
    metalness: 0.0,
  });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0xc2b24c,
    roughness: 0.65,
    metalness: 0.0,
  });

  const stemHeight = variant === "sunflower" ? 1.55 : variant === "citrus" ? 1.45 : 1.1;
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.12, stemHeight, 10),
    stemMat,
  );
  stem.position.y = stemHeight / 2;
  stem.castShadow = !isSoftwareGl;
  plantGroup.add(stem);

  // Leaves
  const leaves: THREE.Mesh[] = [];
  const leafGeo = new THREE.SphereGeometry(0.36, 10, 8);
  leafGeo.scale(1.35, 0.22, 0.72);
  for (let i = 0; i < 4; i++) {
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    const angle = (i / 4) * Math.PI * 2 + 0.4;
    leaf.position.set(
      Math.cos(angle) * 0.34,
      stemHeight * (0.38 + (i % 2) * 0.22),
      Math.sin(angle) * 0.34,
    );
    leaf.rotation.y = -angle;
    leaf.rotation.z = -0.55; // Drooping when thirsty
    leaf.castShadow = !isSoftwareGl;
    plantGroup.add(leaf);
    leaves.push(leaf);
  }

  // Bloom / Fruit cluster (hidden/small when thirsty, pops out when watered!)
  const bloomGroup = new THREE.Group();
  bloomGroup.position.y = stemHeight;
  bloomGroup.scale.setScalar(0.32);
  plantGroup.add(bloomGroup);

  if (variant === "sunflower") {
    const center = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.14, 16),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 }),
    );
    center.rotation.x = Math.PI / 2;
    bloomGroup.add(center);

    const petalMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
    const petalGeo = new THREE.SphereGeometry(0.18, 8, 6);
    petalGeo.scale(0.65, 1.4, 0.35);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const petal = new THREE.Mesh(petalGeo, petalMat);
      petal.position.set(Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0);
      petal.rotation.z = a - Math.PI / 2;
      bloomGroup.add(petal);
    }
    bloomGroup.rotation.x = -0.35;
  } else if (variant === "tomato") {
    const canopy = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.48, 1),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.65 }),
    );
    bloomGroup.add(canopy);
    const fruitMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.25 });
    const fruitGeo = new THREE.SphereGeometry(0.16, 12, 10);
    [
      [0.32, 0.05, 0.28],
      [-0.3, -0.05, 0.28],
      [0.05, 0.15, -0.35],
    ].forEach(([fx, fy, fz]) => {
      const fruit = new THREE.Mesh(fruitGeo, fruitMat);
      fruit.position.set(fx, fy, fz);
      bloomGroup.add(fruit);
    });
  } else if (variant === "citrus") {
    const crown = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.56, 1),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.6 }),
    );
    bloomGroup.add(crown);
    const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.3 });
    const orangeGeo = new THREE.SphereGeometry(0.15, 10, 8);
    [
      [0.38, 0.1, 0.24],
      [-0.34, 0.05, 0.3],
      [0.12, 0.32, -0.28],
    ].forEach(([fx, fy, fz]) => {
      const fruit = new THREE.Mesh(orangeGeo, orangeMat);
      fruit.position.set(fx, fy, fz);
      bloomGroup.add(fruit);
    });
  } else {
    const petalMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.35 });
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.16, 0.45, 12), petalMat);
    cup.position.y = 0.2;
    bloomGroup.add(cup);
    const inner = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.4 }),
    );
    inner.position.y = 0.32;
    bloomGroup.add(inner);
  }

  // 4. Floating water-drop beacon above thirsty plants
  const waterBeaconBaseY = stemHeight + 1.35;
  const waterBeacon = new THREE.Group();
  waterBeacon.position.y = waterBeaconBaseY;
  const dropPts = [
    new THREE.Vector2(0, -0.28),
    new THREE.Vector2(0.2, -0.14),
    new THREE.Vector2(0.22, 0.02),
    new THREE.Vector2(0.08, 0.22),
    new THREE.Vector2(0, 0.35),
  ];
  const dropMesh = new THREE.Mesh(
    new THREE.LatheGeometry(dropPts, 14),
    new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0284c7,
      emissiveIntensity: 0.45,
      roughness: 0.15,
      metalness: 0.1,
    }),
  );
  waterBeacon.add(dropMesh);
  root.add(waterBeacon);

  return {
    id,
    root,
    plantGroup,
    leaves,
    bloomGroup,
    waterBeacon,
    waterBeaconBaseY,
    progressRing,
    soilMesh,
    variant,
    position: new THREE.Vector3(x, 0, z),
    hydration: 0,
    state: "thirsty",
    bloomAnim: 0,
    respawnTimer: 0,
  };
}

export function createFarmEnvironment(
  scene: THREE.Scene,
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): FarmEnvironment {
  // 1. Extensive sunlit meadow ground (far beyond playable bounds so no floating wall)
  const groundGeo = new THREE.CircleGeometry(170, 64);
  const groundMat = new THREE.MeshStandardMaterial({
    map: textures.grassMap,
    color: 0xffffff,
    roughness: 0.88,
    metalness: 0.0,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = !isSoftwareGl;
  scene.add(ground);

  // 2. Cross farm paths (offset +0.02 with polygonOffset so zero Z-fighting)
  const pathMat = new THREE.MeshStandardMaterial({
    map: textures.pathMap,
    roughness: 0.92,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const pathNS = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 44), pathMat);
  pathNS.rotation.x = -Math.PI / 2;
  pathNS.position.y = 0.02;
  pathNS.receiveShadow = !isSoftwareGl;
  scene.add(pathNS);

  const pathEW = new THREE.Mesh(new THREE.PlaneGeometry(44, 3.8), pathMat);
  pathEW.rotation.x = -Math.PI / 2;
  pathEW.position.y = 0.025;
  pathEW.receiveShadow = !isSoftwareGl;
  scene.add(pathEW);

  // 3. Wooden perimeter fence around playable [-22, 22] arena
  const fenceMat = new THREE.MeshStandardMaterial({
    map: textures.woodMap,
    color: 0xfef3c7,
    roughness: 0.8,
  });
  const postGeo = new THREE.BoxGeometry(0.28, 1.25, 0.28);
  const railGeo = new THREE.BoxGeometry(4.0, 0.16, 0.12);
  const postPositions: [number, number][] = [];
  const railMatrices: THREE.Matrix4[] = [];
  const dummy = new THREE.Object3D();

  for (let i = -22; i <= 22; i += 4) {
    postPositions.push([i, -22], [i, 22]);
    if (i < 22) {
      for (const z of [-22, 22]) {
        for (const h of [0.48, 0.92]) {
          dummy.position.set(i + 2, h, z);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          railMatrices.push(dummy.matrix.clone());
        }
      }
    }
  }
  for (let i = -18; i <= 18; i += 4) {
    postPositions.push([-22, i], [22, i]);
  }
  for (let i = -22; i < 22; i += 4) {
    for (const x of [-22, 22]) {
      for (const h of [0.48, 0.92]) {
        dummy.position.set(x, h, i + 2);
        dummy.rotation.set(0, Math.PI / 2, 0);
        dummy.updateMatrix();
        railMatrices.push(dummy.matrix.clone());
      }
    }
  }

  const fencePosts = new THREE.InstancedMesh(postGeo, fenceMat, postPositions.length);
  postPositions.forEach(([px, pz], idx) => {
    dummy.position.set(px, 0.625, pz);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    fencePosts.setMatrixAt(idx, dummy.matrix);
  });
  fencePosts.castShadow = !isSoftwareGl;
  fencePosts.receiveShadow = !isSoftwareGl;
  fencePosts.computeBoundingSphere();
  scene.add(fencePosts);

  const fenceRails = new THREE.InstancedMesh(railGeo, fenceMat, railMatrices.length);
  railMatrices.forEach((mat, idx) => fenceRails.setMatrixAt(idx, mat));
  fenceRails.castShadow = !isSoftwareGl;
  fenceRails.computeBoundingSphere();
  scene.add(fenceRails);

  // 4. Stylized Sunny Red Barn & Silo beyond north fence
  const barnGroup = new THREE.Group();
  barnGroup.position.set(-14, 0, -30);
  const barnBody = new THREE.Mesh(
    new THREE.BoxGeometry(8, 4.8, 6.4),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.72 }),
  );
  barnBody.position.y = 2.4;
  barnBody.castShadow = !isSoftwareGl;
  barnGroup.add(barnBody);

  const roofShape = new THREE.Shape();
  roofShape.moveTo(-4.4, 0);
  roofShape.lineTo(4.4, 0);
  roofShape.lineTo(0, 2.8);
  roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: 6.8,
    bevelEnabled: false,
  });
  roofGeo.translate(0, 0, -3.4);
  const barnRoof = new THREE.Mesh(
    roofGeo,
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 }),
  );
  barnRoof.position.y = 4.8;
  barnRoof.castShadow = !isSoftwareGl;
  barnGroup.add(barnRoof);

  const barnDoor = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 3.0, 0.2),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.65 }),
  );
  barnDoor.position.set(0, 1.5, 3.22);
  barnGroup.add(barnDoor);

  const silo = new THREE.Mesh(
    new THREE.CylinderGeometry(1.6, 1.6, 7.2, 16),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4, metalness: 0.2 }),
  );
  silo.position.set(5.6, 3.6, -0.5);
  silo.castShadow = !isSoftwareGl;
  barnGroup.add(silo);

  const siloDome = new THREE.Mesh(
    new THREE.SphereGeometry(1.6, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3, metalness: 0.4 }),
  );
  siloDome.position.set(5.6, 7.2, -0.5);
  barnGroup.add(siloDome);
  scene.add(barnGroup);

  // 5. Rotating Wooden Windmill on northeast hill
  const windmillGroup = new THREE.Group();
  windmillGroup.position.set(16, 0, -30);
  const tower = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 2.1, 8.2, 8),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.75 }),
  );
  tower.position.y = 4.1;
  tower.castShadow = !isSoftwareGl;
  windmillGroup.add(tower);

  const windmillCap = new THREE.Mesh(
    new THREE.ConeGeometry(1.4, 1.6, 8),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 }),
  );
  windmillCap.position.y = 9.0;
  windmillGroup.add(windmillCap);

  const windmillBlades = new THREE.Group();
  windmillBlades.position.set(0, 7.3, 1.25);
  const bladeFrameMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.8 });
  const sailMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 });
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI) / 2;
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.6, 0.12), bladeFrameMat);
    spar.position.y = 1.8;
    const sail = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.6, 0.05), sailMat);
    sail.position.set(0.48, 2.0, 0.04);
    arm.add(spar, sail);
    windmillBlades.add(arm);
  }
  windmillGroup.add(windmillBlades);
  scene.add(windmillGroup);

  // 6. Instanced Perimeter Orchard Trees (>20 trees, ±15% scale & color tint variation)
  const treeCount = 46;
  const trunkGeo = new THREE.CylinderGeometry(0.32, 0.48, 2.4, 8);
  trunkGeo.translate(0, 1.2, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.9 });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);

  const crownGeo = new THREE.DodecahedronGeometry(1.9, 1);
  crownGeo.translate(0, 3.6, 0);
  const crownMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 });
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treeCount);

  const treePalette = [
    new THREE.Color(0x22c55e),
    new THREE.Color(0x16a34a),
    new THREE.Color(0x4ade80),
    new THREE.Color(0x65a30d),
  ];

  for (let i = 0; i < treeCount; i++) {
    const angle = (i / treeCount) * Math.PI * 2;
    const radius = 33 + (i % 4) * 5.5 + Math.random() * 4;
    const tx = Math.cos(angle) * radius;
    const tz = Math.sin(angle) * radius;
    const scale = 0.85 + Math.random() * 0.35;

    dummy.position.set(tx, 0, tz);
    dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
    crowns.setMatrixAt(i, dummy.matrix);
    crowns.setColorAt(i, treePalette[i % treePalette.length]);
  }
  trunks.castShadow = !isSoftwareGl;
  crowns.castShadow = !isSoftwareGl;
  if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
  trunks.computeBoundingSphere();
  crowns.computeBoundingSphere();
  scene.add(trunks, crowns);

  // 7. Instanced Wildflowers outside paths
  const flowerCount = 80;
  const flowerGeo = new THREE.DodecahedronGeometry(0.22, 0);
  flowerGeo.translate(0, 0.22, 0);
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 });
  const flowers = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
  const flowerColors = [
    new THREE.Color(0xfacc15),
    new THREE.Color(0xf472b6),
    new THREE.Color(0x38bdf8),
    new THREE.Color(0xfb923c),
  ];

  for (let i = 0; i < flowerCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 24 + Math.random() * 24;
    dummy.position.set(Math.cos(angle) * dist, 0, Math.sin(angle) * dist);
    dummy.rotation.set(0, Math.random() * Math.PI, 0);
    dummy.scale.setScalar(0.8 + Math.random() * 0.5);
    dummy.updateMatrix();
    flowers.setMatrixAt(i, dummy.matrix);
    flowers.setColorAt(i, flowerColors[i % flowerColors.length]);
  }
  if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
  flowers.computeBoundingSphere();
  scene.add(flowers);

  // 8. Fluffy drifting clouds
  const clouds: THREE.Group[] = [];
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.9,
    metalness: 0.0,
  });
  for (let c = 0; c < 8; c++) {
    const cloud = new THREE.Group();
    for (let p = 0; p < 4; p++) {
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(2.2 + (p === 1 ? 0.9 : 0), 12, 10),
        cloudMat,
      );
      puff.position.set((p - 1.5) * 1.9, (p % 2) * 0.6, (p % 3 - 1) * 0.6);
      puff.scale.y = 0.68;
      cloud.add(puff);
    }
    cloud.position.set(-70 + c * 22, 24 + (c % 3) * 4, -45 - (c % 4) * 14);
    scene.add(cloud);
    clouds.push(cloud);
  }

  return {
    clouds,
    windmillBlades,
  };
}
