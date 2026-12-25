import type { DescriptiveGeoExercise, MultiSolidExercise } from '../types/exercise';

const H1_FRONT_BLUEPRINT = {
  width: 300,
  height: 220,
  views: [{ id: 'P1' as const, label: 'P₁ — Hình chiếu đứng (Đề bài)', x: 60, y: 40, width: 180, height: 152 }],
  givenSegments: [
    // Inverted U-block (width 160 -> 40mm * 4px, height 96 -> 24mm * 4px, leg 40, slot 80x48)
    { x1: 70, y1: 96, x2: 230, y2: 96, style: 'solid' as const },
    { x1: 70, y1: 96, x2: 70, y2: 192, style: 'solid' as const },
    { x1: 70, y1: 192, x2: 110, y2: 192, style: 'solid' as const },
    { x1: 110, y1: 192, x2: 110, y2: 144, style: 'solid' as const },
    { x1: 110, y1: 144, x2: 190, y2: 144, style: 'solid' as const },
    { x1: 190, y1: 144, x2: 190, y2: 192, style: 'solid' as const },
    { x1: 190, y1: 192, x2: 230, y2: 192, style: 'solid' as const },
    { x1: 230, y1: 192, x2: 230, y2: 96, style: 'solid' as const },
    // Top boss (64x56 -> 16x14mm)
    { x1: 118, y1: 96, x2: 118, y2: 40, style: 'solid' as const },
    { x1: 118, y1: 40, x2: 182, y2: 40, style: 'solid' as const },
    { x1: 182, y1: 40, x2: 182, y2: 96, style: 'solid' as const },
    // Symmetry centerline
    { x1: 150, y1: 28, x2: 150, y2: 204, style: 'center' as const },
  ],
  solutionSegments: [],
};

const H4_FRONT_BLUEPRINT = {
  width: 320,
  height: 220,
  views: [{ id: 'P1' as const, label: 'P₁ — Hình chiếu đứng (Đề bài)', x: 52, y: 42, width: 216, height: 150 }],
  givenSegments: [
    // Bottom widest tier: 192x44
    { x1: 64, y1: 148, x2: 256, y2: 148, style: 'solid' as const },
    { x1: 64, y1: 148, x2: 64, y2: 192, style: 'solid' as const },
    { x1: 64, y1: 192, x2: 256, y2: 192, style: 'solid' as const },
    { x1: 256, y1: 192, x2: 256, y2: 148, style: 'solid' as const },
    // Mid tier: 128x48
    { x1: 96, y1: 100, x2: 224, y2: 100, style: 'solid' as const },
    { x1: 96, y1: 100, x2: 96, y2: 148, style: 'solid' as const },
    { x1: 224, y1: 100, x2: 224, y2: 148, style: 'solid' as const },
    // Top tier: 64x48
    { x1: 128, y1: 52, x2: 192, y2: 52, style: 'solid' as const },
    { x1: 128, y1: 52, x2: 128, y2: 100, style: 'solid' as const },
    { x1: 192, y1: 52, x2: 192, y2: 100, style: 'solid' as const },
    // Centerline
    { x1: 160, y1: 36, x2: 160, y2: 204, style: 'center' as const },
  ],
  solutionSegments: [],
};

function makeSimpleTopBlueprint(
  label: string,
  givenExtra: { x1: number; y1: number; x2: number; y2: number; style: 'solid' | 'dashed' | 'center' }[],
  circles: { cx: number; cy: number; r: number; style: 'solid' | 'dashed' | 'center' }[] = [],
) {
  return {
    width: 300,
    height: 190,
    views: [{ id: 'P2' as const, label, x: 60, y: 34, width: 180, height: 120 }],
    givenSegments: givenExtra,
    givenCircles: circles,
    solutionSegments: [],
  };
}

