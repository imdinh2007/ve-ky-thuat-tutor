import type { BlueprintSpec, DraftEntity, ImageUnderlay } from './drafting';
import type { CutMode, SolidSpec } from './solid';

export type ModuleId =
  | 'm1'
  | 'm2'
  | 'm3'
  | 'm4'
  | 'm5'
  | 'm6'
  | 'free'
  | 'mistakes'
  | 'coach'
  | 'ai-library';

export type DifficultyLevel = 'basic' | 'medium' | 'exam';

export type AiExerciseKind = 'bt05' | 'section' | 'mistake' | 'checkpoint';

export type AiProvider = 'opencode-go' | 'gemini';

export interface StrategyCheckpoint {
  id: string;
  conceptTag: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanationVi: string;
}

export interface BaseExercise {
  id: string;
  moduleId: ModuleId;
  code: string;
  title: string;
  subtitle: string;
  difficulty: DifficultyLevel;
  sourceLabel: string;
  descriptionVi: string;
  checkpoints: StrategyCheckpoint[];
  hintsVi: string[];
  isAiGenerated?: boolean;
  createdAt?: number;
}

export interface MultiSolidSolution {
  id: string;
  label: string;
  shortDesc: string;
  solid: SolidSpec;
  blueprint: BlueprintSpec;
}

export interface MultiSolidExercise extends BaseExercise {
  kind: 'multi-solid';
  frontBlueprint: BlueprintSpec;
  solutions: MultiSolidSolution[];
}

export interface DescriptiveGeoStep {
  id: string;
  title: string;
  formula: string;
  explanationVi: string;
  highlightIds?: string[];
  revealStepIndex: number;
}

export interface DescriptiveGeoExercise extends BaseExercise {
  kind: 'descriptive-geo';
  blueprint: BlueprintSpec;
  steps: DescriptiveGeoStep[];
  visibilityPairs?: {
    id: string;
    label: string;
    pointX: number;
    viewA: 'P1' | 'P2';
    yA: number;
    yB: number;
    winner: string;
    explanationVi: string;
  }[];
  toggleSegments?: {
    id: string;
    label: string;
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    expected: 'solid' | 'dashed';
    explanationVi: string;
  }[];
}

export interface TwinCutExercise extends BaseExercise {
  kind: 'twin-cut';
  leftLabel: string;
  leftTag: string;
  leftSolid: SolidSpec;
  leftBlueprint: BlueprintSpec;
  rightLabel: string;
  rightTag: string;
  rightSolid: SolidSpec;
  rightBlueprint: BlueprintSpec;
  comparisonNoteVi: string;
  /** Optional single-solid focus mode (e.g. class-board triangular prism) */
  isSingle?: boolean;
}

export interface GridThirdViewExercise extends BaseExercise {
  kind: 'grid-3rd-view';
  targetView: 'P2' | 'P3';
  solid: SolidSpec;
  /** Optional pre-built or auto-projected blueprint */
  blueprint?: BlueprintSpec;
  gridCols: number;
  gridRows: number;
  /** Unit scale px per mm */
  pxPerUnit?: number;
  /** Grid omitted challenge (BT-05 #6) */
  noGridDefault?: boolean;
}

export interface SectionExercise extends BaseExercise {
  kind: 'section';
  solid: SolidSpec;
  /** Full section P1 blueprint */
  fullSectionBlueprint: BlueprintSpec;
  /** Half section P3 blueprint */
  halfSectionBlueprint: BlueprintSpec;
  defaultCutMode: CutMode;
  tcvnNotesVi: string[];
}

export interface RemovedSectionExercise extends BaseExercise {
  kind: 'removed-section';
  solid: SolidSpec;
  blueprint: BlueprintSpec;
  /** True for removed sections A-A / B-B (Bài 2), false for local wavy section */
  isRemovedPair: boolean;
  /** Blueprint comparison when user toggles Mặt cắt vs Hình cắt */
  cutOnlyNoteVi?: string;
  fullViewNoteVi?: string;
}

export interface DimensioningExercise extends BaseExercise {
  kind: 'dimensioning';
  solid?: SolidSpec;
  blueprint: BlueprintSpec;
  locationTaskNoteVi: string;
}

