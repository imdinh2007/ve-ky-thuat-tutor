export type LineStyle = 'solid' | 'dashed' | 'center' | 'construction';

export type ToolType =
  | 'select'
  | 'line'
  | 'circle'
  | 'arc'
  | 'curve'
  | 'wavy'
  | 'hatch'
  | 'dimension'
  | 'stamp';

export type DimensionRole = 'none' | 'block' | 'location' | 'shape';

export type StampKind =
  | 'cut-plane'
  | 'prefix'
  | 'crosshair'
  | 'perp'
  | 'sym'
  | 'label';

export interface Point2D {
  x: number;
  y: number;
}

export interface BaseEntity {
  id: string;
  type: string;
  selected?: boolean;
  /** Optional view quadrant tag for grading */
  view?: BlueprintViewId;
}

export interface LineEntity extends BaseEntity {
  type: 'line';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  style: LineStyle;
}

export interface CircleEntity extends BaseEntity {
  type: 'circle';
  cx: number;
  cy: number;
  r: number;
  style: LineStyle;
}

export interface ArcEntity extends BaseEntity {
  type: 'arc';
  /** 3 points defining circular arc */
  p1: Point2D;
  pMid: Point2D;
  p2: Point2D;
  style: LineStyle;
}

export interface CurveEntity extends BaseEntity {
  type: 'curve';
  points: Point2D[];
  style: LineStyle;
  closed?: boolean;
}

export interface WavyEntity extends BaseEntity {
  type: 'wavy';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface HatchEntity extends BaseEntity {
  type: 'hatch';
  polygon: Point2D[];
  angle: 45 | -45;
  spacing: 'dense' | 'wide';
  zoneId?: string;
  isErrorWarning?: boolean;
}

export interface DimensionEntity extends BaseEntity {
  type: 'dimension';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  offset: number;
  text: string;
  prefix?: '' | 'Ø' | 'R' | 'Cầu R' | '°' | '45°';
  role: DimensionRole;
  isDiameter?: boolean;
}

export interface StampEntity extends BaseEntity {
  type: 'stamp';
  kind: StampKind;
  x: number;
  y: number;
  text: string;
  rotation: number; // degrees
  size?: number;
}

export type DraftEntity =
  | LineEntity
  | CircleEntity
  | ArcEntity
  | CurveEntity
  | WavyEntity
  | HatchEntity
  | DimensionEntity
  | StampEntity;

export type BlueprintViewId = 'P1' | 'P2' | 'P3' | 'sectionA' | 'sectionB' | 'custom';

export interface BlueprintSegment {
  id?: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  style: LineStyle;
  featureId?: string;
  /** True if segment is on the ground-truth solution layer rather than given */
  isSolution?: boolean;
  /** True if interactive visibility toggle segment (Module 1B) */
  toggleable?: boolean;
  expectedStyle?: 'solid' | 'dashed';
}

export interface BlueprintCircle {
  id?: string;
  cx: number;
  cy: number;
  r: number;
  style: LineStyle;
  featureId?: string;
}

export interface BlueprintPath {
  id?: string;
  d: string;
  style: LineStyle;
  featureId?: string;
  fill?: string;
}

export interface BlueprintHatchZone {
  id: string;
  view: BlueprintViewId;
  polygon: Point2D[];
  /** True = solid cut material (SHOULD hatch); False = hollow/hole/unsectioned (MUST NOT hatch) */
  shouldHatch: boolean;
  label?: string;
  errorMessage?: string;
  angle?: 45 | -45;
  spacing?: 'dense' | 'wide';
}

export interface BlueprintDimension {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  offset: number;
  label: string;
  role: Exclude<DimensionRole, 'none'>;
  explanationVi: string;
  isDiameter?: boolean;
  isRadius?: boolean;
  centerX?: number;
  centerY?: number;
}

export interface BlueprintText {
  x: number;
  y: number;
  text: string;
  size?: number;
  weight?: 'normal' | 'medium' | 'semibold' | 'bold';
  color?: string;
  align?: 'start' | 'middle' | 'end';
  mono?: boolean;
}

export interface ViewFrame {
  id: BlueprintViewId;
  label: string;
  /** Origin (top-left) in SVG world coordinates */
  x: number;
  y: number;
  width: number;
  height: number;
  /** Optional feature-aligned grid lines relative to frame origin */
  gridX?: number[];
  gridY?: number[];
  /** Show subtle target drawing hint */
  isTarget?: boolean;
  /** Show dotted construction grid */
  showDottedGrid?: boolean;
}

export interface BlueprintSpec {
  width: number;
  height: number;
  /** Coordinate origin of 1st-angle projection cross axes (if applicable) */
  axesOrigin?: Point2D;
  /** Whether to draw the 45° miter line in bottom-right quadrant */
  showMiterLine?: boolean;
  /** Length of axis arms from axesOrigin */
  axisExtent?: number;
  /** Unit scale (px per mm) used for snap grid & display */
  pxPerUnit?: number;
  /** Which views are rendered as given inputs */
  views: ViewFrame[];
  givenSegments: BlueprintSegment[];
  givenCircles?: BlueprintCircle[];
  givenPaths?: BlueprintPath[];
  givenTexts?: BlueprintText[];
  /** Ground-truth solution for Ghost Overlay and Auto-Grading */
  solutionSegments: BlueprintSegment[];
  solutionCircles?: BlueprintCircle[];
  solutionPaths?: BlueprintPath[];
  /** Target view for grading */
  targetView?: BlueprintViewId;
  /** Semantic hatch zones for 1-click hatch & TCVN hole detection */
  hatchZones?: BlueprintHatchZone[];
  /** Optional key intersection points that curved/line tasks check */
  keyPoints?: { id: string; x: number; y: number; label: string }[];
  /** Optional interactive dimensions (Module 6) */
  dimensions?: BlueprintDimension[];
}

export interface GradeResult {
  score: number; // 0..100
  passed: boolean;
  summaryVi: string;
  mode: 'exact-segments' | 'topological-rules';
  correctSegments?: BlueprintSegment[];
  missingSegments?: BlueprintSegment[];
  extraSegments?: BlueprintSegment[];
  wrongStyleSegments?: (BlueprintSegment & { userStyle: LineStyle; expectedStyle: LineStyle })[];
  checks?: {
    id: string;
    label: string;
    passed: boolean;
    detail?: string;
  }[];
  /** Optional suggested hatch fills when showing answer */
  errorZoneIds?: string[];
}

export interface ImageUnderlay {
  dataUrl: string;
  opacity: number;
  scale: number;
  x: number;
  y: number;
  name?: string;
}
