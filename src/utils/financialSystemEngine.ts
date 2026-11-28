import type {
  CongressionalBillItem,
  FinancialOperationRecord,
  FinancialSystemState,
  GovernmentIndex,
  InstitutionalSeat,
  JudicialCaseItem,
  LegislativeBloc,
  MacroIndicator,
  NewsArticle,
  NewsImpactTag,
  PresidentialState,
} from '../types/simulation';
import { attachNewsImage } from './newsImageHelper';
import {
  applyCongressSeatShift,
  applyIndexDeltas,
  applyMacroDeltasBatch,
  getLegislativeQuorumSummary,
} from './presidentialEngine';

export const INITIAL_FINANCIAL_SYSTEM_STATE: FinancialSystemState = {
  selicRatePercent: 10.5,
  compulsoryReservePercent: 21,
  internationalReservesBillionsUsd: 355,
  countryRiskBps: 185,
  publicExpenditureBillions: 2485,
  creditExpansionIndex: 62,
  monetaryBaseBillions: 480,
  sovereignBondsIssuedBillions: 0,
  lastCopomDecisionLabel: 'Taxa Selic mantida em 10,50% a.a.',
  operations: [],
};

export const INITIAL_CONGRESSIONAL_BILLS: CongressionalBillItem[] = [
  {
    id: 'bill-01',
    code: 'PL 01/Ano 1',
    title: 'Lei Orgânica de Responsabilidade Fiscal',
    origin: 'Comissão de Finanças',
    stage: 'Em pauta',
  },
  {
    id: 'bill-02',
    code: 'PL 04/Ano 1',
    title: 'Marco de Concessões Portuárias e Ferroviárias',
    origin: 'Plenário Federal',
    stage: 'Em pauta',
  },
  {
    id: 'bill-03',
    code: 'PEC 02/Ano 1',
    title: 'Autonomia Operacional e Mandato do Banco Central',
    origin: 'Comissão Constitucional',
    stage: 'Em pauta',
  },
];

export const INITIAL_JUDICIAL_CASES: JudicialCaseItem[] = [
  {
    id: 'case-01',
    code: 'ADI-001',
    topic: 'Estatuto de Transição Federativa e Repasses aos Estados',
    status: 'Em relatoria',
    summary: 'Avalia limites constitucionais de retenção e repasse de receitas tributárias federais.',
  },
  {
    id: 'case-02',
    code: 'ADC-002',
    topic: 'Segurança Jurídica de Concessões Portuárias e Ferroviárias',
    status: 'Em pauta',
    summary: 'Confirma estabilidade regulatória de contratos de infraestrutura de longo prazo.',
  },
];

function clampNumber(val: number, min: number, max: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round(Math.max(min, Math.min(max, val)) * factor) / factor;
}

