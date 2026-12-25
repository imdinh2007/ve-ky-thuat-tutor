import * as THREE from 'three';
import { computeBoundsTree, disposeBoundsTree, acceleratedRaycast } from 'three-mesh-bvh';
import type { BlueprintSegment, BlueprintSpec, BlueprintViewId, ViewFrame } from '../types/drafting';
import type { SolidSpec } from '../types/solid';
import { buildBaseSolidGeometry } from './csgBuilder';
import { extractCleanBoundaryEdges } from './cleanEdges';

// Attach BVH acceleration methods idempotently
const proto = THREE.BufferGeometry.prototype as unknown as Record<string, unknown>;
if (!proto.computeBoundsTree) {
  proto.computeBoundsTree = computeBoundsTree;
  proto.disposeBoundsTree = disposeBoundsTree;
}
(THREE.Mesh.prototype as unknown as Record<string, unknown>).raycast = acceleratedRaycast;

export interface ProjectedViewData {
  view: 'P1' | 'P2' | 'P3';
  width: number;
  height: number;
  segments: BlueprintSegment[];
  gridX: number[];
  gridY: number[];
}

function quantize(v: number, eps = 0.05): number {
  return Math.round(v / eps) * eps;
}

function uniqueSorted(values: number[], tol = 0.35): number[] {
  const sorted = [...values].sort((a, b) => a - b);
  const out: number[] = [];
  for (const v of sorted) {
    if (out.length === 0 || Math.abs(v - out[out.length - 1]) > tol) {
      out.push(Number(v.toFixed(2)));
    }
  }
  return out;
}

interface Seg2D {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  p1w: THREE.Vector3;
  p2w: THREE.Vector3;
}

function projectPoint(p: THREE.Vector3, box: THREE.Box3, view: 'P1' | 'P2' | 'P3'): [number, number] {
  if (view === 'P1') {
    // Front view (+Z -> -Z): u = x - minX, v = maxY - y
    return [p.x - box.min.x, box.max.y - p.y];
  }
  if (view === 'P2') {
    // Top view (+Y -> -Y): u = x - minX, v = z - minZ (back at top, front at bottom)
    return [p.x - box.min.x, p.z - box.min.z];
  }
  // Left-side view P3 (-X -> +X): u = z - minZ (back at left, front at right), v = maxY - y
  return [p.z - box.min.z, box.max.y - p.y];
}

function segment2DIntersectionParam(a: Seg2D, b: Seg2D): number | null {
  const rX = a.x2 - a.x1;
  const rY = a.y2 - a.y1;
  const sX = b.x2 - b.x1;
  const sY = b.y2 - b.y1;
  const denom = rX * sY - rY * sX;
  if (Math.abs(denom) < 1e-6) return null;
  const qpx = b.x1 - a.x1;
  const qpy = b.y1 - a.y1;
  const t = (qpx * sY - qpy * sX) / denom;
  const u = (qpx * rY - qpy * rX) / denom;
  if (t > 0.005 && t < 0.995 && u >= -0.005 && u <= 1.005) {
    return t;
  }
  return null;
}