export interface TangencyStep {
  step: number;
  title: string;
  detailVi: string;
  /** IDs of construction/result SVG elements to highlight or reveal up to this step */
  highlightGroup: string;
}

export interface TangencyExercise extends BaseExercise {
  kind: 'tangency';
  tangencyType: 'hook' | 'fan';
  steps: TangencyStep[];
  blueprint?: BlueprintSpec;
}

export interface MistakeHotspot {
  id: string;
  x: number;
  y: number;
  radius: number;
  title: string;
  ruleRef: string;
  explanationVi: string;
  fixVi: string;
}

export interface MistakeExercise extends BaseExercise {
  kind: 'mistake';
  category: string;
  svgWidth: number;
  svgHeight: number;
  /** Raw safe SVG markup rendered only from curated templates OR structured primitives */
  sceneKey?: string;
  /** Structured flawed vs fixed SVG primitives (used for AI-generated mistake drills) */
  flawedSpec?: {
    segments: { x1: number; y1: number; x2: number; y2: number; style: 'solid' | 'dashed' | 'center' | 'construction'; color?: string }[];
    circles?: { cx: number; cy: number; r: number; style: 'solid' | 'dashed' | 'center'; color?: string }[];
    hatches?: { points: [number, number][]; angle: 45 | -45; color?: string }[];
    texts?: { x: number; y: number; text: string; size?: number; color?: string }[];
  };
  fixedSpec?: {
    segments: { x1: number; y1: number; x2: number; y2: number; style: 'solid' | 'dashed' | 'center' | 'construction'; color?: string }[];
    circles?: { cx: number; cy: number; r: number; style: 'solid' | 'dashed' | 'center'; color?: string }[];
    hatches?: { points: [number, number][]; angle: 45 | -45; color?: string }[];
    texts?: { x: number; y: number; text: string; size?: number; color?: string }[];
  };
  hotspots: MistakeHotspot[];
}

export interface CheckpointPackExercise extends BaseExercise {
  kind: 'checkpoint-pack';
  topicSummaryVi: string;
  solid?: SolidSpec;
}

export type Exercise =
  | MultiSolidExercise
  | DescriptiveGeoExercise
  | TwinCutExercise
  | GridThirdViewExercise
  | SectionExercise
  | RemovedSectionExercise
  | DimensioningExercise
  | TangencyExercise
  | MistakeExercise
  | CheckpointPackExercise;

export interface StrategyCard {
  id: string;
  title: string;
  createdAt: number;
  imageName?: string;
  imageDataUrl?: string;
  step1Structure: string;
  step2Projection: string;
  step3SectionChoice: string;
  step4DangerPoints: string;
  step5Checklist: string[];
  recommendedModule?: ModuleId;
}

export interface OpenCodeGoModel {
  id: string;
  name: string;
  supportsVision: boolean;
  family?: string;
}

export interface OpenCodeGoUsage {
  rolling?: { status: string; percent: number; resetsAt?: string };
  weekly?: { status: string; percent: number; resetsAt?: string };
  monthly?: { status: string; percent: number; resetsAt?: string };
}

export interface AiSettings {
  opencodeGoApiKey: string;
  opencodeGoModel: string;
  opencodeGoSessionId: string;
  opencodeGoUseProxy: boolean;
  opencodeGoBaseUrl: string;
  geminiApiKey: string;
  geminiModel: string;
  generatorProvider: AiProvider;
  coachProvider: AiProvider;
}

export interface TitleBlockInfo {
  studentName: string;
  reviewerName: string;
  schoolName: string;
  className: string;
  studentNumber: string;
  drawingTitle: string;
  scale: string;
  exerciseCode: string;
}

export interface PersistedState {
  version: number;
  examMode: 'strict' | 'free';
  sketches: Record<string, DraftEntity[]>;
  underlays: Record<string, ImageUnderlay>;
  checkpointPassed: Record<string, boolean>;
  checkpointAnswers: Record<string, Record<string, number>>;
  unlocked3D: Record<string, boolean>;
  gridScores: Record<string, number>;
  mistakeStats: Record<string, { foundIds: string[]; wrongClicks: number; solved: boolean }>;
  aiExercises: Exercise[];
  strategyCards: StrategyCard[];
  aiSettings: AiSettings;
  titleBlock: TitleBlockInfo;
}
