import type {
  CharacterHistoryEventType,
  CharacterProfile,
  CrisisCategory,
  CrisisEvent,
  CrisisResponseOption,
  CrisisSeverity,
  GovernmentIndex,
  IndicatorId,
  InstitutionalSeat,
  MacroIndicator,
  NewsArticle,
  NewsCategory,
  NewsImpactTag,
  PresidentialState,
} from '../types/simulation';
import { getResolvedFinancialState } from './financialSystemEngine';
import { attachNewsImage } from './newsImageHelper';
import { applyIndexDeltas, applyMacroDeltasBatch } from './presidentialEngine';

function clampScore(val: number): number {
  return Math.max(15, Math.min(99, Math.round(val)));
}

function makePeriodTag(cycleLabel: string): string {
  const yearMatch = cycleLabel.match(/Ano\s+(\d+)/i);
  const yearNum = yearMatch ? yearMatch[1] : '1';
  const monthMatch = cycleLabel.match(/·\s*([A-Za-zçÇ]+)/);
  const m = monthMatch ? monthMatch[1] : 'Atual';
  return `A${yearNum}·${m}`;
}

export function getCrisisCategoryLabel(category: CrisisCategory): string {
  switch (category) {
    case 'greve':
      return 'Greve & Mobilização';
    case 'desastre':
      return 'Desastre & Infraestrutura';
    case 'escandalo':
      return 'Escândalo Político-Fiscal';
    case 'crise-economica':
      return 'Turbulência Cambial & Mercado';
  }
}

export function getCrisisSeverityLabel(severity: CrisisSeverity): string {
  switch (severity) {
    case 'critica':
      return 'Crítica';
    case 'grave':
      return 'Grave';
    default:
      return 'Moderada';
  }
}

interface CrisisBlueprint {
  category: CrisisCategory;
  severity: CrisisSeverity;
  targetSeatId: string;
  titleTemplate: (holderName: string, officeTitle: string) => string;
  summaryTemplate: (holderName: string, state: PresidentialState) => string;
  aiContextNote: string;
  newsCategory: NewsCategory;
  macroShock: Partial<Record<IndicatorId, number>>;
  indexShock: { aprovacao: number; estabilidade: number; confianca: number };
  riskBpsShock: number;
  initialImpacts: NewsImpactTag[];
  options: CrisisResponseOption[];
}

