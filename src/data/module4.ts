import type { BlueprintSpec } from '../types/drafting';
import type { SectionExercise } from '../types/exercise';
import type { SolidSpec } from '../types/solid';

// Bài 1A (BÀI TẬP HÌNH CẮT-MCAT Left): 80x40x40, top 60, steps 10+10, bottom arch R17, central Ø20 + rotated diamond
const BAI_1A_SOLID: SolidSpec = {
  id: 'm4-bai-1a',
  name: 'Bài 1A — Khối bậc có vòm R17 & lỗ Ø20',
  bounds: [80, 40, 40],
  defaultCutMode: 'full-front',
  defaultCutOffset: 0,
  operations: [
    {
      id: 'body',
      op: 'add',
      primitive: {
        kind: 'extrude',
        points: [
          [-40, 0],
          [40, 0],
          [40, 10],
          [30, 10],
          [30, 20],
          [30, 40],
          [-30, 40],
          [-30, 20],
          [-30, 10],
          [-40, 10],
        ],
        depth: 40,
        axis: 'z',
      },
      position: [0, 0, 0],
      featureId: 'body',
      featureLabel: 'Thân bậc 80/60',
    },
    {
      id: 'waistCutL',
      op: 'subtract',
      primitive: { kind: 'box', width: 14, height: 10, depth: 46 },
      position: [-33, 15, 0],
      featureId: 'waist',
      featureLabel: 'Rãnh thắt eo 10',
    },
    {
      id: 'waistCutR',
      op: 'subtract',
      primitive: { kind: 'box', width: 14, height: 10, depth: 46 },
      position: [33, 15, 0],
      featureId: 'waist',
      featureLabel: 'Rãnh thắt eo 10',
    },
    {
      id: 'arch',
      op: 'subtract',
      primitive: { kind: 'archTunnel', radius: 17, baseHeight: 0.1, length: 48, axis: 'z' },
      position: [0, -0.5, 0],
      featureId: 'arch',
      featureLabel: 'Vòm bán nguyệt R17',
    },
    {
      id: 'hole',
      op: 'subtract',
      primitive: { kind: 'cylinder', radiusTop: 10, radiusBottom: 10, height: 48, radialSegments: 40 },
      position: [0, 20, 0],
      featureId: 'hole',
      featureLabel: 'Lỗ xuyên Ø20',
    },
    {
      id: 'diamondRecess',
      op: 'subtract',
      primitive: { kind: 'rotatedSquarePrism', diagonalHalf: 14.1, height: 6 },
      position: [0, 38, 0],
      featureId: 'diamond',
      featureLabel: 'Miệng thoi xoay 45°',
    },
  ],
  features: [
    { id: 'body', label: 'Thân bậc 80/60×40', role: 'base' },
    { id: 'arch', label: 'Vòm đáy R17', role: 'arch' },
    { id: 'hole', label: 'Lỗ trụ đứng Ø20', role: 'hole' },
    { id: 'diamond', label: 'Cạnh thoi xoay 45°', role: 'slot' },
  ],
};

