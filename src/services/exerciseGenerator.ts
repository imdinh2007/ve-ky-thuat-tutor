import * as THREE from 'three';
import { buildBlueprintFromSolid } from '../engine/projectionEngine';
import { buildBaseSolidGeometry } from '../engine/csgBuilder';
import type {
  AiExerciseKind,
  AiSettings,
  CheckpointPackExercise,
  DifficultyLevel,
  Exercise,
  GridThirdViewExercise,
  MistakeExercise,
  SectionExercise,
} from '../types/exercise';
import type { SolidSpec } from '../types/solid';
import { callGeminiGenerate, callOpenCodeGoChat, extractJsonFromLlm } from './aiClient';

export interface GenerateExerciseRequest {
  kind: AiExerciseKind;
  difficulty: DifficultyLevel;
  customPrompt?: string;
}

const SYSTEM_PROMPT_VI = `Bạn là giáo sư Vẽ kỹ thuật & Hình học họa hình trường UEH.
Nhiệm vụ: tạo ra ĐÚNG MỘT đối tượng JSON duy nhất (không giải thích thừa ngoài JSON) cho một bài tập luyện thi TCVN mới, toàn bộ văn bản bằng tiếng Việt tự nhiên, chuẩn xác thuật ngữ TCVN.
Chú ý cực kỳ quan trọng về hình học CSG (khi loại là "bt05" hoặc "section"):
- Mọi primitive trừ (subtract) lỗ/rãnh phải vượt quá biên ngoài khối chính ít nhất 2mm để tránh lỗi mặt đồng phẳng.
- Hệ tọa độ: X ngang (trái/phải), Y đứng (0 ở đáy, tăng lên trên), Z sâu (âm là phía sau, dương là phía trước).
- Chỉ dùng kind trong ["box", "cylinder", "rotatedSquarePrism", "archTunnel", "prism"].`;

