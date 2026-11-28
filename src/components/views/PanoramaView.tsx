import { useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  ChevronRight,
  Landmark,
  Percent,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { motion, type Variants } from 'motion/react';
import { ACTIVE_COUNTRY_META } from '../../data/southAmericaData';
import type {
  GovernmentIndex,
  IndicatorId,
  InstitutionalSeat,
  MacroIndicator,
  NewsArticle,
  PageId,
} from '../../types/simulation';
import { gameAudio } from '../../utils/gameAudio';
import { computeRosterMetrics } from '../../utils/rosterHelpers';
import {
  AnimatedSparklineChart,
  InteractiveEvolutionChart,
} from '../charts/AnimatedGameCharts';
import { FeaturedNewsDeck, GovernmentIndicesGrid } from '../DashboardHighlights';
import { GameScenarioBanner } from '../GameScenarioBanner';

interface PanoramaViewProps {
  indicators: MacroIndicator[];
  governmentIndices: GovernmentIndex[];
  news: NewsArticle[];
  seats: InstitutionalSeat[];
  cycleLabel?: string;
  onNavigate: (page: PageId) => void;
}

const INDICATOR_ICON_MAP: Record<IndicatorId, LucideIcon> = {
  pib: BarChart3,
  inflacao: TrendingUp,
  populacao: Users,
  'divida-publica': Landmark,
  'taxa-juros': Percent,
  'cotacao-moeda': ArrowLeftRight,
  'arrecadacao-publica': Wallet,
};

function getIndicatorAccent(indicator: MacroIndicator): string {
  switch (indicator.id) {
    case 'pib':
    case 'arrecadacao-publica':
      return '#10B981';
    case 'inflacao':
    case 'cotacao-moeda':
      return '#0EA5E9';
    case 'divida-publica':
    case 'taxa-juros':
      return '#F59E0B';
    default:
      return '#2563EB';
  }
}

const indicatorGridVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0.06,
    },
  },
};

const indicatorCardVariants: Variants = {
  hidden: { opacity: 0, y: 14, scale: 0.96 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.3, ease: [0.16, 1, 0.3, 1] },
  },
};