function makeBai1AFullBlueprint(): BlueprintSpec {
  // Scale 4px/mm centered at x=240, base y=240 (height 40 -> top y=80)
  const cx = 240;
  const by = 240;
  const s = 4;
  return {
    width: 480,
    height: 460,
    pxPerUnit: s,
    views: [
      { id: 'P1', label: 'P₁ — Chuyển thành Hình cắt đứng (Đổ gạch 45°!)', x: cx - 40 * s, y: by - 40 * s, width: 80 * s, height: 40 * s, isTarget: true },
      { id: 'P2', label: 'P₂ — Hình chiếu bằng (giữ nguyên)', x: cx - 40 * s, y: 276, width: 80 * s, height: 40 * s },
    ],
    givenSegments: [
      // P1 outline (full section contour)
      { x1: cx - 40 * s, y1: by, x2: cx - 17 * s, y2: by, style: 'solid', featureId: 'body' },
      { x1: cx + 17 * s, y1: by, x2: cx + 40 * s, y2: by, style: 'solid', featureId: 'body' },
      { x1: cx - 40 * s, y1: by, x2: cx - 40 * s, y2: by - 10 * s, style: 'solid', featureId: 'body' },
      { x1: cx + 40 * s, y1: by, x2: cx + 40 * s, y2: by - 10 * s, style: 'solid', featureId: 'body' },
      { x1: cx - 40 * s, y1: by - 10 * s, x2: cx - 30 * s, y2: by - 10 * s, style: 'solid', featureId: 'body' },
      { x1: cx + 30 * s, y1: by - 10 * s, x2: cx + 40 * s, y2: by - 10 * s, style: 'solid', featureId: 'body' },
      { x1: cx - 30 * s, y1: by - 10 * s, x2: cx - 30 * s, y2: by - 40 * s, style: 'solid', featureId: 'body' },
      { x1: cx + 30 * s, y1: by - 10 * s, x2: cx + 30 * s, y2: by - 40 * s, style: 'solid', featureId: 'body' },
      { x1: cx - 30 * s, y1: by - 40 * s, x2: cx - 10 * s, y2: by - 40 * s, style: 'solid', featureId: 'body' },
      { x1: cx + 10 * s, y1: by - 40 * s, x2: cx + 30 * s, y2: by - 40 * s, style: 'solid', featureId: 'body' },
      // Vertical hole walls (NOW SOLID visible in full section!)
      { x1: cx - 10 * s, y1: by - 40 * s, x2: cx - 10 * s, y2: by - 13.7 * s, style: 'solid', featureId: 'hole' },
      { x1: cx + 10 * s, y1: by - 40 * s, x2: cx + 10 * s, y2: by - 13.7 * s, style: 'solid', featureId: 'hole' },
      // Centerline
      { x1: cx, y1: by - 46 * s, x2: cx, y2: by + 8, style: 'center' },
      // P2 outline
      { x1: cx - 40 * s, y1: 276, x2: cx + 40 * s, y2: 276, style: 'solid' },
      { x1: cx - 40 * s, y1: 276 + 40 * s, x2: cx + 40 * s, y2: 276 + 40 * s, style: 'solid' },
      { x1: cx - 40 * s, y1: 276, x2: cx - 40 * s, y2: 276 + 40 * s, style: 'solid' },
      { x1: cx + 40 * s, y1: 276, x2: cx + 40 * s, y2: 276 + 40 * s, style: 'solid' },
      { x1: cx - 30 * s, y1: 276, x2: cx - 30 * s, y2: 276 + 40 * s, style: 'solid' },
      { x1: cx + 30 * s, y1: 276, x2: cx + 30 * s, y2: 276 + 40 * s, style: 'solid' },
      { x1: cx - 17 * s, y1: 276, x2: cx - 17 * s, y2: 276 + 40 * s, style: 'dashed', featureId: 'arch' },
      { x1: cx + 17 * s, y1: 276, x2: cx + 17 * s, y2: 276 + 40 * s, style: 'dashed', featureId: 'arch' },
      // Rotated square diamond on P2
      { x1: cx, y1: 276 + 6 * s, x2: cx + 14 * s, y2: 276 + 20 * s, style: 'solid', featureId: 'diamond' },
      { x1: cx + 14 * s, y1: 276 + 20 * s, x2: cx, y2: 276 + 34 * s, style: 'solid', featureId: 'diamond' },
      { x1: cx, y1: 276 + 34 * s, x2: cx - 14 * s, y2: 276 + 20 * s, style: 'solid', featureId: 'diamond' },
      { x1: cx - 14 * s, y1: 276 + 20 * s, x2: cx, y2: 276 + 6 * s, style: 'solid', featureId: 'diamond' },
      { x1: cx, y1: 266, x2: cx, y2: 276 + 40 * s + 10, style: 'center' },
      { x1: cx - 44 * s, y1: 276 + 20 * s, x2: cx + 44 * s, y2: 276 + 20 * s, style: 'center' },
    ],
    givenCircles: [{ cx, cy: 276 + 20 * s, r: 10 * s, style: 'solid', featureId: 'hole' }],
    givenPaths: [
      // Semicircular R17 arch on P1
      { d: `M ${cx - 17 * s} ${by} A ${17 * s} ${17 * s} 0 0 1 ${cx + 17 * s} ${by}`, style: 'solid', featureId: 'arch' },
    ],
    givenTexts: [
      { x: cx, y: 448, text: 'Dùng "Đổ gạch 45°" (H) click vào 2 mảng thành đặc — KHÔNG gạch lỗ Ø20 & vòm R17', size: 10.5, color: '#0f766e', align: 'middle' },
    ],
    solutionSegments: [
      { x1: cx - 10 * s, y1: by - 40 * s, x2: cx + 10 * s, y2: by - 40 * s, style: 'solid' },
    ],
    hatchZones: [
      {
        id: 'b1a-wall-l',
        view: 'P1',
        shouldHatch: true,
        label: 'Thành đặc bên trái',
        polygon: [
          { x: cx - 40 * s, y: by },
          { x: cx - 17 * s, y: by },
          { x: cx - 14.5 * s, y: by - 9 * s },
          { x: cx - 10 * s, y: by - 13.7 * s },
          { x: cx - 10 * s, y: by - 40 * s },
          { x: cx - 30 * s, y: by - 40 * s },
          { x: cx - 30 * s, y: by - 10 * s },
          { x: cx - 40 * s, y: by - 10 * s },
        ],
      },
      {
        id: 'b1a-wall-r',
        view: 'P1',
        shouldHatch: true,
        label: 'Thành đặc bên phải',
        polygon: [
          { x: cx + 17 * s, y: by },
          { x: cx + 40 * s, y: by },
          { x: cx + 40 * s, y: by - 10 * s },
          { x: cx + 30 * s, y: by - 10 * s },
          { x: cx + 30 * s, y: by - 40 * s },
          { x: cx + 10 * s, y: by - 40 * s },
          { x: cx + 10 * s, y: by - 13.7 * s },
          { x: cx + 14.5 * s, y: by - 9 * s },
        ],
      },
      {
        id: 'b1a-hole-void',
        view: 'P1',
        shouldHatch: false,
        label: 'Lỗ rỗng Ø20',
        errorMessage: 'Lỗi TCVN: Tuyệt đối KHÔNG gạch mặt cắt băng qua lỗ trụ rỗng Ø20!',
        polygon: [
          { x: cx - 10 * s, y: by - 40 * s },
          { x: cx + 10 * s, y: by - 40 * s },
          { x: cx + 10 * s, y: by - 13.7 * s },
          { x: cx - 10 * s, y: by - 13.7 * s },
        ],
      },
      {
        id: 'b1a-arch-void',
        view: 'P1',
        shouldHatch: false,
        label: 'Vòm rỗng R17',
        errorMessage: 'Lỗi TCVN: Vòm bán nguyệt R17 là không gian rỗng, không được gạch mặt cắt!',
        polygon: [
          { x: cx - 17 * s, y: by },
          { x: cx - 10 * s, y: by - 13.7 * s },
          { x: cx + 10 * s, y: by - 13.7 * s },
          { x: cx + 17 * s, y: by },
        ],
      },
    ],
  };
}

