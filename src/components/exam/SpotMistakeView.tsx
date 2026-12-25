import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Eye, RotateCcw, Sparkles } from 'lucide-react';
import type { MistakeExercise } from '../../types/exercise';
import { MistakeSceneSvg } from './MistakeSceneSvg';

export interface SpotMistakeViewProps {
  exercises: MistakeExercise[];
  stats: Record<string, { foundIds: string[]; wrongClicks: number; solved: boolean }>;
  onUpdateStat: (id: string, stat: { foundIds: string[]; wrongClicks: number; solved: boolean }) => void;
  onOpenGenerator: () => void;
}

export function SpotMistakeView({ exercises, stats, onUpdateStat, onOpenGenerator }: SpotMistakeViewProps) {
  const [selectedId, setSelectedId] = useState(exercises[0]?.id ?? '');
  const [showFixed, setShowFixed] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'hit' | 'miss'; text: string } | null>(null);

  const ex = exercises.find((e) => e.id === selectedId) ?? exercises[0];
  if (!ex) return null;

  const st = stats[ex.id] ?? { foundIds: [], wrongClicks: 0, solved: false };
  const solvedCount = exercises.filter((e) => stats[e.id]?.solved).length;

  const handleHotspot = (hsId: string) => {
    const hs = ex.hotspots.find((h) => h.id === hsId);
    if (!hs) return;
    if (!st.foundIds.includes(hsId)) {
      const nextFound = [...st.foundIds, hsId];
      const solved = nextFound.length >= ex.hotspots.length;
      onUpdateStat(ex.id, { ...st, foundIds: nextFound, solved });
    }
    setFeedback({ kind: 'hit', text: `Chính xác! ${hs.title} — ${hs.ruleRef}` });
  };

  const handleWrong = () => {
    onUpdateStat(ex.id, { ...st, wrongClicks: st.wrongClicks + 1 });
    setFeedback({
      kind: 'miss',
      text: 'Chỗ này chưa phải lỗi sai chính. Hãy quan sát kỹ nét đứt, nét gạch vật liệu, mũi tên hoặc giao tuyến cong!',
    });
  };

  const handleReset = () => {
    onUpdateStat(ex.id, { foundIds: [], wrongClicks: 0, solved: false });
    setShowFixed(false);
    setFeedback(null);
  };

  return (
    <div className="scroller flex h-full flex-col gap-4 overflow-y-auto p-4 lg:p-5">
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">Soi Lỗi TCVN — Săn Bẫy Phòng Thi</h2>
          <p className="text-xs text-slate-500">
            Click trực tiếp vào vị trí sai trên bản vẽ kỹ thuật để xem quy tắc TCVN & bản sửa chuẩn.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono-tech rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
            Hoàn thành: {solvedCount}/{exercises.length}
          </span>
          <button
            type="button"
            onClick={onOpenGenerator}
            className="flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Tạo lỗi mới (AI)
          </button>
        </div>
      </div>

      {/* Selector Strip */}
      <div className="flex flex-wrap gap-1.5">
        {exercises.map((item) => {
          const s = stats[item.id];
          const active = item.id === ex.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSelectedId(item.id);
                setShowFixed(false);
                setFeedback(null);
              }}
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                active
                  ? 'border-blue-600 bg-blue-50 text-blue-800'
                  : s?.solved
                    ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {s?.solved && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
              <span>{item.code}</span>
              <span className="hidden text-[11px] font-normal opacity-80 sm:inline">· {item.category}</span>
            </button>
          );
        })}
      </div>

      {/* Main Drill Grid */}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">{ex.title}</h3>
              <p className="text-xs text-slate-500">{ex.descriptionVi}</p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowFixed((v) => !v)}
                className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                  showFixed
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                {showFixed ? 'Xem lại bản SAI' : 'Xem bản SỬA ĐÚNG'}
              </button>
              <button
                type="button"
                onClick={handleReset}
                title="Làm lại"
                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>

          <MistakeSceneSvg
            exercise={ex}
            showFixed={showFixed}
            foundIds={st.foundIds}
            onClickHotspot={handleHotspot}
            onClickWrong={handleWrong}
          />

          {feedback && (
            <div
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${
                feedback.kind === 'hit'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-amber-200 bg-amber-50 text-amber-900'
              }`}
            >
              {feedback.kind === 'hit' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}
        </div>

        {/* Rule Feedback Panel */}
        <div className="flex flex-col gap-2.5">
          <div className="rounded-xl border border-slate-200 bg-white p-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-800">
                Tiến độ tìm lỗi: {st.foundIds.length}/{ex.hotspots.length}
              </span>
              <span className="font-mono-tech text-slate-500">
                Click nhầm: {st.wrongClicks}
              </span>
            </div>
            {ex.hintsVi[0] && (
              <p className="mt-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11.5px] text-slate-600">
                <strong>Gợi ý:</strong> {ex.hintsVi[0]}
              </p>
            )}
          </div>

          {ex.hotspots.map((hs, i) => {
            const revealed = st.foundIds.includes(hs.id) || showFixed;
            return (
              <div
                key={hs.id}
                className={`rounded-xl border p-3.5 transition ${
                  revealed ? 'border-amber-300 bg-amber-50/40' : 'border-dashed border-slate-300 bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900">
                    {revealed ? `Lỗi #${i + 1}: ${hs.title}` : `Lỗi #${i + 1}: Chưa tìm thấy (hãy click vào bản vẽ)`}
                  </span>
                  {revealed && (
                    <span className="font-mono-tech rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                      {hs.ruleRef}
                    </span>
                  )}
                </div>
                {revealed && (
                  <div className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-700">
                    <p>{hs.explanationVi}</p>
                    <p className="rounded-md bg-emerald-50 px-2.5 py-1.5 text-emerald-900">
                      <strong>Cách sửa đúng:</strong> {hs.fixVi}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
