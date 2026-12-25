import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Loader2, Save, Settings2, Sparkles, X } from 'lucide-react';
import { generateExerciseWithAi, generateOfflineExercise } from '../../services/exerciseGenerator';
import type { AiExerciseKind, AiSettings, DifficultyLevel, Exercise } from '../../types/exercise';
import { Viewer3D } from '../viewer3d/Viewer3D';
import { MistakeSceneSvg } from '../exam/MistakeSceneSvg';

export interface AiGeneratorModalProps {
  open: boolean;
  onClose: () => void;
  defaultKind?: AiExerciseKind;
  settings: AiSettings;
  onSaveExercise: (ex: Exercise) => void;
  onOpenSettings: () => void;
}

const KINDS: { id: AiExerciseKind; label: string; desc: string }[] = [
  { id: 'bt05', label: 'Hình chiếu thứ 3 (BT-05)', desc: 'Sinh khối 3D CSG → tự chiếu P₁/P₂/P₃ & chấm điểm tự động' },
  { id: 'section', label: 'Hình cắt đứng / ½–½', desc: 'Sinh vật thể đối xứng có vòm/lỗ xuyên & mặt cắt 3D' },
  { id: 'mistake', label: 'Soi Lỗi TCVN', desc: 'Sinh hình vẽ có lỗi sai kèm bản sửa chuẩn & quy tắc TCVN' },
  { id: 'checkpoint', label: 'Trạm câu hỏi tư duy', desc: 'Sinh bộ trắc nghiệm lý thuyết Hình họa & Vẽ kỹ thuật' },
];