function makeHalfSectionP3Blueprint(title: string): BlueprintSpec {
  const cx = 240;
  const by = 270;
  const s = 4.6;
  return {
    width: 480,
    height: 360,
    pxPerUnit: s,
    views: [{ id: 'P3', label: title, x: cx - 20 * s, y: by - 40 * s, width: 40 * s, height: 40 * s, isTarget: true }],
    givenSegments: [
      // Outer rectangle 40x40
      { x1: cx - 20 * s, y1: by - 40 * s, x2: cx + 20 * s, y2: by - 40 * s, style: 'solid' },
      { x1: cx - 20 * s, y1: by, x2: cx + 20 * s, y2: by, style: 'solid' },
      { x1: cx - 20 * s, y1: by - 40 * s, x2: cx - 20 * s, y2: by, style: 'solid' },
      { x1: cx + 20 * s, y1: by - 40 * s, x2: cx + 20 * s, y2: by, style: 'solid' },
      // Symmetry axis dividing ½ unsectioned LEFT and ½ sectioned RIGHT
      { x1: cx, y1: by - 46 * s, x2: cx, y2: by + 18, style: 'center' },
      // Right-half (sectioned) visible internal hole wall & arch ceiling
      { x1: cx + 10 * s, y1: by - 40 * s, x2: cx + 10 * s, y2: by - 17 * s, style: 'solid', featureId: 'hole' },
      { x1: cx, y1: by - 17 * s, x2: cx + 20 * s, y2: by - 17 * s, style: 'solid', featureId: 'arch' },
      // Base flange horizontal line on LEFT unsectioned half only
      { x1: cx - 20 * s, y1: by - 10 * s, x2: cx, y2: by - 10 * s, style: 'solid' },
    ],
    givenTexts: [
      { x: cx - 10 * s, y: by - 40 * s - 10, text: '½ CHIẾU (bỏ nét đứt!)', size: 10.5, color: '#475569', align: 'middle' },
      { x: cx + 10 * s, y: by - 40 * s - 10, text: '½ CẮT (gạch 45°)', size: 10.5, color: '#1d4ed8', align: 'middle' },
    ],
    solutionSegments: [
      { x1: cx + 10 * s, y1: by - 40 * s, x2: cx + 10 * s, y2: by - 17 * s, style: 'solid' },
      { x1: cx, y1: by - 17 * s, x2: cx + 20 * s, y2: by - 17 * s, style: 'solid' },
    ],
    hatchZones: [
      {
        id: 'hs-solid-r',
        view: 'P3',
        shouldHatch: true,
        label: 'Thành đặc ½ cắt phải',
        polygon: [
          { x: cx + 10 * s, y: by - 40 * s },
          { x: cx + 20 * s, y: by - 40 * s },
          { x: cx + 20 * s, y: by - 17 * s },
          { x: cx + 10 * s, y: by - 17 * s },
        ],
      },
      {
        id: 'hs-left-unsectioned',
        view: 'P3',
        shouldHatch: false,
        label: 'Nửa chiếu bên trái',
        errorMessage: 'Lỗi TCVN: Nửa bên trái là hình chiếu (không bị cắt), KHÔNG được đổ gạch mặt cắt!',
        polygon: [
          { x: cx - 20 * s, y: by - 40 * s },
          { x: cx, y: by - 40 * s },
          { x: cx, y: by },
          { x: cx - 20 * s, y: by },
        ],
      },
      {
        id: 'hs-hole-r',
        view: 'P3',
        shouldHatch: false,
        label: 'Lỗ rỗng phải',
        errorMessage: 'Lỗi TCVN: Lỗ rỗng Ø20 và vòm R17 trên ½ cắt KHÔNG được gạch 45°!',
        polygon: [
          { x: cx, y: by - 40 * s },
          { x: cx + 10 * s, y: by - 40 * s },
          { x: cx + 10 * s, y: by - 17 * s },
          { x: cx, y: by - 17 * s },
        ],
      },
    ],
  };
}