const CRISIS_BLUEPRINTS: CrisisBlueprint[] = [
  {
    category: 'greve',
    severity: 'grave',
    targetSeatId: 'seat-min-infra',
    titleTemplate: () => 'Greve Nacional nos Corredores Portuários e Rodoviários',
    summaryTemplate: (holderName) =>
      `Sindicatos de caminhoneiros e portuários paralisam terminais estratégicos exigindo revisão de fretes e reajuste salarial. A pasta sob ${holderName} alerta para risco de desabastecimento em 72 horas.`,
    aiContextNote:
      'IA identificou gargalo logístico imediato: exportações agrícolas e distribuição urbana sofrem pressão sobre preços de alimentos.',
    newsCategory: 'Sociedade',
    macroShock: { pib: -0.06, inflacao: 0.22, 'arrecadacao-publica': -0.02 },
    indexShock: { aprovacao: -3, estabilidade: -4, confianca: -3 },
    riskBpsShock: 14,
    initialImpacts: [
      { label: 'PIB', delta: '-R$ 0,06 tri', tone: 'negative' },
      { label: 'Inflação', delta: '+0,22 p.p.', tone: 'negative' },
      { label: 'Estabilidade', delta: '-4%', tone: 'negative' },
      { label: 'Risco-País', delta: '+14 bps', tone: 'negative' },
    ],
    options: [
      {
        id: 'opt-greve-pacto',
        label: 'Mesa de Pacto Tripartite',
        description:
          'Convoca lideranças sindicais e operadores portuários para acordo de tarifa mínima e retomada gradual dos embarques.',
        politicalCost: 12,
        tone: 'negociacao',
        macroRecovery: { pib: 0.04, inflacao: -0.14 },
        indexRecovery: { aprovacao: 3, estabilidade: 3, confianca: 2 },
        riskBpsDelta: -10,
      },
      {
        id: 'opt-greve-emergencial',
        label: 'Subsídio Temporário de Frete (R$ 12 bi)',
        description:
          'Edita crédito extraordinário imediato para amortecer o diesel e liberar as rodovias sem desgaste popular.',
        politicalCost: 8,
        budgetCostBillions: 12,
        tone: 'emergencial',
        macroRecovery: { pib: 0.05, inflacao: -0.18, 'divida-publica': 0.22 },
        indexRecovery: { aprovacao: 4, estabilidade: 2, confianca: -1 },
        riskBpsDelta: -4,
      },
      {
        id: 'opt-greve-intervencao',
        label: 'Decreto de Garantia Logística (GLO)',
        description:
          'Aciona forças federais para desobstruir acessos portuários críticos imediatamente; acalma mercado, mas divide opinião pública.',
        politicalCost: 15,
        tone: 'intervencao',
        macroRecovery: { pib: 0.05, inflacao: -0.12, 'arrecadacao-publica': 0.02 },
        indexRecovery: { aprovacao: -2, estabilidade: 4, confianca: 3 },
        riskBpsDelta: -12,
      },
      {
        id: 'opt-greve-delegar',
        label: 'Delegar Mediação ao Titular da Pasta',
        description:
          'Determina que o ministro responsável conduza a negociação setorial com autonomia técnica e baixo custo político ao Planalto.',
        politicalCost: 5,
        tone: 'delegacao',
        macroRecovery: { pib: 0.03, inflacao: -0.08 },
        indexRecovery: { aprovacao: 1, estabilidade: 2, confianca: 1 },
        riskBpsDelta: -6,
      },
    ],
  },
  {
    category: 'desastre',
    severity: 'critica',
    targetSeatId: 'seat-min-infra',
    titleTemplate: () => 'Enchente Severa e Colapso Elétrico na Bacia Sudeste-Sul',
    summaryTemplate: (holderName) =>
      `Chuvas extremas rompem subestações regionais e isolam malhas ferroviárias. O Ministério sob ${holderName} solicita coordenação federal de emergência e reconstrução.`,
    aiContextNote:
      'IA climática detectou impacto simultâneo na geração elétrica, produção industrial e demandas imediatas de defesa civil.',
    newsCategory: 'Sociedade',
    macroShock: { pib: -0.08, inflacao: 0.18, 'divida-publica': 0.25 },
    indexShock: { aprovacao: -2, estabilidade: -5, confianca: -3 },
    riskBpsShock: 16,
    initialImpacts: [
      { label: 'PIB', delta: '-R$ 0,08 tri', tone: 'negative' },
      { label: 'Estabilidade', delta: '-5%', tone: 'negative' },
      { label: 'Dívida Pública', delta: '+0,25 p.p.', tone: 'negative' },
      { label: 'Risco-País', delta: '+16 bps', tone: 'negative' },
    ],
    options: [
      {
        id: 'opt-desastre-credito',
        label: 'Pacote de Reconstrução & Defesa Civil (R$ 22 bi)',
        description:
          'Libera crédito extraordinário imediato para restabelecer energia, pontes e abrigo às famílias atingidas.',
        politicalCost: 10,
        budgetCostBillions: 22,
        tone: 'emergencial',
        macroRecovery: { pib: 0.06, inflacao: -0.1, 'divida-publica': 0.28 },
        indexRecovery: { aprovacao: 5, estabilidade: 4, confianca: 2 },
        riskBpsDelta: -10,
      },
      {
        id: 'opt-desastre-forca',
        label: 'Comando Unificado Planalto-Estados',
        description:
          'Instala sala de situação federativa com interconexão elétrica emergencial e racionamento inteligente.',
        politicalCost: 14,
        tone: 'intervencao',
        macroRecovery: { pib: 0.05, inflacao: -0.12 },
        indexRecovery: { aprovacao: 3, estabilidade: 5, confianca: 3 },
        riskBpsDelta: -14,
      },
      {
        id: 'opt-desastre-concessao',
        label: 'Parceria Emergencial com Concessionárias',
        description:
          'Compartilha custos de reconstrução com operadoras privadas mediante extensão contratual regulada.',
        politicalCost: 9,
        tone: 'negociacao',
        macroRecovery: { pib: 0.04, 'divida-publica': -0.1 },
        indexRecovery: { aprovacao: 1, estabilidade: 3, confianca: 4 },
        riskBpsDelta: -12,
      },
      {
        id: 'opt-desastre-delegar',
        label: 'Acionar Força-Tarefa Ministerial',
        description:
          'Direciona o titular de Infraestrutura para coordenar obras em campo com orçamento ordinário reprogramado.',
        politicalCost: 5,
        tone: 'delegacao',
        macroRecovery: { pib: 0.03, inflacao: -0.06 },
        indexRecovery: { aprovacao: 2, estabilidade: 2, confianca: 1 },
        riskBpsDelta: -7,
      },
    ],
  },
  {
    category: 'escandalo',
    severity: 'grave',
    targetSeatId: 'seat-min-justica',
    titleTemplate: (holderName) =>
      `Vazamento de Auditoria Aponta Desvios em Contratos Ligados à Pasta de ${holderName}`,
    summaryTemplate: (_holderName, state) =>
      `Relatório vazado à imprensa expõe sobrepreço em aditivos firmados no ${state.cycleLabel}. Oposição exige CPI no Congresso e a Corte Constitucional monitora pedidos de investigação.`,
    aiContextNote:
      'IA parlamentar detectou erosão imediata da confiança institucional e risco de abertura de frente investigativa no Legislativo.',
    newsCategory: 'Institucional',
    macroShock: { 'cotacao-moeda': 0.09, 'arrecadacao-publica': -0.02 },
    indexShock: { aprovacao: -5, estabilidade: -5, confianca: -4 },
    riskBpsShock: 18,
    initialImpacts: [
      { label: 'Aprovação Popular', delta: '-5%', tone: 'negative' },
      { label: 'Estabilidade', delta: '-5%', tone: 'negative' },
      { label: 'Câmbio', delta: '+R$ 0,09', tone: 'negative' },
      { label: 'Risco-País', delta: '+18 bps', tone: 'negative' },
    ],
    options: [
      {
        id: 'opt-escandalo-auditoria',
        label: 'Sindicância Independente & Afastamento Preventivo',
        description:
          'Suspende imediatamente os contratos sob suspeita, abre auditoria pública e reforça a transparência governamental.',
        politicalCost: 12,
        tone: 'intervencao',
        macroRecovery: { 'cotacao-moeda': -0.07, 'arrecadacao-publica': 0.02 },
        indexRecovery: { aprovacao: 4, estabilidade: 5, confianca: 4 },
        riskBpsDelta: -15,
      },
      {
        id: 'opt-escandalo-pacto',
        label: 'Pronunciamento & Pacto de Compliance com Congresso',
        description:
          'Envia projeto de controle interno ao Legislativo e faz pronunciamento em cadeia nacional para estancar desgaste.',
        politicalCost: 14,
        tone: 'negociacao',
        macroRecovery: { 'cotacao-moeda': -0.05 },
        indexRecovery: { aprovacao: 3, estabilidade: 4, confianca: 3 },
        riskBpsDelta: -11,
      },
      {
        id: 'opt-escandalo-contingencia',
        label: 'Bloqueio Orçamentário & Recuperação de Ativos',
        description:
          'Congela dotações vinculadas ao contrato e aciona Advocacia Pública para ressarcimento integral ao Tesouro.',
        politicalCost: 8,
        tone: 'emergencial',
        macroRecovery: { 'divida-publica': -0.15, 'arrecadacao-publica': 0.03 },
        indexRecovery: { aprovacao: 2, estabilidade: 3, confianca: 4 },
        riskBpsDelta: -12,
      },
      {
        id: 'opt-escandalo-delegar',
        label: 'Determinar Defesa Técnica pelo Titular',
        description:
          'Exige esclarecimentos formais do titular da pasta ao Congresso e à imprensa no prazo de 48 horas.',
        politicalCost: 4,
        tone: 'delegacao',
        macroRecovery: { 'cotacao-moeda': -0.03 },
        indexRecovery: { aprovacao: 1, estabilidade: 2, confianca: 1 },
        riskBpsDelta: -5,
      },
    ],
  },
  {
    category: 'crise-economica',
    severity: 'critica',
    targetSeatId: 'seat-min-fazenda',
    titleTemplate: () => 'Ataque Especulativo Cambial e Saída Súbita de Capitais Regionais',
    summaryTemplate: (holderName) =>
      `Incerteza externa dispara busca por dólar e pressiona os juros futuros. A equipe econômica liderada por ${holderName} coordena resposta de emergência com Banco Central e Tesouro.`,
    aiContextNote:
      'IA financeira detectou abertura de curva de juros e risco de repasse cambial imediato para inflação de bens importados.',
    newsCategory: 'Economia',
    macroShock: { 'cotacao-moeda': 0.16, inflacao: 0.25, 'divida-publica': 0.2 },
    indexShock: { aprovacao: -2, estabilidade: -3, confianca: -6 },
    riskBpsShock: 24,
    initialImpacts: [
      { label: 'Câmbio', delta: '+R$ 0,16', tone: 'negative' },
      { label: 'Inflação', delta: '+0,25 p.p.', tone: 'negative' },
      { label: 'Confiança Econômica', delta: '-6 p.p.', tone: 'negative' },
      { label: 'Risco-País', delta: '+24 bps', tone: 'negative' },
    ],
    options: [
      {
        id: 'opt-econ-ancora',
        label: 'Âncora Fiscal Coordenada Fazenda-BC',
        description:
          'Anuncia contingenciamento preventivo e atuação conjunta no câmbio futuro, derrubando prêmio de risco.',
        politicalCost: 14,
        tone: 'negociacao',
        macroRecovery: { 'cotacao-moeda': -0.13, inflacao: -0.18, 'divida-publica': -0.18 },
        indexRecovery: { aprovacao: 1, estabilidade: 3, confianca: 6 },
        riskBpsDelta: -20,
      },
      {
        id: 'opt-econ-swap',
        label: 'Linha de Liquidez & Leilão de Reservas (R$ 15 bi)',
        description:
          'Autoriza intervenção vigorosa de liquidez para estabilizar o real e proteger crédito produtivo interno.',
        politicalCost: 11,
        budgetCostBillions: 15,
        tone: 'emergencial',
        macroRecovery: { 'cotacao-moeda': -0.14, pib: 0.03, inflacao: -0.15 },
        indexRecovery: { aprovacao: 2, estabilidade: 3, confianca: 4 },
        riskBpsDelta: -16,
      },
      {
        id: 'opt-econ-tributario',
        label: 'Imposto Temporário sobre Fluxos Especulativos',
        description:
          'Taxa saídas financeiras de curtíssimo prazo por decreto executivo para conter fuga cambial imediata.',
        politicalCost: 13,
        tone: 'intervencao',
        macroRecovery: { 'cotacao-moeda': -0.11, 'arrecadacao-publica': 0.04 },
        indexRecovery: { aprovacao: 3, estabilidade: 2, confianca: 1 },
        riskBpsDelta: -10,
      },
      {
        id: 'opt-econ-delegar',
        label: 'Nota Técnica Conjunta Fazenda e Tesouro',
        description:
          'Confia ao titular econômico a condução gradual dos leilões sem alterar metas fiscais vigentes.',
        politicalCost: 6,
        tone: 'delegacao',
        macroRecovery: { 'cotacao-moeda': -0.07, inflacao: -0.08 },
        indexRecovery: { aprovacao: 1, estabilidade: 2, confianca: 3 },
        riskBpsDelta: -9,
      },
    ],
  },
];

