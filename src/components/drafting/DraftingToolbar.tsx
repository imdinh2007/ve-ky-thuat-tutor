import { useEffect, useRef } from 'react';
import {
  Circle,
  Compass,
  Grid3x3,
  Magnet,
  MousePointer2,
  PenTool,
  Redo2,
  Ruler,
  Spline,
  Stamp,
  Trash2,
  Undo2,
  Waves,
  ZoomIn,
  ZoomOut,
  Maximize2,
  CheckCircle2,
  Eye,
} from 'lucide-react';
import type { DimensionRole, LineStyle, StampKind, ToolType } from '../../types/drafting';

export interface StampPreset {
  kind: StampKind;
  text: string;
  label: string;
  rotation?: number;
}

export const STAMP_PRESETS: StampPreset[] = [
  { kind: 'cut-plane', text: 'A', label: 'A–A', rotation: 0 },
  { kind: 'cut-plane', text: 'B', label: 'B–B', rotation: 0 },
  { kind: 'prefix', text: 'Ø', label: 'Ø' },
  { kind: 'prefix', text: 'R', label: 'R' },
  { kind: 'prefix', text: 'Cầu R', label: 'Cầu R' },
  { kind: 'prefix', text: '°', label: '°' },
  { kind: 'prefix', text: '45°', label: '45°' },
  { kind: 'crosshair', text: '+', label: 'Tâm +' },
  { kind: 'perp', text: '⊥', label: '⊥' },
  { kind: 'sym', text: '=', label: '=' },
  { kind: 'label', text: 'M₁', label: 'M₁' },
  { kind: 'label', text: 'M₂', label: 'M₂' },
  { kind: 'label', text: 'G₁', label: 'G₁' },
  { kind: 'label', text: 'T₁', label: 'T₁' },
  { kind: 'label', text: '1₁', label: '1₁' },
  { kind: 'label', text: '2₁', label: '2₁' },
];

export interface DraftingToolbarProps {
  activeTool: ToolType;
  onSelectTool: (tool: ToolType) => void;
  lineStyle: LineStyle;
  onLineStyleChange: (style: LineStyle) => void;
  circleMode: 'circle' | 'arc';
  onCircleModeChange: (m: 'circle' | 'arc') => void;
  hatchMode: 'auto' | 'polygon';
  onHatchModeChange: (m: 'auto' | 'polygon') => void;
  hatchAngle: 45 | -45;
  onHatchAngleChange: (a: 45 | -45) => void;
  hatchSpacing: 'dense' | 'wide';
  onHatchSpacingChange: (s: 'dense' | 'wide') => void;
  dimRole: DimensionRole;
  onDimRoleChange: (r: DimensionRole) => void;
  dimPrefix: '' | 'Ø' | 'R' | 'Cầu R' | '°' | '45°';
  onDimPrefixChange: (p: '' | 'Ø' | 'R' | 'Cầu R' | '°' | '45°') => void;
  selectedStamp: StampPreset;
  onSelectStamp: (s: StampPreset) => void;
  snapEnabled: boolean;
  onToggleSnap: () => void;
  rayHelperEnabled: boolean;
  onToggleRayHelper: () => void;
  ghostOpacity: number;
  onGhostOpacityChange: (val: number) => void;
  allowGhost: boolean;
  canUndo: boolean;
  canRedo: boolean;
  hasSelection: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onDeleteSelected: () => void;
  onClearAll: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitView: () => void;
  zoomPct: number;
  onCheckDrawing?: () => void;
  statusMessage?: string;
}

