import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { Eye, Layers, Palette, Scissors } from 'lucide-react';
import type { CutMode, SolidSpec } from '../../types/solid';
import {
  buildClippedSolid,
  buildFeatureHighlightGeometry,
  createFaceColorMaterial,
  createHatchCapMaterial,
} from '../../engine/csgBuilder';

export type CameraPreset = 'iso' | 'P1' | 'P2' | 'P3';

export interface Viewer3DProps {
  solid: SolidSpec;
  defaultCutMode?: CutMode;
  defaultCutOffset?: number;
  hoveredFeatureId?: string | null;
  onHoverFeature?: (id: string | null) => void;
  compact?: boolean;
  /** External controlled cut mode if needed (e.g. Module 5 A-A / B-B plane selector) */
  controlledCutMode?: CutMode;
  controlledCutOffset?: number;
  onCutChange?: (mode: CutMode, offset: number) => void;
  className?: string;
}

const CUT_PRESETS: { mode: CutMode; label: string }[] = [
  { mode: 'none', label: 'Nguyên khối' },
  { mode: 'full-front', label: 'Cắt toàn phần' },
  { mode: 'half-quarter', label: 'Cắt bán phần ¼' },
  { mode: 'slice-x', label: 'Mặt cắt X' },
  { mode: 'local-wavy', label: 'Riêng phần' },
];

function CameraRig({
  preset,
  center,
  radius,
  controlsRef,
  triggerId,
}: {
  preset: CameraPreset;
  center: THREE.Vector3;
  radius: number;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  triggerId: number;
}) {
  const { camera } = useThree();
  const targetPos = useRef<THREE.Vector3 | null>(null);
  const animating = useRef(false);

  useEffect(() => {
    const dist = Math.max(radius * 3.25, 82);
    const dir =
      preset === 'P1'
        ? new THREE.Vector3(0, 0, 1) // Front
        : preset === 'P2'
          ? new THREE.Vector3(0, 1, 0.001) // Top
          : preset === 'P3'
            ? new THREE.Vector3(-1, 0, 0) // Left-Side (1st-angle P3)
            : new THREE.Vector3(-0.78, 0.68, 0.92).normalize(); // Isometric
    targetPos.current = center.clone().addScaledVector(dir, dist);
    animating.current = true;
  }, [preset, center, radius, triggerId]);

  useFrame(() => {
    if (!animating.current || !targetPos.current || !controlsRef.current) return;
    camera.position.lerp(targetPos.current, 0.16);
    controlsRef.current.target.lerp(center, 0.18);
    controlsRef.current.update();
    if (camera.position.distanceTo(targetPos.current) < 0.35) {
      camera.position.copy(targetPos.current);
      controlsRef.current.target.copy(center);
      controlsRef.current.update();
      animating.current = false;
    }
  });

  return null;
}

function SolidMeshScene({
  solid,
  cutMode,
  cutOffset,
  faceColorMode,
  showGhostCut,
  hoveredFeatureId,
  preset,
  triggerId,
  controlsRef,
}: {
  solid: SolidSpec;
  cutMode: CutMode;
  cutOffset: number;
  faceColorMode: boolean;
  showGhostCut: boolean;
  hoveredFeatureId?: string | null;
  preset: CameraPreset;
  triggerId: number;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}) {
  const solidMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#e2e8f0',
        roughness: 0.72,
        metalness: 0.04,
        side: THREE.DoubleSide,
      }),
    [],
  );

  const faceColorMat = useMemo(() => createFaceColorMaterial(), []);
  const hatchCapMat = useMemo(() => createHatchCapMaterial(3.4), []);
  const lineMat = useMemo(() => new THREE.LineBasicMaterial({ color: '#0f172a' }), []);
  const ghostMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#1d4ed8',
        transparent: true,
        opacity: 0.07,
        depthWrite: false,
      }),
    [],
  );
  const ghostLineMat = useMemo(
    () =>
      new THREE.LineBasicMaterial({
        color: '#1d4ed8',
        transparent: true,
        opacity: 0.28,
      }),
    [],
  );
  const highlightMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#1d4ed8',
        transparent: true,
        opacity: 0.35,
        depthTest: false,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      solidMat.dispose();
      faceColorMat.dispose();
      hatchCapMat.dispose();
      lineMat.dispose();
      ghostMat.dispose();
      ghostLineMat.dispose();
      highlightMat.dispose();
    };
  }, [solidMat, faceColorMat, hatchCapMat, lineMat, ghostMat, ghostLineMat, highlightMat]);

  const activeSolidMat = faceColorMode ? faceColorMat : solidMat;

  const built = useMemo(() => {
    return buildClippedSolid(solid, cutMode, cutOffset, activeSolidMat, hatchCapMat);
  }, [solid, cutMode, cutOffset, activeSolidMat, hatchCapMat]);

  const materials = useMemo(
    () => (built.hasCutCap ? [activeSolidMat, hatchCapMat] : activeSolidMat),
    [built.hasCutCap, activeSolidMat, hatchCapMat],
  );

  const highlightGeom = useMemo(() => {
    if (!hoveredFeatureId) return null;
    return buildFeatureHighlightGeometry(solid, hoveredFeatureId);
  }, [solid, hoveredFeatureId]);

  useEffect(() => {
    return () => {
      highlightGeom?.dispose();
    };
  }, [highlightGeom]);

  const radius = useMemo(() => {
    return Math.max(built.size.x, built.size.y, built.size.z, 24) * 0.68;
  }, [built.size]);

  return (
    <>
      <ambientLight intensity={0.72} />
      <directionalLight position={[80, 120, 100]} intensity={0.85} />
      <directionalLight position={[-90, 50, -60]} intensity={0.42} />
      <directionalLight position={[0, -80, 40]} intensity={0.22} />

      <group>
        <mesh geometry={built.geometry} material={materials} />
        <lineSegments geometry={built.edges} material={lineMat} />

        {showGhostCut && built.ghostGeometry && (
          <>
            <mesh geometry={built.ghostGeometry} material={ghostMat} />
            {built.ghostEdges && <lineSegments geometry={built.ghostEdges} material={ghostLineMat} />}
          </>
        )}

        {highlightGeom && <mesh geometry={highlightGeom} material={highlightMat} renderOrder={9} />}
      </group>

      {/* Subtle reference grid under solid */}
      <gridHelper
        args={[Math.max(built.size.x, built.size.z, 60) * 2.2, 12, '#cbd5e1', '#e2e8f0']}
        position={[built.center.x, built.bounds.min.y - 0.6, built.center.z]}
      />

      <CameraRig
        preset={preset}
        center={built.center}
        radius={radius}
        controlsRef={controlsRef}
        triggerId={triggerId}
      />
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.09}
        minDistance={20}
        maxDistance={460}
      />
    </>
  );
}

