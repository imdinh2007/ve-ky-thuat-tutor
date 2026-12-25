import * as THREE from 'three';
import { ADDITION, Brush, Evaluator, INTERSECTION, SUBTRACTION } from 'three-bvh-csg';
import type { CutMode, SolidOp, SolidPrimitive, SolidSpec, Vec2 } from '../types/solid';
import { buildCleanEdgesGeometry } from './cleanEdges';

export interface ClippedSolidResult {
  geometry: THREE.BufferGeometry;
  edges: THREE.BufferGeometry;
  ghostGeometry: THREE.BufferGeometry | null;
  ghostEdges: THREE.BufferGeometry | null;
  bounds: THREE.Box3;
  center: THREE.Vector3;
  size: THREE.Vector3;
  /** Group index for solid faces (0) vs cut-cap hatch faces (1) */
  hasCutCap: boolean;
}

const evaluator = new Evaluator();
evaluator.attributes = ['position', 'normal', 'uv'];

/** Normalize any Three.js BufferGeometry so three-bvh-csg always receives clean position, normal, uv */
function normalizeGeometry(geom: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = geom.index ? geom.toNonIndexed() : geom.clone();
  if (!g.getAttribute('normal')) {
    g.computeVertexNormals();
  }
  const pos = g.getAttribute('position');
  if (!g.getAttribute('uv')) {
    const uvs = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uvs[i * 2] = pos.getX(i) * 0.05;
      uvs[i * 2 + 1] = pos.getY(i) * 0.05;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  }
  // Remove any stray attributes (color, tangent, etc.) so CSG buffers match exactly
  for (const key of Object.keys(g.attributes)) {
    if (key !== 'position' && key !== 'normal' && key !== 'uv') {
      g.deleteAttribute(key);
    }
  }
  g.clearGroups();
  return g;
}

function makeShapeFromVec2(points: Vec2[], holes?: Vec2[][]): THREE.Shape {
  const shape = new THREE.Shape();
  if (points.length === 0) return shape;
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    shape.lineTo(points[i][0], points[i][1]);
  }
  shape.closePath();

  if (holes) {
    for (const h of holes) {
      if (h.length < 3) continue;
      const path = new THREE.Path();
      path.moveTo(h[0][0], h[0][1]);
      for (let i = 1; i < h.length; i++) {
        path.lineTo(h[i][0], h[i][1]);
      }
      path.closePath();
      shape.holes.push(path);
    }
  }
  return shape;
}