export const MODULE1_MULTI_SOLIDS: MultiSolidExercise[] = [
  {
    id: 'm1-h1-h3',
    moduleId: 'm1',
    code: 'BT-K1 · H1–H3',
    title: '1 Hình chiếu đứng → 3 Khối 3D chữ U ngược',
    subtitle: 'BÀI TẬP KHỐI — Trang 1 (H1, H2, H3)',
    difficulty: 'basic',
    sourceLabel: 'BÀI TẬP KHỐI (1) · Trang 1 · H1–H3',
    descriptionVi:
      'Chỉ với một hình chiếu đứng P₁ dạng khối chữ U ngược có phần gờ nổi ở giữa, ta có thể tạo ra vô số vật thể 3D khác nhau hoàn toàn. Hãy phân tích và khám phá 3 đáp án điển hình!',
    kind: 'multi-solid',
    frontBlueprint: H1_FRONT_BLUEPRINT,
    hintsVi: [
      'Đường thẳng đứng trên P₁ có thể là mặt phẳng đứng, mặt trụ, hoặc mặt lăng trụ nghiêng.',
      'Phần rãnh dưới chữ U có thể là rãnh chữ nhật xuyên suốt, vòm trụ tròn hoặc bị khoét một phần chiều sâu.',
      'Hãy luôn kiểm tra cả P₁ và P₂ cùng lúc khi đọc bản vẽ thi.',
    ],
    checkpoints: [
      {
        id: 'm1-h1-c1',
        conceptTag: 'Tư duy đa nghiệm',
        question: 'Khối trụ tròn có đường kính Ø16 đặt trên đỉnh có cho hình chiếu đứng giống khối hộp 16×16 không?',
        options: [
          'Không, hình trụ phải vẽ cong trên P₁',
          'Có! Cả hai đều là hình chữ nhật rộng 16 trên P₁ (khác nhau ở trục tâm và P₂)',
          'Chỉ giống nhau khi có nét đứt',
        ],
        correctIndex: 1,
        explanationVi:
          'Trên P₁, cả khối hộp vuông lẫn khối trụ đứng đều chiếu thành hình chữ nhật. Đây là "bẫy" kinh điển trong đề thi Vẽ kỹ thuật!',
      },
      {
        id: 'm1-h1-c2',
        conceptTag: 'Đọc độ sâu',
        question: 'Nếu rãnh giữa đáy là rãnh suốt chữ nhật và hai bên vát chéo 45°, hình chiếu đứng P₁ có đổi không?',
        options: [
          'Không đổi — mặt vát cạnh trước sau vẫn chiếu trùng biên chữ nhật ngoài',
          'Bắt buộc phải đổi thành tam giác',
          'Phải xóa bỏ đường bao ngoài',
        ],
        correctIndex: 0,
        explanationVi:
          'Khi thay đổi biên dạng theo trục chiều sâu Z (nhìn thấy trên P₂), đường bao lớn nhất theo X–Y vẫn giữ nguyên trên P₁.',
      },
    ],
    solutions: [
      {
        id: 'h1-sol1',
        label: 'Phương án H1: Thuần lăng trụ chữ nhật',
        shortDesc: 'Đế chữ U vuông vắn + gờ hộp chữ nhật phía trên.',
        solid: {
          id: 'm1-h1-sol1',
          name: 'H1 — Khối chữ U hộp + gờ hộp',
          bounds: [40, 38, 28],
          operations: [
            { id: 'b', op: 'add', primitive: { kind: 'box', width: 40, height: 24, depth: 28 }, position: [0, 12, 0], featureId: 'base', featureLabel: 'Đế chữ U' },
            { id: 's', op: 'subtract', primitive: { kind: 'box', width: 20, height: 14, depth: 34 }, position: [0, 5, 0], featureId: 'slot', featureLabel: 'Rãnh đáy' },
            { id: 't', op: 'add', primitive: { kind: 'box', width: 16, height: 14, depth: 16 }, position: [0, 31, 0], featureId: 'boss', featureLabel: 'Gờ đỉnh' },
          ],
          features: [
            { id: 'base', label: 'Đế chữ U', role: 'base' },
            { id: 'slot', label: 'Rãnh chữ nhật', role: 'slot' },
            { id: 'boss', label: 'Gờ hộp chữ nhật', role: 'boss' },
          ],
        },
        blueprint: makeSimpleTopBlueprint('P₂ — Đáp án H1 (Toàn chữ nhật)', [
          { x1: 70, y1: 38, x2: 230, y2: 38, style: 'solid' },
          { x1: 70, y1: 150, x2: 230, y2: 150, style: 'solid' },
          { x1: 70, y1: 38, x2: 70, y2: 150, style: 'solid' },
          { x1: 230, y1: 38, x2: 230, y2: 150, style: 'solid' },
          { x1: 110, y1: 38, x2: 110, y2: 150, style: 'dashed' },
          { x1: 190, y1: 38, x2: 190, y2: 150, style: 'dashed' },
          { x1: 118, y1: 62, x2: 182, y2: 62, style: 'solid' },
          { x1: 118, y1: 126, x2: 182, y2: 126, style: 'solid' },
          { x1: 118, y1: 62, x2: 118, y2: 126, style: 'solid' },
          { x1: 182, y1: 62, x2: 182, y2: 126, style: 'solid' },
          { x1: 150, y1: 28, x2: 150, y2: 162, style: 'center' },
          { x1: 58, y1: 94, x2: 242, y2: 94, style: 'center' },
        ]),
      },
      {
        id: 'h1-sol2',
        label: 'Phương án H2: Trụ tròn + rãnh khoét vòm',
        shortDesc: 'Đế chữ U có 2 góc bo cung + trụ tròn Ø16 ở đỉnh.',
        solid: {
          id: 'm1-h1-sol2',
          name: 'H2 — Đế chữ U + trụ tròn đỉnh',
          bounds: [40, 38, 28],
          operations: [
            { id: 'b', op: 'add', primitive: { kind: 'box', width: 40, height: 24, depth: 28 }, position: [0, 12, 0], featureId: 'base', featureLabel: 'Đế chính' },
            { id: 's', op: 'subtract', primitive: { kind: 'box', width: 20, height: 14, depth: 34 }, position: [0, 5, 0], featureId: 'slot', featureLabel: 'Rãnh đáy' },
            { id: 't', op: 'add', primitive: { kind: 'cylinder', radiusTop: 8, radiusBottom: 8, height: 14 }, position: [0, 31, 0], featureId: 'boss', featureLabel: 'Trụ tròn Ø16' },
            { id: 'c1', op: 'subtract', primitive: { kind: 'box', width: 12, height: 30, depth: 12 }, position: [19, 12, 13], rotation: [0, Math.PI / 4, 0], featureId: 'chamfer', featureLabel: 'Vát góc' },
            { id: 'c2', op: 'subtract', primitive: { kind: 'box', width: 12, height: 30, depth: 12 }, position: [-19, 12, 13], rotation: [0, Math.PI / 4, 0], featureId: 'chamfer', featureLabel: 'Vát góc' },
          ],
          features: [
            { id: 'base', label: 'Đế vát trước', role: 'base' },
            { id: 'boss', label: 'Trụ tròn Ø16', role: 'boss' },
            { id: 'slot', label: 'Rãnh đáy', role: 'slot' },
          ],
        },
        blueprint: makeSimpleTopBlueprint(
          'P₂ — Đáp án H2 (Trụ tròn + vát cạnh)',
          [
            { x1: 70, y1: 38, x2: 230, y2: 38, style: 'solid' },
            { x1: 70, y1: 38, x2: 70, y2: 126, style: 'solid' },
            { x1: 70, y1: 126, x2: 94, y2: 150, style: 'solid' },
            { x1: 94, y1: 150, x2: 206, y2: 150, style: 'solid' },
            { x1: 206, y1: 150, x2: 230, y2: 126, style: 'solid' },
            { x1: 230, y1: 126, x2: 230, y2: 38, style: 'solid' },
            { x1: 110, y1: 38, x2: 110, y2: 150, style: 'dashed' },
            { x1: 190, y1: 38, x2: 190, y2: 150, style: 'dashed' },
            { x1: 150, y1: 28, x2: 150, y2: 162, style: 'center' },
            { x1: 58, y1: 94, x2: 242, y2: 94, style: 'center' },
          ],
          [{ cx: 150, cy: 94, r: 32, style: 'solid' }],
        ),
      },
      {
        id: 'h1-sol3',
        label: 'Phương án H3: Đỉnh lăng trụ xoay 45° (thoi)',
        shortDesc: 'Đế chữ U có 2 rãnh khuyết phía sau + gờ thoi xoay 45°.',
        solid: {
          id: 'm1-h1-sol3',
          name: 'H3 — Đế khoét sau + gờ thoi 45°',
          bounds: [40, 38, 28],
          operations: [
            { id: 'b', op: 'add', primitive: { kind: 'box', width: 40, height: 24, depth: 28 }, position: [0, 12, 0], featureId: 'base', featureLabel: 'Đế chữ U' },
            { id: 's', op: 'subtract', primitive: { kind: 'box', width: 20, height: 14, depth: 34 }, position: [0, 5, 0], featureId: 'slot', featureLabel: 'Rãnh đáy' },
            { id: 't', op: 'add', primitive: { kind: 'rotatedSquarePrism', diagonalHalf: 8, height: 14 }, position: [0, 31, 0], featureId: 'boss', featureLabel: 'Lăng trụ thoi' },
            { id: 'r1', op: 'subtract', primitive: { kind: 'box', width: 10, height: 28, depth: 10 }, position: [0, 12, -13], featureId: 'rearCut', featureLabel: 'Khoét sau' },
          ],
          features: [
            { id: 'base', label: 'Đế khoét sau', role: 'base' },
            { id: 'boss', label: 'Lăng trụ xoay 45°', role: 'boss' },
          ],
        },
        blueprint: makeSimpleTopBlueprint('P₂ — Đáp án H3 (Hình thoi + khoét sau)', [
          { x1: 70, y1: 38, x2: 130, y2: 38, style: 'solid' },
          { x1: 130, y1: 38, x2: 130, y2: 58, style: 'solid' },
          { x1: 130, y1: 58, x2: 170, y2: 58, style: 'solid' },
          { x1: 170, y1: 58, x2: 170, y2: 38, style: 'solid' },
          { x1: 170, y1: 38, x2: 230, y2: 38, style: 'solid' },
          { x1: 70, y1: 38, x2: 70, y2: 150, style: 'solid' },
          { x1: 70, y1: 150, x2: 230, y2: 150, style: 'solid' },
          { x1: 230, y1: 150, x2: 230, y2: 38, style: 'solid' },
          { x1: 110, y1: 38, x2: 110, y2: 150, style: 'dashed' },
          { x1: 190, y1: 38, x2: 190, y2: 150, style: 'dashed' },
          // Diamond boss
          { x1: 150, y1: 62, x2: 182, y2: 94, style: 'solid' },
          { x1: 182, y1: 94, x2: 150, y2: 126, style: 'solid' },
          { x1: 150, y1: 126, x2: 118, y2: 94, style: 'solid' },
          { x1: 118, y1: 94, x2: 150, y2: 62, style: 'solid' },
          { x1: 150, y1: 28, x2: 150, y2: 162, style: 'center' },
          { x1: 58, y1: 94, x2: 242, y2: 94, style: 'center' },
        ]),
      },
    ],
  },
  {
    id: 'm1-h4-h6',
    moduleId: 'm1',
    code: 'BT-K1 · H4–H6',
    title: '1 Hình chiếu đứng → 3 Khối bậc 3 tầng đối xứng',
    subtitle: 'BÀI TẬP KHỐI — Trang 1 (H4, H5, H6)',
    difficulty: 'basic',
    sourceLabel: 'BÀI TẬP KHỐI (1) · Trang 1 · H4–H6',
    descriptionVi:
      'Ba tầng hình chữ nhật xếp chồng đối xứng trên P₁ có thể là 3 trụ tròn đồng tâm (trục bậc), khối đế vuông – giữa tròn – đỉnh vuông, hoặc tổ hợp lục giác/hình thoi!',
    kind: 'multi-solid',
    frontBlueprint: H4_FRONT_BLUEPRINT,
    hintsVi: [
      'Gặp khối đối xứng bậc thang, hãy thử đổi mỗi tầng giữa: Trụ tròn ↔ Hộp vuông ↔ Lục giác đều.',
      'Chú ý ký hiệu Ø trên hình chiếu đứng khi là khối trụ tròn.',
    ],
    checkpoints: [
      {
        id: 'm1-h4-c1',
        conceptTag: 'Nhận diện khối tròn xoay',
        question: 'Để phân biệt 3 tầng đều là hình trụ tròn hay hình hộp chữ nhật chỉ từ P₁, ta dựa vào điều gì?',
        options: [
          'Ký hiệu Ø trước con số kích thước (hoặc vẽ thêm hình chiếu bằng P₂)',
          'Độ dày của nét liền đậm',
          'Màu sắc của giấy vẽ',
        ],
        correctIndex: 0,
        explanationVi:
          'Trên bản vẽ 1 hình chiếu của vật thể tròn xoay, ký hiệu Ø là bắt buộc để khẳng định tiết diện tròn; không có Ø sẽ gây hiểu nhầm sang khối hộp!',
      },
    ],
    solutions: [
      {
        id: 'h4-sol1',
        label: 'Phương án H4: 3 Trụ tròn đồng tâm',
        shortDesc: 'Trục bậc tròn xoay hoàn toàn (Ø48 → Ø32 → Ø16).',
        solid: {
          id: 'm1-h4-sol1',
          name: 'H4 — 3 trụ tròn đồng tâm',
          bounds: [48, 34, 48],
          operations: [
            { id: 't1', op: 'add', primitive: { kind: 'cylinder', radiusTop: 24, radiusBottom: 24, height: 10 }, position: [0, 5, 0], featureId: 'tier1', featureLabel: 'Tầng đáy Ø48' },
            { id: 't2', op: 'add', primitive: { kind: 'cylinder', radiusTop: 16, radiusBottom: 16, height: 12 }, position: [0, 16, 0], featureId: 'tier2', featureLabel: 'Tầng giữa Ø32' },
            { id: 't3', op: 'add', primitive: { kind: 'cylinder', radiusTop: 8, radiusBottom: 8, height: 12 }, position: [0, 28, 0], featureId: 'tier3', featureLabel: 'Tầng đỉnh Ø16' },
          ],
          features: [
            { id: 'tier1', label: 'Đáy Ø48', role: 'base' },
            { id: 'tier2', label: 'Giữa Ø32', role: 'boss' },
            { id: 'tier3', label: 'Đỉnh Ø16', role: 'boss' },
          ],
        },
        blueprint: makeSimpleTopBlueprint(
          'P₂ — Đáp án H4 (3 đường tròn đồng tâm)',
          [
            { x1: 150, y1: 20, x2: 150, y2: 170, style: 'center' },
            { x1: 75, y1: 95, x2: 225, y2: 95, style: 'center' },
          ],
          [
            { cx: 150, cy: 95, r: 58, style: 'solid' },
            { cx: 150, cy: 95, r: 38, style: 'solid' },
            { cx: 150, cy: 95, r: 19, style: 'solid' },
          ],
        ),
      },
      {
        id: 'h4-sol2',
        label: 'Phương án H5: Đế vuông – Giữa tròn – Đỉnh vuông',
        shortDesc: 'Kết hợp khối đa diện và tròn xoay tạo bậc.',
        solid: {
          id: 'm1-h4-sol2',
          name: 'H5 — Vuông / Tròn / Vuông',
          bounds: [48, 34, 48],
          operations: [
            { id: 't1', op: 'add', primitive: { kind: 'box', width: 48, height: 10, depth: 36 }, position: [0, 5, 0], featureId: 'tier1', featureLabel: 'Đế hộp 48×36' },
            { id: 't2', op: 'add', primitive: { kind: 'cylinder', radiusTop: 16, radiusBottom: 16, height: 12 }, position: [0, 16, 0], featureId: 'tier2', featureLabel: 'Tầng giữa Ø32' },
            { id: 't3', op: 'add', primitive: { kind: 'box', width: 16, height: 12, depth: 16 }, position: [0, 28, 0], featureId: 'tier3', featureLabel: 'Đỉnh hộp 16×16' },
          ],
        },
        blueprint: makeSimpleTopBlueprint(
          'P₂ — Đáp án H5 (Vuông – Tròn – Vuông)',
          [
            { x1: 92, y1: 50, x2: 208, y2: 50, style: 'solid' },
            { x1: 92, y1: 140, x2: 208, y2: 140, style: 'solid' },
            { x1: 92, y1: 50, x2: 92, y2: 140, style: 'solid' },
            { x1: 208, y1: 50, x2: 208, y2: 140, style: 'solid' },
            { x1: 131, y1: 76, x2: 169, y2: 76, style: 'solid' },
            { x1: 131, y1: 114, x2: 169, y2: 114, style: 'solid' },
            { x1: 131, y1: 76, x2: 131, y2: 114, style: 'solid' },
            { x1: 169, y1: 76, x2: 169, y2: 114, style: 'solid' },
            { x1: 150, y1: 25, x2: 150, y2: 165, style: 'center' },
            { x1: 75, y1: 95, x2: 225, y2: 95, style: 'center' },
          ],
          [{ cx: 150, cy: 95, r: 38, style: 'solid' }],
        ),
      },
      {
        id: 'h4-sol3',
        label: 'Phương án H6: Đế chữ nhật – Giữa thoi 45° – Đỉnh trụ',
        shortDesc: 'Tầng giữa xoay 45° có đường chéo bằng chiều rộng 32 trên P₁.',
        solid: {
          id: 'm1-h4-sol3',
          name: 'H6 — Chữ nhật / Thoi / Trụ',
          bounds: [48, 34, 48],
          operations: [
            { id: 't1', op: 'add', primitive: { kind: 'box', width: 48, height: 10, depth: 34 }, position: [0, 5, 0], featureId: 'tier1', featureLabel: 'Đế chữ nhật' },
            { id: 't2', op: 'add', primitive: { kind: 'rotatedSquarePrism', diagonalHalf: 16, height: 12 }, position: [0, 16, 0], featureId: 'tier2', featureLabel: 'Tầng thoi 45°' },
            { id: 't3', op: 'add', primitive: { kind: 'cylinder', radiusTop: 8, radiusBottom: 8, height: 12 }, position: [0, 28, 0], featureId: 'tier3', featureLabel: 'Đỉnh trụ Ø16' },
          ],
        },
        blueprint: makeSimpleTopBlueprint(
          'P₂ — Đáp án H6 (Chữ nhật – Thoi – Trụ)',
          [
            { x1: 92, y1: 52, x2: 208, y2: 52, style: 'solid' },
            { x1: 92, y1: 138, x2: 208, y2: 138, style: 'solid' },
            { x1: 92, y1: 52, x2: 92, y2: 138, style: 'solid' },
            { x1: 208, y1: 52, x2: 208, y2: 138, style: 'solid' },
            // Diamond mid-tier
            { x1: 150, y1: 57, x2: 188, y2: 95, style: 'solid' },
            { x1: 188, y1: 95, x2: 150, y2: 133, style: 'solid' },
            { x1: 150, y1: 133, x2: 112, y2: 95, style: 'solid' },
            { x1: 112, y1: 95, x2: 150, y2: 57, style: 'solid' },
            { x1: 150, y1: 25, x2: 150, y2: 165, style: 'center' },
            { x1: 75, y1: 95, x2: 225, y2: 95, style: 'center' },
          ],
          [{ cx: 150, cy: 95, r: 19, style: 'solid' }],
        ),
      },
    ],
  },
];