function mergeCollinearSegments(segs: BlueprintSegment[]): BlueprintSegment[] {
  // Canonicalize endpoints and deduplicate / merge collinear segments preferring 'solid' over 'dashed'
  const groups = new Map<string, { nx: number; ny: number; d: number; dirX: number; dirY: number; items: { t1: number; t2: number; style: 'solid' | 'dashed' }[] }>();

  const out: BlueprintSegment[] = [];
  for (const s of segs) {
    const dx = s.x2 - s.x1;
    const dy = s.y2 - s.y1;
    const len = Math.hypot(dx, dy);
    if (len < 0.25) continue;
    let ux = dx / len;
    let uy = dy / len;
    if (ux < -1e-4 || (Math.abs(ux) <= 1e-4 && uy < 0)) {
      ux = -ux;
      uy = -uy;
    }
    const nx = -uy;
    const ny = ux;
    const d = nx * s.x1 + ny * s.y1;
    const key = `${Math.round(nx * 50)}_${Math.round(ny * 50)}_${Math.round(d * 2)}`;
    const t1 = ux * s.x1 + uy * s.y1;
    const t2 = ux * s.x2 + uy * s.y2;
    const a = Math.min(t1, t2);
    const b = Math.max(t1, t2);
    if (!groups.has(key)) {
      groups.set(key, { nx, ny, d, dirX: ux, dirY: uy, items: [] });
    }
    groups.get(key)!.items.push({ t1: a, t2: b, style: s.style === 'dashed' ? 'dashed' : 'solid' });
  }

  for (const g of groups.values()) {
    // Collect event coordinates
    const coords = uniqueSorted(
      g.items.flatMap((it) => [it.t1, it.t2]),
      0.18,
    );
    const atomic: { a: number; b: number; style: 'solid' | 'dashed' }[] = [];
    for (let i = 0; i < coords.length - 1; i++) {
      const a = coords[i];
      const b = coords[i + 1];
      if (b - a < 0.25) continue;
      const mid = (a + b) / 2;
      let hasSolid = false;
      let hasDashed = false;
      for (const it of g.items) {
        if (mid >= it.t1 - 0.15 && mid <= it.t2 + 0.15) {
          if (it.style === 'solid') hasSolid = true;
          else hasDashed = true;
        }
      }
      if (!hasSolid && !hasDashed) continue;
      atomic.push({ a, b, style: hasSolid ? 'solid' : 'dashed' });
    }
    // Merge adjacent atomic spans of same style
    const merged: { a: number; b: number; style: 'solid' | 'dashed' }[] = [];
    for (const sp of atomic) {
      const last = merged[merged.length - 1];
      if (last && last.style === sp.style && Math.abs(last.b - sp.a) < 0.25) {
        last.b = sp.b;
      } else {
        merged.push({ ...sp });
      }
    }
    for (const m of merged) {
      const x1 = g.dirX * m.a + g.nx * g.d;
      const y1 = g.dirY * m.a + g.ny * g.d;
      const x2 = g.dirX * m.b + g.nx * g.d;
      const y2 = g.dirY * m.b + g.ny * g.d;
      out.push({
        x1: Number(x1.toFixed(2)),
        y1: Number(y1.toFixed(2)),
        x2: Number(x2.toFixed(2)),
        y2: Number(y2.toFixed(2)),
        style: m.style,
      });
    }
  }
  return out;
}

