import type { MistakeExercise } from '../../types/exercise';

export interface MistakeSceneSvgProps {
  exercise: MistakeExercise;
  showFixed: boolean;
  foundIds: string[];
  onClickHotspot: (id: string) => void;
  onClickWrong: () => void;
}

export function MistakeSceneSvg({
  exercise,
  showFixed,
  foundIds,
  onClickHotspot,
  onClickWrong,
}: MistakeSceneSvgProps) {
  const { svgWidth: w, svgHeight: h } = exercise;

  const renderStructured = () => {
    const spec = showFixed && exercise.fixedSpec ? exercise.fixedSpec : exercise.flawedSpec;
    if (!spec) return null;
    return (
      <g>
        {spec.hatches?.map((ht, i) => (
          <polygon
            key={`h_${i}`}
            points={ht.points.map((p) => p.join(',')).join(' ')}
            fill={ht.angle === 45 ? 'url(#err-h45)' : 'url(#err-hm45)'}
            stroke={ht.color ?? '#0f172a'}
            strokeWidth={0.8}
          />
        ))}
        {spec.circles?.map((c, i) => (
          <circle
            key={`c_${i}`}
            cx={c.cx}
            cy={c.cy}
            r={c.r}
            fill="none"
            stroke={c.color ?? '#0f172a'}
            strokeWidth={c.style === 'solid' ? 2.2 : 1.2}
            strokeDasharray={c.style === 'dashed' ? '6 4' : c.style === 'center' ? '12 4 2 4' : undefined}
          />
        ))}
        {spec.segments.map((s, i) => (
          <line
            key={`s_${i}`}
            x1={s.x1}
            y1={s.y1}
            x2={s.x2}
            y2={s.y2}
            stroke={s.color ?? '#0f172a'}
            strokeWidth={s.style === 'solid' ? 2.2 : s.style === 'dashed' ? 1.4 : 1}
            strokeDasharray={s.style === 'dashed' ? '6 4' : s.style === 'center' ? '12 4 2 4' : undefined}
          />
        ))}
        {spec.texts?.map((t, i) => (
          <text key={`t_${i}`} x={t.x} y={t.y} textAnchor="middle" fontSize={t.size ?? 12} fill={t.color ?? '#0f172a'} fontWeight={700}>
            {t.text}
          </text>
        ))}
      </g>
    );
  };

  const renderCuratedScene = () => {
    switch (exercise.sceneKey) {
      case 'saddle':
        return (
          <g>
            {/* Exact arc-bounded left and right hatched solid walls (R=75 centered at 230,220 -> meets x=190,270 at y=156.5) */}
            <path d="M 80 220 L 155 220 A 75 75 0 0 1 190 156.5 L 190 65 L 80 65 Z" fill="url(#err-h45)" stroke="#0f172a" strokeWidth={2.2} />
            <path d="M 380 220 L 305 220 A 75 75 0 0 0 270 156.5 L 270 65 L 380 65 Z" fill="url(#err-h45)" stroke="#0f172a" strokeWidth={2.2} />
            <line x1={190} y1={65} x2={270} y2={65} stroke="#0f172a" strokeWidth={2.2} />
            <line x1={230} y1={44} x2={230} y2={236} stroke="#334155" strokeWidth={1} strokeDasharray="12 4 2 4" />
            {showFixed ? (
              <path d="M 190 156.5 Q 230 134 270 156.5" fill="none" stroke="#047857" strokeWidth={3.2} />
            ) : (
              <line x1={190} y1={156.5} x2={270} y2={156.5} stroke="#0f172a" strokeWidth={2.4} />
            )}
            <text x={230} y={252} textAnchor="middle" fontSize={11.5} fill={showFixed ? '#047857' : '#334155'} fontWeight={600}>
              {showFixed ? 'Bản đúng: Đường cong yên ngựa giữa Ø20 và vòm R16!' : 'Hình cắt đứng khối H (vòm R16 giao lỗ Ø20)'}
            </text>
          </g>
        );
      case 'half-section':
        return (
          <g>
            {/* Outer box */}
            <rect x={110} y={60} width={240} height={160} fill="none" stroke="#0f172a" strokeWidth={2.2} />
            {/* Right half hatched wall */}
            <rect x={286} y={60} width={64} height={160} fill="url(#err-h45)" stroke="#0f172a" strokeWidth={1.6} />
            <line x1={286} y1={60} x2={286} y2={220} stroke="#0f172a" strokeWidth={2.2} />
            {/* Axis: wrong = thick solid; fixed = thin dash-dot */}
            {showFixed ? (
              <line x1={230} y1={40} x2={230} y2={238} stroke="#047857" strokeWidth={1.2} strokeDasharray="14 4 2 4" />
            ) : (
              <line x1={230} y1={52} x2={230} y2={228} stroke="#0f172a" strokeWidth={3.2} />
            )}
            {/* Left unsectioned half hidden lines (WRONG when kept!) */}
            {!showFixed && (
              <>
                <line x1={174} y1={60} x2={174} y2={220} stroke="#0f172a" strokeWidth={1.5} strokeDasharray="6 4" />
                <line x1={110} y1={145} x2={230} y2={145} stroke="#0f172a" strokeWidth={1.5} strokeDasharray="6 4" />
              </>
            )}
            <text x={170} y={48} textAnchor="middle" fontSize={11} fill="#475569" fontWeight={700}>½ CHIẾU</text>
            <text x={290} y={48} textAnchor="middle" fontSize={11} fill="#1d4ed8" fontWeight={700}>½ CẮT</text>
            <text x={230} y={256} textAnchor="middle" fontSize={11.5} fill={showFixed ? '#047857' : '#334155'} fontWeight={600}>
              {showFixed ? 'Bản đúng: Trục gạch-chấm mảnh & đã xóa nét đứt bên trái!' : 'Hình cắt bán phần P₃ (Tìm 2 lỗi sai)'}
            </text>
          </g>
        );
      case 'hatch-assembly':
        return (
          <g>
            <rect x={80} y={66} width={300} height={148} fill="none" stroke="#0f172a" strokeWidth={2.2} />
            {/* Part A left */}
            <rect x={80} y={66} width={116} height={148} fill="url(#err-h45)" stroke="#0f172a" strokeWidth={1.6} />
            {/* Center hole */}
            {!showFixed && <rect x={196} y={66} width={68} height={148} fill="url(#err-h45)" stroke="#0f172a" strokeWidth={1.6} />}
            {showFixed && <rect x={196} y={66} width={68} height={148} fill="#ffffff" stroke="#047857" strokeWidth={2} />}
            {/* Part B right (distinct contact line at x=264) */}
            <rect
              x={264}
              y={66}
              width={116}
              height={148}
              fill={showFixed ? 'url(#err-hm45-wide)' : 'url(#err-h45)'}
              stroke="#0f172a"
              strokeWidth={1.8}
            />
            <text x={138} y={54} textAnchor="middle" fontSize={11} fontWeight={700} fill="#0f172a">Chi tiết A</text>
            <text x={230} y={54} textAnchor="middle" fontSize={11} fontWeight={700} fill="#64748b">Lỗ rỗng</text>
            <text x={322} y={54} textAnchor="middle" fontSize={11} fontWeight={700} fill="#0f766e">Chi tiết B</text>
            <text x={230} y={248} textAnchor="middle" fontSize={11.5} fill={showFixed ? '#047857' : '#334155'} fontWeight={600}>
              {showFixed ? 'Bản đúng: Lỗ để trắng & Chi tiết B gạch ngược -45°!' : 'Bản vẽ lắp 2 chi tiết có lỗ giữa (Tìm 2 lỗi gạch!)'}
            </text>
          </g>
        );
      case 'solid-shaft':
        return (
          <g>
            {/* Outer housing */}
            <rect x={80} y={60} width={300} height={36} fill="url(#err-h45)" stroke="#0f172a" strokeWidth={2} />
            <rect x={80} y={180} width={300} height={36} fill="url(#err-h45)" stroke="#0f172a" strokeWidth={2} />
            {/* Solid shaft in middle */}
            <rect
              x={60}
              y={96}
              width={340}
              height={84}
              fill={showFixed ? '#f8fafc' : 'url(#err-h45)'}
              stroke="#0f172a"
              strokeWidth={2.4}
            />
            <line x1={40} y1={138} x2={420} y2={138} stroke="#334155" strokeWidth={1.1} strokeDasharray="14 4 2 4" />
            <text x={230} y={142} textAnchor="middle" fontSize={12} fontWeight={700} fill={showFixed ? '#047857' : '#0f172a'}>
              {showFixed ? 'TRỤC ĐẶC (GIỮ NGUYÊN — KHÔNG GẠCH)' : 'TRỤC ĐẶC'}
            </text>
            <text x={230} y={248} textAnchor="middle" fontSize={11.5} fill={showFixed ? '#047857' : '#334155'} fontWeight={600}>
              {showFixed ? 'Bản đúng: Chỉ gạch vỏ gối đỡ, để nguyên trục đặc!' : 'Hình cắt lắp qua trục đặc (Click vùng sai quy ước)'}
            </text>
          </g>
        );
      case 'dim-errors':
        return (
          <g>
            <circle cx={230} cy={138} r={66} fill="none" stroke="#0f172a" strokeWidth={2.2} />
            <line x1={138} y1={138} x2={322} y2={138} stroke="#334155" strokeWidth={1} strokeDasharray="14 4 2 4" />
            <line x1={230} y1={46} x2={230} y2={230} stroke="#334155" strokeWidth={1} strokeDasharray="14 4 2 4" />
            {showFixed ? (
              <g>
                <line x1={164} y1={226} x2={296} y2={226} stroke="#047857" strokeWidth={1.3} />
                <line x1={164} y1={138} x2={164} y2={232} stroke="#047857" strokeWidth={1} />
                <line x1={296} y1={138} x2={296} y2={232} stroke="#047857" strokeWidth={1} />
                <polygon points="164,226 174,223 174,229" fill="#047857" />
                <polygon points="296,226 286,223 286,229" fill="#047857" />
                <rect x={210} y={208} width={40} height={16} fill="#ffffff" />
                <text x={230} y={221} textAnchor="middle" fontSize={13} fontWeight={800} fill="#047857" className="font-mono-tech">Ø40</text>
              </g>
            ) : (
              <g>
                <line x1={164} y1={118} x2={296} y2={118} stroke="#0f172a" strokeWidth={1.6} />
                <polygon points="164,118 180,108 180,128" fill="#0f172a" />
                <polygon points="296,118 280,108 280,128" fill="#0f172a" />
                <text x={230} y={125} textAnchor="middle" fontSize={26} fontWeight={800} fill="#0f172a" className="font-mono-tech">40</text>
              </g>
            )}
            <text x={230} y={258} textAnchor="middle" fontSize={11.5} fill={showFixed ? '#047857' : '#334155'} fontWeight={600}>
              {showFixed ? 'Bản đúng: Mũi tên 3:1, chữ rõ thoáng, có tiền tố Ø!' : 'Kiểm tra cách ghi kích thước đường tròn này!'}
            </text>
          </g>
        );
      case 'dim-chain':
        return (
          <g>
            <rect x={90} y={76} width={280} height={100} fill="none" stroke="#0f172a" strokeWidth={2.2} />
            <circle cx={256} cy={126} r={22} fill="none" stroke="#0f172a" strokeWidth={2} />
            <line x1={226} y1={126} x2={286} y2={126} stroke="#334155" strokeWidth={1} strokeDasharray="10 3 2 3" />
            <line x1={256} y1={96} x2={256} y2={156} stroke="#334155" strokeWidth={1} strokeDasharray="10 3 2 3" />
            {/* Closed redundant bottom chain */}
            <line x1={90} y1={202} x2={370} y2={202} stroke={showFixed ? '#047857' : '#0f172a'} strokeWidth={1.2} />
            <line x1={90} y1={176} x2={90} y2={236} stroke="#64748b" strokeWidth={0.9} />
            <line x1={180} y1={176} x2={180} y2={208} stroke="#64748b" strokeWidth={0.9} />
            <line x1={280} y1={176} x2={280} y2={208} stroke="#64748b" strokeWidth={0.9} />
            <line x1={370} y1={176} x2={370} y2={236} stroke="#64748b" strokeWidth={0.9} />
            <text x={135} y={197} textAnchor="middle" fontSize={11} fontWeight={700}>25</text>
            <text x={230} y={197} textAnchor="middle" fontSize={11} fontWeight={700}>30</text>
            <text x={325} y={197} textAnchor="middle" fontSize={11} fontWeight={700} fill={showFixed ? '#047857' : '#0f172a'}>
              {showFixed ? '(bỏ dư)' : '25'}
            </text>
            {/* Total 80 */}
            <line x1={90} y1={228} x2={370} y2={228} stroke="#0f172a" strokeWidth={1.3} />
            <text x={230} y={224} textAnchor="middle" fontSize={11.5} fontWeight={800}>80</text>
            {/* Missing location dim shown when fixed */}
            {showFixed && (
              <>
                <line x1={90} y1={56} x2={256} y2={56} stroke="#0f766e" strokeWidth={1.6} />
                <line x1={256} y1={50} x2={256} y2={96} stroke="#0f766e" strokeWidth={0.9} strokeDasharray="3 2" />
                <text x={173} y={51} textAnchor="middle" fontSize={11} fontWeight={800} fill="#0f766e">48 (Định vị!)</text>
              </>
            )}
            <text x={230} y={258} textAnchor="middle" fontSize={11.5} fill={showFixed ? '#047857' : '#334155'} fontWeight={600}>
              {showFixed ? 'Bản đúng: Đã thêm định vị 48 & bỏ đoạn chuỗi dư!' : 'Tìm 2 lỗi về Định vị & Chuỗi kích thước khép kín'}
            </text>
          </g>
        );
      default:
        return renderStructured();
    }
  };

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="h-auto w-full rounded-xl border border-slate-200 bg-white shadow-xs"
      onClick={() => !showFixed && onClickWrong()}
    >
      <defs>
        <pattern id="err-h45" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="8" stroke="#0f172a" strokeWidth="1.05" />
        </pattern>
        <pattern id="err-hm45" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
          <line x1="0" y1="0" x2="0" y2="8" stroke="#0f766e" strokeWidth="1.05" />
        </pattern>
        <pattern id="err-hm45-wide" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
          <line x1="0" y1="0" x2="0" y2="13" stroke="#0f766e" strokeWidth="1.2" />
        </pattern>
      </defs>

      {exercise.sceneKey ? renderCuratedScene() : renderStructured()}

      {/* Clickable hotspot circles */}
      {!showFixed &&
        exercise.hotspots.map((hs) => {
          const found = foundIds.includes(hs.id);
          return (
            <g
              key={hs.id}
              className="cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                onClickHotspot(hs.id);
              }}
            >
              <circle
                cx={hs.x}
                cy={hs.y}
                r={hs.radius}
                fill={found ? 'rgba(180, 83, 9, 0.16)' : 'rgba(29, 78, 216, 0.01)'}
                stroke={found ? '#b45309' : 'transparent'}
                strokeWidth={found ? 2.4 : 0}
                strokeDasharray={found ? '5 3' : undefined}
              />
              {found && (
                <>
                  <circle cx={hs.x + hs.radius * 0.72} cy={hs.y - hs.radius * 0.72} r={10} fill="#b45309" />
                  <text
                    x={hs.x + hs.radius * 0.72}
                    y={hs.y - hs.radius * 0.72 + 4}
                    textAnchor="middle"
                    fontSize={12}
                    fontWeight={800}
                    fill="#ffffff"
                  >
                    !
                  </text>
                </>
              )}
            </g>
          );
        })}
    </svg>
  );
}