// Bài 1B (BÀI TẬP HÌNH CẮT-MCAT Right): Trapezoid base 80, top 50, H 40, step 10, depth 40, slot 14, arch R17, hole Ø20
const BAI_1B_SOLID: SolidSpec = {
  id: 'm4-bai-1b',
  name: 'Bài 1B — Khối hình thang 80/50 có rãnh 14, vòm R17 & lỗ Ø20',
  bounds: [80, 40, 40],
  defaultCutMode: 'half-quarter',
  defaultCutOffset: 0,
  operations: [
    {
      id: 'trap',
      op: 'add',
      primitive: {
        kind: 'extrude',
        points: [
          [-40, 0],
          [40, 0],
          [40, 10],
          [25, 40],
          [-25, 40],
          [-40, 10],
        ],
        depth: 40,
        axis: 'z',
      },
      position: [0, 0, 0],
      featureId: 'body',
      featureLabel: 'Thân hình thang 80/50',
    },
    {
      id: 'slotL',
      op: 'subtract',
      primitive: { kind: 'box', width: 22, height: 36, depth: 14 },
      position: [-33, 28, 0],
      featureId: 'slot',
      featureLabel: 'Rãnh bên 14',
    },
    {
      id: 'slotR',
      op: 'subtract',
      primitive: { kind: 'box', width: 22, height: 36, depth: 14 },
      position: [33, 28, 0],
      featureId: 'slot',
      featureLabel: 'Rãnh bên 14',
    },
    {
      id: 'arch',
      op: 'subtract',
      primitive: { kind: 'archTunnel', radius: 17, baseHeight: 0.1, length: 48, axis: 'z' },
      position: [0, -0.5, 0],
      featureId: 'arch',
      featureLabel: 'Vòm R17',
    },
    {
      id: 'hole',
      op: 'subtract',
      primitive: { kind: 'cylinder', radiusTop: 10, radiusBottom: 10, height: 48, radialSegments: 40 },
      position: [0, 20, 0],
      featureId: 'hole',
      featureLabel: 'Lỗ Ø20',
    },
  ],
  features: [
    { id: 'body', label: 'Thân hình thang 80/50', role: 'base' },
    { id: 'slot', label: 'Rãnh ngang 14', role: 'slot' },
    { id: 'arch', label: 'Vòm đáy R17', role: 'arch' },
    { id: 'hole', label: 'Lỗ Ø20', role: 'hole' },
  ],
};