const TOOL_ITEMS: { id: ToolType; label: string; shortLabel: string; key: string; Icon: typeof MousePointer2 }[] = [
  { id: 'select', label: 'Chọn & Kéo–Thả', shortLabel: 'Chọn', key: 'V', Icon: MousePointer2 },
  { id: 'line', label: 'Bút vẽ nét TCVN', shortLabel: 'Vẽ nét', key: 'L', Icon: PenTool },
  { id: 'circle', label: 'Compa Đường tròn / Cung', shortLabel: 'Compa', key: 'C', Icon: Circle },
  { id: 'curve', label: 'Đường cong giao tuyến', shortLabel: 'Đường cong', key: 'S', Icon: Spline },
  { id: 'wavy', label: 'Nét lượn sóng', shortLabel: 'Lượn sóng', key: 'W', Icon: Waves },
  { id: 'hatch', label: 'Đổ gạch vật liệu 45°', shortLabel: 'Đổ gạch', key: 'H', Icon: Grid3x3 },
  { id: 'dimension', label: 'Thước ghi kích thước', shortLabel: 'Kích thước', key: 'D', Icon: Ruler },
  { id: 'stamp', label: 'Khay ký hiệu TCVN', shortLabel: 'Ký hiệu', key: 'K', Icon: Stamp },
];

const LINE_STYLES: { id: LineStyle; label: string; preview: string; color: string }[] = [
  { id: 'solid', label: 'Liền đậm', preview: 'solid', color: '#0f172a' },
  { id: 'dashed', label: 'Nét đứt', preview: 'dashed', color: '#b45309' },
  { id: 'center', label: 'Trục tâm', preview: 'dashdot', color: '#334155' },
  { id: 'construction', label: 'Gióng 45°', preview: 'thin', color: '#0f766e' },
];

const DIM_ROLES: { id: DimensionRole; label: string; color: string }[] = [
  { id: 'none', label: 'Mặc định', color: '#0f172a' },
  { id: 'block', label: 'Định khối', color: '#1d4ed8' },
  { id: 'location', label: 'Định vị', color: '#0f766e' },
  { id: 'shape', label: 'Định hình', color: '#b45309' },
];

