import { buildBlueprintFromSolid } from '../engine/projectionEngine';
import type { GridThirdViewExercise } from '../types/exercise';
import type { SolidSpec } from '../types/solid';

// All 10 BT-05 exercises faithful to VEHINHCHIEUTHU3-1VKT_(1)-drbnyw.pdf
// Exercises 1..6 and 10: Given P1 + P2 -> draw P3
// Exercises 7, 8, 9: Given P1 + P3 -> draw P2

const BT05_SOLIDS: {
  num: number;
  title: string;
  targetView: 'P2' | 'P3';
  gridCols: number;
  gridRows: number;
  difficulty: 'basic' | 'medium' | 'exam';
  noGridDefault?: boolean;
  desc: string;
  hints: string[];
  solid: SolidSpec;
}[] = [
  {
    num: 1,
    title: 'Khối đế khuyết bên trái + vát dốc sau',
    targetView: 'P3',
    gridCols: 4,
    gridRows: 3,
    difficulty: 'basic',
    desc: 'Khối cơ bản gồm đế có rãnh nhỏ bên trái và phần tháp phía sau vát nghiêng một phía. Gióng ngang từ P₁ và qua đường 45° từ P₂.',
    hints: ['Chú ý nét đứt dọc ở rãnh bên trái trên P₁ sẽ thành nét khuất/thấy ngang bên P₃.', 'Mặt vát dốc nhìn từ bên trái sang sẽ là hình chữ nhật nghiêng.'],
    solid: {
      id: 'bt05-1',
      name: 'BT-05 Bài ①',
      bounds: [34, 34, 20],
      operations: [
        { id: 'base', op: 'add', primitive: { kind: 'box', width: 34, height: 11, depth: 20 }, position: [0, 5.5, 0], featureId: 'base', featureLabel: 'Đế' },
        { id: 'notch', op: 'subtract', primitive: { kind: 'box', width: 6, height: 15, depth: 12 }, position: [-14.5, 5.5, 6], featureId: 'notch', featureLabel: 'Khuyết trái' },
        { id: 'top', op: 'add', primitive: { kind: 'extrude', points: [[-6, 10], [17, 10], [17, 23], [6, 34], [-6, 34]], depth: 10, axis: 'z' }, position: [0, 0, -5], featureId: 'top', featureLabel: 'Khối trên vát' },
      ],
      features: [
        { id: 'base', label: 'Đế', role: 'base' },
        { id: 'notch', label: 'Khuyết trước trái', role: 'slot' },
        { id: 'top', label: 'Khối sau vát', role: 'slope' },
      ],
    },
  },
  {
    num: 2,
    title: 'Khối có rãnh gầm & vát góc trước trái',
    targetView: 'P3',
    gridCols: 3,
    gridRows: 4,
    difficulty: 'basic',
    desc: 'Phần đế bị khoét rãnh luồn dưới gầm (hiện 2 nét đứt song song trên P₂). Phần trên phía sau có mặt vát nghiêng bên phải.',
    hints: ['Rãnh dưới gầm cao 6mm → tạo thành 1 đường nét đứt ngang xuyên suốt bên P₃.', 'Phần khối sau chiếm khoảng nửa chiều sâu Z.'],
    solid: {
      id: 'bt05-2',
      name: 'BT-05 Bài ②',
      bounds: [34, 34, 20],
      operations: [
        { id: 'base', op: 'add', primitive: { kind: 'box', width: 34, height: 11, depth: 20 }, position: [0, 5.5, 0], featureId: 'base', featureLabel: 'Đế' },
        { id: 'under', op: 'subtract', primitive: { kind: 'box', width: 24, height: 8, depth: 26 }, position: [0, 2, 0], featureId: 'under', featureLabel: 'Rãnh gầm' },
        { id: 'top', op: 'add', primitive: { kind: 'extrude', points: [[-10, 10], [17, 10], [17, 23], [4, 34], [-10, 34]], depth: 11, axis: 'z' }, position: [0, 0, -4.5], featureId: 'top', featureLabel: 'Khối sau' },
        { id: 'bevel', op: 'subtract', primitive: { kind: 'box', width: 10, height: 28, depth: 10 }, position: [-11, 22, 1], rotation: [0, Math.PI / 4, 0], featureId: 'bevel', featureLabel: 'Vát góc' },
      ],
      features: [
        { id: 'under', label: 'Rãnh gầm đáy', role: 'slot' },
        { id: 'top', label: 'Khối sau vát', role: 'slope' },
      ],
    },
  },
  {
    num: 3,
    title: 'Khối đế có tai trước & mái dốc hình thang cân',
    targetView: 'P3',
    gridCols: 5,
    gridRows: 4,
    difficulty: 'basic',
    desc: 'Khối chữ U có thêm phần tai nhô ra phía trước và khối mái cân đối hình ngũ giác trên P₁.',
    hints: ['Đỉnh mái tạo một nét liền đậm ngang phía trên P₃.', 'Tai nhô phía trước có chiều cao thấp hơn khối mái chính.'],
    solid: {
      id: 'bt05-3',
      name: 'BT-05 Bài ③',
      bounds: [34, 34, 24],
      operations: [
        { id: 'base', op: 'add', primitive: { kind: 'box', width: 34, height: 11, depth: 24 }, position: [0, 5.5, 0], featureId: 'base', featureLabel: 'Đế' },
        { id: 'leftNotch', op: 'subtract', primitive: { kind: 'box', width: 6, height: 15, depth: 12 }, position: [-14.5, 5.5, 8], featureId: 'notch', featureLabel: 'Rãnh trái' },
        { id: 'roof', op: 'add', primitive: { kind: 'extrude', points: [[-10, 10], [17, 10], [17, 23], [3.5, 34], [-10, 23]], depth: 14, axis: 'z' }, position: [0, 0, -5], featureId: 'roof', featureLabel: 'Mái dốc' },
        { id: 'frontTab', op: 'add', primitive: { kind: 'box', width: 12, height: 8, depth: 10 }, position: [3.5, 14, 7], featureId: 'tab', featureLabel: 'Tai nhô trước' },
      ],
      features: [
        { id: 'roof', label: 'Mái dốc cân', role: 'slope' },
        { id: 'tab', label: 'Tai nhô trước', role: 'boss' },
      ],
    },
  },
  {
    num: 4,
    title: 'Khối bậc 4 tầng có thành chữ U bên trái',
    targetView: 'P3',
    gridCols: 3,
    gridRows: 4,
    difficulty: 'medium',
    desc: 'Vật thể gồm 4 mức cao độ rõ rệt: đế có rãnh trước, thành cao xẻ rãnh chữ U bên trái, và khối bậc vừa phía sau bên phải.',
    hints: ['Trên P₃, thành chữ U bên trái là biên bao cao nhất (xuất hiện rãnh khoét nét đứt ở mức giữa).', 'Đừng quên rãnh cắt ở mặt trước đế.'],
    solid: {
      id: 'bt05-4',
      name: 'BT-05 Bài ④',
      bounds: [44, 32, 28],
      operations: [
        { id: 'base', op: 'add', primitive: { kind: 'box', width: 44, height: 8, depth: 28 }, position: [0, 4, 0], featureId: 'base', featureLabel: 'Đế' },
        { id: 'notch', op: 'subtract', primitive: { kind: 'box', width: 8, height: 12, depth: 12 }, position: [-10, 4, 10], featureId: 'notch', featureLabel: 'Rãnh đế trước' },
        { id: 'wallL', op: 'add', primitive: { kind: 'box', width: 12, height: 25, depth: 28 }, position: [-16, 19.5, 0], featureId: 'wallL', featureLabel: 'Thành chữ U' },
        { id: 'slotU', op: 'subtract', primitive: { kind: 'box', width: 16, height: 16, depth: 12 }, position: [-16, 25, 0], featureId: 'slotU', featureLabel: 'Rãnh chữ U' },
        { id: 'blkR', op: 'add', primitive: { kind: 'box', width: 22, height: 17, depth: 14 }, position: [11, 15.5, -7], featureId: 'blkR', featureLabel: 'Khối sau phải' },
      ],
      features: [
        { id: 'wallL', label: 'Thành chữ U trái', role: 'boss' },
        { id: 'slotU', label: 'Rãnh chữ U', role: 'slot' },
        { id: 'blkR', label: 'Khối sau phải', role: 'boss' },
      ],
    },
  },
  {
    num: 5,
    title: 'Khối bậc 4 tầng có khối phải suốt chiều sâu',
    targetView: 'P3',
    gridCols: 3,
    gridRows: 4,
    difficulty: 'medium',
    desc: 'Tương tự bài ④ nhưng phần bậc bên phải có khoét khuyết trước và ăn sâu toàn bộ chiều dày khối.',
    hints: ['So sánh độ sâu Z của thành trái và bậc phải trên P₂.', 'Kiểm tra giao điểm 4 tầng cao độ H = 8, 16, 24, 32.'],
    solid: {
      id: 'bt05-5',
      name: 'BT-05 Bài ⑤',
      bounds: [40, 32, 28],
      operations: [
        { id: 'base', op: 'add', primitive: { kind: 'box', width: 40, height: 8, depth: 28 }, position: [0, 4, 0], featureId: 'base', featureLabel: 'Đế' },
        { id: 'wallL', op: 'add', primitive: { kind: 'box', width: 10, height: 25, depth: 28 }, position: [-15, 19.5, 0], featureId: 'wallL', featureLabel: 'Thành U' },
        { id: 'slotU', op: 'subtract', primitive: { kind: 'box', width: 14, height: 16, depth: 12 }, position: [-15, 25, 0], featureId: 'slotU', featureLabel: 'Rãnh U' },
        { id: 'blkR', op: 'add', primitive: { kind: 'box', width: 16, height: 17, depth: 28 }, position: [12, 15.5, 0], featureId: 'blkR', featureLabel: 'Khối bậc phải' },
        { id: 'cutR', op: 'subtract', primitive: { kind: 'box', width: 10, height: 20, depth: 12 }, position: [16, 16, 10], featureId: 'cutR', featureLabel: 'Khuyết phải' },
      ],
      features: [
        { id: 'wallL', label: 'Thành chữ U', role: 'boss' },
        { id: 'blkR', label: 'Khối bậc phải', role: 'boss' },
      ],
    },
  },
  {
    num: 6,
    title: 'Khối nhà mái nhọn phức hợp (Không có lưới gợi ý!)',
    targetView: 'P3',
    gridCols: 4,
    gridRows: 4,
    difficulty: 'exam',
    noGridDefault: true,
    desc: 'Thử thách sát đề thi nhất trong tờ BT-05: không vẽ sẵn lưới chấm! Hãy tự dùng công cụ tia gióng 45° để dựng từng đỉnh của khối mái tam giác phía trước và tường bậc phía sau.',
    hints: ['Đề bài cố tình bỏ lưới chấm để rèn kỹ năng tự gióng đường 45°.', 'Dùng nút "Tia 45°" trên thanh công cụ để soi vị trí từng đỉnh từ P₁ và P₂.'],
    solid: {
      id: 'bt05-6',
      name: 'BT-05 Bài ⑥',
      bounds: [48, 34, 34],
      operations: [
        { id: 'base', op: 'add', primitive: { kind: 'box', width: 48, height: 10, depth: 34 }, position: [0, 5, 0], featureId: 'base', featureLabel: 'Đế' },
        { id: 'rearWall', op: 'add', primitive: { kind: 'box', width: 48, height: 17, depth: 12 }, position: [0, 17.5, -11], featureId: 'rear', featureLabel: 'Tường sau' },
        { id: 'gable', op: 'add', primitive: { kind: 'extrude', points: [[-10, 9], [10, 9], [0, 34]], depth: 12, axis: 'z' }, position: [-10, 0, 11], featureId: 'gable', featureLabel: 'Mái tam giác trước' },
        { id: 'stepMid', op: 'add', primitive: { kind: 'box', width: 16, height: 11, depth: 14 }, position: [14, 14.5, 3], featureId: 'step', featureLabel: 'Bậc giữa' },
      ],
      features: [
        { id: 'gable', label: 'Mái nhọn trước', role: 'slope' },
        { id: 'rear', label: 'Tường sau', role: 'base' },
      ],
    },
  },
  {
    num: 7,
    title: 'Tìm hình chiếu BẰNG P₂: Khối có rãnh U & mặt dốc',
    targetView: 'P2',
    gridCols: 9,
    gridRows: 6,
    difficulty: 'exam',
    desc: 'Lưu ý đổi chiều! Bài này cho P₁ (đứng) và P₃ (cạnh) → yêu cầu vẽ HÌNH CHIẾU BẰNG P₂ (góc dưới trái) bằng cách gióng từ P₃ xuống đường 45° rồi kéo ngang sang trái!',
    hints: ['Chiều rộng X lấy thẳng từ P₁ xuống.', 'Chiều sâu Z lấy từ P₃ đi xuống đụng đường 45° rồi bẻ ngang sang trái vào P₂.'],
    solid: {
      id: 'bt05-7',
      name: 'BT-05 Bài ⑦',
      bounds: [42, 32, 34],
      operations: [
        { id: 'base', op: 'add', primitive: { kind: 'box', width: 42, height: 8, depth: 34 }, position: [0, 4, 0], featureId: 'base', featureLabel: 'Đế' },
        { id: 'wall', op: 'add', primitive: { kind: 'box', width: 42, height: 25, depth: 16 }, position: [0, 19.5, -9], featureId: 'wall', featureLabel: 'Tường sau' },
        { id: 'slot', op: 'subtract', primitive: { kind: 'box', width: 16, height: 18, depth: 22 }, position: [0, 24, -9], featureId: 'slot', featureLabel: 'Rãnh U trên' },
        { id: 'ramp', op: 'add', primitive: { kind: 'extrude', points: [[-10, 7], [14, 7], [-10, 24]], depth: 18, axis: 'x' }, position: [0, 0, 8], featureId: 'ramp', featureLabel: 'Mặt dốc trước' },
      ],
      features: [
        { id: 'slot', label: 'Rãnh chữ U', role: 'slot' },
        { id: 'ramp', label: 'Mặt dốc trước', role: 'slope' },
      ],
    },
  },
  {
    num: 8,
    title: 'Tìm hình chiếu BẰNG P₂: Thành U cao + bậc phải có dốc',
    targetView: 'P2',
    gridCols: 6,
    gridRows: 5,
    difficulty: 'exam',
    desc: 'Cho trước P₁ và P₃ (cạnh). Hãy chú ý các đường nét đứt ngang trên P₃ để dựng chính xác biên dạng rãnh khuất trên hình chiếu bằng P₂.',
    hints: ['Đưa chuột lên P₃ để tia 45° tự động chiếu xuống vị trí từng vách trên P₂.', 'Kiểm tra rãnh sau bên phải không ăn xuyên xuống đáy.'],
    solid: {
      id: 'bt05-8',
      name: 'BT-05 Bài ⑧',
      bounds: [42, 32, 32],
      operations: [
        { id: 'base', op: 'add', primitive: { kind: 'box', width: 42, height: 8, depth: 32 }, position: [0, 4, 0], featureId: 'base', featureLabel: 'Đế' },
        { id: 'wallL', op: 'add', primitive: { kind: 'box', width: 12, height: 25, depth: 32 }, position: [-15, 19.5, 0], featureId: 'wallL', featureLabel: 'Thành U trái' },
        { id: 'slotU', op: 'subtract', primitive: { kind: 'box', width: 16, height: 14, depth: 12 }, position: [-15, 26, 0], featureId: 'slotU', featureLabel: 'Rãnh chữ U' },
        { id: 'blockR', op: 'add', primitive: { kind: 'box', width: 20, height: 17, depth: 18 }, position: [11, 15.5, -7], featureId: 'blockR', featureLabel: 'Khối sau phải' },
        { id: 'notchR', op: 'subtract', primitive: { kind: 'box', width: 10, height: 10, depth: 22 }, position: [11, 21, -7], featureId: 'notchR', featureLabel: 'Rãnh nhỏ' },
      ],
      features: [
        { id: 'wallL', label: 'Thành U trái', role: 'boss' },
        { id: 'blockR', label: 'Khối phải có rãnh', role: 'slot' },
      ],
    },
  },
  {
    num: 9,
    title: 'Tìm hình chiếu BẰNG P₂: Lăng trụ tam giác khoét rãnh trên đế',
    targetView: 'P2',
    gridCols: 8,
    gridRows: 6,
    difficulty: 'exam',
    desc: 'Bài kinh điển trong đề thi: Lăng trụ tam giác cân đặt trên đế chữ nhật rộng hơn, ở giữa đỉnh có khoét rãnh chữ nhật! Đọc P₁ & P₃ để dựng P₂.',
    hints: ['Trên P₂, sống đỉnh tam giác nằm ngay trục đối xứng và bị đứt quãng bởi rãnh chữ nhật.', 'Chân mặt nghiêng tam giác nằm gọn bên trong biên đế chữ nhật.'],
    solid: {
      id: 'bt05-9',
      name: 'BT-05 Bài ⑨',
      bounds: [36, 26, 28],
      operations: [
        { id: 'base', op: 'add', primitive: { kind: 'box', width: 36, height: 13, depth: 28 }, position: [0, 6.5, 0], featureId: 'base', featureLabel: 'Đế chữ nhật' },
        { id: 'tri', op: 'add', primitive: { kind: 'extrude', points: [[-18, 12], [18, 12], [0, 26]], depth: 20, axis: 'z' }, position: [0, 0, 0], featureId: 'tri', featureLabel: 'Lăng trụ tam giác' },
        { id: 'notch', op: 'subtract', primitive: { kind: 'box', width: 42, height: 10, depth: 10 }, position: [0, 24.5, 0], featureId: 'notch', featureLabel: 'Rãnh đỉnh' },
      ],
      features: [
        { id: 'base', label: 'Đế chữ nhật', role: 'base' },
        { id: 'tri', label: 'Lăng trụ tam giác', role: 'slope' },
        { id: 'notch', label: 'Rãnh chữ nhật đỉnh', role: 'slot' },
      ],
    },
  },
  {
    num: 10,
    title: 'Khối chữ nhật vát chéo mặt trước & hốc chữ U',
    targetView: 'P3',
    gridCols: 5,
    gridRows: 4,
    difficulty: 'medium',
    desc: 'Bài chốt tờ BT-05: nhìn từ P₂ thấy một góc trước trái bị vát chéo rõ ràng cùng hốc bậc chữ U phía trong. Chuyển đủ tất cả giao điểm qua 45° lên P₃.',
    hints: ['Chú ý nét xiên góc trên P₂ không xuất hiện đường nghiêng trên P₁ — nhưng trên P₃ sẽ tạo một cạnh đứng mới!', 'Kiểm tra bậc đáy của hốc chữ U có bị khuất nét đứt không.'],
    solid: {
      id: 'bt05-10',
      name: 'BT-05 Bài ⑩',
      bounds: [36, 28, 26],
      operations: [
        {
          id: 'main',
          op: 'add',
          primitive: {
            kind: 'extrude',
            points: [
              [-18, -13],
              [18, -13],
              [18, 13],
              [-6, 13],
              [-18, 1],
            ],
            depth: 28,
            axis: 'y',
          },
          position: [0, 14, 0],
          featureId: 'main',
          featureLabel: 'Khối vát chéo',
        },
        {
          id: 'recess',
          op: 'subtract',
          primitive: { kind: 'box', width: 16, height: 14, depth: 18 },
          position: [2, 22, 6],
          featureId: 'recess',
          featureLabel: 'Hốc bậc chữ U',
        },
      ],
      features: [
        { id: 'main', label: 'Mặt vát chéo trước trái', role: 'slope' },
        { id: 'recess', label: 'Hốc chữ U', role: 'slot' },
      ],
    },
  },
];

