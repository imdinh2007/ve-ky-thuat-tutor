import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Compass,
  Download,
  FileText,
  KeyRound,
  Layers,
  Lock,
  Menu,
  PanelLeftClose,
  RotateCcw,
  Sparkles,
  Unlock,
  X,
} from 'lucide-react';
import {
  BUILTIN_EXERCISES,
  MISTAKE_EXERCISES,
  MODULE_NAV,
} from './data';
import { gradeExerciseDrawing } from './engine/autoGrader';
import { loadState, saveState } from './store/storage';
import type {
  BlueprintDimension,
  BlueprintSpec,
  DimensionRole,
  DraftEntity,
  GradeResult,
} from './types/drafting';
import type {
  AiExerciseKind,
  Exercise,
  MistakeExercise,
  ModuleId,
  PersistedState,
} from './types/exercise';
import type { CutMode, SolidSpec } from './types/solid';
import { DraftingBoard, type DraftingBoardHandle } from './components/drafting/DraftingBoard';
import { Viewer3D } from './components/viewer3d/Viewer3D';
import { PaperExamLock } from './components/viewer3d/PaperExamLock';
import { TangencyViewer } from './components/modules/TangencyViewer';
import { TwinComparisonPanel } from './components/modules/TwinComparisonPanel';
import { SpotMistakeView } from './components/exam/SpotMistakeView';
import { StrategyCoachView } from './components/exam/StrategyCoachView';
import { AiSettingsModal } from './components/ai/AiSettingsModal';
import { AiGeneratorModal } from './components/ai/AiGeneratorModal';
import { AiLibraryView } from './components/ai/AiLibraryView';
import { ExportModal } from './components/modals/ExportModal';
import { CheatSheetModal } from './components/modals/CheatSheetModal';

const FREE_SKETCH_BLUEPRINT: BlueprintSpec = {
  width: 780,
  height: 540,
  axesOrigin: { x: 390, y: 270 },
  showMiterLine: true,
  axisExtent: 340,
  pxPerUnit: 4,
  views: [
    { id: 'P1', label: 'P₁ (Hình chiếu đứng)', x: 60, y: 42, width: 280, height: 190 },
    { id: 'P2', label: 'P₂ (Hình chiếu bằng)', x: 60, y: 312, width: 280, height: 190 },
    { id: 'P3', label: 'P₃ (Hình chiếu cạnh)', x: 430, y: 42, width: 280, height: 190 },
  ],
  givenSegments: [],
  solutionSegments: [],
};

const EMPTY_FREE_SOLID: SolidSpec = {
  id: 'free-ref-block',
  name: 'Khối tham chiếu cơ bản',
  bounds: [40, 30, 30],
  operations: [
    { id: 'b', op: 'add', primitive: { kind: 'box', width: 40, height: 30, depth: 30 }, position: [0, 15, 0] },
  ],
};