export function DraftingToolbar(props: DraftingToolbarProps) {
  const barRef = useRef<HTMLDivElement>(null);

  // Accessible roving tabindex fallback for browsers without native focusgroup
  useEffect(() => {
    const bar = barRef.current;
    if (!bar || 'focusGroup' in HTMLElement.prototype) return;

    const getItems = () => Array.from(bar.querySelectorAll<HTMLButtonElement>('button'));
    const initItems = getItems();
    initItems.forEach((b, i) => {
      b.tabIndex = i === 0 ? 0 : -1;
    });

    const onFocusIn = (e: FocusEvent) => {
      const target = e.target as HTMLElement;
      const items = getItems();
      if (items.includes(target as HTMLButtonElement)) {
        items.forEach((b) => {
          b.tabIndex = b === target ? 0 : -1;
        });
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const items = getItems();
      const idx = items.indexOf(document.activeElement as HTMLButtonElement);
      if (idx === -1) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        items[(idx + 1) % items.length]?.focus();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        items[(idx - 1 + items.length) % items.length]?.focus();
      } else if (e.key === 'Home') {
        e.preventDefault();
        items[0]?.focus();
      } else if (e.key === 'End') {
        e.preventDefault();
        items[items.length - 1]?.focus();
      }
    };

    bar.addEventListener('focusin', onFocusIn);
    bar.addEventListener('keydown', onKeyDown);
    return () => {
      bar.removeEventListener('focusin', onFocusIn);
      bar.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const isCircleActive = props.activeTool === 'circle' || props.activeTool === 'arc';

  return (
    <div className="relative z-10 flex flex-col gap-1.5 border-b border-slate-200 bg-white/95 px-2.5 py-2 backdrop-blur-xs">
      {/* Main Toolbar Row */}
      <div
        ref={barRef}
        role="toolbar"
        aria-label="Thanh công cụ vẽ kỹ thuật 2D"
        {...({ focusgroup: 'toolbar wrap' } as Record<string, string>)}
        className="flex flex-wrap items-center gap-1"
      >
        <div role="group" aria-label="Công cụ vẽ" className="flex flex-wrap items-center gap-0.5">
          {TOOL_ITEMS.map(({ id, label, shortLabel, key, Icon }) => {
            const pressed = id === 'circle' ? isCircleActive : props.activeTool === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={pressed}
                aria-label={`${label} (${key})`}
                title={`${label} (${key})`}
                onClick={() => props.onSelectTool(id === 'circle' ? props.circleMode : id)}
                className="tool-btn flex items-center gap-1 rounded-lg border border-transparent px-1.5 py-1 text-[11.5px] font-medium text-slate-700"
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden xl:inline">{shortLabel}</span>
                <kbd className="hidden rounded bg-slate-100 px-1 text-[10px] font-semibold text-slate-500 2xl:inline">
                  {key}
                </kbd>
              </button>
            );
          })}
        </div>

        <span role="separator" aria-orientation="vertical" className="mx-1 h-6 w-px border-r border-slate-200" />

        {/* Helpers & History */}
        <div role="group" aria-label="Trợ giúp vẽ" className="flex items-center gap-1">
          <button
            type="button"
            aria-pressed={props.snapEnabled}
            aria-label="Bắt dính từ tính (lưới, đỉnh, trung điểm, giao điểm)"
            title="Bắt dính từ tính"
            onClick={props.onToggleSnap}
            className="tool-btn flex items-center gap-1 rounded-lg border border-transparent px-2 text-xs font-medium text-slate-700"
          >
            <Magnet className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Bắt dính</span>
          </button>

          <button
            type="button"
            aria-pressed={props.rayHelperEnabled}
            aria-label="Bật tia gióng 45° tự động khi rê chuột"
            title="Tia gióng 45° tự động"
            onClick={props.onToggleRayHelper}
            className="tool-btn flex items-center gap-1 rounded-lg border border-transparent px-2 text-xs font-medium text-slate-700"
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Tia 45°</span>
          </button>
        </div>

        <span role="separator" aria-orientation="vertical" className="mx-1 h-6 w-px border-r border-slate-200" />

        <div role="group" aria-label="Lịch sử và xóa" className="flex items-center gap-0.5">
          <button
            type="button"
            aria-label="Hoàn tác (Ctrl+Z)"
            aria-disabled={!props.canUndo}
            title="Hoàn tác (Ctrl+Z)"
            onClick={() => props.canUndo && props.onUndo()}
            className={`tool-btn flex items-center justify-center rounded-lg border border-transparent ${
              props.canUndo ? 'text-slate-700' : 'cursor-not-allowed text-slate-300'
            }`}
          >
            <Undo2 className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Làm lại (Ctrl+Y)"
            aria-disabled={!props.canRedo}
            title="Làm lại (Ctrl+Y)"
            onClick={() => props.canRedo && props.onRedo()}
            className={`tool-btn flex items-center justify-center rounded-lg border border-transparent ${
              props.canRedo ? 'text-slate-700' : 'cursor-not-allowed text-slate-300'
            }`}
          >
            <Redo2 className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Xóa đối tượng đã chọn (Delete)"
            aria-disabled={!props.hasSelection}
            title="Xóa nét đã chọn (Delete)"
            onClick={() => props.hasSelection && props.onDeleteSelected()}
            className={`tool-btn flex items-center justify-center rounded-lg border border-transparent ${
              props.hasSelection ? 'text-rose-600' : 'cursor-not-allowed text-slate-300'
            }`}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Xóa toàn bộ nét vẽ người dùng"
            title="Xóa sạch bài vẽ"
            onClick={props.onClearAll}
            className="tool-btn rounded-lg border border-transparent px-2 text-xs font-medium text-slate-600 hover:text-rose-700"
          >
            Xóa hết
          </button>
        </div>

        <span role="separator" aria-orientation="vertical" className="mx-1 h-6 w-px border-r border-slate-200" />

        {/* Zoom Controls */}
        <div role="group" aria-label="Thu phóng" className="flex items-center gap-0.5">
          <button
            type="button"
            aria-label="Thu nhỏ"
            title="Thu nhỏ"
            onClick={props.onZoomOut}
            className="tool-btn flex items-center justify-center rounded-lg border border-transparent text-slate-700"
          >
            <ZoomOut className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="font-mono-tech min-w-[42px] text-center text-[11px] font-medium text-slate-600">
            {props.zoomPct}%
          </span>
          <button
            type="button"
            aria-label="Phóng to"
            title="Phóng to"
            onClick={props.onZoomIn}
            className="tool-btn flex items-center justify-center rounded-lg border border-transparent text-slate-700"
          >
            <ZoomIn className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Vừa khung nhìn"
            title="Vừa khung nhìn"
            onClick={props.onFitView}
            className="tool-btn flex items-center justify-center rounded-lg border border-transparent text-slate-700"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Right Side: Ghost Overlay Slider + Check Button */}
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {props.allowGhost && (
            <label className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-700">
              <Eye className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
              <span className="hidden md:inline font-medium">Đáp án mờ</span>
              <input
                id="ghost-overlay-slider"
                name="ghost-overlay-slider"
                type="range"
                min={0}
                max={100}
                value={props.ghostOpacity}
                onChange={(e) => props.onGhostOpacityChange(Number(e.target.value))}
                aria-label="Độ mờ lớp đáp án chuẩn (Ghost Overlay)"
                className="w-16 sm:w-20"
              />
              <span className="font-mono-tech w-8 text-right text-[11px] font-semibold text-blue-700">
                {props.ghostOpacity}%
              </span>
            </label>
          )}

          {props.onCheckDrawing && (
            <button
              type="button"
              onClick={props.onCheckDrawing}
              className="flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-800"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Kiểm tra bài vẽ
            </button>
          )}
        </div>
      </div>

      {/* Contextual Option Sub-bar */}
      {(props.activeTool === 'line' ||
        isCircleActive ||
        props.activeTool === 'hatch' ||
        props.activeTool === 'dimension' ||
        props.activeTool === 'stamp' ||
        props.activeTool === 'curve' ||
        props.hasSelection) && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs">
          {(props.activeTool === 'line' || props.activeTool === 'curve' || isCircleActive || props.hasSelection) && (
            <div className="flex flex-wrap items-center gap-1">
              <span className="mr-1 font-semibold text-slate-500">Nét TCVN:</span>
              {LINE_STYLES.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  aria-pressed={props.lineStyle === st.id}
                  onClick={() => props.onLineStyleChange(st.id)}
                  className={`flex items-center gap-1.5 rounded-md border px-2 py-1 font-medium transition ${
                    props.lineStyle === st.id
                      ? 'border-blue-600 bg-blue-50 text-blue-800'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <svg width="22" height="6" aria-hidden="true">
                    <line
                      x1="0"
                      y1="3"
                      x2="22"
                      y2="3"
                      stroke={st.color}
                      strokeWidth={st.id === 'solid' ? 2.4 : st.id === 'dashed' ? 1.5 : 1.1}
                      strokeDasharray={
                        st.id === 'dashed'
                          ? '5 3'
                          : st.id === 'center'
                            ? '7 2.5 1.5 2.5'
                            : undefined
                      }
                    />
                  </svg>
                  {st.label}
                </button>
              ))}
            </div>
          )}

          {isCircleActive && (
            <div className="flex items-center gap-1 border-l border-slate-200 pl-2">
              <button
                type="button"
                aria-pressed={props.circleMode === 'circle'}
                onClick={() => {
                  props.onCircleModeChange('circle');
                  props.onSelectTool('circle');
                }}
                className={`rounded-md border px-2 py-1 font-medium ${
                  props.circleMode === 'circle'
                    ? 'border-blue-600 bg-blue-50 text-blue-800'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                Đường tròn (Tâm → R)
              </button>
              <button
                type="button"
                aria-pressed={props.circleMode === 'arc'}
                onClick={() => {
                  props.onCircleModeChange('arc');
                  props.onSelectTool('arc');
                }}
                className={`rounded-md border px-2 py-1 font-medium ${
                  props.circleMode === 'arc'
                    ? 'border-blue-600 bg-blue-50 text-blue-800'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                Cung tròn (3 điểm)
              </button>
            </div>
          )}

          {props.activeTool === 'curve' && (
            <span className="border-l border-slate-200 pl-2 text-slate-600">
              Click 3–5 điểm trên giao tuyến → Nhấn <strong>Enter</strong> hoặc <strong>Double-click</strong> để hoàn tất đường cong mượt.
            </span>
          )}

          {props.activeTool === 'hatch' && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-slate-500">Chế độ gạch:</span>
              <button
                type="button"
                onClick={() => props.onHatchModeChange('auto')}
                className={`rounded-md border px-2 py-1 font-medium ${
                  props.hatchMode === 'auto'
                    ? 'border-blue-600 bg-blue-50 text-blue-800'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                1-Click tự nhận vùng
              </button>
              <button
                type="button"
                onClick={() => props.onHatchModeChange('polygon')}
                className={`rounded-md border px-2 py-1 font-medium ${
                  props.hatchMode === 'polygon'
                    ? 'border-blue-600 bg-blue-50 text-blue-800'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                Vẽ đa giác
              </button>
              <span className="text-slate-300">|</span>
              <button
                type="button"
                onClick={() => props.onHatchAngleChange(props.hatchAngle === 45 ? -45 : 45)}
                className="rounded-md border border-slate-200 bg-white px-2 py-1 font-medium text-slate-700 hover:bg-slate-100"
              >
                Hướng: <strong>{props.hatchAngle === 45 ? '45° ↗' : '-45° ↘'}</strong>
              </button>
              <button
                type="button"
                onClick={() => props.onHatchSpacingChange(props.hatchSpacing === 'dense' ? 'wide' : 'dense')}
                className="rounded-md border border-slate-200 bg-white px-2 py-1 font-medium text-slate-700 hover:bg-slate-100"
              >
                Khoảng cách: <strong>{props.hatchSpacing === 'dense' ? 'Dày' : 'Thưa'}</strong>
              </button>
            </div>
          )}

          {props.activeTool === 'dimension' && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-slate-500">Nhãn KT:</span>
              {DIM_ROLES.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => props.onDimRoleChange(r.id)}
                  className={`flex items-center gap-1 rounded-md border px-2 py-1 font-medium ${
                    props.dimRole === r.id
                      ? 'border-blue-600 bg-blue-50 text-blue-800'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: r.color }} />
                  {r.label}
                </button>
              ))}
              <span className="text-slate-300">|</span>
              <select
                id="dim-prefix-select"
                name="dimPrefix"
                aria-label="Tiền tố kích thước"
                value={props.dimPrefix}
                onChange={(e) =>
                  props.onDimPrefixChange(e.target.value as '' | 'Ø' | 'R' | 'Cầu R' | '°' | '45°')
                }
                className="rounded-md border border-slate-200 bg-white px-1.5 py-1 text-xs font-medium text-slate-700"
              >
                <option value="">Không tiền tố</option>
                <option value="Ø">Ø (Đường kính)</option>
                <option value="R">R (Bán kính)</option>
                <option value="Cầu R">Cầu R</option>
                <option value="°">° (Góc)</option>
                <option value="45°">45°</option>
              </select>
              <span className="text-slate-500">Click 2 điểm rồi kéo ra để ghi kích thước</span>
            </div>
          )}

          {props.activeTool === 'stamp' && (
            <div className="flex flex-wrap items-center gap-1">
              <span className="mr-1 font-semibold text-slate-500">Đặt ký hiệu:</span>
              {STAMP_PRESETS.map((sp) => {
                const active = props.selectedStamp.kind === sp.kind && props.selectedStamp.text === sp.text;
                return (
                  <button
                    key={`${sp.kind}_${sp.text}`}
                    type="button"
                    onClick={() => props.onSelectStamp(sp)}
                    className={`font-mono-tech rounded-md border px-2 py-0.5 text-[11px] font-semibold transition ${
                      active
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {sp.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Live region for screen-reader feedback outside toolbar */}
      <p role="status" className="sr-only">
        {props.statusMessage ?? ''}
      </p>
    </div>
  );
}