function makeBai1BFullBlueprint(): BlueprintSpec {
  const cx = 240;
  const by = 240;
  const s = 4;
  return {
    width: 480,
    height: 460,
    pxPerUnit: s,
    views: [
      { id: 'P1', label: 'P₁ — Hình cắt đứng (Bài 1B)', x: cx - 40 * s, y: by - 40 * s, width: 80 * s, height: 40 * s, isTarget: true },
      { id: 'P2', label: 'P₂ — Hình chiếu bằng', x: cx - 40 * s, y: 276, width: 80 * s, height: 40 * s },
    ],
    givenSegments: [
      { x1: cx - 40 * s, y1: by, x2: cx - 17 * s, y2: by, style: 'solid', featureId: 'body' },
      { x1: cx + 17 * s, y1: by, x2: cx + 40 * s, y2: by, style: 'solid', featureId: 'body' },
      { x1: cx - 40 * s, y1: by, x2: cx - 40 * s, y2: by - 10 * s, style: 'solid', featureId: 'body' },
      { x1: cx + 40 * s, y1: by, x2: cx + 40 * s, y2: by - 10 * s, style: 'solid', featureId: 'body' },
      { x1: cx - 40 * s, y1: by - 10 * s, x2: cx - 25 * s, y2: by - 40 * s, style: 'solid', featureId: 'body' },
      { x1: cx + 40 * s, y1: by - 10 * s, x2: cx + 25 * s, y2: by - 40 * s, style: 'solid', featureId: 'body' },
      { x1: cx - 25 * s, y1: by - 40 * s, x2: cx - 10 * s, y2: by - 40 * s, style: 'solid', featureId: 'body' },
      { x1: cx + 10 * s, y1: by - 40 * s, x2: cx + 25 * s, y2: by - 40 * s, style: 'solid', featureId: 'body' },
      // Slot 14 floor line at height 10
      { x1: cx - 40 * s, y1: by - 10 * s, x2: cx - 22 * s, y2: by - 10 * s, style: 'solid', featureId: 'slot' },
      { x1: cx + 22 * s, y1: by - 10 * s, x2: cx + 40 * s, y2: by - 10 * s, style: 'solid', featureId: 'slot' },
      { x1: cx - 22 * s, y1: by - 10 * s, x2: cx - 22 * s, y2: by - 40 * s, style: 'solid', featureId: 'slot' },
      { x1: cx + 22 * s, y1: by - 10 * s, x2: cx + 22 * s, y2: by - 40 * s, style: 'solid', featureId: 'slot' },
      // Hole Ø20 walls (solid on cut plane!)
      { x1: cx - 10 * s, y1: by - 40 * s, x2: cx - 10 * s, y2: by - 13.7 * s, style: 'solid', featureId: 'hole' },
      { x1: cx + 10 * s, y1: by - 40 * s, x2: cx + 10 * s, y2: by - 13.7 * s, style: 'solid', featureId: 'hole' },
      { x1: cx, y1: by - 46 * s, x2: cx, y2: by + 8, style: 'center' },
      // P2
      { x1: cx - 40 * s, y1: 276, x2: cx + 40 * s, y2: 276, style: 'solid' },
      { x1: cx - 40 * s, y1: 276 + 40 * s, x2: cx + 40 * s, y2: 276 + 40 * s, style: 'solid' },
      { x1: cx - 40 * s, y1: 276, x2: cx - 40 * s, y2: 276 + 40 * s, style: 'solid' },
      { x1: cx + 40 * s, y1: 276, x2: cx + 40 * s, y2: 276 + 40 * s, style: 'solid' },
      { x1: cx - 25 * s, y1: 276, x2: cx - 25 * s, y2: 276 + 40 * s, style: 'solid' },
      { x1: cx + 25 * s, y1: 276, x2: cx + 25 * s, y2: 276 + 40 * s, style: 'solid' },
      { x1: cx - 40 * s, y1: 276 + 13 * s, x2: cx - 22 * s, y2: 276 + 13 * s, style: 'solid', featureId: 'slot' },
      { x1: cx - 40 * s, y1: 276 + 27 * s, x2: cx - 22 * s, y2: 276 + 27 * s, style: 'solid', featureId: 'slot' },
      { x1: cx + 22 * s, y1: 276 + 13 * s, x2: cx + 40 * s, y2: 276 + 13 * s, style: 'solid', featureId: 'slot' },
      { x1: cx + 22 * s, y1: 276 + 27 * s, x2: cx + 40 * s, y2: 276 + 27 * s, style: 'solid', featureId: 'slot' },
      { x1: cx, y1: 266, x2: cx, y2: 276 + 40 * s + 10, style: 'center' },
      { x1: cx - 44 * s, y1: 276 + 20 * s, x2: cx + 44 * s, y2: 276 + 20 * s, style: 'center' },
    ],
    givenCircles: [{ cx, cy: 276 + 20 * s, r: 10 * s, style: 'solid', featureId: 'hole' }],
    givenPaths: [
      { d: `M ${cx - 17 * s} ${by} A ${17 * s} ${17 * s} 0 0 1 ${cx + 17 * s} ${by}`, style: 'solid', featureId: 'arch' },
    ],
    solutionSegments: [],
    hatchZones: [
      {
        id: 'b1b-wall-l',
        view: 'P1',
        shouldHatch: true,
        label: 'Thành đặc trái (chỉ phần chạm mặt cắt)',
        polygon: [
          { x: cx - 40 * s, y: by },
          { x: cx - 17 * s, y: by },
          { x: cx - 10 * s, y: by - 13.7 * s },
          { x: cx - 10 * s, y: by - 40 * s },
          { x: cx - 22 * s, y: by - 40 * s },
          { x: cx - 22 * s, y: by - 10 * s },
          { x: cx - 40 * s, y: by - 10 * s },
        ],
      },
      {
        id: 'b1b-wall-r',
        view: 'P1',
        shouldHatch: true,
        label: 'Thành đặc phải',
        polygon: [
          { x: cx + 17 * s, y: by },
          { x: cx + 40 * s, y: by },
          { x: cx + 40 * s, y: by - 10 * s },
          { x: cx + 22 * s, y: by - 10 * s },
          { x: cx + 22 * s, y: by - 40 * s },
          { x: cx + 10 * s, y: by - 40 * s },
          { x: cx + 10 * s, y: by - 13.7 * s },
        ],
      },
      {
        id: 'b1b-slot-void',
        view: 'P1',
        shouldHatch: false,
        label: 'Rãnh 14 phía trước',
        errorMessage: 'Lỗi TCVN: Mặt phẳng cắt đi xuyên qua giữa rãnh rộng 14 — vùng rãnh rỗng này KHÔNG được gạch mặt cắt!',
        polygon: [
          { x: cx - 40 * s, y: by - 10 * s },
          { x: cx - 22 * s, y: by - 10 * s },
          { x: cx - 22 * s, y: by - 40 * s },
          { x: cx - 25 * s, y: by - 40 * s },
        ],
      },
    ],
  };
}

