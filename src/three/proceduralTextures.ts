import * as THREE from "three";

export interface ProceduralTextureSet {
  grassMap: THREE.CanvasTexture;
  soilMap: THREE.CanvasTexture;
  pathMap: THREE.CanvasTexture;
  woodMap: THREE.CanvasTexture;
  shadowMap: THREE.CanvasTexture;
  targetRingMap: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const anisotropy = Math.max(1, Math.min(8, maxAnisotropy));

  // 1. Bright sunlit meadow grass texture
  const grassCanvas = document.createElement("canvas");
  grassCanvas.width = 512;
  grassCanvas.height = 512;
  const gCtx = grassCanvas.getContext("2d")!;
  gCtx.fillStyle = "#78c850";
  gCtx.fillRect(0, 0, 512, 512);

  // Subtle sunny stripes (mowed farm meadow feel)
  for (let i = 0; i < 8; i++) {
    gCtx.fillStyle = i % 2 === 0 ? "rgba(138, 219, 86, 0.35)" : "rgba(95, 184, 62, 0.22)";
    gCtx.fillRect(i * 64, 0, 64, 512);
  }
  // Organic grass blades & clover specks
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const h = 4 + Math.random() * 7;
    gCtx.strokeStyle =
      Math.random() > 0.5 ? "rgba(176, 238, 114, 0.45)" : "rgba(62, 148, 45, 0.35)";
    gCtx.lineWidth = 1.5;
    gCtx.beginPath();
    gCtx.moveTo(x, y);
    gCtx.lineTo(x + (Math.random() - 0.5) * 3, y - h);
    gCtx.stroke();
  }
  const grassMap = new THREE.CanvasTexture(grassCanvas);
  grassMap.wrapS = THREE.RepeatWrapping;
  grassMap.wrapT = THREE.RepeatWrapping;
  grassMap.repeat.set(16, 16);
  grassMap.colorSpace = THREE.SRGBColorSpace;
  grassMap.anisotropy = anisotropy;

  // 2. Warm furrowed soil texture
  const soilCanvas = document.createElement("canvas");
  soilCanvas.width = 256;
  soilCanvas.height = 256;
  const sCtx = soilCanvas.getContext("2d")!;
  sCtx.fillStyle = "#8c5b36";
  sCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    sCtx.fillStyle = "rgba(64, 38, 20, 0.32)";
    sCtx.fillRect(0, y, 256, 5);
    sCtx.fillStyle = "rgba(168, 118, 76, 0.25)";
    sCtx.fillRect(0, y + 6, 256, 4);
  }
  for (let i = 0; i < 500; i++) {
    sCtx.fillStyle =
      Math.random() > 0.5 ? "rgba(58, 34, 18, 0.35)" : "rgba(180, 130, 86, 0.25)";
    sCtx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  const soilMap = new THREE.CanvasTexture(soilCanvas);
  soilMap.wrapS = THREE.RepeatWrapping;
  soilMap.wrapT = THREE.RepeatWrapping;
  soilMap.colorSpace = THREE.SRGBColorSpace;
  soilMap.anisotropy = anisotropy;

  // 3. Sunny sandy farm path texture
  const pathCanvas = document.createElement("canvas");
  pathCanvas.width = 256;
  pathCanvas.height = 256;
  const pCtx = pathCanvas.getContext("2d")!;
  pCtx.fillStyle = "#e8cfa0";
  pCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    pCtx.fillStyle =
      Math.random() > 0.5 ? "rgba(214, 179, 124, 0.45)" : "rgba(255, 244, 218, 0.35)";
    pCtx.beginPath();
    pCtx.arc(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2.5, 0, Math.PI * 2);
    pCtx.fill();
  }
  const pathMap = new THREE.CanvasTexture(pathCanvas);
  pathMap.wrapS = THREE.RepeatWrapping;
  pathMap.wrapT = THREE.RepeatWrapping;
  pathMap.repeat.set(4, 12);
  pathMap.colorSpace = THREE.SRGBColorSpace;
  pathMap.anisotropy = anisotropy;

  // 4. Warm painted wood texture
  const woodCanvas = document.createElement("canvas");
  woodCanvas.width = 256;
  woodCanvas.height = 256;
  const wCtx = woodCanvas.getContext("2d")!;
  wCtx.fillStyle = "#d99b66";
  wCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    wCtx.fillStyle = "rgba(128, 74, 34, 0.16)";
    wCtx.fillRect(0, y, 256, 2);
  }
  for (let i = 0; i < 140; i++) {
    wCtx.strokeStyle = "rgba(155, 92, 46, 0.14)";
    wCtx.lineWidth = 1.5;
    const y = Math.random() * 256;
    wCtx.beginPath();
    wCtx.moveTo(0, y);
    wCtx.bezierCurveTo(85, y + (Math.random() - 0.5) * 6, 170, y + (Math.random() - 0.5) * 6, 256, y);
    wCtx.stroke();
  }
  const woodMap = new THREE.CanvasTexture(woodCanvas);
  woodMap.wrapS = THREE.RepeatWrapping;
  woodMap.wrapT = THREE.RepeatWrapping;
  woodMap.colorSpace = THREE.SRGBColorSpace;
  woodMap.anisotropy = anisotropy;

  // 5. Soft radial contact shadow
  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const shCtx = shadowCanvas.getContext("2d")!;
  const shGrad = shCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  shGrad.addColorStop(0, "rgba(15, 23, 42, 0.52)");
  shGrad.addColorStop(0.55, "rgba(15, 23, 42, 0.2)");
  shGrad.addColorStop(1, "rgba(15, 23, 42, 0)");
  shCtx.fillStyle = shGrad;
  shCtx.fillRect(0, 0, 128, 128);
  const shadowMap = new THREE.CanvasTexture(shadowCanvas);
  shadowMap.colorSpace = THREE.SRGBColorSpace;

  // 6. Glowing cyan ground water-target ring
  const ringCanvas = document.createElement("canvas");
  ringCanvas.width = 256;
  ringCanvas.height = 256;
  const rCtx = ringCanvas.getContext("2d")!;
  rCtx.clearRect(0, 0, 256, 256);

  const innerGlow = rCtx.createRadialGradient(128, 128, 12, 128, 128, 118);
  innerGlow.addColorStop(0, "rgba(14, 165, 233, 0.22)");
  innerGlow.addColorStop(0.7, "rgba(56, 189, 248, 0.14)");
  innerGlow.addColorStop(1, "rgba(56, 189, 248, 0)");
  rCtx.fillStyle = innerGlow;
  rCtx.beginPath();
  rCtx.arc(128, 128, 118, 0, Math.PI * 2);
  rCtx.fill();

  rCtx.strokeStyle = "rgba(14, 165, 233, 0.92)";
  rCtx.lineWidth = 7;
  rCtx.setLineDash([20, 12]);
  rCtx.beginPath();
  rCtx.arc(128, 128, 108, 0, Math.PI * 2);
  rCtx.stroke();

  rCtx.setLineDash([]);
  rCtx.strokeStyle = "rgba(255, 255, 255, 0.9)";
  rCtx.lineWidth = 3;
  rCtx.beginPath();
  rCtx.arc(128, 128, 22, 0, Math.PI * 2);
  rCtx.stroke();

  const targetRingMap = new THREE.CanvasTexture(ringCanvas);
  targetRingMap.colorSpace = THREE.SRGBColorSpace;
  targetRingMap.anisotropy = anisotropy;

  return {
    grassMap,
    soilMap,
    pathMap,
    woodMap,
    shadowMap,
    targetRingMap,
    dispose: () => {
      grassMap.dispose();
      soilMap.dispose();
      pathMap.dispose();
      woodMap.dispose();
      shadowMap.dispose();
      targetRingMap.dispose();
    },
  };
}
