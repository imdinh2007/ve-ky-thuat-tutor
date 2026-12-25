import type { AiSettings, Exercise, PersistedState, StrategyCard, TitleBlockInfo } from '../types/exercise';
import type { DraftEntity, ImageUnderlay } from '../types/drafting';

const STORAGE_KEY = 'vkt_tutor_v1';

function generateSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `vkt-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export const DEFAULT_AI_SETTINGS: AiSettings = {
  opencodeGoApiKey: '',
  opencodeGoModel: 'kimi-k3',
  opencodeGoSessionId: generateSessionId(),
  opencodeGoUseProxy: true,
  opencodeGoBaseUrl: 'https://opencode.ai/inference/go',
  geminiApiKey: '',
  geminiModel: 'gemini-2.5-flash',
  generatorProvider: 'opencode-go',
  coachProvider: 'gemini',
};

export const DEFAULT_TITLE_BLOCK: TitleBlockInfo = {
  studentName: '',
  reviewerName: 'GV. Hình họa – VKT',
  schoolName: 'UEH',
  className: '',
  studentNumber: '',
  drawingTitle: 'BÀI TẬP VẼ KỸ THUẬT',
  scale: '1:1',
  exerciseCode: 'BT-05',
};

export function createInitialState(): PersistedState {
  return {
    version: 1,
    examMode: 'strict',
    sketches: {},
    underlays: {},
    checkpointPassed: {},
    checkpointAnswers: {},
    unlocked3D: {},
    gridScores: {},
    mistakeStats: {},
    aiExercises: [],
    strategyCards: [],
    aiSettings: { ...DEFAULT_AI_SETTINGS },
    titleBlock: { ...DEFAULT_TITLE_BLOCK },
  };
}

export function loadState(): PersistedState {
  if (typeof window === 'undefined') return createInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const initial = createInitialState();
    return {
      ...initial,
      ...parsed,
      aiSettings: {
        ...initial.aiSettings,
        ...(parsed.aiSettings ?? {}),
        opencodeGoSessionId:
          parsed.aiSettings?.opencodeGoSessionId || initial.aiSettings.opencodeGoSessionId,
      },
      titleBlock: {
        ...initial.titleBlock,
        ...(parsed.titleBlock ?? {}),
      },
      sketches: parsed.sketches ?? {},
      underlays: parsed.underlays ?? {},
      checkpointPassed: parsed.checkpointPassed ?? {},
      checkpointAnswers: parsed.checkpointAnswers ?? {},
      unlocked3D: parsed.unlocked3D ?? {},
      gridScores: parsed.gridScores ?? {},
      mistakeStats: parsed.mistakeStats ?? {},
      aiExercises: Array.isArray(parsed.aiExercises) ? parsed.aiExercises : [],
      strategyCards: Array.isArray(parsed.strategyCards) ? parsed.strategyCards : [],
    };
  } catch {
    return createInitialState();
  }
}

export function saveState(state: PersistedState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    // Handle quota exceeded gracefully (e.g. large pasted underlay images)
    if (err instanceof DOMException && err.name === 'QuotaExceededError') {
      try {
        const trimmed: PersistedState = {
          ...state,
          underlays: {},
        };
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
      } catch {
        // Ignore silent failure
      }
    }
  }
}

export function exportAiPackJson(exercises: Exercise[]): string {
  return JSON.stringify(
    {
      format: 'vkt-tutor-ai-pack',
      version: 1,
      exportedAt: new Date().toISOString(),
      exercises,
    },
    null,
    2,
  );
}

export function parseAiPackJson(raw: string): Exercise[] {
  const data = JSON.parse(raw) as unknown;
  if (Array.isArray(data)) {
    return data.filter(isValidImportedExercise);
  }
  if (
    data &&
    typeof data === 'object' &&
    'exercises' in data &&
    Array.isArray((data as { exercises: unknown[] }).exercises)
  ) {
    return (data as { exercises: unknown[] }).exercises.filter(isValidImportedExercise);
  }
  throw new Error('Định dạng JSON không hợp lệ. Cần tệp xuất từ Kho Bài Tập AI.');
}

function isValidImportedExercise(item: unknown): item is Exercise {
  if (!item || typeof item !== 'object') return false;
  const obj = item as Record<string, unknown>;
  return (
    typeof obj.id === 'string' &&
    typeof obj.title === 'string' &&
    typeof obj.moduleId === 'string' &&
    typeof obj.kind === 'string'
  );
}

export type StateUpdater = {
  setExamMode: (mode: 'strict' | 'free') => void;
  setSketch: (exerciseId: string, entities: DraftEntity[]) => void;
  setUnderlay: (exerciseId: string, underlay: ImageUnderlay | null) => void;
  recordCheckpointAnswer: (exerciseId: string, checkpointId: string, optionIdx: number, passedAll: boolean) => void;
  unlock3D: (exerciseId: string) => void;
  recordGridScore: (exerciseId: string, score: number) => void;
  recordMistakeStat: (exerciseId: string, stat: { foundIds: string[]; wrongClicks: number; solved: boolean }) => void;
  addAiExercise: (exercise: Exercise) => void;
  deleteAiExercise: (exerciseId: string) => void;
  importAiExercises: (exercises: Exercise[]) => number;
  addStrategyCard: (card: StrategyCard) => void;
  deleteStrategyCard: (cardId: string) => void;
  updateAiSettings: (patch: Partial<AiSettings>) => void;
  updateTitleBlock: (patch: Partial<TitleBlockInfo>) => void;
  resetAllProgress: () => void;
};
