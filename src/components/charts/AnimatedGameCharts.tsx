import { useEffect, useId, useState } from 'react';
import { History, Pause, Play } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { IndicatorSeriesPoint } from '../../types/simulation';
import { gameAudio } from '../../utils/gameAudio';
import {
  buildCubicSplinePath,
  computeChartCoordinates,
  filterHistoryByRange,
} from '../../utils/simulationHelpers';

interface SparklineProps {
  series: IndicatorSeriesPoint[];
  accentColor?: string;
  height?: number;
}

export function AnimatedSparklineChart({
  series,
  accentColor = '#0EA5E9',
  height = 46,
}: SparklineProps) {
  const uid = useId().replace(/:/g, '');
  const width = 220;
  const coords = computeChartCoordinates(series, width, height, 6, 8);
  const linePath = buildCubicSplinePath(coords);
  const last = coords[coords.length - 1];
  const first = coords[0];
  const areaPath =
    linePath && last && first
      ? `${linePath} L ${last.x} ${height} L ${first.x} ${height} Z`
      : '';

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-11 w-full overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`spark-fill-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={accentColor} stopOpacity="0.30" />
          <stop offset="100%" stopColor={accentColor} stopOpacity="0.01" />
        </linearGradient>
      </defs>

      {areaPath && (
        <motion.path
          d={areaPath}
          fill={`url(#spark-fill-${uid})`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4 }}
        />
      )}

      {linePath && (
        <motion.path
          d={linePath}
          fill="none"
          stroke={accentColor}
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        />
      )}

      {last && (
        <g>
          <motion.circle
            cx={last.x}
            cy={last.y}
            r="6.5"
            fill={accentColor}
            initial={{ scale: 0.6, opacity: 0.45 }}
            animate={{ scale: [0.75, 1.55, 0.75], opacity: [0.45, 0.05, 0.45] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.circle
            cx={last.x}
            cy={last.y}
            r="3.5"
            fill={accentColor}
            stroke="#FFFFFF"
            strokeWidth="1.5"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.35, duration: 0.2 }}
          />
        </g>
      )}
    </svg>
  );
}

interface InteractiveEvolutionChartProps {
  title: string;
  series: IndicatorSeriesPoint[];
  accentColor?: string;
}

