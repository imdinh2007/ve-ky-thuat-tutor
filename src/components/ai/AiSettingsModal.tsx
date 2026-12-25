import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Eye, EyeOff, KeyRound, Loader2, RefreshCw, X } from 'lucide-react';
import { fetchOpenCodeGoModels, fetchOpenCodeGoUsage } from '../../services/aiClient';
import type { AiSettings, OpenCodeGoModel, OpenCodeGoUsage } from '../../types/exercise';

export interface AiSettingsModalProps {
  open: boolean;
  onClose: () => void;
  settings: AiSettings;
  onSave: (patch: Partial<AiSettings>) => void;
}

const DEFAULT_GO_MODELS: OpenCodeGoModel[] = [
  { id: 'kimi-k3', name: 'Kimi K3', supportsVision: true },
  { id: 'glm-5.3', name: 'GLM-5.3', supportsVision: false },
  { id: 'minimax-m3', name: 'MiniMax M3', supportsVision: false },
  { id: 'deepseek-v4.1-flash-1214', name: 'DeepSeek V4.1 Flash', supportsVision: false },
  { id: 'gpt-6-luna', name: 'GPT 6 Luna', supportsVision: true },
  { id: 'claude-haiku-5-5', name: 'Claude Haiku 5.5', supportsVision: true },
];

