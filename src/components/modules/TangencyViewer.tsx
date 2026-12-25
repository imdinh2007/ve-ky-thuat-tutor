import { useState } from 'react';
import { ChevronLeft, ChevronRight, Eye, EyeOff } from 'lucide-react';
import type { TangencyExercise } from '../../types/exercise';

export function TangencyViewer({ exercise }: { exercise: TangencyExercise }) {
  const [step, setStep] = useState(exercise.steps.length);
  const [showConstruction, setShowConstruction] = useState(true);

  const cur = exercise.steps[Math.min(step, exercise.steps.length) - 1];

  const renderHookSvg = () => {
    // Upper eye O1 at (210, 88), R26 / Ø30; Lower hook O2 at (210+20*s, 88+104*s)
    const s = 1.95;
    const o1x = 200;
    const o1y = 92;
    const o2x = o1x + 20 * s;
    const o2y = o1y + 104 * s;
    const rEyeIn = 15 * s;
    const rEyeOut = 26 * s;
    const rHookIn = 46 * s;
    const rHookOut = 84 * s;
    const r22 = 22 * s;
    const r12 = 12 * s;

    // Exact external tangent circle O3 for R22 touching R26 and R84 on LEFT side
    const d12 = Math.hypot(o2x - o1x, o2y - o1y);
    const R1 = rEyeOut + r22;
    const R2 = rHookOut + r22;
    const a = (R1 * R1 - R2 * R2 + d12 * d12) / (2 * d12);
    const h = Math.sqrt(Math.max(0, R1 * R1 - a * a));
    const ex = (o2x - o1x) / d12;
    const ey = (o2y - o1y) / d12;
    // Pick left side center
    const o3x = o1x + a * ex - h * ey;
    const o3y = o1y + a * ey + h * ex;
    const t22_1x = o1x + (o3x - o1x) * (rEyeOut / R1);
    const t22_1y = o1y + (o3y - o1y) * (rEyeOut / R1);
    const t22_2x = o2x + (o3x - o2x) * (rHookOut / R2);
    const t22_2y = o2y + (o3y - o2y) * (rHookOut / R2);

    // 30 deg points A (on R46) and B (on R26)
    const ang30 = (30 * Math.PI) / 180;
    const bx = o1x + rEyeOut * Math.cos(ang30);
    const by = o1y + rEyeOut * Math.sin(ang30);
    const ax = o2x - rHookIn * Math.cos(ang30);
    const ay = o2y - rHookIn * Math.sin(ang30);
    // Point C on R46 & C' on R84 at +30 deg down-right
    const cx = o2x + rHookIn * Math.cos(ang30);
    const cy = o2y + rHookIn * Math.sin(ang30);
    const cpx = o2x + rHookOut * Math.cos(ang30);
    const cpy = o2y + rHookOut * Math.sin(ang30);
    // R12 center placed tangent near right tip (approx along direction +30° up-right perpendicular to CC')
    const o4x = o2x + (rHookOut - r12) * Math.cos(-0.22);
    const o4y = o2y + (rHookOut - r12) * Math.sin(-0.22);

    const hl = (sIdx: number) => step === sIdx;

    return (
      <svg viewBox="0 0 500 500" className="h-auto max-h-[540px] w-full rounded-xl border border-slate-200 bg-white">
        {/* Step 1: Centerlines */}
        {step >= 1 && (
          <g stroke={hl(1) ? '#1d4ed8' : '#334155'} strokeWidth={hl(1) ? 1.6 : 0.9} strokeDasharray="12 4 2 4">
            <line x1={o1x - 90} y1={o1y} x2={o1x + 90} y2={o1y} />
            <line x1={o1x} y1={24} x2={o1x} y2={o2y + 40} />
            <line x1={o2x - 185} y1={o2y} x2={o2x + 190} y2={o2y} />
            <line x1={o2x} y1={o1y + 40} x2={o2x} y2={o2y + 185} />
          </g>
        )}

        {/* Construction dimensions & arcs */}
        {showConstruction && step >= 1 && (
          <g fontSize={11} fontWeight={700} fill="#0f766e" className="font-mono-tech">
            <line x1={96} y1={o1y} x2={96} y2={o2y} stroke="#0f766e" strokeWidth={0.9} />
            <text x={74} y={(o1y + o2y) / 2}>104</text>
            <line x1={o1x} y1={o2y - 34} x2={o2x} y2={o2y - 34} stroke="#0f766e" strokeWidth={0.9} />
            <text x={(o1x + o2x) / 2 - 6} y={o2y - 38}>20</text>
          </g>
        )}

        {/* Step 2: Base circles R26, Ø30, R46, R84 */}
        {step >= 2 && (
          <g fill="none">
            <circle cx={o1x} cy={o1y} r={rEyeIn} stroke={step >= 6 ? '#0f172a' : hl(2) ? '#1d4ed8' : '#334155'} strokeWidth={step >= 6 ? 2.4 : 1.5} />
            <circle cx={o1x} cy={o1y} r={rEyeOut} stroke={showConstruction ? '#94a3b8' : 'none'} strokeDasharray="5 3" strokeWidth={1.1} />
            <circle cx={o2x} cy={o2y} r={rHookIn} stroke={showConstruction ? '#94a3b8' : 'none'} strokeDasharray="5 3" strokeWidth={1.1} />
            <circle cx={o2x} cy={o2y} r={rHookOut} stroke={showConstruction ? '#94a3b8' : 'none'} strokeDasharray="5 3" strokeWidth={1.1} />
            {hl(2) && (
              <g fontSize={11} fontWeight={700} fill="#1d4ed8" className="font-mono-tech">
                <text x={o1x - 52} y={o1y - 42}>R26 / Ø30</text>
                <text x={o2x - 68} y={o2y + 42}>R46</text>
                <text x={o2x - 20} y={o2y + rHookOut + 16}>R84</text>
              </g>
            )}
          </g>
        )}

        {/* Step 3: Tangent line AB & C-C' */}
        {step >= 3 && (
          <g>
            <line x1={ax} y1={ay} x2={bx} y2={by} stroke={step >= 6 ? '#0f172a' : '#1d4ed8'} strokeWidth={step >= 6 ? 2.4 : 2} />
            <line x1={o2x} y1={o2y} x2={cpx + 12} y2={cpy + 7} stroke="#0f766e" strokeWidth={1.1} strokeDasharray="4 3" />
            <circle cx={ax} cy={ay} r={3.5} fill="#b45309" />
            <circle cx={bx} cy={by} r={3.5} fill="#b45309" />
            <circle cx={cx} cy={cy} r={3.5} fill="#b45309" />
            <circle cx={cpx} cy={cpy} r={3.5} fill="#b45309" />
            <text x={ax - 12} y={ay + 12} fontSize={11} fontWeight={800} fill="#b45309">A</text>
            <text x={bx + 6} y={by + 12} fontSize={11} fontWeight={800} fill="#b45309">B</text>
            <text x={cx - 2} y={cy + 15} fontSize={11} fontWeight={800} fill="#b45309">C</text>
            <text x={cpx + 8} y={cpy + 12} fontSize={11} fontWeight={800} fill="#b45309">C&apos;</text>
          </g>
        )}

        {/* Step 4: R22 external tangent construction */}
        {step >= 4 && (
          <g>
            {showConstruction && (
              <>
                <line x1={o3x} y1={o3y} x2={o1x} y2={o1y} stroke="#0f766e" strokeWidth={1} strokeDasharray="4 3" />
                <line x1={o3x} y1={o3y} x2={o2x} y2={o2y} stroke="#0f766e" strokeWidth={1} strokeDasharray="4 3" />
                <circle cx={o3x} cy={o3y} r={4} fill="#0f766e" />
                <text x={o3x - 28} y={o3y - 6} fontSize={11} fontWeight={800} fill="#0f766e">O₃ (R22)</text>
              </>
            )}
            <circle cx={t22_1x} cy={t22_1y} r={3.5} fill="#b45309" />
            <circle cx={t22_2x} cy={t22_2y} r={3.5} fill="#b45309" />
            <path
              d={`M ${t22_1x} ${t22_1y} A ${r22} ${r22} 0 0 0 ${t22_2x} ${t22_2y}`}
              fill="none"
              stroke={step >= 6 ? '#0f172a' : '#1d4ed8'}
              strokeWidth={step >= 6 ? 2.4 : 2.6}
            />
          </g>
        )}

        {/* Step 5: R12 internal tangent tip */}
        {step >= 5 && (
          <g>
            {showConstruction && (
              <>
                <circle cx={o4x} cy={o4y} r={3.5} fill="#0f766e" />
                <text x={o4x - 16} y={o4y - 10} fontSize={11} fontWeight={800} fill="#0f766e">O₄ (R12)</text>
              </>
            )}
            <circle cx={o4x} cy={o4y} r={r12} fill="none" stroke={step >= 6 ? '#0f172a' : '#1d4ed8'} strokeWidth={hl(5) ? 2.6 : 1.5} strokeDasharray={step >= 6 ? undefined : '4 2'} />
          </g>
        )}

        {/* Step 6: Final bold profile highlight */}
        {step >= 6 && (
          <g fill="none" stroke="#0f172a" strokeWidth={2.8} strokeLinecap="round">
            <path d={`M ${t22_1x} ${t22_1y} A ${rEyeOut} ${rEyeOut} 0 1 1 ${bx} ${by}`} />
            <path d={`M ${ax} ${ay} A ${rHookIn} ${rHookIn} 0 1 0 ${cx} ${cy}`} />
            <path d={`M ${t22_2x} ${t22_2y} A ${rHookOut} ${rHookOut} 0 1 0 ${cpx} ${cpy}`} />
          </g>
        )}
      </svg>
    );
  };

  const renderFanSvg = () => {
    const cx = 250;
    const cy = 170;
    const s = 1.95; // 134*1.95 ≈ 261
    const rOut = 67 * s;
    const rIn = 56 * s;
    const rPitch = 31 * s;
    const rHub = 8 * s;
    const baseY = cy + 165 * s;
    const neckHalf = 25 * s;
    const baseHalf = 67 * s;
    const recessHalf = 39 * s;
    const apexY = baseY - 35 * s;
    const tan15 = Math.tan((75 * Math.PI) / 180);

    return (
      <svg viewBox="0 0 500 540" className="h-auto max-h-[560px] w-full rounded-xl border border-slate-200 bg-white">
        {/* Step 1: Axes & concentric circles */}
        <g stroke="#334155" strokeWidth={0.9} strokeDasharray="12 4 2 4">
          <line x1={cx} y1={24} x2={cx} y2={baseY + 20} />
          <line x1={cx - rOut - 24} y1={cy} x2={cx + rOut + 24} y2={cy} />
        </g>

        {step >= 1 && (
          <g fill="none">
            <circle cx={cx} cy={cy} r={rOut} stroke="#0f172a" strokeWidth={step >= 7 ? 2.5 : 1.6} />
            <circle cx={cx} cy={cy} r={rIn} stroke="#0f172a" strokeWidth={step >= 7 ? 2 : 1.4} />
            <circle cx={cx} cy={cy} r={rPitch} stroke="#0f766e" strokeWidth={1.1} strokeDasharray="6 3" />
            <circle cx={cx} cy={cy} r={rHub} stroke="#0f172a" strokeWidth={1.8} />
            {showConstruction && (
              <g fontSize={10.5} fontWeight={700} fill="#0f766e" className="font-mono-tech">
                <text x={cx - rOut - 34} y={cy + 4}>Ø134</text>
                <text x={cx + rPitch + 4} y={cy - 10}>Ø62</text>
                <text x={cx + 12} y={cy - rIn + 14}>R56</text>
              </g>
            )}
          </g>
        )}

        {/* Step 2 & 3: 3 fan blades spaced 120° */}
        {step >= 2 && (
          <g>
            {[0, 120, 240].map((deg) => (
                <g key={deg} transform={`rotate(${deg} ${cx} ${cy})`}>
                  {showConstruction && (
                    <>
                      <line x1={cx} y1={cy} x2={cx} y2={cy - rIn} stroke="#0f766e" strokeWidth={0.85} strokeDasharray="4 3" />
                      <circle cx={cx} cy={cy - rPitch} r={3.2} fill="#b45309" />
                    </>
                  )}
                  <path
                    d={`M ${cx} ${cy - rHub} C ${cx - 26 * s} ${cy - 22 * s}, ${cx - 18 * s} ${cy - 52 * s}, ${cx + 6 * s} ${cy - 53 * s} ${step >= 3 ? `A ${11 * s} ${11 * s} 0 0 1 ${cx + 22 * s} ${cy - 40 * s}` : ''} C ${cx + 16 * s} ${cy - 24 * s}, ${cx + 14 * s} ${cy - 14 * s}, ${cx + 4 * s} ${cy - rHub}`}
                    fill={step >= 7 ? 'rgba(226, 232, 240, 0.32)' : 'none'}
                    stroke={step >= 7 ? '#0f172a' : '#1d4ed8'}
                    strokeWidth={step >= 7 ? 2.2 : 1.9}
                  />
                  {deg === 0 && step >= 3 && showConstruction && (
                    <circle cx={cx + 13 * s} cy={cy - 43 * s} r={3} fill="#1d4ed8" />
                  )}
                </g>
            ))}
            {showConstruction && (
              <text x={cx + 4} y={cy - rPitch - 44} fontSize={10} fontWeight={700} fill="#1d4ed8" className="font-mono-tech">
                3× (R25 / R28 / R11)
              </text>
            )}
          </g>
        )}

        {/* Step 4–6: Stand neck 50, 75° slope, R15, R12, base 134, recess 78×5 */}
        {step >= 4 && (
          <g fill="none" stroke={step >= 7 ? '#0f172a' : '#1d4ed8'} strokeWidth={step >= 7 ? 2.4 : 1.8}>
            {/* Neck walls */}
            <line x1={cx - neckHalf} y1={cy + rOut - 6} x2={cx - neckHalf} y2={apexY - 12} />
            <line x1={cx + neckHalf} y1={cy + rOut - 6} x2={cx + neckHalf} y2={apexY - 12} />
            {/* 75° slope guides */}
            {showConstruction && (
              <>
                <line x1={cx} y1={apexY} x2={cx - baseHalf} y2={apexY + baseHalf / tan15} stroke="#0f766e" strokeWidth={1.1} strokeDasharray="4 3" />
                <line x1={cx} y1={apexY} x2={cx + baseHalf} y2={apexY + baseHalf / tan15} stroke="#0f766e" strokeWidth={1.1} strokeDasharray="4 3" />
                <text x={cx + 12} y={apexY + 26} fontSize={10.5} fontWeight={700} fill="#0f766e" className="font-mono-tech" stroke="none">75°</text>
                <text x={cx + 4} y={apexY - 22} fontSize={10.5} fontWeight={700} fill="#0f766e" className="font-mono-tech" stroke="none">50</text>
              </>
            )}
            {/* Complete outer base with R15 / R12 smooth blends */}
            {step >= 5 && (
              <path
                d={`M ${cx - neckHalf} ${apexY - 12} Q ${cx - neckHalf} ${apexY + 4} ${cx - neckHalf - 16} ${apexY + 10} L ${cx - baseHalf + 14} ${baseY - 24} ${
                  step >= 6
                    ? `Q ${cx - baseHalf} ${baseY - 20} ${cx - baseHalf} ${baseY - 6} L ${cx - baseHalf} ${baseY} L ${cx - recessHalf} ${baseY} L ${cx - recessHalf} ${baseY - 5 * s} L ${cx + recessHalf} ${baseY - 5 * s} L ${cx + recessHalf} ${baseY} L ${cx + baseHalf} ${baseY} L ${cx + baseHalf} ${baseY - 6} Q ${cx + baseHalf} ${baseY - 20} ${cx + baseHalf - 14} ${baseY - 24}`
                    : ''
                } L ${cx + neckHalf + 16} ${apexY + 10} Q ${cx + neckHalf} ${apexY + 4} ${cx + neckHalf} ${apexY - 12}`}
              />
            )}
          </g>
        )}

        {/* Base dimensions */}
        {showConstruction && step >= 4 && (
          <g fontSize={10.5} fontWeight={700} fill="#475569" className="font-mono-tech">
            <text x={cx} y={baseY + 22} textAnchor="middle">134 (Rãnh gầm 78×5)</text>
            <text x={cx + baseHalf + 16} y={(cy + baseY) / 2}>165</text>
            <text x={cx - neckHalf - 46} y={apexY + 4}>R15</text>
            <text x={cx - baseHalf - 28} y={baseY - 10}>R12</text>
          </g>
        )}
      </svg>
    );
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-y-auto p-4 scroller">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5">
        <div>
          <h3 className="text-sm font-bold text-slate-900">{exercise.title}</h3>
          <p className="text-xs text-slate-500">{exercise.sourceLabel}</p>
        </div>
        <button
          type="button"
          onClick={() => setShowConstruction((v) => !v)}
          className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
        >
          {showConstruction ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
          {showConstruction ? 'Ẩn nét dựng & tiếp điểm' : 'Hiện nét dựng & tiếp điểm'}
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-3">
          {exercise.tangencyType === 'hook' ? renderHookSvg() : renderFanSvg()}
        </div>

        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50/70 p-3">
            <button
              type="button"
              disabled={step <= 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="flex items-center gap-1 rounded-lg border border-blue-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-blue-800 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" /> Bước trước
            </button>
            <span className="font-mono-tech text-xs font-bold text-blue-900">
              Bước {step} / {exercise.steps.length}
            </span>
            <button
              type="button"
              disabled={step >= exercise.steps.length}
              onClick={() => setStep((s) => Math.min(exercise.steps.length, s + 1))}
              className="flex items-center gap-1 rounded-lg bg-blue-700 px-2.5 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
            >
              Bước tiếp <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {cur && (
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
              <span className="rounded bg-teal-50 px-2 py-0.5 text-[10.5px] font-bold text-teal-800">
                Đang xem Bước {cur.step}
              </span>
              <h4 className="mt-1.5 text-sm font-bold text-slate-900">{cur.title}</h4>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{cur.detailVi}</p>
            </div>
          )}

          <div className="space-y-1.5">
            {exercise.steps.map((st) => (
              <button
                key={st.step}
                type="button"
                onClick={() => setStep(st.step)}
                className={`flex w-full items-start gap-2.5 rounded-lg border px-3 py-2 text-left text-xs transition ${
                  step === st.step
                    ? 'border-blue-500 bg-blue-50 text-blue-950'
                    : step > st.step
                      ? 'border-emerald-200 bg-emerald-50/40 text-slate-700'
                      : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                }`}
              >
                <span className="font-mono-tech mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-900/5 text-[10.5px] font-bold">
                  {st.step}
                </span>
                <div>
                  <div className="font-semibold">{st.title}</div>
                  {step === st.step && <p className="mt-0.5 text-[11px] opacity-85">{st.detailVi}</p>}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
