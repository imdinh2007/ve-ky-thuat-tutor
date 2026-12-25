import type { BlueprintSpec, DraftEntity, Point2D } from '../../types/drafting';

export type SnapKind = 'endpoint' | 'midpoint' | 'intersection' | 'grid' | 'angle' | 'center' | 'none';

export interface SnapResult {
  point: Point2D;
  kind: SnapKind;
  label: string;
}

interface RawSeg {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

function collectSegments(blueprint: BlueprintSpec | undefined, entities: DraftEntity[]): RawSeg[] {
  const segs: RawSeg[] = [];
  if (blueprint) {
    for (const s of blueprint.givenSegments) {
      segs.push({ x1: s.x1, y1: s.y1, x2: s.x2, y2: s.y2 });
    }
  }
  for (const e of entities) {
    if (e.type === 'line') {
      segs.push({ x1: e.x1, y1: e.y1, x2: e.x2, y2: e.y2 });
    }
  }
  return segs;
}

function intersectSegs(a: RawSeg, b: RawSeg): Point2D | null {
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
  if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
    return { x: a.x1 + t * rX, y: a.y1 + t * rY };
  }
  return null;
}

/** Magnetic snapping: endpoints > midpoints > intersections > feature grid > dot grid > 0/45/90 angle lock */
export function computeSnap(
  raw: Point2D,
  blueprint: BlueprintSpec | undefined,
  entities: DraftEntity[],
  options: {
    enabled: boolean;
    anchor?: Point2D | null;
    gridStep?: number;
    threshold?: number;
  },
): SnapResult {
  if (!options.enabled) {
    return { point: raw, kind: 'none', label: '' };
  }

  const tol = options.threshold ?? 10;
  const segs = collectSegments(blueprint, entities);

  let bestDist = tol;
  let best: SnapResult = { point: raw, kind: 'none', label: '' };

  const tryCandidate = (p: Point2D, kind: SnapKind, label: string, bonus = 0) => {
    const d = Math.hypot(p.x - raw.x, p.y - raw.y) - bonus;
    if (d < bestDist) {
      bestDist = d;
      best = { point: { x: Number(p.x.toFixed(1)), y: Number(p.y.toFixed(1)) }, kind, label };
    }
  };

  // 1. Endpoints (highest priority)
  for (const s of segs) {
    tryCandidate({ x: s.x1, y: s.y1 }, 'endpoint', 'Đỉnh', 2.4);
    tryCandidate({ x: s.x2, y: s.y2 }, 'endpoint', 'Đỉnh', 2.4);
  }
  // Circle centers & curve control points
  if (blueprint?.givenCircles) {
    for (const c of blueprint.givenCircles) {
      tryCandidate({ x: c.cx, y: c.cy }, 'center', 'Tâm', 2.2);
    }
  }
  for (const e of entities) {
    if (e.type === 'circle') tryCandidate({ x: e.cx, y: e.cy }, 'center', 'Tâm', 2.2);
    if (e.type === 'curve') {
      for (const p of e.points) tryCandidate(p, 'endpoint', 'Điểm', 2.0);
    }
  }

  // 2. Key points
  if (blueprint?.keyPoints) {
    for (const kp of blueprint.keyPoints) {
      tryCandidate({ x: kp.x, y: kp.y }, 'intersection', kp.label, 2.5);
    }
  }

  // 3. Midpoints
  for (const s of segs) {
    tryCandidate({ x: (s.x1 + s.x2) / 2, y: (s.y1 + s.y2) / 2 }, 'midpoint', 'Trung điểm', 1.2);
  }

  // 4. Line-line intersections (limit for speed)
  if (segs.length <= 80) {
    for (let i = 0; i < segs.length; i++) {
      for (let j = i + 1; j < segs.length; j++) {
        const hit = intersectSegs(segs[i], segs[j]);
        if (hit) tryCandidate(hit, 'intersection', 'Giao điểm', 1.8);
      }
    }
  }

  // 5. Feature-aligned dotted grid intersections inside target / blueprint frames
  if (blueprint) {
    for (const v of blueprint.views) {
      if (!v.gridX || !v.gridY) continue;
      if (
        raw.x < v.x - tol ||
        raw.x > v.x + v.width + tol ||
        raw.y < v.y - tol ||
        raw.y > v.y + v.height + tol
      ) {
        continue;
      }
      for (const gx of v.gridX) {
        const wx = v.x + gx;
        if (Math.abs(wx - raw.x) > tol) continue;
        for (const gy of v.gridY) {
          const wy = v.y + gy;
          if (Math.abs(wy - raw.y) > tol) continue;
          tryCandidate({ x: wx, y: wy }, 'grid', 'Lưới BT', 1.6);
        }
      }
    }
  }

  if (best.kind !== 'none') return best;

  // 6. Angle lock (0° / 45° / 90°) relative to anchor point when dragging a line
  if (options.anchor) {
    const dx = raw.x - options.anchor.x;
    const dy = raw.y - options.anchor.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 6) {
      const ang = Math.atan2(dy, dx);
      const step = Math.PI / 4; // 45 deg
      const nearest = Math.round(ang / step) * step;
      if (Math.abs(ang - nearest) < 0.14) {
        const deg = Math.round(((nearest * 180) / Math.PI + 360) % 180);
        const label = deg === 0 ? '0°' : deg === 90 ? '90°' : `${deg}°`;
        return {
          point: {
            x: Number((options.anchor.x + Math.cos(nearest) * dist).toFixed(1)),
            y: Number((options.anchor.y + Math.sin(nearest) * dist).toFixed(1)),
          },
          kind: 'angle',
          label,
        };
      }
    }
  }

  // 7. Gentle background dot-grid snap
  const step = options.gridStep ?? 10;
  const gx = Math.round(raw.x / step) * step;
  const gy = Math.round(raw.y / step) * step;
  if (Math.hypot(gx - raw.x, gy - raw.y) <= Math.min(tol, step * 0.45)) {
    return { point: { x: gx, y: gy }, kind: 'grid', label: 'Lưới' };
  }

  return best;
}

