import { useState } from 'react';
import { Eye, PenTool, Sparkles } from 'lucide-react';
import type { BlueprintSpec } from '../../types/drafting';
import type { TwinCutExercise } from '../../types/exercise';

export interface TwinComparisonPanelProps {
  exercise: TwinCutExercise;
  activeSide: 'left' | 'right';
  onSelectSide: (side: 'left' | 'right') => void;
  onPracticeSide: (side: 'left' | 'right') => void;
  hoveredFeatureId?: string | null;
  onHoverFeature?: (id: string | null) => void;
}

function TwinSvgCard({
  blueprint,
  label,
  tag,
  accent,
  active,
  ghostOpacity,
  onSelect,
  onPractice,
}: {
  blueprint: BlueprintSpec;
  label: string;
  tag: string;
  accent: 'slate' | 'blue';
  active: boolean;
  ghostOpacity: number;
  onSelect: () => void;
  onPractice: () => void;
}) {
  const isBlue = accent === 'blue';
  return (
    <div
      onClick={onSelect}
      className={`flex min-h-0 flex-1 cursor-pointer flex-col rounded-xl border bg-white p-3 transition ${
        active
          ? isBlue
            ? 'border-blue-600 ring-2 ring-blue-100'
            : 'border-slate-800 ring-2 ring-slate-200'
          : 'border-slate-200 hover:border-slate-300'
      }`}
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <h3 className="truncate text-xs font-bold text-slate-900">{label}</h3>
            {active && (
              <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                Đang xem 3D
              </span>
            )}
          </div>
          <span
            className={`mt-0.5 inline-block rounded px-1.5 py-0.5 text-[10.5px] font-semibold ${
              isBlue ? 'bg-blue-50 text-blue-800' : 'bg-slate-100 text-slate-700'
            }`}
          >
            {tag}
          </span>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onPractice();
          }}
          className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
            isBlue
              ? 'bg-blue-700 text-white hover:bg-blue-800'
              : 'bg-slate-800 text-white hover:bg-slate-900'
          }`}
        >
          <PenTool className="h-3 w-3" aria-hidden="true" />
          Tập vẽ
        </button>
      </div>

      <div className="drafting-paper flex min-h-0 flex-1 items-center justify-center rounded-lg border border-slate-200 p-2">
        <svg
          viewBox={`0 0 ${blueprint.width} ${blueprint.height}`}
          className="h-full max-h-[420px] w-full"
          preserveAspectRatio="xMidYMid meet"
        >
          {/* Axes & 45° miter line */}
          {blueprint.axesOrigin && (
            <g>
              <line
                x1={Math.max(12, blueprint.axesOrigin.x - (blueprint.axisExtent ?? 220))}
                y1={blueprint.axesOrigin.y}
                x2={Math.min(blueprint.width - 12, blueprint.axesOrigin.x + (blueprint.axisExtent ?? 220))}
                y2={blueprint.axesOrigin.y}
                stroke="#cbd5e1"
                strokeWidth={1}
              />
              <line
                x1={blueprint.axesOrigin.x}
                y1={Math.max(12, blueprint.axesOrigin.y - (blueprint.axisExtent ?? 220))}
                x2={blueprint.axesOrigin.x}
                y2={Math.min(blueprint.height - 12, blueprint.axesOrigin.y + (blueprint.axisExtent ?? 220))}
                stroke="#cbd5e1"
                strokeWidth={1}
              />
              {blueprint.showMiterLine && (
                <line
                  x1={blueprint.axesOrigin.x}
                  y1={blueprint.axesOrigin.y}
                  x2={
                    blueprint.axesOrigin.x +
                    Math.min(
                      blueprint.width - blueprint.axesOrigin.x - 16,
                      blueprint.height - blueprint.axesOrigin.y - 16,
                    )
                  }
                  y2={
                    blueprint.axesOrigin.y +
                    Math.min(
                      blueprint.width - blueprint.axesOrigin.x - 16,
                      blueprint.height - blueprint.axesOrigin.y - 16,
                    )
                  }
                  stroke="#0f766e"
                  strokeWidth={1.2}
                  strokeDasharray="5 3"
                />
              )}
            </g>
          )}

          {/* View labels & target frame */}
          {blueprint.views.map((v) => (
            <g key={v.id}>
              {v.isTarget && (
                <rect
                  x={v.x - 4}
                  y={v.y - 4}
                  width={v.width + 8}
                  height={v.height + 8}
                  fill="rgba(239, 246, 255, 0.45)"
                  stroke="#93c5fd"
                  strokeWidth={1}
                  strokeDasharray="4 3"
                  rx={4}
                />
              )}
              <text
                x={v.x}
                y={v.y - 9}
                fontSize={10.5}
                fontWeight={700}
                fill={v.isTarget ? '#1d4ed8' : '#475569'}
              >
                {v.id}
              </text>
            </g>
          ))}

          {/* Given P1 & P2 projections */}
          {blueprint.givenSegments.map((s, i) => (
            <line
              key={`g_${i}`}
              x1={s.x1}
              y1={s.y1}
              x2={s.x2}
              y2={s.y2}
              stroke={s.style === 'dashed' ? '#b45309' : '#0f172a'}
              strokeWidth={s.style === 'dashed' ? 1.3 : 2}
              strokeDasharray={s.style === 'dashed' ? '5 3' : undefined}
              strokeLinecap="round"
            />
          ))}

          {/* Synchronized P3 Solution Ghost Overlay */}
          {ghostOpacity > 0 && (
            <g opacity={ghostOpacity / 100}>
              {blueprint.solutionSegments.map((s, i) => (
                <line
                  key={`s_${i}`}
                  x1={s.x1}
                  y1={s.y1}
                  x2={s.x2}
                  y2={s.y2}
                  stroke={s.style === 'dashed' ? '#d97706' : isBlue ? '#1d4ed8' : '#0f766e'}
                  strokeWidth={s.style === 'dashed' ? 1.5 : 2.3}
                  strokeDasharray={s.style === 'dashed' ? '5 3' : undefined}
                  strokeLinecap="round"
                />
              ))}
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}

export function TwinComparisonPanel({
  exercise,
  activeSide,
  onSelectSide,
  onPracticeSide,
}: TwinComparisonPanelProps) {
  const [ghostOpacity, setGhostOpacity] = useState(85);

  return (
    <div className="scroller flex h-full min-h-0 flex-col gap-3 overflow-y-auto bg-slate-50 p-3">
      {/* Synchronized Ghost Overlay Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs">
        <div className="flex items-center gap-1.5 font-semibold text-slate-800">
          <Sparkles className="h-4 w-4 text-teal-700" aria-hidden="true" />
          <span>So sánh song song: Đa diện (nét thẳng) ↔ Tròn xoay (cung cong)</span>
        </div>
        <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-slate-700">
          <Eye className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
          <span className="font-medium">Đáp án P₃ đồng bộ</span>
          <input
            id="twin-ghost-slider"
            name="twin-ghost-slider"
            type="range"
            min={0}
            max={100}
            value={ghostOpacity}
            onChange={(e) => setGhostOpacity(Number(e.target.value))}
            aria-label="Độ mờ đáp án P₃ song song"
            className="w-24"
          />
          <span className="font-mono-tech w-8 text-right font-bold text-blue-700">
            {ghostOpacity}%
          </span>
        </label>
      </div>

      {/* Side-by-Side Blueprint Cards */}
      <div className="grid min-h-0 flex-1 gap-3 md:grid-cols-2">
        <TwinSvgCard
          blueprint={exercise.leftBlueprint}
          label={exercise.leftLabel}
          tag={exercise.leftTag}
          accent="slate"
          active={activeSide === 'left'}
          ghostOpacity={ghostOpacity}
          onSelect={() => onSelectSide('left')}
          onPractice={() => onPracticeSide('left')}
        />
        <TwinSvgCard
          blueprint={exercise.rightBlueprint}
          label={exercise.rightLabel}
          tag={exercise.rightTag}
          accent="blue"
          active={activeSide === 'right'}
          ghostOpacity={ghostOpacity}
          onSelect={() => onSelectSide('right')}
          onPractice={() => onPracticeSide('right')}
        />
      </div>

      {/* Contrast Takeaway Strip */}
      <div className="rounded-xl border border-teal-200 bg-teal-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-teal-950">
        <strong>Điểm mấu chốt cần nhớ: </strong>
        {exercise.comparisonNoteVi}
      </div>
    </div>
  );
}
