import type { RemovedSectionExercise } from '../types/exercise';
import type { SolidSpec } from '../types/solid';

// Bài 2 (BÀI TẬP HÌNH CẮT-MCAT bottom): Horizontal cylindrical shaft Ø40×120 with A-A cross-hole+blind axial drill & B-B milled square flat+cross-hole
const SHAFT_BAI2_SOLID: SolidSpec = {
  id: 'm5-bai2-shaft',
  name: 'Bài 2 — Trục có lỗ ngang, lỗ khoan dọc & vạt phẳng',
  bounds: [120, 40, 40],
  defaultCutMode: 'slice-x',
  defaultCutOffset: -0.62,
  slicePlanes: [
    { label: 'A–A', axis: 'x', position: -40, description: 'Qua lỗ ngang Ø14 & lỗ khoan dọc có chóp côn' },
    { label: 'B–B', axis: 'x', position: 10, description: 'Qua đoạn vạt phẳng chữ nhật & lỗ ngang Ø14' },
  ],
  operations: [
    {
      id: 'shaft',
      op: 'add',
      primitive: { kind: 'cylinder', radiusTop: 20, radiusBottom: 20, height: 120, radialSegments: 48 },
      position: [0, 0, 0],
      rotation: [0, 0, Math.PI / 2],
      featureId: 'shaft',
      featureLabel: 'Thân trục Ø40',
    },
    {
      id: 'axialDrill',
      op: 'subtract',
      primitive: { kind: 'coneDrill', radius: 7, cylLength: 32, tipAngleDeg: 118, axis: 'x' },
      position: [-32, 0, 0],
      rotation: [0, Math.PI, 0],
      featureId: 'axial',
      featureLabel: 'Lỗ khoan dọc mũi côn',
    },
    {
      id: 'crossA',
      op: 'subtract',
      primitive: { kind: 'cylinder', radiusTop: 7, radiusBottom: 7, height: 48, radialSegments: 32 },
      position: [-40, 0, 0],
      rotation: [Math.PI / 2, 0, 0],
      featureId: 'holeA',
      featureLabel: 'Lỗ ngang tại A–A',
    },
    {
      id: 'flatTop',
      op: 'subtract',
      primitive: { kind: 'box', width: 34, height: 14, depth: 46 },
      position: [10, 21, 0],
      featureId: 'flat',
      featureLabel: 'Vạt phẳng mặt trên',
    },
    {
      id: 'flatBot',
      op: 'subtract',
      primitive: { kind: 'box', width: 34, height: 14, depth: 46 },
      position: [10, -21, 0],
      featureId: 'flat',
      featureLabel: 'Vạt phẳng mặt dưới',
    },
    {
      id: 'crossB',
      op: 'subtract',
      primitive: { kind: 'cylinder', radiusTop: 7, radiusBottom: 7, height: 48, radialSegments: 32 },
      position: [10, 0, 0],
      rotation: [Math.PI / 2, 0, 0],
      featureId: 'holeB',
      featureLabel: 'Lỗ ngang tại B–B',
    },
  ],
  features: [
    { id: 'shaft', label: 'Thân trục Ø40', role: 'base' },
    { id: 'axial', label: 'Lỗ khoan mũi côn (A–A)', role: 'hole' },
    { id: 'holeA', label: 'Lỗ ngang A–A', role: 'hole' },
    { id: 'flat', label: 'Đoạn vạt phẳng B–B', role: 'slot' },
    { id: 'holeB', label: 'Lỗ ngang B–B', role: 'hole' },
  ],
};

