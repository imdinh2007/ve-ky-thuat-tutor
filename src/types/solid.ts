export type Axis = 'x' | 'y' | 'z';

export type Vec3 = [number, number, number];
export type Vec2 = [number, number];

export type PrimitiveKind =
  | 'box'
  | 'cylinder'
  | 'cone'
  | 'prism'
  | 'wedge'
  | 'extrude'
  | 'archTunnel'
  | 'rotatedSquarePrism'
  | 'coneDrill';

export interface BoxParams {
  kind: 'box';
  width: number;  // X
  height: number; // Y
  depth: number;  // Z
}

export interface CylinderParams {
  kind: 'cylinder';
  radiusTop: number;
  radiusBottom: number;
  height: number; // along Y before rotation
  radialSegments?: number;
}

export interface ConeParams {
  kind: 'cone';
  radius: number;
  height: number;
  radialSegments?: number;
}

export interface PrismParams {
  kind: 'prism';
  sides: number; // 3, 4, 6, ...
  radius: number;
  height: number;
}

export interface WedgeParams {
  kind: 'wedge';
  /** 2D polygon in (u, v) plane extruded along depth */
  points: Vec2[];
  depth: number;
  axis?: Axis; // extrusion axis, default 'z'
}

export interface ExtrudeParams {
  kind: 'extrude';
  /** Outer contour in (u, v) plane centered around origin or absolute */
  points: Vec2[];
  holes?: Vec2[][];
  depth: number;
  axis?: Axis; // extrusion axis: 'z' (XY profile), 'x' (ZY profile), 'y' (XZ profile)
  center?: boolean;
}

export interface ArchTunnelParams {
  kind: 'archTunnel';
  radius: number;
  baseHeight: number; // vertical leg height from bottom of tunnel up to semicircle center
  length: number;     // along extrusion axis (usually Z)
  axis?: Axis;        // default 'z'
}

export interface RotatedSquarePrismParams {
  kind: 'rotatedSquarePrism';
  /** Distance from center to vertex (half-diagonal) */
  diagonalHalf: number;
  height: number;
}

export interface ConeDrillParams {
  kind: 'coneDrill';
  radius: number;
  cylLength: number;
  tipAngleDeg?: number; // standard drill 118-120 deg
  axis?: Axis;
}

export type SolidPrimitive =
  | BoxParams
  | CylinderParams
  | ConeParams
  | PrismParams
  | WedgeParams
  | ExtrudeParams
  | ArchTunnelParams
  | RotatedSquarePrismParams
  | ConeDrillParams;

export interface SolidOp {
  id: string;
  op: 'add' | 'subtract' | 'intersect';
  primitive: SolidPrimitive;
  position?: Vec3;
  rotation?: Vec3; // radians [rx, ry, rz]
  featureId?: string;
  featureLabel?: string;
  featureRole?: 'base' | 'boss' | 'hole' | 'slot' | 'arch' | 'slope' | 'cut';
}

export type CutMode =
  | 'none'
  | 'full-front'
  | 'half-quarter'
  | 'slice-x'
  | 'slice-z'
  | 'local-wavy'
  | 'custom';

export interface SolidFeatureMeta {
  id: string;
  label: string;
  description?: string;
  role: 'base' | 'boss' | 'hole' | 'slot' | 'arch' | 'slope' | 'cut';
  color?: string;
}

export interface SolidSpec {
  id: string;
  name: string;
  /** Overall bounding size [W (X), H (Y), D (Z)] */
  bounds: Vec3;
  operations: SolidOp[];
  features?: SolidFeatureMeta[];
  defaultCutMode?: CutMode;
  defaultCutOffset?: number; // normalized -1..1
  /** Optional A-A and B-B slice plane positions in world X coordinates */
  slicePlanes?: {
    label: string;
    axis: 'x' | 'z';
    position: number;
    description?: string;
  }[];
  /** Local wavy cutout box bounds if applicable */
  localCutBox?: {
    center: Vec3;
    size: Vec3;
  };
}
