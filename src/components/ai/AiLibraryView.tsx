import { useRef, useState } from 'react';
import { Download, Play, Sparkles, Trash2, Upload } from 'lucide-react';
import { exportAiPackJson, parseAiPackJson } from '../../store/storage';
import type { Exercise } from '../../types/exercise';

export interface AiLibraryViewProps {
  exercises: Exercise[];
  onLaunch: (ex: Exercise) => void;
  onDelete: (id: string) => void;
  onImport: (list: Exercise[]) => number;
  onOpenGenerator: () => void;
}

export function AiLibraryView({
  exercises,
  onLaunch,
  onDelete,
  onImport,
  onOpenGenerator,
}: AiLibraryViewProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const handleExport = () => {
    const json = exportAiPackJson(exercises);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kho-bai-tap-vkt-ai-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMsg(`Đã xuất ${exercises.length} bài tập ra tệp JSON.`);
  };

  const handleImportFile = async (file: File) => {
    try {
      const txt = await file.text();
      const parsed = parseAiPackJson(txt);
      const count = onImport(parsed);
      setMsg(`Đã nhập thành công ${count} bài tập mới vào Kho AI!`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Lỗi đọc tệp JSON.');
    }
  };

  return (
    <div className="scroller flex h-full flex-col gap-4 overflow-y-auto p-4 lg:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">Kho Bài Tập AI Tự Tạo</h2>
          <p className="text-xs text-slate-500">
            Mọi bài tập tạo bằng OpenCode Go, Gemini hoặc bộ tạo Offline đều được lưu tại đây và gắn nhãn &ldquo;AI Tạo&rdquo; ngay trong mô-đun tương ứng.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleImportFile(f);
            }}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Upload className="h-3.5 w-3.5" /> Nhập JSON
          </button>
          <button
            type="button"
            disabled={exercises.length === 0}
            onClick={handleExport}
            className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" /> Xuất JSON
          </button>
          <button
            type="button"
            onClick={onOpenGenerator}
            className="flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
          >
            <Sparkles className="h-3.5 w-3.5" /> Tạo bài mới
          </button>
        </div>
      </div>

      {msg && (
        <div className="rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-medium text-teal-900">
          {msg}
        </div>
      )}

      {exercises.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Sparkles className="mb-2 h-8 w-8 text-blue-400" />
          <h3 className="text-sm font-bold text-slate-800">Chưa có bài tập tự tạo nào</h3>
          <p className="mt-1 max-w-md text-xs text-slate-500">
            Nhấn <strong>Tạo bài mới</strong> để sinh đề BT-05, Hình cắt, Soi lỗi TCVN hoặc Quiz bằng khóa OpenCode Go / Gemini (hoặc tạo mẫu Offline ngay lập tức).
          </p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {exercises.map((ex) => (
            <div key={ex.id} className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded bg-blue-50 px-2 py-0.5 text-[10.5px] font-bold text-blue-800">
                    {ex.code} · {ex.moduleId.toUpperCase()}
                  </span>
                  <span className="text-[10.5px] font-medium text-slate-400">
                    {ex.difficulty === 'basic' ? 'Cơ bản' : ex.difficulty === 'medium' ? 'Trung bình' : 'Đề thi UEH'}
                  </span>
                </div>
                <h3 className="mt-2 text-sm font-bold text-slate-900">{ex.title}</h3>
                <p className="mt-1 line-clamp-2 text-xs text-slate-600">{ex.descriptionVi}</p>
              </div>
              <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => onLaunch(ex)}
                  className="flex items-center gap-1 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
                >
                  <Play className="h-3.5 w-3.5" /> Mở luyện ngay
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(ex.id)}
                  aria-label="Xóa bài tập"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