export const MODULE3_BT05_EXERCISES: GridThirdViewExercise[] = BT05_SOLIDS.map((item) => {
  const circled = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩'][item.num - 1];
  return {
    id: `bt05-${item.num}`,
    moduleId: 'm3',
    code: `BT-05 · ${circled}`,
    title: `Bài ${circled}: ${item.title}`,
    subtitle: item.targetView === 'P3' ? 'Cho P₁ + P₂ → Vẽ P₃ (Cạnh)' : 'Cho P₁ + P₃ → Vẽ P₂ (Bằng)',
    difficulty: item.difficulty,
    sourceLabel: `VEHINHCHIEUTHU3-1VKT (BT-05) · Bài ${circled}`,
    descriptionVi: item.desc,
    kind: 'grid-3rd-view',
    targetView: item.targetView,
    solid: item.solid,
    gridCols: item.gridCols,
    gridRows: item.gridRows,
    noGridDefault: item.noGridDefault,
    pxPerUnit: 4.5,
    blueprint: buildBlueprintFromSolid(item.solid, {
      targetView: item.targetView,
      pxPerUnit: 4.5,
      gap: 48,
      showDottedGrid: true,
      noGridDefault: item.noGridDefault,
    }),
    hintsVi: item.hints,
    checkpoints: [
      {
        id: `bt05-${item.num}-c1`,
        conceptTag: 'Hướng gióng 45°',
        question: `Với bài ${circled}, em cần vẽ hình chiếu nào và gióng đường 45° theo hướng nào?`,
        options:
          item.targetView === 'P3'
            ? [
                'Vẽ P₃ (trên phải): gióng ngang từ P₂ tới đường 45° rồi bẻ lên P₃',
                'Vẽ P₂ (dưới trái): gióng xuống từ P₁',
              ]
            : [
                'Vẽ P₃ (trên phải): gióng ngang từ P₁ sang',
                'Vẽ P₂ (dưới trái): gióng xuống từ P₃ tới đường 45° rồi bẻ ngang trái sang P₂',
              ],
        correctIndex: item.targetView === 'P3' ? 0 : 1,
        explanationVi:
          item.targetView === 'P3'
            ? 'Bài cho P₁ (đứng) & P₂ (bằng) nên cần dựng P₃ (cạnh) ở góc trên phải.'
            : 'Bài đặc biệt của BT-05 cho P₁ (đứng) & P₃ (cạnh) nên cần dựng P₂ (bằng) ở góc dưới trái!',
      },
      {
        id: `bt05-${item.num}-c2`,
        conceptTag: 'Thấy vs Khuất',
        question: 'Nếu một cạnh rãnh bị tường phía trước che mất theo hướng nhìn, ta vẽ nét nào?',
        options: ['Nét liền đậm', 'Nét đứt mảnh', 'Không cần vẽ'],
        correctIndex: 1,
        explanationVi: 'Theo TCVN, cạnh khuất luôn vẽ bằng nét đứt đều nhau để thể hiện đầy đủ kết cấu bên trong.',
      },
    ],
  };
});