export function AiGeneratorModal({
  open,
  onClose,
  defaultKind = 'bt05',
  settings,
  onSaveExercise,
  onOpenSettings,
}: AiGeneratorModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [kind, setKind] = useState<AiExerciseKind>(defaultKind);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('exam');
  const [customPrompt, setCustomPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<Exercise | null>(null);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open) {
      setKind(defaultKind);
      setError(null);
      setPreview(null);
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [open, defaultKind]);

  const hasKey =
    settings.generatorProvider === 'opencode-go'
      ? Boolean(settings.opencodeGoApiKey.trim())
      : Boolean(settings.geminiApiKey.trim());

  const handleGenerateAi = async () => {
    setLoading(true);
    setError(null);
    try {
      const ex = await generateExerciseWithAi(settings, { kind, difficulty, customPrompt });
      setPreview(ex);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Lỗi khi tạo bài tập bằng AI.');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateOffline = () => {
    setError(null);
    const ex = generateOfflineExercise({ kind, difficulty, customPrompt });
    setPreview(ex);
  };

  const handleSave = () => {
    if (!preview) return;
    onSaveExercise(preview);
    onClose();
  };

  const previewSolid =
    preview && (preview.kind === 'grid-3rd-view' || preview.kind === 'section')
      ? preview.solid
      : null;

  const previewBp =
    preview?.kind === 'grid-3rd-view'
      ? preview.blueprint
      : preview?.kind === 'section'
        ? preview.fullSectionBlueprint
        : null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="ai-gen-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="w-full max-w-4xl"
    >
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-blue-700" aria-hidden="true" />
          <h1 id="ai-gen-title" className="text-base font-bold text-slate-900">
            Tạo Bài Tập Mới Bằng AI (CSG Xác Thực Hình Học)
          </h1>
        </div>
        <button
          type="button"
          aria-label="Đóng"
          onClick={onClose}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/70"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="scroller grid flex-1 gap-4 overflow-y-auto p-5 text-xs md:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
        {/* Controls */}
        <div className="flex flex-col gap-3">
          <div>
            <span className="mb-1.5 block font-bold text-slate-800">1. Chọn dạng bài tập</span>
            <div className="space-y-1.5">
              {KINDS.map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => {
                    setKind(k.id);
                    setPreview(null);
                  }}
                  className={`w-full rounded-lg border px-3 py-2 text-left transition ${
                    kind === k.id
                      ? 'border-blue-600 bg-blue-50 text-blue-950'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="font-semibold">{k.label}</div>
                  <div className="text-[11px] opacity-75">{k.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="ai-diff" className="mb-1 block font-bold text-slate-800">
              2. Độ khó
            </label>
            <select
              id="ai-diff"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
            >
              <option value="basic">Cơ bản</option>
              <option value="medium">Trung bình</option>
              <option value="exam">Đề thi UEH</option>
            </select>
          </div>

          <div>
            <label htmlFor="ai-prompt" className="mb-1 block font-bold text-slate-800">
              3. Mô tả thêm (tùy chọn)
            </label>
            <textarea
              id="ai-prompt"
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              rows={3}
              placeholder="VD: Tạo khối chữ U có 2 rãnh khuất hai bên và lỗ tròn giữa..."
              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
            />
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-[11px] text-slate-600">
            <div className="flex items-center justify-between">
              <span>
                Nguồn AI:{' '}
                <strong className="text-slate-900">
                  {settings.generatorProvider === 'opencode-go'
                    ? `OpenCode Go (${settings.opencodeGoModel})`
                    : settings.geminiModel}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSettings();
                }}
                className="flex items-center gap-1 font-semibold text-blue-700 hover:underline"
              >
                <Settings2 className="h-3 w-3" /> Đổi
              </button>
            </div>
          </div>

          <button
            type="button"
            disabled={loading || !hasKey}
            onClick={() => void handleGenerateAi()}
            className="flex items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {loading ? 'Đang sinh bài bằng AI...' : 'Sinh bài tập bằng AI'}
          </button>

          <button
            type="button"
            onClick={handleGenerateOffline}
            className="rounded-lg border border-teal-300 bg-teal-50 px-3 py-2 font-semibold text-teal-900 hover:bg-teal-100"
          >
            Tạo bài mẫu Offline (Không cần key)
          </button>

          {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-[11px] text-rose-800">{error}</p>}
        </div>

        {/* Live Validation Preview */}
        <div className="flex min-h-[340px] flex-col rounded-xl border border-slate-200 bg-slate-50 p-3">
          {!preview ? (
            <div className="flex flex-1 flex-col items-center justify-center p-6 text-center text-slate-500">
              <Sparkles className="mb-2 h-8 w-8 text-slate-300" />
              <p className="font-semibold text-slate-700">Xem trước bài tập xác thực 2D ↔ 3D</p>
              <p className="mt-1 max-w-sm text-[11.5px]">
                Mọi bài tập 3D AI tạo ra đều đi qua bộ biên dịch CSG &amp; chiếu trực giao trước khi lưu — đảm bảo <strong>không sai lệch hình học!</strong>
              </p>
            </div>
          ) : (
            <div className="flex flex-1 flex-col gap-3">
              <div className="flex items-start justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2">
                <div>
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Đã kiểm tra hình học hợp lệ
                  </div>
                  <h3 className="mt-0.5 text-sm font-bold text-slate-900">{preview.title}</h3>
                  <p className="text-[11px] text-slate-600">{preview.descriptionVi}</p>
                </div>
              </div>

              {previewSolid && previewBp && (
                <div className="grid flex-1 gap-2 sm:grid-cols-2">
                  <div className="flex flex-col items-center justify-center rounded-lg border border-slate-200 bg-white p-2">
                    <span className="mb-1 text-[10.5px] font-semibold text-slate-500">Hình chiếu 2D (tự chiếu từ CSG)</span>
                    <svg viewBox={`0 0 ${previewBp.width} ${previewBp.height}`} className="max-h-56 w-full">
                      {previewBp.givenSegments.map((s, i) => (
                        <line
                          key={`g_${i}`}
                          x1={s.x1}
                          y1={s.y1}
                          x2={s.x2}
                          y2={s.y2}
                          stroke={s.style === 'dashed' ? '#b45309' : '#0f172a'}
                          strokeWidth={s.style === 'dashed' ? 1.5 : 2.2}
                          strokeDasharray={s.style === 'dashed' ? '5 3' : undefined}
                        />
                      ))}
                      {previewBp.solutionSegments.map((s, i) => (
                        <line
                          key={`s_${i}`}
                          x1={s.x1}
                          y1={s.y1}
                          x2={s.x2}
                          y2={s.y2}
                          stroke="#1d4ed8"
                          strokeWidth={1.6}
                          strokeDasharray={s.style === 'dashed' ? '4 3' : '2 2'}
                        />
                      ))}
                    </svg>
                  </div>
                  <div className="h-60 overflow-hidden rounded-lg border border-slate-200 bg-white">
                    <Viewer3D solid={previewSolid} compact />
                  </div>
                </div>
              )}

              {preview.kind === 'mistake' && (
                <MistakeSceneSvg
                  exercise={preview}
                  showFixed={false}
                  foundIds={[]}
                  onClickHotspot={() => {}}
                  onClickWrong={() => {}}
                />
              )}

              {preview.kind === 'checkpoint-pack' && (
                <div className="space-y-2">
                  {preview.checkpoints.map((cp, i) => (
                    <div key={cp.id} className="rounded-lg border border-slate-200 bg-white p-2.5">
                      <div className="font-semibold text-slate-900">
                        Câu {i + 1}: {cp.question}
                      </div>
                      <div className="mt-1 text-[11px] text-emerald-800">
                        Đáp án đúng: {cp.options[cp.correctIndex]}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
        >
          Đóng
        </button>
        <button
          type="button"
          disabled={!preview}
          onClick={handleSave}
          className="flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-40"
        >
          <Save className="h-3.5 w-3.5" />
          Lưu vào Mô-đun &amp; Kho AI
        </button>
      </div>
    </dialog>
  );
}