// Stepped Solid Shaft with Wavy Local Section exposing internal blind bore
const STEPPED_LOCAL_SOLID: SolidSpec = {
  id: 'm5-local-shaft',
  name: 'Trục đặc bậc — Hình cắt riêng phần bằng nét lượn sóng',
  bounds: [120, 44, 44],
  defaultCutMode: 'local-wavy',
  defaultCutOffset: 0,
  localCutBox: {
    center: [-30, 0, 14],
    size: [54, 48, 28],
  },
  operations: [
    {
      id: 's1',
      op: 'add',
      primitive: { kind: 'cylinder', radiusTop: 22, radiusBottom: 22, height: 50, radialSegments: 44 },
      position: [-35, 0, 0],
      rotation: [0, 0, Math.PI / 2],
      featureId: 'big',
      featureLabel: 'Bậc lớn Ø44',
    },
    {
      id: 's2',
      op: 'add',
      primitive: { kind: 'cylinder', radiusTop: 15, radiusBottom: 15, height: 42, radialSegments: 44 },
      position: [11, 0, 0],
      rotation: [0, 0, Math.PI / 2],
      featureId: 'mid',
      featureLabel: 'Bậc giữa Ø30',
    },
    {
      id: 's3',
      op: 'add',
      primitive: { kind: 'cylinder', radiusTop: 11, radiusBottom: 11, height: 28, radialSegments: 44 },
      position: [46, 0, 0],
      rotation: [0, 0, Math.PI / 2],
      featureId: 'small',
      featureLabel: 'Đuôi trục đặc Ø22',
    },
    {
      id: 'bore',
      op: 'subtract',
      primitive: { kind: 'coneDrill', radius: 8, cylLength: 32, tipAngleDeg: 118, axis: 'x' },
      position: [-28, 0, 0],
      rotation: [0, Math.PI, 0],
      featureId: 'bore',
      featureLabel: 'Lỗ rỗng cục bộ đầu trục',
    },
  ],
  features: [
    { id: 'big', label: 'Đầu trục Ø44 (có lỗ)', role: 'base' },
    { id: 'bore', label: 'Lỗ cục bộ', role: 'hole' },
    { id: 'small', label: 'Đuôi trục đặc (KHÔNG cắt dọc!)', role: 'boss' },
  ],
};