function buildPrompt(req: GenerateExerciseRequest): string {
  const diffVi = req.difficulty === 'basic' ? 'Cơ bản' : req.difficulty === 'medium' ? 'Trung bình' : 'Đề thi UEH';
  const extra = req.customPrompt?.trim() ? `\nYêu cầu bổ sung từ sinh viên: ${req.customPrompt.trim()}` : '';

  if (req.kind === 'bt05') {
    return `Tạo 1 bài tập BT-05 mới (vẽ hình chiếu thứ 3 trên lưới), độ khó: ${diffVi}.${extra}
Schema JSON bắt buộc:
{
  "title": "string",
  "targetView": "P3" | "P2",
  "descriptionVi": "string",
  "hintsVi": ["string", "string"],
  "solid": {
    "id": "ai-bt05-unique",
    "name": "string",
    "bounds": [width, height, depth],
    "operations": [
      { "id": "base", "op": "add", "primitive": { "kind": "box", "width": 40, "height": 10, "depth": 28 }, "position": [0, 5, 0], "featureId": "base", "featureLabel": "Đế" },
      { "id": "boss", "op": "add", "primitive": { "kind": "box", "width": 16, "height": 20, "depth": 14 }, "position": [8, 20, -7], "featureId": "boss", "featureLabel": "Khối bậc" },
      { "id": "cut", "op": "subtract", "primitive": { "kind": "box", "width": 12, "height": 16, "depth": 34 }, "position": [-8, 12, 0], "featureId": "cut", "featureLabel": "Rãnh khoét" }
    ]
  },
  "checkpoints": [
    {
      "id": "c1",
      "conceptTag": "string",
      "question": "string",
      "options": ["A", "B", "C"],
      "correctIndex": 0,
      "explanationVi": "string"
    }
  ]
}`;
  }

  if (req.kind === 'section') {
    return `Tạo 1 bài tập Hình cắt đứng & Cắt bán phần mới (vật thể đối xứng có vòm/lỗ xuyên), độ khó: ${diffVi}.${extra}
Schema JSON bắt buộc:
{
  "title": "string",
  "descriptionVi": "string",
  "hintsVi": ["string", "string"],
  "tcvnNotesVi": ["string", "string"],
  "solid": {
    "id": "ai-sec-unique",
    "name": "string",
    "bounds": [80, 42, 40],
    "operations": [
      { "id": "base", "op": "add", "primitive": { "kind": "box", "width": 80, "height": 14, "depth": 40 }, "position": [0, 7, 0], "featureId": "base", "featureLabel": "Đế" },
      { "id": "upper", "op": "add", "primitive": { "kind": "box", "width": 52, "height": 28, "depth": 36 }, "position": [0, 28, 0], "featureId": "upper", "featureLabel": "Thân trên" },
      { "id": "arch", "op": "subtract", "primitive": { "kind": "archTunnel", "radius": 15, "baseHeight": 0.2, "length": 48, "axis": "z" }, "position": [0, -0.5, 0], "featureId": "arch", "featureLabel": "Vòm đáy" },
      { "id": "hole", "op": "subtract", "primitive": { "kind": "cylinder", "radiusTop": 9, "radiusBottom": 9, "height": 50 }, "position": [0, 21, 0], "featureId": "hole", "featureLabel": "Lỗ trụ" }
    ]
  },
  "checkpoints": [
    { "id": "c1", "conceptTag": "string", "question": "string", "options": ["A","B","C"], "correctIndex": 0, "explanationVi": "string" }
  ]
}`;
  }

  if (req.kind === 'mistake') {
    return `Tạo 1 bài tập "Soi Lỗi TCVN" mới (SVG 460×280 mô tả hình bị sai và hình đúng), độ khó: ${diffVi}.${extra}
Schema JSON bắt buộc:
{
  "title": "string",
  "category": "string",
  "descriptionVi": "string",
  "hintsVi": ["string"],
  "flawedSpec": {
    "segments": [ { "x1": 100, "y1": 80, "x2": 360, "y2": 80, "style": "solid" } ],
    "circles": [],
    "hatches": [ { "points": [[120,80],[200,80],[200,200],[120,200]], "angle": 45 } ],
    "texts": [ { "x": 230, "y": 50, "text": "Chữ minh họa", "size": 12 } ]
  },
  "fixedSpec": {
    "segments": [ { "x1": 100, "y1": 80, "x2": 360, "y2": 80, "style": "solid" } ],
    "circles": [],
    "hatches": [],
    "texts": []
  },
  "hotspots": [
    { "id": "h1", "x": 230, "y": 140, "radius": 38, "title": "string", "ruleRef": "TCVN ...", "explanationVi": "string", "fixVi": "string" }
  ]
}`;
  }

  return `Tạo 1 gói 4 câu hỏi Trạm kiểm tra tư duy (Strategy Checkpoints) ôn thi Vẽ kỹ thuật TCVN, độ khó: ${diffVi}.${extra}
Schema JSON bắt buộc:
{
  "title": "string",
  "topicSummaryVi": "string",
  "descriptionVi": "string",
  "hintsVi": ["string"],
  "checkpoints": [
    { "id": "c1", "conceptTag": "string", "question": "string", "options": ["A", "B", "C", "D"], "correctIndex": 0, "explanationVi": "string" }
  ]
}`;
}

function validateSolidGeometry(solid: SolidSpec): void {
  const geom = buildBaseSolidGeometry(solid);
  const pos = geom.getAttribute('position');
  if (!pos || pos.count < 12) {
    throw new Error('Mô hình 3D AI tạo ra không hợp lệ (rỗng hoặc quá ít mặt).');
  }
  geom.computeBoundingBox();
  const sz = geom.boundingBox?.getSize(new THREE.Vector3());
  if (!sz || sz.x < 1 || sz.y < 1 || sz.z < 1) {
    throw new Error('Kích thước khối 3D AI tạo quá nhỏ hoặc bị lỗi.');
  }
}

