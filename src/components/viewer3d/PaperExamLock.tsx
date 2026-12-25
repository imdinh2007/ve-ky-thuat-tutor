import { useState } from 'react';
import { CheckCircle2, HelpCircle, Lock, Unlock } from 'lucide-react';
import type { StrategyCheckpoint } from '../../types/exercise';

export interface PaperExamLockProps {
  checkpoints: StrategyCheckpoint[];
  answers: Record<string, number>;
  onAnswer: (checkpointId: string, optionIdx: number, allCorrect: boolean) => void;
  onUnlockByFreeMode: () => void;
  onUnlockByAttempt?: () => void;
  hasAttempted2D?: boolean;
}

export function PaperExamLock({
  checkpoints,
  answers,
  onAnswer,
  onUnlockByFreeMode,
  onUnlockByAttempt,
  hasAttempted2D,
}: PaperExamLockProps) {
  const [selectedTip, setSelectedTip] = useState<string | null>(null);

  const correctCount = checkpoints.filter((cp) => answers[cp.id] === cp.correctIndex).length;
  const allCorrect = checkpoints.length > 0 && correctCount === checkpoints.length;

  const handleChoose = (cp: StrategyCheckpoint, idx: number) => {
    const next = { ...answers, [cp.id]: idx };
    const nextCorrectCount = checkpoints.filter((c) => next[c.id] === c.correctIndex).length;
    onAnswer(cp.id, idx, nextCorrectCount === checkpoints.length);
  };

  return (
    <div className="scroller flex h-full flex-col overflow-y-auto bg-slate-50/95 p-4">
      <div className="mx-auto w-full max-w-lg">
        {/* Lock Header */}
        <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-white p-3.5 shadow-xs">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                Chế độ Đề Thi Giấy (Khóa 3D)
              </h3>
              <span className="font-mono-tech rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                {correctCount}/{checkpoints.length} câu đúng
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Hãy hình dung khối từ 2 hình chiếu trước! Trả lời đúng các <strong>Trạm kiểm tra tư duy</strong> (hoặc bấm kiểm tra bài vẽ 2D của bạn) để mở khóa mô hình 3D Three.js có mặt cắt trực tiếp.
            </p>
          </div>
        </div>

        {/* Strategy Checkpoints */}
        <div className="mt-3 space-y-2.5">
          {checkpoints.map((cp, qIdx) => {
            const picked = answers[cp.id];
            const isCorrect = picked === cp.correctIndex;
            const isWrong = picked !== undefined && !isCorrect;
            return (
              <div
                key={cp.id}
                className={`rounded-xl border bg-white p-3.5 transition ${
                  isCorrect
                    ? 'border-emerald-300 bg-emerald-50/30'
                    : isWrong
                      ? 'border-amber-300 bg-amber-50/30'
                      : 'border-slate-200'
                }`}
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10.5px] font-semibold text-slate-600">
                    Câu {qIdx + 1} · {cp.conceptTag}
                  </span>
                  {isCorrect && (
                    <span className="flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Chính xác
                    </span>
                  )}
                </div>
                <p className="text-xs font-semibold leading-relaxed text-slate-900">{cp.question}</p>
                <div className="mt-2.5 space-y-1.5">
                  {cp.options.map((opt, idx) => {
                    const isPicked = picked === idx;
                    const optCorrect = isPicked && idx === cp.correctIndex;
                    const optWrong = isPicked && idx !== cp.correctIndex;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleChoose(cp, idx)}
                        className={`flex w-full items-start gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition ${
                          optCorrect
                            ? 'border-emerald-500 bg-emerald-50 font-semibold text-emerald-900'
                            : optWrong
                              ? 'border-amber-500 bg-amber-50 text-amber-900'
                              : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-blue-300 hover:bg-blue-50/50'
                        }`}
                      >
                        <span className="font-mono-tech mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-current text-[10px] font-bold">
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <span className="leading-snug">{opt}</span>
                      </button>
                    );
                  })}
                </div>
                {(isCorrect || isWrong) && (
                  <div
                    className={`mt-2.5 rounded-lg px-2.5 py-2 text-[11.5px] leading-relaxed ${
                      isCorrect ? 'bg-emerald-50 text-emerald-900' : 'bg-amber-50 text-amber-900'
                    }`}
                  >
                    <strong>{isCorrect ? 'Giải thích: ' : 'Gợi ý suy luận: '}</strong>
                    {cp.explanationVi}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Bottom actions */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3">
          {hasAttempted2D && onUnlockByAttempt && (
            <button
              type="button"
              onClick={onUnlockByAttempt}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
              Mở 3D (Đã nộp bài 2D)
            </button>
          )}
          <button
            type="button"
            onClick={() => setSelectedTip((v) => (v ? null : 'tip'))}
            className="flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-blue-700"
          >
            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Mẹo phá khóa
          </button>
          <button
            type="button"
            onClick={onUnlockByFreeMode}
            className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
            {allCorrect ? 'Vào xem 3D ngay' : 'Chuyển sang Ôn nhanh'}
          </button>
        </div>

        {selectedTip && (
          <p className="mt-2 rounded-lg bg-blue-50 px-3 py-2 text-[11.5px] text-blue-900">
            Bạn có thể trả lời lại câu sai ngay lập tức để học quy tắc TCVN, hoặc bấm nút <strong>Ôn nhanh / Tự do</strong> trên thanh tiêu đề để luôn mở khóa 3D.
          </p>
        )}
      </div>
    </div>
  );
}
