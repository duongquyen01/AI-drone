import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { soundEngine } from "../audio/soundEngine.ts";
import {
  createCropPlot,
  createDroneRig,
  createFarmEnvironment,
  type CropPlotRig,
  type CropVariant,
} from "../three/models.ts";
import { createProceduralTextures } from "../three/proceduralTextures.ts";
import type { FlightHudState, GamePhase } from "../types/game.ts";

export interface JoystickVector {
  x: number; // -1 (left) to +1 (right)
  y: number; // -1 (up/forward) to +1 (down/backward)
}

interface DroneArenaCanvasProps {
  phase: GamePhase;
  turnKey: number;
  flightDuration: number;
  teamColor: string;
  joystickRef: React.MutableRefObject<JoystickVector>;
  touchSprayRef: React.MutableRefObject<boolean>;
  onHudUpdate: (hud: FlightHudState) => void;
  onFlightComplete: (stats: {
    plantsWatered: number;
    waterPoints: number;
    maxCombo: number;
  }) => void;
}

interface DropletParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
}

// Reusable module-scope math helpers (Zero GC in render loop)
const _camTarget = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _dummyObj = new THREE.Object3D();
const _colorThirstyStem = new THREE.Color(0xa3a352);
const _colorHealthyStem = new THREE.Color(0x16a34a);
const _colorThirstyLeaf = new THREE.Color(0xc2b24c);
const _colorHealthyLeaf = new THREE.Color(0x22c55e);
const _colorDrySoil = new THREE.Color(0xd2a87e);
const _colorWetSoil = new THREE.Color(0x5c3a21);

const ARENA_BOUND = 20.2;
const SPRAY_RADIUS = 3.5;

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement("canvas");
    const gl = probeCanvas.getContext("webgl2");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function buildPlotCoordinates(): Array<{ x: number; z: number; variant: CropVariant }> {
  const variants: CropVariant[] = ["sunflower", "tomato", "citrus", "tulip"];
  const coords: Array<{ x: number; z: number; variant: CropVariant }> = [];
  const quadrantOffsets = [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ];
  let idx = 0;
  for (const [qx, qz] of quadrantOffsets) {
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 3; col++) {
        const x = qx * (5.2 + col * 5.6);
        const z = qz * (6.2 + row * 7.2);
        coords.push({
          x,
          z,
          variant: variants[idx % variants.length],
        });
        idx++;
      }
    }
  }
  return coords;
}