export function App() {
  const [state, setState] = useState<PersistedState>(() => loadState());
  const [activeModule, setActiveModule] = useState<ModuleId>('m3');
  const [activeExId, setActiveExId] = useState<string>('bt05-1');
  const [railOpen, setRailOpen] = useState(true);
  const [mobileRailOpen, setMobileRailOpen] = useState(false);

  // Module-specific interactive states
  const [m1SolIdx, setM1SolIdx] = useState(0);
  const [m1bStep, setM1bStep] = useState(0);
  const [m1bActivePair, setM1bActivePair] = useState<string | null>(null);
  const [m1bSegChoices, setM1bSegChoices] = useState<Record<string, 'solid' | 'dashed'>>({});
  const [m2FocusSide, setM2FocusSide] = useState<'left' | 'right'>('right');
  const [m2ViewMode, setM2ViewMode] = useState<'twin' | 'practice'>('twin');
  const [m4Tab, setM4Tab] = useState<'full' | 'half'>('full');
  const [m5Mode, setM5Mode] = useState<'cut-only' | 'full-view'>('cut-only');
  const [m5CutOffset, setM5CutOffset] = useState(-0.62);
  const [m6DimCls, setM6DimCls] = useState<Record<string, Exclude<DimensionRole, 'none'>>>({});
  const [m6DimFeedback, setM6DimFeedback] = useState<{ dim: BlueprintDimension; ok: boolean } | null>(null);

  // Shared 2D <-> 3D interaction & split layout
  const [hoveredFeatureId, setHoveredFeatureId] = useState<string | null>(null);
  const [gradeResult, setGradeResult] = useState<GradeResult | null>(null);
  const [rightWidthPct, setRightWidthPct] = useState(40);
  const splitContainerRef = useRef<HTMLDivElement>(null);
  const draggingSplit = useRef(false);
  const boardRef = useRef<DraftingBoardHandle>(null);

  // Modals
  const [aiSettingsOpen, setAiSettingsOpen] = useState(false);
  const [aiGenOpen, setAiGenOpen] = useState(false);
  const [aiGenKind, setAiGenKind] = useState<AiExerciseKind>('bt05');
  const [exportOpen, setExportOpen] = useState(false);
  const [cheatSheetOpen, setCheatSheetOpen] = useState(false);

  // Persist changes to localStorage
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Combine built-in + AI-generated exercises
  const allExercises = useMemo(
    () => [...BUILTIN_EXERCISES, ...state.aiExercises],
    [state.aiExercises],
  );

  const moduleExercises = useMemo(
    () => allExercises.filter((e) => e.moduleId === activeModule),
    [allExercises, activeModule],
  );

  const activeEx: Exercise | undefined = useMemo(() => {
    if (activeModule === 'free' || activeModule === 'mistakes' || activeModule === 'coach' || activeModule === 'ai-library') {
      return undefined;
    }
    return moduleExercises.find((e) => e.id === activeExId) ?? moduleExercises[0];
  }, [activeModule, moduleExercises, activeExId]);

  const mistakeExercises = useMemo(
    () => [...MISTAKE_EXERCISES, ...state.aiExercises.filter((e): e is MistakeExercise => e.kind === 'mistake')],
    [state.aiExercises],
  );

  // Reset per-exercise transient UI state on exercise change
  useEffect(() => {
    setGradeResult(null);
    setHoveredFeatureId(null);
    setM1SolIdx(0);
    setM1bStep(0);
    setM1bActivePair(null);
    setM1bSegChoices({});
    setM6DimFeedback(null);
    setM6DimCls({});
    if (activeEx?.kind === 'section') {
      setM4Tab(activeEx.defaultCutMode === 'full-front' ? 'full' : 'half');
    }
  }, [activeEx?.id, activeEx?.kind]);

  // Draggable split-pane resize handler
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!draggingSplit.current || !splitContainerRef.current) return;
      const rect = splitContainerRef.current.getBoundingClientRect();
      const pct = ((rect.right - e.clientX) / rect.width) * 100;
      setRightWidthPct(Math.max(26, Math.min(58, pct)));
    };
    const onUp = () => {
      draggingSplit.current = false;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  const currentSketchKey = activeModule === 'free' ? 'free-sketch' : activeEx?.id ?? 'free-sketch';
  const currentEntities = state.sketches[currentSketchKey] ?? [];
  const currentUnderlay = state.underlays[currentSketchKey] ?? null;

  const setCurrentEntities = useCallback(
    (next: DraftEntity[]) => {
      setState((prev) => ({
        ...prev,
        sketches: { ...prev.sketches, [currentSketchKey]: next },
      }));
    },
    [currentSketchKey],
  );

  const selectModule = (modId: ModuleId) => {
    setActiveModule(modId);
    setMobileRailOpen(false);
    const list = allExercises.filter((e) => e.moduleId === modId);
    if (list.length > 0) setActiveExId(list[0].id);
  };

  const openGeneratorForModule = (modId: ModuleId) => {
    const kindMap: Partial<Record<ModuleId, AiExerciseKind>> = {
      m3: 'bt05',
      m4: 'section',
      m5: 'section',
      mistakes: 'mistake',
    };
    setAiGenKind(kindMap[modId] ?? 'bt05');
    setAiGenOpen(true);
  };

  // Determine current 2D BlueprintSpec & 3D SolidSpec based on exercise type
  const activeBlueprint: BlueprintSpec | undefined = useMemo(() => {
    if (activeModule === 'free') return FREE_SKETCH_BLUEPRINT;
    if (!activeEx) return undefined;
    switch (activeEx.kind) {
      case 'multi-solid': {
        const front = activeEx.frontBlueprint;
        const solBp = activeEx.solutions[m1SolIdx]?.blueprint;
        if (!solBp) return front;
        const yOffset = front.height + 24;
        const w = Math.max(front.width, solBp.width);
        const shiftX = (w - solBp.width) / 2;
        const frontShiftX = (w - front.width) / 2;
        // Faint vertical alignment rays matching front X bounds down to P2
        const alignRays = [
          { x1: 70 + frontShiftX, y1: 192, x2: 70 + frontShiftX, y2: yOffset + 38, style: 'construction' as const },
          { x1: 150 + frontShiftX, y1: 28, x2: 150 + frontShiftX, y2: yOffset + 162, style: 'center' as const },
          { x1: w - (70 + frontShiftX), y1: 192, x2: w - (70 + frontShiftX), y2: yOffset + 38, style: 'construction' as const },
        ];
        return {
          width: w,
          height: yOffset + solBp.height,
          views: [
            ...front.views.map((v) => ({ ...v, x: v.x + frontShiftX })),
            ...solBp.views.map((v) => ({ ...v, x: v.x + shiftX, y: v.y + yOffset })),
          ],
          givenSegments: [
            ...front.givenSegments.map((s) => ({ ...s, x1: s.x1 + frontShiftX, x2: s.x2 + frontShiftX })),
            ...alignRays,
            ...solBp.givenSegments.map((s) => ({
              ...s,
              x1: s.x1 + shiftX,
              x2: s.x2 + shiftX,
              y1: s.y1 + yOffset,
              y2: s.y2 + yOffset,
            })),
          ],
          givenCircles: solBp.givenCircles?.map((c) => ({
            ...c,
            cx: c.cx + shiftX,
            cy: c.cy + yOffset,
          })),
          solutionSegments: [],
        };
      }
      case 'descriptive-geo':
        return activeEx.blueprint;
      case 'twin-cut':
        return activeEx.isSingle
          ? activeEx.leftBlueprint
          : m2FocusSide === 'left'
            ? activeEx.leftBlueprint
            : activeEx.rightBlueprint;
      case 'grid-3rd-view':
        return activeEx.blueprint;
      case 'section':
        return m4Tab === 'full' ? activeEx.fullSectionBlueprint : activeEx.halfSectionBlueprint;
      case 'removed-section':
        return activeEx.blueprint;
      case 'dimensioning':
        return activeEx.blueprint;
      default:
        return undefined;
    }
  }, [activeModule, activeEx, m1SolIdx, m2FocusSide, m4Tab]);

  const activeSolid: SolidSpec | undefined = useMemo(() => {
    if (activeModule === 'free') return EMPTY_FREE_SOLID;
    if (!activeEx) return undefined;
    switch (activeEx.kind) {
      case 'multi-solid':
        return activeEx.solutions[m1SolIdx]?.solid;
      case 'twin-cut':
        return activeEx.isSingle
          ? activeEx.leftSolid
          : m2FocusSide === 'left'
            ? activeEx.leftSolid
            : activeEx.rightSolid;
      case 'grid-3rd-view':
        return activeEx.solid;
      case 'section':
        return activeEx.solid;
      case 'removed-section':
        return activeEx.solid;
      case 'dimensioning':
        return activeEx.solid;
      case 'checkpoint-pack':
        return activeEx.solid;
      default:
        return undefined;
    }
  }, [activeModule, activeEx, m1SolIdx, m2FocusSide]);

  const is3DUnlocked = useMemo(() => {
    if (state.examMode === 'free' || activeModule === 'free') return true;
    if (!activeEx) return true;
    if (activeEx.checkpoints.length === 0) return true;
    return Boolean(state.unlocked3D[activeEx.id] || state.checkpointPassed[activeEx.id]);
  }, [state.examMode, state.unlocked3D, state.checkpointPassed, activeEx, activeModule]);

  const handleCheckDrawing = () => {
    if (!activeBlueprint || !activeEx) return;
    const res = gradeExerciseDrawing(activeBlueprint, currentEntities);
    setGradeResult(res);
    setState((prev) => ({
      ...prev,
      gridScores:
        activeEx.kind === 'grid-3rd-view'
          ? { ...prev.gridScores, [activeEx.id]: Math.max(prev.gridScores[activeEx.id] ?? 0, res.score) }
          : prev.gridScores,
      unlocked3D: { ...prev.unlocked3D, [activeEx.id]: true },
    }));
  };

  const handleCheckpointAnswer = (checkpointId: string, optionIdx: number, allCorrect: boolean) => {
    if (!activeEx) return;
    setState((prev) => ({
      ...prev,
      checkpointAnswers: {
        ...prev.checkpointAnswers,
        [activeEx.id]: {
          ...(prev.checkpointAnswers[activeEx.id] ?? {}),
          [checkpointId]: optionIdx,
        },
      },
      checkpointPassed: allCorrect
        ? { ...prev.checkpointPassed, [activeEx.id]: true }
        : prev.checkpointPassed,
      unlocked3D: allCorrect
        ? { ...prev.unlocked3D, [activeEx.id]: true }
        : prev.unlocked3D,
    }));
  };

  const handleSendImageToBoard = (dataUrl: string, name: string) => {
    setState((prev) => ({
      ...prev,
      underlays: {
        ...prev.underlays,
        'free-sketch': { dataUrl, opacity: 0.45, scale: 1, x: 0, y: 0, name },
      },
    }));
    setActiveModule('free');
  };

  const handleClickM6Dim = (dim: BlueprintDimension) => {
    const nextRole: Exclude<DimensionRole, 'none'> =
      m6DimCls[dim.id] === undefined
        ? 'block'
        : m6DimCls[dim.id] === 'block'
          ? 'location'
          : m6DimCls[dim.id] === 'location'
            ? 'shape'
            : 'block';
    setM6DimCls((prev) => ({ ...prev, [dim.id]: nextRole }));
    setM6DimFeedback({ dim, ok: nextRole === dim.role });
  };

  const totalBt05Done = useMemo(
    () => allExercises.filter((e) => e.moduleId === 'm3' && (state.gridScores[e.id] ?? 0) >= 80).length,
    [allExercises, state.gridScores],
  );

  const sectionCutMode: CutMode | undefined =
    activeEx?.kind === 'section'
      ? m4Tab === 'full'
        ? 'full-front'
        : 'half-quarter'
      : activeEx?.kind === 'removed-section'
        ? activeEx.isRemovedPair
          ? 'slice-x'
          : 'local-wavy'
        : undefined;

  const isSpecialFullView =
    activeModule === 'mistakes' ||
    activeModule === 'coach' ||
    activeModule === 'ai-library' ||
    activeEx?.kind === 'tangency' ||
    activeEx?.kind === 'checkpoint-pack';

  // Ensure main WebGL canvas unmounts while AI Generator preview dialog is open
  const canRenderMain3D = Boolean(activeSolid && !aiGenOpen);

  return (
    <div className="flex h-full flex-col overflow-hidden bg-slate-100 text-slate-900">
      {/* Top Application Header */}
      <header className="z-20 flex h-13 shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 shadow-xs">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            aria-label="Mở hoặc thu gọn thanh mô-đun"
            onClick={() => {
              if (window.innerWidth < 1024) setMobileRailOpen((v) => !v);
              else setRailOpen((v) => !v);
            }}
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
          >
            {railOpen ? <PanelLeftClose className="h-4.5 w-4.5 hidden lg:block" /> : <Menu className="h-4.5 w-4.5 hidden lg:block" />}
            <Menu className="h-4.5 w-4.5 lg:hidden" />
          </button>

          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-700 text-white">
            <Compass className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-extrabold tracking-tight text-slate-900">
              Vẽ Kỹ Thuật Tutor
            </h1>
            <p className="hidden truncate text-[10.5px] font-medium text-slate-500 sm:block">
              Luyện tư duy 2D ↔ 3D &amp; Bảng vẽ kéo–thả TCVN
            </p>
          </div>
        </div>

        {/* Center Mode Switch */}
        <div
          role="group"
          aria-label="Chế độ khóa mô hình 3D"
          className="hidden items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 md:flex"
        >
          <button
            type="button"
            aria-pressed={state.examMode === 'strict'}
            onClick={() => setState((p) => ({ ...p, examMode: 'strict' }))}
            className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
              state.examMode === 'strict' ? 'bg-white text-blue-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Lock className="h-3 w-3" /> Luyện thi nghiêm ngặt
          </button>
          <button
            type="button"
            aria-pressed={state.examMode === 'free'}
            onClick={() => setState((p) => ({ ...p, examMode: 'free' }))}
            className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
              state.examMode === 'free' ? 'bg-white text-teal-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Unlock className="h-3 w-3" /> Ôn nhanh / Tự do
          </button>
        </div>

        {/* Right Header Actions */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => openGeneratorForModule(activeModule)}
            className="flex items-center gap-1 rounded-lg bg-blue-700 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-800"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Tạo Bài Tập AI</span>
          </button>
          <button
            type="button"
            onClick={() => setAiSettingsOpen(true)}
            title="Cài đặt khóa API OpenCode Go & Gemini"
            className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <KeyRound className="h-3.5 w-3.5 text-teal-700" />
            <span className="hidden xl:inline">Cài đặt AI</span>
            {(state.aiSettings.opencodeGoApiKey || state.aiSettings.geminiApiKey) && (
              <span className="h-2 w-2 rounded-full bg-emerald-500" title="Đã nhập API key" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setCheatSheetOpen(true)}
            title="Mở Tờ Phao Tư Duy TCVN (In 1 trang A4)"
            className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <FileText className="h-3.5 w-3.5 text-amber-700" />
            <span className="hidden lg:inline">Tờ Phao TCVN</span>
          </button>
          <button
            type="button"
            onClick={() => setExportOpen(true)}
            title="Xuất bài vẽ PNG / SVG / PDF A4"
            className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5 text-slate-700" />
            <span className="hidden lg:inline">Xuất PDF</span>
          </button>
        </div>
      </header>

      {/* Main Body */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* Left Navigation Rail */}
        <aside
          className={`${
            mobileRailOpen ? 'fixed inset-y-13 left-0 z-30 flex' : 'hidden'
          } ${railOpen ? 'lg:flex' : 'lg:hidden'} w-60 shrink-0 flex-col border-r border-slate-200 bg-white`}
        >
          <div className="scroller flex-1 overflow-y-auto p-2">
            <div className="mb-1.5 flex items-center justify-between px-2 pt-1">
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                6 Mô-đun ôn thi
              </span>
              <button
                type="button"
                aria-label="Đóng menu"
                onClick={() => setMobileRailOpen(false)}
                className="rounded p-1 text-slate-400 lg:hidden"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav aria-label="Danh sách mô-đun" className="space-y-0.5">
              {MODULE_NAV.slice(0, 6).map((item) => {
                const active = activeModule === item.id;
                const badge =
                  item.id === 'm3' ? `${totalBt05Done}/10` : undefined;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectModule(item.id)}
                    className={`flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition ${
                      active ? 'bg-blue-50 text-blue-900' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`font-mono-tech mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[10.5px] font-bold ${
                        active ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {item.code}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-xs font-bold">{item.shortTitle}</span>
                        {badge && (
                          <span className="font-mono-tech rounded bg-emerald-50 px-1.5 text-[10px] font-bold text-emerald-700">
                            {badge}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[10.5px] leading-snug text-slate-500">
                        {item.description}
                      </p>
                    </div>
                  </button>
                );
              })}

              <div className="my-2 border-t border-slate-100 pt-2 px-2">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                  Luyện thi &amp; Công cụ AI
                </span>
              </div>

              {MODULE_NAV.slice(6).map((item) => {
                const active = activeModule === item.id;
                const badge =
                  item.id === 'ai-library' && state.aiExercises.length > 0
                    ? String(state.aiExercises.length)
                    : item.id === 'mistakes'
                      ? `${mistakeExercises.filter((m) => state.mistakeStats[m.id]?.solved).length}/${mistakeExercises.length}`
                      : undefined;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectModule(item.id)}
                    className={`flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition ${
                      active ? 'bg-teal-50 text-teal-950' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`font-mono-tech mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${
                        active ? 'bg-teal-700 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {item.code}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-xs font-bold">{item.shortTitle}</span>
                        {badge && (
                          <span className="font-mono-tech rounded bg-slate-100 px-1.5 text-[10px] font-bold text-slate-700">
                            {badge}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[10.5px] leading-snug text-slate-500">
                        {item.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="border-t border-slate-200 bg-slate-50 px-3 py-2 text-[10.5px] text-slate-500 flex items-center justify-between">
            <span>TCVN / ISO-E (Góc 1)</span>
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Xóa toàn bộ tiến độ & bài vẽ nháp đã lưu trên máy?')) {
                  setState((p) => {
                    const fresh = { ...p, sketches: {}, gridScores: {}, mistakeStats: {}, checkpointAnswers: {}, checkpointPassed: {}, unlocked3D: {} };
                    return fresh;
                  });
                }
              }}
              title="Đặt lại tiến độ"
              className="flex items-center gap-1 text-slate-500 hover:text-rose-600"
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
          </div>
        </aside>

        {/* Main Content Workspace */}
        <main className="flex min-w-0 flex-1 flex-col overflow-hidden bg-slate-50">
          {/* Exercise Selector Strip inside Modules 1–6 */}
          {activeModule !== 'free' &&
            activeModule !== 'mistakes' &&
            activeModule !== 'coach' &&
            activeModule !== 'ai-library' && (
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2">
                <div className="scroller flex flex-1 items-center gap-1.5 overflow-x-auto pb-0.5">
                  {moduleExercises.map((ex) => {
                    const selected = activeEx?.id === ex.id;
                    const score = state.gridScores[ex.id];
                    const done = (score !== undefined && score >= 80) || state.checkpointPassed[ex.id];
                    return (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => setActiveExId(ex.id)}
                        className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                          selected
                            ? 'border-blue-600 bg-blue-50 text-blue-900'
                            : done
                              ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {done && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
                        <span>{ex.code}</span>
                        {ex.isAiGenerated && (
                          <span className="rounded bg-amber-100 px-1 text-[9.5px] font-bold text-amber-900">AI Tạo</span>
                        )}
                        {score !== undefined && (
                          <span className="font-mono-tech text-[10px] opacity-80">{score}%</span>
                        )}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => openGeneratorForModule(activeModule)}
                  className="flex shrink-0 items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-800 hover:bg-blue-100"
                >
                  <Sparkles className="h-3 w-3" /> Tạo bài tương tự
                </button>
              </div>
            )}

          {/* Special Full-Pane Views */}
          {activeModule === 'mistakes' && (
            <SpotMistakeView
              exercises={mistakeExercises}
              stats={state.mistakeStats}
              onUpdateStat={(id, stat) =>
                setState((p) => ({ ...p, mistakeStats: { ...p.mistakeStats, [id]: stat } }))
              }
              onOpenGenerator={() => {
                setAiGenKind('mistake');
                setAiGenOpen(true);
              }}
            />
          )}

          {activeModule === 'coach' && (
            <StrategyCoachView
              settings={state.aiSettings}
              savedCards={state.strategyCards}
              onSaveCard={(card) => setState((p) => ({ ...p, strategyCards: [card, ...p.strategyCards] }))}
              onDeleteCard={(id) =>
                setState((p) => ({ ...p, strategyCards: p.strategyCards.filter((c) => c.id !== id) }))
              }
              onSendImageToBoard={handleSendImageToBoard}
              onOpenAiSettings={() => setAiSettingsOpen(true)}
            />
          )}

          {activeModule === 'ai-library' && (
            <AiLibraryView
              exercises={state.aiExercises}
              onLaunch={(ex) => {
                setActiveModule(ex.moduleId === 'ai-library' ? 'm3' : ex.moduleId);
                setActiveExId(ex.id);
              }}
              onDelete={(id) =>
                setState((p) => ({ ...p, aiExercises: p.aiExercises.filter((e) => e.id !== id) }))
              }
              onImport={(list) => {
                const existingIds = new Set(state.aiExercises.map((e) => e.id));
                const fresh = list.filter((e) => !existingIds.has(e.id));
                setState((p) => ({ ...p, aiExercises: [...fresh, ...p.aiExercises] }));
                return fresh.length;
              }}
              onOpenGenerator={() => setAiGenOpen(true)}
            />
          )}

          {activeEx?.kind === 'tangency' && <TangencyViewer exercise={activeEx} />}

          {activeEx?.kind === 'checkpoint-pack' && (
            <div className="scroller mx-auto w-full max-w-2xl overflow-y-auto p-6">
              <h2 className="text-lg font-bold text-slate-900">{activeEx.title}</h2>
              <p className="mt-1 text-xs text-slate-600">{activeEx.topicSummaryVi}</p>
              <div className="mt-4">
                <PaperExamLock
                  checkpoints={activeEx.checkpoints}
                  answers={state.checkpointAnswers[activeEx.id] ?? {}}
                  onAnswer={handleCheckpointAnswer}
                  onUnlockByFreeMode={() => setActiveModule('m3')}
                />
              </div>
            </div>
          )}

          {/* Split-Pane 2D Drafting Studio + 3D Viewer / Context Coach */}
          {!isSpecialFullView && (
            <div ref={splitContainerRef} className="flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
              {/* LEFT PANE: Interactive 2D Drafting Studio */}
              <section
                aria-label="Bảng vẽ kỹ thuật 2D tương tác"
                className="flex min-h-[380px] min-w-0 flex-1 flex-col overflow-hidden border-b border-slate-200 lg:border-b-0"
              >
                {/* Context-specific sub-controls bar for Modules 1/2/4/5/6 */}
                {activeEx?.kind === 'multi-solid' && (
                  <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-blue-50/60 px-3 py-1.5 text-xs">
                    <span className="font-bold text-blue-900">Chọn 1 trong 3 khối khác nhau có cùng P₁:</span>
                    {activeEx.solutions.map((sol, idx) => (
                      <button
                        key={sol.id}
                        type="button"
                        onClick={() => setM1SolIdx(idx)}
                        className={`rounded-md border px-2 py-0.5 font-semibold transition ${
                          m1SolIdx === idx
                            ? 'border-blue-700 bg-blue-700 text-white'
                            : 'border-blue-200 bg-white text-blue-800 hover:bg-blue-50'
                        }`}
                      >
                        Phương án {idx + 1}
                      </button>
                    ))}
                  </div>
                )}

                {activeEx?.kind === 'twin-cut' && !activeEx.isSingle && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-teal-50/60 px-3 py-1.5 text-xs">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-bold text-teal-900">Chế độ:</span>
                      <button
                        type="button"
                        onClick={() => setM2ViewMode('twin')}
                        className={`rounded-md border px-2.5 py-0.5 font-semibold ${
                          m2ViewMode === 'twin'
                            ? 'border-teal-700 bg-teal-700 text-white'
                            : 'border-teal-300 bg-white text-teal-900'
                        }`}
                      >
                        So sánh song song (Đôi)
                      </button>
                      <button
                        type="button"
                        onClick={() => setM2ViewMode('practice')}
                        className={`rounded-md border px-2.5 py-0.5 font-semibold ${
                          m2ViewMode === 'practice'
                            ? 'border-blue-700 bg-blue-700 text-white'
                            : 'border-blue-200 bg-white text-blue-900'
                        }`}
                      >
                        Tập vẽ chi tiết ({m2FocusSide === 'left' ? 'H1' : 'H2'})
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setM2FocusSide('left')}
                        className={`rounded-md border px-2 py-0.5 font-semibold ${
                          m2FocusSide === 'left'
                            ? 'border-slate-900 bg-slate-900 text-white'
                            : 'border-slate-300 bg-white text-slate-700'
                        }`}
                      >
                        3D: H1 Đa diện
                      </button>
                      <button
                        type="button"
                        onClick={() => setM2FocusSide('right')}
                        className={`rounded-md border px-2 py-0.5 font-semibold ${
                          m2FocusSide === 'right'
                            ? 'border-blue-700 bg-blue-700 text-white'
                            : 'border-blue-200 bg-white text-blue-800'
                        }`}
                      >
                        3D: H2 Tròn xoay
                      </button>
                    </div>
                  </div>
                )}

                {activeEx?.kind === 'section' && (
                  <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-blue-50/60 px-3 py-1.5 text-xs">
                    <span className="font-bold text-blue-900">Chuyển bài vẽ:</span>
                    <button
                      type="button"
                      onClick={() => setM4Tab('full')}
                      className={`rounded-md border px-2.5 py-0.5 font-semibold ${
                        m4Tab === 'full' ? 'border-blue-700 bg-blue-700 text-white' : 'border-blue-200 bg-white text-blue-800'
                      }`}
                    >
                      Hình cắt đứng (P₁)
                    </button>
                    <button
                      type="button"
                      onClick={() => setM4Tab('half')}
                      className={`rounded-md border px-2.5 py-0.5 font-semibold ${
                        m4Tab === 'half' ? 'border-blue-700 bg-blue-700 text-white' : 'border-blue-200 bg-white text-blue-800'
                      }`}
                    >
                      Cắt bán phần (½ Chiếu – ½ Cắt P₃)
                    </button>
                  </div>
                )}

                {activeEx?.kind === 'removed-section' && activeEx.isRemovedPair && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-amber-50/70 px-3 py-1.5 text-xs">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setM5Mode('cut-only')}
                        className={`rounded-md border px-2 py-0.5 font-semibold ${
                          m5Mode === 'cut-only' ? 'border-amber-700 bg-amber-700 text-white' : 'border-amber-300 bg-white text-amber-900'
                        }`}
                      >
                        Mặt cắt (CHỈ phần cắt)
                      </button>
                      <button
                        type="button"
                        onClick={() => setM5Mode('full-view')}
                        className={`rounded-md border px-2 py-0.5 font-semibold ${
                          m5Mode === 'full-view' ? 'border-blue-700 bg-blue-700 text-white' : 'border-blue-200 bg-white text-blue-900'
                        }`}
                      >
                        Hình cắt (+ cạnh phía sau)
                      </button>
                    </div>
                    <span className="hidden text-[11px] font-medium text-amber-900 xl:inline">
                      {m5Mode === 'cut-only' ? activeEx.cutOnlyNoteVi : activeEx.fullViewNoteVi}
                    </span>
                  </div>
                )}

                {activeEx?.kind === 'dimensioning' && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-100 px-3 py-1.5 text-xs">
                    <div className="flex items-center gap-2 font-semibold">
                      <span className="text-slate-700">Click số KT để xoay nhãn:</span>
                      <span className="text-blue-700">● Định khối</span>
                      <span className="text-teal-700">● Định vị</span>
                      <span className="text-amber-700">● Định hình</span>
                    </div>
                    {m6DimFeedback && (
                      <span
                        className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                          m6DimFeedback.ok ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {m6DimFeedback.ok ? 'Đúng! ' : 'Thử lại: '}
                        {m6DimFeedback.dim.explanationVi}
                      </span>
                    )}
                  </div>
                )}

                {activeEx?.kind === 'twin-cut' && !activeEx.isSingle && m2ViewMode === 'twin' ? (
                  <TwinComparisonPanel
                    exercise={activeEx}
                    activeSide={m2FocusSide}
                    onSelectSide={(side) => setM2FocusSide(side)}
                    onPracticeSide={(side) => {
                      setM2FocusSide(side);
                      setM2ViewMode('practice');
                    }}
                    hoveredFeatureId={hoveredFeatureId}
                    onHoverFeature={setHoveredFeatureId}
                  />
                ) : (
                  <DraftingBoard
                    ref={boardRef}
                    blueprint={activeBlueprint}
                    entities={currentEntities}
                    onChangeEntities={setCurrentEntities}
                    gradeResult={gradeResult}
                    onCheckDrawing={activeEx && activeModule !== 'free' ? handleCheckDrawing : undefined}
                    allowGhost={Boolean(activeEx && activeModule !== 'free')}
                    initialGhostOpacity={0}
                    underlay={currentUnderlay}
                    onChangeUnderlay={(u) =>
                      setState((p) => {
                        const next = { ...p.underlays };
                        if (u) next[currentSketchKey] = u;
                        else delete next[currentSketchKey];
                        return { ...p, underlays: next };
                      })
                    }
                    hoveredFeatureId={hoveredFeatureId}
                    onHoverFeature={setHoveredFeatureId}
                    interactiveDimensions={activeEx?.kind === 'dimensioning' ? activeEx.blueprint.dimensions : undefined}
                    dimensionClassifications={m6DimCls}
                    onClickDimension={handleClickM6Dim}
                  />
                )}
              </section>

              {/* Draggable Divider (Desktop) */}
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label="Kéo để thay đổi kích thước hai khung"
                onPointerDown={() => {
                  draggingSplit.current = true;
                }}
                className="hidden w-1.5 shrink-0 cursor-col-resize bg-slate-200 transition hover:bg-blue-400 lg:block"
              />

              {/* RIGHT PANE: 3D Viewer (or Blind-to-3D Lock) + Exercise Coaching Notes */}
              <aside
                style={{ width: undefined }}
                className="flex min-h-[340px] w-full shrink-0 flex-col overflow-hidden bg-white lg:w-[var(--right-pane-w)]"
                ref={(el) => {
                  if (el) el.style.setProperty('--right-pane-w', `${rightWidthPct}%`);
                }}
              >
                {/* Compact Exercise Title Card */}
                <div className="border-b border-slate-200 bg-white px-3.5 py-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono-tech rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
                          {activeModule === 'free' ? 'FREE SKETCH' : activeEx?.code}
                        </span>
                        <span className="text-[10.5px] font-medium text-slate-500">
                          {activeModule === 'free' ? '8 công cụ TCVN tự do' : activeEx?.sourceLabel}
                        </span>
                      </div>
                      <h2 className="mt-1 text-sm font-bold leading-snug text-slate-900">
                        {activeModule === 'free' ? 'Bảng Vẽ Tự Do — Luyện phác thảo theo TCVN' : activeEx?.title}
                      </h2>
                    </div>
                  </div>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-slate-600">
                    {activeModule === 'free'
                      ? 'Vẽ tự do trên hệ 3 hình chiếu P₁ / P₂ / P₃ kèm đường 45° tự động, lưới bắt dính từ tính và xuất PDF A4 có Khung tên TCVN.'
                      : activeEx?.descriptionVi}
                  </p>
                </div>

                {/* Module 1B Descriptive Geo Step-by-Step + Visibility Lab */}
                {activeEx?.kind === 'descriptive-geo' ? (
                  <div className="scroller flex-1 space-y-3 overflow-y-auto p-3.5 text-xs">
                    <div className="flex items-center justify-between">
                      <h3 className="flex items-center gap-1.5 font-bold text-slate-900">
                        <BookOpen className="h-4 w-4 text-blue-700" /> Các bước giải Hình học họa hình
                      </h3>
                      <button
                        type="button"
                        onClick={() => setM1bStep((s) => (s >= activeEx.steps.length ? 0 : s + 1))}
                        className="rounded-md bg-blue-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-blue-800"
                      >
                        {m1bStep >= activeEx.steps.length ? 'Thu gọn' : `Mở bước ${m1bStep + 1}`}
                      </button>
                    </div>
                    <div className="space-y-2">
                      {activeEx.steps.map((st, idx) => {
                        const open = idx < m1bStep;
                        return (
                          <div
                            key={st.id}
                            className={`rounded-lg border p-2.5 ${
                              open ? 'border-blue-300 bg-blue-50/40' : 'border-slate-200 bg-slate-50'
                            }`}
                          >
                            <div className="font-bold text-slate-900">
                              Bước {idx + 1}: {st.title}
                            </div>
                            {open ? (
                              <>
                                <div className="font-mono-tech mt-1 rounded bg-white px-2 py-1 text-[11px] font-semibold text-teal-800">
                                  {st.formula}
                                </div>
                                <p className="mt-1 text-slate-700">{st.explanationVi}</p>
                              </>
                            ) : (
                              <p className="mt-0.5 text-[11px] text-slate-400">Bấm &ldquo;Mở bước&rdquo; sau khi tự suy luận...</p>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {activeEx.visibilityPairs && (
                      <div className="space-y-2 border-t border-slate-200 pt-3">
                        <h4 className="font-bold text-slate-900">Soi điểm chồng nhau (Thấy – Khuất)</h4>
                        {activeEx.visibilityPairs.map((vp) => (
                          <button
                            key={vp.id}
                            type="button"
                            onClick={() => setM1bActivePair(m1bActivePair === vp.id ? null : vp.id)}
                            className={`w-full rounded-lg border p-2.5 text-left transition ${
                              m1bActivePair === vp.id ? 'border-teal-600 bg-teal-50' : 'border-slate-200 bg-white'
                            }`}
                          >
                            <div className="font-bold text-teal-900">{vp.label}</div>
                            {m1bActivePair === vp.id && (
                              <div className="mt-1 text-[11px] text-slate-700">
                                <strong className="text-emerald-800">{vp.winner}</strong> — {vp.explanationVi}
                              </div>
                            )}
                          </button>
                        ))}
                      </div>
                    )}

                    {activeEx.toggleSegments && (
                      <div className="space-y-2 border-t border-slate-200 pt-3">
                        <h4 className="font-bold text-slate-900">Thực hành chọn nét Thấy / Khuất</h4>
                        {activeEx.toggleSegments.map((seg) => {
                          const choice = m1bSegChoices[seg.id];
                          const ok = choice === seg.expected;
                          return (
                            <div key={seg.id} className="rounded-lg border border-slate-200 bg-white p-2.5">
                              <div className="font-semibold text-slate-800">{seg.label}</div>
                              <div className="mt-1.5 flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setM1bSegChoices((p) => ({ ...p, [seg.id]: 'solid' }))}
                                  className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${
                                    choice === 'solid' ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 bg-white'
                                  }`}
                                >
                                  Thấy (Liền đậm)
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setM1bSegChoices((p) => ({ ...p, [seg.id]: 'dashed' }))}
                                  className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${
                                    choice === 'dashed' ? 'border-amber-700 bg-amber-700 text-white' : 'border-slate-300 bg-white'
                                  }`}
                                >
                                  Khuất (Nét đứt)
                                </button>
                              </div>
                              {choice && (
                                <p className={`mt-1 text-[11px] ${ok ? 'text-emerald-700' : 'text-rose-700'}`}>
                                  {ok ? '✓ Đúng! ' : '✗ Chưa đúng: '}
                                  {seg.explanationVi}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : (
                  /* 3D Viewer OR Blind-to-3D Paper Exam Lock */
                  <div className="min-h-0 flex-1 overflow-hidden">
                    {!is3DUnlocked && activeEx ? (
                      <PaperExamLock
                        checkpoints={activeEx.checkpoints}
                        answers={state.checkpointAnswers[activeEx.id] ?? {}}
                        onAnswer={handleCheckpointAnswer}
                        onUnlockByFreeMode={() => setState((p) => ({ ...p, examMode: 'free' }))}
                        hasAttempted2D={currentEntities.length > 0}
                        onUnlockByAttempt={() =>
                          setState((p) => ({
                            ...p,
                            unlocked3D: { ...p.unlocked3D, [activeEx.id]: true },
                          }))
                        }
                      />
                    ) : canRenderMain3D && activeSolid ? (
                      <Viewer3D
                        solid={activeSolid}
                        defaultCutMode={sectionCutMode}
                        controlledCutMode={activeEx?.kind === 'removed-section' && activeEx.isRemovedPair ? 'slice-x' : undefined}
                        controlledCutOffset={activeEx?.kind === 'removed-section' && activeEx.isRemovedPair ? m5CutOffset : undefined}
                        onCutChange={
                          activeEx?.kind === 'removed-section' && activeEx.isRemovedPair
                            ? (_m, off) => setM5CutOffset(off)
                            : undefined
                        }
                        hoveredFeatureId={hoveredFeatureId}
                        onHoverFeature={setHoveredFeatureId}
                      />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center p-6 text-center text-xs text-slate-500">
                        <Layers className="mb-2 h-8 w-8 text-slate-300" />
                        <p className="font-semibold text-slate-700">Bài tập 2D chuyên biệt</p>
                        <p className="mt-1">Quan sát bản vẽ bên trái và phân loại từng kích thước theo 3 màu TCVN.</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Bottom Compact Hint Strip */}
                {activeEx && activeEx.hintsVi.length > 0 && activeEx.kind !== 'descriptive-geo' && (
                  <div className="border-t border-slate-200 bg-slate-50 px-3.5 py-2 text-[11px] text-slate-600">
                    <strong className="text-slate-800">Mẹo thi nhanh: </strong>
                    {activeEx.kind === 'twin-cut' ? activeEx.comparisonNoteVi : activeEx.hintsVi[0]}
                  </div>
                )}
              </aside>
            </div>
          )}
        </main>
      </div>

      {/* Native <dialog> Modals */}
      <AiSettingsModal
        open={aiSettingsOpen}
        onClose={() => setAiSettingsOpen(false)}
        settings={state.aiSettings}
        onSave={(patch) =>
          setState((p) => ({ ...p, aiSettings: { ...p.aiSettings, ...patch } }))
        }
      />

      <AiGeneratorModal
        open={aiGenOpen}
        onClose={() => setAiGenOpen(false)}
        defaultKind={aiGenKind}
        settings={state.aiSettings}
        onSaveExercise={(ex) => {
          setState((p) => ({ ...p, aiExercises: [ex, ...p.aiExercises] }));
          if (ex.moduleId === 'mistakes') {
            setActiveModule('mistakes');
          } else if (ex.moduleId === 'ai-library') {
            setActiveModule('ai-library');
          } else {
            setActiveModule(ex.moduleId);
            setActiveExId(ex.id);
          }
        }}
        onOpenSettings={() => setAiSettingsOpen(true)}
      />

      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        titleBlock={state.titleBlock}
        onUpdateTitleBlock={(patch) =>
          setState((p) => ({ ...p, titleBlock: { ...p.titleBlock, ...patch } }))
        }
        activeTitle={activeEx?.title ?? 'BẢNG VẼ TỰ DO TCVN'}
        getCanvas={() => {
          const dims = boardRef.current?.getBlueprintDimensions() ?? { width: 760, height: 540 };
          return {
            svg: boardRef.current?.getSvgElement() ?? null,
            width: dims.width,
            height: dims.height,
          };
        }}
      />

      <CheatSheetModal open={cheatSheetOpen} onClose={() => setCheatSheetOpen(false)} />
    </div>
  );
}

export default App;