// Bài 1C (Class Board): Symmetric H-shaped block with bottom semicircular arch tunnel + vertical hole -> SADDLE intersection curve!
const BAI_1C_SOLID: SolidSpec = {
  id: 'm4-bai-1c',
  name: 'Bài 1C — Khối chữ H có vòm đáy & lỗ đứng (Giao tuyến yên ngựa!)',
  bounds: [80, 44, 40],
  defaultCutMode: 'half-quarter',
  defaultCutOffset: 0,
  operations: [
    {
      id: 'hbody',
      op: 'add',
      primitive: { kind: 'box', width: 80, height: 44, depth: 40 },
      position: [0, 22, 0],
      featureId: 'body',
      featureLabel: 'Khối chữ H',
    },
    {
      id: 'sideCutF',
      op: 'subtract',
      primitive: { kind: 'box', width: 42, height: 48, depth: 12 },
      position: [0, 22, 17],
      featureId: 'hcut',
      featureLabel: 'Rãnh H trước',
    },
    {
      id: 'sideCutB',
      op: 'subtract',
      primitive: { kind: 'box', width: 42, height: 48, depth: 12 },
      position: [0, 22, -17],
      featureId: 'hcut',
      featureLabel: 'Rãnh H sau',
    },
    {
      id: 'arch',
      op: 'subtract',
      primitive: { kind: 'archTunnel', radius: 16, baseHeight: 0.1, length: 48, axis: 'z' },
      position: [0, -0.5, 0],
      featureId: 'arch',
      featureLabel: 'Vòm bán nguyệt R16',
    },
    {
      id: 'hole',
      op: 'subtract',
      primitive: { kind: 'cylinder', radiusTop: 10, radiusBottom: 10, height: 50, radialSegments: 42 },
      position: [0, 22, 0],
      featureId: 'hole',
      featureLabel: 'Lỗ trụ đứng Ø20 (giao yên ngựa!)',
    },
  ],
  features: [
    { id: 'body', label: 'Thân chữ H', role: 'base' },
    { id: 'arch', label: 'Vòm đáy R16', role: 'arch' },
    { id: 'hole', label: 'Lỗ Ø20 (giao tuyến yên ngựa)', role: 'hole' },
  ],
};

