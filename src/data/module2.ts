import { buildBlueprintFromSolid } from '../engine/projectionEngine';
import type { TwinCutExercise } from '../types/exercise';
import type { SolidSpec } from '../types/solid';

// Pair 1 (Page 2 H1 vs H2): V/M-notch through-cutout on 45°-rotated square prism vs circular cylinder
const P2_PRISM_SOLID: SolidSpec = {
  id: 'm2-p2-prism',
  name: 'Lăng trụ vuông xoay 45° khoét rãnh chữ V/M',
  bounds: [40, 44, 40],
  operations: [
    {
      id: 'body',
      op: 'add',
      primitive: { kind: 'rotatedSquarePrism', diagonalHalf: 20, height: 44 },
      position: [0, 22, 0],
      featureId: 'body',
      featureLabel: 'Lăng trụ 45°',
    },
    {
      id: 'notch',
      op: 'subtract',
      primitive: {
        kind: 'extrude',
        points: [
          [-10, 12],
          [-10, 34],
          [0, 24],
          [10, 34],
          [10, 12],
        ],
        depth: 50,
        axis: 'z',
      },
      position: [0, 0, 0],
      featureId: 'notch',
      featureLabel: 'Rãnh khoét V/M',
    },
  ],
  features: [
    { id: 'body', label: 'Mặt phẳng lăng trụ', role: 'base' },
    { id: 'notch', label: 'Rãnh V/M (giao tuyến thẳng)', role: 'slot' },
  ],
};

const P2_CYL_SOLID: SolidSpec = {
  id: 'm2-p2-cyl',
  name: 'Hình trụ tròn khoét rãnh chữ V/M',
  bounds: [40, 44, 40],
  operations: [
    {
      id: 'body',
      op: 'add',
      primitive: { kind: 'cylinder', radiusTop: 20, radiusBottom: 20, height: 44, radialSegments: 48 },
      position: [0, 22, 0],
      featureId: 'body',
      featureLabel: 'Mặt trụ tròn',
    },
    {
      id: 'notch',
      op: 'subtract',
      primitive: {
        kind: 'extrude',
        points: [
          [-10, 12],
          [-10, 34],
          [0, 24],
          [10, 34],
          [10, 12],
        ],
        depth: 50,
        axis: 'z',
      },
      position: [0, 0, 0],
      featureId: 'notch',
      featureLabel: 'Rãnh khoét V/M',
    },
  ],
  features: [
    { id: 'body', label: 'Mặt cong trụ tròn', role: 'base' },
    { id: 'notch', label: 'Rãnh V/M (cung elip!)', role: 'slot' },
  ],
};

// Pair 2 (Page 4 H1 vs H2): Left L-stepped notch + right oblique apex slice on pyramid vs cone
const P4_PYRAMID_SOLID: SolidSpec = {
  id: 'm2-p4-pyramid',
  name: 'Hình chóp tứ giác khoét bậc & cắt xiên',
  bounds: [44, 44, 44],
  operations: [
    {
      id: 'pyr',
      op: 'add',
      primitive: { kind: 'cylinder', radiusTop: 0.4, radiusBottom: 22, height: 44, radialSegments: 4 },
      position: [0, 22, 0],
      featureId: 'body',
      featureLabel: 'Hình chóp 45°',
    },
    {
      id: 'stepCut',
      op: 'subtract',
      primitive: { kind: 'box', width: 24, height: 22, depth: 56 },
      position: [-16, 11, 0],
      featureId: 'step',
      featureLabel: 'Khoét bậc trái',
    },
    {
      id: 'obliqueCut',
      op: 'subtract',
      primitive: { kind: 'box', width: 32, height: 60, depth: 60 },
      position: [22, 34, 0],
      rotation: [0, 0, -0.45],
      featureId: 'oblique',
      featureLabel: 'Mặt cắt xiên phải',
    },
  ],
  features: [
    { id: 'body', label: 'Mặt bên chóp', role: 'base' },
    { id: 'step', label: 'Khoét bậc trái', role: 'slot' },
    { id: 'oblique', label: 'Vết cắt xiên', role: 'cut' },
  ],
};

