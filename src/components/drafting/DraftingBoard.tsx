import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import type {
  BlueprintDimension,
  BlueprintSpec,
  DraftEntity,
  GradeResult,
  HatchEntity,
  ImageUnderlay,
  LineEntity,
  LineStyle,
  Point2D,
  ToolType,
} from '../../types/drafting';
import type { DimensionRole } from '../../types/drafting';
import { detectClosedRegion, findSemanticHatchZone } from '../../engine/faceDetection';
import { DraftingToolbar, type StampPreset } from './DraftingToolbar';
import {
  buildArcSvgPath,
  buildSmoothSplinePath,
  buildWavyLinePath,
  computeSnap,
  type SnapResult,
} from './snapEngine';

export interface DraftingBoardHandle {
  getSvgElement: () => SVGSVGElement | null;
  getBlueprintDimensions: () => { width: number; height: number };
}

export interface DraftingBoardProps {
  id?: string;
  blueprint?: BlueprintSpec;
  entities: DraftEntity[];
  onChangeEntities: (next: DraftEntity[], recordHistory?: boolean) => void;
  gradeResult?: GradeResult | null;
  onCheckDrawing?: () => void;
  allowGhost?: boolean;
  initialGhostOpacity?: number;
  underlay?: ImageUnderlay | null;
  onChangeUnderlay?: (next: ImageUnderlay | null) => void;
  hoveredFeatureId?: string | null;
  onHoverFeature?: (featureId: string | null) => void;
  onHatchWarning?: (msg: string | null) => void;
  /** Optional interactive dimensions callback (Module 6 classifier) */
  interactiveDimensions?: BlueprintDimension[];
  dimensionClassifications?: Record<string, Exclude<DimensionRole, 'none'>>;
  onClickDimension?: (dim: BlueprintDimension) => void;
  /** Optional override to show solution segments permanently */
  forceShowSolution?: boolean;
  emptyPlaceholderText?: string;
  className?: string;
}

const MAX_HISTORY = 60;

function makeId(prefix = 'ent'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function getStrokeProps(style: LineStyle, highlighted = false) {
  if (highlighted) {
    return {
      stroke: '#1d4ed8',
      strokeWidth: 3.2,
      strokeDasharray: style === 'dashed' ? '7 4' : style === 'center' ? '12 4 2 4' : undefined,
      strokeLinecap: 'round' as const,
    };
  }
  switch (style) {
    case 'solid':
      return { stroke: '#0f172a', strokeWidth: 2.2, strokeDasharray: undefined, strokeLinecap: 'round' as const };
    case 'dashed':
      return { stroke: '#b45309', strokeWidth: 1.45, strokeDasharray: '6 4', strokeLinecap: 'round' as const };
    case 'center':
      return { stroke: '#334155', strokeWidth: 1.0, strokeDasharray: '14 4 2 4', strokeLinecap: 'round' as const };
    case 'construction':
      return { stroke: '#0f766e', strokeWidth: 1.0, strokeDasharray: '3 3', strokeLinecap: 'round' as const };
  }
}

function getDimColor(role: DimensionRole): string {
  switch (role) {
    case 'block':
      return '#1d4ed8';
    case 'location':
      return '#0f766e';
    case 'shape':
      return '#b45309';
    default:
      return '#0f172a';
  }
}

function distancePointToSeg(p: Point2D, x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  if (len2 < 1e-6) return Math.hypot(p.x - x1, p.y - y1);
  const t = Math.max(0, Math.min(1, ((p.x - x1) * dx + (p.y - y1) * dy) / len2));
  return Math.hypot(p.x - (x1 + t * dx), p.y - (y1 + t * dy));
}

function computeDimGeometry(x1: number, y1: number, x2: number, y2: number, offset: number) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  const ux = len > 0.1 ? dx / len : 1;
  const uy = len > 0.1 ? dy / len : 0;
  const nx = -uy;
  const ny = ux;
  const ax = x1 + nx * offset;
  const ay = y1 + ny * offset;
  const bx = x2 + nx * offset;
  const by = y2 + ny * offset;
  const extSign = offset >= 0 ? 1 : -1;
  return {
    ax,
    ay,
    bx,
    by,
    ux,
    uy,
    nx,
    ny,
    ext1x: ax + nx * extSign * 5,
    ext1y: ay + ny * extSign * 5,
    ext2x: bx + nx * extSign * 5,
    ext2y: by + ny * extSign * 5,
    midX: (ax + bx) / 2,
    midY: (ay + by) / 2,
    len,
    angleDeg: (Math.atan2(uy, ux) * 180) / Math.PI,
  };
}