/** Extract true crease edges + silhouette edges for curved surfaces and classify visible vs hidden via raycasting */
export function projectGeometryTo2D(
  geometry: THREE.BufferGeometry,
  view: 'P1' | 'P2' | 'P3',
  edgeThresholdDeg = 18,
): ProjectedViewData {
  geometry.computeBoundingBox();
  const box = geometry.boundingBox!.clone();
  const size = box.getSize(new THREE.Vector3());

  const width = view === 'P3' ? size.z : size.x;
  const height = view === 'P2' ? size.z : size.y;

  // Build raycast mesh with BVH
  const rcGeom = geometry.clone();
  (rcGeom as unknown as { computeBoundsTree: () => void }).computeBoundsTree();
  const rcMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const rcMesh = new THREE.Mesh(rcGeom, rcMat);
  rcMesh.updateMatrixWorld();
  const raycaster = new THREE.Raycaster();

  // View origin direction (ray travels from camera toward solid)
  const viewDir =
    view === 'P1'
      ? new THREE.Vector3(0, 0, -1) // looking from +Z toward -Z
      : view === 'P2'
        ? new THREE.Vector3(0, -1, 0) // looking from +Y toward -Y
        : new THREE.Vector3(1, 0, 0); // looking from -X toward +X

  const camDist = Math.max(size.x, size.y, size.z, 40) * 3;
  const fromCamera = viewDir.clone().negate();

  // Extract clean crease + silhouette edges with coplanar T-junction cancellation
  const rawSegs: Seg2D[] = [];
  const pushWorldEdge = (a: THREE.Vector3, b: THREE.Vector3) => {
    const [x1, y1] = projectPoint(a, box, view);
    const [x2, y2] = projectPoint(b, box, view);
    if (Math.hypot(x2 - x1, y2 - y1) < 0.25) return;
    rawSegs.push({ x1, y1, x2, y2, p1w: a.clone(), p2w: b.clone() });
  };

  const cleanEdges = extractCleanBoundaryEdges(geometry, edgeThresholdDeg, fromCamera);
  for (const edge of cleanEdges) {
    pushWorldEdge(edge.a, edge.b);
  }

  // Classify each segment by splitting at 2D crossings and raycasting midpoints
  const classified: BlueprintSegment[] = [];
  const depthBias = 0.45; // tolerance so edge on front face isn't self-occluded

  const isPointVisible = (worldPt: THREE.Vector3): boolean => {
    const origin = worldPt.clone().addScaledVector(fromCamera, camDist);
    raycaster.set(origin, viewDir);
    const hits = raycaster.intersectObject(rcMesh, false);
    if (hits.length === 0) return true;
    const distToPt = origin.distanceTo(worldPt);
    return hits[0].distance >= distToPt - depthBias;
  };

  for (let i = 0; i < rawSegs.length; i++) {
    const seg = rawSegs[i];
    const params: number[] = [0, 1];
    for (let j = 0; j < rawSegs.length; j++) {
      if (i === j) continue;
      const t = segment2DIntersectionParam(seg, rawSegs[j]);
      if (t !== null) params.push(t);
    }
    params.sort((a, b) => a - b);
    const uniqParams = uniqueSorted(params, 0.015);
    for (let k = 0; k < uniqParams.length - 1; k++) {
      const t0 = uniqParams[k];
      const t1 = uniqParams[k + 1];
      if (t1 - t0 < 0.01) continue;
      const tm = (t0 + t1) / 2;
      const midWorld = new THREE.Vector3().lerpVectors(seg.p1w, seg.p2w, tm);
      const visible = isPointVisible(midWorld);
      classified.push({
        x1: quantize(seg.x1 + (seg.x2 - seg.x1) * t0),
        y1: quantize(seg.y1 + (seg.y2 - seg.y1) * t0),
        x2: quantize(seg.x1 + (seg.x2 - seg.x1) * t1),
        y2: quantize(seg.y1 + (seg.y2 - seg.y1) * t1),
        style: visible ? 'solid' : 'dashed',
      });
    }
  }

  (rcGeom as unknown as { disposeBoundsTree: () => void }).disposeBoundsTree();
  rcGeom.dispose();
  rcMat.dispose();

  const merged = mergeCollinearSegments(classified);

  const gx = uniqueSorted(
    merged.flatMap((s) => [s.x1, s.x2]),
    0.4,
  );
  const gy = uniqueSorted(
    merged.flatMap((s) => [s.y1, s.y2]),
    0.4,
  );

  return {
    view,
    width: Number(width.toFixed(2)),
    height: Number(height.toFixed(2)),
    segments: merged,
    gridX: gx,
    gridY: gy,
  };
}