export const MODULE4_SECTION_EXERCISES: SectionExercise[] = [
  {
    id: 'm4-bai-1a',
    moduleId: 'm4',
    code: 'M4 · Bài 1A',
    title: 'Hình cắt đứng & ½ Cắt–½ Chiếu: Khối bậc 80/60',
    subtitle: 'BÀI TẬP HÌNH CẮT–MCAT · Hình bên trái',
    difficulty: 'medium',
    sourceLabel: 'BÀI TẬP HÌNH CẮT-MCAT · Bài 1 (trái)',
    descriptionVi:
      'Vật thể đối xứng có bậc 80–60, cao 40, sâu 40, vòm đáy R17, lỗ xuyên đứng Ø20 kèm miệng thoi xoay 45°. Thực hành gạch mặt cắt đứng P₁ và cắt bán phần P₃.',
    kind: 'section',
    solid: BAI_1A_SOLID,
    defaultCutMode: 'full-front',
    fullSectionBlueprint: makeBai1AFullBlueprint(),
    halfSectionBlueprint: makeHalfSectionP3Blueprint('P₃ — Cắt bán phần (Bài 1A)'),
    tcvnNotesVi: [
      'Trong Hình cắt đứng (cắt toàn phần), mọi nét đứt của lỗ Ø20 và vòm R17 biến thành NÉT LIỀN ĐẬM.',
      'Trong Cắt bán phần (½ chiếu – ½ cắt): đường phân cách BẮT BUỘC là nét gạch-chấm mảnh (trục đối xứng), KHÔNG vẽ nét liền đậm đè lên trục!',
      'Nửa hình chiếu bên trái BỎ toàn bộ nét đứt đã được biểu diễn bên nửa cắt phải.',
    ],
    hintsVi: [
      'Bấm công cụ Đổ gạch 45° (H), click vào đúng 2 phần thành đặc bên trái & phải.',
      'Nếu click nhầm vào lỗ Ø20 hay vòm R17, app sẽ cảnh báo ngay lỗi TCVN!',
    ],
    checkpoints: [
      {
        id: 'm4-1a-c1',
        conceptTag: 'Phân cách ½ cắt – ½ chiếu',
        question: 'Đường phân cách giữa nửa hình chiếu (trái) và nửa hình cắt (phải) trên P₃ vẽ bằng nét gì?',
        options: ['Nét liền đậm', 'Nét gạch-chấm mảnh (trục đối xứng)', 'Nét lượn sóng'],
        correctIndex: 1,
        explanationVi: 'TCVN quy định vật thể đối xứng cắt bán phần dùng đúng trục đối xứng (gạch-chấm mảnh) làm ranh giới — trừ khi trùng cạnh thấy.',
      },
      {
        id: 'm4-1a-c2',
        conceptTag: 'Quy tắc bỏ nét đứt',
        question: 'Trên nửa hình chiếu (bên trái trục) của hình cắt bán phần P₃, có giữ nét đứt của lỗ Ø20 nữa không?',
        options: ['Có, luôn giữ đầy đủ', 'Không! Bỏ nét đứt vì kết cấu trong đã thể hiện rõ bên nửa cắt phải', 'Vẽ bằng màu xanh'],
        correctIndex: 1,
        explanationVi: 'Để bản vẽ thoáng rõ, nửa chiếu không vẽ lại nét khuất của những lỗ/rãnh đã bị cắt phô bày ở nửa cắt đối xứng.',
      },
    ],
  },
  {
    id: 'm4-bai-1b',
    moduleId: 'm4',
    code: 'M4 · Bài 1B',
    title: 'Hình cắt đứng & ½ Cắt–½ Chiếu: Khối hình thang 80/50',
    subtitle: 'BÀI TẬP HÌNH CẮT–MCAT · Hình bên phải',
    difficulty: 'exam',
    sourceLabel: 'BÀI TẬP HÌNH CẮT-MCAT · Bài 1 (phải)',
    descriptionVi:
      'Khối hình thang đối xứng có 2 rãnh ngang rộng 14 ở hai cánh vát chéo. Rèn kỹ năng xác định ĐÚNG vùng vật liệu bị mặt phẳng cắt đi qua (bỏ qua rãnh rỗng 14!).',
    kind: 'section',
    solid: BAI_1B_SOLID,
    defaultCutMode: 'half-quarter',
    fullSectionBlueprint: makeBai1BFullBlueprint(),
    halfSectionBlueprint: makeHalfSectionP3Blueprint('P₃ — Cắt bán phần (Bài 1B)'),
    tcvnNotesVi: [
      'Vì mặt phẳng cắt đứng đi chính giữa trục đối xứng (nơi có rãnh rộng 14), toàn bộ vùng rãnh 14 phía trên chiều cao 10 là KHÔNG KHÍ → KHÔNG gạch!',
      'Dùng chế độ "Cắt bán phần ¼" trên mô hình 3D để nhìn trực tiếp rãnh 14 ăn sâu vào vách hình thang.',
    ],
    hintsVi: ['Hãy cẩn thận chỉ đổ gạch từ x = ±22 vào ±10 (bỏ trống vùng rãnh 14 ở 2 bên tai!).'],
    checkpoints: [
      {
        id: 'm4-1b-c1',
        conceptTag: 'Gạch đúng vật liệu bị cắt',
        question: 'Trên Bài 1B, mặt phẳng cắt đi qua chính giữa rãnh rộng 14 ở 2 cánh hình thang. Vùng rãnh này có gạch 45° không?',
        options: [
          'Có, gạch toàn bộ hình thang',
          'Không! Chỉ gạch phần thịt đặc chạm mặt phẳng cắt, phần rãnh rỗng phải để trắng',
          'Gạch ngược hướng -45°',
        ],
        correctIndex: 1,
        explanationVi: 'Lưỡi cắt đi qua khoảng không của rãnh 14 nên không có vật liệu bị cắt → tuyệt đối không gạch!',
      },
    ],
  },
  {
    id: 'm4-bai-1c',
    moduleId: 'm4',
    code: 'M4 · Bài 1C',
    title: 'Khối chữ H: Lỗ đứng cắt vòm đáy (Giao tuyến yên ngựa!)',
    subtitle: 'Bài bảng lớp UEH · Giao tuyến 2 mặt trụ',
    difficulty: 'exam',
    sourceLabel: 'Bài bảng lớp · Giao tuyến yên ngựa',
    descriptionVi:
      'Đề thi rất hay gài bẫy: Khi lỗ trụ đứng Ø20 giao với hầm vòm bán nguyệt R16 bên dưới, đường giao nhìn trên P₁ là một đường CONG (dạng yên ngựa) chứ KHÔNG PHẢI đường thẳng ngang!',
    kind: 'section',
    solid: BAI_1C_SOLID,
    defaultCutMode: 'half-quarter',
    fullSectionBlueprint: {
      width: 480,
      height: 360,
      pxPerUnit: 4,
      views: [{ id: 'P1', label: 'P₁ — Hình cắt đứng (chú ý cung giao tuyến yên ngựa!)', x: 80, y: 60, width: 320, height: 176, isTarget: true }],
      givenSegments: [
        { x1: 80, y1: 236, x2: 176, y2: 236, style: 'solid', featureId: 'body' },
        { x1: 304, y1: 236, x2: 400, y2: 236, style: 'solid', featureId: 'body' },
        { x1: 80, y1: 236, x2: 80, y2: 60, style: 'solid', featureId: 'body' },
        { x1: 400, y1: 236, x2: 400, y2: 60, style: 'solid', featureId: 'body' },
        { x1: 80, y1: 60, x2: 200, y2: 60, style: 'solid', featureId: 'body' },
        { x1: 280, y1: 60, x2: 400, y2: 60, style: 'solid', featureId: 'body' },
        { x1: 200, y1: 60, x2: 200, y2: 186, style: 'solid', featureId: 'hole' },
        { x1: 280, y1: 60, x2: 280, y2: 186, style: 'solid', featureId: 'hole' },
        { x1: 240, y1: 42, x2: 240, y2: 252, style: 'center' },
      ],
      givenPaths: [
        { d: 'M 176 236 A 64 64 0 0 1 304 236', style: 'solid', featureId: 'arch' },
      ],
      givenTexts: [
        { x: 240, y: 158, text: 'Dùng công cụ "Đường cong" (S) vẽ giao tuyến Ø20 ∩ R16!', size: 10.5, color: '#1d4ed8', align: 'middle' },
      ],
      solutionSegments: [],
      solutionPaths: [
        // Classic saddle intersection curve dipping slightly at center
        { d: 'M 200 186 Q 240 164 280 186', style: 'solid', featureId: 'hole' },
      ],
      keyPoints: [
        { id: 's-l', x: 200, y: 186, label: 'Trái' },
        { id: 's-m', x: 240, y: 172, label: 'Đỉnh' },
        { id: 's-r', x: 280, y: 186, label: 'Phải' },
      ],
      hatchZones: [
        {
          id: 'b1c-l',
          view: 'P1',
          shouldHatch: true,
          label: 'Thành đặc trái',
          polygon: [
            { x: 80, y: 236 },
            { x: 176, y: 236 },
            { x: 200, y: 186 },
            { x: 200, y: 60 },
            { x: 80, y: 60 },
          ],
        },
        {
          id: 'b1c-r',
          view: 'P1',
          shouldHatch: true,
          label: 'Thành đặc phải',
          polygon: [
            { x: 304, y: 236 },
            { x: 400, y: 236 },
            { x: 400, y: 60 },
            { x: 280, y: 60 },
            { x: 280, y: 186 },
          ],
        },
      ],
    },
    halfSectionBlueprint: makeHalfSectionP3Blueprint('P₃ — Cắt bán phần khối H (Bài 1C)'),
    tcvnNotesVi: [
      'Cắt hai mặt trụ vuông góc (lỗ Ø20 ∩ vòm R16) sinh ra đường cong không gian "yên ngựa" — khi chiếu lên P₁ là một cung cong lõm xuống phía trụ nhỏ!',
      'Dùng công cụ "Đường cong giao tuyến" (S) click 3 điểm (Trái → Đỉnh → Phải) rồi Enter.',
    ],
    hintsVi: ['Bật chế độ "Cắt toàn phần" 3D để nhìn trực diện mặt cong giao tuyến bên trong lòng hầm!'],
    checkpoints: [
      {
        id: 'm4-1c-c1',
        conceptTag: 'Giao tuyến 2 mặt trụ',
        question: 'Khi lỗ trụ đứng Ø20 giao với hầm bán nguyệt R16 nằm ngang, đường giao trên Hình cắt đứng P₁ là hình gì?',
        options: [
          'Đường thẳng nằm ngang',
          'Đường cong yên ngựa (cong về phía trụ có bán kính lớn hơn)',
          'Đường ziczac 45°',
        ],
        correctIndex: 1,
        explanationVi: 'Vì đường kính lỗ (Ø20) khác bán kính vòm (R16), hai mặt trụ giao nhau theo đường cong không gian dạng yên ngựa!',
      },
    ],
  },
];
