import type {
  CabinetDispatchItem,
  DecreeFocusId,
  DirectiveIntensity,
  DirectiveKind,
  DirectiveStatus,
  ExecutiveDirective,
  ExecutiveExecutionMode,
  GovernmentIndex,
  InstitutionalSeat,
  LegislativeBloc,
  MacroIndicator,
  MinistryAutonomyMode,
  NationSnapshot,
  NewsArticle,
  NewsImpactTag,
  PolicyLever,
  PresidentialInstrument,
  PresidentialPlanId,
  PresidentialState,
  SupremePresidentialActionId,
} from '../types/simulation';
import {
  getFreeActCost,
  getInstrumentMeta,
  INITIAL_POLICY_LEVERS,
  interpretFreePresidentialAct,
} from './decreeInterpreter';
import { attachNewsImage } from './newsImageHelper';
import { appendHistoryPoint } from './simulationHelpers';

export interface PresidentialStrategicPlan {
  id: PresidentialPlanId;
  title: string;
  subtitle: string;
  focusLabel: string;
  bonusNote: string;
}

export const PRESIDENTIAL_STRATEGIC_PLANS: PresidentialStrategicPlan[] = [
  {
    id: 'estabilidade-fiscal',
    title: 'Estabilidade Fiscal e Institucional',
    subtitle: 'Âncora orçamentária, previsibilidade jurídica e confiança de mercado.',
    focusLabel: 'Confiança + Equilíbrio',
    bonusNote: 'Reduz desgaste com Tesouro e Banco Central em despachos econômicos.',
  },
  {
    id: 'expansao-infraestrutura',
    title: 'Infraestrutura e Energia Integrada',
    subtitle: 'Prioridade para ferrovias, portos sul-americanos e matriz elétrica.',
    focusLabel: 'Logística + Investimento',
    bonusNote: 'Eleva prontidão de Infraestrutura e atrai pautas produtivas no Congresso.',
  },
  {
    id: 'integracao-regional',
    title: 'Integração Sul-Americana',
    subtitle: 'Corredores bioceânicos e acordos bilaterais com vizinhos.',
    focusLabel: 'Diplomacia + Comércio',
    bonusNote: 'Facilita tratados com países liderados por IA ou jogadores reais.',
  },
  {
    id: 'pacto-social',
    title: 'Pacto Social e Qualificação',
    subtitle: 'Ensino técnico, saneamento federativo e geração de emprego.',
    focusLabel: 'Aprovação + Coesão',
    bonusNote: 'Fortalece aprovação popular para negociações legislativas.',
  },
];

export interface DecreeFocusOption {
  id: DecreeFocusId;
  label: string;
  summary: string;
  impactPreview: string;
}

export const DECREE_FOCUS_OPTIONS: DecreeFocusOption[] = [
  {
    id: 'desburocratizacao-portuaria',
    label: 'Desburocratização Portuária e Aduaneira',
    summary: 'Destrava despachos de exportação e concessões logísticas imediatas.',
    impactPreview: '+PIB · +Arrecadação · +Confiança',
  },
  {
    id: 'incentivo-industrial',
    label: 'Crédito Produtivo e Reindustrialização',
    summary: 'Direciona garantias federais à transformação energética e manufatura.',
    impactPreview: '+PIB · +Aprovação · +Dívida Pública',
  },
  {
    id: 'contingenciamento-preventivo',
    label: 'Teto Executivo e Meta Fiscal Rígida',
    summary: 'Contém despesas não obrigatórias e reforça solidez da dívida pública.',
    impactPreview: '-Dívida · -Inflação · +Confiança · -Aprovação',
  },
  {
    id: 'saneamento-emprego',
    label: 'Frente Federativa de Saneamento e Emprego',
    summary: 'Expande obras municipais de saneamento básico e qualificação técnica.',
    impactPreview: '+Aprovação · +Estabilidade · +Dívida Pública',
  },
  {
    id: 'alivio-tributario',
    label: 'Desoneração Produtiva e Consumo Interno',
    summary: 'Reduz alíquotas sobre bens industriais e cesta básica para aquecer demanda.',
    impactPreview: '+PIB · +Aprovação · -Arrecadação · Pressão Inflação',
  },
  {
    id: 'estabilizacao-cambial',
    label: 'Blindagem Cambial e Reserva Exportadora',
    summary: 'Coordena fluxo de divisas e contratos futuros para conter volatilidade do real.',
    impactPreview: '-Câmbio (Real mais forte) · -Inflação · +Confiança',
  },
];

export const DIRECTIVE_INTENSITY_OPTIONS: Array<{
  id: DirectiveIntensity;
  label: string;
  costMultiplier: number;
  effectMultiplier: number;
  description: string;
}> = [
  {
    id: 'moderado',
    label: 'Moderado',
    costMultiplier: 0.7,
    effectMultiplier: 0.7,
    description: 'Menor custo de capital e desgaste institucional reduzido.',
  },
  {
    id: 'estrategico',
    label: 'Estratégico',
    costMultiplier: 1,
    effectMultiplier: 1,
    description: 'Equilíbrio padrão entre impacto econômico e reação das IAs.',
  },
  {
    id: 'estruturante',
    label: 'Estruturante',
    costMultiplier: 1.4,
    effectMultiplier: 1.5,
    description: 'Impacto máximo nos gráficos e reação intensa dos poderes.',
  },
];

export const DIRECTIVE_COST_BY_KIND: Record<DirectiveKind, number> = {
  'diretriz-ministerial': 10,
  'proposta-congresso': 15,
  'decreto-executivo': 20,
  'articulacao-politica': 15,
  'acordo-regional': 15,
  pronunciamento: 10,
};

export function getDirectiveCost(
  kind: DirectiveKind,
  intensity: DirectiveIntensity = 'estrategico'
): number {
  const base = DIRECTIVE_COST_BY_KIND[kind];
  const cfg = DIRECTIVE_INTENSITY_OPTIONS.find((item) => item.id === intensity);
  const multiplier = cfg?.costMultiplier ?? 1;
  return Math.max(5, Math.round(base * multiplier));
}

function getIntensityScale(intensity: DirectiveIntensity = 'estrategico'): {
  effectScale: number;
  label: string;
} {
  const found = DIRECTIVE_INTENSITY_OPTIONS.find((item) => item.id === intensity);
  return {
    effectScale: found?.effectMultiplier ?? 1,
    label: found?.label ?? 'Estratégico',
  };
}

export function getDirectiveKindLabel(kind: DirectiveKind): string {
  switch (kind) {
    case 'diretriz-ministerial':
      return 'Diretriz Ministerial';
    case 'proposta-congresso':
      return 'Proposta ao Congresso';
    case 'decreto-executivo':
      return 'Decreto Executivo';
    case 'articulacao-politica':
      return 'Articulação Política';
    case 'acordo-regional':
      return 'Acordo Regional';
    default:
      return 'Pronunciamento Oficial';
  }
}

export function getDirectiveStatusLabel(status: DirectiveStatus): string {
  switch (status) {
    case 'em-vigor':
      return 'Em vigor';
    case 'em-tramitacao':
      return 'Em tramitação no Congresso';
    case 'aguardando-titular':
      return 'Aguardando jogador titular';
    default:
      return 'Concluída';
  }
}

export function getLegislativeQuorumSummary(
  baseSeats: number,
  totalSeats = 513
): {
  baseSeats: number;
  totalSeats: number;
  simpleMajority: number;
  constitutionalQuorum: number;
  votesNeededForMajority: number;
  votesNeededForPec: number;
  majorityStatus: 'Maioria formada' | 'Articulação necessária';
} {
  const simpleMajority = Math.floor(totalSeats / 2) + 1;
  const constitutionalQuorum = Math.ceil((totalSeats * 3) / 5);
  const votesNeededForMajority = Math.max(0, simpleMajority - baseSeats);
  const votesNeededForPec = Math.max(0, constitutionalQuorum - baseSeats);
  return {
    baseSeats,
    totalSeats,
    simpleMajority,
    constitutionalQuorum,
    votesNeededForMajority,
    votesNeededForPec,
    majorityStatus:
      votesNeededForMajority === 0 ? 'Maioria formada' : 'Articulação necessária',
  };
}

export function normalizeMinistryBudgetShares(
  configs: PresidentialState['ministryConfigs'],
  changedSeatId: string,
  newShare: number
): PresidentialState['ministryConfigs'] {
  const clamped = Math.max(10, Math.min(55, Math.round(newShare)));
  const others = configs.filter((c) => c.seatId !== changedSeatId);
  const remaining = 100 - clamped;
  const currentOthersSum = others.reduce((acc, c) => acc + c.budgetSharePercent, 0);

  let allocated = 0;
  const updatedOthers = others.map((item, idx) => {
    if (idx === others.length - 1) {
      return {
        ...item,
        budgetSharePercent: Math.max(5, remaining - allocated),
      };
    }
    const ratio =
      currentOthersSum > 0 ? item.budgetSharePercent / currentOthersSum : 1 / others.length;
    const share = Math.max(5, Math.round(remaining * ratio));
    allocated += share;
    return {
      ...item,
      budgetSharePercent: share,
    };
  });

  return configs.map((c) => {
    if (c.seatId === changedSeatId) {
      return { ...c, budgetSharePercent: clamped };
    }
    return updatedOthers.find((u) => u.seatId === c.seatId) ?? c;
  });
}

function clampIndex(value: number): number {
  return Math.max(5, Math.min(95, Math.round(value)));
}

function roundScaledInt(base: number, scale: number): number {
  const raw = base * scale;
  if (raw === 0) return 0;
  return raw > 0 ? Math.max(1, Math.round(raw)) : Math.min(-1, Math.round(raw));
}