/** Generate clean smooth SVG path string through control points (Catmull-Rom -> Cubic Bézier) */
export function buildSmoothSplinePath(points: Point2D[], closed = false): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  if (points.length === 2) return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`;

  const pts = closed ? [...points, points[0], points[1]] : points;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  const n = closed ? points.length : points.length - 1;

  for (let i = 0; i < n; i++) {
    const p0 = i === 0 ? (closed ? points[points.length - 1] : points[0]) : pts[i - 1];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = i + 2 < pts.length ? pts[i + 2] : p2;

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  if (closed) d += ' Z';
  return d;
}

/** Compute circle center & radius from 3 points (for 3-point Arc tool) */
export function circleFrom3Points(p1: Point2D, p2: Point2D, p3: Point2D): { cx: number; cy: number; r: number } | null {
  const ax = p1.x, ay = p1.y;
  const bx = p2.x, by = p2.y;
  const cx = p3.x, cy = p3.y;
  const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
  if (Math.abs(d) < 1e-4) return null;
  const ux = ((ax * ax + ay * ay) * (by - cy) + (bx * bx + by * by) * (cy - ay) + (cx * cx + cy * cy) * (ay - by)) / d;
  const uy = ((ax * ax + ay * ay) * (cx - bx) + (bx * bx + by * by) * (ax - cx) + (cx * cx + cy * cy) * (bx - ax)) / d;
  return { cx: ux, cy: uy, r: Math.hypot(ax - ux, ay - uy) };
}

export function buildArcSvgPath(p1: Point2D, pMid: Point2D, p2: Point2D): string {
  const circ = circleFrom3Points(p1, pMid, p2);
  if (!circ || circ.r > 2000) {
    return `M ${p1.x} ${p1.y} Q ${pMid.x} ${pMid.y} ${p2.x} ${p2.y}`;
  }
  // Check orientation using cross product (pMid - p1) x (p2 - p1)
  const cross = (pMid.x - p1.x) * (p2.y - p1.y) - (pMid.y - p1.y) * (p2.x - p1.x);
  const sweep = cross > 0 ? 0 : 1;
  // Determine large arc flag
  const ang1 = Math.atan2(p1.y - circ.cy, p1.x - circ.cx);
  const angM = Math.atan2(pMid.y - circ.cy, pMid.x - circ.cx);
  const ang2 = Math.atan2(p2.y - circ.cy, p2.x - circ.cx);
  const norm = (a: number) => (a + Math.PI * 2) % (Math.PI * 2);
  const a1 = norm(ang1);
  const am = norm(angM);
  const a2 = norm(ang2);
  const ccwSpan = (am - a1 + Math.PI * 2) % (Math.PI * 2) < (a2 - a1 + Math.PI * 2) % (Math.PI * 2);
  const large = ccwSpan === (sweep === 1) ? 0 : 1;
  return `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} A ${circ.r.toFixed(1)} ${circ.r.toFixed(1)} 0 ${large} ${sweep} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
}

/** Generate crisp TCVN wavy break line path between two points */
export function buildWavyLinePath(x1: number, y1: number, x2: number, y2: number): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 6) return `M ${x1} ${y1} L ${x2} ${y2}`;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const waves = Math.max(2, Math.round(len / 22));
  const amp = Math.min(7.5, Math.max(3.5, len / (waves * 6)));

  let d = `M ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  const step = len / waves;
  for (let i = 0; i < waves; i++) {
    const tMid = (i + 0.5) * step;
    const tEnd = (i + 1) * step;
    const sign = i % 2 === 0 ? 1 : -1;
    const cx = x1 + ux * tMid + nx * amp * sign * 1.45;
    const cy = y1 + uy * tMid + ny * amp * sign * 1.45;
    const ex = x1 + ux * tEnd;
    const ey = y1 + uy * tEnd;
    d += ` Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
  }
  return d;
}
