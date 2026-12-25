import type { BlueprintHatchZone, Point2D } from '../types/drafting';

interface Seg {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export function pointInPolygon(pt: Point2D, poly: Point2D[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect =
      yi > pt.y !== yj > pt.y && pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function polygonAreaSigned(poly: Point2D[]): number {
  let area = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    area += a.x * b.y - b.x * a.y;
  }
  return area / 2;
}

/** First check semantic exercise hatch zones (solid wall vs hollow bore) */
export function findSemanticHatchZone(
  pt: Point2D,
  zones?: BlueprintHatchZone[],
): BlueprintHatchZone | null {
  if (!zones || zones.length === 0) return null;
  let best: BlueprintHatchZone | null = null;
  let bestArea = Infinity;
  for (const z of zones) {
    if (pointInPolygon(pt, z.polygon)) {
      const a = Math.abs(polygonAreaSigned(z.polygon));
      if (a < bestArea) {
        bestArea = a;
        best = z;
      }
    }
  }
  return best;
}

/** Planar Straight-Line Graph minimal closed-face detector for 1-click hatch anywhere */
export function detectClosedRegion(pt: Point2D, rawSegments: Seg[]): Point2D[] | null {
  if (rawSegments.length < 3) return null;

  // 1. Collect all segments and compute intersection parameters
  const segs = rawSegments.filter((s) => Math.hypot(s.x2 - s.x1, s.y2 - s.y1) > 1.5);
  const splitParams: number[][] = segs.map(() => [0, 1]);

  for (let i = 0; i < segs.length; i++) {
    const a = segs[i];
    const rX = a.x2 - a.x1;
    const rY = a.y2 - a.y1;
    for (let j = i + 1; j < segs.length; j++) {
      const b = segs[j];
      const sX = b.x2 - b.x1;
      const sY = b.y2 - b.y1;
      const denom = rX * sY - rY * sX;
      if (Math.abs(denom) < 1e-6) continue;
      const qpx = b.x1 - a.x1;
      const qpy = b.y1 - a.y1;
      const t = (qpx * sY - qpy * sX) / denom;
      const u = (qpx * rY - qpy * rX) / denom;
      if (t >= -0.01 && t <= 1.01 && u >= -0.01 && u <= 1.01) {
        splitParams[i].push(Math.max(0, Math.min(1, t)));
        splitParams[j].push(Math.max(0, Math.min(1, u)));
      }
    }
  }

  // Also check T-junction snaps (vertex near interior of another segment)
  const snapTol = 2.5;
  const endpoints: Point2D[] = [];
  for (const s of segs) {
    endpoints.push({ x: s.x1, y: s.y1 }, { x: s.x2, y: s.y2 });
  }
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    const dx = s.x2 - s.x1;
    const dy = s.y2 - s.y1;
    const len2 = dx * dx + dy * dy;
    if (len2 < 1e-6) continue;
    for (const ep of endpoints) {
      const t = ((ep.x - s.x1) * dx + (ep.y - s.y1) * dy) / len2;
      if (t > 0.01 && t < 0.99) {
        const px = s.x1 + t * dx;
        const py = s.y1 + t * dy;
        if (Math.hypot(ep.x - px, ep.y - py) < snapTol) {
          splitParams[i].push(t);
        }
      }
    }
  }

  // 2. Build merged vertex graph
  const vertices: Point2D[] = [];
  const getVertexId = (x: number, y: number): number => {
    for (let i = 0; i < vertices.length; i++) {
      if (Math.hypot(vertices[i].x - x, vertices[i].y - y) < 2.2) return i;
    }
    vertices.push({ x, y });
    return vertices.length - 1;
  };

  const adj = new Map<number, Set<number>>();
  const addEdge = (u: number, v: number) => {
    if (u === v) return;
    if (!adj.has(u)) adj.set(u, new Set());
    if (!adj.has(v)) adj.set(v, new Set());
    adj.get(u)!.add(v);
    adj.get(v)!.add(u);
  };

  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    const ts = [...splitParams[i]].sort((a, b) => a - b);
    const dedup: number[] = [];
    for (const t of ts) {
      if (dedup.length === 0 || t - dedup[dedup.length - 1] > 0.01) dedup.push(t);
    }
    for (let k = 0; k < dedup.length - 1; k++) {
      const p1x = s.x1 + (s.x2 - s.x1) * dedup[k];
      const p1y = s.y1 + (s.y2 - s.y1) * dedup[k];
      const p2x = s.x1 + (s.x2 - s.x1) * dedup[k + 1];
      const p2y = s.y1 + (s.y2 - s.y1) * dedup[k + 1];
      addEdge(getVertexId(p1x, p1y), getVertexId(p2x, p2y));
    }
  }