const GEMINI_MODELS = [
  { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (Nhanh & khuyên dùng)' },
  { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro (Suy luận sâu)' },
  { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash' },
];

export function AiSettingsModal({ open, onClose, settings, onSave }: AiSettingsModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState<'opencode-go' | 'gemini'>('opencode-go');
  const [showGoKey, setShowGoKey] = useState(false);
  const [showGemKey, setShowGemKey] = useState(false);
  const [draft, setDraft] = useState<AiSettings>(settings);
  const [models, setModels] = useState<OpenCodeGoModel[]>(DEFAULT_GO_MODELS);
  const [usage, setUsage] = useState<OpenCodeGoUsage | null>(null);
  const [loadingModels, setLoadingModels] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open) {
      setDraft(settings);
      setStatusMsg(null);
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [open, settings]);

  const handleLoadModels = async () => {
    setLoadingModels(true);
    setStatusMsg(null);
    try {
      const list = await fetchOpenCodeGoModels(draft);
      if (list.length > 0) {
        setModels(list);
        if (!list.some((m) => m.id === draft.opencodeGoModel)) {
          setDraft((prev) => ({ ...prev, opencodeGoModel: list[0].id }));
        }
      }
      const u = await fetchOpenCodeGoUsage(draft);
      setUsage(u);
      setStatusMsg({
        kind: 'ok',
        text: `Đã kết nối OpenCode Go! Tải được ${list.length} model khả dụng.`,
      });
    } catch (e) {
      setStatusMsg({
        kind: 'err',
        text: e instanceof Error ? e.message : 'Không tải được danh sách model.',
      });
    } finally {
      setLoadingModels(false);
    }
  };

  const handleSave = () => {
    onSave(draft);
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="ai-settings-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="w-full max-w-xl"
    >
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5">
        <div className="flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-blue-700" aria-hidden="true" />
          <h1 id="ai-settings-title" className="text-base font-bold text-slate-900">
            Cài đặt AI (BYOK) — OpenCode Go &amp; Gemini
          </h1>
        </div>
        <button
          type="button"
          aria-label="Đóng hộp thoại"
          onClick={onClose}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/70 hover:text-slate-900"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <form
        method="dialog"
        onSubmit={(e) => {
          e.preventDefault();
          handleSave();
        }}
        className="scroller flex-1 space-y-4 overflow-y-auto p-5 text-xs"
      >
        <p className="rounded-lg border border-blue-200 bg-blue-50/60 px-3 py-2 text-blue-900">
          Khóa API chỉ lưu cục bộ trong <strong>localStorage</strong> trên trình duyệt của bạn, không gửi lên bất kỳ máy chủ bên thứ ba nào ngoài nhà cung cấp AI bạn chọn.
        </p>

        {/* Provider Tabs */}
        <div className="flex gap-1.5 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setTab('opencode-go')}
            className={`flex-1 rounded-md px-3 py-1.5 font-semibold transition ${
              tab === 'opencode-go' ? 'bg-white text-blue-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            OpenCode Go API
          </button>
          <button
            type="button"
            onClick={() => setTab('gemini')}
            className={`flex-1 rounded-md px-3 py-1.5 font-semibold transition ${
              tab === 'gemini' ? 'bg-white text-blue-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Gemini API
          </button>
        </div>

        {tab === 'opencode-go' ? (
          <div className="space-y-3.5">
            <div>
              <label htmlFor="oc-go-key" className="mb-1 block font-semibold text-slate-800">
                Khóa API OpenCode Go
              </label>
              <div className="flex gap-1.5">
                <input
                  id="oc-go-key"
                  name="opencodeGoApiKey"
                  autoComplete="off"
                  type={showGoKey ? 'text' : 'password'}
                  autoFocus
                  value={draft.opencodeGoApiKey}
                  onChange={(e) => setDraft({ ...draft, opencodeGoApiKey: e.target.value })}
                  placeholder="Dán khóa API từ OpenCode Console..."
                  className="font-mono-tech flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  aria-label="Hiện hoặc ẩn khóa"
                  onClick={() => setShowGoKey((v) => !v)}
                  className="rounded-lg border border-slate-300 px-2.5 text-slate-600 hover:bg-slate-50"
                >
                  {showGoKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-end gap-2">
              <div className="min-w-[220px] flex-1">
                <label htmlFor="oc-go-model" className="mb-1 block font-semibold text-slate-800">
                  Chọn Model OpenCode Go
                </label>
                <select
                  id="oc-go-model"
                  name="opencodeGoModel"
                  value={draft.opencodeGoModel}
                  onChange={(e) => setDraft({ ...draft, opencodeGoModel: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                >
                  {models.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} {m.supportsVision ? '· Vision' : ''} ({m.id})
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                disabled={loadingModels}
                onClick={() => void handleLoadModels()}
                className="flex items-center gap-1.5 rounded-lg border border-blue-300 bg-blue-50 px-3 py-2 font-semibold text-blue-800 hover:bg-blue-100 disabled:opacity-50"
              >
                {loadingModels ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                Tải danh sách model &amp; hạn mức
              </button>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
              <label htmlFor="oc-go-proxy" className="flex items-center gap-2 font-medium text-slate-700">
                <input
                  id="oc-go-proxy"
                  name="opencodeGoUseProxy"
                  type="checkbox"
                  checked={draft.opencodeGoUseProxy}
                  onChange={(e) => setDraft({ ...draft, opencodeGoUseProxy: e.target.checked })}
                />
                Dùng Proxy nội bộ Vite (<code>/api/opencode-go</code>) khi chạy localhost để tránh lỗi CORS
              </label>
              <div className="flex items-center gap-2">
                <label htmlFor="oc-go-base" className="text-slate-500">Base URL trực tiếp:</label>
                <input
                  id="oc-go-base"
                  name="opencodeGoBaseUrl"
                  type="url"
                  value={draft.opencodeGoBaseUrl}
                  onChange={(e) => setDraft({ ...draft, opencodeGoBaseUrl: e.target.value })}
                  className="font-mono-tech flex-1 rounded border border-slate-200 bg-white px-2 py-1 text-[11px]"
                />
              </div>
            </div>

            {/* Live OpenCode Go Allowance Meter */}
            {usage && (
              <div className="rounded-lg border border-teal-200 bg-teal-50/50 p-3">
                <div className="mb-2 font-bold text-teal-900">Hạn mức sử dụng OpenCode Go</div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: '5 giờ', data: usage.rolling },
                    { label: 'Tuần', data: usage.weekly },
                    { label: 'Tháng', data: usage.monthly },
                  ].map((m) => (
                    <div key={m.label} className="rounded bg-white p-2 border border-teal-100">
                      <div className="flex justify-between text-[11px] font-semibold">
                        <span>{m.label}</span>
                        <span className="font-mono-tech text-teal-700">{m.data?.percent ?? 0}%</span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className={`h-full ${
                            (m.data?.percent ?? 0) >= 90 ? 'bg-rose-600' : 'bg-teal-600'
                          }`}
                          style={{ width: `${Math.min(100, m.data?.percent ?? 0)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3.5">
            <div>
              <label htmlFor="gem-key" className="mb-1 block font-semibold text-slate-800">
                Gemini API Key (Google AI Studio)
              </label>
              <div className="flex gap-1.5">
                <input
                  id="gem-key"
                  name="geminiApiKey"
                  autoComplete="off"
                  type={showGemKey ? 'text' : 'password'}
                  value={draft.geminiApiKey}
                  onChange={(e) => setDraft({ ...draft, geminiApiKey: e.target.value })}
                  placeholder="AIza..."
                  className="font-mono-tech flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  aria-label="Hiện hoặc ẩn khóa"
                  onClick={() => setShowGemKey((v) => !v)}
                  className="rounded-lg border border-slate-300 px-2.5 text-slate-600 hover:bg-slate-50"
                >
                  {showGemKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div>
              <label htmlFor="gem-model" className="mb-1 block font-semibold text-slate-800">
                Chọn Model Gemini
              </label>
              <select
                id="gem-model"
                name="geminiModel"
                value={draft.geminiModel}
                onChange={(e) => setDraft({ ...draft, geminiModel: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
              >
                {GEMINI_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Default Provider Routing */}
        <div className="grid grid-cols-1 gap-3 border-t border-slate-200 pt-3 sm:grid-cols-2">
          <div>
            <label htmlFor="gen-prov" className="mb-1 block font-semibold text-slate-700">
              Nhà cung cấp cho &ldquo;Tạo Bài Tập AI&rdquo;
            </label>
            <select
              id="gen-prov"
              name="generatorProvider"
              value={draft.generatorProvider}
              onChange={(e) => setDraft({ ...draft, generatorProvider: e.target.value as 'opencode-go' | 'gemini' })}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="opencode-go">OpenCode Go</option>
              <option value="gemini">Gemini API</option>
            </select>
          </div>
          <div>
            <label htmlFor="coach-prov" className="mb-1 block font-semibold text-slate-700">
              Nhà cung cấp cho &ldquo;Phác Đồ Ảnh Đề Thi&rdquo;
            </label>
            <select
              id="coach-prov"
              name="coachProvider"
              value={draft.coachProvider}
              onChange={(e) => setDraft({ ...draft, coachProvider: e.target.value as 'opencode-go' | 'gemini' })}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="gemini">Gemini API (Vision khuyên dùng)</option>
              <option value="opencode-go">OpenCode Go (model có Vision)</option>
            </select>
          </div>
        </div>

        {statusMsg && (
          <div
            className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium ${
              statusMsg.kind === 'ok' ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
            }`}
          >
            {statusMsg.kind === 'ok' && <CheckCircle2 className="h-4 w-4" />}
            <span>{statusMsg.text}</span>
          </div>
        )}
      </form>

      <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
        >
          Hủy
        </button>
        <button
          type="button"
          onClick={handleSave}
          className="rounded-lg bg-blue-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
        >
          Lưu cấu hình
        </button>
      </div>
    </dialog>
  );
}
