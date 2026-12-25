import type {
  BlueprintSegment,
  BlueprintSpec,
  DraftEntity,
  GradeResult,
  HatchEntity,
  LineEntity,
  LineStyle,
} from '../types/drafting';
import { pointInPolygon } from './faceDetection';

function distToSegment(px: number, py: number, s: { x1: number; y1: number; x2: number; y2: number }): number {
  const dx = s.x2 - s.x1;
  const dy = s.y2 - s.y1;
  const len2 = dx * dx + dy * dy;
  if (len2 < 1e-6) return Math.hypot(px - s.x1, py - s.y1);
  const t = Math.max(0, Math.min(1, ((px - s.x1) * dx + (py - s.y1) * dy) / len2));
  return Math.hypot(px - (s.x1 + t * dx), py - (s.y1 + t * dy));
}

function isCollinearOverlap(
  a: { x1: number; y1: number; x2: number; y2: number },
  b: { x1: number; y1: number; x2: number; y2: number },
  tol: number,
): boolean {
  const lena = Math.hypot(a.x2 - a.x1, a.y2 - a.y1);
  const lenb = Math.hypot(b.x2 - b.x1, b.y2 - b.y1);
  if (lena < 1 || lenb < 1) return false;
  const uax = (a.x2 - a.x1) / lena;
  const uay = (a.y2 - a.y1) / lena;
  const ubx = (b.x2 - b.x1) / lenb;
  const uby = (b.y2 - b.y1) / lenb;
  const cross = Math.abs(uax * uby - uay * ubx);
  if (cross > 0.14) return false; // ~8 deg angle tolerance
  const midx = (b.x1 + b.x2) / 2;
  const midy = (b.y1 + b.y2) / 2;
  return distToSegment(midx, midy, a) <= tol;
}

/** Exact segment-by-segment auto-grader (Module 3 BT-05 & generated grid exercises) */
export function gradeExactSegments(
  blueprint: BlueprintSpec,
  entities: DraftEntity[],
  tolerance = 7.5,
): GradeResult {
  const targetFrame = blueprint.views.find((v) => v.id === blueprint.targetView);
  const pad = 18;
  const userLines = entities.filter((e): e is LineEntity => {
    if (e.type !== 'line') return false;
    if (e.style === 'construction' || e.style === 'center') return false;
    if (!targetFrame) return true;
    const mx = (e.x1 + e.x2) / 2;
    const my = (e.y1 + e.y2) / 2;
    return (
      mx >= targetFrame.x - pad &&
      mx <= targetFrame.x + targetFrame.width + pad &&
      my >= targetFrame.y - pad &&
      my <= targetFrame.y + targetFrame.height + pad
    );
  });

  const solSegs = blueprint.solutionSegments.filter(
    (s) => s.style === 'solid' || s.style === 'dashed',
  );

  // Split every solution segment into sub-samples of ~6px to accurately grade merged vs split user lines
  const correctSegments: BlueprintSegment[] = [];
  const missingSegments: BlueprintSegment[] = [];
  const wrongStyleSegments: (BlueprintSegment & { userStyle: LineStyle; expectedStyle: LineStyle })[] = [];

  let matchedWeight = 0;
  let totalWeight = 0;

  for (const sol of solSegs) {
    const len = Math.hypot(sol.x2 - sol.x1, sol.y2 - sol.y1);
    if (len < 1) continue;
    const steps = Math.max(2, Math.ceil(len / 8));
    let hitSolid = 0;
    let hitDashed = 0;
    let missed = 0;

    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      const sx = sol.x1 + (sol.x2 - sol.x1) * t;
      const sy = sol.y1 + (sol.y2 - sol.y1) * t;
      let matchedStyle: LineStyle | null = null;
      for (const ul of userLines) {
        if (distToSegment(sx, sy, ul) <= tolerance && isCollinearOverlap(ul, sol, tolerance + 2)) {
          if (ul.style === sol.style) {
            matchedStyle = ul.style;
            break;
          }
          matchedStyle = ul.style;
        }
      }
      if (matchedStyle === 'solid') hitSolid++;
      else if (matchedStyle === 'dashed') hitDashed++;
      else missed++;
    }

    totalWeight += len;
    const rightCount = sol.style === 'solid' ? hitSolid : hitDashed;
    const wrongCount = sol.style === 'solid' ? hitDashed : hitSolid;

    if (rightCount >= Math.ceil(steps * 0.72)) {
      correctSegments.push(sol);
      matchedWeight += len;
    } else if (wrongCount >= Math.ceil(steps * 0.6)) {
      wrongStyleSegments.push({
        ...sol,
        userStyle: sol.style === 'solid' ? 'dashed' : 'solid',
        expectedStyle: sol.style === 'solid' ? 'solid' : 'dashed',
      });
      matchedWeight += len * 0.45;
    } else if (missed > 0) {
      missingSegments.push(sol);
    }
  }

  // Detect extra user lines that don't overlap any solution segment
  const extraSegments: BlueprintSegment[] = [];
  let extraPenalty = 0;
  for (const ul of userLines) {
    const len = Math.hypot(ul.x2 - ul.x1, ul.y2 - ul.y1);
    if (len < 3) continue;
    const steps = Math.max(2, Math.ceil(len / 8));
    let onTarget = 0;
    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      const ux = ul.x1 + (ul.x2 - ul.x1) * t;
      const uy = ul.y1 + (ul.y2 - ul.y1) * t;
      if (solSegs.some((sol) => distToSegment(ux, uy, sol) <= tolerance && isCollinearOverlap(sol, ul, tolerance + 2))) {
        onTarget++;
      }
    }
    if (onTarget < Math.ceil(steps * 0.55)) {
      extraSegments.push({ x1: ul.x1, y1: ul.y1, x2: ul.x2, y2: ul.y2, style: ul.style });
      extraPenalty += len;
    }
  }

  const rawScore =
    totalWeight > 0
      ? ((matchedWeight - extraPenalty * 0.35) / totalWeight) * 100
      : 0;
  const score = Math.max(0, Math.min(100, Math.round(rawScore)));
  const passed = score >= 82 && missingSegments.length === 0 && extraSegments.length === 0;

  let summaryVi = '';
  if (userLines.length === 0) {
    summaryVi = 'Bạn chưa vẽ nét nào ở khung hình chiếu mục tiêu. Hãy dùng bút Nét liền đậm / Nét đứt để vẽ rồi kiểm tra lại!';
  } else if (score >= 95 && extraSegments.length === 0 && wrongStyleSegments.length === 0) {
    summaryVi = 'Xuất sắc! Hình chiếu thứ 3 chính xác hoàn toàn cả nét thấy lẫn nét khuất theo TCVN.';
  } else {
    const parts: string[] = [];
    parts.push(`Đúng ${correctSegments.length}/${solSegs.length} cạnh`);
    if (missingSegments.length > 0) parts.push(`thiếu ${missingSegments.length} cạnh (xanh đứt)`);
    if (wrongStyleSegments.length > 0)
      parts.push(`sai loại nét thấy/khuất ${wrongStyleSegments.length} cạnh (vàng cam)`);
    if (extraSegments.length > 0) parts.push(`thừa ${extraSegments.length} cạnh (đỏ)`);
    summaryVi = `${parts.join(', ')}.`;
  }

  return {
    score,
    passed,
    summaryVi,
    mode: 'exact-segments',
    correctSegments,
    missingSegments,
    extraSegments,
    wrongStyleSegments,
  };
}

