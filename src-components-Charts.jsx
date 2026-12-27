import React, { useState } from 'react';

const STAGE_CHEVRON_COLORS = {
  'Fresh Lead': '#1E3A8A',
  'Contacted': '#1D4ED8',
  'Qualified Lead': '#2563EB',
  'Visit Booked': '#3B82F6',
  'Visit Completed': '#4F6DF5',
  'Under Negotiation': '#6384F6',
  'Cold Leads': '#7DA2F9',
  'Others': '#A3C0FC',
  'Sales': '#10B981',
  'Rejected': '#DC4C55',
};

function fmtCompact(n) {
  const num = Number(n || 0);
  if (num >= 1000) return `${(num / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(num);
}

function niceAxisTicks(rawMax, steps = 4) {
  const m = Math.max(1, Number(rawMax || 0));
  if (m <= steps) {
    return {
      maxY: Math.max(steps, m),
      ticks: Array.from({ length: steps + 1 }, (_, i) => Math.round((Math.max(steps, m) / steps) * (steps - i))),
    };
  }
  const roughStep = m / steps;
  const pow = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const norm = roughStep / pow;
  const niceNorm = norm <= 1 ? 1 : norm <= 1.5 ? 1.5 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 3 ? 3 : norm <= 5 ? 5 : norm <= 7.5 ? 7.5 : 10;
  const step = Math.max(1, Math.ceil(niceNorm * pow));
  const maxY = step * steps;
  const ticks = Array.from({ length: steps + 1 }, (_, i) => step * (steps - i));
  return { maxY, ticks };
}

/**
 * Exact connected chevron-arrow Sales Pipeline strip seen in Antoc Dashboard (1080p).
 */
export function PipelineFunnelStrip({ pipeline = [], onStageClick }) {
  return (
    <div className="w-full overflow-x-auto pb-1">
      <div className="flex items-stretch min-w-[780px]">
        {pipeline.map((st, idx) => {
          const isFirst = idx === 0;
          const isLast = idx === pipeline.length - 1;
          const bg = STAGE_CHEVRON_COLORS[st.key] || st.color || '#2563EB';
          const clipPath = isFirst
            ? 'polygon(0 0, calc(100% - 12px) 0, 100% 50%, calc(100% - 12px) 100%, 0 100%)'
            : isLast
              ? 'polygon(0 0, calc(100% - 12px) 0, 100% 50%, calc(100% - 12px) 100%, 0 100%, 12px 50%)'
              : 'polygon(0 0, calc(100% - 12px) 0, 100% 50%, calc(100% - 12px) 100%, 0 100%, 12px 50%)';

          return (
            <button
              key={st.key}
              onClick={() => onStageClick && onStageClick(st.key)}
              style={{
                backgroundColor: bg,
                clipPath,
                marginLeft: isFirst ? 0 : '-8px',
                zIndex: pipeline.length - idx,
              }}
              className={`relative flex-1 min-w-[82px] py-3 px-4 text-white text-center transition hover:brightness-110 cursor-pointer flex flex-col items-center justify-center ${
                isFirst ? 'rounded-l-md' : ''
              }`}
              title={`${st.key}: ${st.count} leads`}
            >
              <div className="text-[15px] font-bold leading-tight">{fmtCompact(st.count)}</div>
              <div className="text-[10px] font-medium leading-tight opacity-95 mt-0.5 line-clamp-2">{st.key}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Antoc Grouped Vertical Bar Chart — matches rounded top corners, crisp 1.5px dark border,
 * dashed gridlines, value labels above bars, and clean white hover card tooltip.
 */
export function GroupedBarChart({
  data = [],
  series = [],
  labelKey = 'name',
  height = 260,
  legendPos = 'top',
  angleLabels = false,
  showScrollbarTrack = false,
  barWidthClass = 'w-4 sm:w-5',
}) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const [hiddenKeys, setHiddenKeys] = useState([]);

  const visibleSeries = series.filter((s) => !hiddenKeys.includes(s.key));
  const rawMax = Math.max(0, ...data.flatMap((d) => visibleSeries.map((s) => Number(d[s.key] || 0))));
  const { maxY, ticks } = niceAxisTicks(rawMax, 4);

  const seriesCount = Math.max(1, visibleSeries.length);
  const intraGap = seriesCount <= 2 ? 'gap-3 sm:gap-4' : 'gap-2 sm:gap-2.5';
  const intraGapPx = seriesCount === 1 ? 0 : seriesCount === 2 ? 16 : 10;
  const approxBarPx = barWidthClass.includes('w-3.5') ? 18 : 20;
  const candleGroupPx = seriesCount * approxBarPx + (seriesCount - 1) * intraGapPx;

  const colWidths = data.map((d) => {
    const labelStr = String(d[labelKey] || '');
    const nameNeedPx = angleLabels ? Math.max(76, Math.round(labelStr.length * 5.2) + 14) : Math.max(72, Math.round(labelStr.length * 7.6) + 20);
    return Math.max(92, nameNeedPx + 18, candleGroupPx + 36);
  });
  const maxLabelLen = data.reduce((m, d) => Math.max(m, String(d[labelKey] || '').length), 0);
  const autoColGapPx = Math.min(44, Math.max(20, 14 + seriesCount * 4 + (maxLabelLen > 11 ? 8 : 0)));
  const minChartWidth = Math.max(520, colWidths.reduce((s, w) => s + w, 0) + Math.max(0, data.length - 1) * autoColGapPx + 72);

  const toggleSeries = (k) => {
    setHiddenKeys((prev) => (prev.includes(k) ? prev.filter((x) => x !== k) : [...prev, k]));
  };

  const legendEl = series.length > 0 && (
    <div className={`flex flex-wrap items-center justify-center gap-4 text-xs ${legendPos === 'bottom' ? 'mt-4' : 'mb-4'}`}>
      {series.map((s) => {
        const hidden = hiddenKeys.includes(s.key);
        return (
          <button
            key={s.key}
            type="button"
            onClick={() => toggleSeries(s.key)}
            className={`inline-flex items-center gap-1.5 cursor-pointer transition ${hidden ? 'opacity-40 line-through' : 'hover:opacity-80'}`}
          >
            <span
              className="w-3 h-3 rounded-[3px] inline-block shrink-0"
              style={{ backgroundColor: s.color, border: '1px solid rgba(15, 23, 42, 0.25)' }}
            />
            <span className="text-slate-700 font-medium">{s.label}</span>
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="w-full select-none">
      {legendPos === 'top' && legendEl}

      <div className="w-full overflow-x-auto pb-1">
        <div className="relative pl-12 pr-3" style={{ minWidth: minChartWidth }}>
          {/* Y-Axis Labels + Dashed Gridlines locked cleanly to plot area height */}
          <div
            className="absolute left-12 right-3 top-5 pointer-events-none flex flex-col justify-between"
            style={{ height: height - 20 }}
          >
            {ticks.map((tk, i) => (
              <div key={i} className="relative w-full border-b border-dashed border-slate-200/90 flex items-center">
                <span className="absolute -left-12 w-10 text-right text-[10px] font-medium text-slate-400">
                  {tk.toLocaleString('en-IN')}
                </span>
              </div>
            ))}
          </div>

          {/* Unified Columns: Each column owns its candles + centered X-axis label directly below */}
          <div
            className="relative z-10 flex items-start justify-around px-2"
            style={{ columnGap: `${autoColGapPx}px` }}
          >
            {data.map((d, idx) => (
              <div
                key={idx}
                onMouseEnter={() => setHoverIdx(idx)}
                onMouseLeave={() => setHoverIdx(null)}
                style={{ minWidth: `${colWidths[idx]}px` }}
                className={`relative flex-1 flex flex-col items-center rounded-lg transition-colors px-1.5 ${
                  hoverIdx === idx ? 'bg-slate-100/75' : ''
                }`}
              >
                {hoverIdx === idx && (
                  <div className="absolute top-3 z-30 bg-white text-slate-900 border border-slate-200 text-[11px] rounded-xl px-3.5 py-2.5 shadow-lg whitespace-nowrap pointer-events-none min-w-[148px]">
                    <div className="font-bold text-slate-900 mb-1.5">{d[labelKey]}</div>
                    <div className="space-y-1">
                      {visibleSeries.map((s) => (
                        <div key={s.key} className="flex items-center justify-between gap-4">
                          <span className="flex items-center gap-1.5 text-slate-600">
                            <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: s.color }} />
                            {s.label}
                          </span>
                          <span className="font-bold text-slate-900">{Number(d[s.key] || 0).toLocaleString('en-IN')}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Candle Plot Box */}
                <div
                  className={`w-full pt-5 flex items-end justify-center ${intraGap} border-b border-slate-200/80`}
                  style={{ height }}
                >
                  {visibleSeries.map((s) => {
                    const v = Number(d[s.key] || 0);
                    const pct = v > 0 ? Math.max(2.5, (v / maxY) * 100) : 0;
                    return (
                      <div
                        key={s.key}
                        style={{
                          height: `${pct}%`,
                          backgroundColor: s.color,
                          border: v > 0 ? '1px solid rgba(15, 23, 42, 0.22)' : 'none',
                          borderBottom: 'none',
                        }}
                        className={`${barWidthClass} rounded-t-[6px] transition-all duration-300 relative flex items-start justify-center shrink-0`}
                      >
                        {v > 0 && (
                          <span className="-top-4.5 absolute text-[10px] font-semibold text-slate-700 whitespace-nowrap">
                            {v.toLocaleString('en-IN')}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Synced X-Axis Name directly beneath its own candles */}
                <div className={`w-full flex justify-center text-center ${angleLabels ? 'mt-3.5 pb-6' : 'mt-3 pb-1.5'}`}>
                  <span
                    title={d[labelKey]}
                    className={`text-[11px] font-semibold text-slate-700 ${
                      angleLabels ? 'inline-block -rotate-25 origin-top-right whitespace-nowrap' : 'whitespace-nowrap'
                    }`}
                  >
                    {d[labelKey]}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {legendPos === 'bottom' && legendEl}

      {showScrollbarTrack && (
        <div className="mt-3 pl-11 pr-2">
          <div className="h-2 rounded-full bg-slate-100 border border-slate-200 overflow-hidden flex items-center">
            <div className="h-full w-1/2 rounded-full bg-blue-600/25 border border-blue-600/60" />
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Antoc Stacked Vertical Bar Chart — used for Reject Reasons by Staff and Stage-wise Remark.
 * Uses unified column boxes so candles and X-axis names stay strictly aligned with automatic gaps.
 */
export function StackedBarChart({
  data = [],
  series = [],
  labelKey = 'name',
  height = 270,
  hiddenKeys = [],
  onToggleKey,
  showTotals = true,
  barWidthClass = 'w-8 sm:w-11',
}) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const [internalHidden, setInternalHidden] = useState([]);

  const hidden = onToggleKey ? hiddenKeys : internalHidden;
  const toggleKey = onToggleKey || ((k) => setInternalHidden((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k])));

  const activeSeries = series.filter((s) => !hidden.includes(s.key));
  const rowTotals = data.map((d) => activeSeries.reduce((sum, s) => sum + Number(d[s.key] || 0), 0));
  const rawMax = Math.max(0, ...rowTotals);
  const { maxY, ticks } = niceAxisTicks(rawMax, 4);

  const colWidths = data.map((d) => {
    const labelStr = String(d[labelKey] || '');
    const nameNeedPx = Math.max(72, Math.round(labelStr.length * 7.6) + 20);
    return Math.max(92, nameNeedPx + 18, 44 + 40);
  });
  const maxLabelLen = data.reduce((m, d) => Math.max(m, String(d[labelKey] || '').length), 0);
  const autoColGapPx = Math.min(40, Math.max(20, 14 + (maxLabelLen > 11 ? 10 : 4)));
  const minChartWidth = Math.max(520, colWidths.reduce((s, w) => s + w, 0) + Math.max(0, data.length - 1) * autoColGapPx + 68);

  return (
    <div className="w-full select-none">
      {/* Clickable Color Legend */}
      <div className="flex flex-wrap items-center justify-center gap-3.5 mb-4 text-xs">
        {series.map((s) => {
          const isHidden = hidden.includes(s.key);
          return (
            <button
              key={s.key}
              type="button"
              onClick={() => toggleKey(s.key)}
              className={`inline-flex items-center gap-1.5 cursor-pointer transition ${isHidden ? 'opacity-35 line-through' : 'hover:opacity-80'}`}
            >
              <span
                className="w-3 h-3 rounded-[3px] inline-block shrink-0"
                style={{ backgroundColor: s.color, border: '1px solid rgba(15, 23, 42, 0.55)' }}
              />
              <span className="text-slate-700 font-medium">{s.label}</span>
            </button>
          );
        })}
      </div>

      <div className="w-full overflow-x-auto pb-1">
        <div className="relative pl-11 pr-2" style={{ minWidth: minChartWidth }}>
          {/* Horizontal Dashed Gridlines */}
          <div
            className="absolute left-11 right-2 top-5 pointer-events-none flex flex-col justify-between"
            style={{ height: height - 20 }}
          >
            {ticks.map((tk, i) => (
              <div key={i} className="relative w-full border-b border-dashed border-slate-200/90 flex items-center">
                <span className="absolute -left-11 w-9 text-right text-[10px] font-medium text-slate-400">
                  {tk.toLocaleString('en-IN')}
                </span>
              </div>
            ))}
          </div>

          {/* Unified Stacked Columns (Bar + Name together) */}
          <div
            className="relative z-10 flex items-start justify-around px-2"
            style={{ columnGap: `${autoColGapPx}px` }}
          >
            {data.map((d, idx) => {
              const total = rowTotals[idx];
              const stackPct = total > 0 ? Math.max(3, (total / maxY) * 100) : 0;
              const nonZeroSegs = activeSeries.filter((s) => Number(d[s.key] || 0) > 0);
              return (
                <div
                  key={idx}
                  onMouseEnter={() => setHoverIdx(idx)}
                  onMouseLeave={() => setHoverIdx(null)}
                  style={{ minWidth: `${colWidths[idx]}px` }}
                  className={`relative flex-1 flex flex-col items-center rounded-lg transition-colors px-1.5 ${
                    hoverIdx === idx ? 'bg-slate-100/75' : ''
                  }`}
                >
                  {hoverIdx === idx && total > 0 && (
                    <div className="absolute top-3 z-30 bg-white text-slate-900 border border-slate-200 text-[11px] rounded-xl px-3.5 py-2.5 shadow-lg whitespace-nowrap pointer-events-none min-w-[155px]">
                      <div className="font-bold text-slate-900 mb-1.5 flex justify-between gap-4">
                        <span>{d[labelKey]}</span>
                        <span className="text-[#1D4ED8]">{total}</span>
                      </div>
                      <div className="space-y-1">
                        {nonZeroSegs.map((s) => (
                          <div key={s.key} className="flex items-center justify-between gap-4">
                            <span className="flex items-center gap-1.5 text-slate-600">
                              <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: s.color }} />
                              {s.label}
                            </span>
                            <span className="font-bold text-slate-900">{d[s.key]}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Stacked Candle Plot Area */}
                  <div
                    className="relative w-full pt-5 flex items-end justify-center border-b border-slate-200/80"
                    style={{ height }}
                  >
                    {total > 0 && (
                      <div
                        style={{ height: `${stackPct}%`, border: '1px solid rgba(15, 23, 42, 0.22)', borderBottom: 'none' }}
                        className={`${barWidthClass} rounded-t-[6px] overflow-hidden flex flex-col-reverse relative transition-all duration-300`}
                      >
                        {showTotals && (
                          <span className="-top-5 left-1/2 -translate-x-1/2 absolute text-[10px] font-semibold text-slate-700 whitespace-nowrap">
                            {total.toLocaleString('en-IN')}
                          </span>
                        )}
                        {nonZeroSegs.map((s) => {
                          const val = Number(d[s.key] || 0);
                          const segPct = (val / total) * 100;
                          return (
                            <div
                              key={s.key}
                              style={{ height: `${segPct}%`, backgroundColor: s.color }}
                              className="w-full shrink-0"
                              title={`${s.label}: ${val}`}
                            />
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Synced X-Axis Name directly beneath its own stacked candle */}
                  <div className="w-full text-center text-[11px] font-semibold text-slate-700 whitespace-nowrap mt-3 pb-1.5 px-1" title={d[labelKey]}>
                    {d[labelKey]}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Antoc Donut Chart (Lead Distribution) — crisp SVG ring with white dividers,
 * outside value (pct%) callout labels around the ring, and horizontal bottom legend.
 */
export function DonutChart({ data = [] }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const colors = ['#2563EB', '#10B981', '#7C3AED', '#F59E0B', '#F43F5E', '#14B8A6', '#64748B'];
  const total = Math.max(1, data.reduce((s, d) => s + Number(d.value || 0), 0));

  let curAngle = -Math.PI / 2;
  const cx = 210;
  const cy = 145;
  const outerR = 96;
  const innerR = 54;
  const labelR = 114;

  const slices = data.map((d, idx) => {
    const val = Number(d.value || 0);
    const frac = val / total;
    const angle = frac * Math.PI * 2;
    const startA = curAngle;
    const endA = curAngle + angle;
    const midA = (startA + endA) / 2;
    curAngle = endA;

    const largeArc = angle > Math.PI ? 1 : 0;
    const x1o = cx + outerR * Math.cos(startA);
    const y1o = cy + outerR * Math.sin(startA);
    const x2o = cx + outerR * Math.cos(endA);
    const y2o = cy + outerR * Math.sin(endA);
    const x2i = cx + innerR * Math.cos(endA);
    const y2i = cy + innerR * Math.sin(endA);
    const x1i = cx + innerR * Math.cos(startA);
    const y1i = cy + innerR * Math.sin(startA);

    const pathD = data.length === 1
      ? `M ${cx} ${cy - outerR} A ${outerR} ${outerR} 0 1 1 ${cx - 0.01} ${cy - outerR} L ${cx - 0.01} ${cy - innerR} A ${innerR} ${innerR} 0 1 0 ${cx} ${cy - innerR} Z`
      : `M ${x1o} ${y1o} A ${outerR} ${outerR} 0 ${largeArc} 1 ${x2o} ${y2o} L ${x2i} ${y2i} A ${innerR} ${innerR} 0 ${largeArc} 0 ${x1i} ${y1i} Z`;

    const lx = cx + labelR * Math.cos(midA);
    const ly = cy + labelR * Math.sin(midA);
    const anchor = Math.cos(midA) >= 0.15 ? 'start' : Math.cos(midA) <= -0.15 ? 'end' : 'middle';

    return {
      ...d,
      color: colors[idx % colors.length],
      pct: Math.round(frac * 100),
      pathD,
      lx,
      ly,
      anchor,
    };
  });

  return (
    <div className="flex flex-col items-center justify-center py-2 relative select-none">
      {hoverIdx !== null && slices[hoverIdx] && (
        <div className="absolute top-3 right-4 z-20 bg-white border border-slate-200 rounded-xl px-3.5 py-2 shadow-lg text-xs">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: slices[hoverIdx].color }} />
            {slices[hoverIdx].name}
          </div>
          <div className="text-slate-600 mt-0.5">
            {slices[hoverIdx].value} leads ({slices[hoverIdx].pct}%)
          </div>
        </div>
      )}

      <svg viewBox="0 0 420 290" className="w-full max-w-[460px] h-auto overflow-visible">
        {slices.length === 0 ? (
          <circle cx={cx} cy={cy} r={75} fill="none" stroke="#E2E8F0" strokeWidth="40" />
        ) : (
          slices.map((s, idx) => (
            <g
              key={s.name}
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
              className="cursor-pointer transition-opacity"
              style={{ opacity: hoverIdx === null || hoverIdx === idx ? 1 : 0.6 }}
            >
              <path d={s.pathD} fill={s.color} stroke="#FFFFFF" strokeWidth="2.5" strokeLinejoin="round" />
              {s.value > 0 && (
                <text
                  x={s.lx}
                  y={s.ly}
                  textAnchor={s.anchor}
                  dominantBaseline="central"
                  className="fill-slate-600 text-[11px] font-medium"
                >
                  {s.value} ({s.pct}%)
                </text>
              )}
            </g>
          ))
        )}
      </svg>

      {/* Bottom Centered Horizontal Legend */}
      <div className="flex flex-wrap items-center justify-center gap-5 mt-2 text-xs">
        {slices.map((s, idx) => (
          <button
            key={s.name}
            type="button"
            onMouseEnter={() => setHoverIdx(idx)}
            onMouseLeave={() => setHoverIdx(null)}
            className="inline-flex items-center gap-1.5 text-slate-700 font-medium hover:text-slate-900"
          >
            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
            <span>{s.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function SankeyFlowCard({ total = 0, current = 0, rejected = 0, sales = 0 }) {
  const safeTotal = Math.max(1, total);
  const cPct = Math.round((current / safeTotal) * 100);
  return (
    <div className="w-full h-52 flex items-center gap-0 select-none">
      <div className="w-24 h-full bg-[#155DFC] rounded-l-lg text-white flex flex-col items-center justify-center p-2">
        <div className="text-[11px] font-medium opacity-90">Total Leads</div>
        <div className="text-2xl font-bold">{total}</div>
      </div>
      <svg viewBox="0 0 200 120" preserveAspectRatio="none" className="flex-1 h-full">
        <defs>
          <linearGradient id="gCurr" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor="#155DFC" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.55" />
          </linearGradient>
          <linearGradient id="gSales" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor="#22C55E" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#16A34A" stopOpacity="0.6" />
          </linearGradient>
          <linearGradient id="gRej" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor="#F87171" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#EF4444" stopOpacity="0.6" />
          </linearGradient>
        </defs>
        <path d="M0,0 C90,0 110,0 200,0 L200,62 C110,62 90,68 0,68 Z" fill="url(#gCurr)" />
        <path d="M0,68 C90,68 110,66 200,66 L200,88 C110,88 90,84 0,84 Z" fill="url(#gSales)" />
        <path d="M0,84 C90,84 110,92 200,92 L200,120 C110,120 90,120 0,120 Z" fill="url(#gRej)" />
      </svg>
      <div className="w-24 h-full flex flex-col gap-1.5">
        <div className="flex-1 bg-[#1D4ED8] rounded-r-lg text-white px-2 flex flex-col justify-center">
          <div className="text-[10px] opacity-90">Current ({cPct}%)</div>
          <div className="text-lg font-bold">{current}</div>
        </div>
        <div className="h-10 bg-[#10B981] rounded-r-lg text-white px-2 flex items-center justify-between">
          <span className="text-[10px]">Sales</span>
          <span className="font-bold text-xs">{sales}</span>
        </div>
        <div className="h-12 bg-[#EF4444] rounded-r-lg text-white px-2 flex items-center justify-between">
          <span className="text-[10px]">Rejected</span>
          <span className="font-bold text-xs">{rejected}</span>
        </div>
      </div>
    </div>
  );
}