function formatBrSigned(value: number, decimals: number, suffix = ''): string {
  const sign = value > 0 ? '+' : value < 0 ? '-' : '';
  const absFormatted = Math.abs(value).toLocaleString('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${sign}${absFormatted}${suffix}`;
}

export function getResolvedFinancialState(state: PresidentialState): FinancialSystemState {
  return state.financialSystem ?? INITIAL_FINANCIAL_SYSTEM_STATE;
}

export type CentralBankAction =
  | { type: 'selic-ajuste'; deltaBps: -50 | -25 | 25 | 50 }
  | { type: 'leilao-cambial'; direction: 'vender-dolares' | 'comprar-reservas'; amountBillionsUsd: 5 | 10 }
  | { type: 'compulsorio'; deltaPercent: -2 | 2 }
  | { type: 'emissao-monetaria'; amountBillions: 25 | 50 | 100 };

export function executeCentralBankOperation(params: {
  state: PresidentialState;
  seats: InstitutionalSeat[];
  indices: GovernmentIndex[];
  indicators: MacroIndicator[];
  action: CentralBankAction;
  actorName?: string;
}): {
  ok: boolean;
  error?: string;
  state: PresidentialState;
  indices: GovernmentIndex[];
  indicators: MacroIndicator[];
  bulletins: NewsArticle[];
  message: string;
} {
  const { state, seats, indices, indicators, action } = params;
  const fin = getResolvedFinancialState(state);
  const bcSeat = seats.find((s) => s.id === 'seat-bc');
  const actorLabel = params.actorName ?? bcSeat?.holderName ?? 'Banco Central (IA)';
  const stamp = Date.now();
  const seq = fin.operations.length + 1;

  let nextFin = { ...fin };
  const macroDeltas: Partial<Record<MacroIndicator['id'], number>> = {};
  let aprovacao = 0;
  let estabilidade = 0;
  let confianca = 0;
  let opTitle = '';
  let opSummary = '';
  let impacts: NewsImpactTag[] = [];
  let message = '';

  if (action.type === 'selic-ajuste') {
    const deltaRate = action.deltaBps / 100;
    const nextSelic = clampNumber(fin.selicRatePercent + deltaRate, 2.0, 25.0, 2);
    const actualDelta = clampNumber(nextSelic - fin.selicRatePercent, -5, 5, 2);
    if (actualDelta === 0) {
      return {
        ok: false,
        error: 'A taxa Selic já atingiu o limite operacional permitido.',
        state,
        indices,
        indicators,
        bulletins: [],
        message: '',
      };
    }

    const isHike = actualDelta > 0;
    const mag = Math.abs(actualDelta) / 0.25;
    macroDeltas['taxa-juros'] = actualDelta;
    macroDeltas.inflacao = clampNumber((isHike ? -0.11 : 0.13) * mag, -2, 2, 2);
    macroDeltas.pib = clampNumber((isHike ? -0.06 : 0.08) * mag, -1.5, 1.5, 2);
    macroDeltas['cotacao-moeda'] = clampNumber((isHike ? -0.05 : 0.06) * mag, -1, 1, 2);
    macroDeltas['divida-publica'] = clampNumber((isHike ? 0.18 : -0.14) * mag, -2, 2, 2);

    const riskDelta = isHike ? -Math.round(5 * mag) : Math.round(6 * mag);
    const creditDelta = isHike ? -Math.round(3 * mag) : Math.round(4 * mag);

    nextFin = {
      ...fin,
      selicRatePercent: nextSelic,
      countryRiskBps: Math.max(60, Math.min(950, fin.countryRiskBps + riskDelta)),
      creditExpansionIndex: Math.max(15, Math.min(98, fin.creditExpansionIndex + creditDelta)),
      lastCopomDecisionLabel: `Selic ${isHike ? 'elevada' : 'reduzida'} para ${nextSelic.toFixed(2).replace('.', ',')}% a.a.`,
    };

    confianca = isHike ? Math.round(1 * mag) : Math.round(1 * mag);
    aprovacao = isHike ? -Math.round(1 * mag) : Math.round(2 * mag);

    opTitle = `COPOM ${isHike ? 'eleva' : 'reduz'} taxa básica Selic para ${nextSelic.toFixed(2).replace('.', ',')}% a.a.`;
    opSummary = `Ajuste de ${formatBrSigned(actualDelta, 2, ' p.p.')} recalibrou inflação, câmbio, crédito bancário e custo da dívida soberana.`;
    impacts = [
      { label: 'Selic', delta: `${nextSelic.toFixed(2).replace('.', ',')}%`, tone: 'neutral' },
      { label: 'Inflação', delta: formatBrSigned(macroDeltas.inflacao ?? 0, 2, '%'), tone: isHike ? 'positive' : 'negative' },
      { label: 'PIB', delta: formatBrSigned(macroDeltas.pib ?? 0, 2, ' tri'), tone: isHike ? 'negative' : 'positive' },
      { label: 'Câmbio', delta: formatBrSigned(macroDeltas['cotacao-moeda'] ?? 0, 2), tone: isHike ? 'positive' : 'negative' },
    ];
    message = nextFin.lastCopomDecisionLabel;
  } else if (action.type === 'leilao-cambial') {
    const isSellUsd = action.direction === 'vender-dolares';
    if (isSellUsd && fin.internationalReservesBillionsUsd - action.amountBillionsUsd < 40) {
      return {
        ok: false,
        error: 'Reservas internacionais insuficientes para este leilão de dólares.',
        state,
        indices,
        indicators,
        bulletins: [],
        message: '',
      };
    }

    const resDelta = isSellUsd ? -action.amountBillionsUsd : action.amountBillionsUsd;
    const fxDelta = isSellUsd ? -0.09 * (action.amountBillionsUsd / 5) : 0.06 * (action.amountBillionsUsd / 5);
    const inflDelta = isSellUsd ? -0.08 * (action.amountBillionsUsd / 5) : 0.05 * (action.amountBillionsUsd / 5);

    macroDeltas['cotacao-moeda'] = clampNumber(fxDelta, -1, 1, 2);
    macroDeltas.inflacao = clampNumber(inflDelta, -1, 1, 2);
    confianca = isSellUsd ? 2 : 1;

    nextFin = {
      ...fin,
      internationalReservesBillionsUsd: clampNumber(
        fin.internationalReservesBillionsUsd + resDelta,
        20,
        900,
        1
      ),
      countryRiskBps: Math.max(60, fin.countryRiskBps + (isSellUsd ? -4 : -8)),
    };

    opTitle = isSellUsd
      ? `Banco Central leiloa US$ ${action.amountBillionsUsd} bi em swap cambial`
      : `Banco Central adquire US$ ${action.amountBillionsUsd} bi para reservas internacionais`;
    opSummary = isSellUsd
      ? `Injeção de liquidez em dólar apreciou o real e aliviou pressões inflacionárias importadas.`
      : `Reforço do colchão cambial elevou reservas para US$ ${nextFin.internationalReservesBillionsUsd} bi e reduziu o risco-país.`;
    impacts = [
      { label: 'Reservas', delta: `${resDelta > 0 ? '+' : ''}US$ ${resDelta} bi`, tone: isSellUsd ? 'neutral' : 'positive' },
      { label: 'Câmbio', delta: formatBrSigned(fxDelta, 2), tone: isSellUsd ? 'positive' : 'negative' },
      { label: 'Risco-País', delta: `${isSellUsd ? '-4' : '-8'} bps`, tone: 'positive' },
    ];
    message = opTitle;
  } else if (action.type === 'compulsorio') {
    const nextComp = clampNumber(fin.compulsoryReservePercent + action.deltaPercent, 5, 45, 0);
    const actualDelta = nextComp - fin.compulsoryReservePercent;
    if (actualDelta === 0) {
      return {
        ok: false,
        error: 'Alíquota do compulsório bancário no limite permitido.',
        state,
        indices,
        indicators,
        bulletins: [],
        message: '',
      };
    }

    const isRelax = actualDelta < 0;
    macroDeltas.pib = isRelax ? 0.09 : -0.06;
    macroDeltas.inflacao = isRelax ? 0.08 : -0.09;
    nextFin = {
      ...fin,
      compulsoryReservePercent: nextComp,
      creditExpansionIndex: Math.max(10, Math.min(99, fin.creditExpansionIndex + (isRelax ? 7 : -6))),
    };

    opTitle = `BC ajusta recolhimento compulsório dos bancos para ${nextComp}%`;
    opSummary = isRelax
      ? `Liberação de depósitos compulsórios ampliou crédito produtivo e liquidez no varejo e indústria.`
      : `Elevação do compulsório enxugou excesso de liquidez bancária para conter aceleração de preços.`;
    impacts = [
      { label: 'Compulsório', delta: `${nextComp}%`, tone: 'neutral' },
      { label: 'Crédito', delta: `${isRelax ? '+7' : '-6'} pts`, tone: isRelax ? 'positive' : 'neutral' },
      { label: 'PIB', delta: formatBrSigned(macroDeltas.pib, 2, ' tri'), tone: isRelax ? 'positive' : 'negative' },
    ];
    message = opTitle;
  } else {
    // Emissão monetária controlada / QE com consequências reais severas de inflação e câmbio
    const scale = action.amountBillions / 25;
    macroDeltas.pib = clampNumber(0.11 * scale, 0.05, 0.6, 2);
    macroDeltas.inflacao = clampNumber(0.38 * scale, 0.2, 2.2, 2);
    macroDeltas['cotacao-moeda'] = clampNumber(0.14 * scale, 0.05, 0.9, 2);
    confianca = -Math.round(3 * scale);
    estabilidade = -Math.round(1 * scale);
    aprovacao = Math.round(1 * scale);

    nextFin = {
      ...fin,
      monetaryBaseBillions: Math.round(fin.monetaryBaseBillions + action.amountBillions),
      creditExpansionIndex: Math.min(99, fin.creditExpansionIndex + Math.round(5 * scale)),
      countryRiskBps: Math.min(950, fin.countryRiskBps + Math.round(24 * scale)),
    };

    opTitle = `Banco Central executa emissão monetária de R$ ${action.amountBillions} bi`;
    opSummary = `Expansão direta da base monetária irrigou liquidez imediata, mas pressionou inflação (+${macroDeltas.inflacao?.toFixed(2)}%), câmbio e risco soberano (+${Math.round(24 * scale)} bps).`;
    impacts = [
      { label: 'Base Monetária', delta: `+R$ ${action.amountBillions} bi`, tone: 'neutral' },
      { label: 'Inflação', delta: formatBrSigned(macroDeltas.inflacao ?? 0, 2, '%'), tone: 'negative' },
      { label: 'Câmbio', delta: formatBrSigned(macroDeltas['cotacao-moeda'] ?? 0, 2), tone: 'negative' },
      { label: 'Risco-País', delta: `+${Math.round(24 * scale)} bps`, tone: 'negative' },
    ];
    message = `Emissão monetária de R$ ${action.amountBillions} bi registrada com forte impacto inflacionário.`;
  }

  const opRecord: FinancialOperationRecord = {
    id: `fin-bc-${stamp}-${seq}`,
    type: action.type,
    institution: 'Banco Central',
    title: opTitle,
    summary: opSummary,
    actorLabel,
    createdAtLabel: state.cycleLabel,
    impacts,
  };

  nextFin = {
    ...nextFin,
    operations: [opRecord, ...fin.operations].slice(0, 24),
  };

  const nextIndicators = applyMacroDeltasBatch(
    indicators,
    macroDeltas,
    `BC${seq}`,
    opTitle,
    opSummary
  );
  const nextIndices = applyIndexDeltas(
    indices,
    { aprovacao, estabilidade, confianca },
    'monetário'
  );

  const bcBulletin = attachNewsImage({
    id: `news-bc-${stamp}-${seq}`,
    title: opTitle,
    category: 'Economia',
    publishedLabel: `${state.cycleLabel} · Sistema Financeiro`,
    sourceDesk: 'Banco Central do Brasil',
    origin: bcSeat?.controllerType === 'human' ? 'jogador' : 'ia',
    actorLabel,
    affectedSystems: ['Banco Central', 'Economia', 'Panorama Nacional', 'Presidência'],
    impacts,
    summary: opSummary,
    body: `Operação financeira registrada na mesa monetária do Banco Central. Taxa Selic atual: ${nextFin.selicRatePercent.toFixed(2).replace('.', ',')}% a.a.; Reservas: US$ ${nextFin.internationalReservesBillionsUsd} bi; Risco-País: ${nextFin.countryRiskBps} bps.`,
  });

  const tesouroSeat = seats.find((s) => s.id === 'seat-tesouro');
  const marketReaction = attachNewsImage({
    id: `news-bc-react-${stamp}-${seq}`,
    title: `${tesouroSeat?.holderName ?? 'Tesouro e Mercado (IA)'} recalibram curvas após decisão do BC`,
    category: 'Economia',
    publishedLabel: `${state.cycleLabel} · Reação de Mercado`,
    sourceDesk: 'Observatório Financeiro',
    origin: 'ia',
    actorLabel: `${tesouroSeat?.holderName ?? 'Tesouro (IA)'} · Análise`,
    affectedSystems: ['Tesouro Nacional', 'Banco Central', 'Economia'],
    impacts: impacts.slice(0, 3),
    summary: `Agentes financeiros e Secretaria do Tesouro ajustaram precificação de juros futuros e risco soberano (${nextFin.countryRiskBps} bps).`,
    body: opSummary,
  });

  return {
    ok: true,
    state: {
      ...state,
      financialSystem: nextFin,
    },
    indices: nextIndices,
    indicators: nextIndicators,
    bulletins: [marketReaction, bcBulletin],
    message,
  };
}

export type TreasuryAction =
  | { type: 'emitir-titulos'; amountBillions: 25 | 50; purpose: 'infraestrutura' | 'rolagem-divida' }
  | { type: 'contingenciamento'; deltaExpenditureBillions: -30 | 30 }
  | { type: 'amortizacao-divida'; amountBillions: 20 };

export function executeTreasuryOperation(params: {
  state: PresidentialState;
  seats: InstitutionalSeat[];
  indices: GovernmentIndex[];
  indicators: MacroIndicator[];
  action: TreasuryAction;
  actorName?: string;
}): {
  ok: boolean;
  error?: string;
  state: PresidentialState;
  indices: GovernmentIndex[];
  indicators: MacroIndicator[];
  bulletins: NewsArticle[];
  message: string;
} {
  const { state, seats, indices, indicators, action } = params;
  const fin = getResolvedFinancialState(state);
  const tesouroSeat = seats.find((s) => s.id === 'seat-tesouro');
  const actorLabel = params.actorName ?? tesouroSeat?.holderName ?? 'Tesouro Nacional (IA)';
  const stamp = Date.now();
  const seq = fin.operations.length + 1;

  let nextFin = { ...fin };
  const macroDeltas: Partial<Record<MacroIndicator['id'], number>> = {};
  let aprovacao = 0;
  let estabilidade = 0;
  let confianca = 0;
  let opTitle = '';
  let opSummary = '';
  let impacts: NewsImpactTag[] = [];
  let message = '';

  if (action.type === 'emitir-titulos') {
    const scale = action.amountBillions / 25;
    const isInfra = action.purpose === 'infraestrutura';
    macroDeltas['divida-publica'] = clampNumber(0.32 * scale, 0.1, 1.5, 2);
    if (isInfra) {
      macroDeltas.pib = clampNumber(0.14 * scale, 0.05, 0.6, 2);
      aprovacao = Math.round(1 * scale);
    } else {
      confianca = Math.round(1 * scale);
    }

    nextFin = {
      ...fin,
      sovereignBondsIssuedBillions: fin.sovereignBondsIssuedBillions + action.amountBillions,
      countryRiskBps: Math.min(950, fin.countryRiskBps + (isInfra ? Math.round(6 * scale) : 3)),
      publicExpenditureBillions: isInfra
        ? fin.publicExpenditureBillions + Math.round(action.amountBillions * 0.4)
        : fin.publicExpenditureBillions,
    };

    opTitle = `Tesouro emite R$ ${action.amountBillions} bi em Títulos Públicos (${
      isInfra ? 'Investimento' : 'Rolagem da Dívida'
    })`;
    opSummary = isInfra
      ? `Captação via leilão soberano financiou obras estratégicas (+PIB), elevando o passivo bruto e o estoque emitido.`
      : `Operação garantiu previsibilidade no vencimento da dívida pública e estabilizou leilões soberanos.`;
    impacts = [
      { label: 'Emissão Títulos', delta: `+R$ ${action.amountBillions} bi`, tone: 'neutral' },
      { label: 'Dívida Pública', delta: formatBrSigned(macroDeltas['divida-publica'], 2, ' p.p.'), tone: 'negative' },
      ...(macroDeltas.pib
        ? [{ label: 'PIB', delta: formatBrSigned(macroDeltas.pib, 2, ' tri'), tone: 'positive' as const }]
        : [{ label: 'Confiança', delta: `+${confianca} p.p.`, tone: 'positive' as const }]),
    ];
    message = opTitle;
  } else if (action.type === 'contingenciamento') {
    const isCut = action.deltaExpenditureBillions < 0;
    const nextExp = Math.max(1800, Math.min(3400, fin.publicExpenditureBillions + action.deltaExpenditureBillions));
    if (nextExp === fin.publicExpenditureBillions) {
      return {
        ok: false,
        error: 'Despesa primária já está no limite operacional.',
        state,
        indices,
        indicators,
        bulletins: [],
        message: '',
      };
    }

    macroDeltas['divida-publica'] = isCut ? -0.34 : 0.36;
    macroDeltas.inflacao = isCut ? -0.11 : 0.12;
    macroDeltas.pib = isCut ? -0.06 : 0.1;
    confianca = isCut ? 3 : -2;
    aprovacao = isCut ? -2 : 3;

    nextFin = {
      ...fin,
      publicExpenditureBillions: nextExp,
      countryRiskBps: Math.max(60, fin.countryRiskBps + (isCut ? -12 : 14)),
    };

    opTitle = isCut
      ? `Tesouro contingencia R$ 30 bi no Orçamento da União`
      : `Tesouro libera crédito adicional de R$ 30 bi no Orçamento`;
    opSummary = isCut
      ? `Bloqueio de dotações reforça resultado primário, derruba risco-país (-12 bps) e ancora confiança de mercado.`
      : `Desbloqueio orçamentário acelera obras e serviços públicos, pressionando despesa e inflação.`;
    impacts = [
      { label: 'Despesa União', delta: `R$ ${(nextExp / 1000).toFixed(2).replace('.', ',')} tri`, tone: isCut ? 'positive' : 'negative' },
      { label: 'Dívida Pública', delta: formatBrSigned(macroDeltas['divida-publica'], 2, ' p.p.'), tone: isCut ? 'positive' : 'negative' },
      { label: 'Risco-País', delta: `${isCut ? '-12' : '+14'} bps`, tone: isCut ? 'positive' : 'negative' },
    ];
    message = opTitle;
  } else {
    if (fin.internationalReservesBillionsUsd < 80) {
      return {
        ok: false,
        error: 'Colchão de reservas insuficiente para amortização extraordinária.',
        state,
        indices,
        indicators,
        bulletins: [],
        message: '',
      };
    }

    macroDeltas['divida-publica'] = -0.38;
    confianca = 3;
    estabilidade = 1;
    nextFin = {
      ...fin,
      internationalReservesBillionsUsd: clampNumber(fin.internationalReservesBillionsUsd - 6, 20, 900, 1),
      countryRiskBps: Math.max(60, fin.countryRiskBps - 15),
    };

    opTitle = `Tesouro realiza amortização antecipada de R$ ${action.amountBillions} bi da dívida`;
    opSummary = `Recompra antecipada reduziu prêmio de risco soberano em -15 bps e fortaleceu credibilidade fiscal.`;
    impacts = [
      { label: 'Dívida Pública', delta: '-0,38 p.p.', tone: 'positive' },
      { label: 'Risco-País', delta: '-15 bps', tone: 'positive' },
      { label: 'Confiança', delta: '+3 p.p.', tone: 'positive' },
    ];
    message = opTitle;
  }

  const opRecord: FinancialOperationRecord = {
    id: `fin-ts-${stamp}-${seq}`,
    type: action.type,
    institution: 'Tesouro Nacional',
    title: opTitle,
    summary: opSummary,
    actorLabel,
    createdAtLabel: state.cycleLabel,
    impacts,
  };

  nextFin = {
    ...nextFin,
    operations: [opRecord, ...fin.operations].slice(0, 24),
  };

  const nextIndicators = applyMacroDeltasBatch(
    indicators,
    macroDeltas,
    `TS${seq}`,
    opTitle,
    opSummary
  );
  const nextIndices = applyIndexDeltas(
    indices,
    { aprovacao, estabilidade, confianca },
    'fiscal'
  );

  const treasuryBulletin = attachNewsImage({
    id: `news-ts-${stamp}-${seq}`,
    title: opTitle,
    category: 'Economia',
    publishedLabel: `${state.cycleLabel} · Finanças Públicas`,
    sourceDesk: 'Secretaria do Tesouro Nacional',
    origin: tesouroSeat?.controllerType === 'human' ? 'jogador' : 'ia',
    actorLabel,
    affectedSystems: ['Tesouro Nacional', 'Economia', 'Panorama Nacional', 'Presidência'],
    impacts,
    summary: opSummary,
    body: `Execução fiscal registrada pelo Tesouro Nacional. Despesa primária projetada: R$ ${(nextFin.publicExpenditureBillions / 1000).toFixed(2).replace('.', ',')} tri; Risco-País: ${nextFin.countryRiskBps} bps.`,
  });

  const bcSeat = seats.find((s) => s.id === 'seat-bc');
  const bcReaction = attachNewsImage({
    id: `news-ts-react-${stamp}-${seq}`,
    title: `${bcSeat?.holderName ?? 'Banco Central (IA)'} avalia impacto fiscal da decisão do Tesouro`,
    category: 'Economia',
    publishedLabel: `${state.cycleLabel} · Coordenação Fiscal-Monetária`,
    sourceDesk: 'Banco Central do Brasil',
    origin: 'ia',
    actorLabel: `${bcSeat?.holderName ?? 'Banco Central (IA)'} · Resposta`,
    affectedSystems: ['Banco Central', 'Tesouro Nacional'],
    impacts: impacts.slice(0, 3),
    summary: `Autoridade monetária monitora efeito da operação fiscal sobre inflação e prêmio de risco (${nextFin.countryRiskBps} bps).`,
    body: opSummary,
  });

  return {
    ok: true,
    state: {
      ...state,
      financialSystem: nextFin,
    },
    indices: nextIndices,
    indicators: nextIndicators,
    bulletins: [bcReaction, treasuryBulletin],
    message,
  };
}

export function executeLegislativeFloorAction(params: {
  state: PresidentialState;
  seats: InstitutionalSeat[];
  indices: GovernmentIndex[];
  indicators: MacroIndicator[];
  blocs: LegislativeBloc[];
  action:
    | { type: 'votar-projeto'; billId: string; supportBoost?: boolean }
    | { type: 'propor-projeto'; title: string; originLabel?: string }
    | { type: 'convocar-sessao' };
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
  const { state, seats, indices, indicators, blocs, action } = params;
  const congressSeat = seats.find((s) => s.id === 'seat-congresso');
  const bills = state.congressionalBills?.length ? [...state.congressionalBills] : [...INITIAL_CONGRESSIONAL_BILLS];
  const baseSeats = blocs.find((b) => b.id === 'bloc-1')?.seats ?? 214;
  const totalSeats = blocs.reduce((sum, b) => sum + b.seats, 0) || 513;
  const quorum = getLegislativeQuorumSummary(baseSeats, totalSeats);
  const stamp = Date.now();

  let nextState = { ...state, congressionalBills: bills };
  let nextIndices = [...indices];
  let nextIndicators = [...indicators];
  let nextBlocs = [...blocs];
  let title = '';
  let summary = '';
  let impacts: NewsImpactTag[] = [];
  let message = '';

  if (action.type === 'convocar-sessao') {
    const cost = 8;
    if (state.politicalCapital < cost) {
      return {
        ok: false,
        error: `Capital político insuficiente para articular sessão extraordinária (necessário ${cost}).`,
        state,
        indices,
        indicators,
        blocs,
        bulletins: [],
        message: '',
      };
    }
    const shifted = applyCongressSeatShift(nextBlocs, nextIndices, 6);
    nextBlocs = shifted.blocs;
    nextIndices = applyIndexDeltas(shifted.indices, { aprovacao: 0, estabilidade: 1, confianca: 1 }, 'plenário');
    nextState = {
      ...nextState,
      politicalCapital: Math.max(0, state.politicalCapital - cost),
    };
    title = 'Congresso abre Sessão Extraordinária e amplia coalizão em plenário';
    summary = `Articulação de líderes transferiu +${shifted.actualTransferred} cadeiras para a base votante, reduzindo a distância para maioria simples.`;
    impacts = [
      { label: 'Capital Político', delta: `-${cost} cap.`, tone: 'neutral' },
      { label: 'Base Congresso', delta: `+${shifted.actualTransferred} cadeiras`, tone: 'positive' },
    ];
    message = `Sessão Extraordinária aberta: +${shifted.actualTransferred} cadeiras na base.`;
  } else if (action.type === 'propor-projeto') {
    const clean = action.title.trim();
    if (!clean) {
      return {
        ok: false,
        error: 'Informe a ementa do novo projeto legislativo.',
        state,
        indices,
        indicators,
        blocs,
        bulletins: [],
        message: '',
      };
    }
    const nextCode = `PL ${String(bills.length + 10).padStart(2, '0')}/Ano 1`;
    const newBill: CongressionalBillItem = {
      id: `bill-${stamp}`,
      code: nextCode,
      title: clean,
      origin: action.originLabel?.trim() || 'Iniciativa Parlamentar',
      stage: 'Em pauta',
    };
    nextState = {
      ...nextState,
      congressionalBills: [newBill, ...bills],
    };
    title = `Congresso protocola ${nextCode}: "${clean}"`;
    summary = `Mesa Diretora incluiu a proposição na pauta de deliberação do plenário.`;
    impacts = [{ label: 'Pauta Legislativa', delta: nextCode, tone: 'neutral' }];
    message = `${nextCode} protocolado na pauta do Congresso.`;
  } else {
    const target = bills.find((b) => b.id === action.billId);
    if (!target) {
      return {
        ok: false,
        error: 'Projeto não encontrado na pauta.',
        state,
        indices,
        indicators,
        blocs,
        bulletins: [],
        message: '',
      };
    }
    const cost = action.supportBoost ? 10 : 0;
    if (cost > 0 && state.politicalCapital < cost) {
      return {
        ok: false,
        error: `Capital político insuficiente para articulação de maioria (necessário ${cost}).`,
        state,
        indices,
        indicators,
        blocs,
        bulletins: [],
        message: '',
      };
    }
    const effectiveVotes = baseSeats + (action.supportBoost ? 48 : 18);
    const approved = effectiveVotes >= quorum.simpleMajority;
    const votesFor = Math.min(totalSeats, effectiveVotes);
    const votesAgainst = totalSeats - votesFor;

    nextState = {
      ...nextState,
      politicalCapital: Math.max(0, state.politicalCapital - cost),
      congressionalBills: bills.map((b) =>
        b.id === target.id
          ? {
              ...b,
              stage: approved ? 'Aprovada em Plenário' : 'Rejeitada',
              votesFor,
              votesAgainst,
            }
          : b
      ),
    };

    if (approved) {
      nextIndicators = applyMacroDeltasBatch(
        indicators,
        { pib: 0.08, 'divida-publica': -0.15 },
        `PL${bills.length}`,
        target.title,
        `Aprovado por ${votesFor} votos a ${votesAgainst}.`
      );
      nextIndices = applyIndexDeltas(
        indices,
        { aprovacao: 1, estabilidade: 2, confianca: 2 },
        'plenário'
      );
    } else {
      nextIndices = applyIndexDeltas(
        indices,
        { aprovacao: -1, estabilidade: -1, confianca: -1 },
        'rejeição'
      );
    }

    title = approved
      ? `Plenário aprova ${target.code} por ${votesFor} a ${votesAgainst} votos`
      : `Plenário rejeita ${target.code} (${votesFor} a ${votesAgainst})`;
    summary = approved
      ? `A matéria "${target.title}" recebeu maioria em votação nominal e gera efeitos econômicos e institucionais imediatos.`
      : `Faltaram votos para aprovação de "${target.title}"; articulação de base pode ampliar quórum para próximas votações.`;
    impacts = [
      { label: 'Placar', delta: `${votesFor} x ${votesAgainst}`, tone: approved ? 'positive' : 'negative' },
      { label: 'Estabilidade', delta: approved ? '+2%' : '-1%', tone: approved ? 'positive' : 'negative' },
    ];
    message = title;
  }

  const bulletin = attachNewsImage({
    id: `news-cong-${stamp}`,
    title,
    category: 'Institucional',
    publishedLabel: `${state.cycleLabel} · Congresso Nacional`,
    sourceDesk: 'Mesa Diretora do Congresso',
    origin: congressSeat?.controllerType === 'human' ? 'jogador' : 'ia',
    actorLabel: congressSeat?.holderName ?? 'Congresso Nacional (IA)',
    affectedSystems: ['Congresso Nacional', 'Presidência', 'Índices do Governo'],
    impacts,
    summary,
    body: summary,
  });

  return {
    ok: true,
    state: nextState,
    indices: nextIndices,
    indicators: nextIndicators,
    blocs: nextBlocs,
    bulletins: [bulletin],
    message,
  };
}

export function executeJudicialRuling(params: {
  state: PresidentialState;
  seats: InstitutionalSeat[];
  indices: GovernmentIndex[];
  action:
    | { type: 'julgar-caso'; caseId: string; decision: 'constitucional' | 'cautelar' }
    | { type: 'protocolar-consulta'; topic: string };
}): {
  ok: boolean;
  error?: string;
  state: PresidentialState;
  indices: GovernmentIndex[];
  bulletins: NewsArticle[];
  message: string;
} {
  const { state, seats, indices, action } = params;
  const judSeat = seats.find((s) => s.id === 'seat-judiciario');
  const cases = state.judicialCases?.length ? [...state.judicialCases] : [...INITIAL_JUDICIAL_CASES];
  const stamp = Date.now();

  let nextState = { ...state, judicialCases: cases };
  let nextIndices = [...indices];
  let title = '';
  let summary = '';
  let impacts: NewsImpactTag[] = [];
  let message = '';

  if (action.type === 'protocolar-consulta') {
    const clean = action.topic.trim();
    if (!clean) {
      return {
        ok: false,
        error: 'Informe o tema da consulta constitucional.',
        state,
        indices,
        bulletins: [],
        message: '',
      };
    }
    const code = `ADI-${String(cases.length + 1).padStart(3, '0')}`;
    const newCase: JudicialCaseItem = {
      id: `case-${stamp}`,
      code,
      topic: clean,
      status: 'Em pauta',
      summary: 'Ação protocolada para controle constitucional em plenário.',
    };
    nextState = {
      ...nextState,
      judicialCases: [newCase, ...cases],
    };
    title = `Corte Constitucional pauta ${code}: "${clean}"`;
    summary = `Relatoria recebeu pedido de controle constitucional com inclusão imediata na agenda da Corte.`;
    impacts = [{ label: 'Processo', delta: code, tone: 'neutral' }];
    message = `${code} incluída na pauta da Corte.`;
  } else {
    const target = cases.find((c) => c.id === action.caseId);
    if (!target) {
      return {
        ok: false,
        error: 'Processo não encontrado na pauta.',
        state,
        indices,
        bulletins: [],
        message: '',
      };
    }
    const isUpheld = action.decision === 'constitucional';
    nextState = {
      ...nextState,
      judicialCases: cases.map((c) =>
        c.id === target.id
          ? {
              ...c,
              status: isUpheld ? 'Declarada Constitucional' : 'Suspensa por Cautelar',
            }
          : c
      ),
    };
    nextIndices = applyIndexDeltas(
      indices,
      {
        aprovacao: 0,
        estabilidade: isUpheld ? 2 : -1,
        confianca: isUpheld ? 2 : -1,
      },
      'corte'
    );
    title = isUpheld
      ? `Corte Constitucional declara ${target.code} constitucional`
      : `Corte Constitucional concede cautelar suspendendo ${target.code}`;
    summary = isUpheld
      ? `Decisão colegiada sobre "${target.topic}" consolidou segurança jurídica (+2% Estabilidade, +2 p.p. Confiança).`
      : `Medida cautelar sobre "${target.topic}" impôs freio institucional para revisão normativa (-1% Estabilidade).`;
    impacts = [
      { label: 'Estabilidade', delta: isUpheld ? '+2%' : '-1%', tone: isUpheld ? 'positive' : 'negative' },
      { label: 'Confiança', delta: isUpheld ? '+2 p.p.' : '-1 p.p.', tone: isUpheld ? 'positive' : 'negative' },
    ];
    message = title;
  }

  const bulletin = attachNewsImage({
    id: `news-jud-${stamp}`,
    title,
    category: 'Institucional',
    publishedLabel: `${state.cycleLabel} · Corte Constitucional`,
    sourceDesk: 'Plenário da Corte Constitucional',
    origin: judSeat?.controllerType === 'human' ? 'jogador' : 'ia',
    actorLabel: judSeat?.holderName ?? 'Corte Constitucional (IA)',
    affectedSystems: ['Poder Judiciário', 'Presidência', 'Índices do Governo'],
    impacts,
    summary,
    body: summary,
  });

  return {
    ok: true,
    state: nextState,
    indices: nextIndices,
    bulletins: [bulletin],
    message,
  };
}