export const MODULE5_EXERCISES: RemovedSectionExercise[] = [
  {
    id: 'm5-bai2-aa-bb',
    moduleId: 'm5',
    code: 'M5 · Bài 2',
    title: 'Mặt cắt rời A–A, B–B (Phân biệt Mặt cắt vs Hình cắt)',
    subtitle: 'BÀI TẬP HÌNH CẮT–MCAT · Bài 2',
    difficulty: 'exam',
    sourceLabel: 'BÀI TẬP HÌNH CẮT-MCAT · Bài 2',
    descriptionVi:
      'Đọc kỹ hai hình chiếu của trục ngang, thực hành vẽ mặt cắt rời A–A (qua lỗ ngang & lỗ dọc) và B–B (qua đoạn vạt phẳng & lỗ ngang). Dùng nút chuyển Mặt cắt ↔ Hình cắt để khóa chặt quy tắc TCVN!',
    kind: 'removed-section',
    isRemovedPair: true,
    solid: SHAFT_BAI2_SOLID,
    cutOnlyNoteVi:
      'MẶT CẮT (A–A, B–B): CHỈ vẽ phần vật liệu nằm ĐÚNG trên mặt phẳng cắt! Không vẽ đường bao cạnh phía sau.',
    fullViewNoteVi:
      'HÌNH CẮT (A–A, B–B): Gồm phần vật liệu bị cắt (gạch 45°) CỘNG THÊM mọi đường cạnh thấy nằm ở phía sau mặt phẳng cắt!',
    hintsVi: [
      'Tại A–A: vì mặt phẳng cắt đi qua lỗ ngang xuyên suốt, tiết diện bị tách rời thành 2 nửa (cung trên & cung dưới)! Theo TCVN phải chuyển sang vẽ dạng Hình cắt (vẽ thêm đường bao phía sau để giữ 2 nửa liên kết).',
      'Tại B–B: tương tự, mặt phẳng cắt đi qua đoạn vạt phẳng hình chữ nhật + lỗ ngang.',
      'Dùng nút "Cắt A–A" và "Cắt B–B" trong 3D để nhìn trực tiếp tiết diện!',
    ],
    checkpoints: [
      {
        id: 'm5-b2-c1',
        conceptTag: 'Mặt cắt vs Hình cắt',
        question: 'Điểm khác nhau cốt lõi nhất giữa "Mặt cắt rời" và "Hình cắt" theo TCVN là gì?',
        options: [
          'Mặt cắt chỉ vẽ phần vật liệu chạm mặt phẳng cắt; Hình cắt vẽ thêm cả đường bao thấy phía sau mặt phẳng cắt',
          'Mặt cắt dùng góc gạch 60°, Hình cắt dùng 45°',
          'Không có gì khác nhau',
        ],
        correctIndex: 0,
        explanationVi: 'Đây là câu hỏi lý thuyết chắc chắn gặp trong thi cuối kỳ! Nhớ: Mặt cắt = chỉ lát cắt; Hình cắt = lát cắt + phần thấy phía sau.',
      },
      {
        id: 'm5-b2-c2',
        conceptTag: 'Đứt rời tiết diện',
        question: 'Khi mặt cắt A–A đi qua lỗ tròn làm đường viền bị tách làm 2 mảnh rời nhau, TCVN khuyên xử lý thế nào?',
        options: [
          'Gạch chéo nối 2 mảnh lại',
          'Vẽ thêm nét liền bao phía sau (tức vẽ như Hình cắt) để tránh hiểu nhầm thành 2 chi tiết rời',
          'Bỏ luôn mặt cắt A–A',
        ],
        correctIndex: 1,
        explanationVi: 'TCVN quy định khi mặt phẳng cắt đi qua trục của lỗ hoặc rãnh làm mặt cắt bị chia rời, phải biểu diễn dạng hình cắt.',
      },
    ],
    blueprint: {
      width: 620,
      height: 410,
      pxPerUnit: 3.4,
      views: [
        { id: 'P1', label: 'Hình chiếu đứng (Kéo/click A–A, B–B)', x: 50, y: 50, width: 410, height: 136 },
        { id: 'sectionA', label: 'Mặt cắt A–A', x: 110, y: 240, width: 136, height: 136, isTarget: true },
        { id: 'sectionB', label: 'Mặt cắt B–B', x: 320, y: 240, width: 136, height: 136, isTarget: true },
      ],
      givenSegments: [
        // Front shaft outline (x: 50..458, y: 50..186, center y=118)
        { x1: 50, y1: 50, x2: 458, y2: 50, style: 'solid', featureId: 'shaft' },
        { x1: 50, y1: 186, x2: 458, y2: 186, style: 'solid', featureId: 'shaft' },
        { x1: 50, y1: 50, x2: 50, y2: 186, style: 'solid', featureId: 'shaft' },
        { x1: 458, y1: 50, x2: 458, y2: 186, style: 'solid', featureId: 'shaft' },
        // Axis
        { x1: 36, y1: 118, x2: 472, y2: 118, style: 'center' },
        // Axial blind drill hole (dashed)
        { x1: 50, y1: 94, x2: 146, y2: 94, style: 'dashed', featureId: 'axial' },
        { x1: 50, y1: 142, x2: 146, y2: 142, style: 'dashed', featureId: 'axial' },
        { x1: 146, y1: 94, x2: 162, y2: 118, style: 'dashed', featureId: 'axial' },
        { x1: 146, y1: 142, x2: 162, y2: 118, style: 'dashed', featureId: 'axial' },
        // Milled flat pocket rectangle around B-B
        { x1: 230, y1: 72, x2: 348, y2: 72, style: 'solid', featureId: 'flat' },
        { x1: 230, y1: 164, x2: 348, y2: 164, style: 'solid', featureId: 'flat' },
        { x1: 230, y1: 72, x2: 230, y2: 164, style: 'solid', featureId: 'flat' },
        { x1: 348, y1: 72, x2: 348, y2: 164, style: 'solid', featureId: 'flat' },
        // Cutting plane A-A markers
        { x1: 102, y1: 28, x2: 102, y2: 46, style: 'solid' },
        { x1: 102, y1: 190, x2: 102, y2: 208, style: 'solid' },
        // Cutting plane B-B markers
        { x1: 289, y1: 28, x2: 289, y2: 46, style: 'solid' },
        { x1: 289, y1: 190, x2: 289, y2: 208, style: 'solid' },
        // Crosshairs on section A-A and B-B targets
        { x1: 178, y1: 232, x2: 178, y2: 384, style: 'center' },
        { x1: 102, y1: 308, x2: 254, y2: 308, style: 'center' },
        { x1: 388, y1: 232, x2: 388, y2: 384, style: 'center' },
        { x1: 312, y1: 308, x2: 464, y2: 308, style: 'center' },
        // B-B flat edges top & bottom
        { x1: 346, y1: 262, x2: 430, y2: 262, style: 'solid', featureId: 'flat' },
        { x1: 346, y1: 354, x2: 430, y2: 354, style: 'solid', featureId: 'flat' },
        // Side view Ø40 reference on far right
        { x1: 540, y1: 42, x2: 540, y2: 194, style: 'center' },
        { x1: 472, y1: 118, x2: 608, y2: 118, style: 'center' },
      ],
      givenCircles: [
        { cx: 102, cy: 118, r: 22, style: 'solid', featureId: 'holeA' },
        { cx: 289, cy: 118, r: 22, style: 'solid', featureId: 'holeB' },
        { cx: 540, cy: 118, r: 62, style: 'solid', featureId: 'shaft' },
        { cx: 540, cy: 118, r: 22, style: 'dashed', featureId: 'axial' },
      ],
      givenTexts: [
        { x: 96, y: 24, text: 'A →', size: 13, color: '#1d4ed8', weight: 'bold', mono: true },
        { x: 96, y: 220, text: 'A →', size: 13, color: '#1d4ed8', weight: 'bold', mono: true },
        { x: 283, y: 24, text: 'B →', size: 13, color: '#0f766e', weight: 'bold', mono: true },
        { x: 283, y: 220, text: 'B →', size: 13, color: '#0f766e', weight: 'bold', mono: true },
        { x: 500, y: 50, text: 'Ø', size: 13, weight: 'bold', mono: true },
      ],
      solutionSegments: [
        // A-A top & bottom crescent cross-sections (hole bounds)
        { x1: 112, y1: 286, x2: 244, y2: 286, style: 'solid' },
        { x1: 112, y1: 330, x2: 244, y2: 330, style: 'solid' },
        // B-B hole walls
        { x1: 326, y1: 286, x2: 450, y2: 286, style: 'solid' },
        { x1: 326, y1: 330, x2: 450, y2: 330, style: 'solid' },
      ],
      solutionCircles: [
        { cx: 178, cy: 308, r: 64, style: 'solid' },
        { cx: 388, cy: 308, r: 64, style: 'solid' },
      ],
      hatchZones: [
        {
          id: 'aa-top',
          view: 'sectionA',
          shouldHatch: true,
          label: 'Nửa đặc trên A–A',
          polygon: [
            { x: 118, y: 286 },
            { x: 145, y: 254 },
            { x: 178, y: 244 },
            { x: 211, y: 254 },
            { x: 238, y: 286 },
          ],
        },
        {
          id: 'aa-bot',
          view: 'sectionA',
          shouldHatch: true,
          label: 'Nửa đặc dưới A–A',
          polygon: [
            { x: 118, y: 330 },
            { x: 238, y: 330 },
            { x: 211, y: 362 },
            { x: 178, y: 372 },
            { x: 145, y: 362 },
          ],
        },
        {
          id: 'aa-hole',
          view: 'sectionA',
          shouldHatch: false,
          label: 'Lỗ rỗng A–A',
          errorMessage: 'Lỗi TCVN: Không gạch mặt cắt vào lỗ ngang xuyên suốt tại A–A!',
          polygon: [
            { x: 118, y: 286 },
            { x: 238, y: 286 },
            { x: 238, y: 330 },
            { x: 118, y: 330 },
          ],
        },
        {
          id: 'bb-top',
          view: 'sectionB',
          shouldHatch: true,
          label: 'Nửa đặc trên B–B',
          polygon: [
            { x: 346, y: 262 },
            { x: 430, y: 262 },
            { x: 446, y: 286 },
            { x: 330, y: 286 },
          ],
        },
        {
          id: 'bb-bot',
          view: 'sectionB',
          shouldHatch: true,
          label: 'Nửa đặc dưới B–B',
          polygon: [
            { x: 330, y: 330 },
            { x: 446, y: 330 },
            { x: 430, y: 354 },
            { x: 346, y: 354 },
          ],
        },
      ],
    },
  },
  {
    id: 'm5-local-wavy-shaft',
    moduleId: 'm5',
    code: 'M5 · Riêng phần',
    title: 'Hình cắt riêng phần: Trục đặc bậc có lỗ cục bộ',
    subtitle: 'Vì sao trục đặc / bu-lông / gân KHÔNG cắt dọc?',
    difficulty: 'basic',
    sourceLabel: 'Bài giảng UEH · Quy ước TCVN',
    descriptionVi:
      'Trục đặc không được cắt dọc toàn phần và gạch mặt cắt. Khi cần lộ lỗ khoan nhỏ ở đầu trục, ta CHỈ khoét một hình cắt riêng phần giới hạn bằng NÉT LƯỢN SÓNG mảnh!',
    kind: 'removed-section',
    isRemovedPair: false,
    solid: STEPPED_LOCAL_SOLID,
    hintsVi: [
      'Dùng công cụ "Nét lượn sóng" (W) kéo một đường lượn sóng mảnh bao quanh vùng có lỗ.',
      'Sau đó đổ gạch 45° (H) CHỈ vào phần thịt đặc bao quanh lỗ cục bộ (không gạch phần đuôi trục đặc!).',
    ],
    checkpoints: [
      {
        id: 'm5-lw-c1',
        conceptTag: 'Quy ước chi tiết đặc',
        question: 'Khi vẽ hình cắt đi dọc theo trục của bu-lông, đinh tán, trục đặc hoặc gân tăng cứng, ta phải làm gì?',
        options: [
          'Gạch mặt cắt bình thường như vỏ máy',
          'KHÔNG gạch mặt cắt dọc — giữ nguyên hình chiếu ngoài; nếu có lỗ nhỏ cục bộ thì dùng Hình cắt riêng phần',
          'Tô đen hoàn toàn',
        ],
        correctIndex: 1,
        explanationVi: 'TCVN quy định các chi tiết đặc dạng thanh/trục/gân không bị gạch mặt cắt khi mặt phẳng cắt đi dọc trục của chúng!',
      },
    ],
    blueprint: {
      width: 580,
      height: 290,
      pxPerUnit: 4,
      views: [
        { id: 'P1', label: 'Hình chiếu trục bậc — Dùng nét lượn sóng (W) & Gạch 45° (H) quanh lỗ đầu trục', x: 50, y: 60, width: 480, height: 176, isTarget: true },
      ],
      givenSegments: [
        // Step 1 Ø44 (x: 50..250, y: 60..236)
        { x1: 50, y1: 60, x2: 250, y2: 60, style: 'solid', featureId: 'big' },
        { x1: 50, y1: 236, x2: 250, y2: 236, style: 'solid', featureId: 'big' },
        { x1: 50, y1: 60, x2: 50, y2: 236, style: 'solid', featureId: 'big' },
        { x1: 250, y1: 60, x2: 250, y2: 236, style: 'solid', featureId: 'big' },
        // Step 2 Ø30 (x: 250..418, y: 88..208)
        { x1: 250, y1: 88, x2: 418, y2: 88, style: 'solid' },
        { x1: 250, y1: 208, x2: 418, y2: 208, style: 'solid' },
        { x1: 418, y1: 88, x2: 418, y2: 208, style: 'solid' },
        // Step 3 Ø22 (x: 418..530, y: 104..192)
        { x1: 418, y1: 104, x2: 530, y2: 104, style: 'solid', featureId: 'small' },
        { x1: 418, y1: 192, x2: 530, y2: 192, style: 'solid', featureId: 'small' },
        { x1: 530, y1: 104, x2: 530, y2: 192, style: 'solid', featureId: 'small' },
        // Internal bore exposed by local section (solid lines!)
        { x1: 50, y1: 116, x2: 178, y2: 116, style: 'solid', featureId: 'bore' },
        { x1: 50, y1: 180, x2: 178, y2: 180, style: 'solid', featureId: 'bore' },
        { x1: 178, y1: 116, x2: 198, y2: 148, style: 'solid', featureId: 'bore' },
        { x1: 178, y1: 180, x2: 198, y2: 148, style: 'solid', featureId: 'bore' },
        // Centerline
        { x1: 32, y1: 148, x2: 548, y2: 148, style: 'center' },
      ],
      givenPaths: [
        { d: 'M 222 60 Q 238 98 220 132 Q 204 168 224 202 Q 232 222 218 236', style: 'construction' },
      ],
      givenTexts: [
        { x: 135, y: 262, text: 'Nét lượn sóng mảnh (giới hạn vùng cắt cục bộ)', size: 10.5, color: '#0f766e', align: 'middle' },
        { x: 472, y: 228, text: 'Trục đặc: KHÔNG gạch mặt cắt!', size: 10.5, color: '#b45309', align: 'middle' },
      ],
      solutionSegments: [],
      hatchZones: [
        {
          id: 'lw-top',
          view: 'P1',
          shouldHatch: true,
          label: 'Thành đặc trên đầu trục',
          polygon: [
            { x: 50, y: 60 },
            { x: 222, y: 60 },
            { x: 226, y: 116 },
            { x: 50, y: 116 },
          ],
        },
        {
          id: 'lw-bot',
          view: 'P1',
          shouldHatch: true,
          label: 'Thành đặc dưới đầu trục',
          polygon: [
            { x: 50, y: 180 },
            { x: 222, y: 180 },
            { x: 218, y: 236 },
            { x: 50, y: 236 },
          ],
        },
        {
          id: 'lw-solid-tail',
          view: 'P1',
          shouldHatch: false,
          label: 'Đuôi trục đặc',
          errorMessage: 'Lỗi TCVN: Đuôi trục đặc KHÔNG có lỗ rỗng nên tuyệt đối KHÔNG được gạch mặt cắt dọc!',
          polygon: [
            { x: 418, y: 104 },
            { x: 530, y: 104 },
            { x: 530, y: 192 },
            { x: 418, y: 192 },
          ],
        },
      ],
    },
  },
];