const P4_CONE_SOLID: SolidSpec = {
  id: 'm2-p4-cone',
  name: 'Hình nón tròn xoay khoét bậc & cắt xiên',
  bounds: [44, 44, 44],
  operations: [
    {
      id: 'cone',
      op: 'add',
      primitive: { kind: 'cone', radius: 22, height: 44, radialSegments: 48 },
      position: [0, 22, 0],
      featureId: 'body',
      featureLabel: 'Hình nón',
    },
    {
      id: 'stepCut',
      op: 'subtract',
      primitive: { kind: 'box', width: 24, height: 22, depth: 56 },
      position: [-16, 11, 0],
      featureId: 'step',
      featureLabel: 'Khoét bậc (hyperbol!)',
    },
    {
      id: 'obliqueCut',
      op: 'subtract',
      primitive: { kind: 'box', width: 32, height: 60, depth: 60 },
      position: [22, 34, 0],
      rotation: [0, 0, -0.45],
      featureId: 'oblique',
      featureLabel: 'Cắt xiên (parabol/elip)',
    },
  ],
  features: [
    { id: 'body', label: 'Mặt nón', role: 'base' },
    { id: 'step', label: 'Khoét bậc (cong hyperbol)', role: 'slot' },
    { id: 'oblique', label: 'Vết cắt xiên (cong)', role: 'cut' },
  ],
};

// Pair 3 (Page 3 H1 vs H2): Vertical side truncation on pyramid vs cone
const P3_PYRAMID_SOLID: SolidSpec = {
  id: 'm2-p3-pyr',
  name: 'Chóp tứ giác cắt đứng cạnh trái',
  bounds: [42, 42, 42],
  operations: [
    { id: 'p', op: 'add', primitive: { kind: 'cylinder', radiusTop: 0.4, radiusBottom: 21, height: 42, radialSegments: 4 }, position: [0, 21, 0], featureId: 'body', featureLabel: 'Chóp tứ giác' },
    { id: 'c', op: 'subtract', primitive: { kind: 'box', width: 24, height: 52, depth: 52 }, position: [-21, 21, 0], featureId: 'cut', featureLabel: 'Cắt phẳng đứng' },
  ],
  features: [
    { id: 'body', label: 'Chóp tứ giác', role: 'base' },
    { id: 'cut', label: 'Giao tuyến tam giác', role: 'cut' },
  ],
};

const P3_CONE_SOLID: SolidSpec = {
  id: 'm2-p3-cone',
  name: 'Nón tròn xoay cắt đứng cạnh trái',
  bounds: [42, 42, 42],
  operations: [
    { id: 'p', op: 'add', primitive: { kind: 'cone', radius: 21, height: 42, radialSegments: 48 }, position: [0, 21, 0], featureId: 'body', featureLabel: 'Nón tròn xoay' },
    { id: 'c', op: 'subtract', primitive: { kind: 'box', width: 24, height: 52, depth: 52 }, position: [-21, 21, 0], featureId: 'cut', featureLabel: 'Cắt hyperbol' },
  ],
  features: [
    { id: 'body', label: 'Nón tròn xoay', role: 'base' },
    { id: 'cut', label: 'Giao tuyến hyperbol!', role: 'cut' },
  ],
};

// Pair 4 (Page 5 H1 vs H2): Cylinder with C/T-slot vs Flanged Cylinder with side lugs + C/T-slot
const P5_CYL_SOLID: SolidSpec = {
  id: 'm2-p5-cyl',
  name: 'Hình trụ khoét rãnh chữ C',
  bounds: [40, 44, 40],
  operations: [
    { id: 'cyl', op: 'add', primitive: { kind: 'cylinder', radiusTop: 20, radiusBottom: 20, height: 44, radialSegments: 44 }, position: [0, 22, 0], featureId: 'body', featureLabel: 'Hình trụ' },
    { id: 'slot1', op: 'subtract', primitive: { kind: 'box', width: 16, height: 22, depth: 52 }, position: [14, 22, 0], featureId: 'slot', featureLabel: 'Rãnh ngang chữ C' },
    { id: 'slot2', op: 'subtract', primitive: { kind: 'box', width: 32, height: 22, depth: 18 }, position: [14, 22, 0], featureId: 'slot', featureLabel: 'Khoét sâu chữ C' },
  ],
  features: [
    { id: 'body', label: 'Mặt trụ Ø40', role: 'base' },
    { id: 'slot', label: 'Rãnh khoét chữ C', role: 'slot' },
  ],
};

