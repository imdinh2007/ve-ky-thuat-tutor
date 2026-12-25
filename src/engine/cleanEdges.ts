import * as THREE from 'three';

export interface Edge3D {
  a: THREE.Vector3;
  b: THREE.Vector3;
  normal: THREE.Vector3;
}

interface PlaneEdge {
  u1: number;
  v1: number;
  u2: number;
  v2: number;
}

interface PlaneGroup {
  normal: THREE.Vector3;
  origin: THREE.Vector3;
  uAxis: THREE.Vector3;
  vAxis: THREE.Vector3;
  edges: PlaneEdge[];
}

function uniqueSorted(arr: number[], eps = 1e-3): number[] {
  const s = [...arr].sort((a, b) => a - b);
  const out: number[] = [];
  for (const val of s) {
    if (out.length === 0 || val - out[out.length - 1] > eps) out.push(val);
  }
  return out;
}

function buildPlaneBasis(normal: THREE.Vector3): { uAxis: THREE.Vector3; vAxis: THREE.Vector3 } {
  const ref = Math.abs(normal.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const uAxis = new THREE.Vector3().crossVectors(ref, normal).normalize();
  const vAxis = new THREE.Vector3().crossVectors(normal, uAxis).normalize();
  return { uAxis, vAxis };
}

/**
 * Extract true boundary edges of a non-indexed CSG triangle soup by grouping coplanar triangles,
 * canceling shared interior/T-junction edges in 2D via interval net-winding counts, and matching
 * surviving edges across planes to keep only creases (dihedral >= creaseAngleDeg) or silhouettes.
 */
export function extractCleanBoundaryEdges(
  geometry: THREE.BufferGeometry,
  creaseAngleDeg = 18,
  viewFromCamera?: THREE.Vector3,
): { a: THREE.Vector3; b: THREE.Vector3 }[] {
  const pos = geometry.getAttribute('position');
  if (!pos || pos.count < 3) return [];

  const triCount = Math.floor(pos.count / 3);
  const groups = new Map<string, PlaneGroup>();

  const v0 = new THREE.Vector3();
  const v1 = new THREE.Vector3();
  const v2 = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const n = new THREE.Vector3();

  // 1. Group all non-degenerate triangles into coplanar planes
  for (let t = 0; t < triCount; t++) {
    v0.fromBufferAttribute(pos, t * 3);
    v1.fromBufferAttribute(pos, t * 3 + 1);
    v2.fromBufferAttribute(pos, t * 3 + 2);
    e1.subVectors(v1, v0);
    e2.subVectors(v2, v0);
    n.crossVectors(e1, e2);
    if (n.lengthSq() < 1e-8) continue;
    n.normalize();

    const d = n.dot(v0);
    const key = `${Math.round(n.x * 20)},${Math.round(n.y * 20)},${Math.round(n.z * 20)}|${Math.round(d * 10)}`;
    let grp = groups.get(key);
    if (!grp) {
      const { uAxis, vAxis } = buildPlaneBasis(n);
      grp = {
        normal: n.clone(),
        origin: n.clone().multiplyScalar(d),
        uAxis,
        vAxis,
        edges: [],
      };
      groups.set(key, grp);
    }

    const p0u = v0.clone().sub(grp.origin).dot(grp.uAxis);
    const p0v = v0.clone().sub(grp.origin).dot(grp.vAxis);
    const p1u = v1.clone().sub(grp.origin).dot(grp.uAxis);
    const p1v = v1.clone().sub(grp.origin).dot(grp.vAxis);
    const p2u = v2.clone().sub(grp.origin).dot(grp.uAxis);
    const p2v = v2.clone().sub(grp.origin).dot(grp.vAxis);

    grp.edges.push(
      { u1: p0u, v1: p0v, u2: p1u, v2: p1v },
      { u1: p1u, v1: p1v, u2: p2u, v2: p2v },
      { u1: p2u, v1: p2v, u2: p0u, v2: p0v },
    );
  }

  // 2. For each plane group, cancel all internal / T-junction collinear overlapping edges
  const boundaryEdges: Edge3D[] = [];

  for (const grp of groups.values()) {
    const lineBuckets = new Map<
      string,
      {
        dirU: number;
        dirV: number;
        norU: number;
        norV: number;
        offset: number;
        spans: { a: number; b: number; sign: 1 | -1 }[];
      }
    >();

    for (const edge of grp.edges) {
      const du = edge.u2 - edge.u1;
      const dv = edge.v2 - edge.v1;
      const len = Math.hypot(du, dv);
      if (len < 1e-3) continue;

      let dirU = du / len;
      let dirV = dv / len;
      let sign: 1 | -1 = 1;
      // Canonicalize undirected line direction
      if (dirU < -1e-4 || (Math.abs(dirU) <= 1e-4 && dirV < 0)) {
        dirU = -dirU;
        dirV = -dirV;
        sign = -1;
      }
      const norU = -dirV;
      const norV = dirU;
      const offset = norU * edge.u1 + norV * edge.v1;

      const lKey = `${Math.round(dirU * 200)},${Math.round(dirV * 200)}|${Math.round(offset * 12)}`;
      let bucket = lineBuckets.get(lKey);
      if (!bucket) {
        bucket = { dirU, dirV, norU, norV, offset, spans: [] };
        lineBuckets.set(lKey, bucket);
      }

      const t1 = dirU * edge.u1 + dirV * edge.v1;
      const t2 = dirU * edge.u2 + dirV * edge.v2;
      bucket.spans.push({ a: Math.min(t1, t2), b: Math.max(t1, t2), sign });
    }

    for (const bucket of lineBuckets.values()) {
      const coords = uniqueSorted(
        bucket.spans.flatMap((sp) => [sp.a, sp.b]),
        1e-2,
      );
      const survivors: { a: number; b: number; net: number }[] = [];
      for (let i = 0; i < coords.length - 1; i++) {
        const a = coords[i];
        const b = coords[i + 1];
        if (b - a < 0.05) continue;
        const mid = (a + b) / 2;
        let net = 0;
        for (const sp of bucket.spans) {
          if (mid >= sp.a - 1e-2 && mid <= sp.b + 1e-2) net += sp.sign;
        }
        if (net !== 0) {
          const prev = survivors[survivors.length - 1];
          if (prev && prev.net === net && Math.abs(prev.b - a) < 0.05) {
            prev.b = b;
          } else {
            survivors.push({ a, b, net });
          }
        }
      }

      for (const s of survivors) {
        const u1 = bucket.dirU * s.a + bucket.norU * bucket.offset;
        const v1 = bucket.dirV * s.a + bucket.norV * bucket.offset;
        const u2 = bucket.dirU * s.b + bucket.norU * bucket.offset;
        const v2 = bucket.dirV * s.b + bucket.norV * bucket.offset;
        const a3 = grp.origin
          .clone()
          .addScaledVector(grp.uAxis, u1)
          .addScaledVector(grp.vAxis, v1);
        const b3 = grp.origin
          .clone()
          .addScaledVector(grp.uAxis, u2)
          .addScaledVector(grp.vAxis, v2);
        boundaryEdges.push({ a: a3, b: b3, normal: grp.normal });
      }
    }
  }

  // 3. Match surviving 3D boundary edges along shared 3D lines to filter smooth curved seams
  const cosThreshold = Math.cos((creaseAngleDeg * Math.PI) / 180);
  const lines3D = new Map<
    string,
    { dir: THREE.Vector3; base: THREE.Vector3; items: { t1: number; t2: number; normal: THREE.Vector3 }[] }
  >();

  for (const edge of boundaryEdges) {
    const d = new THREE.Vector3().subVectors(edge.b, edge.a);
    const len = d.length();
    if (len < 0.08) continue;
    const dir = d.divideScalar(len);
    // Canonicalize 3D direction
    if (
      dir.x < -1e-4 ||
      (Math.abs(dir.x) <= 1e-4 && dir.y < -1e-4) ||
      (Math.abs(dir.x) <= 1e-4 && Math.abs(dir.y) <= 1e-4 && dir.z < 0)
    ) {
      dir.negate();
    }
    const ta = edge.a.dot(dir);
    const tb = edge.b.dot(dir);
    const base = edge.a.clone().addScaledVector(dir, -ta);
    const key3 = `${Math.round(dir.x * 100)},${Math.round(dir.y * 100)},${Math.round(dir.z * 100)}|${Math.round(base.x * 8)},${Math.round(base.y * 8)},${Math.round(base.z * 8)}`;
    let bucket = lines3D.get(key3);
    if (!bucket) {
      bucket = { dir, base, items: [] };
      lines3D.set(key3, bucket);
    }
    bucket.items.push({ t1: Math.min(ta, tb), t2: Math.max(ta, tb), normal: edge.normal });
  }

  const finalOut: { a: THREE.Vector3; b: THREE.Vector3 }[] = [];

  for (const bucket of lines3D.values()) {
    const coords = uniqueSorted(
      bucket.items.flatMap((it) => [it.t1, it.t2]),
      0.04,
    );
    const keepSpans: { a: number; b: number }[] = [];
    for (let i = 0; i < coords.length - 1; i++) {
      const a = coords[i];
      const b = coords[i + 1];
      if (b - a < 0.08) continue;
      const mid = (a + b) / 2;
      const covering = bucket.items.filter((it) => mid >= it.t1 - 0.04 && mid <= it.t2 + 0.04);
      if (covering.length === 0) continue;

      let emit = false;
      if (covering.length === 1) {
        // Open boundary or unmatched edge — emit
        emit = true;
      } else {
        // Check dihedral angle between covering plane normals
        for (let p = 0; p < covering.length && !emit; p++) {
          for (let q = p + 1; q < covering.length; q++) {
            const n1 = covering[p].normal;
            const n2 = covering[q].normal;
            const dot = n1.dot(n2);
            if (dot < cosThreshold) {
              emit = true;
              break;
            }
            // Silhouette across smooth curved faces
            if (viewFromCamera) {
              const d1 = n1.dot(viewFromCamera);
              const d2 = n2.dot(viewFromCamera);
              if (d1 * d2 <= 0 && Math.abs(d1 - d2) > 0.015) {
                emit = true;
                break;
              }
            }
          }
        }
      }

      if (emit) {
        const last = keepSpans[keepSpans.length - 1];
        if (last && Math.abs(last.b - a) < 0.05) {
          last.b = b;
        } else {
          keepSpans.push({ a, b });
        }
      }
    }

    for (const sp of keepSpans) {
      finalOut.push({
        a: bucket.base.clone().addScaledVector(bucket.dir, sp.a),
        b: bucket.base.clone().addScaledVector(bucket.dir, sp.b),
      });
    }
  }

  return finalOut;
}

/** Build LineSegments-ready BufferGeometry from clean CSG boundary/crease edges */
export function buildCleanEdgesGeometry(
  geometry: THREE.BufferGeometry,
  creaseAngleDeg = 18,
): THREE.BufferGeometry {
  const segs = extractCleanBoundaryEdges(geometry, creaseAngleDeg);
  const positions = new Float32Array(segs.length * 6);
  for (let i = 0; i < segs.length; i++) {
    positions[i * 6] = segs[i].a.x;
    positions[i * 6 + 1] = segs[i].a.y;
    positions[i * 6 + 2] = segs[i].a.z;
    positions[i * 6 + 3] = segs[i].b.x;
    positions[i * 6 + 4] = segs[i].b.y;
    positions[i * 6 + 5] = segs[i].b.z;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  return out;
}