/** Topological & TCVN rule-based grader for Section, Removed-Section, Twin-Cut, Dimensioning exercises */
export function gradeTopologicalRules(
  blueprint: BlueprintSpec,
  entities: DraftEntity[],
): GradeResult {
  const checks: { id: string; label: string; passed: boolean; detail?: string }[] = [];
  const errorZoneIds: string[] = [];

  const hatches = entities.filter((e): e is HatchEntity => e.type === 'hatch');
  const lines = entities.filter((e): e is LineEntity => e.type === 'line');
  const curves = entities.filter((e) => e.type === 'curve' || e.type === 'arc' || e.type === 'circle');
  const dims = entities.filter((e) => e.type === 'dimension');

  // 1. Hatch zone checks (solid walls hatched vs holes NOT hatched)
  if (blueprint.hatchZones && blueprint.hatchZones.length > 0) {
    const solidZones = blueprint.hatchZones.filter((z) => z.shouldHatch);
    const holeZones = blueprint.hatchZones.filter((z) => !z.shouldHatch);

    let hatchedSolidCount = 0;
    for (const sz of solidZones) {
      const hit = hatches.some((h) => {
        if (h.zoneId === sz.id) return true;
        // Fallback centroid test
        const cx = h.polygon.reduce((a, p) => a + p.x, 0) / h.polygon.length;
        const cy = h.polygon.reduce((a, p) => a + p.y, 0) / h.polygon.length;
        return pointInPolygon({ x: cx, y: cy }, sz.polygon);
      });
      if (hit) hatchedSolidCount++;
    }

    checks.push({
      id: 'hatch-solid',
      label: `Đổ gạch 45° vào phần vật liệu bị cắt (${hatchedSolidCount}/${solidZones.length} vùng)`,
      passed: hatchedSolidCount >= solidZones.length && solidZones.length > 0,
      detail:
        hatchedSolidCount < solidZones.length
          ? 'Chọn công cụ "Đổ gạch 45°" (phím H) và click vào bên trong các phần thành đặc bị cắt.'
          : 'Tất cả phần đặc đã được gạch mặt cắt đúng chuẩn.',
    });

    const hatchedHoles = holeZones.filter((hz) =>
      hatches.some((h) => {
        if (h.zoneId === hz.id) return true;
        const cx = h.polygon.reduce((a, p) => a + p.x, 0) / h.polygon.length;
        const cy = h.polygon.reduce((a, p) => a + p.y, 0) / h.polygon.length;
        return pointInPolygon({ x: cx, y: cy }, hz.polygon);
      }),
    );

    if (hatchedHoles.length > 0) {
      hatchedHoles.forEach((h) => errorZoneIds.push(h.id));
    }

    checks.push({
      id: 'no-hole-hatch',
      label: 'Không gạch mặt cắt xuyên qua lỗ rỗng / vòm rỗng',
      passed: hatchedHoles.length === 0,
      detail:
        hatchedHoles.length > 0
          ? `Phát hiện ${hatchedHoles.length} vùng lỗ rỗng bị gạch nhầm! Hãy xóa gạch ở lỗ rỗng.`
          : 'Đạt chuẩn TCVN: Lỗ rỗng để trống hoàn toàn.',
    });
  }

  // 2. Key intersection points coverage (curves or lines near keyPoints)
  if (blueprint.keyPoints && blueprint.keyPoints.length > 0) {
    let hitCount = 0;
    for (const kp of blueprint.keyPoints) {
      const hitLine = lines.some((l) => distToSegment(kp.x, kp.y, l) <= 14);
      const hitCurve = entities.some((e) => {
        if (e.type === 'curve') return e.points.some((p) => Math.hypot(p.x - kp.x, p.y - kp.y) <= 16);
        if (e.type === 'stamp') return Math.hypot(e.x - kp.x, e.y - kp.y) <= 18;
        if (e.type === 'circle') return Math.abs(Math.hypot(e.cx - kp.x, e.cy - kp.y) - e.r) <= 12;
        return false;
      });
      if (hitLine || hitCurve) hitCount++;
    }
    checks.push({
      id: 'key-points',
      label: `Nét vẽ / giao tuyến đi qua các điểm đặc biệt (${hitCount}/${blueprint.keyPoints.length})`,
      passed: hitCount >= Math.ceil(blueprint.keyPoints.length * 0.75),
      detail: 'Dùng công cụ "Đường cong giao tuyến" (S) hoặc bút vẽ nét (L) nối qua các điểm đặc biệt.',
    });
  }

  // 3. Minimum drawing effort check when no hatchZones or keyPoints
  if (checks.length === 0) {
    checks.push({
      id: 'has-strokes',
      label: 'Có nét phác thảo hình chiếu / giao tuyến',
      passed: lines.length + curves.length + dims.length >= 2,
      detail: 'Hãy vẽ ít nhất vài nét hoặc kích thước trước khi kiểm tra và mở lớp đáp án mờ (Ghost Overlay).',
    });
  }

  // 4. Optional dimensioning check
  if (blueprint.dimensions && blueprint.dimensions.length > 0 && dims.length > 0) {
    const locCount = dims.filter((d) => d.type === 'dimension' && d.role === 'location').length;
    checks.push({
      id: 'location-dims',
      label: `Ghi kích thước định vị (màu xanh Teal: ${locCount})`,
      passed: locCount >= 1,
    });
  }

  const passedCount = checks.filter((c) => c.passed).length;
  const score = Math.round((passedCount / Math.max(1, checks.length)) * 100);
  const passed = score >= 80;

  return {
    score,
    passed,
    mode: 'topological-rules',
    checks,
    errorZoneIds,
    summaryVi: passed
      ? `Đạt chuẩn TCVN (${passedCount}/${checks.length} tiêu chí). Kéo thanh "Đáp án mờ (Ghost)" để so từng milimét!`
      : `Đạt ${passedCount}/${checks.length} tiêu chí TCVN. Xem chi tiết bên dưới và bật đáp án mờ để chỉnh sửa.`,
  };
}

export function gradeExerciseDrawing(blueprint: BlueprintSpec, entities: DraftEntity[]): GradeResult {
  if (
    blueprint.targetView &&
    blueprint.solutionSegments.length > 0 &&
    (!blueprint.hatchZones || blueprint.hatchZones.length === 0) &&
    (!blueprint.keyPoints || blueprint.keyPoints.length === 0)
  ) {
    return gradeExactSegments(blueprint, entities);
  }
  return gradeTopologicalRules(blueprint, entities);
}