  // 3. Walk all minimal directed half-edge faces
  const adjSorted = new Map<number, number[]>();
  for (const [u, nbrs] of adj.entries()) {
    const arr = [...nbrs].sort((a, b) => {
      const angA = Math.atan2(vertices[a].y - vertices[u].y, vertices[a].x - vertices[u].x);
      const angB = Math.atan2(vertices[b].y - vertices[u].y, vertices[b].x - vertices[u].x);
      return angA - angB;
    });
    adjSorted.set(u, arr);
  }

  const visited = new Set<string>();
  let bestPoly: Point2D[] | null = null;
  let bestArea = Infinity;

  for (const [uStart, nbrs] of adjSorted.entries()) {
    for (const vStart of nbrs) {
      const startKey = `${uStart}_${vStart}`;
      if (visited.has(startKey)) continue;
      const cycle: number[] = [];
      let u = uStart;
      let v = vStart;
      let guard = 0;
      while (guard++ < 120) {
        const edgeKey = `${u}_${v}`;
        if (visited.has(edgeKey)) break;
        visited.add(edgeKey);
        cycle.push(u);
        const out = adjSorted.get(v);
        if (!out || out.length === 0) break;
        const backIdx = out.indexOf(u);
        if (backIdx === -1) break;
        // Turn right-most (CW next in screen coords where Y goes down = inner bounded face)
        const nextIdx = (backIdx + 1) % out.length;
        const next = out[nextIdx];
        u = v;
        v = next;
        if (u === uStart && v === vStart) break;
      }

      if (cycle.length >= 3 && u === uStart && v === vStart) {
        const poly = cycle.map((idx) => vertices[idx]);
        const area = polygonAreaSigned(poly);
        const absArea = Math.abs(area);
        // Ignore outer unbounded face or tiny sliver noise
        if (area > 40 && absArea < bestArea && pointInPolygon(pt, poly)) {
          bestArea = absArea;
          bestPoly = poly;
        }
      }
    }
  }

  // Fallback check opposite orientation if none found (some edge cases)
  if (!bestPoly) {
    const visited2 = new Set<string>();
    for (const [uStart, nbrs] of adjSorted.entries()) {
      for (const vStart of nbrs) {
        if (visited2.has(`${uStart}_${vStart}`)) continue;
        const cycle: number[] = [];
        let u = uStart;
        let v = vStart;
        let guard = 0;
        while (guard++ < 120) {
          const edgeKey = `${u}_${v}`;
          if (visited2.has(edgeKey)) break;
          visited2.add(edgeKey);
          cycle.push(u);
          const out = adjSorted.get(v);
          if (!out || out.length === 0) break;
          const backIdx = out.indexOf(u);
          if (backIdx === -1) break;
          const nextIdx = (backIdx - 1 + out.length) % out.length;
          const next = out[nextIdx];
          u = v;
          v = next;
          if (u === uStart && v === vStart) break;
        }
        if (cycle.length >= 3 && u === uStart && v === vStart) {
          const poly = cycle.map((idx) => vertices[idx]);
          const absArea = Math.abs(polygonAreaSigned(poly));
          if (absArea > 40 && absArea < bestArea && pointInPolygon(pt, poly)) {
            bestArea = absArea;
            bestPoly = poly;
          }
        }
      }
    }
  }

  return bestPoly;
}
