import * as THREE from "three";

// ==========================================================
// DRONE PILOT — UNIFIED WORLD MATERIALS (PHASE 4)
// Centralized PBR material strategy with procedural textures
// for a realistic aerospace simulation aesthetic.
// ==========================================================

function createProceduralTexture(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, size: number) => void,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  return tex;
}

const asphaltTex = createProceduralTexture(
  256,
  (ctx, size) => {
    ctx.fillStyle = "#1c1e22";
    ctx.fillRect(0, 0, size, size);
    // Fine aggregate grain
    for (let i = 0; i < 6500; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const v = 22 + Math.floor(Math.random() * 28);
      ctx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
      ctx.fillRect(x, y, 2, 2);
    }
    // Subtle longitudinal tire wear bands
    ctx.fillStyle = "rgba(10, 12, 14, 0.22)";
    ctx.fillRect(size * 0.22, 0, size * 0.14, size);
    ctx.fillRect(size * 0.64, 0, size * 0.14, size);
  },
  1,
  4
);

const concreteTex = createProceduralTexture(
  256,
  (ctx, size) => {
    ctx.fillStyle = "#7c8490";
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 3500; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const v = 105 + Math.floor(Math.random() * 35);
      ctx.fillStyle = `rgb(${v},${v + 4},${v + 8})`;
      ctx.fillRect(x, y, 2, 2);
    }
    // Subtle expansion joint seams
    ctx.strokeStyle = "rgba(40, 45, 52, 0.35)";
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, size, size);
    ctx.beginPath();
    ctx.moveTo(size / 2, 0);
    ctx.lineTo(size / 2, size);
    ctx.moveTo(0, size / 2);
    ctx.lineTo(size, size / 2);
    ctx.stroke();
  },
  2,
  2
);

const facadeTex = createProceduralTexture(
  256,
  (ctx, size) => {
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(0, 0, size, size);
    const cols = 8;
    const rows = 12;
    const cw = size / cols;
    const rh = size / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const lit = Math.random() > 0.62;
        ctx.fillStyle = lit ? "#7dd3fc" : "#0f172a";
        ctx.fillRect(c * cw + 3, r * rh + 3, cw - 6, rh - 6);
        if (lit) {
          ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
          ctx.fillRect(c * cw + 3, r * rh + 3, cw - 6, 3);
        }
      }
    }
  },
  2,
  4
);

export const WorldMaterials = {
  // --------------------------------------------------------
  // URBAN & INFRASTRUCTURE
  // --------------------------------------------------------
  asphalt: new THREE.MeshStandardMaterial({
    color: 0x26292e,
    map: asphaltTex,
    roughness: 0.88,
    metalness: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  }),

  concrete: new THREE.MeshStandardMaterial({
    color: 0x8b95a3,
    map: concreteTex,
    roughness: 0.78,
    metalness: 0.12,
  }),

  skyscraperFacade: new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    map: facadeTex,
    roughness: 0.28,
    metalness: 0.65,
  }),

  steel: new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.50,
    metalness: 0.75,
  }),

  paintedMetal: new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.40,
    metalness: 0.60,
  }),

  glass: new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.05,
    metalness: 0.95,
    transparent: true,
    opacity: 0.75,
  }),

  markingYellow: new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.5,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  }),

  markingWhite: new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.5,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  }),

  // --------------------------------------------------------
  // NATURAL ENVIRONMENT
  // --------------------------------------------------------
  wood: new THREE.MeshStandardMaterial({
    color: 0x5c4033,
    roughness: 0.90,
    metalness: 0.0,
  }),

  rock: new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.95,
    metalness: 0.02,
    flatShading: true,
  }),

  sand: new THREE.MeshStandardMaterial({
    color: 0xd4b996,
    roughness: 0.95,
    metalness: 0.0,
  }),

  mud: new THREE.MeshStandardMaterial({
    color: 0x3b3024,
    roughness: 0.85,
    metalness: 0.0,
  }),
  
  // --------------------------------------------------------
  // WATER & HYDROLOGY
  // --------------------------------------------------------
  waterOcean: new THREE.MeshStandardMaterial({
    color: 0x0369a1,
    roughness: 0.10,
    metalness: 0.85,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  }),

  waterFresh: new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.15,
    metalness: 0.80,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  }),

  foam: new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.80,
    transparent: true,
    opacity: 0.60,
  })
};

// Extracted procedural facade colors for buildings
export const FACADE_COLORS = [
  0x1e293b, 0x334155, 0x475569, 0x64748b, // Slate tones
  0x78350f, 0x92400e, // Warm tones
  0xfef3c7, 0xe7e5e4, 0xd6d3d1, // Light stones
  0x0f172a, 0x1e3a5f, 0x44403c, // Corporate darks
] as const;

export const GLASS_COLORS = [
  0x38bdf8, 0x60a5fa, 0x22d3ee, 0x0ea5e9, 0x6366f1, 0x94a3b8
] as const;
