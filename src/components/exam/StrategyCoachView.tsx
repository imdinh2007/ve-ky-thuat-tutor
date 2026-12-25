import { useEffect, useRef, useState } from 'react';
import { ClipboardPaste, FileUp, Loader2, PenTool, Settings2, Sparkles, Trash2 } from 'lucide-react';
import { OFFLINE_STRATEGY_SAMPLES } from '../../data/coachSamples';
import { callGeminiGenerate, callOpenCodeGoChat, extractJsonFromLlm, fileToBase64 } from '../../services/aiClient';
import type { AiSettings, StrategyCard } from '../../types/exercise';

export interface StrategyCoachViewProps {
  settings: AiSettings;
  savedCards: StrategyCard[];
  onSaveCard: (card: StrategyCard) => void;
  onDeleteCard: (id: string) => void;
  onSendImageToBoard: (dataUrl: string, name: string) => void;
  onOpenAiSettings: () => void;
}

const COACH_PROMPT = `Bạn là giảng viên Vẽ kỹ thuật UEH. Hãy phân tích đề thi trong ảnh/tài liệu đính kèm và trả về ĐÚNG MỘT JSON object tiếng Việt theo cấu trúc:
{
  "title": "Tên ngắn gọn của bài toán",
  "step1Structure": "Phân tích khối đặc bên ngoài và các lỗ/vòm/rãnh rỗng bên trong",
  "step2Projection": "Cách gióng (đường 45° cho vật thể kỹ thuật hay mặt phẳng phụ trợ β cho HHH)",
  "step3SectionChoice": "Nên dùng Hình cắt đứng toàn phần, Cắt bán phần (½-½), Mặt cắt rời hay Hình cắt riêng phần và vì sao",
  "step4DangerPoints": "Các điểm giao tuyến cong / vị trí dễ sai nhất trên bài thi",
  "step5Checklist": ["6 điểm kiểm tra TCVN trước khi nộp bài"]
}`;