export function recordCharacterHistoryEvent(
  profiles: CharacterProfile[],
  params: {
    profileId?: string;
    seatId?: string;
    fallbackName?: string;
    cycleLabel: string;
    type: CharacterHistoryEventType;
    title: string;
    summary: string;
    officeTitle: string;
    impactNote?: string;
    tone?: 'positive' | 'negative' | 'neutral';
    competenceDelta?: number;
    loyaltyDelta?: number;
    popularityDelta?: number;
    incrementDecisions?: boolean;
    incrementCrises?: boolean;
  }
): CharacterProfile[] {
  const targetIndex = profiles.findIndex(
    (p) =>
      (params.profileId && p.id === params.profileId) ||
      (params.seatId && p.currentSeatId === params.seatId && p.employmentStatus === 'ativo') ||
      (params.fallbackName && p.name.toLowerCase() === params.fallbackName.toLowerCase())
  );

  if (targetIndex === -1) {
    return profiles;
  }

  const eventId = `hist-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  return profiles.map((prof, idx) => {
    if (idx !== targetIndex) return prof;
    return {
      ...prof,
      competenceScore: clampScore(prof.competenceScore + (params.competenceDelta ?? 0)),
      loyaltyScore: clampScore(prof.loyaltyScore + (params.loyaltyDelta ?? 0)),
      popularityScore: clampScore(prof.popularityScore + (params.popularityDelta ?? 0)),
      decisionsCount: prof.decisionsCount + (params.incrementDecisions === false ? 0 : 1),
      crisesResolvedCount: prof.crisesResolvedCount + (params.incrementCrises ? 1 : 0),
      history: [
        {
          id: eventId,
          cycleLabel: params.cycleLabel,
          type: params.type,
          title: params.title,
          summary: params.summary,
          officeTitle: params.officeTitle || prof.currentOfficeTitle || 'República',
          impactNote: params.impactNote,
          tone: params.tone ?? 'neutral',
        },
        ...prof.history,
      ].slice(0, 40),
    };
  });
}

export function generateAiCrisisScenario(params: {
  state: PresidentialState;
  seats: InstitutionalSeat[];
  indices: GovernmentIndex[];
  indicators: MacroIndicator[];
  profiles: CharacterProfile[];
  requestedCategory?: CrisisCategory | 'auto';
  triggerLabel?: string;
}): {
  crisis: CrisisEvent;
  state: PresidentialState;
  indices: GovernmentIndex[];
  indicators: MacroIndicator[];
  profiles: CharacterProfile[];
  bulletins: NewsArticle[];
} {
  const activeCount = (params.state.activeCrises ?? []).length;
  const resolvedCount = (params.state.resolvedCrises ?? []).length;

  let chosenBlueprint: CrisisBlueprint;
  if (params.requestedCategory && params.requestedCategory !== 'auto') {
    chosenBlueprint =
      CRISIS_BLUEPRINTS.find((b) => b.category === params.requestedCategory) ?? CRISIS_BLUEPRINTS[0];
  } else {
    const existingCategories = new Set((params.state.activeCrises ?? []).map((c) => c.category));
    const unseen = CRISIS_BLUEPRINTS.filter((b) => !existingCategories.has(b.category));
    const pool = unseen.length > 0 ? unseen : CRISIS_BLUEPRINTS;
    chosenBlueprint = pool[(activeCount + resolvedCount) % pool.length];
  }

  const targetSeat =
    params.seats.find((s) => s.id === chosenBlueprint.targetSeatId) ??
    params.seats.find((s) => s.id === 'seat-min-fazenda') ??
    params.seats[0];

  const stamp = Date.now();
  const seq = activeCount + resolvedCount + 1;
  const crisisCode = `CR-${String(seq).padStart(2, '0')}`;
  const title = chosenBlueprint.titleTemplate(targetSeat.holderName, targetSeat.officeTitle);
  const summary = chosenBlueprint.summaryTemplate(targetSeat.holderName, params.state);

  const crisis: CrisisEvent = {
    id: `crisis-${stamp}-${seq}`,
    code: crisisCode,
    title,
    category: chosenBlueprint.category,
    severity: chosenBlueprint.severity,
    summary,
    aiContextNote: chosenBlueprint.aiContextNote,
    affectedSeatId: targetSeat.id,
    affectedOfficeTitle: targetSeat.officeTitle,
    affectedHolderName: targetSeat.holderName,
    createdAtLabel: `${params.state.cycleLabel} · ${params.triggerLabel ?? 'Alerta IA'}`,
    status: 'ativa',
    initialImpacts: chosenBlueprint.initialImpacts,
    options: chosenBlueprint.options,
  };

  const nextIndicators = applyMacroDeltasBatch(
    params.indicators,
    chosenBlueprint.macroShock,
    makePeriodTag(params.state.cycleLabel),
    `Crise ${crisisCode}: ${title}`,
    summary
  );

  const nextIndices = applyIndexDeltas(
    params.indices,
    chosenBlueprint.indexShock,
    `crise ${crisisCode}`
  );

  const fin = getResolvedFinancialState(params.state);
  const nextFin = {
    ...fin,
    countryRiskBps: Math.max(110, Math.min(600, fin.countryRiskBps + chosenBlueprint.riskBpsShock)),
  };

  const nextState: PresidentialState = {
    ...params.state,
    financialSystem: nextFin,
    activeCrises: [crisis, ...(params.state.activeCrises ?? [])].slice(0, 8),
  };

  const nextProfiles = recordCharacterHistoryEvent(params.profiles, {
    profileId: targetSeat.activeProfileId,
    seatId: targetSeat.id,
    fallbackName: targetSeat.holderName,
    cycleLabel: params.state.cycleLabel,
    type: 'crise',
    title: `Eclosão de crise (${crisisCode}): ${title}`,
    summary: `Pasta atingida por instabilidade (${getCrisisSeverityLabel(chosenBlueprint.severity)}). ${chosenBlueprint.aiContextNote}`,
    officeTitle: targetSeat.officeTitle,
    impactNote: `Risco-País +${chosenBlueprint.riskBpsShock} bps`,
    tone: 'negative',
    popularityDelta: -2,
    incrementDecisions: false,
  });

  const breakingNews: NewsArticle = attachNewsImage({
    id: `news-crisis-${stamp}-${seq}`,
    title: `ALERTA DE CRISE (${crisisCode}): ${title}`,
    category: chosenBlueprint.newsCategory,
    publishedLabel: `${params.state.cycleLabel} · Plantão Urgente`,
    sourceDesk: 'Central de Crises & Imprensa Nacional',
    origin: 'ia',
    actorLabel: `${targetSeat.holderName} · ${targetSeat.officeTitle}`,
    affectedSystems: ['Presidência', targetSeat.officeTitle, 'Economia', 'Índices do Governo'],
    impacts: chosenBlueprint.initialImpacts,
    summary,
    body: `${summary} ${chosenBlueprint.aiContextNote} A Presidência da República foi notificada no módulo Gerenciamento de Crises para decisão imediata.`,
  });

  const aiReactionNews: NewsArticle = attachNewsImage({
    id: `news-crisis-react-${stamp}-${seq}`,
    title: `Mercado e Congresso cobram resposta do Planalto após crise ${crisisCode}`,
    category: 'Economia',
    publishedLabel: `${params.state.cycleLabel} · Reação em Cadeia`,
    sourceDesk: 'Observatório de Risco & Poderes',
    origin: 'ia',
    actorLabel: 'Análise Sistêmica IA',
    affectedSystems: ['Sistema Financeiro', 'Congresso Nacional', 'Presidência'],
    impacts: [
      {
        label: 'Risco Soberano',
        delta: `+${chosenBlueprint.riskBpsShock} bps`,
        tone: 'negative',
      },
      {
        label: 'Severidade',
        delta: getCrisisSeverityLabel(chosenBlueprint.severity),
        tone: 'negative',
      },
    ],
    summary: `Agentes econômicos e lideranças parlamentares monitoram qual estratégia o presidente adotará para conter "${title}".`,
    body: `Com o choque inicial em ${targetSeat.officeTitle}, a volatilidade elevou o risco-país para ${nextFin.countryRiskBps} bps. O desfecho depende da resposta presidencial no painel de crises.`,
  });

  return {
    crisis,
    state: nextState,
    indices: nextIndices,
    indicators: nextIndicators,
    profiles: nextProfiles,
    bulletins: [aiReactionNews, breakingNews],
  };
}

export function resolveCrisisScenario(params: {
  state: PresidentialState;
  seats: InstitutionalSeat[];
  indices: GovernmentIndex[];
  indicators: MacroIndicator[];
  profiles: CharacterProfile[];
  crisisId: string;
  optionId: string;
  presidentName: string;
}): {
  ok: boolean;
  error?: string;
  state: PresidentialState;
  indices: GovernmentIndex[];
  indicators: MacroIndicator[];
  profiles: CharacterProfile[];
  bulletins: NewsArticle[];
  message?: string;
} {
  const activeCrises = params.state.activeCrises ?? [];
  const crisis = activeCrises.find((c) => c.id === params.crisisId);
  if (!crisis) {
    return {
      ok: false,
      error: 'Crise não encontrada ou já resolvida.',
      state: params.state,
      indices: params.indices,
      indicators: params.indicators,
      profiles: params.profiles,
      bulletins: [],
    };
  }

  const option = crisis.options.find((o) => o.id === params.optionId);
  if (!option) {
    return {
      ok: false,
      error: 'Estratégia de resposta inválida.',
      state: params.state,
      indices: params.indices,
      indicators: params.indicators,
      profiles: params.profiles,
      bulletins: [],
    };
  }

  if (params.state.politicalCapital < option.politicalCost) {
    return {
      ok: false,
      error: `Capital político insuficiente (necessário ${option.politicalCost}, disponível ${params.state.politicalCapital}).`,
      state: params.state,
      indices: params.indices,
      indicators: params.indicators,
      profiles: params.profiles,
      bulletins: [],
    };
  }

  const presidentSeat = params.seats.find((s) => s.id === 'seat-presidencia');
  const affectedSeat = params.seats.find((s) => s.id === crisis.affectedSeatId);

  const nextIndicators = applyMacroDeltasBatch(
    params.indicators,
    option.macroRecovery,
    makePeriodTag(params.state.cycleLabel),
    `Resposta ${crisis.code}: ${option.label}`,
    option.description
  );

  const nextIndices = applyIndexDeltas(
    params.indices,
    option.indexRecovery,
    `solução ${crisis.code}`
  );

  const fin = getResolvedFinancialState(params.state);
  const nextExpenditure =
    fin.publicExpenditureBillions + (option.budgetCostBillions ?? 0);
  const nextRiskBps = Math.max(110, Math.min(600, fin.countryRiskBps + option.riskBpsDelta));

  const resolutionImpacts: NewsImpactTag[] = [
    {
      label: 'Estabilidade',
      delta: `${option.indexRecovery.estabilidade >= 0 ? '+' : ''}${option.indexRecovery.estabilidade}%`,
      tone: option.indexRecovery.estabilidade >= 0 ? 'positive' : 'negative',
    },
    {
      label: 'Aprovação',
      delta: `${option.indexRecovery.aprovacao >= 0 ? '+' : ''}${option.indexRecovery.aprovacao}%`,
      tone: option.indexRecovery.aprovacao >= 0 ? 'positive' : 'negative',
    },
    {
      label: 'Risco-País',
      delta: `${option.riskBpsDelta} bps`,
      tone: option.riskBpsDelta <= 0 ? 'positive' : 'negative',
    },
  ];
  if (option.budgetCostBillions) {
    resolutionImpacts.push({
      label: 'Crédito Extra',
      delta: `R$ ${option.budgetCostBillions} bi`,
      tone: 'neutral',
    });
  }

  const resolvedCrisis: CrisisEvent = {
    ...crisis,
    status: 'resolvida',
    chosenOptionLabel: option.label,
    resolutionSummary: option.description,
    resolutionImpacts,
    resolvedByName: params.presidentName,
    resolvedAtLabel: params.state.cycleLabel,
  };

  const nextState: PresidentialState = {
    ...params.state,
    politicalCapital: params.state.politicalCapital - option.politicalCost,
    activeCrises: activeCrises.filter((c) => c.id !== crisis.id),
    resolvedCrises: [resolvedCrisis, ...(params.state.resolvedCrises ?? [])].slice(0, 20),
    financialSystem: {
      ...fin,
      publicExpenditureBillions: nextExpenditure,
      countryRiskBps: nextRiskBps,
      operations: option.budgetCostBillions
        ? [
            {
              id: `op-crisis-${Date.now()}`,
              type: 'credito-fomento' as const,
              institution: 'Presidência' as const,
              title: `Crédito Emergencial (${crisis.code}) — ${option.label}`,
              summary: option.description,
              actorLabel: params.presidentName,
              createdAtLabel: params.state.cycleLabel,
              impacts: resolutionImpacts,
            },
            ...fin.operations,
          ].slice(0, 20)
        : fin.operations,
    },
  };

  // Update President profile AND affected official profile
  let nextProfiles = recordCharacterHistoryEvent(params.profiles, {
    profileId: presidentSeat?.activeProfileId ?? 'prof-player-host',
    seatId: 'seat-presidencia',
    fallbackName: params.presidentName,
    cycleLabel: params.state.cycleLabel,
    type: 'crise',
    title: `Contenção da crise ${crisis.code}: ${option.label}`,
    summary: `Decidiu "${option.label}" diante de "${crisis.title}". ${option.description}`,
    officeTitle: 'Presidência da República',
    impactNote: `Estabilidade +${option.indexRecovery.estabilidade}% · Risco ${option.riskBpsDelta} bps`,
    tone: 'positive',
    competenceDelta: 2,
    popularityDelta: option.indexRecovery.aprovacao >= 2 ? 2 : option.indexRecovery.aprovacao < 0 ? -1 : 1,
    incrementDecisions: true,
    incrementCrises: true,
  });

  if (affectedSeat && affectedSeat.id !== 'seat-presidencia') {
    nextProfiles = recordCharacterHistoryEvent(nextProfiles, {
      profileId: affectedSeat.activeProfileId,
      seatId: affectedSeat.id,
      fallbackName: affectedSeat.holderName,
      cycleLabel: params.state.cycleLabel,
      type: 'crise',
      title: `Execução de resposta (${crisis.code}): ${option.label}`,
      summary: `Coordenou a saída para "${crisis.title}" sob diretriz de ${params.presidentName}.`,
      officeTitle: affectedSeat.officeTitle,
      impactNote: option.tone === 'delegacao' ? 'Autonomia destacada' : 'Pasta estabilizada',
      tone: 'positive',
      competenceDelta: option.tone === 'delegacao' ? 2 : 1,
      loyaltyDelta: option.tone === 'delegacao' ? 2 : 1,
      incrementDecisions: true,
      incrementCrises: true,
    });
  }

  const stamp = Date.now();
  const presidentNews: NewsArticle = attachNewsImage({
    id: `news-crisis-res-${stamp}`,
    title: `${params.presidentName} aciona "${option.label}" e contém crise ${crisis.code}`,
    category: 'Institucional',
    publishedLabel: `${params.state.cycleLabel} · Resposta do Planalto`,
    sourceDesk: 'Agência Oficial do Executivo',
    origin: 'presidencia',
    actorLabel: `${params.presidentName} · Presidência`,
    affectedSystems: ['Presidência', crisis.affectedOfficeTitle, 'Economia', 'Índices do Governo'],
    impacts: resolutionImpacts,
    summary: `Com custo de ${option.politicalCost} cap., a Presidência aplicou "${option.label}" para debelar "${crisis.title}".`,
    body: `${option.description} O risco-país recuou para ${nextRiskBps} bps e os indicadores nacionais começaram a absorver a normalização.`,
  });

  const aiFollowup: NewsArticle = attachNewsImage({
    id: `news-crisis-ai-${stamp}`,
    title: `Instituições avaliam impacto de "${option.label}" na crise ${crisis.code}`,
    category: 'Economia',
    publishedLabel: `${params.state.cycleLabel} · Repercussão IA`,
    sourceDesk: 'Monitor Econômico e Político',
    origin: 'ia',
    actorLabel: `${affectedSeat?.holderName ?? crisis.affectedHolderName} · Reação IA`,
    affectedSystems: ['Sistema Financeiro', 'Banco Central', 'Notícias'],
    impacts: [
      { label: 'Risco-País', delta: `${nextRiskBps} bps`, tone: option.riskBpsDelta <= 0 ? 'positive' : 'neutral' },
      { label: 'Crise', delta: 'Contida', tone: 'positive' },
    ],
    summary: `Analistas de IA projetam estabilização progressiva em ${crisis.affectedOfficeTitle} após a resposta presidencial.`,
    body: `A condução escolhida pelo Executivo reequilibrou as expectativas imediatas do setor atingido e registrou evolução permanente nos perfis das autoridades envolvidas.`,
  });

  return {
    ok: true,
    state: nextState,
    indices: nextIndices,
    indicators: nextIndicators,
    profiles: nextProfiles,
    bulletins: [aiFollowup, presidentNews],
    message: `Crise ${crisis.code} contida via "${option.label}". Indicadores, notícias e perfis atualizados.`,
  };
}

export function hireCharacterToSeat(params: {
  seats: InstitutionalSeat[];
  profiles: CharacterProfile[];
  indices: GovernmentIndex[];
  candidateProfileId: string;
  targetSeatId: string;
  cycleLabel: string;
  appointedBy: string;
}): {
  ok: boolean;
  error?: string;
  seats: InstitutionalSeat[];
  profiles: CharacterProfile[];
  indices: GovernmentIndex[];
  bulletins: NewsArticle[];
} {
  if (params.targetSeatId === 'seat-presidencia') {
    return {
      ok: false,
      error: 'A Presidência da República pertence ao jogador comandante da sessão.',
      seats: params.seats,
      profiles: params.profiles,
      indices: params.indices,
      bulletins: [],
    };
  }

  const targetSeat = params.seats.find((s) => s.id === params.targetSeatId);
  const candidate = params.profiles.find((p) => p.id === params.candidateProfileId);
  if (!targetSeat || !candidate) {
    return {
      ok: false,
      error: 'Cargo ou perfil de personagem não encontrado.',
      seats: params.seats,
      profiles: params.profiles,
      indices: params.indices,
      bulletins: [],
    };
  }

  if (candidate.currentSeatId === targetSeat.id && candidate.employmentStatus === 'ativo') {
    return {
      ok: false,
      error: `${candidate.name} já ocupa este cargo.`,
      seats: params.seats,
      profiles: params.profiles,
      indices: params.indices,
      bulletins: [],
    };
  }

  const outgoingProfileId = targetSeat.activeProfileId;
  const previousSeatIdOfCandidate = candidate.currentSeatId;
  const stamp = Date.now();

  let nextProfiles = params.profiles.map((prof) => {
    // Outgoing holder of targetSeat becomes available (exonerado/substituído)
    if (
      prof.id !== candidate.id &&
      (prof.id === outgoingProfileId ||
        (prof.currentSeatId === targetSeat.id && prof.employmentStatus === 'ativo'))
    ) {
      return {
        ...prof,
        employmentStatus: 'demitido' as const,
        currentSeatId: undefined,
        currentOfficeTitle: undefined,
        loyaltyScore: clampScore(prof.loyaltyScore - 5),
        history: [
          {
            id: `hist-exit-${stamp}-${prof.id}`,
            cycleLabel: params.cycleLabel,
            type: 'demissao' as const,
            title: `Exonerado de ${targetSeat.officeTitle}`,
            summary: `Substituído por ${candidate.name} mediante decisão de ${params.appointedBy}.`,
            officeTitle: targetSeat.officeTitle,
            impactNote: 'Passou à reserva / disponível',
            tone: 'negative' as const,
          },
          ...prof.history,
        ].slice(0, 40),
      };
    }

    // Incoming hired character
    if (prof.id === candidate.id) {
      return {
        ...prof,
        employmentStatus: 'ativo' as const,
        currentSeatId: targetSeat.id,
        currentOfficeTitle: targetSeat.officeTitle,
        loyaltyScore: clampScore(prof.loyaltyScore + 4),
        decisionsCount: prof.decisionsCount + 1,
        history: [
          {
            id: `hist-hire-${stamp}-${prof.id}`,
            cycleLabel: params.cycleLabel,
            type: 'nomeacao' as const,
            title: `Contratado para ${targetSeat.officeTitle}`,
            summary: `Nomeado por ${params.appointedBy} com base em seu perfil (${prof.specialty}).`,
            officeTitle: targetSeat.officeTitle,
            impactNote: `Competência ${prof.competenceScore}/100`,
            tone: 'positive' as const,
          },
          ...prof.history,
        ].slice(0, 40),
      };
    }

    return prof;
  });

  // Update seats (vacate old seat of candidate if they transferred from another seat, fill targetSeat)
  const nextSeats = params.seats.map((seat) => {
    if (seat.id === targetSeat.id) {
      return {
        ...seat,
        controllerType: candidate.isAi ? ('ai' as const) : ('human' as const),
        holderName: candidate.name,
        activeProfileId: candidate.id,
        aiDefaultName: candidate.isAi ? candidate.name : seat.aiDefaultName,
        aiProfileTitle: candidate.isAi ? candidate.ideologyOrStyle : seat.aiProfileTitle,
        aiPriority: candidate.isAi ? candidate.specialty : seat.aiPriority,
        inviteCode: undefined,
        invitedBy: params.appointedBy,
        updatedAtLabel: `Contratado em ${params.cycleLabel}`,
      };
    }
    if (previousSeatIdOfCandidate && seat.id === previousSeatIdOfCandidate) {
      return {
        ...seat,
        controllerType: 'ai' as const,
        holderName: seat.aiDefaultName,
        activeProfileId: undefined,
        updatedAtLabel: 'Interinidade após transferência',
      };
    }
    return seat;
  });

  const competenceBonus = candidate.competenceScore >= 86 ? 2 : 1;
  const nextIndices = applyIndexDeltas(
    params.indices,
    {
      aprovacao: candidate.popularityScore >= 72 ? 1 : 0,
      estabilidade: 1,
      confianca: competenceBonus,
    },
    'nomeação'
  );

  nextProfiles = recordCharacterHistoryEvent(nextProfiles, {
    seatId: 'seat-presidencia',
    fallbackName: params.appointedBy,
    cycleLabel: params.cycleLabel,
    type: 'nomeacao',
    title: `Nomeou ${candidate.name} para ${targetSeat.officeTitle}`,
    summary: `Substituiu ${targetSeat.holderName} considerando o perfil "${candidate.specialty}".`,
    officeTitle: 'Presidência da República',
    impactNote: `Confiança +${competenceBonus} p.p.`,
    tone: 'positive',
  });

  const hireBulletin = attachNewsImage({
    id: `news-hire-${stamp}`,
    title: `${candidate.name} é contratado para chefiar ${targetSeat.officeTitle}`,
    category: targetSeat.scope === 'pais' ? 'Diplomacia' : 'Institucional',
    publishedLabel: `${params.cycleLabel} · Nomeação por Perfil`,
    sourceDesk: 'Diário Oficial & Gestão de Quadros',
    origin: 'presidencia',
    actorLabel: `${params.appointedBy} · Contratação`,
    affectedSystems: [targetSeat.officeTitle, 'Perfil do Jogador', 'Jogadores e Cargos'],
    impacts: [
      { label: 'Confiança', delta: `+${competenceBonus} p.p.`, tone: 'positive' },
      { label: 'Competência', delta: `${candidate.competenceScore}/100`, tone: 'positive' },
    ],
    summary: `Com histórico em "${candidate.specialty}", ${candidate.name} assume o lugar de ${targetSeat.holderName}.`,
    body: `A contratação evolutiva de ${candidate.name} reforça ${targetSeat.officeTitle} com estilo "${candidate.ideologyOrStyle}". O histórico do ex-titular permanece preservado nos arquivos da República.`,
  });

  return {
    ok: true,
    seats: nextSeats,
    profiles: nextProfiles,
    indices: nextIndices,
    bulletins: [hireBulletin],
  };
}

export function fireSeatHolder(params: {
  seats: InstitutionalSeat[];
  profiles: CharacterProfile[];
  indices: GovernmentIndex[];
  seatId: string;
  cycleLabel: string;
  dismissedBy: string;
  reason?: string;
}): {
  ok: boolean;
  error?: string;
  seats: InstitutionalSeat[];
  profiles: CharacterProfile[];
  indices: GovernmentIndex[];
  bulletins: NewsArticle[];
} {
  if (params.seatId === 'seat-presidencia') {
    return {
      ok: false,
      error: 'O titular da Presidência da República não pode ser exonerado pelo próprio gabinete.',
      seats: params.seats,
      profiles: params.profiles,
      indices: params.indices,
      bulletins: [],
    };
  }

  const targetSeat = params.seats.find((s) => s.id === params.seatId);
  if (!targetSeat) {
    return {
      ok: false,
      error: 'Cargo não encontrado.',
      seats: params.seats,
      profiles: params.profiles,
      indices: params.indices,
      bulletins: [],
    };
  }

  const stamp = Date.now();
  const reasonText =
    params.reason?.trim() || 'Reorganização ministerial e revisão de desempenho.';

  // Find a replacement available AI candidate or fall back to interim council AI
  const replacementCandidate = params.profiles.find(
    (p) =>
      p.isAi &&
      p.employmentStatus === 'disponivel' &&
      p.id !== targetSeat.activeProfileId &&
      p.preferredScopes.includes(targetSeat.scope)
  );

  let nextProfiles = params.profiles.map((prof) => {
    if (
      prof.id === targetSeat.activeProfileId ||
      (prof.currentSeatId === targetSeat.id && prof.employmentStatus === 'ativo')
    ) {
      return {
        ...prof,
        employmentStatus: 'demitido' as const,
        currentSeatId: undefined,
        currentOfficeTitle: undefined,
        loyaltyScore: clampScore(prof.loyaltyScore - 10),
        popularityScore: clampScore(prof.popularityScore - 3),
        history: [
          {
            id: `hist-fired-${stamp}-${prof.id}`,
            cycleLabel: params.cycleLabel,
            type: 'demissao' as const,
            title: `Demitido de ${targetSeat.officeTitle}`,
            summary: `Exonerado por ${params.dismissedBy}. Motivo: ${reasonText}`,
            officeTitle: targetSeat.officeTitle,
            impactNote: 'Demissão registrada no histórico',
            tone: 'negative' as const,
          },
          ...prof.history,
        ].slice(0, 40),
      };
    }

    if (replacementCandidate && prof.id === replacementCandidate.id) {
      return {
        ...prof,
        employmentStatus: 'ativo' as const,
        currentSeatId: targetSeat.id,
        currentOfficeTitle: targetSeat.officeTitle,
        history: [
          {
            id: `hist-interim-${stamp}-${prof.id}`,
            cycleLabel: params.cycleLabel,
            type: 'nomeacao' as const,
            title: `Assumiu interinamente ${targetSeat.officeTitle}`,
            summary: `Designado após exoneração de ${targetSeat.holderName}.`,
            officeTitle: targetSeat.officeTitle,
            impactNote: 'Posse após vacância',
            tone: 'neutral' as const,
          },
          ...prof.history,
        ].slice(0, 40),
      };
    }
    return prof;
  });

  const nextHolderName = replacementCandidate
    ? replacementCandidate.name
    : `Gestão Interina IA — ${targetSeat.officeTitle.split(' ')[0]}`;

  const nextSeats = params.seats.map((seat) => {
    if (seat.id !== targetSeat.id) return seat;
    return {
      ...seat,
      controllerType: 'ai' as const,
      holderName: nextHolderName,
      holderHandle: undefined,
      activeProfileId: replacementCandidate?.id,
      aiDefaultName: nextHolderName,
      aiProfileTitle: replacementCandidate?.ideologyOrStyle ?? 'Interinidade Técnica (IA)',
      aiPriority: replacementCandidate?.specialty ?? seat.aiPriority,
      inviteCode: undefined,
      updatedAtLabel: `Substituído após demissão (${params.cycleLabel})`,
    };
  });

  const nextIndices = applyIndexDeltas(
    params.indices,
    { aprovacao: 0, estabilidade: -2, confianca: -1 },
    'exoneração'
  );

  nextProfiles = recordCharacterHistoryEvent(nextProfiles, {
    seatId: 'seat-presidencia',
    fallbackName: params.dismissedBy,
    cycleLabel: params.cycleLabel,
    type: 'demissao',
    title: `Demitiu ${targetSeat.holderName} de ${targetSeat.officeTitle}`,
    summary: `Motivo: ${reasonText}. ${nextHolderName} assumiu o posto.`,
    officeTitle: 'Presidência da República',
    impactNote: 'Estabilidade -2% · Troca de comando',
    tone: 'neutral',
  });

  const bulletin = attachNewsImage({
    id: `news-fire-${stamp}`,
    title: `${params.dismissedBy} demite ${targetSeat.holderName} de ${targetSeat.officeTitle}`,
    category: targetSeat.scope === 'pais' ? 'Diplomacia' : 'Institucional',
    publishedLabel: `${params.cycleLabel} · Diário de Exonerações`,
    sourceDesk: 'Agência Institucional Sul-Americana',
    origin: 'presidencia',
    actorLabel: `${params.dismissedBy} · Exoneração`,
    affectedSystems: [targetSeat.officeTitle, 'Jogadores e Cargos', 'Perfil do Jogador'],
    impacts: [
      { label: 'Estabilidade', delta: '-2%', tone: 'negative' },
      { label: 'Novo Titular', delta: nextHolderName, tone: 'neutral' },
    ],
    summary: `Após a demissão de ${targetSeat.holderName} (${reasonText}), ${nextHolderName} assume o comando da pasta.`,
    body: `Todo o histórico de decisões e crises de ${targetSeat.holderName} permanece arquivado em seu perfil evolutivo, podendo ser recontratado futuramente pela Presidência.`,
  });

  return {
    ok: true,
    seats: nextSeats,
    profiles: nextProfiles,
    indices: nextIndices,
    bulletins: [bulletin],
  };
}

export function upsertHumanPlayerProfileOnAppointment(params: {
  profiles: CharacterProfile[];
  seats: InstitutionalSeat[];
  seatId: string;
  playerName: string;
  playerHandle?: string;
  cycleLabel: string;
  appointedBy: string;
}): {
  profiles: CharacterProfile[];
  seats: InstitutionalSeat[];
} {
  const seat = params.seats.find((s) => s.id === params.seatId);
  if (!seat) {
    return { profiles: params.profiles, seats: params.seats };
  }

  const stamp = Date.now();
  const existingHuman = params.profiles.find(
    (p) => !p.isAi && p.name.toLowerCase() === params.playerName.trim().toLowerCase()
  );
  const profileId = existingHuman?.id ?? `prof-human-${stamp}`;

  // Mark previous active profile on this seat as demitido/disponivel if different
  let nextProfiles = params.profiles.map((prof) => {
    if (
      prof.id !== profileId &&
      (prof.id === seat.activeProfileId ||
        (prof.currentSeatId === seat.id && prof.employmentStatus === 'ativo'))
    ) {
      return {
        ...prof,
        employmentStatus: 'disponivel' as const,
        currentSeatId: undefined,
        currentOfficeTitle: undefined,
        history: [
          {
            id: `hist-handoff-${stamp}-${prof.id}`,
            cycleLabel: params.cycleLabel,
            type: 'nomeacao' as const,
            title: `Transmitiu ${seat.officeTitle} a jogador real`,
            summary: `${params.playerName} assumiu o posto anteriormente conduzido por ${prof.name}.`,
            officeTitle: seat.officeTitle,
            impactNote: 'Retornou ao banco de talentos',
            tone: 'neutral' as const,
          },
          ...prof.history,
        ].slice(0, 40),
      };
    }
    return prof;
  });

  if (existingHuman) {
    nextProfiles = nextProfiles.map((prof) =>
      prof.id === existingHuman.id
        ? {
            ...prof,
            employmentStatus: 'ativo' as const,
            currentSeatId: seat.id,
            currentOfficeTitle: seat.officeTitle,
            decisionsCount: prof.decisionsCount + 1,
            history: [
              {
                id: `hist-reappoint-${stamp}`,
                cycleLabel: params.cycleLabel,
                type: 'nomeacao' as const,
                title: `Empossado em ${seat.officeTitle}`,
                summary: `Jogador real nomeado por ${params.appointedBy} (${params.playerHandle ?? 'sessão ativa'}).`,
                officeTitle: seat.officeTitle,
                impactNote: 'Controle humano ativo',
                tone: 'positive' as const,
              },
              ...prof.history,
            ].slice(0, 40),
          }
        : prof
    );
  } else {
    const newProfile: CharacterProfile = {
      id: profileId,
      name: params.playerName.trim(),
      isAi: false,
      specialty: `Jogador Real · ${seat.officeTitle}`,
      ideologyOrStyle: 'Decisão Direta de Jogador Convidado',
      bio: `Jogador convidado para liderar ${seat.officeTitle} (${seat.institutionLabel}) em cooperação ou disputa institucional.`,
      loyaltyScore: 85,
      competenceScore: 82,
      popularityScore: 70,
      decisionsCount: 1,
      crisesResolvedCount: 0,
      employmentStatus: 'ativo',
      currentSeatId: seat.id,
      currentOfficeTitle: seat.officeTitle,
      preferredScopes: [seat.scope],
      history: [
        {
          id: `hist-join-${stamp}`,
          cycleLabel: params.cycleLabel,
          type: 'nomeacao',
          title: `Posse como Jogador Real em ${seat.officeTitle}`,
          summary: `Convidado por ${params.appointedBy} para substituir a gestão interina por IA.`,
          officeTitle: seat.officeTitle,
          impactNote: 'Jogador vivo ativo',
          tone: 'positive',
        },
      ],
    };
    nextProfiles = [newProfile, ...nextProfiles];
  }

  const nextSeats = params.seats.map((s) =>
    s.id === seat.id ? { ...s, activeProfileId: profileId } : s
  );

  return { profiles: nextProfiles, seats: nextSeats };
}