const P5_FLANGE_SOLID: SolidSpec = {
  id: 'm2-p5-flange',
  name: 'Trụ có 2 tai chữ nhật + rãnh chữ C',
  bounds: [48, 44, 40],
  operations: [
    { id: 'cyl', op: 'add', primitive: { kind: 'cylinder', radiusTop: 20, radiusBottom: 20, height: 44, radialSegments: 44 }, position: [0, 22, 0], featureId: 'body', featureLabel: 'Thân trụ' },
    { id: 'lug', op: 'add', primitive: { kind: 'box', width: 48, height: 44, depth: 20 }, position: [0, 22, 0], featureId: 'lug', featureLabel: '2 tai bên' },
    { id: 'slot1', op: 'subtract', primitive: { kind: 'box', width: 58, height: 22, depth: 10 }, position: [0, 22, 0], featureId: 'slot', featureLabel: 'Rãnh ngang suốt' },
    { id: 'slot2', op: 'subtract', primitive: { kind: 'box', width: 18, height: 22, depth: 48 }, position: [0, 22, 0], featureId: 'slot', featureLabel: 'Khoét lõi' },
  ],
  features: [
    { id: 'body', label: 'Thân trụ', role: 'base' },
    { id: 'lug', label: 'Hai tai chữ nhật', role: 'boss' },
    { id: 'slot', label: 'Rãnh chữ C', role: 'slot' },
  ],
};

// Class-board: Notched Triangular Prism A-B-C (1 -> 2,3 -> 4)
const TRI_PRISM_SOLID: SolidSpec = {
  id: 'm2-tri-prism-abc',
  name: 'Lăng trụ tam giác A–B–C khoét rãnh (1 → 2,3 → 4)',
  bounds: [44, 42, 38],
  operations: [
    {
      id: 'tri',
      op: 'add',
      primitive: { kind: 'prism', sides: 3, radius: 22, height: 42 },
      position: [0, 21, 0],
      rotation: [0, Math.PI / 6, 0],
      featureId: 'prism',
      featureLabel: 'Lăng trụ A–B–C',
    },
    {
      id: 'notch',
      op: 'subtract',
      primitive: { kind: 'box', width: 22, height: 14, depth: 50 },
      position: [12, 24, 0],
      featureId: 'notch',
      featureLabel: 'Rãnh 1→2,3→4',
    },
  ],
  features: [
    { id: 'prism', label: 'Lăng trụ tam giác A–B–C', role: 'base' },
    { id: 'notch', label: 'Rãnh khoét 1→2,3→4', role: 'slot' },
  ],
};

function makePairBlueprint(solid: SolidSpec, pxPerUnit = 3.2) {
  return buildBlueprintFromSolid(solid, {
    targetView: 'P3',
    pxPerUnit,
    gap: 36,
    showDottedGrid: false,
  });
}

