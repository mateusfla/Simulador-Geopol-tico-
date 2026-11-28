import type {
  CharacterProfile,
  GovernmentIndex,
  InstitutionalSeat,
  LegislativeBloc,
  MacroIndicator,
  NationSnapshot,
  NewsArticle,
  NewsImpactTag,
  PresidentialState,
} from '../types/simulation';
import { recordCharacterHistoryEvent } from './crisisAndProfileEngine';
import { attachNewsImage } from './newsImageHelper';

// Diretriz do jogo: 1 mês real (30 dias) = 1 ano simulado no jogo (12 meses)
export const REAL_MS_PER_GAME_YEAR = 30 * 24 * 60 * 60 * 1000;
export const REAL_MS_PER_GAME_MONTH = REAL_MS_PER_GAME_YEAR / 12; // 60 horas reais (2,5 dias)
export const REAL_MS_PER_GAME_QUARTER = REAL_MS_PER_GAME_YEAR / 4; // 7,5 dias reais

const MONTH_NAMES_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
] as const;

const MONTH_SHORT_PT = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
] as const;

export interface GameClockSnapshot {
  simulatedYear: number;
  simulatedMonthInYear: number;
  monthNamePt: string;
  monthShortPt: string;
  quarter: 1 | 2 | 3 | 4;
  totalSimulatedMonthsElapsed: number;
  monthProgressPercent: number;
  yearProgressPercent: number;
  nextMonthRemainingMs: number;
  nextMonthRemainingLabel: string;
  cycleLabel: string;
  shortHudLabel: string;
}