function buildSectionExerciseFromSolid(
  id: string,
  title: string,
  desc: string,
  difficulty: DifficultyLevel,
  solid: SolidSpec,
  checkpoints: SectionExercise['checkpoints'],
  hintsVi: string[],
  tcvnNotesVi: string[],
  isAi: boolean,
): SectionExercise {
  const fullBp = buildBlueprintFromSolid(solid, { targetView: 'P1', pxPerUnit: 3.4, gap: 40 });
  const halfBp = buildBlueprintFromSolid(solid, { targetView: 'P3', pxPerUnit: 3.8, gap: 40 });
  return {
    id,
    moduleId: 'm4',
    code: isAi ? 'AI · Cắt' : 'MẪU · Cắt',
    title,
    subtitle: isAi ? 'Bài tập tạo bởi AI (CSG xác thực)' : 'Bài mẫu ngẫu nhiên Offline',
    difficulty,
    sourceLabel: isAi ? 'AI Tạo · TCVN' : 'Bộ tạo Offline',
    descriptionVi: desc,
    kind: 'section',
    solid,
    defaultCutMode: 'half-quarter',
    fullSectionBlueprint: fullBp,
    halfSectionBlueprint: halfBp,
    tcvnNotesVi,
    hintsVi,
    checkpoints,
    isAiGenerated: true,
    createdAt: Date.now(),
  };
}