export function InteractiveEvolutionChart({
  title,
  series,
  accentColor = '#38BDF8',
}: InteractiveEvolutionChartProps) {
  const uid = useId().replace(/:/g, '');
  const [range, setRange] = useState<'all' | 'cycle'>('all');
  const visibleSeries = filterHistoryByRange(series, range);
  const [activeIdx, setActiveIdx] = useState(Math.max(0, visibleSeries.length - 1));
  const [isPlaying, setIsPlaying] = useState(false);

  const safeIdx = Math.min(activeIdx, Math.max(0, visibleSeries.length - 1));

  useEffect(() => {
    setActiveIdx(Math.max(0, visibleSeries.length - 1));
    setIsPlaying(false);
  }, [title, range, visibleSeries.length]);

  useEffect(() => {
    if (!isPlaying) return undefined;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => {
        if (prev >= visibleSeries.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        gameAudio.playSelect();
        return prev + 1;
      });
    }, 440);

    return () => window.clearInterval(timer);
  }, [isPlaying, visibleSeries.length]);

  const width = 620;
  const height = 192;
  const paddingLeft = 48;
  const paddingRight = 22;
  const paddingTop = 22;
  const paddingBottom = 28;

  const values = visibleSeries.map((p) => p.value);
  const minVal = values.length > 0 ? Math.min(...values) : 0;
  const maxVal = values.length > 0 ? Math.max(...values) : 1;
  const valRange = maxVal - minVal === 0 ? 1 : maxVal - minVal;

  const rawCoords = computeChartCoordinates(
    visibleSeries,
    width - paddingLeft - paddingRight + 16,
    height - paddingTop - paddingBottom + 16,
    8,
    8
  );
  const coords = rawCoords.map((pt) => ({
    ...pt,
    x: Number((pt.x + paddingLeft - 8).toFixed(2)),
    y: Number((pt.y + paddingTop - 8).toFixed(2)),
  }));

  const linePath = buildCubicSplinePath(coords);
  const first = coords[0];
  const last = coords[coords.length - 1];
  const baselineY = height - paddingBottom;
  const areaPath =
    linePath && first && last
      ? `${linePath} L ${last.x} ${baselineY} L ${first.x} ${baselineY} Z`
      : '';

  const activePoint = coords[safeIdx];
  const activeDatum = visibleSeries[safeIdx];
  const milestones = visibleSeries
    .map((pt, idx) => ({ ...pt, idx }))
    .filter((pt) => Boolean(pt.eventTitle));

  const formatScaleTick = (val: number) =>
    val >= 100 ? val.toFixed(1).replace('.', ',') : val.toFixed(2).replace('.', ',');

  const handleReplay = () => {
    gameAudio.playClick();
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    setActiveIdx(0);
    setIsPlaying(true);
  };

  return (
    <div className="space-y-3.5">
      {/* Toolbar: Range Tabs + Replay Control + Live Value */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Janela histórica do gráfico"
            className="inline-flex rounded-lg border border-white/10 bg-white/5 p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={range === 'all'}
              onClick={() => {
                gameAudio.playClick();
                setRange('all');
              }}
              className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                range === 'all'
                  ? 'bg-white text-[#07162E]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Histórico completo
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={range === 'cycle'}
              onClick={() => {
                gameAudio.playClick();
                setRange('cycle');
              }}
              className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                range === 'cycle'
                  ? 'bg-white text-[#07162E]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Ciclo Ano 1
            </button>
          </div>

          <button
            type="button"
            onClick={handleReplay}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-amber-300/35 bg-amber-400/15 px-3 py-1 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-400/25 whitespace-nowrap"
          >
            {isPlaying ? (
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{isPlaying ? 'Pausar' : 'Reproduzir curva'}</span>
          </button>
        </div>

        {activePoint && (
          <div className="flex items-baseline gap-2 font-mono">
            <span className="text-xs text-slate-300">{activePoint.period}</span>
            <span className="text-base font-bold tabular-nums text-amber-300">
              {activePoint.formatted}
            </span>
          </div>
        )}
      </div>

      {/* Realistic Animated Curve Canvas */}
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Gráfico histórico evolutivo de ${title}`}
        className="h-48 w-full select-none overflow-visible sm:h-52"
      >
        <defs>
          <linearGradient id={`evo-fill-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accentColor} stopOpacity="0.40" />
            <stop offset="75%" stopColor={accentColor} stopOpacity="0.08" />
            <stop offset="100%" stopColor={accentColor} stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Y-axis Gridlines + Reference Ticks */}
        {[0, 0.5, 1].map((ratio) => {
          const y = Math.round(paddingTop + ratio * (baselineY - paddingTop));
          const tickVal = maxVal - ratio * valRange;
          return (
            <g key={ratio}>
              <line
                x1={paddingLeft}
                y1={y}
                x2={width - paddingRight}
                y2={y}
                stroke="rgba(255,255,255,0.10)"
                strokeDasharray="4 4"
              />
              <text
                x={paddingLeft - 8}
                y={y + 3}
                textAnchor="end"
                className="font-mono text-[9.5px]"
                fill="#94A3B8"
              >
                {formatScaleTick(tickVal)}
              </text>
            </g>
          );
        })}

        {areaPath && (
          <motion.path
            key={`area-${title}-${range}`}
            d={areaPath}
            fill={`url(#evo-fill-${uid})`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4 }}
          />
        )}

        {linePath && (
          <motion.path
            key={`line-${title}-${range}`}
            d={linePath}
            fill="none"
            stroke={accentColor}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          />
        )}

        {/* Active Crosshair (Vertical + Horizontal) */}
        {activePoint && (
          <g>
            <line
              x1={activePoint.x}
              y1={paddingTop - 6}
              x2={activePoint.x}
              y2={baselineY}
              stroke="rgba(252, 211, 77, 0.45)"
              strokeWidth="1.5"
              strokeDasharray="3 3"
            />
            <line
              x1={paddingLeft}
              y1={activePoint.y}
              x2={width - paddingRight}
              y2={activePoint.y}
              stroke="rgba(252, 211, 77, 0.22)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
          </g>
        )}

        {/* Interactive Timeline Nodes + Event Diamonds */}
        {coords.map((pt, idx) => {
          const isCurrent = idx === safeIdx;
          const isLatest = idx === coords.length - 1;
          const hasEvent = Boolean(visibleSeries[idx]?.eventTitle);

          return (
            <g key={`${pt.period}-${idx}`}>
              <text
                x={pt.x}
                y={height - 6}
                textAnchor="middle"
                className="font-mono text-[10px]"
                fill={isCurrent ? '#FCD34D' : '#94A3B8'}
              >
                {pt.period}
              </text>

              {isLatest && (
                <motion.circle
                  cx={pt.x}
                  cy={pt.y}
                  r="9"
                  fill={accentColor}
                  initial={{ scale: 0.7, opacity: 0.45 }}
                  animate={{ scale: [0.75, 1.5, 0.75], opacity: [0.45, 0.05, 0.45] }}
                  transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                />
              )}

              {hasEvent && !isCurrent && (
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r="8"
                  fill="none"
                  stroke="rgba(252, 211, 77, 0.35)"
                  strokeWidth="1"
                />
              )}

              <circle
                cx={pt.x}
                cy={pt.y}
                r={isCurrent ? 7 : 4.5}
                fill={isCurrent ? '#F59E0B' : '#07162E'}
                stroke={isCurrent ? '#FFFFFF' : accentColor}
                strokeWidth="2"
                role="button"
                tabIndex={0}
                aria-label={`${pt.period}: ${pt.formatted}`}
                onMouseEnter={() => {
                  if (!isPlaying) setActiveIdx(idx);
                }}
                onClick={() => {
                  setIsPlaying(false);
                  gameAudio.playSelect();
                  setActiveIdx(idx);
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    setIsPlaying(false);
                    gameAudio.playSelect();
                    setActiveIdx(idx);
                  }
                }}
                className="cursor-pointer focus:outline-none"
              />
            </g>
          );
        })}
      </svg>

      {/* Historical Event Inspector & Milestone Shortcuts */}
      <div className="flex flex-col gap-2.5 border-t border-white/10 pt-3 sm:flex-row sm:items-center sm:justify-between">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${title}-${activeDatum?.period ?? 'none'}`}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="flex items-start gap-2.5 min-w-0"
          >
            <History className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate">
                {activeDatum?.period} · {activeDatum?.eventTitle ?? 'Registro contínuo do ciclo'}
              </p>
              <p className="text-[11px] text-slate-300 truncate">
                {activeDatum?.eventNote ?? 'Variação demonstrativa registrada na série histórica.'}
              </p>
            </div>
          </motion.div>
        </AnimatePresence>

        {milestones.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {milestones.map((m) => {
              const selected = m.idx === safeIdx;
              return (
                <button
                  key={`${m.period}-${m.idx}`}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    gameAudio.playSelect();
                    setActiveIdx(m.idx);
                  }}
                  className={`min-h-[32px] rounded-md px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    selected
                      ? 'bg-amber-300 text-[#07162E]'
                      : 'bg-white/10 text-slate-200 hover:bg-white/20'
                  }`}
                >
                  {m.period}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export interface DonutSegment {
  id: string;
  label: string;
  percent: number;
  valueLabel: string;
  color: string;
}

export function AnimatedDonutChart({
  title,
  centerLabel,
  centerValue,
  segments,
}: {
  title: string;
  centerLabel: string;
  centerValue: string;
  segments: DonutSegment[];
}) {
  const [activeId, setActiveId] = useState(segments[0]?.id ?? '');
  const radius = 58;
  const circumference = 2 * Math.PI * radius;

  let cumulativePercent = 0;
  const computed = segments.map((seg) => {
    const startOffset = (cumulativePercent / 100) * circumference;
    const dashLength = (seg.percent / 100) * circumference;
    cumulativePercent += seg.percent;
    return { ...seg, startOffset, dashLength };
  });

  const activeSeg = segments.find((s) => s.id === activeId) ?? segments[0];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
        <h2 className="text-base font-bold text-[#0A1E3D]">{title}</h2>
        <span className="font-mono text-xs font-semibold text-slate-500">
          DADOS DEMONSTRATIVOS
        </span>
      </div>

      <div className="mt-5 grid grid-cols-1 items-center gap-6 md:grid-cols-12">
        <div className="relative flex justify-center md:col-span-5">
          <svg viewBox="0 0 160 160" className="h-44 w-44 -rotate-90" role="img" aria-label={title}>
            <circle
              cx="80"
              cy="80"
              r={radius}
              fill="none"
              stroke="#E2E8F0"
              strokeWidth="18"
            />
            {computed.map((seg) => {
              const isSelected = seg.id === activeSeg?.id;
              return (
                <motion.circle
                  key={seg.id}
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeDashoffset={-seg.startOffset}
                  initial={{
                    strokeDasharray: `0 ${circumference}`,
                    strokeWidth: isSelected ? 22 : 18,
                  }}
                  animate={{
                    strokeDasharray: `${seg.dashLength} ${circumference}`,
                    strokeWidth: isSelected ? 22 : 18,
                  }}
                  transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                  onClick={() => {
                    gameAudio.playSelect();
                    setActiveId(seg.id);
                  }}
                  className="cursor-pointer"
                />
              );
            })}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
            <span className="max-w-[92px] truncate font-mono text-[10px] font-semibold text-slate-500">
              {activeSeg ? activeSeg.label.split(',')[0] : centerLabel}
            </span>
            <span className="font-mono text-xl font-bold tabular-nums text-[#0A1E3D]">
              {activeSeg ? `${activeSeg.percent.toFixed(1).replace('.', ',')}%` : centerValue}
            </span>
          </div>
        </div>

        <div className="space-y-2.5 md:col-span-7">
          {segments.map((seg) => {
            const isSelected = seg.id === activeSeg?.id;
            return (
              <button
                key={seg.id}
                type="button"
                onClick={() => {
                  gameAudio.playSelect();
                  setActiveId(seg.id);
                }}
                aria-pressed={isSelected}
                className={`flex w-full min-h-[48px] items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                  isSelected
                    ? 'border-[#0A1E3D] bg-slate-50 ring-1 ring-[#0A1E3D]'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="h-3.5 w-3.5 shrink-0 rounded-sm"
                    style={{ backgroundColor: seg.color }}
                    aria-hidden="true"
                  />
                  <span className="text-sm font-semibold text-slate-900 truncate">
                    {seg.label}
                  </span>
                </div>
                <span className="font-mono text-sm font-bold tabular-nums text-[#0A1E3D] whitespace-nowrap shrink-0">
                  {seg.valueLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function ParliamentaryHemicycleChart({
  blocs,
}: {
  blocs: Array<{ id: string; name: string; seats: number; color: string }>;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const totalSeats = blocs.reduce((sum, b) => sum + b.seats, 0);
  const radius = 105;
  const semiCircumference = Math.PI * radius;

  let accumulated = 0;
  const arcs = blocs.map((bloc) => {
    const length = (bloc.seats / totalSeats) * semiCircumference;
    const offset = accumulated;
    accumulated += length;
    return { ...bloc, length, offset };
  });

  const activeBloc = blocs.find((b) => b.id === selectedId);

  return (
    <div className="rounded-2xl border border-[#1E3A5F] bg-[#07162E] p-5 text-white shadow-md">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/10 pb-3">
        <h2 className="text-base font-bold text-white">Hemiciclo Parlamentar</h2>
        <span className="font-mono text-xs font-semibold text-amber-300">
          DADOS DEMONSTRATIVOS
        </span>
      </div>

      <div className="mt-4 flex flex-col items-center">
        <svg viewBox="0 0 280 155" className="h-44 w-full max-w-[340px]" role="img" aria-label="Hemiciclo do Congresso Nacional">
          <path
            d="M 35 140 A 105 105 0 0 1 245 140"
            fill="none"
            stroke="rgba(255,255,255,0.1)"
            strokeWidth="26"
          />
          {arcs.map((arc) => {
            const dimmed = selectedId !== null && selectedId !== arc.id;
            return (
              <motion.path
                key={arc.id}
                d="M 35 140 A 105 105 0 0 1 245 140"
                fill="none"
                stroke={arc.color}
                strokeWidth={selectedId === arc.id ? 30 : 26}
                strokeDasharray={`${arc.length} ${semiCircumference * 2}`}
                strokeDashoffset={-arc.offset}
                initial={{ opacity: 0 }}
                animate={{ opacity: dimmed ? 0.35 : 1 }}
                transition={{ duration: 0.35 }}
                onClick={() => {
                  gameAudio.playSelect();
                  setSelectedId(selectedId === arc.id ? null : arc.id);
                }}
                className="cursor-pointer"
              />
            );
          })}
          <text
            x="140"
            y="120"
            textAnchor="middle"
            className="font-mono text-[22px] font-bold"
            fill="#FFFFFF"
          >
            {activeBloc ? activeBloc.seats : totalSeats}
          </text>
          <text
            x="140"
            y="138"
            textAnchor="middle"
            className="font-mono text-[10px]"
            fill="#FCD34D"
          >
            {activeBloc ? `${Math.round((activeBloc.seats / totalSeats) * 100)}% DA CASA` : 'ASSENTOS TOTAIS'}
          </text>
        </svg>

        <div className="mt-2 grid w-full grid-cols-1 gap-2 sm:grid-cols-3">
          {blocs.map((bloc) => {
            const isSelected = selectedId === bloc.id;
            return (
              <button
                key={bloc.id}
                type="button"
                onClick={() => {
                  gameAudio.playSelect();
                  setSelectedId(isSelected ? null : bloc.id);
                }}
                aria-pressed={isSelected}
                className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs transition-colors ${
                  isSelected
                    ? 'border-amber-300 bg-white/15 text-white'
                    : 'border-white/10 bg-white/5 text-slate-200 hover:bg-white/10'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: bloc.color }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{bloc.name}</span>
                </div>
                <span className="font-mono font-bold tabular-nums text-white shrink-0">
                  {bloc.seats}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function AnimatedDualLineChart({
  title,
  primaryLabel,
  primaryColor,
  primarySeries,
  secondaryLabel,
  secondaryColor,
  secondarySeries,
}: {
  title: string;
  primaryLabel: string;
  primaryColor: string;
  primarySeries: IndicatorSeriesPoint[];
  secondaryLabel: string;
  secondaryColor: string;
  secondarySeries: IndicatorSeriesPoint[];
}) {
  const [activeIdx, setActiveIdx] = useState(Math.max(0, primarySeries.length - 1));
  const safeIdx = Math.min(activeIdx, Math.max(0, primarySeries.length - 1));

  const width = 580;
  const height = 175;
  const allValues = [...primarySeries, ...secondarySeries].map((s) => s.value);
  const min = Math.min(...allValues) - 0.5;
  const max = Math.max(...allValues) + 0.5;
  const range = max - min === 0 ? 1 : max - min;

  const mapPoints = (series: IndicatorSeriesPoint[]) =>
    series.map((pt, i) => {
      const x = 44 + (i / Math.max(1, series.length - 1)) * (width - 68);
      const y = height - 26 - ((pt.value - min) / range) * (height - 48);
      return { x: Number(x.toFixed(2)), y: Number(y.toFixed(2)), ...pt };
    });

  const primaryCoords = mapPoints(primarySeries);
  const secondaryCoords = mapPoints(secondarySeries);
  const primaryPath = buildCubicSplinePath(primaryCoords);
  const secondaryPath = buildCubicSplinePath(secondaryCoords);

  const activePrimary = primaryCoords[safeIdx];
  const activeSecondary = secondaryCoords[safeIdx];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <h2 className="text-base font-bold text-[#0A1E3D]">{title}</h2>
        <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5 text-slate-700">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: primaryColor }} />
            {primaryLabel}
            {activePrimary && (
              <span className="font-mono font-bold text-[#0A1E3D]">
                ({activePrimary.period}: {activePrimary.formatted})
              </span>
            )}
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-700">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: secondaryColor }} />
            {secondaryLabel}
            {activeSecondary && (
              <span className="font-mono font-bold text-[#0A1E3D]">
                ({activeSecondary.period}: {activeSecondary.formatted})
              </span>
            )}
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="mt-4 h-44 w-full select-none overflow-visible"
        role="img"
        aria-label={title}
      >
        {[0.2, 0.5, 0.8].map((r) => {
          const y = Math.round(20 + r * (height - 48));
          const val = (max - r * range).toFixed(1).replace('.', ',');
          return (
            <g key={r}>
              <line
                x1="34"
                y1={y}
                x2={width - 20}
                y2={y}
                stroke="#E2E8F0"
                strokeDasharray="4 4"
              />
              <text
                x="28"
                y={y + 3}
                textAnchor="end"
                className="font-mono text-[9px]"
                fill="#94A3B8"
              >
                {val}%
              </text>
            </g>
          );
        })}

        {activePrimary && (
          <line
            x1={activePrimary.x}
            y1="14"
            x2={activePrimary.x}
            y2={height - 22}
            stroke="#CBD5E1"
            strokeWidth="1.5"
            strokeDasharray="3 3"
          />
        )}

        <motion.path
          d={primaryPath}
          fill="none"
          stroke={primaryColor}
          strokeWidth="3"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        />

        <motion.path
          d={secondaryPath}
          fill="none"
          stroke={secondaryColor}
          strokeWidth="3"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.6, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
        />

        {primaryCoords.map((pt, idx) => {
          const isCurrent = idx === safeIdx;
          return (
            <g key={`${pt.period}-${idx}`}>
              <text
                x={pt.x}
                y={height - 4}
                textAnchor="middle"
                className="font-mono text-[10px]"
                fill={isCurrent ? '#0A1E3D' : '#64748B'}
              >
                {pt.period}
              </text>
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isCurrent ? 5.5 : 3.5}
                fill={primaryColor}
                stroke="#FFFFFF"
                strokeWidth="1.5"
                className="cursor-pointer"
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={() => {
                  gameAudio.playSelect();
                  setActiveIdx(idx);
                }}
              />
              {secondaryCoords[idx] && (
                <circle
                  cx={secondaryCoords[idx].x}
                  cy={secondaryCoords[idx].y}
                  r={isCurrent ? 5.5 : 3.5}
                  fill={secondaryColor}
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                  className="cursor-pointer"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => {
                    gameAudio.playSelect();
                    setActiveIdx(idx);
                  }}
                />
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function AnimatedRadialGauge({
  percent,
  color = '#0A1E3D',
  sizeClass = 'h-16 w-16',
}: {
  percent: number;
  color?: string;
  sizeClass?: string;
}) {
  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  const strokeDash = (Math.min(100, Math.max(0, percent)) / 100) * circumference;

  return (
    <svg viewBox="0 0 72 72" className={`${sizeClass} shrink-0 -rotate-90`} aria-hidden="true">
      <circle cx="36" cy="36" r={radius} fill="none" stroke="#E2E8F0" strokeWidth="7" />
      <motion.circle
        cx="36"
        cy="36"
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth="7"
        strokeLinecap="round"
        initial={{ strokeDasharray: `0 ${circumference}` }}
        animate={{ strokeDasharray: `${strokeDash} ${circumference}` }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      />
    </svg>
  );
}