export function DroneArenaCanvas({
  phase,
  turnKey,
  flightDuration,
  teamColor,
  joystickRef,
  touchSprayRef,
  onHudUpdate,
  onFlightComplete,
}: DroneArenaCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Live mutable refs so the Three.js scene never resets on React re-renders
  const phaseRef = useRef<GamePhase>(phase);
  const flightDurationRef = useRef<number>(flightDuration);
  const teamColorRef = useRef<string>(teamColor);
  const onHudUpdateRef = useRef(onHudUpdate);
  const onFlightCompleteRef = useRef(onFlightComplete);

  phaseRef.current = phase;
  flightDurationRef.current = flightDuration;
  teamColorRef.current = teamColor;
  onHudUpdateRef.current = onHudUpdate;
  onFlightCompleteRef.current = onFlightComplete;

  // Track turn reset signals
  const activeTurnKeyRef = useRef<number>(-1);
  const pendingResetTurnRef = useRef<number>(turnKey);
  pendingResetTurnRef.current = turnKey;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: "high-performance",
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setSize(width, height);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener("webglcontextlost", handleContextLost);
    renderer.domElement.addEventListener("webglcontextrestored", handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xcbefff);
    scene.fog = new THREE.FogExp2(0xcbefff, 0.0082);

    const camera = new THREE.PerspectiveCamera(52, width / height, 0.2, 240);
    camera.position.set(0, 14, 22);

    // Studio / Outdoor PBR reflection environment
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Balanced 3-point sunlit outdoor lighting rig (<= 3 shadow casters)
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x4d7c0f, 0.85);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.85);
    sunLight.position.set(24, 38, 18);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 110;
    const shadowExtent = 30;
    sunLight.shadow.camera.left = -shadowExtent;
    sunLight.shadow.camera.right = shadowExtent;
    sunLight.shadow.camera.top = shadowExtent;
    sunLight.shadow.camera.bottom = -shadowExtent;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.45);
    rimLight.position.set(-20, 14, -22);
    scene.add(rimLight);

    const textures = createProceduralTextures(renderer.capabilities.getMaxAnisotropy());
    const farmEnv = createFarmEnvironment(scene, textures, isSoftwareGl);

    // Create Drone Rig
    const drone = createDroneRig(textures, isSoftwareGl);
    drone.root.position.set(0, 0, 0);
    drone.bodyGroup.position.y = 3.8;
    scene.add(drone.root);

    // Create 24 Crop Plots
    const plotCoords = buildPlotCoordinates();
    const plots: CropPlotRig[] = plotCoords.map((c, idx) => {
      const plot = createCropPlot(idx, c.x, c.z, c.variant, textures, isSoftwareGl);
      scene.add(plot.root);
      return plot;
    });

    // Water Droplets InstancedMesh Pool
    const MAX_DROPS = 72;
    const dropGeo = new THREE.SphereGeometry(0.11, 8, 6);
    dropGeo.scale(0.85, 1.35, 0.85);
    const dropMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
      roughness: 0.12,
      metalness: 0.1,
      transparent: true,
      opacity: 0.88,
    });
    const dropletsMesh = new THREE.InstancedMesh(dropGeo, dropMat, MAX_DROPS);
    dropletsMesh.frustumCulled = false;
    const dropletPool: DropletParticle[] = Array.from({ length: MAX_DROPS }, () => ({
      active: false,
      x: 0,
      y: -10,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
    }));
    // Hide initially
    _dummyObj.scale.setScalar(0);
    _dummyObj.updateMatrix();
    for (let i = 0; i < MAX_DROPS; i++) {
      dropletsMesh.setMatrixAt(i, _dummyObj.matrix);
    }
    dropletsMesh.instanceMatrix.needsUpdate = true;
    scene.add(dropletsMesh);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Keyboard State
    const keys: Record<string, boolean> = {};
    const clearKeys = () => {
      for (const k of Object.keys(keys)) {
        keys[k] = false;
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      keys[e.code] = true;
      if (
        phaseRef.current === "flight" &&
        ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)
      ) {
        e.preventDefault();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };
    window.addEventListener("keydown", onKeyDown, { passive: false });
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", clearKeys);

    // Resize Handler
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    // Flight state inside loop
    let droneVelX = 0;
    let droneVelZ = 0;
    let timeRemaining = 30;
    let plantsWatered = 0;
    let waterPoints = 0;
    let combo = 0;
    let maxCombo = 0;
    let comboWindowTimer = 0;
    let flightEndedFired = false;
    let hudEmitAccumulator = 0;
    let dropSpawnAccumulator = 0;

    const resetPlot = (plot: CropPlotRig) => {
      plot.hydration = 0;
      plot.state = "thirsty";
      plot.bloomAnim = 0;
      plot.respawnTimer = 0;
      plot.waterBeacon.visible = true;
      plot.bloomGroup.scale.setScalar(0.32);
      (plot.progressRing.material as THREE.MeshBasicMaterial).opacity = 0;
      (plot.soilMesh.material as THREE.MeshStandardMaterial).color.copy(_colorDrySoil);
      plot.leaves.forEach((leaf) => {
        leaf.rotation.z = -0.55;
        (leaf.material as THREE.MeshStandardMaterial).color.copy(_colorThirstyLeaf);
      });
      const stem = plot.plantGroup.children[0] as THREE.Mesh;
      if (stem) {
        (stem.material as THREE.MeshStandardMaterial).color.copy(_colorThirstyStem);
      }
    };

    const startNewTurn = () => {
      clearKeys();
      drone.root.position.set(0, 0, 0);
      droneVelX = 0;
      droneVelZ = 0;
      drone.bodyGroup.rotation.set(0, 0, 0);
      drone.setTeamColor(teamColorRef.current);
      timeRemaining = flightDurationRef.current;
      plantsWatered = 0;
      waterPoints = 0;
      combo = 0;
      maxCombo = 0;
      comboWindowTimer = 0;
      flightEndedFired = false;
      hudEmitAccumulator = 0;
      plots.forEach(resetPlot);
      soundEngine.stopSpray();
    };

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;

      const dt = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.elapsedTime;
      const currentPhase = phaseRef.current;

      // Detect new turn trigger
      if (currentPhase === "flight" && activeTurnKeyRef.current !== pendingResetTurnRef.current) {
        activeTurnKeyRef.current = pendingResetTurnRef.current;
        startNewTurn();
      }

      if (currentPhase !== "flight") {
        soundEngine.stopSpray();
      }

      // 1. Animate ambient farm scenery
      farmEnv.windmillBlades.rotation.z -= dt * 0.85;
      for (let i = 0; i < farmEnv.clouds.length; i++) {
        const cloud = farmEnv.clouds[i];
        cloud.position.x += dt * (0.45 + (i % 3) * 0.15);
        if (cloud.position.x > 85) cloud.position.x = -85;
      }

      // Spin drone propellers
      const propSpeed = currentPhase === "flight" ? 32 : 18;
      for (let i = 0; i < drone.propellers.length; i++) {
        drone.propellers[i].rotation.y += dt * propSpeed * (i % 2 === 0 ? 1 : -1);
      }

      // 2. Drone movement & watering logic during flight
      let isSpraying = false;
      if (currentPhase === "flight") {
        if (!flightEndedFired) {
          timeRemaining = Math.max(0, timeRemaining - dt);
          if (comboWindowTimer > 0) {
            comboWindowTimer -= dt;
            if (comboWindowTimer <= 0) {
              combo = 0;
            }
          }
          if (timeRemaining <= 0) {
            flightEndedFired = true;
            soundEngine.stopSpray();
            soundEngine.playTurnEnd();
            const speed = Math.hypot(droneVelX, droneVelZ);
            onHudUpdateRef.current({
              timeRemaining: 0,
              totalDuration: flightDurationRef.current,
              plantsWatered,
              waterPoints,
              combo,
              maxCombo,
              isSpraying: false,
              speedPercent: Math.min(100, Math.round((speed / 14.5) * 100)),
              nearbyThirstyCount: 0,
            });
            onFlightCompleteRef.current({
              plantsWatered,
              waterPoints,
              maxCombo,
            });
          }
        }

        // Gather keyboard + touch joystick input
        let inputX = joystickRef.current.x;
        let inputZ = joystickRef.current.y;

        if (keys["KeyA"] || keys["ArrowLeft"]) inputX -= 1;
        if (keys["KeyD"] || keys["ArrowRight"]) inputX += 1;
        if (keys["KeyW"] || keys["ArrowUp"]) inputZ -= 1;
        if (keys["KeyS"] || keys["ArrowDown"]) inputZ += 1;

        const inputLen = Math.hypot(inputX, inputZ);
        if (inputLen > 1) {
          inputX /= inputLen;
          inputZ /= inputLen;
        }

        const boost = keys["ShiftLeft"] || keys["ShiftRight"] ? 1.38 : 1.0;
        const maxSpeed = 14.5 * boost;
        const targetVx = inputX * maxSpeed;
        const targetVz = inputZ * maxSpeed;

        droneVelX = THREE.MathUtils.damp(droneVelX, targetVx, 8.5, dt);
        droneVelZ = THREE.MathUtils.damp(droneVelZ, targetVz, 8.5, dt);

        drone.root.position.x = THREE.MathUtils.clamp(
          drone.root.position.x + droneVelX * dt,
          -ARENA_BOUND,
          ARENA_BOUND,
        );
        drone.root.position.z = THREE.MathUtils.clamp(
          drone.root.position.z + droneVelZ * dt,
          -ARENA_BOUND,
          ARENA_BOUND,
        );

        // Smooth physical tilt & hover bobbing
        drone.bodyGroup.position.y = 3.8 + Math.sin(elapsed * 4.2) * 0.14;
        const targetPitch = -droneVelZ * 0.028;
        const targetRoll = -droneVelX * 0.028;
        drone.bodyGroup.rotation.x = THREE.MathUtils.damp(
          drone.bodyGroup.rotation.x,
          targetPitch,
          10,
          dt,
        );
        drone.bodyGroup.rotation.z = THREE.MathUtils.damp(
          drone.bodyGroup.rotation.z,
          targetRoll,
          10,
          dt,
        );
        if (Math.hypot(droneVelX, droneVelZ) > 0.6) {
          const desiredYaw = Math.atan2(-droneVelX, -droneVelZ);
          // Shortest angular delta
          let diff = desiredYaw - drone.bodyGroup.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          drone.bodyGroup.rotation.y += diff * Math.min(1, dt * 6.5);
        }

        isSpraying =
          !flightEndedFired &&
          (Boolean(keys["Space"]) || Boolean(keys["KeyE"]) || touchSprayRef.current);

        if (isSpraying) {
          soundEngine.startSpray();
        } else {
          soundEngine.stopSpray();
        }
        drone.waterBeam.visible = isSpraying;
        drone.targetRing.rotation.z += dt * (isSpraying ? 2.6 : 0.7);
        const ringScale = isSpraying ? 1.08 + Math.sin(elapsed * 12) * 0.05 : 1.0;
        drone.targetRing.scale.setScalar(ringScale);

        // Hydrate plots within spray radius
        let thirstyRemaining = 0;
        let nearbyThirstyCount = 0;
        for (let i = 0; i < plots.length; i++) {
          const plot = plots[i];
          const dx = plot.position.x - drone.root.position.x;
          const dz = plot.position.z - drone.root.position.z;
          const dist = Math.hypot(dx, dz);

          if (plot.state === "thirsty") {
            thirstyRemaining++;
            if (dist <= SPRAY_RADIUS) {
              nearbyThirstyCount++;
              if (isSpraying) {
                plot.hydration = Math.min(1, plot.hydration + dt * 2.25);
                const ringMat = plot.progressRing.material as THREE.MeshBasicMaterial;
                ringMat.opacity = 0.85;
                plot.progressRing.scale.setScalar(0.75 + plot.hydration * 0.35);

                if (plot.hydration >= 1) {
                  plot.state = "watered";
                  plot.waterBeacon.visible = false;
                  ringMat.opacity = 0;
                  plantsWatered += 1;
                  combo = comboWindowTimer > 0 ? combo + 1 : 1;
                  comboWindowTimer = 3.5;
                  if (combo > maxCombo) maxCombo = combo;
                  const bonus = combo >= 2 ? Math.min((combo - 1) * 2, 10) : 0;
                  waterPoints += 10 + bonus;
                  soundEngine.playPlantBloom(combo);
                }
              }
            } else {
              const ringMat = plot.progressRing.material as THREE.MeshBasicMaterial;
              ringMat.opacity = THREE.MathUtils.damp(ringMat.opacity, 0, 6, dt);
            }
          } else {
            // Respawn watered plots slowly if arena runs low on thirsty crops
            plot.respawnTimer += dt;
          }
        }

        // Keep at least 6 thirsty crops active in the farm for continuous high-score runs
        if (thirstyRemaining < 6) {
          let candidate: CropPlotRig | null = null;
          let maxDist = -1;
          for (const p of plots) {
            if (p.state === "watered" && p.respawnTimer > 4.0) {
              const d = Math.hypot(
                p.position.x - drone.root.position.x,
                p.position.z - drone.root.position.z,
              );
              if (d > maxDist) {
                maxDist = d;
                candidate = p;
              }
            }
          }
          if (candidate) {
            resetPlot(candidate);
          }
        }

        // Smooth third-person chase camera
        _camTarget.set(drone.root.position.x, 1.4, drone.root.position.z);
        _desiredCamPos.set(
          drone.root.position.x,
          13.8,
          drone.root.position.z + 15.8,
        );
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _desiredCamPos.x, 5.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _desiredCamPos.y, 5.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _desiredCamPos.z, 5.5, dt);
        camera.lookAt(_camTarget);

        // Throttle HUD React updates to ~15Hz for zero UI overhead
        hudEmitAccumulator += dt;
        if (hudEmitAccumulator >= 0.065) {
          hudEmitAccumulator = 0;
          const speed = Math.hypot(droneVelX, droneVelZ);
          onHudUpdateRef.current({
            timeRemaining,
            totalDuration: flightDurationRef.current,
            plantsWatered,
            waterPoints,
            combo,
            maxCombo,
            isSpraying,
            speedPercent: Math.min(100, Math.round((speed / 14.5) * 100)),
            nearbyThirstyCount,
          });
        }
      } else {
        // Gentle scenic showcase orbit when in lobby/quiz/podium
        drone.setTeamColor(teamColorRef.current);
        drone.waterBeam.visible = false;
        drone.bodyGroup.position.y = 3.8 + Math.sin(elapsed * 2.4) * 0.22;
        drone.bodyGroup.rotation.set(0, elapsed * 0.35, 0);
        const orbitAngle = elapsed * 0.16;
        camera.position.set(
          Math.sin(orbitAngle) * 26,
          14.5,
          Math.cos(orbitAngle) * 26,
        );
        camera.lookAt(0, 1.5, 0);
      }

      // 3. Animate water droplet particles
      if (isSpraying) {
        dropSpawnAccumulator += dt;
        while (dropSpawnAccumulator >= 0.018) {
          dropSpawnAccumulator -= 0.018;
          for (let i = 0; i < MAX_DROPS; i++) {
            const p = dropletPool[i];
            if (!p.active) {
              p.active = true;
              const angle = Math.random() * Math.PI * 2;
              const spread = 0.25 + Math.random() * 1.4;
              p.x = drone.root.position.x + Math.cos(angle) * 0.2;
              p.y = drone.bodyGroup.position.y - 0.55;
              p.z = drone.root.position.z + Math.sin(angle) * 0.2;
              p.vx = Math.cos(angle) * spread + droneVelX * 0.25;
              p.vy = -6.5 - Math.random() * 3.5;
              p.vz = Math.sin(angle) * spread + droneVelZ * 0.25;
              p.life = 0.55;
              break;
            }
          }
        }
      }

      let dropletsChanged = false;
      for (let i = 0; i < MAX_DROPS; i++) {
        const p = dropletPool[i];
        if (p.active) {
          dropletsChanged = true;
          p.life -= dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;
          p.vy -= 9.8 * dt;
          if (p.y <= 0.12 || p.life <= 0) {
            p.active = false;
            _dummyObj.scale.setScalar(0);
          } else {
            _dummyObj.position.set(p.x, p.y, p.z);
            _dummyObj.scale.setScalar(0.85 + (1 - p.life) * 0.4);
          }
          _dummyObj.updateMatrix();
          dropletsMesh.setMatrixAt(i, _dummyObj.matrix);
        } else {
          _dummyObj.scale.setScalar(0);
          _dummyObj.updateMatrix();
          dropletsMesh.setMatrixAt(i, _dummyObj.matrix);
        }
      }
      if (dropletsChanged || isSpraying) {
        dropletsMesh.instanceMatrix.needsUpdate = true;
      }

      // 4. Animate Crop Plots (beacon bobbing, leaf perk-up, bloom pop)
      for (let i = 0; i < plots.length; i++) {
        const plot = plots[i];
        if (plot.state === "thirsty") {
          plot.waterBeacon.position.y =
            plot.waterBeaconBaseY + Math.sin(elapsed * 3.4 + plot.id * 0.7) * 0.18;
          plot.waterBeacon.rotation.y = elapsed * 1.4;
          if (plot.hydration > 0) {
            const stem = plot.plantGroup.children[0] as THREE.Mesh;
            (stem.material as THREE.MeshStandardMaterial).color
              .copy(_colorThirstyStem)
              .lerp(_colorHealthyStem, plot.hydration);
            (plot.soilMesh.material as THREE.MeshStandardMaterial).color
              .copy(_colorDrySoil)
              .lerp(_colorWetSoil, plot.hydration);
          }
        } else {
          plot.bloomAnim = Math.min(1, plot.bloomAnim + dt * 3.2);
          const easeOut = 1 - Math.pow(1 - plot.bloomAnim, 3);
          plot.bloomGroup.scale.setScalar(0.32 + easeOut * 0.76);
          (plot.soilMesh.material as THREE.MeshStandardMaterial).color.copy(_colorWetSoil);
          const stem = plot.plantGroup.children[0] as THREE.Mesh;
          if (stem) {
            (stem.material as THREE.MeshStandardMaterial).color.copy(_colorHealthyStem);
          }
          for (const leaf of plot.leaves) {
            leaf.rotation.z = THREE.MathUtils.damp(leaf.rotation.z, 0.18, 8, dt);
            (leaf.material as THREE.MeshStandardMaterial).color.copy(_colorHealthyLeaf);
          }
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      soundEngine.stopSpray();
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", clearKeys);
      window.removeEventListener("resize", handleResize);
      renderer.domElement.removeEventListener("webglcontextlost", handleContextLost);
      renderer.domElement.removeEventListener("webglcontextrestored", handleContextRestored);

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material?.dispose();
          }
        }
      });
      textures.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative h-full w-full overflow-hidden bg-sky-200">
      <div ref={mountRef} className="absolute inset-0" />
      {contextLost && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-sky-100/95 p-6 text-center">
          <div className="max-w-md rounded-2xl border border-sky-200 bg-white p-6 shadow-lg">
            <h2 className="text-lg font-bold text-slate-900">
              Đang khôi phục đồ họa 3D
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Kết nối WebGL tạm thời bị gián đoạn. Vui lòng chờ trong giây lát hoặc tải lại trang.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