/** Deterministic offline procedural generator (works with ZERO API keys!) */
export function generateOfflineExercise(req: GenerateExerciseRequest): Exercise {
  const seed = Math.floor(Math.random() * 900 + 100);
  const id = `ai-offline-${req.kind}-${Date.now().toString(36)}`;

  if (req.kind === 'bt05') {
    const w = [34, 38, 42][seed % 3];
    const h = [28, 32, 36][(seed >> 1) % 3];
    const d = [22, 26, 30][(seed >> 2) % 3];
    const targetView: 'P2' | 'P3' = seed % 3 === 0 ? 'P2' : 'P3';
    const notchW = Math.round(w * 0.34);
    const towerX = seed % 2 === 0 ? -w * 0.25 : w * 0.25;
    const solid: SolidSpec = {
      id: `solid-${id}`,
      name: `Khối luyện tập BT-05 #${seed}`,
      bounds: [w, h, d],
      operations: [
        { id: 'base', op: 'add', primitive: { kind: 'box', width: w, height: 10, depth: d }, position: [0, 5, 0], featureId: 'base', featureLabel: 'Đế chính' },
        { id: 'notch', op: 'subtract', primitive: { kind: 'box', width: notchW, height: 14, depth: Math.round(d * 0.45) }, position: [-towerX * 0.5, 5, d * 0.32], featureId: 'notch', featureLabel: 'Khuyết trước' },
        { id: 'tower', op: 'add', primitive: { kind: 'box', width: Math.round(w * 0.42), height: h - 10, depth: Math.round(d * 0.52) }, position: [towerX, 10 + (h - 10) / 2, -d * 0.24], featureId: 'tower', featureLabel: 'Tháp sau' },
        { id: 'slot', op: 'subtract', primitive: { kind: 'box', width: 10, height: 12, depth: Math.round(d * 0.7) }, position: [towerX, h - 4, -d * 0.24], featureId: 'slot', featureLabel: 'Rãnh U đỉnh' },
      ],
      features: [
        { id: 'base', label: 'Đế', role: 'base' },
        { id: 'notch', label: 'Khuyết trước', role: 'slot' },
        { id: 'tower', label: 'Tháp sau', role: 'boss' },
        { id: 'slot', label: 'Rãnh U đỉnh', role: 'slot' },
      ],
    };
    return {
      id,
      moduleId: 'm3',
      code: `AI · #${seed}`,
      title: `BT-05 Tự tạo #${seed}: Khối tháp rãnh U & đế khuyết`,
      subtitle: targetView === 'P3' ? 'Cho P₁ + P₂ → Vẽ P₃' : 'Cho P₁ + P₃ → Vẽ P₂',
      difficulty: req.difficulty,
      sourceLabel: 'Bộ tạo Offline (CSG xác thực)',
      descriptionVi: `Bài tập rèn tư duy hình chiếu thứ 3 được sinh tự động với kích thước bao ${w}×${h}×${d}mm.`,
      kind: 'grid-3rd-view',
      targetView,
      solid,
      gridCols: 4,
      gridRows: 4,
      pxPerUnit: 4.4,
      blueprint: buildBlueprintFromSolid(solid, {
        targetView,
        pxPerUnit: 4.4,
        gap: 48,
        showDottedGrid: true,
      }),
      hintsVi: [
        'Hãy xác định trước số tầng cao độ (đế, đáy rãnh U, đỉnh tháp).',
        'Dùng tia gióng 45° để khóa chính xác ranh giới khuyết mặt trước.',
      ],
      checkpoints: [
        {
          id: `${id}-c1`,
          conceptTag: 'Nhận diện rãnh',
          question: 'Rãnh chữ U trên đỉnh tháp sau có xuất hiện thành nét đứt ở đâu không?',
          options: ['Có thể xuất hiện nét đứt trên hình chiếu vuông góc nếu bị vách che', 'Không bao giờ có nét đứt', 'Chỉ vẽ nét tâm'],
          correctIndex: 0,
          explanationVi: 'Mọi đáy rãnh bị vách đặc che theo phương nhìn đều phải thể hiện bằng nét đứt đều nhau.',
        },
      ],
      isAiGenerated: true,
      createdAt: Date.now(),
    } satisfies GridThirdViewExercise;
  }

  if (req.kind === 'section') {
    const rArch = 13 + (seed % 5);
    const rHole = 8 + (seed % 4);
    const solid: SolidSpec = {
      id: `solid-${id}`,
      name: `Khối cắt tự tạo #${seed}`,
      bounds: [76, 40, 38],
      defaultCutMode: 'half-quarter',
      operations: [
        { id: 'base', op: 'add', primitive: { kind: 'box', width: 76, height: 12, depth: 38 }, position: [0, 6, 0], featureId: 'base', featureLabel: 'Đế 76×38' },
        { id: 'mid', op: 'add', primitive: { kind: 'box', width: 48, height: 28, depth: 32 }, position: [0, 26, 0], featureId: 'mid', featureLabel: 'Thân trên 48' },
        { id: 'arch', op: 'subtract', primitive: { kind: 'archTunnel', radius: rArch, baseHeight: 0.2, length: 44, axis: 'z' }, position: [0, -0.5, 0], featureId: 'arch', featureLabel: `Vòm đáy R${rArch}` },
        { id: 'hole', op: 'subtract', primitive: { kind: 'cylinder', radiusTop: rHole, radiusBottom: rHole, height: 48 }, position: [0, 20, 0], featureId: 'hole', featureLabel: `Lỗ trụ Ø${rHole * 2}` },
      ],
      features: [
        { id: 'base', label: 'Đế', role: 'base' },
        { id: 'arch', label: `Vòm R${rArch}`, role: 'arch' },
        { id: 'hole', label: `Lỗ Ø${rHole * 2}`, role: 'hole' },
      ],
    };
    return buildSectionExerciseFromSolid(
      id,
      `Hình cắt tự tạo #${seed}: Khối bậc vòm R${rArch} & lỗ Ø${rHole * 2}`,
      `Bài tập thực hành cắt đứng & cắt bán phần sinh tự động từ mô hình CSG chuẩn (${rArch}/${rHole * 2}).`,
      req.difficulty,
      solid,
      [
        {
          id: `${id}-c1`,
          conceptTag: 'Giao tuyến vòm & lỗ',
          question: `Lỗ Ø${rHole * 2} cắt vòm R${rArch} sẽ cho nét giao trên P₁ dạng gì?`,
          options: ['Đường cong yên ngựa', 'Đường tròn hoàn hảo', 'Đoạn thẳng chéo 45°'],
          correctIndex: 0,
          explanationVi: 'Hai mặt trụ khác bán kính cắt vuông góc luôn tạo đường cong giao tuyến yên ngựa.',
        },
      ],
      ['Dùng cắt bán phần ¼ trên 3D để quan sát độ sâu thành đặc.'],
      ['Chú ý không gạch mặt cắt xuyên qua vòm R hoặc lỗ Ø.'],
      false,
    );
  }

  if (req.kind === 'mistake') {
    return {
      id,
      moduleId: 'mistakes',
      code: `AI · L${seed}`,
      title: `Soi lỗi tự tạo #${seed}: Gạch xuyên lỗ trụ đứng`,
      subtitle: 'Bài kiểm tra quy tắc gạch mặt cắt TCVN',
      difficulty: req.difficulty,
      sourceLabel: 'Bộ tạo Offline',
      category: 'Gạch mặt cắt',
      svgWidth: 460,
      svgHeight: 280,
      descriptionVi: 'Hãy click vào vùng bị gạch mặt cắt SAI quy ước TCVN trong hình cắt đứng bên dưới.',
      kind: 'mistake',
      hintsVi: ['Kiểm tra phần lỗ rỗng chính giữa vật thể.'],
      checkpoints: [],
      flawedSpec: {
        segments: [
          { x1: 90, y1: 60, x2: 370, y2: 60, style: 'solid' },
          { x1: 90, y1: 220, x2: 370, y2: 220, style: 'solid' },
          { x1: 90, y1: 60, x2: 90, y2: 220, style: 'solid' },
          { x1: 370, y1: 60, x2: 370, y2: 220, style: 'solid' },
          { x1: 190, y1: 60, x2: 190, y2: 220, style: 'solid' },
          { x1: 270, y1: 60, x2: 270, y2: 220, style: 'solid' },
          { x1: 230, y1: 42, x2: 230, y2: 238, style: 'center' },
        ],
        hatches: [
          { points: [[90, 60], [370, 60], [370, 220], [90, 220]], angle: 45, color: '#0f172a' },
        ],
        texts: [{ x: 230, y: 256, text: 'Hình cắt đứng (đang bị lỗi)', size: 12, color: '#be123c' }],
      },
      fixedSpec: {
        segments: [
          { x1: 90, y1: 60, x2: 370, y2: 60, style: 'solid' },
          { x1: 90, y1: 220, x2: 370, y2: 220, style: 'solid' },
          { x1: 90, y1: 60, x2: 90, y2: 220, style: 'solid' },
          { x1: 370, y1: 60, x2: 370, y2: 220, style: 'solid' },
          { x1: 190, y1: 60, x2: 190, y2: 220, style: 'solid' },
          { x1: 270, y1: 60, x2: 270, y2: 220, style: 'solid' },
          { x1: 230, y1: 42, x2: 230, y2: 238, style: 'center' },
        ],
        hatches: [
          { points: [[90, 60], [190, 60], [190, 220], [90, 220]], angle: 45, color: '#047857' },
          { points: [[270, 60], [370, 60], [370, 220], [270, 220]], angle: 45, color: '#047857' },
        ],
        texts: [{ x: 230, y: 256, text: 'Bản sửa đúng: lỗ rỗng để trắng!', size: 12, color: '#047857' }],
      },
      hotspots: [
        {
          id: `${id}-h1`,
          x: 230,
          y: 140,
          radius: 42,
          title: 'Gạch xuyên lỗ rỗng ở giữa!',
          ruleRef: 'TCVN 7583-44',
          explanationVi: 'Lỗ rỗng xuyên suốt không có vật liệu nên tuyệt đối không được gạch chéo 45°.',
          fixVi: 'Chỉ gạch 2 mảng thịt đặc hai bên trái và phải của lỗ.',
        },
      ],
      isAiGenerated: true,
      createdAt: Date.now(),
    } satisfies MistakeExercise;
  }

  return {
    id,
    moduleId: 'ai-library',
    code: `AI · Q${seed}`,
    title: `Bộ câu hỏi tư duy TCVN #${seed}`,
    subtitle: 'Ôn nhanh lý thuyết Hình chiếu & Hình cắt',
    difficulty: req.difficulty,
    sourceLabel: 'Bộ tạo Offline',
    descriptionVi: '4 câu trắc nghiệm phản xạ nhanh về quy tắc TCVN thường ra thi cuối kỳ.',
    topicSummaryVi: 'Gồm câu hỏi về đường 45°, nét đứt cắt bán phần, giao tuyến mặt cong và ghi kích thước.',
    kind: 'checkpoint-pack',
    hintsVi: ['Đọc kỹ từng phương án loại trừ các khái niệm gây nhầm lẫn giữa Mặt cắt và Hình cắt.'],
    checkpoints: [
      {
        id: `${id}-1`,
        conceptTag: 'Hệ góc chiếu thứ 1',
        question: 'Trong hệ TCVN (góc chiếu thứ nhất), hình chiếu cạnh P₃ nhìn từ phía nào và đặt ở đâu?',
        options: ['Nhìn từ TRÁI sang, đặt bên PHẢI P₁', 'Nhìn từ PHẢI sang, đặt bên PHẢI P₁', 'Nhìn từ TRÊN xuống'],
        correctIndex: 0,
        explanationVi: 'Góc chiếu thứ 1 đặt vật thể giữa mắt và mặt phẳng chiếu → nhìn từ trái sang chiếu lên P₃ ở bên phải P₁.',
      },
      {
        id: `${id}-2`,
        conceptTag: 'Vẽ nối tiếp',
        question: 'Hai đường tròn bán kính R₁, R₂ tiếp xúc NGOÀI với nhau thì khoảng cách hai tâm bằng bao nhiêu?',
        options: ['R₁ + R₂', '|R₁ − R₂|', '√(R₁² + R₂²)'],
        correctIndex: 0,
        explanationVi: 'Tiếp xúc ngoài có tâm cung nối nằm ngoài cả hai đường tròn nên d = R₁ + R₂.',
      },
      {
        id: `${id}-3`,
        conceptTag: 'Quy ước cắt dọc',
        question: 'Chi tiết nào KHÔNG bị gạch mặt cắt khi mặt phẳng cắt đi dọc trục?',
        options: ['Vỏ hộp rỗng', 'Trục đặc, bu-lông, gân tăng cứng', 'Bạc lót đồng'],
        correctIndex: 1,
        explanationVi: 'TCVN quy định không gạch mặt cắt dọc trục đặc, bu-lông, đinh tán và gân tăng cứng.',
      },
    ],
    isAiGenerated: true,
    createdAt: Date.now(),
  } satisfies CheckpointPackExercise;
}