export function buildPrimitiveGeometry(prim: SolidPrimitive): THREE.BufferGeometry {
  switch (prim.kind) {
    case 'box': {
      return new THREE.BoxGeometry(prim.width, prim.height, prim.depth);
    }
    case 'cylinder': {
      return new THREE.CylinderGeometry(
        prim.radiusTop,
        prim.radiusBottom,
        prim.height,
        prim.radialSegments ?? 48,
      );
    }
    case 'cone': {
      return new THREE.ConeGeometry(prim.radius, prim.height, prim.radialSegments ?? 48);
    }
    case 'prism': {
      // Regular N-sided prism aligned along Y
      return new THREE.CylinderGeometry(prim.radius, prim.radius, prim.height, prim.sides);
    }
    case 'rotatedSquarePrism': {
      // Square rotated 45 deg around Y so vertices sit on +/-X and +/-Z axes
      const g = new THREE.CylinderGeometry(prim.diagonalHalf, prim.diagonalHalf, prim.height, 4);
      // CylinderGeometry(4) already places vertices at 0, 90, 180, 270 deg in XZ!
      return g;
    }
    case 'wedge': {
      const shape = makeShapeFromVec2(prim.points);
      const extrude = new THREE.ExtrudeGeometry(shape, {
        depth: prim.depth,
        bevelEnabled: false,
      });
      extrude.translate(0, 0, -prim.depth / 2);
      if (prim.axis === 'x') {
        extrude.rotateY(Math.PI / 2);
      } else if (prim.axis === 'y') {
        extrude.rotateX(-Math.PI / 2);
      }
      return extrude;
    }
    case 'extrude': {
      const shape = makeShapeFromVec2(prim.points, prim.holes);
      const extrude = new THREE.ExtrudeGeometry(shape, {
        depth: prim.depth,
        bevelEnabled: false,
        curveSegments: 32,
      });
      if (prim.center !== false) {
        extrude.translate(0, 0, -prim.depth / 2);
      }
      if (prim.axis === 'x') {
        extrude.rotateY(Math.PI / 2);
      } else if (prim.axis === 'y') {
        extrude.rotateX(-Math.PI / 2);
      }
      return extrude;
    }
    case 'archTunnel': {
      const r = prim.radius;
      const h = prim.baseHeight;
      const shape = new THREE.Shape();
      shape.moveTo(-r, 0);
      shape.lineTo(-r, h);
      shape.absarc(0, h, r, Math.PI, 0, true);
      shape.lineTo(r, 0);
      shape.closePath();
      const extrude = new THREE.ExtrudeGeometry(shape, {
        depth: prim.length,
        bevelEnabled: false,
        curveSegments: 36,
      });
      extrude.translate(0, 0, -prim.length / 2);
      if (prim.axis === 'x') {
        extrude.rotateY(Math.PI / 2);
      } else if (prim.axis === 'y') {
        extrude.rotateX(-Math.PI / 2);
      }
      return extrude;
    }
    case 'coneDrill': {
      const r = prim.radius;
      const tipAngleRad = ((prim.tipAngleDeg ?? 118) * Math.PI) / 180;
      const coneH = r / Math.tan(tipAngleRad / 2);
      const cyl = new THREE.CylinderGeometry(r, r, prim.cylLength, 36);
      cyl.translate(0, prim.cylLength / 2, 0);
      const tip = new THREE.ConeGeometry(r, coneH, 36);
      tip.rotateX(Math.PI);
      tip.translate(0, -coneH / 2, 0);
      const b1 = new Brush(normalizeGeometry(cyl));
      const b2 = new Brush(normalizeGeometry(tip));
      b1.updateMatrixWorld();
      b2.updateMatrixWorld();
      evaluator.useGroups = false;
      const merged = evaluator.evaluate(b1, b2, ADDITION);
      const g = merged.geometry.clone();
      cyl.dispose();
      tip.dispose();
      b1.geometry.dispose();
      b2.geometry.dispose();
      if (prim.axis === 'x') {
        g.rotateZ(-Math.PI / 2);
      } else if (prim.axis === 'z') {
        g.rotateX(Math.PI / 2);
      }
      return g;
    }
  }
}

export function buildSolidOpGeometry(op: SolidOp): THREE.BufferGeometry {
  const geom = normalizeGeometry(buildPrimitiveGeometry(op.primitive));
  const mat = new THREE.Matrix4();
  const pos = new THREE.Vector3(...(op.position ?? [0, 0, 0]));
  const euler = new THREE.Euler(...(op.rotation ?? [0, 0, 0]));
  const quat = new THREE.Quaternion().setFromEuler(euler);
  const scale = new THREE.Vector3(1, 1, 1);
  mat.compose(pos, quat, scale);
  geom.applyMatrix4(mat);
  return geom;
}

const baseSolidCache = new Map<string, THREE.BufferGeometry>();