export function StrategyCoachView({
  settings,
  savedCards,
  onSaveCard,
  onDeleteCard,
  onSendImageToBoard,
  onOpenAiSettings,
}: StrategyCoachViewProps) {
  const [activeCard, setActiveCard] = useState<StrategyCard>(OFFLINE_STRATEGY_SAMPLES[0]);
  const [uploadedPreview, setUploadedPreview] = useState<{ dataUrl: string; base64: string; mimeType: string; name: string } | null>(null);
  const [customNote, setCustomNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    setError(null);
    try {
      const conv = await fileToBase64(file);
      setUploadedPreview({ ...conv, name: file.name });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Lỗi đọc file');
    }
  };

  // Global Ctrl+V screenshot paste listener while Coach tab is mounted
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            void handleFile(new File([file], `anh-dan-${Date.now()}.png`, { type: file.type }));
          }
          break;
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, []);

  const handleAnalyze = async () => {
    if (!uploadedPreview) {
      setError('Hãy tải lên hoặc dán (Ctrl+V) một ảnh/PDF đề thi trước.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const fullPrompt = customNote.trim()
        ? `${COACH_PROMPT}\n\nGhi chú của sinh viên: ${customNote.trim()}`
        : COACH_PROMPT;
      let raw = '';
      if (settings.coachProvider === 'opencode-go') {
        raw = await callOpenCodeGoChat(settings, [
          {
            role: 'user',
            content: [
              { type: 'text', text: fullPrompt },
              { type: 'image_url', image_url: { url: uploadedPreview.dataUrl } },
            ],
          },
        ]);
      } else {
        raw = await callGeminiGenerate(settings, fullPrompt, [
          { mimeType: uploadedPreview.mimeType, base64Data: uploadedPreview.base64 },
        ]);
      }
      const parsed = extractJsonFromLlm<Omit<StrategyCard, 'id' | 'createdAt'>>(raw);
      const card: StrategyCard = {
        id: `coach-${Date.now().toString(36)}`,
        createdAt: Date.now(),
        title: parsed.title || uploadedPreview.name,
        imageName: uploadedPreview.name,
        imageDataUrl: uploadedPreview.mimeType.startsWith('image/') ? uploadedPreview.dataUrl : undefined,
        step1Structure: parsed.step1Structure || '',
        step2Projection: parsed.step2Projection || '',
        step3SectionChoice: parsed.step3SectionChoice || '',
        step4DangerPoints: parsed.step4DangerPoints || '',
        step5Checklist: Array.isArray(parsed.step5Checklist) ? parsed.step5Checklist : [],
      };
      onSaveCard(card);
      setActiveCard(card);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không thể phân tích đề bài.');
    } finally {
      setLoading(false);
    }
  };

  const hasKey =
    settings.coachProvider === 'opencode-go'
      ? Boolean(settings.opencodeGoApiKey.trim())
      : Boolean(settings.geminiApiKey.trim());

  const allCards = [...savedCards, ...OFFLINE_STRATEGY_SAMPLES];

  return (
    <div className="scroller flex h-full flex-col gap-4 overflow-y-auto p-4 lg:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">Lập Phác Đồ Vẽ Cho Đề Bất Kỳ</h2>
          <p className="text-xs text-slate-500">
            Tải ảnh/PDF đề thi mới (hoặc bấm <strong>Ctrl+V</strong> dán ảnh chụp màn hình) để nhận Phiếu Chiến Lược 5 Bước & đưa đề lên Bảng Vẽ 2D luyện vẽ đè.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenAiSettings}
          className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
        >
          <Settings2 className="h-3.5 w-3.5" />
          Cài đặt AI ({settings.coachProvider === 'opencode-go' ? 'OpenCode Go' : 'Gemini'})
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
        {/* Left: Upload + History */}
        <div className="flex flex-col gap-3">
          <div className="rounded-xl border border-dashed border-blue-300 bg-blue-50/40 p-4 text-center">
            <input
              ref={fileRef}
              type="file"
              accept="image/*,application/pdf"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleFile(f);
              }}
            />
            {uploadedPreview ? (
              <div className="space-y-2.5">
                {uploadedPreview.mimeType.startsWith('image/') ? (
                  <img
                    src={uploadedPreview.dataUrl}
                    alt={uploadedPreview.name}
                    className="mx-auto max-h-44 rounded-lg border border-slate-200 bg-white object-contain"
                  />
                ) : (
                  <div className="rounded-lg border border-slate-200 bg-white px-3 py-5 text-xs font-semibold text-slate-700">
                    Tệp PDF: {uploadedPreview.name}
                  </div>
                )}
                <div className="flex flex-wrap justify-center gap-2">
                  {uploadedPreview.mimeType.startsWith('image/') && (
                    <button
                      type="button"
                      onClick={() => onSendImageToBoard(uploadedPreview.dataUrl, uploadedPreview.name)}
                      className="flex items-center gap-1 rounded-lg border border-teal-300 bg-teal-50 px-2.5 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100"
                    >
                      <PenTool className="h-3.5 w-3.5" />
                      Đưa lên Bảng Vẽ 2D
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600"
                  >
                    Đổi ảnh khác
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2 py-2">
                <FileUp className="mx-auto h-8 w-8 text-blue-600" />
                <p className="text-xs font-semibold text-slate-800">
                  Kéo thả hoặc chọn ảnh / PDF đề thi
                </p>
                <div className="flex items-center justify-center gap-2 text-[11px] text-slate-500">
                  <ClipboardPaste className="h-3.5 w-3.5" />
                  Hỗ trợ dán trực tiếp bằng <strong>Ctrl+V</strong>
                </div>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="mt-1 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-blue-700 shadow-xs ring-1 ring-blue-200 hover:bg-blue-50"
                >
                  Chọn tệp từ máy
                </button>
              </div>
            )}

            <textarea
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              rows={2}
              placeholder="Ghi chú thêm (VD: đề yêu cầu cắt bán phần P₃, ghi đủ kích thước...)"
              className="mt-3 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 placeholder:text-slate-400"
            />

            <button
              type="button"
              disabled={loading || !uploadedPreview}
              onClick={() => void handleAnalyze()}
              className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {loading ? 'Đang phân tích đề...' : 'Phân tích ra Phác đồ 5 bước'}
            </button>

            {!hasKey && (
              <p className="mt-2 text-[11px] text-amber-800">
                Chưa nhập khóa API ({settings.coachProvider === 'opencode-go' ? 'OpenCode Go' : 'Gemini'}). Bạn vẫn có thể xem 2 phác đồ mẫu Offline bên dưới hoặc đưa ảnh thẳng lên Bảng Vẽ 2D!
              </p>
            )}
            {error && <p className="mt-2 rounded bg-rose-50 px-2.5 py-1.5 text-[11px] text-rose-800">{error}</p>}
          </div>

          <div className="space-y-1.5">
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Phác đồ đã lưu &amp; Mẫu Offline
            </h3>
            {allCards.map((c) => {
              const isSample = OFFLINE_STRATEGY_SAMPLES.some((s) => s.id === c.id);
              const active = activeCard.id === c.id;
              return (
                <div
                  key={c.id}
                  className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs transition ${
                    active ? 'border-blue-500 bg-blue-50 text-blue-900' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveCard(c)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="truncate font-semibold">{c.title}</div>
                    <div className="text-[10.5px] opacity-75">
                      {isSample ? 'Mẫu Offline tích hợp sẵn' : c.imageName ?? 'Phân tích AI'}
                    </div>
                  </button>
                  {!isSample && (
                    <button
                      type="button"
                      onClick={() => onDeleteCard(c.id)}
                      aria-label="Xóa phác đồ"
                      className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: 5-Step Strategy Card */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200 pb-3">
            <div>
              <span className="rounded bg-blue-50 px-2 py-0.5 text-[10.5px] font-bold text-blue-800">
                PHIẾU CHIẾN LƯỢC 5 BƯỚC
              </span>
              <h3 className="mt-1 text-base font-bold text-slate-900">{activeCard.title}</h3>
            </div>
            {activeCard.imageDataUrl && (
              <button
                type="button"
                onClick={() => onSendImageToBoard(activeCard.imageDataUrl!, activeCard.imageName || activeCard.title)}
                className="flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
              >
                <PenTool className="h-3.5 w-3.5" />
                Vẽ đè trên Bảng Vẽ 2D
              </button>
            )}
          </div>

          <div className="mt-4 space-y-3.5 text-xs leading-relaxed">
            <section className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
              <h4 className="font-bold text-slate-900">1. Cấu trúc 3D (Đặc vs. Rỗng)</h4>
              <p className="mt-1 whitespace-pre-line text-slate-700">{activeCard.step1Structure}</p>
            </section>

            <section className="rounded-lg border border-teal-200 bg-teal-50/40 p-3">
              <h4 className="font-bold text-teal-900">2. Phương pháp gióng (β vs. Đường 45°)</h4>
              <p className="mt-1 whitespace-pre-line text-slate-700">{activeCard.step2Projection}</p>
            </section>

            <section className="rounded-lg border border-blue-200 bg-blue-50/40 p-3">
              <h4 className="font-bold text-blue-900">3. Lựa chọn Hình cắt / Mặt cắt tối ưu</h4>
              <p className="mt-1 whitespace-pre-line text-slate-700">{activeCard.step3SectionChoice}</p>
            </section>

            <section className="rounded-lg border border-amber-200 bg-amber-50/50 p-3">
              <h4 className="font-bold text-amber-900">4. Điểm giao tuyến nguy hiểm (dễ mất điểm)</h4>
              <p className="mt-1 whitespace-pre-line text-slate-700">{activeCard.step4DangerPoints}</p>
            </section>

            <section className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-3">
              <h4 className="font-bold text-emerald-900">5. Checklist 6 điểm TCVN trước khi nộp bài</h4>
              <ul className="mt-1.5 space-y-1 text-slate-800">
                {activeCard.step5Checklist.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="font-mono-tech mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-[10px] font-bold text-white">
                      {idx + 1}
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