export const MODULE1_DESCRIPTIVE_GEO: DescriptiveGeoExercise[] = [
  {
    id: 'm1b-alpha-d',
    moduleId: 'm1',
    code: 'HHH · Giao điểm 1',
    title: 'Tìm giao điểm M = α(a // b) ∩ d',
    subtitle: 'Mặt phẳng phụ trợ β ⊃ d, β ⊥ P₂',
    difficulty: 'medium',
    sourceLabel: 'Bài bảng lớp · Hình học họa hình',
    descriptionVi:
      'Cho mặt phẳng α xác định bởi 2 đường thẳng song song a // b và đường thẳng d cắt α. Dùng phương pháp mặt phẳng chiếu phụ trợ β chứa d để tìm chính xác M₁, M₂!',
    kind: 'descriptive-geo',
    hintsVi: [
      'Gắn mặt phẳng chiếu bằng phụ trợ β ⊃ d, β ⊥ P₂ ⇒ vết bằng β₂ trùng khít với d₂.',
      'Giao tuyến GT = α ∩ β có G₂ = a₂ ∩ d₂ và T₂ = b₂ ∩ d₂.',
      'Gióng thẳng đứng lên P₁ tìm G₁ ∈ a₁, T₁ ∈ b₁ → nối G₁T₁ cắt d₁ tại M₁.',
      'Gióng M₁ xuống d₂ được M₂.',
    ],
    checkpoints: [
      {
        id: 'm1b-c1',
        conceptTag: 'Mặt phẳng phụ trợ',
        question: 'Khi chọn β ⊃ d và β ⊥ P₂, hình chiếu bằng của giao tuyến GT = α ∩ β nằm ở đâu?',
        options: [
          'Trùng với đường thẳng d₂ (G₂ = a₂ ∩ d₂, T₂ = b₂ ∩ d₂)',
          'Vuông góc với trục X',
          'Song song với đường thẳng a₁',
        ],
        correctIndex: 0,
        explanationVi:
          'Mọi đường thẳng nằm trong mặt phẳng chiếu bằng β (⊥ P₂) đều có hình chiếu bằng trùng với vết β₂ ≡ d₂.',
      },
    ],
    blueprint: {
      width: 620,
      height: 460,
      views: [],
      givenSegments: [
        // Projection axis X
        { x1: 40, y1: 230, x2: 580, y2: 230, style: 'solid' },
        // Parallel lines a // b in P1 (top)
        { x1: 110, y1: 155, x2: 370, y2: 55, style: 'solid', featureId: 'plane-a' }, // a1
        { x1: 165, y1: 195, x2: 425, y2: 95, style: 'solid', featureId: 'plane-b' }, // b1
        // Parallel lines a // b in P2 (bottom)
        { x1: 110, y1: 315, x2: 370, y2: 410, style: 'solid', featureId: 'plane-a' }, // a2
        { x1: 165, y1: 265, x2: 425, y2: 360, style: 'solid', featureId: 'plane-b' }, // b2
        // Line d in P1 and P2
        { x1: 180, y1: 45, x2: 470, y2: 195, style: 'solid', featureId: 'line-d' }, // d1
        { x1: 180, y1: 420, x2: 470, y2: 270, style: 'solid', featureId: 'line-d' }, // d2
      ],
      givenTexts: [
        { x: 568, y: 222, text: 'x', size: 13, weight: 'bold', mono: true },
        { x: 54, y: 42, text: 'P₁ (Đứng)', size: 11.5, color: '#475569' },
        { x: 54, y: 440, text: 'P₂ (Bằng)', size: 11.5, color: '#475569' },
        { x: 378, y: 58, text: 'a₁', size: 13, color: '#1d4ed8', mono: true },
        { x: 432, y: 98, text: 'b₁', size: 13, color: '#1d4ed8', mono: true },
        { x: 378, y: 416, text: 'a₂', size: 13, color: '#1d4ed8', mono: true },
        { x: 432, y: 366, text: 'b₂', size: 13, color: '#1d4ed8', mono: true },
        { x: 478, y: 196, text: 'd₁', size: 13, color: '#0f172a', mono: true },
        { x: 478, y: 274, text: 'd₂ ≡ β₂', size: 12.5, color: '#0f766e', mono: true },
      ],
      // Exact computed intersections:
      // a2: (110,315)->(370,410), d2: (180,420)->(470,270) => G2 ≈ (255, 368) -> wait let's compute precisely:
      // For t on a2: x=110+260t, y=315+95t. For u on d2: x=180+290u, y=420-150u.
      // 260t - 290u = 70; 95t + 150u = 105 => G2 = (267.4, 372.5) -> xG=267.4!
      // Check G1 on a1: t=(267.4-110)/260=0.6054 => y1=155 - 100*0.6054 = 94.5.
      // For b2: x=165+260t, y=265+95t = d2 (180+290u, 420-150u) => 260t-290u=15, 95t+150u=155
      // => t=0.6518, u=0.5326 => T2 = (334.5, 326.8) -> xT=334.5! Wait let's double check:
      // 165+260*0.6518=334.5; 265+95*0.6518=326.9; 180+290*0.5326=334.5; 420-150*0.5326=340.1 -> re-solve accurately below:
      // G2: 260t - 290u = 70, 95t + 150u = 105. Det = 260*150 - (-290)*95 = 39000+27550 = 66550.
      // tG = (70*150 + 290*105)/66550 = (10500+30450)/66550 = 0.6153 -> G2=(270.0, 373.5), G1=(270.0, 93.5)
      // T2: 260t - 290u = 15, 95t + 150u = 155. tT = (15*150 + 290*155)/66550 = (2250+44950)/66550 = 0.7092 -> T2=(349.4, 332.4), T1=(349.4, 124.1)
      // Intersection M1 of G1T1 with d1: G1(270,93.5)->T1(349.4,124.1), d1(180,45)->(470,195)
      // Actually G1->T1: dx=79.4, dy=30.6; d1: dx=290, dy=150.
      // 270+79.4s = 180+290u, 93.5+30.6s = 45+150u => u = (90+79.4s)/290 => 93.5+30.6s = 45+46.55+41.07s => 1.95 = 10.47s => s=0.186 => M1=(284.8, 99.2), M2=(284.8, 365.8)
      solutionSegments: [
        { x1: 270.0, y1: 373.5, x2: 270.0, y2: 93.5, style: 'construction', id: 'ray-G' },
        { x1: 349.4, y1: 332.4, x2: 349.4, y2: 124.1, style: 'construction', id: 'ray-T' },
        { x1: 270.0, y1: 93.5, x2: 349.4, y2: 124.1, style: 'solid', id: 'line-GT' },
        { x1: 284.8, y1: 99.2, x2: 284.8, y2: 365.8, style: 'construction', id: 'ray-M' },
      ],
      keyPoints: [
        { id: 'G2', x: 270.0, y: 373.5, label: 'G₂' },
        { id: 'T2', x: 349.4, y: 332.4, label: 'T₂' },
        { id: 'G1', x: 270.0, y: 93.5, label: 'G₁' },
        { id: 'T1', x: 349.4, y: 124.1, label: 'T₁' },
        { id: 'M1', x: 284.8, y: 99.2, label: 'M₁' },
        { id: 'M2', x: 284.8, y: 365.8, label: 'M₂' },
      ],
    },
    steps: [
      {
        id: 's1',
        title: 'Chọn mặt phẳng phụ trợ β',
        formula: 'β ⊃ d, β ⊥ P₂ ⇒ β₂ ≡ d₂',
        explanationVi: 'Lấy mặt phẳng chiếu bằng β chứa đường thẳng d. Vì β vuông góc P₂ nên toàn bộ giao tuyến với α sẽ có hình chiếu bằng nằm trên d₂.',
        revealStepIndex: 1,
      },
      {
        id: 's2',
        title: 'Tìm G₂, T₂ trên P₂',
        formula: 'G₂ = a₂ ∩ d₂ ; T₂ = b₂ ∩ d₂',
        explanationVi: 'Hai điểm cắt nhau giữa đường thẳng d₂ và cặp đường song song a₂, b₂ chính là hình chiếu bằng của giao tuyến GT.',
        revealStepIndex: 2,
      },
      {
        id: 's3',
        title: 'Gióng lên P₁ tìm G₁, T₁',
        formula: 'G₁ ∈ a₁ ; T₁ ∈ b₁ → nối G₁T₁',
        explanationVi: 'Từ G₂ và T₂ gióng thẳng đứng vuông góc trục X lên a₁ và b₁, rồi nối G₁T₁.',
        revealStepIndex: 3,
      },
      {
        id: 's4',
        title: 'Chốt giao điểm M₁, M₂',
        formula: 'M₁ = G₁T₁ ∩ d₁ → gióng xuống d₂ tìm M₂',
        explanationVi: 'Giao điểm của G₁T₁ với d₁ là M₁. Gióng thẳng đứng xuống d₂ ta nhận được M₂ hoàn chỉnh!',
        revealStepIndex: 4,
      },
    ],
  },
  {
    id: 'm1b-triangle-visibility',
    moduleId: 'm1',
    code: 'HHH · Thấy – Khuất',
    title: 'Tam giác 1–2–3 cắt đường thẳng d & Xét thấy–khuất',
    subtitle: 'So sánh điểm trùng trên hình chiếu ngược lại',
    difficulty: 'exam',
    sourceLabel: 'Bài bảng lớp · Xét thấy–khuất TCVN',
    descriptionVi:
      'Click vào các giao điểm chồng nhau (I₁ ≡ II₁ trên P₁, III₂ ≡ IV₂ trên P₂) để bắn tia gióng thẳng đứng xuống hình chiếu đối diện so sánh độ xa/độ cao, sau đó click vào các đoạn đường thẳng d để chọn nét Thấy (liền) hay Khuất (đứt)!',
    kind: 'descriptive-geo',
    hintsVi: [
      'Trên P₁ (đứng): điểm nào có độ xa Y lớn hơn (nằm thấp hơn trên P₂) sẽ che khuất điểm kia → THẤY.',
      'Trên P₂ (bằng): điểm nào có độ cao Z lớn hơn (nằm cao hơn trên P₁) sẽ che khuất điểm kia → THẤY.',
      'Sau khi đi qua giao điểm M, trạng thái thấy/khuất của đường thẳng d sẽ đảo chiều!',
    ],
    checkpoints: [
      {
        id: 'm1b-v1',
        conceptTag: 'Quy tắc thấy – khuất P₁',
        question: 'Tại điểm chồng nhau trên P₁, điểm thuộc cạnh nào sẽ nhìn thấy được?',
        options: [
          'Điểm ở phía gần mắt người quan sát hơn (tức nằm THẤP hơn trên P₂)',
          'Điểm nằm gần trục X hơn trên P₂',
          'Luôn ưu tiên cạnh tam giác',
        ],
        correctIndex: 0,
        explanationVi:
          'Nhìn thẳng từ trước ra sau (+Z → -Z), vật thể nào nằm phía trước (gần dưới đáy tờ giấy P₂ hơn) sẽ che khuất vật thể phía sau.',
      },
    ],
    blueprint: {
      width: 620,
      height: 460,
      views: [],
      givenSegments: [
        { x1: 40, y1: 230, x2: 580, y2: 230, style: 'solid' },
        // Triangle 1-2-3 in P1
        { x1: 150, y1: 180, x2: 280, y2: 55, style: 'solid' },
        { x1: 280, y1: 55, x2: 420, y2: 165, style: 'solid' },
        { x1: 420, y1: 165, x2: 150, y2: 180, style: 'solid' },
        // Triangle 1-2-3 in P2
        { x1: 150, y1: 310, x2: 280, y2: 410, style: 'solid' },
        { x1: 280, y1: 410, x2: 420, y2: 285, style: 'solid' },
        { x1: 420, y1: 285, x2: 150, y2: 310, style: 'solid' },
      ],
      givenTexts: [
        { x: 568, y: 222, text: 'x', size: 13, weight: 'bold', mono: true },
        { x: 134, y: 186, text: '1₁', size: 12, color: '#1d4ed8', mono: true },
        { x: 274, y: 46, text: '2₁', size: 12, color: '#1d4ed8', mono: true },
        { x: 428, y: 170, text: '3₁', size: 12, color: '#1d4ed8', mono: true },
        { x: 134, y: 314, text: '1₂', size: 12, color: '#1d4ed8', mono: true },
        { x: 274, y: 428, text: '2₂', size: 12, color: '#1d4ed8', mono: true },
        { x: 428, y: 288, text: '3₂', size: 12, color: '#1d4ed8', mono: true },
        { x: 295, y: 130, text: 'M₁', size: 12, color: '#0f766e', weight: 'bold', mono: true },
        { x: 295, y: 356, text: 'M₂', size: 12, color: '#0f766e', weight: 'bold', mono: true },
      ],
      solutionSegments: [
        { x1: 110, y1: 118, x2: 235, y2: 123, style: 'solid' },
        { x1: 235, y1: 123, x2: 292, y2: 126, style: 'dashed' },
        { x1: 292, y1: 126, x2: 470, y2: 135, style: 'solid' },
      ],
    },
    steps: [
      {
        id: 'vs1',
        title: 'Xét thấy–khuất trên P₁ (nhờ so sánh trên P₂)',
        formula: 'I₁ ∈ (1–2), II₁ ∈ d tại x ≈ 235',
        explanationVi: 'Gióng từ I₁ ≡ II₁ xuống P₂: điểm II₂ (thuộc d) nằm phía sau cạnh 1₂2₂ → d bị khuất sau khi vào biên 1–2 cho tới M₁.',
        revealStepIndex: 1,
      },
      {
        id: 'vs2',
        title: 'Đảo trạng thái qua giao điểm M₁',
        formula: 'Sau M₁: d xuyên ra phía trước mặt phẳng (1–2–3)',
        explanationVi: 'Khi đường thẳng đâm xuyên qua mặt phẳng tại M, phần khuất chuyển thành nét THẤY (liền đậm) ngay sau M₁.',
        revealStepIndex: 2,
      },
    ],
    visibilityPairs: [
      {
        id: 'pair-p1',
        label: 'Kiểm tra I₁ ≡ II₁ (trên P₁)',
        pointX: 232,
        viewA: 'P1',
        yA: 121,
        yB: 373,
        winner: 'Cạnh 1–2 gần mắt hơn ⇒ d₁ KHUẤT',
        explanationVi: 'Trên P₂, điểm I₂ trên cạnh 1₂–2₂ nằm THẤP hơn II₂ trên đường thẳng d₂ → cạnh 1–2 che khuất d từ đây đến M₁.',
      },
      {
        id: 'pair-p2',
        label: 'Kiểm tra III₂ ≡ IV₂ (trên P₂)',
        pointX: 356,
        viewA: 'P2',
        yA: 342,
        yB: 112,
        winner: 'Đường thẳng d₂ nằm TRÊN ⇒ THẤY',
        explanationVi: 'Trên P₁, điểm thuộc d₁ nằm CAO hơn cạnh 2₁–3₁ → từ trên nhìn xuống thấy d₂ nằm trên tam giác 1–2–3!',
      },
    ],
    toggleSegments: [
      {
        id: 'seg-d1-left',
        label: 'Đoạn d₁ bên trái (ngoài tam giác)',
        x1: 110,
        y1: 116,
        x2: 215,
        y2: 121,
        expected: 'solid',
        explanationVi: 'Nằm hoàn toàn ngoài phạm vi hình chiếu tam giác 1–2–3 nên luôn THẤY.',
      },
      {
        id: 'seg-d1-mid',
        label: 'Đoạn d₁ từ biên 1–2 đến M₁',
        x1: 215,
        y1: 121,
        x2: 292,
        y2: 125,
        expected: 'dashed',
        explanationVi: 'Tại điểm cắt I₁ ∈ 1–2, cạnh 1–2 phía trước che mất d → phải vẽ NÉT ĐỨT (khuất)!',
      },
      {
        id: 'seg-d1-right',
        label: 'Đoạn d₁ từ M₁ ra ngoài phải',
        x1: 292,
        y1: 125,
        x2: 470,
        y2: 134,
        expected: 'solid',
        explanationVi: 'Sau khi xuyên qua M₁, d tiến ra phía trước mặt phẳng nên chuyển sang NÉT LIỀN ĐẬM (thấy).',
      },
    ],
  },
];