export const MODULE2_EXERCISES: TwinCutExercise[] = [
  {
    id: 'm2-pair-1',
    moduleId: 'm2',
    code: 'Cặp 1 · Trang 2',
    title: 'Khoét rãnh chữ V/M: Lăng trụ 45° vs. Hình trụ tròn',
    subtitle: 'BÀI TẬP KHỐI — Trang 2 (H1 vs. H2)',
    difficulty: 'medium',
    sourceLabel: 'BÀI TẬP KHỐI (1) · Trang 2',
    descriptionVi:
      'Cùng một vết khoét V/M y hệt nhau trên hình chiếu đứng P₁: bên trái là đa diện (giao tuyến GẤP KHÚC THẲNG), bên phải là mặt tròn xoay (giao tuyến CONG ELIP!).',
    kind: 'twin-cut',
    leftLabel: 'H1 — Lăng trụ vuông xoay 45°',
    leftTag: 'Đa diện → Nét thẳng',
    leftSolid: P2_PRISM_SOLID,
    leftBlueprint: makePairBlueprint(P2_PRISM_SOLID),
    rightLabel: 'H2 — Hình trụ tròn Ø40',
    rightTag: 'Tròn xoay → Cung cong',
    rightSolid: P2_CYL_SOLID,
    rightBlueprint: makePairBlueprint(P2_CYL_SOLID),
    comparisonNoteVi:
      'Bí quyết ăn điểm tuyệt đối: Khi mặt phẳng nghiêng cắt vào mặt trụ tròn (H2), trên hình chiếu cạnh P₃ luôn hiện đường CONG ELIP nối mượt qua các điểm gióng 45° — tuyệt đối không nối thẳng!',
    hintsVi: [
      'Lấy 3–5 cao độ trên vết khoét ở P₁, gióng ngang qua P₃.',
      'Đọc độ sâu Z tại chính mặt cắt đó trên P₂, bắn qua đường 45° lên P₃ để lấy điểm đặc biệt.',
      'H1 nối thẳng bằng thước; H2 uốn mượt bằng đường cong spline!',
    ],
    checkpoints: [
      {
        id: 'm2-p1-c1',
        conceptTag: 'Đa diện vs Tròn xoay',
        question: 'Dưới cùng vết cắt nghiêng trên P₁, hình chiếu cạnh P₃ của hình trụ tròn H2 có hình dạng gì?',
        options: [
          'Đoạn thẳng gấp khúc như lăng trụ H1',
          'Đường cong (cung elip) vì mặt phẳng cắt xiên qua mặt trụ',
          'Đường tròn hoàn hảo',
        ],
        correctIndex: 1,
        explanationVi: 'Giao tuyến giữa mặt phẳng xiên và mặt trụ tròn là elip, chiếu lên P₃ thành cung cong trơn.',
      },
      {
        id: 'm2-p1-c2',
        conceptTag: 'Đường 45°',
        question: 'Để tìm điểm trung gian trên P₃ từ hình chiếu bằng P₂ của H2, ta dùng thao tác nào?',
        options: [
          'Bắn ngang từ P₂ tới đường 45° rồi gióng thẳng đứng lên gặp tia ngang từ P₁',
          'Vẽ đại một cung tròn bằng mắt',
          'Lấy trung bình cộng chiều cao P₁',
        ],
        correctIndex: 0,
        explanationVi: 'Đường nghiêng 45° chuyển chính xác tọa độ chiều sâu Z từ P₂ sang trục ngang của P₃.',
      },
    ],
  },
  {
    id: 'm2-pair-2',
    moduleId: 'm2',
    code: 'Cặp 2 · Trang 4',
    title: 'Khoét bậc trái & Cắt xiên phải: Chóp 45° vs. Nón',
    subtitle: 'BÀI TẬP KHỐI — Trang 4 (H1 vs. H2)',
    difficulty: 'exam',
    sourceLabel: 'BÀI TẬP KHỐI (1) · Trang 4',
    descriptionVi:
      'Cắt phức hợp kết hợp cả rãnh bậc vuông góc và lát cắt xiên xuyên qua trục. So sánh trực quan giao tuyến tam giác/đa giác (chóp) với hyperbol/elip (nón)!',
    kind: 'twin-cut',
    leftLabel: 'H1 — Hình chóp tứ giác 45°',
    leftTag: 'Cạnh thẳng gấp khúc',
    leftSolid: P4_PYRAMID_SOLID,
    leftBlueprint: makePairBlueprint(P4_PYRAMID_SOLID),
    rightLabel: 'H2 — Hình nón tròn xoay',
    rightTag: 'Hyperbol + Parabol/Elip',
    rightSolid: P4_CONE_SOLID,
    rightBlueprint: makePairBlueprint(P4_CONE_SOLID),
    comparisonNoteVi:
      'Lát cắt thẳng đứng bên trái cắt song song trục nón tạo đường HYPERBOL trên P₃! Đừng bao giờ vẽ nó thành đoạn thẳng.',
    hintsVi: [
      'Với hình nón, mặt phẳng cắt ∥ trục → nhánh Hyperbol.',
      'Mặt phẳng cắt xiên qua tất cả đường sinh → Elip.',
      'Với hình chóp, chỉ cần tìm giao điểm trên các cạnh bên rồi nối thẳng.',
    ],
    checkpoints: [
      {
        id: 'm2-p2-c1',
        conceptTag: 'Thiết diện nón',
        question: 'Mặt phẳng cắt đứng bên trái song song với trục hình nón H2 tạo ra đường giao tuyến nào trên P₃?',
        options: ['Hình chữ nhật', 'Đường cong Hyperbol', 'Đoạn thẳng ngang'],
        correctIndex: 1,
        explanationVi: 'Mặt phẳng song song trục (hoặc cắt 2 phần mặt nón) luôn cắt mặt nón theo đường cong Hyperbol.',
      },
    ],
  },
  {
    id: 'm2-pair-3',
    moduleId: 'm2',
    code: 'Cặp 3 · Trang 3',
    title: 'Vát đứng cạnh bên: Chóp tứ giác vs. Nón tròn xoay',
    subtitle: 'BÀI TẬP KHỐI — Trang 3 (H1 vs. H2)',
    difficulty: 'basic',
    sourceLabel: 'BÀI TẬP KHỐI (1) · Trang 3',
    descriptionVi:
      'Bài khởi động hoàn hảo về giao tuyến cơ bản: cắt dọc song song trục trên chóp tứ giác (ra hình tam giác) và trên nón tròn xoay (ra cung hyperbol).',
    kind: 'twin-cut',
    leftLabel: 'H1 — Chóp tứ giác cắt đứng',
    leftTag: 'Tam giác phẳng',
    leftSolid: P3_PYRAMID_SOLID,
    leftBlueprint: makePairBlueprint(P3_PYRAMID_SOLID),
    rightLabel: 'H2 — Hình nón cắt đứng',
    rightTag: 'Cung Hyperbol',
    rightSolid: P3_CONE_SOLID,
    rightBlueprint: makePairBlueprint(P3_CONE_SOLID),
    comparisonNoteVi:
      'Quan sát đỉnh vòm trên P₃: ở H1 là đỉnh nhọn sắc cạnh, ở H2 là đỉnh cong mượt tại đúng cao độ đường sinh trên P₁!',
    hintsVi: [
      'Xác định điểm cao nhất của vết cắt trên P₁ (nằm tại cạnh/đường sinh ngoài cùng).',
      'Xác định bề rộng đáy trên P₂ rồi chuyển sang P₃ qua đường 45°.',
    ],
    checkpoints: [
      {
        id: 'm2-p3-c1',
        conceptTag: 'Điểm cao nhất',
        question: 'Đỉnh của nhánh hyperbol trên P₃ (nón H2) nằm ở đâu?',
        options: [
          'Chạm đỉnh chóp nón',
          'Nằm trên trục đối xứng của P₃ tại cao độ mặt cắt ở P₁',
          'Nằm ở mặt đáy',
        ],
        correctIndex: 1,
        explanationVi: 'Điểm cao nhất thuộc đường sinh chính giữa đối diện mặt cắt, nên nằm ngay trên trục đối xứng P₃.',
      },
    ],
  },
  {
    id: 'm2-pair-4',
    moduleId: 'm2',
    code: 'Cặp 4 · Trang 5',
    title: 'Khoét rãnh chữ C: Trụ trơn vs. Trụ có 2 tai chữ nhật',
    subtitle: 'BÀI TẬP KHỐI — Trang 5 (H1 vs. H2)',
    difficulty: 'exam',
    sourceLabel: 'BÀI TẬP KHỐI (1) · Trang 5',
    descriptionVi:
      'Thử thách kinh điển cuối tờ BÀI TẬP KHỐI: thêm 2 tai chữ nhật bên hông trụ làm xuất hiện thêm giao tuyến đứng giữa mặt phẳng tai và thân trụ.',
    kind: 'twin-cut',
    leftLabel: 'H1 — Trụ khoét chữ C',
    leftTag: 'Trụ đơn',
    leftSolid: P5_CYL_SOLID,
    leftBlueprint: makePairBlueprint(P5_CYL_SOLID, 2.8),
    rightLabel: 'H2 — Trụ có 2 tai + rãnh C',
    rightTag: 'Trụ + tai hộp',
    rightSolid: P5_FLANGE_SOLID,
    rightBlueprint: makePairBlueprint(P5_FLANGE_SOLID, 2.6),
    comparisonNoteVi:
      'Khi khoét rãnh ngang vào phần tai phẳng (H2), đoạn rãnh nằm trong tai là đường thẳng; đoạn ăn vào thân trụ là đường sinh thẳng đứng ở ranh giới tiếp giao.',
    hintsVi: ['Hãy bật nút "Tô màu theo mặt" trong 3D sau khi mở khóa để phân tách rõ mặt tai và mặt trụ!'],
    checkpoints: [
      {
        id: 'm2-p4-c1',
        conceptTag: 'Phân biệt mặt tai & mặt trụ',
        question: 'Phần rãnh chữ C khoét trên mặt ngoài của tai chữ nhật có giao tuyến là gì?',
        options: ['Hình elip', 'Đường thẳng đứng / ngang sắc cạnh', 'Đường tròn'],
        correctIndex: 1,
        explanationVi: 'Giao giữa 2 mặt phẳng (tai chữ nhật và thành rãnh) luôn là đoạn thẳng.',
      },
    ],
  },
  {
    id: 'm2-board-abc',
    moduleId: 'm2',
    code: 'Bảng lớp · A–B–C',
    title: 'Lăng trụ tam giác A–B–C khoét rãnh (1 → 2,3 → 4)',
    subtitle: 'Bài mẫu trên bảng lớp UEH',
    difficulty: 'medium',
    sourceLabel: 'Bài bảng lớp · Giao tuyến đa diện',
    descriptionVi:
      'Luyện quy tắc đánh số đỉnh giao tuyến 1 → 2, 3 → 4 khi khoét rãnh chữ nhật vào lăng trụ tam giác đều A–B–C. Nắm chắc bài này sẽ không bao giờ nhầm thứ tự nối cạnh!',
    kind: 'twin-cut',
    isSingle: true,
    leftLabel: 'Lăng trụ tam giác A–B–C khoét rãnh',
    leftTag: 'Đánh số 1 → 2,3 → 4',
    leftSolid: TRI_PRISM_SOLID,
    leftBlueprint: makePairBlueprint(TRI_PRISM_SOLID, 3.2),
    rightLabel: 'Lăng trụ tam giác A–B–C khoét rãnh',
    rightTag: 'Đánh số 1 → 2,3 → 4',
    rightSolid: TRI_PRISM_SOLID,
    rightBlueprint: makePairBlueprint(TRI_PRISM_SOLID, 3.2),
    comparisonNoteVi:
      'Thứ tự nối chuẩn trên P₃: Điểm 1 (trên cạnh đứng) → tách đôi sang 2 và 3 (mặt nghiêng đối xứng) → hội tụ tại 4 (đáy rãnh).',
    hintsVi: ['Kiểm tra mặt nào quay ra trước (thấy — liền đậm), mặt nào khuất sau thân lăng trụ (đứt).'],
    checkpoints: [
      {
        id: 'm2-abc-c1',
        conceptTag: 'Thứ tự nối đỉnh',
        question: 'Tại sao ta phải đánh số đỉnh 1 → 2, 3 → 4 trước khi vẽ hình chiếu cạnh P₃?',
        options: [
          'Để đẹp bản vẽ',
          'Để nối đúng các cặp điểm nằm CÙNG TRÊN 1 MẶT PHẲNG của lăng trụ, tránh nối chéo sai',
          'Vì giáo viên bắt buộc trên P₁',
        ],
        correctIndex: 1,
        explanationVi: 'Hai điểm chỉ nối được bằng đoạn thẳng khi cùng nằm trên một mặt phẳng của đa diện.',
      },
    ],
  },
];