/** Build a complete 1st-angle 3-view BlueprintSpec directly from any SolidSpec */
export function buildBlueprintFromSolid(
  solid: SolidSpec,
  options: {
    targetView: BlueprintViewId;
    pxPerUnit?: number;
    gap?: number;
    showDottedGrid?: boolean;
    noGridDefault?: boolean;
  },
): BlueprintSpec {
  const geom = buildBaseSolidGeometry(solid);
  const p1 = projectGeometryTo2D(geom, 'P1');
  const p2 = projectGeometryTo2D(geom, 'P2');
  const p3 = projectGeometryTo2D(geom, 'P3');

  const scale = options.pxPerUnit ?? 5;
  const gap = options.gap ?? 56;
  const padLeft = 64;
  const padTop = 58;

  const wP1 = p1.width * scale;
  const hP1 = p1.height * scale;
  const hP2 = p2.height * scale;
  const wP3 = p3.width * scale;

  const originX = padLeft + wP1 + gap;
  const originY = padTop + hP1 + gap;

  const p1Frame: ViewFrame = {
    id: 'P1',
    label: 'P₁ — Hình chiếu đứng',
    x: originX - gap - wP1,
    y: originY - gap - hP1,
    width: wP1,
    height: hP1,
    gridX: p1.gridX.map((v) => v * scale),
    gridY: p1.gridY.map((v) => v * scale),
    isTarget: options.targetView === 'P1',
  };

  const p2Frame: ViewFrame = {
    id: 'P2',
    label: 'P₂ — Hình chiếu bằng',
    x: originX - gap - wP1,
    y: originY + gap,
    width: wP1,
    height: hP2,
    gridX: uniqueSorted([...p1.gridX, ...p2.gridX]).map((v) => v * scale),
    gridY: uniqueSorted([...p2.gridY, ...p3.gridX]).map((v) => v * scale),
    isTarget: options.targetView === 'P2',
    showDottedGrid: options.showDottedGrid && options.targetView === 'P2' && !options.noGridDefault,
  };

  const p3Frame: ViewFrame = {
    id: 'P3',
    label: 'P₃ — Hình chiếu cạnh',
    x: originX + gap,
    y: originY - gap - hP1,
    width: wP3,
    height: hP1,
    gridX: uniqueSorted([...p3.gridX, ...p2.gridY]).map((v) => v * scale),
    gridY: uniqueSorted([...p1.gridY, ...p3.gridY]).map((v) => v * scale),
    isTarget: options.targetView === 'P3',
    showDottedGrid: options.showDottedGrid && options.targetView === 'P3' && !options.noGridDefault,
  };

  const mapSegs = (segs: BlueprintSegment[], frame: ViewFrame, isSol: boolean): BlueprintSegment[] =>
    segs.map((s, idx) => ({
      id: `${frame.id}_${isSol ? 'sol' : 'giv'}_${idx}`,
      x1: Number((frame.x + s.x1 * scale).toFixed(2)),
      y1: Number((frame.y + s.y1 * scale).toFixed(2)),
      x2: Number((frame.x + s.x2 * scale).toFixed(2)),
      y2: Number((frame.y + s.y2 * scale).toFixed(2)),
      style: s.style,
      isSolution: isSol,
    }));

  const givenSegments: BlueprintSegment[] = [];
  const solutionSegments: BlueprintSegment[] = [];

  if (options.targetView === 'P3') {
    givenSegments.push(...mapSegs(p1.segments, p1Frame, false));
    givenSegments.push(...mapSegs(p2.segments, p2Frame, false));
    solutionSegments.push(...mapSegs(p3.segments, p3Frame, true));
  } else if (options.targetView === 'P2') {
    givenSegments.push(...mapSegs(p1.segments, p1Frame, false));
    givenSegments.push(...mapSegs(p3.segments, p3Frame, false));
    solutionSegments.push(...mapSegs(p2.segments, p2Frame, true));
  } else {
    givenSegments.push(...mapSegs(p2.segments, p2Frame, false));
    givenSegments.push(...mapSegs(p3.segments, p3Frame, false));
    solutionSegments.push(...mapSegs(p1.segments, p1Frame, true));
  }

  const totalW = originX + gap + wP3 + 64;
  const totalH = originY + gap + hP2 + 64;
  const axisExtent = Math.max(wP1, hP1, hP2, wP3) + gap + 36;

  return {
    width: totalW,
    height: totalH,
    axesOrigin: { x: originX, y: originY },
    showMiterLine: true,
    axisExtent,
    pxPerUnit: scale,
    views: [p1Frame, p2Frame, p3Frame],
    givenSegments,
    solutionSegments,
    targetView: options.targetView,
  };
}