export function buildBaseSolidGeometry(spec: SolidSpec): THREE.BufferGeometry {
  const cacheKey = `${spec.id}::${JSON.stringify(spec.operations)}`;
  const cached = baseSolidCache.get(cacheKey);
  if (cached) return cached;

  if (spec.operations.length === 0) {
    return normalizeGeometry(new THREE.BoxGeometry(20, 20, 20));
  }

  let accBrush: Brush | null = null;
  evaluator.useGroups = false;

  for (const op of spec.operations) {
    const geom = buildSolidOpGeometry(op);
    const brush = new Brush(geom);
    brush.updateMatrixWorld();

    if (!accBrush) {
      accBrush = brush;
      continue;
    }

    const csgOp =
      op.op === 'add' ? ADDITION : op.op === 'subtract' ? SUBTRACTION : INTERSECTION;
    const prev = accBrush;
    const result: Brush = evaluator.evaluate(accBrush, brush, csgOp);
    result.updateMatrixWorld();
    prev.geometry.dispose();
    brush.geometry.dispose();
    accBrush = result;
  }

  const finalGeom = accBrush ? accBrush.geometry : normalizeGeometry(new THREE.BoxGeometry(20, 20, 20));
  finalGeom.computeVertexNormals();
  finalGeom.computeBoundingBox();

  // Bound cache size
  if (baseSolidCache.size > 40) {
    const firstKey = baseSolidCache.keys().next().value;
    if (firstKey) {
      baseSolidCache.get(firstKey)?.dispose();
      baseSolidCache.delete(firstKey);
    }
  }
  baseSolidCache.set(cacheKey, finalGeom);
  return finalGeom;
}

/** Build a single primitive feature highlight mesh for 2D <-> 3D bidirectional sync */
export function buildFeatureHighlightGeometry(spec: SolidSpec, featureId: string): THREE.BufferGeometry | null {
  const ops = spec.operations.filter((o) => o.featureId === featureId);
  if (ops.length === 0) return null;
  let acc: Brush | null = null;
  evaluator.useGroups = false;
  for (const op of ops) {
    const g = buildSolidOpGeometry(op);
    const b = new Brush(g);
    b.updateMatrixWorld();
    if (!acc) {
      acc = b;
    } else {
      const prev = acc;
      acc = evaluator.evaluate(acc, b, ADDITION);
      prev.geometry.dispose();
      b.geometry.dispose();
    }
  }
  return acc ? acc.geometry : null;
}

/** Build world-space triplanar 45° TCVN cross-hatch material for CSG cut caps */
export function createHatchCapMaterial(spacing = 4.2): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uColorBg: { value: new THREE.Color('#ffffff') },
      uColorLine: { value: new THREE.Color('#0f172a') },
      uSpacing: { value: spacing },
      uThickness: { value: 0.085 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColorBg;
      uniform vec3 uColorLine;
      uniform float uSpacing;
      uniform float uThickness;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      void main() {
        vec3 n = abs(normalize(vWorldNormal));
        float coord;
        if (n.z >= n.x && n.z >= n.y) {
          // XY plane (front cut face)
          coord = (vWorldPos.x + vWorldPos.y) / uSpacing;
        } else if (n.x >= n.y && n.x >= n.z) {
          // YZ plane (side cut face)
          coord = (vWorldPos.z + vWorldPos.y) / uSpacing;
        } else {
          // XZ plane (top cut face)
          coord = (vWorldPos.x + vWorldPos.z) / uSpacing;
        }
        float f = abs(fract(coord) - 0.5);
        float fw = max(fwidth(coord), 0.015);
        float line = 1.0 - smoothstep(uThickness - fw, uThickness + fw, f);
        vec3 col = mix(uColorBg, uColorLine, line);
        // Subtle directional shading so perpendicular cut faces remain distinct
        float shade = 0.94 + 0.06 * abs(dot(normalize(vWorldNormal), normalize(vec3(0.4, 0.7, 0.6))));
        gl_FragColor = vec4(col * shade, 1.0);
      }
    `,
  });
}

/** Build face-role pedagogical shader ("Tô màu theo mặt") */
export function createFaceColorMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uFrontColor: { value: new THREE.Color('#93c5fd') }, // Cobalt tint (P1)
      uTopColor: { value: new THREE.Color('#fcd34d') },   // Amber tint (P2)
      uSideColor: { value: new THREE.Color('#5eead4') },  // Teal tint (P3)
      uSlopeColor: { value: new THREE.Color('#a5b4fc') }, // Indigo tint (Mặt nghiêng / cong)
      uLightDir: { value: new THREE.Vector3(0.55, 0.85, 0.65).normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalWorld;
      void main() {
        vNormalWorld = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uFrontColor;
      uniform vec3 uTopColor;
      uniform vec3 uSideColor;
      uniform vec3 uSlopeColor;
      uniform vec3 uLightDir;
      varying vec3 vNormalWorld;
      void main() {
        vec3 n = normalize(vNormalWorld);
        vec3 a = abs(n);
        vec3 baseCol = uSlopeColor;
        if (a.z > 0.96) {
          baseCol = uFrontColor;
        } else if (a.y > 0.96) {
          baseCol = uTopColor;
        } else if (a.x > 0.96) {
          baseCol = uSideColor;
        }
        float diff = max(dot(n, uLightDir), 0.0) * 0.42 + 0.58;
        float rim = max(dot(n, vec3(-0.6, 0.3, -0.5)), 0.0) * 0.14;
        gl_FragColor = vec4(baseCol * (diff + rim), 1.0);
      }
    `,
  });
}