export function PanoramaView({
  indicators,
  governmentIndices,
  news,
  seats,
  cycleLabel,
  onNavigate,
}: PanoramaViewProps) {
  const [selectedIndicatorId, setSelectedIndicatorId] = useState<IndicatorId>('pib');
  const selectedIndicator =
    indicators.find((item) => item.id === selectedIndicatorId) ?? indicators[0];
  const rosterMetrics = computeRosterMetrics(seats);

  return (
    <div className="space-y-6">
      <GameScenarioBanner
        scene="palace"
        kicker="AMÉRICA DO SUL · VISÃO GERAL"
        title={ACTIVE_COUNTRY_META.name}
        subtitle="Comando estratégico nacional, índices do governo e histórico evolutivo."
        rightContent={
          <dl className="grid grid-cols-2 gap-4 rounded-xl border border-white/15 bg-[#051022]/80 px-4 py-2.5 backdrop-blur-xs sm:flex sm:items-center sm:gap-6">
            <div>
              <dt className="font-mono text-[10px] text-slate-300">SITUAÇÃO</dt>
              <dd className="mt-0.5 text-sm font-bold text-white">
                {ACTIVE_COUNTRY_META.situation}
              </dd>
            </div>
            <div className="border-l border-white/15 pl-4 sm:pl-6">
              <dt className="font-mono text-[10px] text-slate-300">CICLO AUTOMÁTICO</dt>
              <dd className="mt-0.5 font-mono text-base font-bold tabular-nums text-amber-300 whitespace-nowrap">
                {cycleLabel ?? `Ano ${ACTIVE_COUNTRY_META.simulatedYear}`}
              </dd>
            </div>
          </dl>
        }
        footerContent={
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
              <span className="font-semibold text-white">
                Composição da Sessão:
              </span>
              <span className="font-mono tabular-nums text-emerald-300">
                {rosterMetrics.humanCount} {rosterMetrics.humanCount === 1 ? 'Jogador Real' : 'Jogadores Reais'}
              </span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span className="font-mono tabular-nums text-sky-200">
                {rosterMetrics.aiCount} em IA
              </span>
              {rosterMetrics.invitedCount > 0 && (
                <>
                  <span aria-hidden="true" className="text-slate-500">·</span>
                  <span className="font-mono tabular-nums text-amber-300">
                    {rosterMetrics.invitedCount} {rosterMetrics.invitedCount === 1 ? 'Convite pendente' : 'Convites pendentes'}
                  </span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                gameAudio.playClick();
                onNavigate('jogadores');
              }}
              className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-amber-300 transition-colors hover:bg-white/25 whitespace-nowrap"
            >
              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Convidar e nomear jogadores</span>
            </button>
          </div>
        }
      />

      {/* Índices do Governo na Entrada */}
      <GovernmentIndicesGrid indices={governmentIndices} />

      {/* Indicadores Nacionais + Gráfico Histórico Vivo */}
      <section aria-label="Indicadores macroeconômicos">
        <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-bold text-[#0A1E3D]">Indicadores Nacionais</h2>
          <span className="font-mono text-[11px] font-semibold text-slate-500">
            DADOS DEMONSTRATIVOS
          </span>
        </div>

        <motion.div
          variants={indicatorGridVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3"
        >
          {indicators.map((indicator, index) => {
            const Icon = INDICATOR_ICON_MAP[indicator.id];
            const isSelected = selectedIndicator?.id === indicator.id;
            const isSeventhFullRow = index === indicators.length - 1;
            const accent = getIndicatorAccent(indicator);

            return (
              <motion.button
                key={indicator.id}
                type="button"
                variants={indicatorCardVariants}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  gameAudio.playSelect();
                  setSelectedIndicatorId(indicator.id);
                }}
                aria-pressed={isSelected}
                className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#0A1E3D] ${
                  isSeventhFullRow ? 'sm:col-span-2 xl:col-span-3' : ''
                } ${
                  isSelected
                    ? 'border-[#0A1E3D] bg-white shadow-md ring-1 ring-[#0A1E3D]'
                    : 'border-slate-200 bg-white shadow-xs hover:border-[#0A1E3D]/40 hover:shadow-sm'
                }`}
              >
                <div
                  className={
                    isSeventhFullRow
                      ? 'w-full lg:grid lg:grid-cols-12 lg:items-center lg:gap-6'
                      : 'w-full'
                  }
                >
                  <div className={isSeventhFullRow ? 'lg:col-span-5' : ''}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
                            isSelected
                              ? 'bg-[#0A1E3D] text-amber-300'
                              : 'bg-slate-100 text-[#0A1E3D] group-hover:bg-[#0A1E3D]/10'
                          }`}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-slate-900 truncate">
                            {indicator.label}
                          </h3>
                          <p className="text-[11px] text-slate-500 truncate">{indicator.unit}</p>
                        </div>
                      </div>
                      <span className="font-mono text-[11px] font-semibold text-slate-600 whitespace-nowrap shrink-0">
                        {indicator.trendDelta}
                      </span>
                    </div>

                    <p className="mt-3 font-mono text-2xl font-bold tracking-tight tabular-nums text-[#0A1E3D]">
                      {indicator.value}
                    </p>
                  </div>

                  {/* Live Animated Curve Sparkline */}
                  <div className={isSeventhFullRow ? 'mt-2.5 lg:col-span-7 lg:mt-0' : 'mt-2.5'}>
                    <AnimatedSparklineChart
                      series={indicator.series}
                      accentColor={accent}
                    />
                  </div>
                </div>

                <div className="mt-2.5 flex w-full items-center justify-between border-t border-slate-100 pt-2 text-[10px] font-medium tracking-wider text-slate-500">
                  <span>{indicator.demoLabel}</span>
                  <span className="font-mono tabular-nums whitespace-nowrap">
                    Ano {ACTIVE_COUNTRY_META.simulatedYear}
                  </span>
                </div>
              </motion.button>
            );
          })}
        </motion.div>

        {/* Live Historical Evolution Console */}
        {selectedIndicator && (
          <motion.div
            key={selectedIndicator.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="mt-4 rounded-2xl border border-[#1E3A5F] bg-[#07162E] p-4 text-white shadow-md sm:p-5"
          >
            <div className="mb-3.5 flex flex-col justify-between gap-2.5 border-b border-white/10 pb-3 sm:flex-row sm:items-center">
              <div>
                <p className="font-mono text-[11px] text-amber-300">
                  HISTÓRICO EVOLUTIVO · {selectedIndicator.demoLabel}
                </p>
                <h3 className="mt-0.5 text-lg font-bold text-white">
                  {selectedIndicator.label} — {selectedIndicator.value}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playClick();
                  onNavigate('economia');
                }}
                className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-white px-3.5 py-1.5 text-xs font-bold text-[#07162E] transition-colors hover:bg-slate-100 whitespace-nowrap"
              >
                <span>Painel econômico</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <InteractiveEvolutionChart
              title={selectedIndicator.label}
              series={selectedIndicator.series}
              accentColor={getIndicatorAccent(selectedIndicator)}
            />
          </motion.div>
        )}
      </section>

      {/* Notícias em Destaque na Entrada */}
      <FeaturedNewsDeck articles={news} onOpenNews={() => onNavigate('noticias')} />
    </div>
  );
}