export async function generateExerciseWithAi(
  settings: AiSettings,
  req: GenerateExerciseRequest,
): Promise<Exercise> {
  const prompt = `${SYSTEM_PROMPT_VI}\n\n${buildPrompt(req)}`;
  const provider = settings.generatorProvider;

  let raw = '';
  if (provider === 'opencode-go') {
    raw = await callOpenCodeGoChat(settings, [
      { role: 'system', content: SYSTEM_PROMPT_VI },
      { role: 'user', content: buildPrompt(req) },
    ]);
  } else {
    raw = await callGeminiGenerate(settings, prompt);
  }

  const parsed = extractJsonFromLlm<Record<string, unknown>>(raw);
  const id = `ai-${req.kind}-${Date.now().toString(36)}`;
  const title = String(parsed.title || 'Bài tập AI mới');
  const descriptionVi = String(parsed.descriptionVi || 'Bài tập được sinh tự động theo chuẩn TCVN.');
  const hintsVi = Array.isArray(parsed.hintsVi) ? parsed.hintsVi.map(String) : [];
  const checkpoints = Array.isArray(parsed.checkpoints)
    ? (parsed.checkpoints as Exercise['checkpoints'])
    : [];

  if (req.kind === 'bt05') {
    const solid = parsed.solid as SolidSpec;
    if (!solid || !Array.isArray(solid.operations)) {
      throw new Error('Dữ liệu SolidSpec AI trả về thiếu trường operations.');
    }
    solid.id = `solid-${id}`;
    validateSolidGeometry(solid);
    const targetView: 'P2' | 'P3' = parsed.targetView === 'P2' ? 'P2' : 'P3';
    const bp = buildBlueprintFromSolid(solid, {
      targetView,
      pxPerUnit: 4.4,
      gap: 48,
      showDottedGrid: true,
    });
    return {
      id,
      moduleId: 'm3',
      code: 'AI · BT-05',
      title,
      subtitle: `Tạo bởi ${provider === 'opencode-go' ? `OpenCode Go (${settings.opencodeGoModel})` : settings.geminiModel}`,
      difficulty: req.difficulty,
      sourceLabel: `AI Tạo · ${provider === 'opencode-go' ? 'OpenCode Go' : 'Gemini'}`,
      descriptionVi,
      kind: 'grid-3rd-view',
      targetView,
      solid,
      gridCols: 4,
      gridRows: 4,
      pxPerUnit: 4.4,
      blueprint: bp,
      hintsVi,
      checkpoints,
      isAiGenerated: true,
      createdAt: Date.now(),
    };
  }

  if (req.kind === 'section') {
    const solid = parsed.solid as SolidSpec;
    if (!solid || !Array.isArray(solid.operations)) {
      throw new Error('Dữ liệu SolidSpec AI trả về thiếu trường operations.');
    }
    solid.id = `solid-${id}`;
    validateSolidGeometry(solid);
    const tcvnNotesVi = Array.isArray(parsed.tcvnNotesVi)
      ? parsed.tcvnNotesVi.map(String)
      : ['Không gạch mặt cắt xuyên qua lỗ rỗng.'];
    return buildSectionExerciseFromSolid(
      id,
      title,
      descriptionVi,
      req.difficulty,
      solid,
      checkpoints,
      hintsVi,
      tcvnNotesVi,
      true,
    );
  }

  if (req.kind === 'mistake') {
    return {
      id,
      moduleId: 'mistakes',
      code: 'AI · LỖI',
      title,
      subtitle: `Tạo bởi ${provider === 'opencode-go' ? 'OpenCode Go' : 'Gemini'}`,
      difficulty: req.difficulty,
      sourceLabel: 'AI Tạo · TCVN',
      category: String(parsed.category || 'Quy ước TCVN'),
      svgWidth: 460,
      svgHeight: 280,
      descriptionVi,
      kind: 'mistake',
      hintsVi,
      checkpoints: [],
      flawedSpec: parsed.flawedSpec as MistakeExercise['flawedSpec'],
      fixedSpec: parsed.fixedSpec as MistakeExercise['fixedSpec'],
      hotspots: Array.isArray(parsed.hotspots) ? (parsed.hotspots as MistakeExercise['hotspots']) : [],
      isAiGenerated: true,
      createdAt: Date.now(),
    };
  }

  return {
    id,
    moduleId: 'ai-library',
    code: 'AI · QUIZ',
    title,
    subtitle: `Tạo bởi ${provider === 'opencode-go' ? 'OpenCode Go' : 'Gemini'}`,
    difficulty: req.difficulty,
    sourceLabel: 'AI Tạo',
    descriptionVi,
    topicSummaryVi: String(parsed.topicSummaryVi || descriptionVi),
    kind: 'checkpoint-pack',
    hintsVi,
    checkpoints,
    isAiGenerated: true,
    createdAt: Date.now(),
  };
}