export function Viewer3D({
  solid,
  defaultCutMode,
  defaultCutOffset = 0,
  hoveredFeatureId,
  onHoverFeature,
  compact = false,
  controlledCutMode,
  controlledCutOffset,
  onCutChange,
  className = '',
}: Viewer3DProps) {
  const [internalCutMode, setInternalCutMode] = useState<CutMode>(
    defaultCutMode ?? solid.defaultCutMode ?? 'none',
  );
  const [internalCutOffset, setInternalCutOffset] = useState<number>(
    defaultCutOffset ?? solid.defaultCutOffset ?? 0,
  );
  const [faceColorMode, setFaceColorMode] = useState(false);
  const [showGhostCut, setShowGhostCut] = useState(true);
  const [preset, setPreset] = useState<CameraPreset>('iso');
  const [triggerId, setTriggerId] = useState(0);
  const [webglError, setWebglError] = useState(false);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  const cutMode = controlledCutMode ?? internalCutMode;
  const cutOffset = controlledCutOffset ?? internalCutOffset;

  useEffect(() => {
    setInternalCutMode(defaultCutMode ?? solid.defaultCutMode ?? 'none');
    setInternalCutOffset(defaultCutOffset ?? solid.defaultCutOffset ?? 0);
    setPreset('iso');
    setTriggerId((n) => n + 1);
  }, [solid.id, solid.defaultCutMode, solid.defaultCutOffset, defaultCutMode, defaultCutOffset]);

  const setCut = (mode: CutMode, offset = cutOffset) => {
    if (onCutChange) onCutChange(mode, offset);
    else {
      setInternalCutMode(mode);
      setInternalCutOffset(offset);
    }
  };

  const applyCamera = (p: CameraPreset) => {
    setPreset(p);
    setTriggerId((n) => n + 1);
  };

  return (
    <div className={`flex h-full min-h-0 flex-col overflow-hidden bg-slate-50 ${className}`}>
      {/* Top Viewer Controls */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-slate-200 bg-white px-2.5 py-1.5">
        <div className="flex flex-wrap items-center gap-1">
          {(['P1', 'P2', 'P3', 'iso'] as CameraPreset[]).map((p) => {
            const label =
              p === 'P1' ? 'Đứng P₁' : p === 'P2' ? 'Bằng P₂' : p === 'P3' ? 'Cạnh P₃' : 'Trục đo 3D';
            return (
              <button
                key={p}
                type="button"
                onClick={() => applyCamera(p)}
                className={`rounded-md border px-2 py-1 text-[11px] font-semibold transition ${
                  preset === p
                    ? 'border-blue-600 bg-blue-50 text-blue-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-pressed={faceColorMode}
            onClick={() => setFaceColorMode((v) => !v)}
            title="Tô màu theo hướng mặt chiếu (P₁ xanh, P₂ vàng, P₃ ngọc)"
            className={`flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold transition ${
              faceColorMode
                ? 'border-teal-600 bg-teal-50 text-teal-800'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Palette className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Tô màu theo mặt</span>
          </button>
          {cutMode !== 'none' && (
            <button
              type="button"
              aria-pressed={showGhostCut}
              onClick={() => setShowGhostCut((v) => !v)}
              title="Hiện phần bị cắt dạng khung dây mờ"
              className={`flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold transition ${
                showGhostCut
                  ? 'border-blue-600 bg-blue-50 text-blue-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden md:inline">Nửa mờ</span>
            </button>
          )}
        </div>
      </div>

      {/* 3D Canvas */}
      <div className="relative min-h-0 flex-1 bg-gradient-to-b from-slate-50 to-slate-100">
        {webglError ? (
          <div className="flex h-full flex-col items-center justify-center p-6 text-center text-xs text-slate-600">
            <Layers className="mb-2 h-8 w-8 text-slate-400" />
            <p className="font-semibold text-slate-800">Không thể khởi tạo WebGL 3D</p>
            <p className="mt-1">Trình duyệt hiện tại không hỗ trợ tăng tốc phần cứng WebGL. Bảng vẽ 2D vẫn hoạt động đầy đủ.</p>
          </div>
        ) : (
          <Canvas
            camera={{ position: [-75, 65, 90], fov: 36, near: 1, far: 1500 }}
            dpr={[1, 2]}
            gl={{ antialias: true, preserveDrawingBuffer: true }}
            onCreated={({ gl }) => {
              gl.domElement.addEventListener('webglcontextlost', (e) => {
                e.preventDefault();
                setWebglError(true);
              });
            }}
          >
            <color attach="background" args={['#f4f7fb']} />
            <SolidMeshScene
              solid={solid}
              cutMode={cutMode}
              cutOffset={cutOffset}
              faceColorMode={faceColorMode}
              showGhostCut={showGhostCut}
              hoveredFeatureId={hoveredFeatureId}
              preset={preset}
              triggerId={triggerId}
              controlsRef={controlsRef}
            />
          </Canvas>
        )}

        {/* Face-color pedagogical legend */}
        {faceColorMode && (
          <div className="pointer-events-none absolute top-2 left-2 flex flex-wrap gap-1.5 rounded-lg border border-slate-200/90 bg-white/90 px-2.5 py-1.5 text-[10.5px] font-semibold text-slate-700 shadow-xs">
            <span className="flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#93c5fd]" /> Đứng P₁
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#fcd34d]" /> Bằng P₂
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#5eead4]" /> Cạnh P₃
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#a5b4fc]" /> Nghiêng / Cong
            </span>
          </div>
        )}

        {/* Interactive Feature Tags for Bidirectional 2D <-> 3D Sync */}
        {!compact && solid.features && solid.features.length > 0 && (
          <div className="absolute right-2 bottom-2 left-2 flex flex-wrap gap-1">
            {solid.features.map((f) => {
              const active = hoveredFeatureId === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onMouseEnter={() => onHoverFeature?.(f.id)}
                  onMouseLeave={() => onHoverFeature?.(null)}
                  onClick={() => onHoverFeature?.(active ? null : f.id)}
                  className={`rounded-md border px-2 py-0.5 text-[10.5px] font-semibold shadow-xs transition ${
                    active
                      ? 'border-blue-700 bg-blue-700 text-white'
                      : 'border-slate-200/90 bg-white/90 text-slate-700 hover:border-blue-300'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Live Clipping Plane Control Bar */}
      {!compact && (
        <div className="border-t border-slate-200 bg-white px-2.5 py-2">
          <div className="flex flex-wrap items-center gap-1">
            <Scissors className="mr-0.5 h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
            {CUT_PRESETS.map((cp) => (
              <button
                key={cp.mode}
                type="button"
                onClick={() => setCut(cp.mode, cp.mode === 'half-quarter' ? 0 : cp.mode === 'full-front' ? 0 : cutOffset)}
                className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold transition ${
                  cutMode === cp.mode
                    ? 'border-blue-600 bg-blue-50 text-blue-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                }`}
              >
                {cp.label}
              </button>
            ))}
          </div>

          {cutMode !== 'none' && (
            <div className="mt-1.5 flex items-center gap-2 text-[11px] text-slate-600">
              <span className="font-medium shrink-0">Vị trí mặt phẳng cắt:</span>
              <input
                type="range"
                min={-80}
                max={80}
                value={Math.round(cutOffset * 100)}
                onChange={(e) => setCut(cutMode, Number(e.target.value) / 100)}
                aria-label="Vị trí mặt phẳng cắt 3D"
                className="flex-1"
              />
              <span className="font-mono-tech w-10 text-right font-semibold text-blue-700">
                {Math.round(cutOffset * 100)}%
              </span>
            </div>
          )}

          {solid.slicePlanes && solid.slicePlanes.length > 0 && (
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <span className="text-[10.5px] font-semibold text-slate-500">Mặt cắt bài:</span>
              {solid.slicePlanes.map((sp) => {
                const halfSize = sp.axis === 'x' ? solid.bounds[0] * 0.48 : solid.bounds[2] * 0.48;
                const normPos = Math.max(-0.9, Math.min(0.9, sp.position / Math.max(1, halfSize)));
                return (
                  <button
                    key={sp.label}
                    type="button"
                    onClick={() => setCut(sp.axis === 'x' ? 'slice-x' : 'slice-z', normPos)}
                    className="rounded border border-teal-300 bg-teal-50 px-2 py-0.5 text-[11px] font-bold text-teal-800 hover:bg-teal-100"
                  >
                    Cắt {sp.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