function buildWavyLocalCutter(center: [number, number, number], size: [number, number, number]): THREE.BufferGeometry {
  const [sx, sy, sz] = size;
  const hw = sx / 2;
  const hh = sy / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hh);
  shape.lineTo(hw, -hh);
  // Wavy right edge
  const segs = 12;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const y = -hh + t * sy;
    const x = hw + Math.sin(t * Math.PI * 3.5) * 2.2;
    shape.lineTo(x, y);
  }
  shape.lineTo(-hw, hh);
  shape.closePath();
  const ext = new THREE.ExtrudeGeometry(shape, { depth: sz, bevelEnabled: false });
  ext.translate(center[0], center[1], center[2] - sz / 2);
  return normalizeGeometry(ext);
}

const clippedSolidCache = new Map<string, ClippedSolidResult>();

export function buildClippedSolid(
  spec: SolidSpec,
  cutMode: CutMode,
  cutOffset: number, // normalized -1..1
  solidMaterial: THREE.Material,
  hatchCapMaterial: THREE.Material,
): ClippedSolidResult {
  const baseGeom = buildBaseSolidGeometry(spec);
  baseGeom.computeBoundingBox();
  const bounds = baseGeom.boundingBox!.clone();
  const center = bounds.getCenter(new THREE.Vector3());
  const size = bounds.getSize(new THREE.Vector3());

  const roundedOffset = Math.round(cutOffset * 50) / 50;
  const cacheKey = `${spec.id}::${cutMode}::${roundedOffset}::${JSON.stringify(spec.operations.length)}`;
  const cached = clippedSolidCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  if (cutMode === 'none') {
    const cloned = baseGeom.clone();
    const result: ClippedSolidResult = {
      geometry: cloned,
      edges: buildCleanEdgesGeometry(cloned, 18),
      ghostGeometry: null,
      ghostEdges: null,
      bounds,
      center,
      size,
      hasCutCap: false,
    };
    return result;
  }

  const big = Math.max(size.x, size.y, size.z, 100) * 4;
  let cutterGeom: THREE.BufferGeometry;

  if (cutMode === 'full-front') {
    // Cut front half along Z > cutZ
    const cutZ = center.z + roundedOffset * (size.z * 0.48);
    cutterGeom = new THREE.BoxGeometry(big, big, big);
    cutterGeom.translate(center.x, center.y, cutZ + big / 2);
  } else if (cutMode === 'half-quarter') {
    // Remove front-right quarter (x > centerX && z > centerZ) -> TCVN half-section cutaway!
    const cutX = center.x + roundedOffset * (size.x * 0.25);
    const cutZ = center.z;
    cutterGeom = new THREE.BoxGeometry(big, big, big);
    cutterGeom.translate(cutX + big / 2, center.y, cutZ + big / 2);
  } else if (cutMode === 'slice-x') {
    // Slice plane perpendicular to X axis (e.g. A-A or B-B) removing x > cutX
    const cutX = center.x + roundedOffset * (size.x * 0.48);
    cutterGeom = new THREE.BoxGeometry(big, big, big);
    cutterGeom.translate(cutX + big / 2, center.y, center.z);
  } else if (cutMode === 'slice-z') {
    const cutZ = center.z + roundedOffset * (size.z * 0.48);
    cutterGeom = new THREE.BoxGeometry(big, big, big);
    cutterGeom.translate(center.x, center.y, cutZ + big / 2);
  } else if (cutMode === 'local-wavy') {
    const box = spec.localCutBox ?? {
      center: [center.x - size.x * 0.12, center.y + size.y * 0.05, center.z + size.z * 0.26],
      size: [size.x * 0.46, size.y * 0.85, size.z * 0.62],
    };
    const shiftX = roundedOffset * (size.x * 0.12);
    cutterGeom = buildWavyLocalCutter(
      [box.center[0] + shiftX, box.center[1], box.center[2]],
      box.size,
    );
  } else {
    // custom: diagonal plane slice rotated slightly around Y
    const cutZ = center.z + roundedOffset * (size.z * 0.45);
    cutterGeom = new THREE.BoxGeometry(big, big, big);
    cutterGeom.translate(center.x, center.y, cutZ + big / 2);
  }

  const solidBrush = new Brush(normalizeGeometry(baseGeom), solidMaterial);
  const cutterBrush = new Brush(normalizeGeometry(cutterGeom), hatchCapMaterial);
  solidBrush.updateMatrixWorld();
  cutterBrush.updateMatrixWorld();

  evaluator.useGroups = true;
  const cutMesh = evaluator.evaluate(solidBrush, cutterBrush, SUBTRACTION);

  // Also compute ghost wireframe of removed portion
  let ghostGeometry: THREE.BufferGeometry | null = null;
  let ghostEdges: THREE.BufferGeometry | null = null;
  try {
    evaluator.useGroups = false;
    const solidBrush2 = new Brush(normalizeGeometry(baseGeom));
    const cutterBrush2 = new Brush(normalizeGeometry(cutterGeom));
    solidBrush2.updateMatrixWorld();
    cutterBrush2.updateMatrixWorld();
    const removed = evaluator.evaluate(solidBrush2, cutterBrush2, INTERSECTION);
    ghostGeometry = removed.geometry;
    ghostEdges = buildCleanEdgesGeometry(ghostGeometry, 20);
    solidBrush2.geometry.dispose();
    cutterBrush2.geometry.dispose();
  } catch {
    ghostGeometry = null;
    ghostEdges = null;
  }

  solidBrush.geometry.dispose();
  cutterBrush.geometry.dispose();
  cutterGeom.dispose();

  const outGeom = cutMesh.geometry;
  // Normalize material group indices so 0 = solid, 1 = hatchCap
  const matArray = Array.isArray(cutMesh.material) ? cutMesh.material : [cutMesh.material];
  if (matArray.length >= 2) {
    for (const grp of outGeom.groups) {
      const m = matArray[grp.materialIndex ?? 0];
      grp.materialIndex = m === hatchCapMaterial ? 1 : 0;
    }
  }

  const result: ClippedSolidResult = {
    geometry: outGeom,
    edges: buildCleanEdgesGeometry(outGeom, 18),
    ghostGeometry,
    ghostEdges,
    bounds,
    center,
    size,
    hasCutCap: outGeom.groups.some((g) => g.materialIndex === 1),
  };

  if (clippedSolidCache.size > 32) {
    const firstKey = clippedSolidCache.keys().next().value;
    if (firstKey) {
      const old = clippedSolidCache.get(firstKey);
      old?.geometry.dispose();
      old?.edges.dispose();
      old?.ghostGeometry?.dispose();
      old?.ghostEdges?.dispose();
      clippedSolidCache.delete(firstKey);
    }
  }
  clippedSolidCache.set(cacheKey, result);
  return result;
}