export function formatRemainingDurationPt(ms: number): string {
  const safeMs = Math.max(0, ms);
  const totalMinutes = Math.floor(safeMs / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  if (days > 0) {
    return `${days}d ${String(hours).padStart(2, '0')}h`;
  }
  if (hours > 0) {
    return `${hours}h ${String(minutes).padStart(2, '0')}m`;
  }
  return `${Math.max(1, minutes)}m`;
}

export function computeGameClockSnapshot(
  epochIso: string,
  nowMs: number = Date.now()
): GameClockSnapshot {
  const parsedEpoch = Date.parse(epochIso);
  const epochMs = Number.isFinite(parsedEpoch) ? parsedEpoch : nowMs;
  const elapsedMs = Math.max(0, nowMs - epochMs);

  const totalSimulatedMonthsElapsed = Math.floor(elapsedMs / REAL_MS_PER_GAME_MONTH);
  const simulatedYear = Math.floor(totalSimulatedMonthsElapsed / 12) + 1;
  const simulatedMonthInYear = (totalSimulatedMonthsElapsed % 12) + 1;
  const quarter = (Math.floor((simulatedMonthInYear - 1) / 3) + 1) as 1 | 2 | 3 | 4;

  const msIntoCurrentMonth = elapsedMs % REAL_MS_PER_GAME_MONTH;
  const monthProgressPercent = Math.min(
    100,
    Math.max(0, Math.round((msIntoCurrentMonth / REAL_MS_PER_GAME_MONTH) * 100))
  );
  const nextMonthRemainingMs = Math.max(0, REAL_MS_PER_GAME_MONTH - msIntoCurrentMonth);

  const msIntoCurrentYear = elapsedMs % REAL_MS_PER_GAME_YEAR;
  const yearProgressPercent = Math.min(
    100,
    Math.max(0, Math.round((msIntoCurrentYear / REAL_MS_PER_GAME_YEAR) * 100))
  );

  const monthNamePt = MONTH_NAMES_PT[simulatedMonthInYear - 1];
  const monthShortPt = MONTH_SHORT_PT[simulatedMonthInYear - 1];

  return {
    simulatedYear,
    simulatedMonthInYear,
    monthNamePt,
    monthShortPt,
    quarter,
    totalSimulatedMonthsElapsed,
    monthProgressPercent,
    yearProgressPercent,
    nextMonthRemainingMs,
    nextMonthRemainingLabel: formatRemainingDurationPt(nextMonthRemainingMs),
    cycleLabel: `Ano ${simulatedYear} · ${monthShortPt} (T${quarter})`,
    shortHudLabel: `Ano ${simulatedYear} · ${monthShortPt}`,
  };
}

function clampPercent(val: number): number {
  return Math.max(5, Math.min(95, Math.round(val)));
}

export function processAutomaticClockProgression(params: {
  state: PresidentialState;
  seats: InstitutionalSeat[];
  indices: GovernmentIndex[];
  indicators: MacroIndicator[];
  blocs: LegislativeBloc[];
  countries: NationSnapshot[];
  profiles?: CharacterProfile[];
  nowMs?: number;
}): {
  changed: boolean;
  clock: GameClockSnapshot;
  state: PresidentialState;
  indices: GovernmentIndex[];
  indicators: MacroIndicator[];
  blocs: LegislativeBloc[];
  countries: NationSnapshot[];
  profiles?: CharacterProfile[];
  bulletins: NewsArticle[];
} {
  const nowMs = params.nowMs ?? Date.now();
  const clock = computeGameClockSnapshot(params.state.simulationEpochIso, nowMs);

  const monthsToProcess = Math.min(
    12,
    Math.max(0, clock.totalSimulatedMonthsElapsed - params.state.lastProcessedMonthIndex)
  );

  if (monthsToProcess === 0 && params.state.cycleLabel === clock.cycleLabel) {
    return {
      changed: false,
      clock,
      state: params.state,
      indices: params.indices,
      indicators: params.indicators,
      blocs: params.blocs,
      countries: params.countries,
      profiles: params.profiles,
      bulletins: [],
    };
  }

  let nextState: PresidentialState = {
    ...params.state,
    cycleLabel: clock.cycleLabel,
    lastProcessedMonthIndex: clock.totalSimulatedMonthsElapsed,
  };

  if (monthsToProcess === 0) {
    return {
      changed: true,
      clock,
      state: nextState,
      indices: params.indices,
      indicators: params.indicators,
      blocs: params.blocs,
      countries: params.countries,
      profiles: params.profiles,
      bulletins: [],
    };
  }

  let nextIndices = [...params.indices];
  let nextProfiles = params.profiles ? [...params.profiles] : undefined;
  const bulletins: NewsArticle[] = [];

  const bcSeat = params.seats.find((s) => s.id === 'seat-bc');
  const congressSeat = params.seats.find((s) => s.id === 'seat-congresso');
  const fazendaSeat = params.seats.find((s) => s.id === 'seat-min-fazenda');

  const capitalGain = monthsToProcess * 12;
  const regeneratedCapital = Math.min(
    nextState.maxPoliticalCapital,
    nextState.politicalCapital + capitalGain
  );

  const updatedDirectives = nextState.directives.map((dir) =>
    dir.status === 'em-vigor' ? { ...dir, status: 'concluida' as const } : dir
  );

  nextState = {
    ...nextState,
    politicalCapital: regeneratedCapital,
    directives: updatedDirectives,
  };

  // Autonomous AI reaction on month turnover
  const aiTurnIndex = clock.totalSimulatedMonthsElapsed % 3;
  const impacts: NewsImpactTag[] = [
    { label: 'Capital Político', delta: `+${capitalGain} cap.`, tone: 'positive' },
  ];

  let aiHeadline = `Virada mensal automática: ${clock.monthNamePt} do Ano ${clock.simulatedYear}`;
  let aiSource = 'Relógio Geopolítico Oficial';
  let aiActor = 'Agentes Institucionais (IA)';
  let aiBody = `A escala contínua (1 mês real = 1 ano no jogo) avançou para ${clock.cycleLabel}, recompondo ${regeneratedCapital}/${nextState.maxPoliticalCapital} de capital político.`;
  let actedSeat: InstitutionalSeat | undefined;

  if (aiTurnIndex === 1 && bcSeat?.controllerType === 'ai') {
    actedSeat = bcSeat;
    nextIndices = nextIndices.map((idx) =>
      idx.id === 'confianca-mercado'
        ? { ...idx, valuePercent: clampPercent(idx.valuePercent + 1), delta: '+1 p.p. BC (IA)' }
        : idx
    );
    impacts.push({ label: 'Confiança Econômica', delta: '+1 p.p.', tone: 'positive' });
    aiHeadline = `${bcSeat.holderName} publica revisão monetária de ${clock.monthNamePt}`;
    aiSource = 'Banco Central · Relatório Mensal';
    aiActor = `${bcSeat.holderName} · Banco Central`;
    aiBody = `${bcSeat.holderName} manteve a âncora inflacionária sob acompanhamento automático do ciclo ${clock.cycleLabel}, preservando a confiança do mercado.`;
  } else if (aiTurnIndex === 2 && congressSeat?.controllerType === 'ai') {
    actedSeat = congressSeat;
    nextIndices = nextIndices.map((idx) =>
      idx.id === 'estabilidade'
        ? { ...idx, valuePercent: clampPercent(idx.valuePercent + 1), delta: '+1% rito mensal' }
        : idx
    );
    impacts.push({ label: 'Estabilidade', delta: '+1%', tone: 'positive' });
    aiHeadline = `${congressSeat.holderName} atualiza calendário das comissões em ${clock.monthNamePt}`;
    aiSource = 'Agência Legislativa';
    aiActor = `${congressSeat.holderName} · Congresso`;
    aiBody = `Na abertura automática de ${clock.cycleLabel}, a Mesa Diretora em IA reorganizou a pauta de votações conforme o peso atual das bancadas.`;
  } else if (fazendaSeat?.controllerType === 'ai') {
    actedSeat = fazendaSeat;
    nextIndices = nextIndices.map((idx) =>
      idx.id === 'aprovacao'
        ? { ...idx, valuePercent: clampPercent(idx.valuePercent + 1), delta: '+1% balanço' }
        : idx
    );
    impacts.push({ label: 'Aprovação Popular', delta: '+1%', tone: 'positive' });
    aiHeadline = `${fazendaSeat.holderName} divulga balanço fiscal de ${clock.monthNamePt}`;
    aiSource = 'Ministério da Fazenda';
    aiActor = `${fazendaSeat.holderName} · Fazenda`;
    aiBody = `A equipe econômica em IA consolidou as metas do plano presidencial para ${clock.cycleLabel} e recompôs a capacidade de despacho do Executivo.`;
  }

  if (nextProfiles && actedSeat) {
    nextProfiles = recordCharacterHistoryEvent(nextProfiles, {
      profileId: actedSeat.activeProfileId,
      seatId: actedSeat.id,
      fallbackName: actedSeat.holderName,
      cycleLabel: clock.cycleLabel,
      type: 'autonomo',
      title: `Ação autônoma mensal (${clock.monthNamePt})`,
      summary: aiBody,
      officeTitle: actedSeat.officeTitle,
      impactNote: 'Evolução mensal automática (IA)',
      tone: 'positive',
      competenceDelta: 1,
    });
  }

  const unresolvedCount = nextState.activeCrises?.length ?? 0;
  if (unresolvedCount > 0) {
    nextIndices = nextIndices.map((idx) =>
      idx.id === 'estabilidade'
        ? {
            ...idx,
            valuePercent: clampPercent(idx.valuePercent - unresolvedCount),
            delta: `-${unresolvedCount}% crise aberta`,
          }
        : idx
    );
    impacts.push({
      label: 'Crises Abertas',
      delta: `-${unresolvedCount}% Estab.`,
      tone: 'negative',
    });
    aiBody += ` Atenção: ${unresolvedCount} crise(s) ativa(s) sem contenção pressionam a estabilidade institucional na virada do mês.`;
  }

  bulletins.push(
    attachNewsImage({
      id: `news-clock-${clock.totalSimulatedMonthsElapsed}-${nowMs}`,
      title: aiHeadline,
      category: aiTurnIndex === 1 ? 'Economia' : 'Institucional',
      publishedLabel: `${clock.cycleLabel} · Ciclo Automático`,
      sourceDesk: aiSource,
      origin: 'ia',
      actorLabel: aiActor,
      affectedSystems: [
        'Presidência',
        aiTurnIndex === 1 ? 'Banco Central' : aiTurnIndex === 2 ? 'Congresso Nacional' : 'Economia',
        'Índices do Governo',
      ],
      impacts,
      summary: `Ciclo avançou automaticamente (1 mês real = 1 ano no jogo) para ${clock.cycleLabel}. Capital político recomposto para ${regeneratedCapital}/${nextState.maxPoliticalCapital}.`,
      body: aiBody,
    })
  );

  return {
    changed: true,
    clock,
    state: nextState,
    indices: nextIndices,
    indicators: params.indicators,
    blocs: params.blocs,
    countries: params.countries,
    profiles: nextProfiles,
    bulletins,
  };
}