export const DraftingBoard = forwardRef<DraftingBoardHandle, DraftingBoardProps>(function DraftingBoard(
  {
    blueprint,
    entities,
    onChangeEntities,
    gradeResult,
    onCheckDrawing,
    allowGhost = true,
    initialGhostOpacity = 0,
    underlay,
    onChangeUnderlay,
    hoveredFeatureId,
    onHoverFeature,
    onHatchWarning,
    interactiveDimensions,
    dimensionClassifications,
    onClickDimension,
    forceShowSolution = false,
    className = '',
  },
  ref,
) {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const worldW = blueprint?.width ?? 760;
  const worldH = blueprint?.height ?? 560;

  useImperativeHandle(ref, () => ({
    getSvgElement: () => svgRef.current,
    getBlueprintDimensions: () => ({ width: worldW, height: worldH }),
  }));

  // Tool state
  const [activeTool, setActiveTool] = useState<ToolType>('line');
  const [lineStyle, setLineStyle] = useState<LineStyle>('solid');
  const [circleMode, setCircleMode] = useState<'circle' | 'arc'>('circle');
  const [hatchMode, setHatchMode] = useState<'auto' | 'polygon'>('auto');
  const [hatchAngle, setHatchAngle] = useState<45 | -45>(45);
  const [hatchSpacing, setHatchSpacing] = useState<'dense' | 'wide'>('dense');
  const [dimRole, setDimRole] = useState<DimensionRole>('none');
  const [dimPrefix, setDimPrefix] = useState<'' | 'Ø' | 'R' | 'Cầu R' | '°' | '45°'>('');
  const [selectedStamp, setSelectedStamp] = useState<StampPreset>({
    kind: 'cut-plane',
    text: 'A',
    label: 'A–A',
    rotation: 0,
  });

  // Helper & Viewport state
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [rayHelperEnabled, setRayHelperEnabled] = useState(true);
  const [ghostOpacity, setGhostOpacity] = useState(initialGhostOpacity);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<Point2D>({ x: 0, y: 0 });
  const [spaceDown, setSpaceDown] = useState(false);

  // Interaction state
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [cursorWorld, setCursorWorld] = useState<Point2D | null>(null);
  const [snapInfo, setSnapInfo] = useState<SnapResult>({ point: { x: 0, y: 0 }, kind: 'none', label: '' });
  const [dragStart, setDragStart] = useState<Point2D | null>(null);
  const [polyPoints, setPolyPoints] = useState<Point2D[]>([]);
  const [arcPoints, setArcPoints] = useState<Point2D[]>([]);
  const [dimDraft, setDimDraft] = useState<{ p1: Point2D; p2?: Point2D } | null>(null);
  const [panDrag, setPanDrag] = useState<{ startClient: Point2D; startPan: Point2D } | null>(null);
  const [moveDrag, setMoveDrag] = useState<{
    id: string;
    handle: 'body' | 'p1' | 'p2' | 'ctrl';
    ctrlIdx?: number;
    startPt: Point2D;
    orig: DraftEntity;
  } | null>(null);
  const [inlineBanner, setInlineBanner] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState('');

  // Undo/Redo stacks per current board mount
  const [undoStack, setUndoStack] = useState<DraftEntity[][]>([]);
  const [redoStack, setRedoStack] = useState<DraftEntity[][]>([]);

  const pushWithHistory = useCallback(
    (next: DraftEntity[]) => {
      setUndoStack((prev) => [...prev.slice(-MAX_HISTORY + 1), entities]);
      setRedoStack([]);
      onChangeEntities(next, true);
    },
    [entities, onChangeEntities],
  );

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setRedoStack((r) => [...r, entities]);
    onChangeEntities(prev, false);
    setSelectedId(null);
    setStatusMessage('Đã hoàn tác thao tác.');
  }, [undoStack, entities, onChangeEntities]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((u) => [...u, entities]);
    onChangeEntities(next, false);
    setSelectedId(null);
    setStatusMessage('Đã làm lại thao tác.');
  }, [redoStack, entities, onChangeEntities]);

  const handleDeleteSelected = useCallback(() => {
    if (!selectedId) return;
    const next = entities.filter((e) => e.id !== selectedId);
    pushWithHistory(next);
    setSelectedId(null);
    setStatusMessage('Đã xóa đối tượng đã chọn.');
  }, [selectedId, entities, pushWithHistory]);

  const handleClearAll = useCallback(() => {
    if (entities.length === 0) return;
    pushWithHistory([]);
    setSelectedId(null);
    setPolyPoints([]);
    setArcPoints([]);
    setDimDraft(null);
    setInlineBanner(null);
    onHatchWarning?.(null);
    setStatusMessage('Đã xóa sạch bài vẽ.');
  }, [entities.length, pushWithHistory, onHatchWarning]);

  const handleFitView = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width < 20 || rect.height < 20) return;
    const zx = (rect.width - 24) / worldW;
    const zy = (rect.height - 24) / worldH;
    const fitZoom = Math.max(0.4, Math.min(2.2, Number(Math.min(zx, zy).toFixed(2))));
    setZoom(fitZoom);
    setPan({
      x: (rect.width - worldW * fitZoom) / 2,
      y: (rect.height - worldH * fitZoom) / 2,
    });
  }, [worldW, worldH]);

  // Fit on blueprint dimension change
  useEffect(() => {
    const t = window.setTimeout(handleFitView, 30);
    return () => window.clearTimeout(t);
  }, [worldW, worldH, handleFitView]);

  // Reset ghost opacity when exercise switches
  useEffect(() => {
    setGhostOpacity(initialGhostOpacity);
    setUndoStack([]);
    setRedoStack([]);
    setSelectedId(null);
    setPolyPoints([]);
    setArcPoints([]);
    setDimDraft(null);
    setDragStart(null);
    setInlineBanner(null);
  }, [blueprint?.width, blueprint?.height, blueprint?.targetView, initialGhostOpacity]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);
      if (inInput) return;

      if (e.code === 'Space') {
        setSpaceDown(true);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) {
        e.preventDefault();
        handleRedo();
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        e.preventDefault();
        handleDeleteSelected();
        return;
      }
      if (e.key === 'Enter') {
        if (activeTool === 'curve' && polyPoints.length >= 2) {
          pushWithHistory([
            ...entities,
            { id: makeId('curve'), type: 'curve', points: polyPoints, style: lineStyle },
          ]);
          setPolyPoints([]);
          setInlineBanner(null);
          return;
        }
        if (activeTool === 'hatch' && hatchMode === 'polygon' && polyPoints.length >= 3) {
          pushWithHistory([
            ...entities,
            {
              id: makeId('hatch'),
              type: 'hatch',
              polygon: polyPoints,
              angle: hatchAngle,
              spacing: hatchSpacing,
            },
          ]);
          setPolyPoints([]);
          return;
        }
      }
      if (e.key === 'Escape') {
        setPolyPoints([]);
        setArcPoints([]);
        setDimDraft(null);
        setDragStart(null);
        setSelectedId(null);
        return;
      }

      const k = e.key.toLowerCase();
      const map: Record<string, ToolType> = {
        v: 'select',
        l: 'line',
        c: circleMode,
        s: 'curve',
        w: 'wavy',
        h: 'hatch',
        d: 'dimension',
        k: 'stamp',
      };
      if (map[k] && !e.ctrlKey && !e.metaKey) {
        setActiveTool(map[k]);
        setPolyPoints([]);
        setArcPoints([]);
        setDimDraft(null);
        setDragStart(null);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpaceDown(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    activeTool,
    circleMode,
    entities,
    handleDeleteSelected,
    handleRedo,
    handleUndo,
    hatchAngle,
    hatchMode,
    hatchSpacing,
    lineStyle,
    polyPoints,
    pushWithHistory,
    selectedId,
  ]);

  const clientToWorld = useCallback(
    (clientX: number, clientY: number): Point2D => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return { x: 0, y: 0 };
      return {
        x: (clientX - rect.left - pan.x) / zoom,
        y: (clientY - rect.top - pan.y) / zoom,
      };
    },
    [pan, zoom],
  );

  // Sync line style switcher to currently selected entity
  const handleLineStyleChange = (style: LineStyle) => {
    setLineStyle(style);
    if (selectedId) {
      const next = entities.map((e) => {
        if (e.id !== selectedId) return e;
        if (e.type === 'line' || e.type === 'circle' || e.type === 'arc' || e.type === 'curve') {
          return { ...e, style };
        }
        return e;
      });
      pushWithHistory(next);
    }
  };

  const applyHatchAtPoint = (pt: Point2D) => {
    // 1. Check semantic blueprint hatch zones first (teaches TCVN rule on holes!)
    const sem = findSemanticHatchZone(pt, blueprint?.hatchZones);
    if (sem) {
      if (!sem.shouldHatch) {
        const msg =
          sem.errorMessage ??
          `Lưu ý TCVN: "${sem.label ?? 'Vùng rỗng'}" là lỗ rỗng / phần không bị cắt — không được gạch mặt cắt!`;
        setInlineBanner(msg);
        onHatchWarning?.(msg);
      } else {
        setInlineBanner(null);
        onHatchWarning?.(null);
      }
      const existing = entities.find((e) => e.type === 'hatch' && e.zoneId === sem.id);
      if (existing) {
        // Toggle off / rotate angle
        pushWithHistory(entities.filter((e) => e.id !== existing.id));
        return;
      }
      const h: HatchEntity = {
        id: makeId('hatch'),
        type: 'hatch',
        polygon: sem.polygon,
        angle: hatchAngle,
        spacing: hatchSpacing,
        zoneId: sem.id,
        isErrorWarning: !sem.shouldHatch,
      };
      pushWithHistory([...entities, h]);
      return;
    }

    // 2. Planar straight-line graph face detection across blueprint + user lines
    const allSegs = [
      ...(blueprint?.givenSegments ?? []).map((s) => ({ x1: s.x1, y1: s.y1, x2: s.x2, y2: s.y2 })),
      ...entities
        .filter((e): e is LineEntity => e.type === 'line')
        .map((l) => ({ x1: l.x1, y1: l.y1, x2: l.x2, y2: l.y2 })),
    ];
    const poly = detectClosedRegion(pt, allSegs);
    if (poly) {
      const h: HatchEntity = {
        id: makeId('hatch'),
        type: 'hatch',
        polygon: poly,
        angle: hatchAngle,
        spacing: hatchSpacing,
      };
      pushWithHistory([...entities, h]);
      setInlineBanner(null);
      onHatchWarning?.(null);
    } else {
      setInlineBanner('Chưa tìm thấy vùng kín tại vị trí này. Hãy khép kín đường biên hoặc chuyển sang "Vẽ đa giác".');
    }
  };

  const findEntityAt = (pt: Point2D): DraftEntity | null => {
    for (let i = entities.length - 1; i >= 0; i--) {
      const e = entities[i];
      if (e.type === 'stamp' && Math.hypot(pt.x - e.x, pt.y - e.y) <= 22) return e;
      if (e.type === 'line' && distancePointToSeg(pt, e.x1, e.y1, e.x2, e.y2) <= 9) return e;
      if (e.type === 'wavy' && distancePointToSeg(pt, e.x1, e.y1, e.x2, e.y2) <= 10) return e;
      if (e.type === 'circle' && Math.abs(Math.hypot(pt.x - e.cx, pt.y - e.cy) - e.r) <= 9) return e;
      if (e.type === 'dimension') {
        const dg = computeDimGeometry(e.x1, e.y1, e.x2, e.y2, e.offset);
        if (distancePointToSeg(pt, dg.ax, dg.ay, dg.bx, dg.by) <= 12) return e;
      }
      if (e.type === 'curve') {
        if (e.points.some((p) => Math.hypot(pt.x - p.x, pt.y - p.y) <= 10)) return e;
        for (let k = 0; k < e.points.length - 1; k++) {
          if (distancePointToSeg(pt, e.points[k].x, e.points[k].y, e.points[k + 1].x, e.points[k + 1].y) <= 10) {
            return e;
          }
        }
      }
      if (e.type === 'arc') {
        if (
          Math.hypot(pt.x - e.p1.x, pt.y - e.p1.y) <= 12 ||
          Math.hypot(pt.x - e.pMid.x, pt.y - e.pMid.y) <= 12 ||
          Math.hypot(pt.x - e.p2.x, pt.y - e.p2.y) <= 12
        ) {
          return e;
        }
      }
      if (e.type === 'hatch') {
        // Point-in-polygon hit test
        let inside = false;
        const poly = e.polygon;
        for (let a = 0, b = poly.length - 1; a < poly.length; b = a++) {
          const xi = poly[a].x, yi = poly[a].y, xj = poly[b].x, yj = poly[b].y;
          if (yi > pt.y !== yj > pt.y && pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi + 1e-12) + xi) {
            inside = !inside;
          }
        }
        if (inside) return e;
      }
    }
    return null;
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button === 1 || spaceDown) {
      setPanDrag({ startClient: { x: e.clientX, y: e.clientY }, startPan: pan });
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }
    if (e.button !== 0) return;

    const raw = clientToWorld(e.clientX, e.clientY);
    const snap = computeSnap(raw, blueprint, entities, {
      enabled: snapEnabled,
      anchor: dragStart ?? dimDraft?.p1 ?? polyPoints[polyPoints.length - 1] ?? null,
    });
    const pt = snap.point;

    if (activeTool === 'select') {
      const hit = findEntityAt(raw);
      if (hit) {
        setSelectedId(hit.id);
        setMoveDrag({ id: hit.id, handle: 'body', startPt: raw, orig: hit });
        e.currentTarget.setPointerCapture(e.pointerId);
      } else {
        setSelectedId(null);
      }
      return;
    }

    if (activeTool === 'line' || activeTool === 'circle' || activeTool === 'wavy') {
      setDragStart(pt);
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    if (activeTool === 'arc') {
      const nextPts = [...arcPoints, pt];
      if (nextPts.length === 3) {
        pushWithHistory([
          ...entities,
          { id: makeId('arc'), type: 'arc', p1: nextPts[0], pMid: nextPts[1], p2: nextPts[2], style: lineStyle },
        ]);
        setArcPoints([]);
      } else {
        setArcPoints(nextPts);
      }
      return;
    }

    if (activeTool === 'curve') {
      setPolyPoints((prev) => [...prev, pt]);
      return;
    }

    if (activeTool === 'hatch') {
      if (hatchMode === 'auto') {
        applyHatchAtPoint(raw);
      } else {
        const nextPts = [...polyPoints, pt];
        if (nextPts.length >= 3 && Math.hypot(pt.x - nextPts[0].x, pt.y - nextPts[0].y) < 12) {
          pushWithHistory([
            ...entities,
            { id: makeId('hatch'), type: 'hatch', polygon: polyPoints, angle: hatchAngle, spacing: hatchSpacing },
          ]);
          setPolyPoints([]);
        } else {
          setPolyPoints(nextPts);
        }
      }
      return;
    }

    if (activeTool === 'dimension') {
      if (!dimDraft) {
        setDimDraft({ p1: pt });
      } else if (!dimDraft.p2) {
        if (Math.hypot(pt.x - dimDraft.p1.x, pt.y - dimDraft.p1.y) > 4) {
          setDimDraft({ p1: dimDraft.p1, p2: pt });
        }
      } else {
        const dx = dimDraft.p2.x - dimDraft.p1.x;
        const dy = dimDraft.p2.y - dimDraft.p1.y;
        const len = Math.hypot(dx, dy);
        const nx = len > 0.1 ? -dy / len : 0;
        const ny = len > 0.1 ? dx / len : 1;
        const offset = (raw.x - dimDraft.p1.x) * nx + (raw.y - dimDraft.p1.y) * ny;
        const pxPerMm = blueprint?.pxPerUnit ?? 4;
        const valMm = Math.round(len / pxPerMm);
        const defaultText = `${dimPrefix === 'Ø' || dimPrefix === 'R' || dimPrefix === 'Cầu R' ? dimPrefix : ''}${valMm}${dimPrefix === '°' ? '°' : ''}`;
        pushWithHistory([
          ...entities,
          {
            id: makeId('dim'),
            type: 'dimension',
            x1: dimDraft.p1.x,
            y1: dimDraft.p1.y,
            x2: dimDraft.p2.x,
            y2: dimDraft.p2.y,
            offset: Math.abs(offset) < 10 ? 22 : Number(offset.toFixed(1)),
            text: dimPrefix === '45°' ? '45°' : defaultText,
            prefix: dimPrefix,
            role: dimRole,
          },
        ]);
        setDimDraft(null);
      }
      return;
    }

    if (activeTool === 'stamp') {
      pushWithHistory([
        ...entities,
        {
          id: makeId('stamp'),
          type: 'stamp',
          kind: selectedStamp.kind,
          x: pt.x,
          y: pt.y,
          text: selectedStamp.text,
          rotation: selectedStamp.rotation ?? 0,
        },
      ]);
      // Auto-increment numeric point label subscript (1₁ -> 2₁)
      const m = selectedStamp.text.match(/^(\d+)(₁|₂|₃)$/);
      if (m) {
        const nextNum = Number(m[1]) + 1;
        setSelectedStamp({ ...selectedStamp, text: `${nextNum}${m[2]}`, label: `${nextNum}${m[2]}` });
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (panDrag) {
      setPan({
        x: panDrag.startPan.x + (e.clientX - panDrag.startClient.x),
        y: panDrag.startPan.y + (e.clientY - panDrag.startClient.y),
      });
      return;
    }

    const raw = clientToWorld(e.clientX, e.clientY);
    const snap = computeSnap(raw, blueprint, entities, {
      enabled: snapEnabled,
      anchor: dragStart ?? dimDraft?.p1 ?? polyPoints[polyPoints.length - 1] ?? null,
    });
    setCursorWorld(snap.point);
    setSnapInfo(snap);

    if (moveDrag) {
      const dx = raw.x - moveDrag.startPt.x;
      const dy = raw.y - moveDrag.startPt.y;
      const next = entities.map((ent) => {
        if (ent.id !== moveDrag.id) return ent;
        const o = moveDrag.orig;
        if (moveDrag.handle === 'p1') {
          if (o.type === 'line' || o.type === 'wavy' || o.type === 'dimension') {
            return { ...o, x1: snap.point.x, y1: snap.point.y };
          }
          if (o.type === 'arc') return { ...o, p1: snap.point };
        }
        if (moveDrag.handle === 'p2') {
          if (o.type === 'line' || o.type === 'wavy' || o.type === 'dimension') {
            return { ...o, x2: snap.point.x, y2: snap.point.y };
          }
          if (o.type === 'arc') return { ...o, p2: snap.point };
        }
        if (moveDrag.handle === 'ctrl' && moveDrag.ctrlIdx !== undefined) {
          if (o.type === 'curve') {
            const pts = [...o.points];
            pts[moveDrag.ctrlIdx] = snap.point;
            return { ...o, points: pts };
          }
          if (o.type === 'arc') return { ...o, pMid: snap.point };
        }
        // Body move
        if (o.type === 'line' || o.type === 'wavy' || o.type === 'dimension') {
          return { ...o, x1: o.x1 + dx, y1: o.y1 + dy, x2: o.x2 + dx, y2: o.y2 + dy };
        }
        if (o.type === 'circle') {
          return { ...o, cx: o.cx + dx, cy: o.cy + dy };
        }
        if (o.type === 'stamp') {
          return { ...o, x: o.x + dx, y: o.y + dy };
        }
        if (o.type === 'curve') {
          return { ...o, points: o.points.map((p) => ({ x: p.x + dx, y: p.y + dy })) };
        }
        if (o.type === 'arc') {
          return {
            ...o,
            p1: { x: o.p1.x + dx, y: o.p1.y + dy },
            pMid: { x: o.pMid.x + dx, y: o.pMid.y + dy },
            p2: { x: o.p2.x + dx, y: o.p2.y + dy },
          };
        }
        if (o.type === 'hatch') {
          return { ...o, polygon: o.polygon.map((p) => ({ x: p.x + dx, y: p.y + dy })) };
        }
        return ent;
      });
      onChangeEntities(next, false);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (panDrag) {
      setPanDrag(null);
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      return;
    }

    if (moveDrag) {
      setUndoStack((u) => [...u.slice(-MAX_HISTORY + 1), entities]);
      setMoveDrag(null);
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      return;
    }

    if (dragStart && cursorWorld) {
      const dist = Math.hypot(cursorWorld.x - dragStart.x, cursorWorld.y - dragStart.y);
      if (dist > 4) {
        if (activeTool === 'line') {
          pushWithHistory([
            ...entities,
            {
              id: makeId('line'),
              type: 'line',
              x1: dragStart.x,
              y1: dragStart.y,
              x2: cursorWorld.x,
              y2: cursorWorld.y,
              style: lineStyle,
            },
          ]);
        } else if (activeTool === 'circle') {
          pushWithHistory([
            ...entities,
            {
              id: makeId('circ'),
              type: 'circle',
              cx: dragStart.x,
              cy: dragStart.y,
              r: Number(dist.toFixed(1)),
              style: lineStyle,
            },
          ]);
        } else if (activeTool === 'wavy') {
          pushWithHistory([
            ...entities,
            {
              id: makeId('wavy'),
              type: 'wavy',
              x1: dragStart.x,
              y1: dragStart.y,
              x2: cursorWorld.x,
              y2: cursorWorld.y,
            },
          ]);
        }
      }
      setDragStart(null);
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  };

  const handleDoubleClick = () => {
    if (activeTool === 'curve' && polyPoints.length >= 2) {
      pushWithHistory([
        ...entities,
        { id: makeId('curve'), type: 'curve', points: polyPoints, style: lineStyle },
      ]);
      setPolyPoints([]);
      return;
    }
    if (activeTool === 'hatch' && hatchMode === 'polygon' && polyPoints.length >= 3) {
      pushWithHistory([
        ...entities,
        { id: makeId('hatch'), type: 'hatch', polygon: polyPoints, angle: hatchAngle, spacing: hatchSpacing },
      ]);
      setPolyPoints([]);
      return;
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
    const nextZoom = Math.max(0.35, Math.min(4.0, zoom * factor));
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const wx = (mx - pan.x) / zoom;
    const wy = (my - pan.y) / zoom;
    setZoom(nextZoom);
    setPan({ x: mx - wx * nextZoom, y: my - wy * nextZoom });
  };

  const handleRotateStamp = (id: string) => {
    pushWithHistory(
      entities.map((e) => (e.id === id && e.type === 'stamp' ? { ...e, rotation: (e.rotation + 90) % 360 } : e)),
    );
  };

  const handleEditEntityText = (ent: DraftEntity) => {
    if (ent.type === 'dimension') {
      const val = window.prompt('Nhập nội dung kích thước TCVN:', ent.text);
      if (val !== null) {
        pushWithHistory(entities.map((e) => (e.id === ent.id && e.type === 'dimension' ? { ...e, text: val } : e)));
      }
    } else if (ent.type === 'stamp') {
      const val = window.prompt('Nhập ký hiệu / nhãn điểm:', ent.text);
      if (val !== null) {
        pushWithHistory(entities.map((e) => (e.id === ent.id && e.type === 'stamp' ? { ...e, text: val } : e)));
      }
    }
  };

  // Live 45° Auto-Projection Helper rays bouncing off miter line
  const helperRays = useMemo(() => {
    if (!rayHelperEnabled || !cursorWorld || !blueprint?.axesOrigin || !blueprint.showMiterLine) return null;
    const ox = blueprint.axesOrigin.x;
    const oy = blueprint.axesOrigin.y;
    const cx = cursorWorld.x;
    const cy = cursorWorld.y;
    if (cx < 0 || cy < 0 || cx > worldW || cy > worldH) return null;

    // Determine which quadrant the cursor is in
    if (cx < ox && cy < oy) {
      // In P1: vertical down into P2, horizontal right into P3
      return [
        { x1: cx, y1: cy, x2: cx, y2: worldH - 30 },
        { x1: cx, y1: cy, x2: worldW - 30, y2: cy },
      ];
    }
    if (cx < ox && cy > oy) {
      // In P2: vertical up into P1, horizontal right to 45° miter line then straight up into P3
      const miterDist = cy - oy;
      const mx = ox + miterDist;
      const my = cy;
      return [
        { x1: cx, y1: cy, x2: cx, y2: 30 },
        { x1: cx, y1: cy, x2: mx, y2: my },
        { x1: mx, y1: my, x2: mx, y2: 30 },
      ];
    }
    if (cx > ox && cy < oy) {
      // In P3: horizontal left into P1, vertical down to 45° miter line then horizontal left into P2
      const miterDist = cx - ox;
      const mx = cx;
      const my = oy + miterDist;
      return [
        { x1: cx, y1: cy, x2: 30, y2: cy },
        { x1: cx, y1: cy, x2: mx, y2: my },
        { x1: mx, y1: my, x2: 30, y2: my },
      ];
    }
    return null;
  }, [rayHelperEnabled, cursorWorld, blueprint, worldW, worldH]);

  const selectedEntity = useMemo(
    () => entities.find((e) => e.id === selectedId) ?? null,
    [entities, selectedId],
  );

  const cursorClass = spaceDown || panDrag
    ? 'cursor-grabbing'
    : activeTool === 'select'
      ? 'cursor-default'
      : activeTool === 'hatch'
        ? 'cursor-pointer'
        : 'cursor-crosshair';

  const effectiveGhost = forceShowSolution ? 100 : allowGhost ? ghostOpacity : 0;

  return (
    <div className={`flex h-full min-h-0 flex-col overflow-hidden bg-white ${className}`}>
      <DraftingToolbar
        activeTool={activeTool}
        onSelectTool={(t) => {
          setActiveTool(t);
          setPolyPoints([]);
          setArcPoints([]);
          setDimDraft(null);
          setDragStart(null);
        }}
        lineStyle={lineStyle}
        onLineStyleChange={handleLineStyleChange}
        circleMode={circleMode}
        onCircleModeChange={setCircleMode}
        hatchMode={hatchMode}
        onHatchModeChange={setHatchMode}
        hatchAngle={hatchAngle}
        onHatchAngleChange={setHatchAngle}
        hatchSpacing={hatchSpacing}
        onHatchSpacingChange={setHatchSpacing}
        dimRole={dimRole}
        onDimRoleChange={setDimRole}
        dimPrefix={dimPrefix}
        onDimPrefixChange={setDimPrefix}
        selectedStamp={selectedStamp}
        onSelectStamp={setSelectedStamp}
        snapEnabled={snapEnabled}
        onToggleSnap={() => setSnapEnabled((v) => !v)}
        rayHelperEnabled={rayHelperEnabled}
        onToggleRayHelper={() => setRayHelperEnabled((v) => !v)}
        ghostOpacity={ghostOpacity}
        onGhostOpacityChange={setGhostOpacity}
        allowGhost={allowGhost}
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        hasSelection={selectedId !== null}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onDeleteSelected={handleDeleteSelected}
        onClearAll={handleClearAll}
        onZoomIn={() => setZoom((z) => Math.min(4, Number((z * 1.18).toFixed(2))))}
        onZoomOut={() => setZoom((z) => Math.max(0.35, Number((z / 1.18).toFixed(2))))}
        onFitView={handleFitView}
        zoomPct={Math.round(zoom * 100)}
        onCheckDrawing={onCheckDrawing}
        statusMessage={statusMessage}
      />

      {/* Selected stamp quick rotate bar or underlay opacity bar */}
      {(selectedEntity?.type === 'stamp' || underlay || inlineBanner) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-1 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {inlineBanner && (
              <span className="rounded bg-amber-100 px-2 py-0.5 font-medium text-amber-900">
                {inlineBanner}
              </span>
            )}
            {selectedEntity?.type === 'stamp' && (
              <>
                <button
                  type="button"
                  onClick={() => handleRotateStamp(selectedEntity.id)}
                  className="rounded border border-slate-300 bg-white px-2 py-0.5 font-medium text-slate-700 hover:bg-slate-100"
                >
                  Xoay mũi tên 90°
                </button>
                <button
                  type="button"
                  onClick={() => handleEditEntityText(selectedEntity)}
                  className="rounded border border-slate-300 bg-white px-2 py-0.5 font-medium text-slate-700 hover:bg-slate-100"
                >
                  Sửa nhãn "{selectedEntity.text}"
                </button>
              </>
            )}
          </div>
          {underlay && onChangeUnderlay && (
            <div className="flex items-center gap-2">
              <span className="font-medium text-slate-600">Ảnh nền đề thi:</span>
              <input
                type="range"
                min={5}
                max={90}
                value={Math.round(underlay.opacity * 100)}
                onChange={(e) => onChangeUnderlay({ ...underlay, opacity: Number(e.target.value) / 100 })}
                aria-label="Độ mờ ảnh đề thi nền"
                className="w-20"
              />
              <button
                type="button"
                onClick={() => onChangeUnderlay(null)}
                className="rounded border border-rose-200 bg-rose-50 px-2 py-0.5 font-medium text-rose-700 hover:bg-rose-100"
              >
                Gỡ ảnh nền
              </button>
            </div>
          )}
        </div>
      )}

      {/* Drafting Paper SVG Canvas */}
      <div
        ref={containerRef}
        onWheel={handleWheel}
        className={`drafting-paper relative min-h-0 flex-1 overflow-hidden select-none ${cursorClass}`}
      >
        <svg
          ref={svgRef}
          width="100%"
          height="100%"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onDoubleClick={handleDoubleClick}
          onPointerLeave={() => setCursorWorld(null)}
          className="block h-full w-full"
          style={{ touchAction: 'none' }}
        >
          <defs>
            {/* TCVN 45° Hatch Patterns */}
            <pattern id="tcvn-hatch-45-dense" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="8" stroke="#0f172a" strokeWidth="1.05" />
            </pattern>
            <pattern id="tcvn-hatch-45-wide" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="14" stroke="#0f172a" strokeWidth="1.05" />
            </pattern>
            <pattern id="tcvn-hatch-m45-dense" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
              <line x1="0" y1="0" x2="0" y2="8" stroke="#0f766e" strokeWidth="1.05" />
            </pattern>
            <pattern id="tcvn-hatch-m45-wide" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
              <line x1="0" y1="0" x2="0" y2="14" stroke="#0f766e" strokeWidth="1.05" />
            </pattern>
            <pattern id="tcvn-hatch-err" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="8" stroke="#be123c" strokeWidth="1.35" />
            </pattern>
          </defs>

          <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
            {/* Optional paper sheet outline */}
            <rect
              x={0}
              y={0}
              width={worldW}
              height={worldH}
              fill="rgba(255,255,255,0.68)"
              stroke="#e2e8f0"
              strokeWidth={1.2}
              rx={6}
            />

            {/* Optional Uploaded Exam Image Underlay */}
            {underlay && (
              <image
                href={underlay.dataUrl}
                x={underlay.x}
                y={underlay.y}
                width={worldW * underlay.scale}
                height={worldH * underlay.scale}
                opacity={underlay.opacity}
                preserveAspectRatio="xMidYMid meet"
                pointerEvents="none"
              />
            )}

            {/* 1st-angle Axes & 45° Miter Line */}
            {blueprint?.axesOrigin && (
              <g pointerEvents="none">
                <line
                  x1={Math.max(16, blueprint.axesOrigin.x - (blueprint.axisExtent ?? 260))}
                  y1={blueprint.axesOrigin.y}
                  x2={Math.min(worldW - 16, blueprint.axesOrigin.x + (blueprint.axisExtent ?? 260))}
                  y2={blueprint.axesOrigin.y}
                  stroke="#94a3b8"
                  strokeWidth={1}
                />
                <line
                  x1={blueprint.axesOrigin.x}
                  y1={Math.max(16, blueprint.axesOrigin.y - (blueprint.axisExtent ?? 260))}
                  x2={blueprint.axesOrigin.x}
                  y2={Math.min(worldH - 16, blueprint.axesOrigin.y + (blueprint.axisExtent ?? 260))}
                  stroke="#94a3b8"
                  strokeWidth={1}
                />
                {blueprint.showMiterLine && (
                  <>
                    <line
                      x1={blueprint.axesOrigin.x}
                      y1={blueprint.axesOrigin.y}
                      x2={blueprint.axesOrigin.x + Math.min(worldW - blueprint.axesOrigin.x - 20, worldH - blueprint.axesOrigin.y - 20)}
                      y2={blueprint.axesOrigin.y + Math.min(worldW - blueprint.axesOrigin.x - 20, worldH - blueprint.axesOrigin.y - 20)}
                      stroke="#0f766e"
                      strokeWidth={1.35}
                      strokeDasharray="6 3"
                    />
                    <text
                      x={blueprint.axesOrigin.x + 12}
                      y={blueprint.axesOrigin.y + 30}
                      fontSize={11}
                      fill="#0f766e"
                      fontWeight={600}
                      className="font-mono-tech"
                    >
                      45°
                    </text>
                  </>
                )}
              </g>
            )}

            {/* View Frames, Labels & BT-05 Feature-Aligned Dotted Construction Grid */}
            {blueprint?.views.map((v) => (
              <g key={v.id}>
                {v.isTarget && (
                  <rect
                    x={v.x - 4}
                    y={v.y - 4}
                    width={v.width + 8}
                    height={v.height + 8}
                    fill="rgba(239, 246, 255, 0.4)"
                    stroke="#93c5fd"
                    strokeWidth={1}
                    strokeDasharray="4 4"
                    rx={4}
                    pointerEvents="none"
                  />
                )}
                {v.showDottedGrid && v.gridX && v.gridY && (
                  <g pointerEvents="none">
                    {v.gridX.map((gx) => (
                      <line
                        key={`gx_${gx}`}
                        x1={v.x + gx}
                        y1={v.y}
                        x2={v.x + gx}
                        y2={v.y + v.height}
                        stroke="#94a3b8"
                        strokeWidth={0.9}
                        strokeDasharray="2 3"
                      />
                    ))}
                    {v.gridY.map((gy) => (
                      <line
                        key={`gy_${gy}`}
                        x1={v.x}
                        y1={v.y + gy}
                        x2={v.x + v.width}
                        y2={v.y + gy}
                        stroke="#94a3b8"
                        strokeWidth={0.9}
                        strokeDasharray="2 3"
                      />
                    ))}
                  </g>
                )}
                <text
                  x={v.x}
                  y={v.y - 12}
                  fontSize={11.5}
                  fontWeight={700}
                  fill={v.isTarget ? '#1d4ed8' : '#475569'}
                  pointerEvents="none"
                >
                  {v.label}
                  {v.isTarget ? ' (Vẽ tại đây)' : ''}
                </text>
              </g>
            ))}

            {/* Subtle target hint outlines for semantic hatch zones when Hatch tool active */}
            {activeTool === 'hatch' &&
              blueprint?.hatchZones?.map((z) => (
                <polygon
                  key={`hint_${z.id}`}
                  points={z.polygon.map((p) => `${p.x},${p.y}`).join(' ')}
                  fill={z.shouldHatch ? 'rgba(29, 78, 216, 0.05)' : 'rgba(180, 83, 9, 0.05)'}
                  stroke={z.shouldHatch ? 'rgba(29, 78, 216, 0.3)' : 'rgba(180, 83, 9, 0.3)'}
                  strokeWidth={1}
                  strokeDasharray="3 3"
                  pointerEvents="none"
                />
              ))}

            {/* Given Blueprint Geometry */}
            {blueprint?.givenPaths?.map((p, i) => (
              <path
                key={p.id ?? `gp_${i}`}
                d={p.d}
                fill={p.fill ?? 'none'}
                {...getStrokeProps(p.style, hoveredFeatureId !== undefined && hoveredFeatureId !== null && p.featureId === hoveredFeatureId)}
                onMouseEnter={() => p.featureId && onHoverFeature?.(p.featureId)}
                onMouseLeave={() => p.featureId && onHoverFeature?.(null)}
              />
            ))}
            {blueprint?.givenCircles?.map((c, i) => (
              <circle
                key={c.id ?? `gc_${i}`}
                cx={c.cx}
                cy={c.cy}
                r={c.r}
                fill="none"
                {...getStrokeProps(c.style, hoveredFeatureId !== undefined && hoveredFeatureId !== null && c.featureId === hoveredFeatureId)}
                onMouseEnter={() => c.featureId && onHoverFeature?.(c.featureId)}
                onMouseLeave={() => c.featureId && onHoverFeature?.(null)}
              />
            ))}
            {blueprint?.givenSegments.map((s, i) => {
              const hl = Boolean(hoveredFeatureId && s.featureId === hoveredFeatureId);
              return (
                <line
                  key={s.id ?? `gs_${i}`}
                  x1={s.x1}
                  y1={s.y1}
                  x2={s.x2}
                  y2={s.y2}
                  {...getStrokeProps(s.style, hl)}
                  onMouseEnter={() => s.featureId && onHoverFeature?.(s.featureId)}
                  onMouseLeave={() => s.featureId && onHoverFeature?.(null)}
                />
              );
            })}
            {blueprint?.givenTexts?.map((t, i) => (
              <text
                key={`gt_${i}`}
                x={t.x}
                y={t.y}
                fontSize={t.size ?? 12}
                fontWeight={t.weight ?? 'semibold'}
                fill={t.color ?? '#0f172a'}
                textAnchor={t.align ?? 'start'}
                className={t.mono ? 'font-mono-tech' : undefined}
                pointerEvents="none"
              >
                {t.text}
              </text>
            ))}

            {/* Interactive Module 6 Dimensions */}
            {interactiveDimensions?.map((dim) => {
              const g = computeDimGeometry(dim.x1, dim.y1, dim.x2, dim.y2, dim.offset);
              const cls = dimensionClassifications?.[dim.id];
              const color = cls ? getDimColor(cls) : '#334155';
              return (
                <g
                  key={dim.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    onClickDimension?.(dim);
                  }}
                  className="cursor-pointer"
                >
                  <line x1={dim.x1} y1={dim.y1} x2={g.ext1x} y2={g.ext1y} stroke={color} strokeWidth={1} opacity={0.75} />
                  <line x1={dim.x2} y1={dim.y2} x2={g.ext2x} y2={g.ext2y} stroke={color} strokeWidth={1} opacity={0.75} />
                  <line x1={g.ax} y1={g.ay} x2={g.bx} y2={g.by} stroke={color} strokeWidth={cls ? 2 : 1.3} />
                  <polygon
                    points={`${g.ax},${g.ay} ${g.ax + g.ux * 9 + g.nx * 2.2},${g.ay + g.uy * 9 + g.ny * 2.2} ${g.ax + g.ux * 9 - g.nx * 2.2},${g.ay + g.uy * 9 - g.ny * 2.2}`}
                    fill={color}
                  />
                  <polygon
                    points={`${g.bx},${g.by} ${g.bx - g.ux * 9 + g.nx * 2.2},${g.by - g.uy * 9 + g.ny * 2.2} ${g.bx - g.ux * 9 - g.nx * 2.2},${g.by - g.uy * 9 - g.ny * 2.2}`}
                    fill={color}
                  />
                  <rect
                    x={g.midX - 20}
                    y={g.midY - 12}
                    width={40}
                    height={16}
                    rx={4}
                    fill={cls ? `${color}15` : '#ffffff'}
                    stroke={cls ? color : '#cbd5e1'}
                    strokeWidth={cls ? 1.5 : 0.8}
                  />
                  <text
                    x={g.midX}
                    y={g.midY}
                    textAnchor="middle"
                    fontSize={10.5}
                    fontWeight={700}
                    fill={color}
                    className="font-mono-tech"
                  >
                    {dim.label}
                  </text>
                </g>
              );
            })}

            {/* Ghost Answer Overlay (0% -> 100%) */}
            {effectiveGhost > 0 && blueprint && (
              <g opacity={effectiveGhost / 100} pointerEvents="none">
                {blueprint.solutionPaths?.map((p, i) => (
                  <path
                    key={`solp_${i}`}
                    d={p.d}
                    fill={p.fill ?? 'none'}
                    stroke={p.style === 'dashed' ? '#d97706' : '#1d4ed8'}
                    strokeWidth={p.style === 'solid' ? 2.4 : 1.4}
                    strokeDasharray={p.style === 'dashed' ? '6 4' : undefined}
                  />
                ))}
                {blueprint.solutionCircles?.map((c, i) => (
                  <circle
                    key={`solc_${i}`}
                    cx={c.cx}
                    cy={c.cy}
                    r={c.r}
                    fill="none"
                    stroke={c.style === 'dashed' ? '#d97706' : '#1d4ed8'}
                    strokeWidth={c.style === 'solid' ? 2.3 : 1.4}
                    strokeDasharray={c.style === 'dashed' ? '6 4' : undefined}
                  />
                ))}
                {blueprint.solutionSegments.map((s, i) => (
                  <line
                    key={`sols_${i}`}
                    x1={s.x1}
                    y1={s.y1}
                    x2={s.x2}
                    y2={s.y2}
                    stroke={s.style === 'dashed' ? '#d97706' : '#1d4ed8'}
                    strokeWidth={s.style === 'solid' ? 2.5 : s.style === 'center' ? 1 : 1.6}
                    strokeDasharray={
                      s.style === 'dashed'
                        ? '6 4'
                        : s.style === 'center'
                          ? '12 4 2 4'
                          : undefined
                    }
                    strokeLinecap="round"
                  />
                ))}
                {blueprint.hatchZones
                  ?.filter((z) => z.shouldHatch)
                  .map((z) => (
                    <polygon
                      key={`solh_${z.id}`}
                      points={z.polygon.map((p) => `${p.x},${p.y}`).join(' ')}
                      fill="url(#tcvn-hatch-45-dense)"
                      opacity={0.45}
                      stroke="#1d4ed8"
                      strokeWidth={0.8}
                      strokeDasharray="3 3"
                    />
                  ))}
              </g>
            )}

            {/* User-Drawn Entities */}
            {entities.map((ent) => {
              const isSel = ent.id === selectedId;
              if (ent.type === 'hatch') {
                const patId = ent.isErrorWarning
                  ? 'tcvn-hatch-err'
                  : ent.angle === 45
                    ? ent.spacing === 'dense'
                      ? 'tcvn-hatch-45-dense'
                      : 'tcvn-hatch-45-wide'
                    : ent.spacing === 'dense'
                      ? 'tcvn-hatch-m45-dense'
                      : 'tcvn-hatch-m45-wide';
                return (
                  <polygon
                    key={ent.id}
                    points={ent.polygon.map((p) => `${p.x},${p.y}`).join(' ')}
                    fill={`url(#${patId})`}
                    stroke={isSel ? '#1d4ed8' : ent.isErrorWarning ? '#be123c' : '#0f172a'}
                    strokeWidth={isSel ? 2.2 : ent.isErrorWarning ? 1.8 : 0.7}
                  />
                );
              }
              if (ent.type === 'line') {
                return (
                  <g key={ent.id}>
                    <line
                      x1={ent.x1}
                      y1={ent.y1}
                      x2={ent.x2}
                      y2={ent.y2}
                      {...getStrokeProps(ent.style, isSel)}
                    />
                    {isSel && (
                      <>
                        <circle
                          cx={ent.x1}
                          cy={ent.y1}
                          r={5}
                          fill="#ffffff"
                          stroke="#1d4ed8"
                          strokeWidth={2}
                          className="cursor-grab"
                          onPointerDown={(ev) => {
                            ev.stopPropagation();
                            setMoveDrag({ id: ent.id, handle: 'p1', startPt: { x: ent.x1, y: ent.y1 }, orig: ent });
                          }}
                        />
                        <circle
                          cx={ent.x2}
                          cy={ent.y2}
                          r={5}
                          fill="#ffffff"
                          stroke="#1d4ed8"
                          strokeWidth={2}
                          className="cursor-grab"
                          onPointerDown={(ev) => {
                            ev.stopPropagation();
                            setMoveDrag({ id: ent.id, handle: 'p2', startPt: { x: ent.x2, y: ent.y2 }, orig: ent });
                          }}
                        />
                      </>
                    )}
                  </g>
                );
              }
              if (ent.type === 'circle') {
                return (
                  <circle
                    key={ent.id}
                    cx={ent.cx}
                    cy={ent.cy}
                    r={ent.r}
                    fill="none"
                    {...getStrokeProps(ent.style, isSel)}
                  />
                );
              }
              if (ent.type === 'arc') {
                return (
                  <g key={ent.id}>
                    <path d={buildArcSvgPath(ent.p1, ent.pMid, ent.p2)} fill="none" {...getStrokeProps(ent.style, isSel)} />
                    {isSel &&
                      [
                        { pt: ent.p1, h: 'p1' as const },
                        { pt: ent.pMid, h: 'ctrl' as const },
                        { pt: ent.p2, h: 'p2' as const },
                      ].map((item, idx) => (
                        <circle
                          key={idx}
                          cx={item.pt.x}
                          cy={item.pt.y}
                          r={5}
                          fill="#ffffff"
                          stroke="#1d4ed8"
                          strokeWidth={2}
                          onPointerDown={(ev) => {
                            ev.stopPropagation();
                            setMoveDrag({ id: ent.id, handle: item.h, startPt: item.pt, orig: ent });
                          }}
                        />
                      ))}
                  </g>
                );
              }
              if (ent.type === 'curve') {
                return (
                  <g key={ent.id}>
                    <path
                      d={buildSmoothSplinePath(ent.points, ent.closed)}
                      fill="none"
                      {...getStrokeProps(ent.style, isSel)}
                    />
                    {isSel &&
                      ent.points.map((p, idx) => (
                        <circle
                          key={idx}
                          cx={p.x}
                          cy={p.y}
                          r={5}
                          fill="#ffffff"
                          stroke="#1d4ed8"
                          strokeWidth={2}
                          onPointerDown={(ev) => {
                            ev.stopPropagation();
                            setMoveDrag({ id: ent.id, handle: 'ctrl', ctrlIdx: idx, startPt: p, orig: ent });
                          }}
                        />
                      ))}
                  </g>
                );
              }
              if (ent.type === 'wavy') {
                return (
                  <path
                    key={ent.id}
                    d={buildWavyLinePath(ent.x1, ent.y1, ent.x2, ent.y2)}
                    fill="none"
                    stroke={isSel ? '#1d4ed8' : '#0f172a'}
                    strokeWidth={isSel ? 2 : 1.15}
                    strokeLinecap="round"
                  />
                );
              }
              if (ent.type === 'dimension') {
                const dg = computeDimGeometry(ent.x1, ent.y1, ent.x2, ent.y2, ent.offset);
                const col = isSel ? '#1d4ed8' : getDimColor(ent.role);
                return (
                  <g
                    key={ent.id}
                    onDoubleClick={(ev) => {
                      ev.stopPropagation();
                      handleEditEntityText(ent);
                    }}
                  >
                    <line x1={ent.x1} y1={ent.y1} x2={dg.ext1x} y2={dg.ext1y} stroke={col} strokeWidth={0.95} />
                    <line x1={ent.x2} y1={ent.y2} x2={dg.ext2x} y2={dg.ext2y} stroke={col} strokeWidth={0.95} />
                    <line x1={dg.ax} y1={dg.ay} x2={dg.bx} y2={dg.by} stroke={col} strokeWidth={1.15} />
                    {/* 3:1 TCVN filled arrowheads */}
                    <polygon
                      points={`${dg.ax},${dg.ay} ${dg.ax + dg.ux * 9 + dg.nx * 1.8},${dg.ay + dg.uy * 9 + dg.ny * 1.8} ${dg.ax + dg.ux * 9 - dg.nx * 1.8},${dg.ay + dg.uy * 9 - dg.ny * 1.8}`}
                      fill={col}
                    />
                    <polygon
                      points={`${dg.bx},${dg.by} ${dg.bx - dg.ux * 9 + dg.nx * 1.8},${dg.by - dg.uy * 9 + dg.ny * 1.8} ${dg.bx - dg.ux * 9 - dg.nx * 1.8},${dg.by - dg.uy * 9 - dg.ny * 1.8}`}
                      fill={col}
                    />
                    <text
                      x={dg.midX - dg.nx * 5}
                      y={dg.midY - dg.ny * 5}
                      textAnchor="middle"
                      fontSize={11.5}
                      fontWeight={700}
                      fill={col}
                      className="font-mono-tech"
                    >
                      {ent.text}
                    </text>
                  </g>
                );
              }
              if (ent.type === 'stamp') {
                return (
                  <g
                    key={ent.id}
                    transform={`translate(${ent.x}, ${ent.y}) rotate(${ent.rotation})`}
                    onDoubleClick={(ev) => {
                      ev.stopPropagation();
                      handleEditEntityText(ent);
                    }}
                  >
                    {isSel && (
                      <circle r={20} fill="rgba(29,78,216,0.08)" stroke="#1d4ed8" strokeWidth={1} strokeDasharray="3 2" />
                    )}
                    {ent.kind === 'cut-plane' ? (
                      <g>
                        <line x1={-18} y1={0} x2={12} y2={0} stroke="#0f172a" strokeWidth={3.5} />
                        <line x1={0} y1={0} x2={0} y2={-22} stroke="#0f172a" strokeWidth={1.3} />
                        <polygon points="0,-24 -4,-12 4,-12" fill="#0f172a" />
                        <text x={-16} y={-8} fontSize={14} fontWeight={800} fill="#1d4ed8" className="font-mono-tech">
                          {ent.text}
                        </text>
                      </g>
                    ) : ent.kind === 'crosshair' ? (
                      <g stroke="#0f766e" strokeWidth={1.2}>
                        <line x1={-10} y1={0} x2={10} y2={0} />
                        <line x1={0} y1={-10} x2={0} y2={10} />
                      </g>
                    ) : (
                      <text
                        x={0}
                        y={4}
                        textAnchor="middle"
                        fontSize={13.5}
                        fontWeight={700}
                        fill={ent.kind === 'label' ? '#1d4ed8' : '#0f172a'}
                        className="font-mono-tech"
                      >
                        {ent.text}
                      </text>
                    )}
                  </g>
                );
              }
              return null;
            })}

            {/* Auto-Grader Color-Coded Diff Overlay (Module 3 BT-05) */}
            {gradeResult?.mode === 'exact-segments' && (
              <g pointerEvents="none">
                {gradeResult.correctSegments?.map((s, i) => (
                  <line
                    key={`ok_${i}`}
                    x1={s.x1}
                    y1={s.y1}
                    x2={s.x2}
                    y2={s.y2}
                    stroke="#059669"
                    strokeWidth={3.4}
                    strokeOpacity={0.75}
                    strokeLinecap="round"
                  />
                ))}
                {gradeResult.missingSegments?.map((s, i) => (
                  <line
                    key={`miss_${i}`}
                    x1={s.x1}
                    y1={s.y1}
                    x2={s.x2}
                    y2={s.y2}
                    stroke="#2563eb"
                    strokeWidth={3}
                    strokeDasharray="6 4"
                    strokeOpacity={0.9}
                    strokeLinecap="round"
                  />
                ))}
                {gradeResult.wrongStyleSegments?.map((s, i) => (
                  <line
                    key={`ws_${i}`}
                    x1={s.x1}
                    y1={s.y1}
                    x2={s.x2}
                    y2={s.y2}
                    stroke="#d97706"
                    strokeWidth={3.6}
                    strokeOpacity={0.9}
                    strokeLinecap="round"
                  />
                ))}
                {gradeResult.extraSegments?.map((s, i) => (
                  <line
                    key={`ex_${i}`}
                    x1={s.x1}
                    y1={s.y1}
                    x2={s.x2}
                    y2={s.y2}
                    stroke="#e11d48"
                    strokeWidth={3}
                    strokeDasharray="4 3"
                    strokeOpacity={0.85}
                    strokeLinecap="round"
                  />
                ))}
              </g>
            )}

            {/* 45° Live Auto-Projection Helper Rays */}
            {helperRays?.map((r, i) => (
              <line
                key={`ray_${i}`}
                x1={r.x1}
                y1={r.y1}
                x2={r.x2}
                y2={r.y2}
                stroke="#0f766e"
                strokeWidth={1.1}
                strokeDasharray="5 4"
                opacity={0.7}
                pointerEvents="none"
              />
            ))}

            {/* Active Drag Previews */}
            {dragStart && cursorWorld && activeTool === 'line' && (
              <line
                x1={dragStart.x}
                y1={dragStart.y}
                x2={cursorWorld.x}
                y2={cursorWorld.y}
                {...getStrokeProps(lineStyle)}
                opacity={0.75}
                pointerEvents="none"
              />
            )}
            {dragStart && cursorWorld && activeTool === 'circle' && (
              <g pointerEvents="none">
                <circle
                  cx={dragStart.x}
                  cy={dragStart.y}
                  r={Math.hypot(cursorWorld.x - dragStart.x, cursorWorld.y - dragStart.y)}
                  fill="none"
                  {...getStrokeProps(lineStyle)}
                  opacity={0.75}
                />
                <line
                  x1={dragStart.x}
                  y1={dragStart.y}
                  x2={cursorWorld.x}
                  y2={cursorWorld.y}
                  stroke="#0f766e"
                  strokeWidth={1}
                  strokeDasharray="3 3"
                />
                <text
                  x={cursorWorld.x + 8}
                  y={cursorWorld.y - 8}
                  fontSize={11}
                  fontWeight={700}
                  fill="#1d4ed8"
                  className="font-mono-tech"
                >
                  R{Math.round(Math.hypot(cursorWorld.x - dragStart.x, cursorWorld.y - dragStart.y) / (blueprint?.pxPerUnit ?? 4))} / Ø
                  {Math.round((Math.hypot(cursorWorld.x - dragStart.x, cursorWorld.y - dragStart.y) * 2) / (blueprint?.pxPerUnit ?? 4))}
                </text>
              </g>
            )}
            {dragStart && cursorWorld && activeTool === 'wavy' && (
              <path
                d={buildWavyLinePath(dragStart.x, dragStart.y, cursorWorld.x, cursorWorld.y)}
                fill="none"
                stroke="#1d4ed8"
                strokeWidth={1.3}
                pointerEvents="none"
              />
            )}
            {activeTool === 'curve' && polyPoints.length > 0 && (
              <g pointerEvents="none">
                <path
                  d={buildSmoothSplinePath(cursorWorld ? [...polyPoints, cursorWorld] : polyPoints)}
                  fill="none"
                  stroke="#1d4ed8"
                  strokeWidth={1.8}
                  strokeDasharray="4 2"
                />
                {polyPoints.map((p, i) => (
                  <circle key={i} cx={p.x} cy={p.y} r={3.5} fill="#1d4ed8" />
                ))}
              </g>
            )}
            {activeTool === 'hatch' && hatchMode === 'polygon' && polyPoints.length > 0 && (
              <g pointerEvents="none">
                <polyline
                  points={[...polyPoints, ...(cursorWorld ? [cursorWorld] : [])]
                    .map((p) => `${p.x},${p.y}`)
                    .join(' ')}
                  fill="rgba(29,78,216,0.08)"
                  stroke="#1d4ed8"
                  strokeWidth={1.5}
                  strokeDasharray="4 3"
                />
                {polyPoints.map((p, i) => (
                  <circle key={i} cx={p.x} cy={p.y} r={3.5} fill="#1d4ed8" />
                ))}
              </g>
            )}
            {activeTool === 'arc' && arcPoints.length > 0 && cursorWorld && (
              <g pointerEvents="none">
                {arcPoints.length === 1 ? (
                  <line
                    x1={arcPoints[0].x}
                    y1={arcPoints[0].y}
                    x2={cursorWorld.x}
                    y2={cursorWorld.y}
                    stroke="#1d4ed8"
                    strokeWidth={1.5}
                    strokeDasharray="4 3"
                  />
                ) : (
                  <path
                    d={buildArcSvgPath(arcPoints[0], arcPoints[1], cursorWorld)}
                    fill="none"
                    stroke="#1d4ed8"
                    strokeWidth={1.8}
                  />
                )}
                {arcPoints.map((p, i) => (
                  <circle key={i} cx={p.x} cy={p.y} r={3.5} fill="#1d4ed8" />
                ))}
              </g>
            )}
            {activeTool === 'dimension' && dimDraft && cursorWorld && (
              <g pointerEvents="none">
                {!dimDraft.p2 ? (
                  <line
                    x1={dimDraft.p1.x}
                    y1={dimDraft.p1.y}
                    x2={cursorWorld.x}
                    y2={cursorWorld.y}
                    stroke="#0f766e"
                    strokeWidth={1.3}
                    strokeDasharray="4 3"
                  />
                ) : (
                  (() => {
                    const dx = dimDraft.p2.x - dimDraft.p1.x;
                    const dy = dimDraft.p2.y - dimDraft.p1.y;
                    const len = Math.hypot(dx, dy);
                    const nx = len > 0.1 ? -dy / len : 0;
                    const ny = len > 0.1 ? dx / len : 1;
                    const off = (cursorWorld.x - dimDraft.p1.x) * nx + (cursorWorld.y - dimDraft.p1.y) * ny;
                    const dg = computeDimGeometry(dimDraft.p1.x, dimDraft.p1.y, dimDraft.p2.x, dimDraft.p2.y, off);
                    return (
                      <>
                        <line x1={dimDraft.p1.x} y1={dimDraft.p1.y} x2={dg.ax} y2={dg.ay} stroke="#0f766e" strokeWidth={0.9} />
                        <line x1={dimDraft.p2.x} y1={dimDraft.p2.y} x2={dg.bx} y2={dg.by} stroke="#0f766e" strokeWidth={0.9} />
                        <line x1={dg.ax} y1={dg.ay} x2={dg.bx} y2={dg.by} stroke="#1d4ed8" strokeWidth={1.3} />
                      </>
                    );
                  })()
                )}
              </g>
            )}

            {/* Magnetic Snap Crosshair Indicator */}
            {cursorWorld && snapInfo.kind !== 'none' && activeTool !== 'select' && (
              <g pointerEvents="none">
                <circle cx={snapInfo.point.x} cy={snapInfo.point.y} r={5.5} fill="none" stroke="#1d4ed8" strokeWidth={1.5} />
                <line x1={snapInfo.point.x - 9} y1={snapInfo.point.y} x2={snapInfo.point.x + 9} y2={snapInfo.point.y} stroke="#1d4ed8" strokeWidth={0.9} />
                <line x1={snapInfo.point.x} y1={snapInfo.point.y - 9} x2={snapInfo.point.x} y2={snapInfo.point.y + 9} stroke="#1d4ed8" strokeWidth={0.9} />
                <rect x={snapInfo.point.x + 9} y={snapInfo.point.y - 18} width={Math.max(36, snapInfo.label.length * 6.5)} height={15} rx={3} fill="#1d4ed8" />
                <text x={snapInfo.point.x + 13} y={snapInfo.point.y - 7} fontSize={9.5} fontWeight={600} fill="#ffffff">
                  {snapInfo.label}
                </text>
              </g>
            )}
          </g>
        </svg>

        {/* Minimal Floating Hint Bottom-Left */}
        <div className="pointer-events-none absolute bottom-2 left-2.5 flex items-center gap-2 rounded-md border border-slate-200/80 bg-white/90 px-2 py-1 text-[11px] text-slate-500 shadow-xs backdrop-blur-xs">
          <span>Lăn chuột: Zoom</span>
          <span>•</span>
          <span>Space + Kéo: Di chuyển</span>
          <span>•</span>
          <span>Phím tắt: V / L / C / S / W / H / D / K</span>
        </div>

        {/* Auto-Grader Summary Toast Bottom-Right */}
        {gradeResult && (
          <div
            className={`absolute right-2.5 bottom-2 max-w-sm rounded-lg border px-3 py-2 text-xs shadow-sm ${
              gradeResult.passed
                ? 'border-emerald-200 bg-emerald-50/95 text-emerald-900'
                : 'border-amber-200 bg-amber-50/95 text-amber-900'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <strong className="font-semibold">
                {gradeResult.passed ? 'Đạt yêu cầu' : 'Cần chỉnh sửa'}
              </strong>
              <span className="font-mono-tech rounded bg-white/80 px-1.5 py-0.5 text-[11px] font-bold">
                {gradeResult.score}%
              </span>
            </div>
            <p className="mt-0.5 leading-snug">{gradeResult.summaryVi}</p>
            {gradeResult.mode === 'exact-segments' && (
              <div className="mt-1.5 flex flex-wrap gap-2 text-[10.5px] font-medium">
                <span className="text-emerald-700">● Đúng</span>
                <span className="text-blue-700">┄ Thiếu</span>
                <span className="text-amber-700">● Sai nét</span>
                <span className="text-rose-700">┄ Thừa</span>
              </div>
            )}
            {gradeResult.checks && (
              <ul className="mt-1.5 space-y-1">
                {gradeResult.checks.map((c) => (
                  <li key={c.id} className="flex items-start gap-1.5 text-[11px]">
                    <span className={c.passed ? 'text-emerald-700' : 'text-rose-600'}>
                      {c.passed ? '✓' : '✗'}
                    </span>
                    <span>
                      <strong>{c.label}</strong>
                      {c.detail ? ` — ${c.detail}` : ''}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
});