function formatBrSigned(value: number, decimals: number, suffix = ''): string {
  const sign = value > 0 ? '+' : value < 0 ? '-' : '';
  const absFormatted = Math.abs(value).toLocaleString('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${sign}${absFormatted}${suffix}`;
}

function updateSingleMacroIndicator(
  indicators: MacroIndicator[],
  id: MacroIndicator['id'],
  deltaValue: number,
  options: {
    decimals: number;
    prefix?: string;
    suffix?: string;
    trendLabel: string;
    trendDirection: 'up' | 'down' | 'neutral';
    periodLabel: string;
    eventTitle: string;
    eventNote: string;
  }
): MacroIndicator[] {
  return indicators.map((ind) => {
    if (ind.id !== id) return ind;
    const lastSeriesValue = ind.series[ind.series.length - 1]?.value ?? 0;
    const nextSeriesValue = Number(
      Math.max(0.1, lastSeriesValue + deltaValue).toFixed(options.decimals)
    );
    const formattedNumber = nextSeriesValue.toLocaleString('pt-BR', {
      minimumFractionDigits: options.decimals,
      maximumFractionDigits: options.decimals,
    });
    const formatted = `${options.prefix ?? ''}${formattedNumber}${options.suffix ?? ''}`;

    const nextNumeric =
      id === 'pib' || id === 'arrecadacao-publica'
        ? Math.round(nextSeriesValue * 1000)
        : nextSeriesValue;

    return {
      ...ind,
      value: formatted,
      numericValue: nextNumeric,
      trendDelta: options.trendLabel,
      trendDirection: options.trendDirection,
      series: appendHistoryPoint(ind.series, {
        period: options.periodLabel,
        value: nextSeriesValue,
        formatted,
        cycleYear: 1,
        eventTitle: options.eventTitle,
        eventNote: options.eventNote,
      }),
    };
  });
}

export function setPresidentialPlan(
  state: PresidentialState,
  indices: GovernmentIndex[],
  seats: InstitutionalSeat[],
  planId: PresidentialPlanId,
  presidentName: string
): {
  state: PresidentialState;
  indices: GovernmentIndex[];
  bulletins: NewsArticle[];
} {
  if (state.activePlanId === planId) {
    return { state, indices, bulletins: [] };
  }

  const plan = PRESIDENTIAL_STRATEGIC_PLANS.find((p) => p.id === planId);
  if (!plan) {
    return { state, indices, bulletins: [] };
  }

  const impacts: NewsImpactTag[] = [];
  const updatedIndices = indices.map((idx) => {
    if (planId === 'estabilidade-fiscal' && idx.id === 'confianca-mercado') {
      impacts.push({ label: 'Confiança Econômica', delta: '+2 p.p.', tone: 'positive' });
      return { ...idx, valuePercent: clampIndex(idx.valuePercent + 2), delta: '+2 p.p. plano' };
    }
    if (planId === 'pacto-social' && idx.id === 'aprovacao') {
      impacts.push({ label: 'Aprovação Popular', delta: '+2%', tone: 'positive' });
      return { ...idx, valuePercent: clampIndex(idx.valuePercent + 2), delta: '+2 p.p. pacto' };
    }
    if (planId === 'integracao-regional' && idx.id === 'estabilidade') {
      impacts.push({ label: 'Estabilidade', delta: '+1%', tone: 'positive' });
      return { ...idx, valuePercent: clampIndex(idx.valuePercent + 1), delta: '+1 p.p. regional' };
    }
    if (planId === 'expansao-infraestrutura' && idx.id === 'confianca-mercado') {
      impacts.push({ label: 'Confiança Econômica', delta: '+1 p.p.', tone: 'positive' });
      return { ...idx, valuePercent: clampIndex(idx.valuePercent + 1), delta: '+1 p.p. obras' };
    }
    return idx;
  });

  const stamp = Date.now();
  const planBulletin: NewsArticle = attachNewsImage({
    id: `news-plan-${stamp}`,
    title: `Presidência define eixo "${plan.title}" para o ${state.cycleLabel}`,
    category: 'Institucional',
    publishedLabel: `${state.cycleLabel} · Plano de Governo`,
    sourceDesk: 'Casa Civil da Presidência',
    origin: 'presidencia',
    actorLabel: `${presidentName} (Presidência)`,
    affectedSystems: ['Presidência', 'Índices do Governo'],
    impacts,
    summary: `${presidentName} oficializou a prioridade estratégica "${plan.title}" (${plan.focusLabel}) para orientar ministérios e articulação institucional.`,
    body: `${plan.subtitle} ${plan.bonusNote}`,
  });

  const bcSeat = seats.find((s) => s.id === 'seat-bc');
  const congressSeat = seats.find((s) => s.id === 'seat-congresso');
  const aiName =
    planId === 'estabilidade-fiscal' || planId === 'expansao-infraestrutura'
      ? bcSeat?.holderName ?? 'Banco Central (IA)'
      : congressSeat?.holderName ?? 'Congresso Nacional (IA)';

  const aiReaction: NewsArticle = attachNewsImage({
    id: `news-plan-ai-${stamp}`,
    title: `${aiName} reage ao novo eixo "${plan.title}"`,
    category: planId === 'integracao-regional' ? 'Diplomacia' : 'Economia',
    publishedLabel: `${state.cycleLabel} · Reação Institucional`,
    sourceDesk: 'Observatório de Poderes',
    origin: 'ia',
    actorLabel: `${aiName} · Resposta Automática`,
    affectedSystems: ['Presidência', 'Banco Central', 'Congresso Nacional'],
    impacts: [{ label: 'Alinhamento IA', delta: 'Diretriz absorvida', tone: 'neutral' }],
    summary: `Agente institucional avalia os efeitos de "${plan.title}" sobre previsibilidade orçamentária e tramitação no Congresso.`,
    body: `${aiName} recalibrou os parâmetros internos de resposta para acompanhar a agenda "${plan.title}" durante o ${state.cycleLabel}.`,
  });

  return {
    state: {
      ...state,
      activePlanId: planId,
    },
    indices: updatedIndices,
    bulletins: [aiReaction, planBulletin],
  };
}

export function updateMinistryConfig(
  state: PresidentialState,
  seats: InstitutionalSeat[],
  indices: GovernmentIndex[],
  seatId: string,
  updates: {
    autonomyMode?: MinistryAutonomyMode;
    budgetSharePercent?: number;
    strategicGoal?: string;
  },
  presidentName: string
): {
  state: PresidentialState;
  indices: GovernmentIndex[];
  bulletins: NewsArticle[];
} {
  const previousCfg = state.ministryConfigs.find((c) => c.seatId === seatId);
  const targetSeat = seats.find((s) => s.id === seatId);
  const ministryName = targetSeat?.officeTitle ?? 'Ministério Federal';
  const ministerName = targetSeat?.holderName ?? 'Titular da Pasta';
  const isHumanSeat = targetSeat?.controllerType === 'human';

  const cleanedGoal = updates.strategicGoal?.trim();

  let nextConfigs = state.ministryConfigs.map((cfg) => {
    if (cfg.seatId !== seatId) return cfg;
    const autonomyBoost =
      updates.autonomyMode === 'supervisao-presidencial'
        ? Math.min(98, cfg.readinessScore + 3)
        : updates.autonomyMode === 'ia-autonoma'
        ? Math.max(72, cfg.readinessScore - 1)
        : updates.autonomyMode === 'comando-jogador'
        ? Math.min(96, cfg.readinessScore + 2)
        : cleanedGoal && cleanedGoal !== cfg.strategicGoal
        ? Math.min(96, cfg.readinessScore + 1)
        : cfg.readinessScore;
    return {
      ...cfg,
      autonomyMode: updates.autonomyMode ?? cfg.autonomyMode,
      strategicGoal: cleanedGoal && cleanedGoal.length > 0 ? cleanedGoal : cfg.strategicGoal,
      readinessScore: autonomyBoost,
    };
  });

  if (typeof updates.budgetSharePercent === 'number') {
    nextConfigs = normalizeMinistryBudgetShares(
      nextConfigs,
      seatId,
      updates.budgetSharePercent
    );
  }

  const updatedCfg = nextConfigs.find((c) => c.seatId === seatId);
  let nextIndices = [...indices];
  const bulletins: NewsArticle[] = [];
  const stamp = Date.now();

  if (
    typeof updates.budgetSharePercent === 'number' &&
    previousCfg &&
    updatedCfg &&
    updatedCfg.budgetSharePercent !== previousCfg.budgetSharePercent
  ) {
    const delta = updatedCfg.budgetSharePercent - previousCfg.budgetSharePercent;
    const sign = delta > 0 ? '+' : '';
    const impacts: NewsImpactTag[] = [
      {
        label: 'Fatia da Pasta',
        delta: `${updatedCfg.budgetSharePercent}% (${sign}${delta} p.p.)`,
        tone: delta > 0 ? 'positive' : 'neutral',
      },
    ];

    if (seatId === 'seat-min-fazenda') {
      const shift = delta > 0 ? 1 : -1;
      nextIndices = nextIndices.map((idx) =>
        idx.id === 'confianca-mercado'
          ? {
              ...idx,
              valuePercent: clampIndex(idx.valuePercent + shift),
              delta: `${shift > 0 ? '+' : ''}${shift} p.p. Fazenda`,
            }
          : idx
      );
      impacts.push({
        label: 'Confiança Econômica',
        delta: `${shift > 0 ? '+' : ''}${shift} p.p.`,
        tone: shift > 0 ? 'positive' : 'negative',
      });
    } else if (seatId === 'seat-min-infra' || seatId === 'seat-min-justica') {
      const shift = delta > 0 ? 1 : -1;
      nextIndices = nextIndices.map((idx) =>
        idx.id === 'estabilidade'
          ? {
              ...idx,
              valuePercent: clampIndex(idx.valuePercent + shift),
              delta: `${shift > 0 ? '+' : ''}${shift}% pasta`,
            }
          : idx
      );
      impacts.push({
        label: 'Estabilidade',
        delta: `${shift > 0 ? '+' : ''}${shift}%`,
        tone: shift > 0 ? 'positive' : 'negative',
      });
    } else if (seatId === 'seat-min-exterior') {
      const shift = delta > 0 ? 1 : -1;
      nextIndices = nextIndices.map((idx) =>
        idx.id === 'aprovacao'
          ? {
              ...idx,
              valuePercent: clampIndex(idx.valuePercent + shift),
              delta: `${shift > 0 ? '+' : ''}${shift}% diplom.`,
            }
          : idx
      );
      impacts.push({
        label: 'Aprovação Popular',
        delta: `${shift > 0 ? '+' : ''}${shift}%`,
        tone: shift > 0 ? 'positive' : 'negative',
      });
    }

    if (isHumanSeat && delta < 0) {
      nextIndices = nextIndices.map((idx) =>
        idx.id === 'estabilidade'
          ? { ...idx, valuePercent: clampIndex(idx.valuePercent - 1), delta: '-1% corte titular' }
          : idx
      );
      impacts.push({ label: 'Atrito com Titular', delta: '-1% Estabilidade', tone: 'negative' });
    }

    bulletins.push(
      attachNewsImage({
        id: `news-budget-${stamp}`,
        title: `Presidência redefine dotação de ${ministryName} para ${updatedCfg.budgetSharePercent}%`,
        category: seatId === 'seat-min-fazenda' ? 'Economia' : 'Institucional',
        publishedLabel: `${state.cycleLabel} · Orçamento do Gabinete`,
        sourceDesk: 'Casa Civil & Orçamento',
        origin: 'presidencia',
        actorLabel: `${presidentName} (Presidência)`,
        affectedSystems: ['Presidência', ministryName, 'Índices do Governo'],
        impacts,
        summary: `Alocação da pasta (${ministerName}) foi ajustada de ${previousCfg.budgetSharePercent}% para ${updatedCfg.budgetSharePercent}%, rebalanceando os demais ministérios em 100%.`,
        body: `${ministerName} recebeu o novo teto proporcional de ${updatedCfg.budgetSharePercent}%${
          isHumanSeat
            ? ' por ato direto da Presidência sobre pasta ocupada por jogador real'
            : ''
        } e já opera com a meta "${updatedCfg.strategicGoal}".`,
      })
    );
  }

  if (
    updates.autonomyMode &&
    previousCfg &&
    updates.autonomyMode !== previousCfg.autonomyMode
  ) {
    const isDirect = updates.autonomyMode === 'supervisao-presidencial';
    const stabilityDelta = isDirect ? (isHumanSeat ? -1 : 1) : isHumanSeat ? 1 : 0;

    if (stabilityDelta !== 0) {
      nextIndices = nextIndices.map((idx) =>
        idx.id === 'estabilidade'
          ? {
              ...idx,
              valuePercent: clampIndex(idx.valuePercent + stabilityDelta),
              delta: isDirect
                ? isHumanSeat
                  ? '-1% intervenção'
                  : '+1% supervisão'
                : '+1% autonomia',
            }
          : idx
      );
    }

    const modeLabel =
      updates.autonomyMode === 'supervisao-presidencial'
        ? 'Supervisão Direta'
        : updates.autonomyMode === 'comando-jogador'
        ? 'Autonomia do Titular'
        : 'IA Autônoma';

    bulletins.unshift(
      attachNewsImage({
        id: `news-autonomy-${stamp}`,
        title: isDirect
          ? `${ministryName} passa a operar sob Intervenção Direta do Planalto`
          : `${ministryName} adota regime de ${modeLabel}`,
        category: 'Institucional',
        publishedLabel: `${state.cycleLabel} · Gestão Ministerial`,
        sourceDesk: 'Secretaria de Governo',
        origin: isHumanSeat && !isDirect ? 'jogador' : isDirect ? 'presidencia' : 'ia',
        actorLabel: `${ministerName} · ${modeLabel}`,
        affectedSystems: ['Presidência', ministryName, 'Índices do Governo'],
        impacts: [
          {
            label: 'Prontidão da Pasta',
            delta: `${updatedCfg?.readinessScore ?? 82}%`,
            tone: isDirect ? 'positive' : 'neutral',
          },
          {
            label: 'Regime',
            delta: modeLabel,
            tone: 'neutral',
          },
          ...(stabilityDelta !== 0
            ? [
                {
                  label: 'Estabilidade',
                  delta: `${stabilityDelta > 0 ? '+' : ''}${stabilityDelta}%`,
                  tone: (stabilityDelta > 0 ? 'positive' : 'negative') as 'positive' | 'negative',
                },
              ]
            : []),
        ],
        summary: isDirect
          ? `${presidentName} assumiu coordenação direta sobre ${ministerName} em ${ministryName}${
              isHumanSeat ? ' mesmo com titular humano nomeado' : ''
            }.`
          : `${ministerName} passou a conduzir a pasta sob o modelo "${modeLabel}" no ${state.cycleLabel}.`,
        body: `A alteração do regime de condução atualizou a prontidão ministerial para ${
          updatedCfg?.readinessScore ?? 82
        }% e ajustou os canais de resposta entre o Planalto e ${ministryName}.`,
      })
    );
  }

  if (cleanedGoal && previousCfg && cleanedGoal !== previousCfg.strategicGoal) {
    bulletins.unshift(
      attachNewsImage({
        id: `news-goal-${stamp}`,
        title: `Presidência atualiza meta de ${ministryName}`,
        category: seatId === 'seat-min-fazenda' ? 'Economia' : 'Institucional',
        publishedLabel: `${state.cycleLabel} · Meta Ministerial`,
        sourceDesk: 'Casa Civil',
        origin: 'presidencia',
        actorLabel: `${presidentName} → ${ministerName}`,
        affectedSystems: ['Presidência', ministryName],
        impacts: [
          { label: 'Prontidão', delta: `${updatedCfg?.readinessScore ?? 82}%`, tone: 'positive' },
          {
            label: 'Titular',
            delta: isHumanSeat ? 'Jogador Real notificado' : 'IA alinhada',
            tone: 'neutral',
          },
        ],
        summary: `Nova meta definida diretamente para ${ministryName}: "${cleanedGoal}".`,
        body: `${ministerName} recebeu a revisão de meta estratégica determinada pela Presidência da República no ${state.cycleLabel}, com aplicação imediata no painel ministerial.`,
      })
    );
  }

  return {
    state: {
      ...state,
      ministryConfigs: nextConfigs,
    },
    indices: nextIndices,
    bulletins,
  };
}

export interface IssueDirectiveParams {
  kind: DirectiveKind;
  targetSeatId: string;
  decreeFocusId?: DecreeFocusId;
  intensity?: DirectiveIntensity;
  executionMode?: ExecutiveExecutionMode;
  title: string;
  summary: string;
}

export interface DirectivePreviewSummary {
  cost: number;
  intensityLabel: string;
  targetHolderLabel: string;
  isHumanOverride: boolean;
  affectedSystems: string[];
  estimatedImpacts: NewsImpactTag[];
  expectedReactionNote: string;
}

export function previewDirectiveConsequences(params: {
  seats: InstitutionalSeat[];
  blocs: LegislativeBloc[];
  countries: NationSnapshot[];
  directive: Pick<
    IssueDirectiveParams,
    'kind' | 'targetSeatId' | 'decreeFocusId' | 'intensity' | 'executionMode'
  >;
}): DirectivePreviewSummary {
  const intensity = params.directive.intensity ?? 'estrategico';
  const executionMode = params.directive.executionMode ?? 'intervencao-direta';
  const cost = getDirectiveCost(params.directive.kind, intensity);
  const { effectScale, label: intensityLabel } = getIntensityScale(intensity);
  const targetSeat = params.seats.find((s) => s.id === params.directive.targetSeatId);
  const isHumanTarget =
    Boolean(targetSeat) &&
    targetSeat?.controllerType === 'human' &&
    targetSeat?.id !== 'seat-presidencia';
  const isHumanOverride = isHumanTarget && executionMode === 'intervencao-direta';

  const targetHolderLabel = targetSeat
    ? targetSeat.controllerType === 'human'
      ? `${targetSeat.holderName} (Jogador Real)`
      : targetSeat.controllerType === 'invited'
      ? `${targetSeat.holderName} (Convite)`
      : targetSeat.holderName.includes('(IA)')
      ? targetSeat.holderName
      : `${targetSeat.holderName} (IA)`
    : 'Administração Federal';

  const affectedSystems: string[] = ['Presidência', 'Notícias'];
  const estimatedImpacts: NewsImpactTag[] = [
    { label: 'Capital Político', delta: `-${cost} cap.`, tone: 'neutral' },
  ];
  let expectedReactionNote = 'Agentes de IA atualizarão pareceres na imprensa.';

  if (params.directive.kind === 'decreto-executivo') {
    const focus = params.directive.decreeFocusId ?? 'desburocratizacao-portuaria';
    affectedSystems.push('Panorama Nacional', 'Economia', 'Banco Central', 'Tesouro Nacional');
    if (focus === 'desburocratizacao-portuaria') {
      estimatedImpacts.push(
        { label: 'PIB', delta: `${formatBrSigned(0.14 * effectScale, 2, ' tri')}`, tone: 'positive' },
        { label: 'Arrecadação', delta: `${formatBrSigned(0.05 * effectScale, 2, ' tri')}`, tone: 'positive' },
        { label: 'Confiança', delta: `+${roundScaledInt(3, effectScale)} p.p.`, tone: 'positive' }
      );
      expectedReactionNote = 'Tesouro Nacional (IA) projetará expansão da receita aduaneira.';
    } else if (focus === 'incentivo-industrial') {
      estimatedImpacts.push(
        { label: 'PIB', delta: `${formatBrSigned(0.18 * effectScale, 2, ' tri')}`, tone: 'positive' },
        { label: 'Dívida Pública', delta: `${formatBrSigned(0.35 * effectScale, 2, ' p.p.')}`, tone: 'negative' },
        { label: 'Aprovação', delta: `+${roundScaledInt(2, effectScale)}%`, tone: 'positive' }
      );
      expectedReactionNote = 'Banco Central (IA) emitirá alerta prudencial sobre expansão da dívida.';
    } else if (focus === 'contingenciamento-preventivo') {
      estimatedImpacts.push(
        { label: 'Dívida Pública', delta: `${formatBrSigned(-0.45 * effectScale, 2, ' p.p.')}`, tone: 'positive' },
        { label: 'Inflação', delta: `${formatBrSigned(-0.15 * effectScale, 2, '%')}`, tone: 'positive' },
        { label: 'Confiança', delta: `+${roundScaledInt(4, effectScale)} p.p.`, tone: 'positive' }
      );
      expectedReactionNote = 'Banco Central (IA) elogiará a âncora fiscal com queda de prêmio de risco.';
    } else if (focus === 'alivio-tributario') {
      estimatedImpacts.push(
        { label: 'PIB', delta: `${formatBrSigned(0.12 * effectScale, 2, ' tri')}`, tone: 'positive' },
        { label: 'Arrecadação', delta: `${formatBrSigned(-0.06 * effectScale, 2, ' tri')}`, tone: 'negative' },
        { label: 'Inflação', delta: `${formatBrSigned(0.12 * effectScale, 2, '%')}`, tone: 'negative' }
      );
      expectedReactionNote = 'Tesouro e Banco Central (IA) reagirão sobre renúncia fiscal e demanda.';
    } else if (focus === 'estabilizacao-cambial') {
      estimatedImpacts.push(
        { label: 'Cotação Câmbio', delta: `${formatBrSigned(-0.08 * effectScale, 2)}`, tone: 'positive' },
        { label: 'Inflação', delta: `${formatBrSigned(-0.12 * effectScale, 2, '%')}`, tone: 'positive' },
        { label: 'Confiança', delta: `+${roundScaledInt(2, effectScale)} p.p.`, tone: 'positive' }
      );
      expectedReactionNote = 'Banco Central (IA) comentará o alívio na paridade cambial e nos preços.';
    } else {
      estimatedImpacts.push(
        { label: 'Aprovação', delta: `+${roundScaledInt(3, effectScale)}%`, tone: 'positive' },
        { label: 'Estabilidade', delta: `+${roundScaledInt(2, effectScale)}%`, tone: 'positive' },
        { label: 'Dívida Pública', delta: `${formatBrSigned(0.25 * effectScale, 2, ' p.p.')}`, tone: 'negative' }
      );
      expectedReactionNote = 'Congresso e municípios repercutirão o impacto social e fiscal.';
    }
  } else if (params.directive.kind === 'articulacao-politica') {
    affectedSystems.push('Congresso Nacional', 'Índices do Governo');
    estimatedImpacts.push({
      label: 'Base no Congresso',
      delta: `+${roundScaledInt(5, effectScale)} a +${roundScaledInt(8, effectScale)} cadeiras`,
      tone: 'positive',
    });
    expectedReactionNote = 'Bancadas no hemiciclo do Congresso Nacional serão recalculadas ao vivo.';
  } else if (params.directive.kind === 'proposta-congresso') {
    const baseSeats = params.blocs.find((b) => b.id === 'bloc-1')?.seats ?? 214;
    const totalSeats = params.blocs.reduce((sum, b) => sum + b.seats, 0) || 513;
    const quorum = getLegislativeQuorumSummary(baseSeats, totalSeats);
    affectedSystems.push('Congresso Nacional', 'Índices do Governo');
    if (quorum.votesNeededForMajority === 0) {
      estimatedImpacts.push(
        { label: 'Aprovação Direta', delta: 'Maioria formada', tone: 'positive' },
        { label: 'Confiança', delta: `+${roundScaledInt(2, effectScale)} p.p.`, tone: 'positive' }
      );
      expectedReactionNote = 'Com maioria no plenário, a proposição será sancionada imediatamente.';
    } else {
      estimatedImpacts.push(
        { label: 'Pauta', delta: 'Em tramitação', tone: 'neutral' },
        { label: 'Estabilidade', delta: `+${roundScaledInt(1, effectScale)}%`, tone: 'positive' }
      );
      expectedReactionNote = `Congresso (IA) cobrará ${quorum.votesNeededForMajority} votos para maioria simples.`;
    }
  } else if (params.directive.kind === 'acordo-regional') {
    const country = params.countries.find((c) => c.id === targetSeat?.linkedCountryId);
    affectedSystems.push('Países', 'Mapa da América do Sul', 'Panorama Nacional');
    estimatedImpacts.push(
      { label: 'PIB Brasil', delta: `${formatBrSigned(0.08 * effectScale, 2, ' tri')}`, tone: 'positive' },
      { label: country?.name ?? 'Parceiro', delta: 'Patamar elevado', tone: 'positive' }
    );
    expectedReactionNote = `Liderança de ${country?.name ?? 'América do Sul'} responderá na imprensa regional.`;
  } else if (params.directive.kind === 'pronunciamento') {
    affectedSystems.push('Índices do Governo', 'Sociedade');
    estimatedImpacts.push({
      label: 'Aprovação Popular',
      delta: `+${roundScaledInt(2, effectScale)}%`,
      tone: 'positive',
    });
    expectedReactionNote = 'Termômetro Social (IA) registrará reação da opinião pública.';
  } else {
    affectedSystems.push(targetSeat?.institutionLabel ?? 'Ministérios', 'Índices do Governo');
    estimatedImpacts.push({
      label: 'Estabilidade',
      delta: `+${roundScaledInt(1, effectScale)}%`,
      tone: 'positive',
    });
    expectedReactionNote = isHumanTarget
      ? executionMode === 'intervencao-direta'
        ? 'Execução imediata pela Presidência mesmo sobre cargo de jogador real.'
        : 'Ordem enviada para execução do jogador real titular.'
      : 'Agente de IA da pasta executará a diretriz imediatamente.';
  }

  if (isHumanOverride) {
    estimatedImpacts.push({
      label: 'Atrito Direto (Titular Real)',
      delta: '-2% Estabilidade',
      tone: 'negative',
    });
  }

  return {
    cost,
    intensityLabel,
    targetHolderLabel,
    isHumanOverride,
    affectedSystems,
    estimatedImpacts,
    expectedReactionNote,
  };
}

export function issuePresidentialDirective(params: {
  state: PresidentialState;
  seats: InstitutionalSeat[];
  indices: GovernmentIndex[];
  indicators: MacroIndicator[];
  blocs: LegislativeBloc[];
  countries: NationSnapshot[];
  directive: IssueDirectiveParams;
  presidentName: string;
}): {
  ok: boolean;
  error?: string;
  state: PresidentialState;
  indices: GovernmentIndex[];
  indicators: MacroIndicator[];
  blocs: LegislativeBloc[];
  countries: NationSnapshot[];
  directive: ExecutiveDirective | null;
  bulletins: NewsArticle[];
} {
  const {
    state,
    seats,
    indices,
    indicators,
    blocs,
    countries,
    directive: input,
    presidentName,
  } = params;
  const cleanTitle = input.title.trim();
  const cleanSummary = input.summary.trim();

  if (!cleanTitle) {
    return {
      ok: false,
      error: 'Informe o título da decisão, decreto ou proposta.',
      state,
      indices,
      indicators,
      blocs,
      countries,
      directive: null,
      bulletins: [],
    };
  }

  const intensity: DirectiveIntensity = input.intensity ?? 'estrategico';
  const executionMode: ExecutiveExecutionMode = input.executionMode ?? 'intervencao-direta';
  const { effectScale, label: intensityLabel } = getIntensityScale(intensity);
  const cost = getDirectiveCost(input.kind, intensity);

  if (state.politicalCapital < cost) {
    return {
      ok: false,
      error: `Capital político insuficiente (necessário ${cost}, disponível ${state.politicalCapital}).`,
      state,
      indices,
      indicators,
      blocs,
      countries,
      directive: null,
      bulletins: [],
    };
  }

  const targetSeat = seats.find((s) => s.id === input.targetSeatId);
  const targetLabel = targetSeat?.officeTitle ?? 'Administração Federal';
  const seq = state.directives.length + 1;
  const stamp = Date.now();
  const isHumanTarget =
    Boolean(targetSeat) &&
    targetSeat?.controllerType === 'human' &&
    targetSeat?.id !== 'seat-presidencia';
  const isHumanOverride = isHumanTarget && executionMode === 'intervencao-direta';

  const prefix =
    input.kind === 'proposta-congresso'
      ? 'PL-PR'
      : input.kind === 'decreto-executivo'
      ? 'DEC-PR'
      : input.kind === 'articulacao-politica'
      ? 'ART-PR'
      : input.kind === 'acordo-regional'
      ? 'AC-MERC'
      : input.kind === 'pronunciamento'
      ? 'MSG-PR'
      : 'DIR-PR';
  const code = `${prefix} ${String(seq).padStart(2, '0')}`;

  let status: DirectiveStatus = 'em-vigor';
  if (input.kind === 'proposta-congresso') {
    status = 'em-tramitacao';
  } else if (isHumanTarget && executionMode === 'coordenado') {
    status = 'aguardando-titular';
  }

  let nextIndices = [...indices];
  let nextIndicators = [...indicators];
  let nextBlocs = [...blocs];
  let nextCountries = [...countries];
  const impacts: NewsImpactTag[] = [
    { label: 'Capital Político', delta: `-${cost} cap.`, tone: 'neutral' },
    { label: 'Dosagem', delta: intensityLabel, tone: 'neutral' },
  ];
  const aiImpacts: NewsImpactTag[] = [];
  const affectedSystems: string[] = ['Presidência'];

  const periodTag = `A${seq}`;
  let aiHeadline = '';
  let aiSource = 'Observatório Institucional';
  let aiActor = 'Agentes Institucionais (IA)';
  let aiBody = '';
  let aiCategory: NewsArticle['category'] = 'Institucional';

  const bcSeat = seats.find((s) => s.id === 'seat-bc');
  const tesouroSeat = seats.find((s) => s.id === 'seat-tesouro');
  const congressSeat = seats.find((s) => s.id === 'seat-congresso');

  if (input.kind === 'decreto-executivo') {
    const focus = input.decreeFocusId ?? 'desburocratizacao-portuaria';
    affectedSystems.push('Panorama Nacional', 'Economia', 'Banco Central', 'Tesouro Nacional');

    if (focus === 'desburocratizacao-portuaria') {
      const pibDelta = Number((0.14 * effectScale).toFixed(2));
      const revDelta = Number((0.05 * effectScale).toFixed(2));
      const confDelta = roundScaledInt(3, effectScale);

      nextIndicators = updateSingleMacroIndicator(nextIndicators, 'pib', pibDelta, {
        decimals: 2,
        prefix: 'R$ ',
        suffix: ' tri',
        trendLabel: '+2,2%',
        trendDirection: 'up',
        periodLabel: periodTag,
        eventTitle: cleanTitle,
        eventNote: 'Decreto Executivo destrava corredores de exportação.',
      });
      nextIndicators = updateSingleMacroIndicator(nextIndicators, 'arrecadacao-publica', revDelta, {
        decimals: 2,
        prefix: 'R$ ',
        suffix: ' tri',
        trendLabel: '+3,1%',
        trendDirection: 'up',
        periodLabel: periodTag,
        eventTitle: cleanTitle,
        eventNote: 'Ganho de eficiência aduaneira eleva receita primária.',
      });
      nextIndices = nextIndices.map((idx) =>
        idx.id === 'confianca-mercado'
          ? {
              ...idx,
              valuePercent: clampIndex(idx.valuePercent + confDelta),
              delta: `+${confDelta} p.p. decreto`,
            }
          : idx
      );
      impacts.push(
        { label: 'PIB', delta: `${formatBrSigned(pibDelta, 2, ' tri')}`, tone: 'positive' },
        { label: 'Arrecadação', delta: `${formatBrSigned(revDelta, 2, ' tri')}`, tone: 'positive' },
        { label: 'Confiança', delta: `+${confDelta} p.p.`, tone: 'positive' }
      );
      aiHeadline = `${tesouroSeat?.holderName ?? 'Tesouro (IA)'} projeta alta na receita após "${cleanTitle}"`;
      aiSource = 'Tesouro & Comércio Exterior';
      aiActor = `${tesouroSeat?.holderName ?? 'Tesouro (IA)'} · Análise Fiscal`;
      aiBody = `A equipe técnica estimou ganho imediato de fluxo portuário (${intensityLabel}) e elevou a projeção de receita primária no ${state.cycleLabel}.`;
      aiCategory = 'Economia';
      aiImpacts.push({ label: 'Fluxo Aduaneiro', delta: 'Acelerado', tone: 'positive' });
    } else if (focus === 'incentivo-industrial') {
      const pibDelta = Number((0.18 * effectScale).toFixed(2));
      const debtDelta = Number((0.35 * effectScale).toFixed(2));
      const appDelta = roundScaledInt(2, effectScale);

      nextIndicators = updateSingleMacroIndicator(nextIndicators, 'pib', pibDelta, {
        decimals: 2,
        prefix: 'R$ ',
        suffix: ' tri',
        trendLabel: '+2,5%',
        trendDirection: 'up',
        periodLabel: periodTag,
        eventTitle: cleanTitle,
        eventNote: 'Estímulo produtivo impulsiona indústria e energia.',
      });
      nextIndicators = updateSingleMacroIndicator(nextIndicators, 'divida-publica', debtDelta, {
        decimals: 2,
        suffix: '% do PIB',
        trendLabel: '+0,6 p.p.',
        trendDirection: 'neutral',
        periodLabel: periodTag,
        eventTitle: cleanTitle,
        eventNote: 'Expansão de garantias pressiona o passivo bruto.',
      });
      nextIndices = nextIndices.map((idx) =>
        idx.id === 'aprovacao'
          ? {
              ...idx,
              valuePercent: clampIndex(idx.valuePercent + appDelta),
              delta: `+${appDelta}% emprego`,
            }
          : idx
      );
      impacts.push(
        { label: 'PIB', delta: `${formatBrSigned(pibDelta, 2, ' tri')}`, tone: 'positive' },
        { label: 'Dívida Pública', delta: `${formatBrSigned(debtDelta, 2, ' p.p.')}`, tone: 'negative' },
        { label: 'Aprovação', delta: `+${appDelta}%`, tone: 'positive' }
      );
      aiHeadline = `${bcSeat?.holderName ?? 'Banco Central (IA)'} monitora impacto fiscal de "${cleanTitle}"`;
      aiSource = 'Banco Central · Nota de Conjuntura';
      aiActor = `${bcSeat?.holderName ?? 'Banco Central (IA)'} · Alerta Monetário`;
      aiBody = `Embora o estímulo industrial acelere a atividade no curto prazo, o Banco Central recomenda cautela com o aumento de ${debtDelta.toFixed(2)} p.p. na dívida pública.`;
      aiCategory = 'Economia';
      aiImpacts.push({ label: 'Alerta BC', delta: 'Risco fiscal', tone: 'negative' });
    } else if (focus === 'contingenciamento-preventivo') {
      const debtDelta = Number((-0.45 * effectScale).toFixed(2));
      const infDelta = Number((-0.15 * effectScale).toFixed(2));
      const confDelta = roundScaledInt(4, effectScale);
      const appDelta = roundScaledInt(-1, effectScale);

      nextIndicators = updateSingleMacroIndicator(nextIndicators, 'divida-publica', debtDelta, {
        decimals: 2,
        suffix: '% do PIB',
        trendLabel: '-0,4 p.p.',
        trendDirection: 'down',
        periodLabel: periodTag,
        eventTitle: cleanTitle,
        eventNote: 'Contenção primária reduz trajetória da dívida.',
      });
      nextIndicators = updateSingleMacroIndicator(nextIndicators, 'inflacao', infDelta, {
        decimals: 2,
        suffix: '%',
        trendLabel: '-0,5 p.p.',
        trendDirection: 'down',
        periodLabel: periodTag,
        eventTitle: cleanTitle,
        eventNote: 'Descompressão fiscal ajuda a ancorar preços.',
      });
      nextIndices = nextIndices.map((idx) => {
        if (idx.id === 'confianca-mercado') {
          return {
            ...idx,
            valuePercent: clampIndex(idx.valuePercent + confDelta),
            delta: `+${confDelta} p.p. âncora`,
          };
        }
        if (idx.id === 'aprovacao') {
          return {
            ...idx,
            valuePercent: clampIndex(idx.valuePercent + appDelta),
            delta: `${appDelta}% ajuste`,
          };
        }
        return idx;
      });
      impacts.push(
        { label: 'Dívida Pública', delta: `${formatBrSigned(debtDelta, 2, ' p.p.')}`, tone: 'positive' },
        { label: 'Inflação', delta: `${formatBrSigned(infDelta, 2, '%')}`, tone: 'positive' },
        { label: 'Confiança', delta: `+${confDelta} p.p.`, tone: 'positive' },
        { label: 'Aprovação', delta: `${appDelta}%`, tone: 'negative' }
      );
      aiHeadline = `${bcSeat?.holderName ?? 'Banco Central (IA)'} elogia disciplina fiscal de "${cleanTitle}"`;
      aiSource = 'Mercado & Autoridade Monetária';
      aiActor = `${bcSeat?.holderName ?? 'Banco Central (IA)'} · Reação Positiva`;
      aiBody = `A sinalização de teto executivo reduziu prêmios de risco e abriu espaço para melhora da confiança econômica, apesar de desgaste pontual na popularidade.`;
      aiCategory = 'Economia';
      aiImpacts.push({ label: 'Prêmio de Risco', delta: 'Em queda', tone: 'positive' });
    } else if (focus === 'alivio-tributario') {
      const pibDelta = Number((0.12 * effectScale).toFixed(2));
      const revDelta = Number((-0.06 * effectScale).toFixed(2));
      const infDelta = Number((0.12 * effectScale).toFixed(2));
      const appDelta = roundScaledInt(3, effectScale);

      nextIndicators = updateSingleMacroIndicator(nextIndicators, 'pib', pibDelta, {
        decimals: 2,
        prefix: 'R$ ',
        suffix: ' tri',
        trendLabel: '+2,1%',
        trendDirection: 'up',
        periodLabel: periodTag,
        eventTitle: cleanTitle,
        eventNote: 'Desoneração amplia renda disponível e consumo.',
      });
      nextIndicators = updateSingleMacroIndicator(nextIndicators, 'arrecadacao-publica', revDelta, {
        decimals: 2,
        prefix: 'R$ ',
        suffix: ' tri',
        trendLabel: '-1,1%',
        trendDirection: 'down',
        periodLabel: periodTag,
        eventTitle: cleanTitle,
        eventNote: 'Renúncia tributária reduz receita primária imediata.',
      });
      nextIndicators = updateSingleMacroIndicator(nextIndicators, 'inflacao', infDelta, {
        decimals: 2,
        suffix: '%',
        trendLabel: '+0,1 p.p.',
        trendDirection: 'up',
        periodLabel: periodTag,
        eventTitle: cleanTitle,
        eventNote: 'Aquecimento da demanda pressiona preços internos.',
      });
      nextIndices = nextIndices.map((idx) =>
        idx.id === 'aprovacao'
          ? {
              ...idx,
              valuePercent: clampIndex(idx.valuePercent + appDelta),
              delta: `+${appDelta}% alívio`,
            }
          : idx
      );
      impacts.push(
        { label: 'PIB', delta: `${formatBrSigned(pibDelta, 2, ' tri')}`, tone: 'positive' },
        { label: 'Aprovação', delta: `+${appDelta}%`, tone: 'positive' },
        { label: 'Arrecadação', delta: `${formatBrSigned(revDelta, 2, ' tri')}`, tone: 'negative' },
        { label: 'Inflação', delta: `${formatBrSigned(infDelta, 2, '%')}`, tone: 'negative' }
      );
      aiHeadline = `${tesouroSeat?.holderName ?? 'Tesouro (IA)'} aponta perda de receita após "${cleanTitle}"`;
      aiSource = 'Tesouro Nacional · Alerta Orçamentário';
      aiActor = `${tesouroSeat?.holderName ?? 'Tesouro (IA)'} · Reação Fiscal`;
      aiBody = `A desoneração elevou o consumo e a popularidade, mas retirou ${Math.abs(revDelta).toFixed(2)} tri da receita primária e exigirá compensação nos próximos meses.`;
      aiCategory = 'Economia';
      aiImpacts.push({ label: 'Saldo Fiscal', delta: 'Pressionado', tone: 'negative' });
    } else if (focus === 'estabilizacao-cambial') {
      const fxDelta = Number((-0.08 * effectScale).toFixed(2));
      const infDelta = Number((-0.12 * effectScale).toFixed(2));
      const confDelta = roundScaledInt(2, effectScale);

      nextIndicators = updateSingleMacroIndicator(nextIndicators, 'cotacao-moeda', fxDelta, {
        decimals: 2,
        prefix: 'R$ ',
        suffix: ' / US$ 1',
        trendLabel: '-2,4% vol.',
        trendDirection: 'down',
        periodLabel: periodTag,
        eventTitle: cleanTitle,
        eventNote: 'Coordenação cambial valoriza moeda nacional.',
      });
      nextIndicators = updateSingleMacroIndicator(nextIndicators, 'inflacao', infDelta, {
        decimals: 2,
        suffix: '%',
        trendLabel: '-0,3 p.p.',
        trendDirection: 'down',
        periodLabel: periodTag,
        eventTitle: cleanTitle,
        eventNote: 'Câmbio apreciado reduz pressão sobre importados.',
      });
      nextIndices = nextIndices.map((idx) =>
        idx.id === 'confianca-mercado'
          ? {
              ...idx,
              valuePercent: clampIndex(idx.valuePercent + confDelta),
              delta: `+${confDelta} p.p. câmbio`,
            }
          : idx
      );
      impacts.push(
        { label: 'Câmbio', delta: `${formatBrSigned(fxDelta, 2)}`, tone: 'positive' },
        { label: 'Inflação', delta: `${formatBrSigned(infDelta, 2, '%')}`, tone: 'positive' },
        { label: 'Confiança', delta: `+${confDelta} p.p.`, tone: 'positive' }
      );
      aiHeadline = `${bcSeat?.holderName ?? 'Banco Central (IA)'} confirma acomodação cambial com "${cleanTitle}"`;
      aiSource = 'Mesa de Câmbio · Banco Central';
      aiActor = `${bcSeat?.holderName ?? 'Banco Central (IA)'} · Análise Cambial`;
      aiBody = `O fortalecimento da paridade frente ao dólar reduziu custos de insumos importados e colaborou com a desaceleração inflacionária no ${state.cycleLabel}.`;
      aiCategory = 'Economia';
      aiImpacts.push({ label: 'Volatilidade', delta: 'Em queda', tone: 'positive' });
    } else {
      const debtDelta = Number((0.25 * effectScale).toFixed(2));
      const appDelta = roundScaledInt(3, effectScale);
      const stabDelta = roundScaledInt(2, effectScale);

      nextIndicators = updateSingleMacroIndicator(nextIndicators, 'divida-publica', debtDelta, {
        decimals: 2,
        suffix: '% do PIB',
        trendLabel: '+0,5 p.p.',
        trendDirection: 'neutral',
        periodLabel: periodTag,
        eventTitle: cleanTitle,
        eventNote: 'Investimento social e saneamento nas regiões.',
      });
      nextIndices = nextIndices.map((idx) => {
        if (idx.id === 'aprovacao') {
          return {
            ...idx,
            valuePercent: clampIndex(idx.valuePercent + appDelta),
            delta: `+${appDelta}% social`,
          };
        }
        if (idx.id === 'estabilidade') {
          return {
            ...idx,
            valuePercent: clampIndex(idx.valuePercent + stabDelta),
            delta: `+${stabDelta}% coesão`,
          };
        }
        return idx;
      });
      impacts.push(
        { label: 'Aprovação Popular', delta: `+${appDelta}%`, tone: 'positive' },
        { label: 'Estabilidade', delta: `+${stabDelta}%`, tone: 'positive' },
        { label: 'Dívida Pública', delta: `${formatBrSigned(debtDelta, 2, ' p.p.')}`, tone: 'negative' }
      );
      aiHeadline = `Prefeituras e bancadas sociais ampliam apoio após "${cleanTitle}"`;
      aiSource = 'Caderno Federativo';
      aiActor = `${congressSeat?.holderName ?? 'Congresso (IA)'} · Repercussão`;
      aiBody = `A frente de saneamento e emprego elevou a aprovação presidencial em ${appDelta} pontos percentuais, fortalecendo a coesão federativa sob acompanhamento fiscal do Tesouro.`;
      aiCategory = 'Sociedade';
      aiImpacts.push({ label: 'Coesão Social', delta: 'Em alta', tone: 'positive' });
    }
  } else if (input.kind === 'articulacao-politica') {
    affectedSystems.push('Congresso Nacional', 'Índices do Governo');
    const approval = nextIndices.find((i) => i.id === 'aprovacao')?.valuePercent ?? 56;
    const baseGain = approval >= 58 ? 8 : 5;
    const seatGain = roundScaledInt(baseGain, effectScale);
    let remainingToTransfer = seatGain;

    nextBlocs = nextBlocs.map((bloc) => {
      if (bloc.id === 'bloc-2' && remainingToTransfer > 0) {
        const take = Math.min(remainingToTransfer, Math.max(0, bloc.seats - 90));
        remainingToTransfer -= take;
        return { ...bloc, seats: bloc.seats - take };
      }
      if (bloc.id === 'bloc-3' && remainingToTransfer > 0) {
        const take = Math.min(remainingToTransfer, Math.max(0, bloc.seats - 90));
        remainingToTransfer -= take;
        return { ...bloc, seats: bloc.seats - take };
      }
      return bloc;
    });

    const actualTransferred = seatGain - remainingToTransfer;
    nextBlocs = nextBlocs.map((bloc) =>
      bloc.id === 'bloc-1' ? { ...bloc, seats: bloc.seats + actualTransferred } : bloc
    );

    const newBaseSeats = nextBlocs.find((b) => b.id === 'bloc-1')?.seats ?? 214;
    const totalSeats = nextBlocs.reduce((sum, b) => sum + b.seats, 0) || 513;
    const newBasePercent = Math.round((newBaseSeats / totalSeats) * 100);

    nextIndices = nextIndices.map((idx) =>
      idx.id === 'base-congresso'
        ? {
            ...idx,
            valuePercent: clampIndex(newBasePercent),
            delta: `${newBaseSeats} / ${totalSeats}`,
          }
        : idx
    );

    impacts.push({
      label: 'Base no Congresso',
      delta: `+${actualTransferred} cadeiras (${newBaseSeats}/${totalSeats})`,
      tone: 'positive',
    });
    aiHeadline = `${congressSeat?.holderName ?? 'Congresso (IA)'} registra avanço da base governista (+${actualTransferred} votos)`;
    aiSource = 'Bastidores do Legislativo';
    aiActor = `${congressSeat?.holderName ?? 'Mesa Diretora (IA)'} · Reacomodação`;
    aiBody = `A articulação "${cleanTitle}" atraiu ${actualTransferred} parlamentares independentes para a Aliança Institucional Federativa, elevando a base para ${newBaseSeats} de ${totalSeats} assentos.`;
    aiImpacts.push(
      { label: 'Base Governista', delta: `${newBaseSeats}/${totalSeats}`, tone: 'positive' },
      { label: 'Oposição', delta: `-${actualTransferred} assentos`, tone: 'neutral' }
    );
  } else if (input.kind === 'acordo-regional') {
    affectedSystems.push('Países', 'Mapa da América do Sul', 'Panorama Nacional');
    const linkedCountryId = targetSeat?.linkedCountryId ?? 'argentina';
    let targetCountryName = 'América do Sul';
    const countryGdpGain = Math.round(4 * effectScale);
    const brazilPibDelta = Number((0.08 * effectScale).toFixed(2));
    const confDelta = roundScaledInt(2, effectScale);

    nextCountries = nextCountries.map((country) => {
      if (country.id !== linkedCountryId) return country;
      targetCountryName = country.name;
      const upgradedStanding =
        country.diplomaticStanding === 'Observação'
          ? 'Neutro'
          : country.diplomaticStanding === 'Neutro'
          ? 'Parceiro Comercial'
          : 'Aliado Estratégico';
      return {
        ...country,
        diplomaticStanding: upgradedStanding,
        gdpBillionsUsd: Math.round((country.gdpBillionsUsd + countryGdpGain) * 10) / 10,
      };
    });

    nextIndices = nextIndices.map((idx) =>
      idx.id === 'confianca-mercado'
        ? {
            ...idx,
            valuePercent: clampIndex(idx.valuePercent + confDelta),
            delta: `+${confDelta} p.p. acordo`,
          }
        : idx
    );
    nextIndicators = updateSingleMacroIndicator(nextIndicators, 'pib', brazilPibDelta, {
      decimals: 2,
      prefix: 'R$ ',
      suffix: ' tri',
      trendLabel: '+2,0%',
      trendDirection: 'up',
      periodLabel: periodTag,
      eventTitle: cleanTitle,
      eventNote: `Acordo bilateral com ${targetCountryName} amplia comércio regional.`,
    });

    impacts.push(
      { label: 'PIB', delta: `${formatBrSigned(brazilPibDelta, 2, ' tri')}`, tone: 'positive' },
      { label: 'Confiança', delta: `+${confDelta} p.p.`, tone: 'positive' },
      { label: targetCountryName, delta: 'Relação elevada', tone: 'positive' }
    );
    aiHeadline = `${targetSeat?.holderName ?? 'Líder Regional (IA)'} confirma adesão a "${cleanTitle}"`;
    aiSource = 'Observatório Sul-Americano';
    aiActor = `${targetSeat?.holderName ?? 'Chefia Estrangeira (IA)'} · Diplomacia`;
    aiBody = `O governo de ${targetCountryName} respondeu positivamente à iniciativa brasileira, elevando o patamar bilateral e ampliando fluxos comerciais fronteiriços.`;
    aiCategory = 'Diplomacia';
    aiImpacts.push({ label: `PIB ${targetCountryName}`, delta: `+US$ ${countryGdpGain} bi`, tone: 'positive' });
  } else if (input.kind === 'proposta-congresso') {
    affectedSystems.push('Congresso Nacional', 'Índices do Governo');
    const baseBloc = nextBlocs.find((b) => b.id === 'bloc-1');
    const currentVotes = baseBloc?.seats ?? 214;
    const totalSeats = nextBlocs.reduce((sum, b) => sum + b.seats, 0) || 513;
    const quorum = getLegislativeQuorumSummary(currentVotes, totalSeats);

    if (quorum.votesNeededForMajority === 0) {
      status = 'em-vigor';
      const confDelta = roundScaledInt(2, effectScale);
      const stabDelta = roundScaledInt(2, effectScale);
      nextIndices = nextIndices.map((idx) => {
        if (idx.id === 'confianca-mercado') {
          return {
            ...idx,
            valuePercent: clampIndex(idx.valuePercent + confDelta),
            delta: `+${confDelta} p.p. lei`,
          };
        }
        if (idx.id === 'estabilidade') {
          return {
            ...idx,
            valuePercent: clampIndex(idx.valuePercent + stabDelta),
            delta: `+${stabDelta}% aprovado`,
          };
        }
        return idx;
      });
      impacts.push(
        { label: 'Plenário', delta: `${code} aprovado`, tone: 'positive' },
        { label: 'Confiança', delta: `+${confDelta} p.p.`, tone: 'positive' },
        { label: 'Estabilidade', delta: `+${stabDelta}%`, tone: 'positive' }
      );
      aiHeadline = `${congressSeat?.holderName ?? 'Congresso (IA)'} aprova "${cleanTitle}" em plenário`;
      aiSource = 'Agência Câmara & Senado';
      aiActor = `${congressSeat?.holderName ?? 'Presidência do Congresso (IA)'} · Sanção`;
      aiBody = `Com maioria consolidada de ${currentVotes}/${totalSeats} votos, a proposição ${code} foi aprovada diretamente e já produz efeitos institucionais.`;
      aiImpacts.push({ label: 'Quórum Aprovador', delta: `${currentVotes}/${totalSeats}`, tone: 'positive' });
    } else {
      const stabDelta = roundScaledInt(1, effectScale);
      nextIndices = nextIndices.map((idx) =>
        idx.id === 'estabilidade'
          ? {
              ...idx,
              valuePercent: clampIndex(idx.valuePercent + stabDelta),
              delta: `+${stabDelta}% pauta`,
            }
          : idx
      );
      impacts.push(
        { label: 'Pauta do Plenário', delta: `${code} em tramitação`, tone: 'neutral' },
        { label: 'Estabilidade', delta: `+${stabDelta}%`, tone: 'positive' }
      );
      aiHeadline = `${congressSeat?.holderName ?? 'Congresso (IA)'} cobra articulação para aprovar "${cleanTitle}"`;
      aiSource = 'Agência Câmara & Senado';
      aiActor = `${congressSeat?.holderName ?? 'Presidência do Congresso (IA)'} · Análise de Quórum`;
      aiBody = `O projeto ${code} foi recebido na Mesa Diretora, mas faltam ${quorum.votesNeededForMajority} votos para atingir maioria simples (${quorum.simpleMajority}).`;
      aiImpacts.push({
        label: 'Quórum Atual',
        delta: `${currentVotes}/${totalSeats}`,
        tone: 'neutral',
      });
    }
  } else if (input.kind === 'pronunciamento') {
    affectedSystems.push('Sociedade', 'Índices do Governo');
    const appDelta = roundScaledInt(2, effectScale);
    nextIndices = nextIndices.map((idx) =>
      idx.id === 'aprovacao'
        ? {
            ...idx,
            valuePercent: clampIndex(idx.valuePercent + appDelta),
            delta: `+${appDelta}% pronunc.`,
          }
        : idx
    );
    impacts.push({ label: 'Aprovação Popular', delta: `+${appDelta}%`, tone: 'positive' });
    aiHeadline = `Opinião pública reage positivamente ao pronunciamento "${cleanTitle}"`;
    aiSource = 'Instituto de Opinião Nacional';
    aiActor = 'Termômetro Social (IA)';
    aiBody = `A fala presidencial repercutiu nos principais centros urbanos do país, consolidando ganho de +${appDelta}% na aprovação popular durante o ${state.cycleLabel}.`;
    aiCategory = 'Sociedade';
    aiImpacts.push({ label: 'Engajamento Cívico', delta: 'Em alta', tone: 'positive' });
  } else {
    // diretriz-ministerial
    affectedSystems.push(targetLabel, 'Índices do Governo');
    const stabDelta = roundScaledInt(1, effectScale);
    const appDelta = intensity === 'estruturante' ? 1 : 0;
    nextIndices = nextIndices.map((idx) => {
      if (idx.id === 'estabilidade') {
        return {
          ...idx,
          valuePercent: clampIndex(idx.valuePercent + stabDelta),
          delta: `+${stabDelta}% coord.`,
        };
      }
      if (appDelta > 0 && idx.id === 'aprovacao') {
        return {
          ...idx,
          valuePercent: clampIndex(idx.valuePercent + appDelta),
          delta: `+${appDelta}% entrega`,
        };
      }
      return idx;
    });
    impacts.push({ label: 'Estabilidade', delta: `+${stabDelta}%`, tone: 'positive' });

    if (isHumanTarget && executionMode === 'intervencao-direta') {
      aiHeadline = `${targetSeat?.holderName} acata execução direta de "${cleanTitle}" pelo Planalto`;
      aiSource = 'Diário Ministerial';
      aiActor = `${targetSeat?.holderName} (Jogador Real) · Execução Direta`;
      aiBody = `A Presidência aplicou intervenção direta sobre ${targetLabel} (${targetSeat?.holderName}), garantindo vigência imediata de ${code} com atrito institucional moderado.`;
      aiImpacts.push({ label: 'Vigência', delta: 'Imediata (Planalto)', tone: 'neutral' });
    } else if (isHumanTarget) {
      aiHeadline = `${targetSeat?.holderName} recebe ordem executiva "${cleanTitle}"`;
      aiSource = 'Diário Ministerial';
      aiActor = `${targetSeat?.holderName} (Jogador Real) · Despacho`;
      aiBody = `A diretriz ${code} aguarda despacho operacional do jogador real titular de ${targetLabel}.`;
      aiImpacts.push({ label: 'Status na Pasta', delta: 'Aguardando jogador', tone: 'neutral' });
    } else {
      aiHeadline = `${targetSeat?.holderName ?? 'Ministério (IA)'} inicia execução imediata de "${cleanTitle}"`;
      aiSource = 'Diário Ministerial';
      aiActor = `${targetSeat?.holderName ?? 'Ministro (IA)'} · Resposta da Pasta`;
      aiBody = `O agente de IA de ${targetLabel} incorporou a diretriz ${code} ao cronograma operacional do ${state.cycleLabel}.`;
      aiImpacts.push({ label: 'Status na Pasta', delta: 'Executando', tone: 'positive' });
    }
  }

  // Balanced check when President directly overrides a seat held by a real human player
  if (isHumanOverride) {
    nextIndices = nextIndices.map((idx) =>
      idx.id === 'estabilidade'
        ? { ...idx, valuePercent: clampIndex(idx.valuePercent - 2), delta: '-2% sobreposição' }
        : idx
    );
    impacts.push({
      label: 'Intervenção (Titular Real)',
      delta: '-2% Estabilidade',
      tone: 'negative',
    });
  }

  const directive: ExecutiveDirective = {
    id: `dir-${stamp}-${seq}`,
    code,
    title: cleanTitle,
    summary:
      cleanSummary ||
      `Decisão presidencial (${intensityLabel}) encaminhada para ${targetLabel} no ${state.cycleLabel}.`,
    kind: input.kind,
    decreeFocusId: input.decreeFocusId,
    intensity,
    executionMode,
    targetSeatId: input.targetSeatId,
    targetLabel,
    status,
    politicalCost: cost,
    createdAtLabel: state.cycleLabel,
    impacts,
  };

  const primaryCategory: NewsArticle['category'] =
    input.kind === 'acordo-regional'
      ? 'Diplomacia'
      : input.kind === 'decreto-executivo'
      ? 'Economia'
      : input.kind === 'pronunciamento'
      ? 'Sociedade'
      : 'Institucional';

  const primaryBulletin: NewsArticle = attachNewsImage({
    id: `news-dir-${stamp}-${seq}`,
    title: `${code}: ${cleanTitle}`,
    category: primaryCategory,
    publishedLabel: `${state.cycleLabel} · Diário Executivo`,
    sourceDesk: 'Secretaria da Presidência',
    origin: 'presidencia',
    actorLabel: `${presidentName} (Presidência)`,
    affectedSystems: Array.from(new Set(affectedSystems)),
    impacts,
    summary: `${presidentName} expediu ${getDirectiveKindLabel(input.kind).toLowerCase()} (${code}, intensidade ${intensityLabel}) para ${targetLabel}.`,
    body: directive.summary,
  });

  const aiReactionBulletin: NewsArticle = attachNewsImage({
    id: `news-ai-react-${stamp}-${seq}`,
    title: aiHeadline,
    category: aiCategory,
    publishedLabel: `${state.cycleLabel} · Reação Automática`,
    sourceDesk: aiSource,
    origin:
      isHumanTarget && input.kind === 'diretriz-ministerial' && executionMode === 'coordenado'
        ? 'jogador'
        : 'ia',
    actorLabel: aiActor,
    affectedSystems: Array.from(new Set(affectedSystems)),
    impacts: aiImpacts,
    summary: aiBody,
    body: `Despacho automático das instituições em resposta direta ao ato ${code} ("${cleanTitle}") no ${state.cycleLabel}. Os reflexos já constam nos painéis, bancadas e séries históricas do simulador.`,
  });

  return {
    ok: true,
    state: {
      ...state,
      politicalCapital: Math.max(0, state.politicalCapital - cost),
      directives: [directive, ...state.directives],
    },
    indices: nextIndices,
    indicators: nextIndicators,
    blocs: nextBlocs,
    countries: nextCountries,
    directive,
    bulletins: [aiReactionBulletin, primaryBulletin],
  };
}

export function applyMacroDeltasBatch(
  indicators: MacroIndicator[],
  deltas: Partial<Record<MacroIndicator['id'], number>>,
  periodTag: string,
  eventTitle: string,
  eventNote: string
): MacroIndicator[] {
  let next = [...indicators];
  const specs: Record<
    MacroIndicator['id'],
    { decimals: number; prefix?: string; suffix?: string }
  > = {
    pib: { decimals: 2, prefix: 'R$ ', suffix: ' tri' },
    inflacao: { decimals: 2, suffix: '%' },
    populacao: { decimals: 1, suffix: ' mi' },
    'divida-publica': { decimals: 2, suffix: '% do PIB' },
    'taxa-juros': { decimals: 2, suffix: '% a.a.' },
    'cotacao-moeda': { decimals: 2, prefix: 'R$ ', suffix: ' / US$ 1' },
    'arrecadacao-publica': { decimals: 2, prefix: 'R$ ', suffix: ' tri' },
  };

  for (const [key, rawDelta] of Object.entries(deltas)) {
    const id = key as MacroIndicator['id'];
    const delta = Number(rawDelta ?? 0);
    if (!delta) continue;
    const cfg = specs[id];
    const positiveBad = id === 'inflacao' || id === 'divida-publica' || id === 'cotacao-moeda';
    const trendDirection: 'up' | 'down' | 'neutral' =
      delta > 0 ? 'up' : delta < 0 ? 'down' : 'neutral';
    const suffix = id === 'divida-publica' || id === 'taxa-juros' ? ' p.p.' : cfg.suffix ?? '';
    next = updateSingleMacroIndicator(next, id, delta, {
      decimals: cfg.decimals,
      prefix: cfg.prefix,
      suffix: cfg.suffix,
      trendLabel: formatBrSigned(delta, 2, suffix.trim().startsWith('p.p.') ? ' p.p.' : ''),
      trendDirection: positiveBad && delta === 0 ? 'neutral' : trendDirection,
      periodLabel: periodTag,
      eventTitle,
      eventNote,
    });
  }
  return next;
}

export function applyIndexDeltas(
  indices: GovernmentIndex[],
  deltas: { aprovacao: number; estabilidade: number; confianca: number },
  suffixLabel: string
): GovernmentIndex[] {
  return indices.map((idx) => {
    if (idx.id === 'aprovacao' && deltas.aprovacao !== 0) {
      return {
        ...idx,
        valuePercent: clampIndex(idx.valuePercent + deltas.aprovacao),
        delta: `${deltas.aprovacao > 0 ? '+' : ''}${deltas.aprovacao}% ${suffixLabel}`,
      };
    }
    if (idx.id === 'estabilidade' && deltas.estabilidade !== 0) {
      return {
        ...idx,
        valuePercent: clampIndex(idx.valuePercent + deltas.estabilidade),
        delta: `${deltas.estabilidade > 0 ? '+' : ''}${deltas.estabilidade}% ${suffixLabel}`,
      };
    }
    if (idx.id === 'confianca-mercado' && deltas.confianca !== 0) {
      return {
        ...idx,
        valuePercent: clampIndex(idx.valuePercent + deltas.confianca),
        delta: `${deltas.confianca > 0 ? '+' : ''}${deltas.confianca} p.p. ${suffixLabel}`,
      };
    }
    return idx;
  });
}

export function applyCongressSeatShift(
  blocs: LegislativeBloc[],
  indices: GovernmentIndex[],
  shift: number
): { blocs: LegislativeBloc[]; indices: GovernmentIndex[]; actualTransferred: number } {
  if (shift <= 0) {
    return { blocs, indices, actualTransferred: 0 };
  }
  let remaining = shift;
  let nextBlocs = blocs.map((bloc) => {
    if ((bloc.id === 'bloc-2' || bloc.id === 'bloc-3') && remaining > 0) {
      const take = Math.min(remaining, Math.max(0, bloc.seats - 85));
      remaining -= take;
      return { ...bloc, seats: bloc.seats - take };
    }
    return bloc;
  });
  const actualTransferred = shift - remaining;
  nextBlocs = nextBlocs.map((bloc) =>
    bloc.id === 'bloc-1' ? { ...bloc, seats: bloc.seats + actualTransferred } : bloc
  );
  const newBaseSeats = nextBlocs.find((b) => b.id === 'bloc-1')?.seats ?? 214;
  const totalSeats = nextBlocs.reduce((sum, b) => sum + b.seats, 0) || 513;
  const pct = Math.round((newBaseSeats / totalSeats) * 100);
  const nextIndices = indices.map((idx) =>
    idx.id === 'base-congresso'
      ? { ...idx, valuePercent: clampIndex(pct), delta: `${newBaseSeats} / ${totalSeats}` }
      : idx
  );
  return { blocs: nextBlocs, indices: nextIndices, actualTransferred };
}

function applyPolicyLeverDeltas(
  levers: PolicyLever[] | undefined,
  deltas: Record<string, number>
): PolicyLever[] {
  const baseLevers = levers && levers.length > 0 ? levers : INITIAL_POLICY_LEVERS;
  return baseLevers.map((lever) => {
    const delta = deltas[lever.id] ?? 0;
    if (!delta) return lever;
    return {
      ...lever,
      valuePercent: Math.max(0, Math.min(100, Math.round(lever.valuePercent + delta))),
    };
  });
}

export function updateCustomDoctrine(params: {
  state: PresidentialState;
  indices: GovernmentIndex[];
  seats: InstitutionalSeat[];
  title: string;
  notes: string;
  presidentName: string;
}): {
  state: PresidentialState;
  indices: GovernmentIndex[];
  bulletins: NewsArticle[];
} {
  const cleanTitle = params.title.trim() || 'Mandato Pragmático Independente';
  const cleanNotes =
    params.notes.trim() || 'Condução executiva autônoma sem eixo fixo predeterminado.';
  const stamp = Date.now();
  const nextIndices = applyIndexDeltas(
    params.indices,
    { aprovacao: 1, estabilidade: 0, confianca: 1 },
    'doutrina'
  );
  const bcSeat = params.seats.find((s) => s.id === 'seat-bc');

  const bulletin = attachNewsImage({
    id: `news-doctrine-${stamp}`,
    title: `Presidência declara doutrina própria: "${cleanTitle}"`,
    category: 'Institucional',
    publishedLabel: `${params.state.cycleLabel} · Orientação de Governo`,
    sourceDesk: 'Palácio do Planalto',
    origin: 'presidencia',
    actorLabel: `${params.presidentName} (Presidência)`,
    affectedSystems: ['Presidência', 'Índices do Governo'],
    impacts: [
      { label: 'Aprovação', delta: '+1%', tone: 'positive' },
      { label: 'Confiança', delta: '+1 p.p.', tone: 'positive' },
    ],
    summary: cleanNotes,
    body: `${params.presidentName} estabeleceu orientação livre para o governo ("${cleanTitle}") para pautar os ministérios e as negociações do ciclo.`,
  });

  const aiBulletin = attachNewsImage({
    id: `news-doctrine-ai-${stamp}`,
    title: `${bcSeat?.holderName ?? 'Agentes de Estado (IA)'} analisam doutrina "${cleanTitle}"`,
    category: 'Economia',
    publishedLabel: `${params.state.cycleLabel} · Leitura Institucional`,
    sourceDesk: 'Observatório de Poderes',
    origin: 'ia',
    actorLabel: `${bcSeat?.holderName ?? 'IA Institucional'} · Análise`,
    affectedSystems: ['Presidência', 'Banco Central'],
    impacts: [{ label: 'Leitura IA', delta: 'Parâmetros atualizados', tone: 'neutral' }],
    summary: `Instituições e agentes econômicos ajustaram expectativas para acompanhar a diretriz "${cleanTitle}".`,
    body: cleanNotes,
  });

  return {
    state: {
      ...params.state,
      customDoctrineTitle: cleanTitle,
      customDoctrineNotes: cleanNotes,
    },
    indices: nextIndices,
    bulletins: [aiBulletin, bulletin],
  };
}

export function issueFreePresidentialAct(params: {
  state: PresidentialState;
  seats: InstitutionalSeat[];
  indices: GovernmentIndex[];
  indicators: MacroIndicator[];
  blocs: LegislativeBloc[];
  countries: NationSnapshot[];
  act: {
    title: string;
    commandText: string;
    instrument: PresidentialInstrument;
    intensity: DirectiveIntensity;
    executionMode: ExecutiveExecutionMode;
    targetSeatId: string; // 'auto', 'all-cabinet', or explicit seat id
    budgetAmountBillions?: number;
    deadlineMonths?: number;
  };
  presidentName: string;
}): {
  ok: boolean;
  error?: string;
  state: PresidentialState;
  indices: GovernmentIndex[];
  indicators: MacroIndicator[];
  blocs: LegislativeBloc[];
  countries: NationSnapshot[];
  directive: ExecutiveDirective | null;
  dispatchItem: CabinetDispatchItem | null;
  bulletins: NewsArticle[];
} {
  const { state, seats, indices, indicators, blocs, countries, act, presidentName } = params;
  const cleanTitle = act.title.trim();
  const cleanCommand = act.commandText.trim();

  if (!cleanTitle || !cleanCommand) {
    return {
      ok: false,
      error: 'Informe o título e o texto livre do decreto ou comando para interpretação da IA.',
      state,
      indices,
      indicators,
      blocs,
      countries,
      directive: null,
      dispatchItem: null,
      bulletins: [],
    };
  }

  const cost = getFreeActCost(act.instrument, act.intensity);
  if (state.politicalCapital < cost) {
    return {
      ok: false,
      error: `Capital político insuficiente (necessário ${cost}, disponível ${state.politicalCapital}).`,
      state,
      indices,
      indicators,
      blocs,
      countries,
      directive: null,
      dispatchItem: null,
      bulletins: [],
    };
  }

  const analysis = interpretFreePresidentialAct({
    title: cleanTitle,
    commandText: cleanCommand,
    instrument: act.instrument,
    intensity: act.intensity,
    executionMode: act.executionMode,
    requestedTargetSeatId: act.targetSeatId,
    seats,
    blocs,
    countries,
    budgetAmountBillions: act.budgetAmountBillions,
    deadlineMonths: act.deadlineMonths,
  });

  const seq = state.directives.length + 1;
  const stamp = Date.now();
  const prefixMap: Record<PresidentialInstrument, string> = {
    'decreto-autonomo': 'DEC-PR',
    'medida-provisoria': 'MP-PR',
    'projeto-lei': 'PL-PR',
    'ordem-ministerial': 'ORD-PR',
    'decreto-intervencao': 'INT-PR',
    'tratado-diplomatico': 'TRAT-PR',
    'pronunciamento-oficial': 'MSG-PR',
  };
  const code = `${prefixMap[act.instrument]} ${String(seq).padStart(2, '0')}`;
  const periodTag = `A${seq}`;

  let status: DirectiveStatus = 'em-vigor';
  let dispatchStatus: CabinetDispatchItem['status'] = 'executado-ia';
  if (analysis.requiresCongress) {
    status = 'em-tramitacao';
    dispatchStatus = 'executado-ia';
  } else if (analysis.awaitsHumanMinister) {
    status = 'aguardando-titular';
    dispatchStatus = 'aguardando-titular';
  } else if (
    analysis.resolvedHolderType === 'human' &&
    act.executionMode === 'intervencao-direta'
  ) {
    status = 'em-vigor';
    dispatchStatus = 'avocado-planalto';
  }

  let nextIndicators = [...indicators];
  let nextIndices = [...indices];
  let nextBlocs = [...blocs];
  let nextCountries = [...countries];
  let nextLevers = state.policyLevers?.length ? [...state.policyLevers] : [...INITIAL_POLICY_LEVERS];

  // If NOT waiting for human minister, apply causal effects immediately
  if (!analysis.awaitsHumanMinister) {
    nextIndicators = applyMacroDeltasBatch(
      nextIndicators,
      analysis.macroDeltas,
      periodTag,
      cleanTitle,
      analysis.aiInterpretationSummary
    );
    nextIndices = applyIndexDeltas(
      nextIndices,
      analysis.indexDeltas,
      getInstrumentMeta(act.instrument).shortLabel.toLowerCase()
    );
    if (analysis.congressSeatShift > 0) {
      const shifted = applyCongressSeatShift(nextBlocs, nextIndices, analysis.congressSeatShift);
      nextBlocs = shifted.blocs;
      nextIndices = shifted.indices;
    }
    if (analysis.countryIdToUpgrade) {
      nextCountries = nextCountries.map((c) => {
        if (c.id !== analysis.countryIdToUpgrade) return c;
        const upgraded =
          c.diplomaticStanding === 'Observação'
            ? 'Neutro'
            : c.diplomaticStanding === 'Neutro'
            ? 'Parceiro Comercial'
            : 'Aliado Estratégico';
        return {
          ...c,
          diplomaticStanding: upgraded,
          gdpBillionsUsd: Math.round((c.gdpBillionsUsd + 3.5) * 10) / 10,
        };
      });
    }
    nextLevers = applyPolicyLeverDeltas(nextLevers, analysis.policyDeltas);
  } else {
    // Minor institutional signal just for drafting & routing to real minister
    nextIndices = applyIndexDeltas(
      nextIndices,
      { aprovacao: 0, estabilidade: 1, confianca: 0 },
      'despacho'
    );
  }

  const allImpacts: NewsImpactTag[] = [
    { label: 'Capital Político', delta: `-${cost} cap.`, tone: 'neutral' },
    ...analysis.estimatedImpacts,
  ];

  const directive: ExecutiveDirective = {
    id: `dir-${stamp}-${seq}`,
    code,
    title: cleanTitle,
    summary: cleanCommand,
    commandText: cleanCommand,
    kind:
      act.instrument === 'projeto-lei'
        ? 'proposta-congresso'
        : act.instrument === 'tratado-diplomatico'
        ? 'acordo-regional'
        : act.instrument === 'pronunciamento-oficial'
        ? 'pronunciamento'
        : act.instrument === 'ordem-ministerial'
        ? 'diretriz-ministerial'
        : 'decreto-executivo',
    instrument: act.instrument,
    intensity: act.intensity,
    executionMode: act.executionMode,
    targetSeatId: analysis.resolvedTargetSeatId,
    targetLabel: analysis.resolvedTargetOffice,
    status,
    politicalCost: cost,
    createdAtLabel: state.cycleLabel,
    budgetAmountBillions: act.budgetAmountBillions,
    deadlineMonths: act.deadlineMonths,
    aiInterpretation: analysis.aiInterpretationSummary,
    aiSequentialSteps: analysis.aiSequentialSteps,
    detectedDomains: analysis.detectedDomains,
    impacts: allImpacts,
  };

  const dispatchItem: CabinetDispatchItem = {
    id: `disp-${stamp}-${seq}`,
    directiveId: directive.id,
    code,
    title: cleanTitle,
    commandText: cleanCommand,
    instrument: act.instrument,
    intensity: act.intensity,
    targetSeatId: analysis.resolvedTargetSeatId,
    targetOfficeTitle: analysis.resolvedTargetOffice,
    holderName: analysis.resolvedHolderName,
    holderType: analysis.resolvedHolderType,
    status: dispatchStatus,
    aiInterpretation: analysis.aiInterpretationSummary,
    detectedDomains: analysis.detectedDomains,
    constitutionalRisk: analysis.constitutionalRisk,
    aiSequentialSteps: analysis.aiSequentialSteps,
    createdAtLabel: state.cycleLabel,
    impacts: allImpacts,
  };

  const primaryBulletin: NewsArticle = attachNewsImage({
    id: `news-free-${stamp}-${seq}`,
    title: `${code}: ${cleanTitle}`,
    category: analysis.newsCategory,
    publishedLabel: `${state.cycleLabel} · ${analysis.instrumentLabel}`,
    sourceDesk: 'Casa Civil da Presidência',
    origin: 'presidencia',
    actorLabel: `${presidentName} (Presidência)`,
    affectedSystems: analysis.secondarySystems,
    impacts: allImpacts,
    summary: `${presidentName} assinou ${analysis.instrumentLabel.toLowerCase()} (${code}) em ${analysis.detectedDomains.join(', ')}. ${analysis.aiInterpretationSummary}`,
    body: `Texto normativo: "${cleanCommand}". Sequência institucional: ${analysis.aiSequentialSteps.join(' ')}`,
  });

  const reactionBulletin: NewsArticle = attachNewsImage({
    id: `news-free-react-${stamp}-${seq}`,
    title: analysis.awaitsHumanMinister
      ? `${analysis.resolvedHolderName} recebe ${code} para despacho no gabinete`
      : `${analysis.resolvedHolderName} dá sequência a ${code} ("${cleanTitle}")`,
    category: analysis.newsCategory,
    publishedLabel: `${state.cycleLabel} · ${
      analysis.awaitsHumanMinister ? 'Encaminhamento a Titular Real' : 'Sequência Automática IA'
    }`,
    sourceDesk: analysis.resolvedTargetOffice,
    origin: analysis.awaitsHumanMinister ? 'jogador' : 'ia',
    actorLabel: analysis.awaitsHumanMinister
      ? `${analysis.resolvedHolderName} (Jogador Real)`
      : `${analysis.resolvedHolderName} · Execução IA`,
    affectedSystems: analysis.secondarySystems,
    impacts: analysis.awaitsHumanMinister
      ? [
          { label: 'Caixa do Gabinete', delta: 'Aguardando despacho', tone: 'neutral' },
          { label: 'Risco Jurídico', delta: analysis.constitutionalRisk, tone: 'neutral' },
        ]
      : analysis.estimatedImpacts.slice(0, 4),
    summary: analysis.aiSequentialSteps.slice(1).join(' '),
    body: analysis.aiInterpretationSummary,
  });

  const previousDispatches = state.cabinetDispatches ?? [];
  return {
    ok: true,
    state: {
      ...state,
      politicalCapital: Math.max(0, state.politicalCapital - cost),
      directives: [directive, ...state.directives],
      policyLevers: nextLevers,
      cabinetDispatches: [dispatchItem, ...previousDispatches].slice(0, 30),
    },
    indices: nextIndices,
    indicators: nextIndicators,
    blocs: nextBlocs,
    countries: nextCountries,
    directive,
    dispatchItem,
    bulletins: [reactionBulletin, primaryBulletin],
  };
}

export function resolveCabinetDispatch(params: {
  state: PresidentialState;
  seats: InstitutionalSeat[];
  indices: GovernmentIndex[];
  indicators: MacroIndicator[];
  blocs: LegislativeBloc[];
  countries: NationSnapshot[];
  dispatchId: string;
  action: 'executar' | 'contestar' | 'avocar-planalto';
  presidentName: string;
}): {
  ok: boolean;
  error?: string;
  state: PresidentialState;
  indices: GovernmentIndex[];
  indicators: MacroIndicator[];
  blocs: LegislativeBloc[];
  countries: NationSnapshot[];
  bulletins: NewsArticle[];
} {
  const { state, seats, indices, indicators, blocs, countries, dispatchId, action, presidentName } =
    params;
  const existing = (state.cabinetDispatches ?? []).find((d) => d.id === dispatchId);
  if (!existing) {
    return {
      ok: false,
      error: 'Despacho não encontrado no gabinete.',
      state,
      indices,
      indicators,
      blocs,
      countries,
      bulletins: [],
    };
  }
  if (existing.status !== 'aguardando-titular') {
    return {
      ok: false,
      error: 'Este despacho já foi concluído.',
      state,
      indices,
      indicators,
      blocs,
      countries,
      bulletins: [],
    };
  }

  const stamp = Date.now();
  const analysis = interpretFreePresidentialAct({
    title: existing.title,
    commandText: existing.commandText,
    instrument: existing.instrument,
    intensity: existing.intensity,
    executionMode: action === 'avocar-planalto' ? 'intervencao-direta' : 'coordenado',
    requestedTargetSeatId: existing.targetSeatId,
    seats,
    blocs,
    countries,
  });

  let nextIndicators = [...indicators];
  let nextIndices = [...indices];
  let nextBlocs = [...blocs];
  let nextLevers = state.policyLevers?.length ? [...state.policyLevers] : [...INITIAL_POLICY_LEVERS];
  let nextStatus: CabinetDispatchItem['status'] = 'executado-titular';
  let nextDirectiveStatus: DirectiveStatus = 'em-vigor';
  let addedStep = '';
  let newsTitle = '';
  let newsSummary = '';
  let impacts: NewsImpactTag[] = [];

  if (action === 'executar' || action === 'avocar-planalto') {
    nextIndicators = applyMacroDeltasBatch(
      nextIndicators,
      analysis.macroDeltas,
      `D${state.directives.length}`,
      existing.title,
      existing.aiInterpretation
    );
    const stabilityAdj = action === 'avocar-planalto' ? -2 : 2;
    nextIndices = applyIndexDeltas(
      nextIndices,
      {
        aprovacao: analysis.indexDeltas.aprovacao,
        estabilidade: analysis.indexDeltas.estabilidade + stabilityAdj,
        confianca: analysis.indexDeltas.confianca,
      },
      action === 'avocar-planalto' ? 'avocação' : 'titular'
    );
    if (analysis.congressSeatShift > 0) {
      const shifted = applyCongressSeatShift(nextBlocs, nextIndices, analysis.congressSeatShift);
      nextBlocs = shifted.blocs;
      nextIndices = shifted.indices;
    }
    nextLevers = applyPolicyLeverDeltas(nextLevers, analysis.policyDeltas);

    if (action === 'avocar-planalto') {
      nextStatus = 'avocado-planalto';
      addedStep = `4. ${presidentName} avocou e executou diretamente pelo Planalto (-2% Estabilidade).`;
      newsTitle = `Planalto avoca e executa diretamente ${existing.code} em ${existing.targetOfficeTitle}`;
      newsSummary = `${presidentName} assumiu a execução imediata de "${existing.title}" sem aguardar o gabinete de ${existing.holderName}.`;
      impacts = [
        ...analysis.estimatedImpacts,
        { label: 'Atrito Direto', delta: '-2% Estabilidade', tone: 'negative' },
      ];
    } else {
      nextStatus = 'executado-titular';
      addedStep = `4. ${existing.holderName} (Jogador Real) regulamentou e executou integralmente na pasta (+2% Estabilidade).`;
      newsTitle = `${existing.holderName} executa decreto ${existing.code} em ${existing.targetOfficeTitle}`;
      newsSummary = `Com alinhamento entre o gabinete titular e a Presidência, "${existing.title}" entrou em plena vigência com bônus de estabilidade.`;
      impacts = [
        ...analysis.estimatedImpacts,
        { label: 'Harmonia Executiva', delta: '+2% Estabilidade', tone: 'positive' },
      ];
    }
  } else {
    nextStatus = 'contestado-titular';
    nextDirectiveStatus = 'aguardando-titular';
    nextIndices = applyIndexDeltas(
      nextIndices,
      { aprovacao: 0, estabilidade: -2, confianca: -1 },
      'impasse'
    );
    addedStep = `4. ${existing.holderName} contestou parâmetros técnicos e devolveu o ato ao Planalto.`;
    newsTitle = `${existing.holderName} apresenta ressalvas a ${existing.code} e suspende execução`;
    newsSummary = `O titular de ${existing.targetOfficeTitle} solicitou revisão de "${existing.title}"; a Presidência ainda pode avocar e executar diretamente.`;
    impacts = [
      { label: 'Estabilidade', delta: '-2%', tone: 'negative' },
      { label: 'Confiança', delta: '-1 p.p.', tone: 'negative' },
    ];
  }

  const updatedDispatches = (state.cabinetDispatches ?? []).map((item) =>
    item.id === dispatchId
      ? {
          ...item,
          status: nextStatus,
          aiSequentialSteps: [...item.aiSequentialSteps, addedStep],
          impacts,
        }
      : item
  );

  const updatedDirectives = state.directives.map((dir) =>
    dir.id === existing.directiveId
      ? {
          ...dir,
          status: nextDirectiveStatus,
          aiSequentialSteps: [...(dir.aiSequentialSteps ?? []), addedStep],
        }
      : dir
  );

  const bulletin = attachNewsImage({
    id: `news-disp-resolve-${stamp}`,
    title: newsTitle,
    category: analysis.newsCategory,
    publishedLabel: `${state.cycleLabel} · Despacho de Gabinete`,
    sourceDesk: existing.targetOfficeTitle,
    origin: action === 'avocar-planalto' ? 'presidencia' : 'jogador',
    actorLabel:
      action === 'avocar-planalto'
        ? `${presidentName} (Presidência)`
        : `${existing.holderName} (Jogador Real)`,
    affectedSystems: analysis.secondarySystems,
    impacts,
    summary: newsSummary,
    body: addedStep,
  });

  return {
    ok: true,
    state: {
      ...state,
      directives: updatedDirectives,
      cabinetDispatches: updatedDispatches,
      policyLevers: nextLevers,
    },
    indices: nextIndices,
    indicators: nextIndicators,
    blocs: nextBlocs,
    countries,
    bulletins: [bulletin],
  };
}

export function applyPolicyLeverAdjustment(params: {
  state: PresidentialState;
  seats: InstitutionalSeat[];
  indices: GovernmentIndex[];
  indicators: MacroIndicator[];
  leverId: string;
  targetPercent: number;
  presidentName: string;
}): {
  ok: boolean;
  error?: string;
  state: PresidentialState;
  indices: GovernmentIndex[];
  indicators: MacroIndicator[];
  bulletins: NewsArticle[];
} {
  const { state, seats, indices, indicators, leverId, targetPercent, presidentName } = params;
  const levers = state.policyLevers?.length ? state.policyLevers : INITIAL_POLICY_LEVERS;
  const current = levers.find((l) => l.id === leverId);
  if (!current) {
    return {
      ok: false,
      error: 'Política pública não encontrada.',
      state,
      indices,
      indicators,
      bulletins: [],
    };
  }

  const clampedTarget = Math.max(0, Math.min(100, Math.round(targetPercent)));
  const delta = clampedTarget - current.valuePercent;
  if (delta === 0) {
    return {
      ok: false,
      error: 'Deslize o controle para um novo patamar antes de sancionar.',
      state,
      indices,
      indicators,
      bulletins: [],
    };
  }

  const cost = Math.abs(delta) >= 15 ? 8 : 5;
  if (state.politicalCapital < cost) {
    return {
      ok: false,
      error: `Capital político insuficiente (necessário ${cost}, disponível ${state.politicalCapital}).`,
      state,
      indices,
      indicators,
      bulletins: [],
    };
  }

  const dir = delta > 0 ? 1 : -1;
  const mag = Math.max(0.5, Math.min(2, Math.abs(delta) / 12));
  const macroDeltas: Partial<Record<MacroIndicator['id'], number>> = {};
  let aprovacao = 0;
  let estabilidade = 0;
  let confianca = 0;

  switch (leverId) {
    case 'aliquota-corporativa':
      macroDeltas.pib = roundTo(-0.11 * dir * mag, 2);
      macroDeltas['arrecadacao-publica'] = roundTo(0.06 * dir * mag, 2);
      confianca = Math.round(-2 * dir * mag);
      break;
    case 'imposto-consumo':
      macroDeltas['arrecadacao-publica'] = roundTo(0.07 * dir * mag, 2);
      macroDeltas.inflacao = roundTo(0.09 * dir * mag, 2);
      aprovacao = Math.round(-3 * dir * mag);
      break;
    case 'abertura-aduaneira':
      macroDeltas.pib = roundTo(0.12 * dir * mag, 2);
      confianca = Math.round(2 * dir * mag);
      estabilidade = Math.round(1 * dir * mag);
      break;
    case 'autonomia-bc':
      macroDeltas.inflacao = roundTo(-0.12 * dir * mag, 2);
      macroDeltas['cotacao-moeda'] = roundTo(-0.06 * dir * mag, 2);
      confianca = Math.round(3 * dir * mag);
      estabilidade = Math.round(1 * dir * mag);
      break;
    case 'controle-gastos':
      macroDeltas['divida-publica'] = roundTo(-0.35 * dir * mag, 2);
      confianca = Math.round(3 * dir * mag);
      aprovacao = Math.round(-1 * dir * mag);
      break;
    case 'seguranca-fronteiras':
      macroDeltas['divida-publica'] = roundTo(0.16 * dir * mag, 2);
      estabilidade = Math.round(2 * dir * mag);
      aprovacao = Math.round(1 * dir * mag);
      break;
    case 'investimento-infra':
      macroDeltas.pib = roundTo(0.14 * dir * mag, 2);
      macroDeltas['divida-publica'] = roundTo(0.24 * dir * mag, 2);
      confianca = Math.round(1 * dir * mag);
      break;
    case 'rede-social-saude':
      macroDeltas['divida-publica'] = roundTo(0.28 * dir * mag, 2);
      macroDeltas.inflacao = roundTo(0.08 * dir * mag, 2);
      aprovacao = Math.round(3 * dir * mag);
      break;
    case 'educacao-ciencia':
      macroDeltas.pib = roundTo(0.08 * dir * mag, 2);
      macroDeltas['divida-publica'] = roundTo(0.14 * dir * mag, 2);
      confianca = Math.round(2 * dir * mag);
      aprovacao = Math.round(1 * dir * mag);
      break;
    case 'integracao-mercosul':
      macroDeltas.pib = roundTo(0.09 * dir * mag, 2);
      confianca = Math.round(2 * dir * mag);
      break;
    case 'tarifas-importacao':
      macroDeltas['arrecadacao-publica'] = roundTo(0.05 * dir * mag, 2);
      macroDeltas.inflacao = roundTo(0.11 * dir * mag, 2);
      confianca = Math.round(-1 * dir * mag);
      break;
    case 'credito-fomento-bndes':
      macroDeltas.pib = roundTo(0.13 * dir * mag, 2);
      macroDeltas['divida-publica'] = roundTo(0.2 * dir * mag, 2);
      macroDeltas.inflacao = roundTo(0.07 * dir * mag, 2);
      confianca = Math.round(1 * dir * mag);
      break;
    case 'pacto-federativo-estados':
      macroDeltas['divida-publica'] = roundTo(0.16 * dir * mag, 2);
      estabilidade = Math.round(2 * dir * mag);
      aprovacao = Math.round(1 * dir * mag);
      break;
    case 'previdencia-assistencia':
      macroDeltas['divida-publica'] = roundTo(0.29 * dir * mag, 2);
      macroDeltas.pib = roundTo(0.06 * dir * mag, 2);
      aprovacao = Math.round(3 * dir * mag);
      confianca = Math.round(-1 * dir * mag);
      break;
    case 'corredores-logisticos-sul':
      macroDeltas.pib = roundTo(0.11 * dir * mag, 2);
      macroDeltas['cotacao-moeda'] = roundTo(-0.05 * dir * mag, 2);
      confianca = Math.round(2 * dir * mag);
      break;
    default:
      confianca = Math.round(2 * dir * mag);
      aprovacao = Math.round(1 * dir * mag);
      break;
  }

  const stamp = Date.now();
  const nextLevers = levers.map((l) =>
    l.id === leverId ? { ...l, valuePercent: clampedTarget } : l
  );
  const nextIndicators = applyMacroDeltasBatch(
    indicators,
    macroDeltas,
    `P${state.directives.length + 1}`,
    current.label,
    `Ajuste estrutural para ${clampedTarget}%`
  );
  const nextIndices = applyIndexDeltas(
    indices,
    { aprovacao, estabilidade, confianca },
    'política'
  );

  const impacts: NewsImpactTag[] = [
    { label: 'Capital Político', delta: `-${cost} cap.`, tone: 'neutral' },
    {
      label: current.label,
      delta: `${current.valuePercent}% → ${clampedTarget}%`,
      tone: delta > 0 ? 'positive' : 'neutral',
    },
  ];
  if (macroDeltas.pib) {
    impacts.push({
      label: 'PIB',
      delta: formatBrSigned(macroDeltas.pib, 2, ' tri'),
      tone: macroDeltas.pib > 0 ? 'positive' : 'negative',
    });
  }
  if (macroDeltas.inflacao) {
    impacts.push({
      label: 'Inflação',
      delta: formatBrSigned(macroDeltas.inflacao, 2, '%'),
      tone: macroDeltas.inflacao < 0 ? 'positive' : 'negative',
    });
  }
  if (macroDeltas['divida-publica']) {
    impacts.push({
      label: 'Dívida',
      delta: formatBrSigned(macroDeltas['divida-publica'], 2, ' p.p.'),
      tone: macroDeltas['divida-publica'] < 0 ? 'positive' : 'negative',
    });
  }
  if (aprovacao !== 0) {
    impacts.push({
      label: 'Aprovação',
      delta: `${aprovacao > 0 ? '+' : ''}${aprovacao}%`,
      tone: aprovacao > 0 ? 'positive' : 'negative',
    });
  }
  if (confianca !== 0) {
    impacts.push({
      label: 'Confiança',
      delta: `${confianca > 0 ? '+' : ''}${confianca} p.p.`,
      tone: confianca > 0 ? 'positive' : 'negative',
    });
  }

  const category: NewsArticle['category'] =
    current.pillar === 'diplomacia'
      ? 'Diplomacia'
      : current.pillar === 'sociedade'
      ? 'Sociedade'
      : current.pillar === 'estado'
      ? 'Institucional'
      : 'Economia';

  const presBulletin = attachNewsImage({
    id: `news-lever-${stamp}`,
    title: `Presidência recalibra "${current.label}" para ${clampedTarget}%`,
    category,
    publishedLabel: `${state.cycleLabel} · Política de Estado`,
    sourceDesk: 'Conselho de Políticas Públicas',
    origin: 'presidencia',
    actorLabel: `${presidentName} (Presidência)`,
    affectedSystems: ['Presidência', 'Panorama Nacional', 'Economia', 'Índices do Governo'],
    impacts,
    summary: `A alavanca nacional "${current.label}" foi ajustada de ${current.valuePercent}% para ${clampedTarget}% com efeitos imediatos nos indicadores.`,
    body: `${current.description} A alteração já repercute nos gráficos evolutivos e no monitoramento dos órgãos de Estado.`,
  });

  const aiSeat =
    current.pillar === 'diplomacia'
      ? seats.find((s) => s.id === 'seat-min-exterior')
      : current.pillar === 'estado'
      ? seats.find((s) => s.id === 'seat-bc')
      : seats.find((s) => s.id === 'seat-tesouro');

  const aiBulletin = attachNewsImage({
    id: `news-lever-ai-${stamp}`,
    title: `${aiSeat?.holderName ?? 'Agentes de Estado (IA)'} avaliam novo patamar de "${current.label}"`,
    category,
    publishedLabel: `${state.cycleLabel} · Parecer Técnico IA`,
    sourceDesk: aiSeat?.institutionLabel ?? 'Observatório Nacional',
    origin: 'ia',
    actorLabel: `${aiSeat?.holderName ?? 'IA Técnica'} · Reação`,
    affectedSystems: ['Presidência', aiSeat?.institutionLabel ?? 'Tesouro Nacional'],
    impacts: impacts.slice(1, 4),
    summary: `Modelos macroeconômicos e institucionais absorveram a transição de ${current.valuePercent}% para ${clampedTarget}% no ${state.cycleLabel}.`,
    body: `As pastas vinculadas iniciaram a adequação operacional automática à nova diretriz estrutural sancionada pelo Planalto.`,
  });

  return {
    ok: true,
    state: {
      ...state,
      politicalCapital: Math.max(0, state.politicalCapital - cost),
      policyLevers: nextLevers,
    },
    indices: nextIndices,
    indicators: nextIndicators,
    bulletins: [aiBulletin, presBulletin],
  };
}

export function executeSupremePresidentialAction(params: {
  state: PresidentialState;
  seats: InstitutionalSeat[];
  indices: GovernmentIndex[];
  indicators: MacroIndicator[];
  blocs: LegislativeBloc[];
  actionId: SupremePresidentialActionId;
  customLabel?: string;
  presidentName: string;
}): {
  ok: boolean;
  error?: string;
  state: PresidentialState;
  indices: GovernmentIndex[];
  indicators: MacroIndicator[];
  blocs: LegislativeBloc[];
  bulletins: NewsArticle[];
  message: string;
} {
  const { state, seats, indices, indicators, blocs, actionId, customLabel, presidentName } = params;
  const costMap: Record<SupremePresidentialActionId, number> = {
    'convocar-conselho': 12,
    'urgencia-constitucional': 14,
    'auditoria-gastos': 10,
    'criar-secretaria': 12,
    'mobilizacao-glo': 14,
    'pronunciamento-cadeia': 8,
    'cupula-bilateral': 10,
    'credito-emergencial': 12,
  };
  const cost = costMap[actionId];
  if (state.politicalCapital < cost) {
    return {
      ok: false,
      error: `Capital político insuficiente (necessário ${cost}, disponível ${state.politicalCapital}).`,
      state,
      indices,
      indicators,
      blocs,
      bulletins: [],
      message: '',
    };
  }

  const stamp = Date.now();
  let nextState = { ...state, politicalCapital: Math.max(0, state.politicalCapital - cost) };
  let nextIndices = [...indices];
  let nextIndicators = [...indicators];
  let nextBlocs = [...blocs];
  let title = '';
  let summary = '';
  const impacts: NewsImpactTag[] = [{ label: 'Capital Político', delta: `-${cost} cap.`, tone: 'neutral' }];
  let message = '';

  if (actionId === 'convocar-conselho') {
    nextIndices = applyIndexDeltas(
      nextIndices,
      { aprovacao: 1, estabilidade: 3, confianca: 1 },
      'conselho'
    );
    const shifted = applyCongressSeatShift(nextBlocs, nextIndices, 4);
    nextBlocs = shifted.blocs;
    nextIndices = shifted.indices;
    title = 'Presidência convoca Conselho da República e amplia pacto federativo';
    summary = `${presidentName} reuniu os Chefes dos Poderes e ministros, elevando Estabilidade (+3%) e somando +${shifted.actualTransferred} votos à base.`;
    impacts.push(
      { label: 'Estabilidade', delta: '+3%', tone: 'positive' },
      { label: 'Base Congresso', delta: `+${shifted.actualTransferred} cadeiras`, tone: 'positive' }
    );
    message = 'Conselho da República convocado: Estabilidade +3% e base ampliada.';
  } else if (actionId === 'urgencia-constitucional') {
    const pendingIds = new Set(
      nextState.directives.filter((d) => d.status === 'em-tramitacao').slice(0, 2).map((d) => d.id)
    );
    if (pendingIds.size > 0) {
      nextState = {
        ...nextState,
        directives: nextState.directives.map((d) =>
          pendingIds.has(d.id) ? { ...d, status: 'em-vigor' } : d
        ),
      };
      nextIndices = applyIndexDeltas(
        nextIndices,
        { aprovacao: 0, estabilidade: -1, confianca: 2 },
        'urgência'
      );
      title = `Presidência decreta Urgência Constitucional e aprova ${pendingIds.size} pauta(s)`;
      summary = `Com tramitação acelerada no Congresso Nacional, ${pendingIds.size} projeto(s) pendente(s) entraram em vigor imediato.`;
      impacts.push(
        { label: 'Pautas Sancionadas', delta: `${pendingIds.size}`, tone: 'positive' },
        { label: 'Confiança', delta: '+2 p.p.', tone: 'positive' }
      );
      message = `${pendingIds.size} projeto(s) em tramitação sancionado(s) com Urgência Constitucional.`;
    } else {
      nextIndices = applyIndexDeltas(
        nextIndices,
        { aprovacao: 1, estabilidade: 1, confianca: 1 },
        'pauta'
      );
      title = 'Presidência fixa agenda prioritária em regime de Urgência Constitucional';
      summary = `Planalto organizou fila legislativa prioritária junto à Mesa Diretora do Congresso.`;
      impacts.push({ label: 'Confiança', delta: '+1 p.p.', tone: 'positive' });
      message = 'Agenda prioritária de Urgência Constitucional protocolada no Congresso.';
    }
  } else if (actionId === 'auditoria-gastos') {
    nextIndicators = applyMacroDeltasBatch(
      nextIndicators,
      { 'divida-publica': -0.25 },
      `AUD-${state.directives.length + 1}`,
      'Auditoria Federal Extraordinária',
      'Revisão de contratos em todos os ministérios.'
    );
    nextIndices = applyIndexDeltas(
      nextIndices,
      { aprovacao: -1, estabilidade: 1, confianca: 2 },
      'auditoria'
    );
    title = 'Planalto ordena Auditoria Extraordinária em todos os ministérios e estatais';
    summary = `Revisão direta de contratos reduziu projeção da dívida pública (-0,25 p.p.) e fortaleceu confiança econômica (+2 p.p.).`;
    impacts.push(
      { label: 'Dívida Pública', delta: '-0,25 p.p.', tone: 'positive' },
      { label: 'Confiança', delta: '+2 p.p.', tone: 'positive' }
    );
    message = 'Auditoria Extraordinária concluída: dívida -0,25 p.p. e confiança +2 p.p.';
  } else if (actionId === 'mobilizacao-glo') {
    nextIndicators = applyMacroDeltasBatch(
      nextIndicators,
      { 'divida-publica': 0.14 },
      `GLO-${state.directives.length + 1}`,
      'Operação Nacional de Segurança e Fronteiras',
      'Reforço integrado em portos, rodovias e fronteiras.'
    );
    nextIndices = applyIndexDeltas(
      nextIndices,
      { aprovacao: 1, estabilidade: 4, confianca: 0 },
      'segurança'
    );
    title = 'Presidência decreta Mobilização Integrada de Segurança e Fronteiras';
    summary = `${presidentName} acionou operação coordenada com Ministério da Justiça e defesa de fronteiras (+4% Estabilidade).`;
    impacts.push(
      { label: 'Estabilidade', delta: '+4%', tone: 'positive' },
      { label: 'Aprovação', delta: '+1%', tone: 'positive' },
      { label: 'Dívida', delta: '+0,14 p.p.', tone: 'negative' }
    );
    message = 'Mobilização de Segurança e Fronteiras ativada: Estabilidade +4%.';
  } else if (actionId === 'pronunciamento-cadeia') {
    const speechTopic =
      customLabel?.trim() || 'Prestação de contas e defesa das reformas nacionais';
    nextIndices = applyIndexDeltas(
      nextIndices,
      { aprovacao: 4, estabilidade: 1, confianca: 1 },
      'pronunciamento'
    );
    title = `Presidente fala em Cadeia Nacional: "${speechTopic}"`;
    summary = `${presidentName} dirigiu-se à população em rede nacional sobre "${speechTopic}", elevando a aprovação popular (+4%).`;
    impacts.push(
      { label: 'Aprovação', delta: '+4%', tone: 'positive' },
      { label: 'Confiança', delta: '+1 p.p.', tone: 'positive' }
    );
    message = `Pronunciamento em Cadeia Nacional transmitido (+4% Aprovação).`;
  } else if (actionId === 'cupula-bilateral') {
    const partnerName = customLabel?.trim() || 'Argentina e Chile';
    nextIndicators = applyMacroDeltasBatch(
      nextIndicators,
      { pib: 0.08, 'cotacao-moeda': -0.04 },
      `DIP-${state.directives.length + 1}`,
      `Cúpula Bilateral com ${partnerName}`,
      'Abertura de canais comerciais e aduaneiros regionais.'
    );
    nextIndices = applyIndexDeltas(
      nextIndices,
      { aprovacao: 1, estabilidade: 1, confianca: 2 },
      'diplomacia'
    );
    title = `Brasil realiza Cúpula Bilateral de Alto Nível com ${partnerName}`;
    summary = `Missão presidencial fechou compromissos de comércio regional e câmbio com ${partnerName}.`;
    impacts.push(
      { label: 'PIB', delta: '+0,08 tri', tone: 'positive' },
      { label: 'Confiança', delta: '+2 p.p.', tone: 'positive' }
    );
    message = `Cúpula Bilateral com ${partnerName} concluída com impacto comercial.`;
  } else if (actionId === 'credito-emergencial') {
    nextIndicators = applyMacroDeltasBatch(
      nextIndicators,
      { pib: 0.14, 'divida-publica': 0.28, inflacao: 0.07 },
      `CRD-${state.directives.length + 1}`,
      'Linha de Crédito Produtivo Extraordinário (R$ 20 bi)',
      'Aporte federal para capital de giro industrial e agrícola.'
    );
    nextIndices = applyIndexDeltas(
      nextIndices,
      { aprovacao: 2, estabilidade: 0, confianca: 1 },
      'crédito'
    );
    if (nextState.financialSystem) {
      nextState = {
        ...nextState,
        financialSystem: {
          ...nextState.financialSystem,
          creditExpansionIndex: Math.min(99, nextState.financialSystem.creditExpansionIndex + 6),
          publicExpenditureBillions: nextState.financialSystem.publicExpenditureBillions + 20,
        },
      };
    }
    title = 'Presidência autoriza Linha Extraordinária de Crédito Produtivo (R$ 20 bi)';
    summary = `Fomento via bancos públicos ampliou liquidez para indústria e agronegócio (+0,14 tri no PIB).`;
    impacts.push(
      { label: 'PIB', delta: '+0,14 tri', tone: 'positive' },
      { label: 'Crédito', delta: '+6 pts', tone: 'positive' },
      { label: 'Dívida', delta: '+0,28 p.p.', tone: 'negative' }
    );
    message = 'Linha de Crédito Produtivo (R$ 20 bi) liberada ao setor produtivo.';
  } else {
    const cleanName = customLabel?.trim() || 'Secretaria Extraordinária de Transformação Nacional';
    const existingExtras = nextState.extraSecretariats ?? [];
    nextState = {
      ...nextState,
      extraSecretariats: Array.from(new Set([cleanName, ...existingExtras])).slice(0, 8),
      ministryConfigs: nextState.ministryConfigs.map((m) => ({
        ...m,
        readinessScore: Math.min(99, m.readinessScore + 2),
      })),
    };
    nextIndices = applyIndexDeltas(
      nextIndices,
      { aprovacao: 1, estabilidade: 1, confianca: 1 },
      'reorganização'
    );
    title = `Presidência cria "${cleanName}" por reorganização administrativa`;
    summary = `${presidentName} usou prerrogativa de Chefe de Estado para estruturar "${cleanName}", elevando a prontidão do gabinete ministerial.`;
    impacts.push(
      { label: 'Nova Estrutura', delta: 'Ativa', tone: 'positive' },
      { label: 'Prontidão Gabinete', delta: '+2%', tone: 'positive' }
    );
    message = `"${cleanName}" criada e integrada ao gabinete executivo.`;
  }

  const congressSeat = seats.find((s) => s.id === 'seat-congresso');
  const presBulletin = attachNewsImage({
    id: `news-supreme-${stamp}`,
    title,
    category: actionId === 'auditoria-gastos' ? 'Economia' : 'Institucional',
    publishedLabel: `${state.cycleLabel} · Ato Privativo do Chefe de Estado`,
    sourceDesk: 'Gabinete Pessoal da Presidência',
    origin: 'presidencia',
    actorLabel: `${presidentName} (Presidência)`,
    affectedSystems: ['Presidência', 'Congresso Nacional', 'Índices do Governo'],
    impacts,
    summary,
    body: `Prerrogativa presidencial exercida diretamente sobre a estrutura da República no ${state.cycleLabel}.`,
  });

  const aiBulletin = attachNewsImage({
    id: `news-supreme-ai-${stamp}`,
    title: `${congressSeat?.holderName ?? 'Poderes (IA)'} reagem ao ato privativo do Planalto`,
    category: 'Institucional',
    publishedLabel: `${state.cycleLabel} · Reação Institucional IA`,
    sourceDesk: 'Observatório dos Três Poderes',
    origin: 'ia',
    actorLabel: `${congressSeat?.holderName ?? 'Congresso (IA)'} · Resposta`,
    affectedSystems: ['Presidência', 'Congresso Nacional', 'Poder Judiciário'],
    impacts: impacts.slice(1, 3),
    summary: `As bancadas e secretarias técnicas registraram a decisão presidencial e atualizaram seus protocolos para o ${state.cycleLabel}.`,
    body: summary,
  });

  return {
    ok: true,
    state: nextState,
    indices: nextIndices,
    indicators: nextIndicators,
    blocs: nextBlocs,
    bulletins: [aiBulletin, presBulletin],
    message,
  };
}

function roundTo(val: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(val * factor) / factor;
}
