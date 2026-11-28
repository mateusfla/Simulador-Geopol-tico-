import type {
  CharacterProfile,
  GovernmentIndex,
  IndicatorId,
  InstitutionalSeat,
  LegislativeBloc,
  MacroIndicator,
  MinistryOperationLog,
  MinistryProgram,
  NationalLawRecord,
  NewsArticle,
  NewsImpactTag,
  PresidentialState,
} from '../types/simulation';
import { recordCharacterHistoryEvent } from './crisisAndProfileEngine';
import { getResolvedFinancialState } from './financialSystemEngine';
import { attachNewsImage } from './newsImageHelper';

export const INITIAL_NATIONAL_LAWS: NationalLawRecord[] = [
  {
    id: 'law-lrf-01',
    code: 'LC 101/A1',
    title: 'Lei de Responsabilidade Fiscal e Meta Primária',
    category: 'Fiscal',
    status: 'vigente',
    progressPercent: 100,
    stageLabel: 'Vigente · Sancionada',
    authorLabel: 'Presidência & Fazenda',
    enactedLabel: 'Ano 1 · Fundação',
    summary:
      'Estabelece tetos de empenho trimestrais, transparência orçamentária obrigatória e gatilhos automáticos de contenção caso a dívida pública supere patamares prudenciais.',
    effectsSummary: 'Sustenta confiança de mercado (+6 pts), reduz risco-país (-35 bps) e ancora dívida.',
    macroEffects: { 'divida-publica': -0.8, inflacao: -0.15 },
    indexEffects: { aprovacao: -1, estabilidade: 3, baseCongresso: 2, confiancaMercado: 6 },
    riskBpsDelta: -35,
    repealConsequenceSummary:
      'A revogação amplia o gasto discricionário imediato, mas eleva risco soberano (+48 bps), pressiona juros/inflação e reduz confiança de mercado (-9 pts).',
    canRepeal: true,
  },
  {
    id: 'law-bc-aut-02',
    code: 'LC 179/A1',
    title: 'Estatuto de Autonomia Técnica do Banco Central',
    category: 'Economia',
    status: 'vigente',
    progressPercent: 100,
    stageLabel: 'Vigente · Sancionada',
    authorLabel: 'Congresso Nacional',
    enactedLabel: 'Ano 1 · Fundação',
    summary:
      'Assegura mandatos fixos ao Comitê de Política Monetária para perseguir a meta de inflação com independência operacional frente ao ciclo eleitoral.',
    effectsSummary: 'Reduz volatilidade cambial, contém inflação (-0,30 p.p.) e reforça credibilidade externa.',
    macroEffects: { inflacao: -0.3, 'cotacao-moeda': -0.08 },
    indexEffects: { aprovacao: 0, estabilidade: 4, baseCongresso: 1, confiancaMercado: 7 },
    riskBpsDelta: -30,
    repealConsequenceSummary:
      'Revogar a autonomia do BC transfere poder direto sobre juros ao Executivo, mas dispara alerta cambial (+R$ 0,24), inflação (+0,65 p.p.) e risco-país (+65 bps).',
    canRepeal: true,
  },
  {
    id: 'law-concessoes-03',
    code: 'Lei 14.420/A1',
    title: 'Marco Nacional de Concessões Ferroviárias e Portuárias',
    category: 'Infraestrutura',
    status: 'vigente',
    progressPercent: 100,
    stageLabel: 'Vigente · Sancionada',
    authorLabel: 'Ministério da Infraestrutura',
    enactedLabel: 'Ano 1 · Fundação',
    summary:
      'Autoriza parcerias público-privadas de longo prazo e autorização direta de ramais ferroviários ligando regiões produtoras aos terminais portuários.',
    effectsSummary: 'Eleva PIB (+0,35 p.p.), melhora arrecadação e amplia capacidade logística.',
    macroEffects: { pib: 0.35, 'arrecadacao-publica': 0.06 },
    indexEffects: { aprovacao: 3, estabilidade: 2, baseCongresso: 2, confiancaMercado: 4 },
    riskBpsDelta: -15,
    repealConsequenceSummary:
      'Revogar o marco reestatiza concessões em curso, gerando queda na confiança (-6 pts), paralisação de obras (-0,45 p.p. PIB) e disputas judiciais.',
    canRepeal: true,
  },
  {
    id: 'law-mercosul-04',
    code: 'Dec. Leg. 28/A1',
    title: 'Acordo Aduaneiro Bioceânico do Cone Sul',
    category: 'Diplomacia',
    status: 'vigente',
    progressPercent: 100,
    stageLabel: 'Vigente · Ratificada',
    authorLabel: 'Itamaraty',
    enactedLabel: 'Ano 1 · Fundação',
    summary:
      'Padroniza certificados sanitários e guichê único de exportação com Chile, Paraguai, Uruguai e Argentina para reduzir custos de fronteira.',
    effectsSummary: 'Impulsiona comércio exterior (+0,20 p.p. PIB) e fortalece liderança regional.',
    macroEffects: { pib: 0.2, 'cotacao-moeda': -0.05 },
    indexEffects: { aprovacao: 2, estabilidade: 2, baseCongresso: 1, confiancaMercado: 3 },
    riskBpsDelta: -12,
    repealConsequenceSummary:
      'Denunciar o acordo eleva tarifas de fronteira, encarece insumos (+0,25 p.p. inflação) e provoca atrito diplomático com vizinhos.',
    canRepeal: true,
  },
  {
    id: 'law-pacto-social-05',
    code: 'Lei 14.510/A1',
    title: 'Estatuto do Ensino Técnico e Saneamento Federativo',
    category: 'Social',
    status: 'vigente',
    progressPercent: 100,
    stageLabel: 'Vigente · Sancionada',
    authorLabel: 'Frente Social & Executivo',
    enactedLabel: 'Ano 1 · Fundação',
    summary:
      'Vincula parcela de royalties energéticos à expansão de escolas técnicas regionais e redes de saneamento básico em cidades polo.',
    effectsSummary: 'Aumenta aprovação popular (+5 pts) e estabilidade social (+3 pts).',
    macroEffects: { pib: 0.15 },
    indexEffects: { aprovacao: 5, estabilidade: 3, baseCongresso: 2, confiancaMercado: 1 },
    riskBpsDelta: -5,
    repealConsequenceSummary:
      'A revogação reduz gasto obrigatório, porém derruba aprovação popular (-7 pts) e gera mobilização sindical nas capitais.',
    canRepeal: true,
  },
  {
    id: 'law-trib-06',
    code: 'PL 204/A1',
    title: 'Simplificação do IVA Nacional e Crédito Exportador',
    category: 'Fiscal',
    status: 'em-tramitacao',
    progressPercent: 65,
    stageLabel: 'Em Tramitação · Comissão Mista',
    authorLabel: 'Ministério da Fazenda',
    enactedLabel: 'Em andamento',
    summary:
      'Unifica tributos sobre consumo em alíquota padrão não cumulativa com desoneração integral de investimentos e exportações industriais.',
    effectsSummary: 'Quando sancionada: +0,45 p.p. PIB, +0,11 tri arrecadação e +6 pts confiança.',
    macroEffects: { pib: 0.45, 'arrecadacao-publica': 0.11, inflacao: -0.1 },
    indexEffects: { aprovacao: 2, estabilidade: 3, baseCongresso: 4, confiancaMercado: 6 },
    riskBpsDelta: -25,
    repealConsequenceSummary:
      'Projeto ainda em tramitação; arquivamento frustra expectativas produtivas e reduz confiança de mercado (-3 pts).',
    canRepeal: false,
  },
  {
    id: 'law-seg-07',
    code: 'PL 318/A1',
    title: 'Sistema Integrado de Segurança e Fronteiras Digitais',
    category: 'Institucional',
    status: 'aguardando-sancao',
    progressPercent: 100,
    stageLabel: 'Aprovada no Congresso · Aguardando Sanção',
    authorLabel: 'Ministério da Justiça',
    enactedLabel: 'Pronta para Sanção',
    summary:
      'Cria comando unificado de inteligência fronteiriça, rastreamento alfandegário e fundo estadual de modernização policial.',
    effectsSummary: 'Quando sancionada: +5 pts estabilidade, +3 pts aprovação e queda de risco (-14 bps).',
    macroEffects: { 'arrecadacao-publica': 0.04 },
    indexEffects: { aprovacao: 3, estabilidade: 5, baseCongresso: 2, confiancaMercado: 2 },
    riskBpsDelta: -14,
    repealConsequenceSummary:
      'Veto integral devolve o texto ao Congresso e reduz apoio de bancadas de segurança (-4 pts).',
    canRepeal: false,
  },
  {
    id: 'law-verde-08',
    code: 'PL 412/A1',
    title: 'Mercado Regulado de Carbono e Bioenergia Amazônica',
    category: 'Economia',
    status: 'em-tramitacao',
    progressPercent: 40,
    stageLabel: 'Em Tramitação · Relatoria na Câmara',
    authorLabel: 'Itamaraty & Infraestrutura',
    enactedLabel: 'Em andamento',
    summary:
      'Regula créditos soberanos de carbono e certificação verde para atrair fundos internacionais ao setor agrícola e elétrico.',
    effectsSummary: 'Quando sancionada: +0,30 p.p. PIB, apreciação cambial e atração de reservas.',
    macroEffects: { pib: 0.3, 'cotacao-moeda': -0.07 },
    indexEffects: { aprovacao: 3, estabilidade: 2, baseCongresso: 2, confiancaMercado: 5 },
    riskBpsDelta: -18,
    repealConsequenceSummary:
      'Engavetamento reduz fluxo de investimentos verdes previstos para o biênio.',
    canRepeal: false,
  },
];

export const INITIAL_MINISTRY_PROGRAMS: MinistryProgram[] = [
  // Fazenda e Planejamento
  {
    id: 'prog-faz-1',
    seatId: 'seat-min-fazenda',
    ministryTitle: 'Ministério da Fazenda e Planejamento',
    code: 'FAZ-01',
    title: 'Mutirão de Conformidade e Recuperação Fiscal',
    description:
      'Cruza dados eletrônicos de grandes devedores e oferece transação tributária imediata para recompor o caixa da União.',
    politicalCost: 6,
    budgetCostBillions: 0,
    cooldownCycles: 1,
    executionsCount: 0,
    readinessDelta: 4,
    macroEffects: { 'arrecadacao-publica': 0.08, 'divida-publica': -0.4 },
    indexEffects: { aprovacao: 0, estabilidade: 2, confiancaMercado: 3 },
    riskBpsDelta: -12,
    impactTags: [
      { label: 'Arrecadação', delta: '+R$ 80 bi', tone: 'positive' },
      { label: 'Risco-País', delta: '-12 bps', tone: 'positive' },
    ],
  },
  {
    id: 'prog-faz-2',
    seatId: 'seat-min-fazenda',
    ministryTitle: 'Ministério da Fazenda e Planejamento',
    code: 'FAZ-02',
    title: 'Fundo Garantidor de Crédito para PMEs',
    description:
      'Aloca garantias públicas seletivas para reduzir spreads bancários de pequenas e médias indústrias e comércio.',
    politicalCost: 8,
    budgetCostBillions: 18,
    cooldownCycles: 1,
    executionsCount: 0,
    readinessDelta: 3,
    macroEffects: { pib: 0.25, 'divida-publica': 0.3, inflacao: 0.08 },
    indexEffects: { aprovacao: 3, estabilidade: 1, confiancaMercado: 2 },
    riskBpsDelta: 4,
    impactTags: [
      { label: 'PIB', delta: '+0,25 p.p.', tone: 'positive' },
      { label: 'Aprovação', delta: '+3%', tone: 'positive' },
    ],
  },
  {
    id: 'prog-faz-3',
    seatId: 'seat-min-fazenda',
    ministryTitle: 'Ministério da Fazenda e Planejamento',
    code: 'FAZ-03',
    title: 'Revisão de Gastos e Eficiência de Custeio',
    description:
      'Elimina sobreposições administrativas em contratos da União e fortalece a trajetória da âncora fiscal.',
    politicalCost: 9,
    budgetCostBillions: -24,
    cooldownCycles: 1,
    executionsCount: 0,
    readinessDelta: 5,
    macroEffects: { 'divida-publica': -0.7, inflacao: -0.12 },
    indexEffects: { aprovacao: -2, estabilidade: 2, confiancaMercado: 5 },
    riskBpsDelta: -18,
    impactTags: [
      { label: 'Confiança', delta: '+5%', tone: 'positive' },
      { label: 'Dívida/PIB', delta: '-0,70 p.p.', tone: 'positive' },
    ],
  },
  // Relações Exteriores
  {
    id: 'prog-ext-1',
    seatId: 'seat-min-exterior',
    ministryTitle: 'Ministério das Relações Exteriores',
    code: 'MRE-01',
    title: 'Missão Comercial Cone Sul & Pacífico',
    description:
      'Abre cotas industriais e acordos de pagamento em moeda local com Chile, Argentina e Uruguai.',
    politicalCost: 6,
    budgetCostBillions: 4,
    cooldownCycles: 1,
    executionsCount: 0,
    readinessDelta: 4,
    macroEffects: { pib: 0.18, 'cotacao-moeda': -0.06 },
    indexEffects: { aprovacao: 2, estabilidade: 2, confiancaMercado: 3 },
    riskBpsDelta: -10,
    impactTags: [
      { label: 'Câmbio', delta: '-R$ 0,06', tone: 'positive' },
      { label: 'PIB', delta: '+0,18 p.p.', tone: 'positive' },
    ],
  },
  {
    id: 'prog-ext-2',
    seatId: 'seat-min-exterior',
    ministryTitle: 'Ministério das Relações Exteriores',
    code: 'MRE-02',
    title: 'Fundo de Integração Energética Andina',
    description:
      'Financia interconexões de gás, hidrelétricas e linhas de transmissão transfronteiriças.',
    politicalCost: 7,
    budgetCostBillions: 12,
    cooldownCycles: 1,
    executionsCount: 0,
    readinessDelta: 3,
    macroEffects: { pib: 0.22, inflacao: -0.1 },
    indexEffects: { aprovacao: 1, estabilidade: 3, confiancaMercado: 2 },
    riskBpsDelta: -8,
    impactTags: [
      { label: 'Estabilidade', delta: '+3%', tone: 'positive' },
      { label: 'Inflação', delta: '-0,10 p.p.', tone: 'positive' },
    ],
  },
  {
    id: 'prog-ext-3',
    seatId: 'seat-min-exterior',
    ministryTitle: 'Ministério das Relações Exteriores',
    code: 'MRE-03',
    title: 'Cúpula de Atração de Investimentos Soberanos',
    description:
      'Apresenta portfólio verde e garantias cambiais a investidores institucionais globais.',
    politicalCost: 5,
    budgetCostBillions: 2,
    cooldownCycles: 1,
    executionsCount: 0,
    readinessDelta: 4,
    macroEffects: { 'cotacao-moeda': -0.09 },
    indexEffects: { aprovacao: 1, estabilidade: 1, confiancaMercado: 5 },
    riskBpsDelta: -16,
    impactTags: [
      { label: 'Confiança', delta: '+5%', tone: 'positive' },
      { label: 'Risco-País', delta: '-16 bps', tone: 'positive' },
    ],
  },
  // Justiça e Segurança
  {
    id: 'prog-jus-1',
    seatId: 'seat-min-justica',
    ministryTitle: 'Ministério da Justiça e Segurança',
    code: 'MJS-01',
    title: 'Operação Malha Segura nas Rodovias e Portos',
    description:
      'Integra forças federais e estaduais para blindar corredores de carga contra bloqueios e roubo de insumos.',
    politicalCost: 7,
    budgetCostBillions: 10,
    cooldownCycles: 1,
    executionsCount: 0,
    readinessDelta: 5,
    macroEffects: { pib: 0.12, inflacao: -0.06 },
    indexEffects: { aprovacao: 3, estabilidade: 5, confiancaMercado: 2 },
    riskBpsDelta: -11,
    impactTags: [
      { label: 'Estabilidade', delta: '+5%', tone: 'positive' },
      { label: 'Aprovação', delta: '+3%', tone: 'positive' },
    ],
  },
  {
    id: 'prog-jus-2',
    seatId: 'seat-min-justica',
    ministryTitle: 'Ministério da Justiça e Segurança',
    code: 'MJS-02',
    title: 'Pacto Federativo de Conciliação Trabalhista',
    description:
      'Instala câmaras permanentes de prevenção a greves com governadores, sindicatos e confederações empresariais.',
    politicalCost: 6,
    budgetCostBillions: 6,
    cooldownCycles: 1,
    executionsCount: 0,
    readinessDelta: 4,
    macroEffects: { pib: 0.1 },
    indexEffects: { aprovacao: 4, estabilidade: 4, confiancaMercado: 1 },
    riskBpsDelta: -8,
    impactTags: [
      { label: 'Aprovação', delta: '+4%', tone: 'positive' },
      { label: 'Estabilidade', delta: '+4%', tone: 'positive' },
    ],
  },
  {
    id: 'prog-jus-3',
    seatId: 'seat-min-justica',
    ministryTitle: 'Ministério da Justiça e Segurança',
    code: 'MJS-03',
    title: 'Digitalização Cartorial e Segurança Jurídica',
    description:
      'Acelera registros societários, licenças ambientais federadas e cumprimento ágil de contratos.',
    politicalCost: 5,
    budgetCostBillions: 3,
    cooldownCycles: 1,
    executionsCount: 0,
    readinessDelta: 4,
    macroEffects: { pib: 0.16, 'arrecadacao-publica': 0.03 },
    indexEffects: { aprovacao: 1, estabilidade: 3, confiancaMercado: 4 },
    riskBpsDelta: -10,
    impactTags: [
      { label: 'Confiança', delta: '+4%', tone: 'positive' },
      { label: 'PIB', delta: '+0,16 p.p.', tone: 'positive' },
    ],
  },
  // Infraestrutura e Energia
  {
    id: 'prog-inf-1',
    seatId: 'seat-min-infra',
    ministryTitle: 'Ministério da Infraestrutura e Energia',
    code: 'MIE-01',
    title: 'Pacote de Dragagem e Automação Portuária',
    description:
      'Amplia calado e embarque automatizado em Santos, Paranaguá e Itaqui para reduzir filas de exportação.',
    politicalCost: 7,
    budgetCostBillions: 16,
    cooldownCycles: 1,
    executionsCount: 0,
    readinessDelta: 4,
    macroEffects: { pib: 0.3, 'arrecadacao-publica': 0.05 },
    indexEffects: { aprovacao: 2, estabilidade: 1, confiancaMercado: 4 },
    riskBpsDelta: -9,
    impactTags: [
      { label: 'PIB', delta: '+0,30 p.p.', tone: 'positive' },
      { label: 'Confiança', delta: '+4%', tone: 'positive' },
    ],
  },
  {
    id: 'prog-inf-2',
    seatId: 'seat-min-infra',
    ministryTitle: 'Ministério da Infraestrutura e Energia',
    code: 'MIE-02',
    title: 'Leilão de Linhas de Transmissão & Energia Firme',
    description:
      'Contrata redes de escoamento solar/eólico e usinas de reserva para eliminar risco de apagão industrial.',
    politicalCost: 6,
    budgetCostBillions: 11,
    cooldownCycles: 1,
    executionsCount: 0,
    readinessDelta: 5,
    macroEffects: { pib: 0.22, inflacao: -0.14 },
    indexEffects: { aprovacao: 2, estabilidade: 3, confiancaMercado: 4 },
    riskBpsDelta: -12,
    impactTags: [
      { label: 'Inflação', delta: '-0,14 p.p.', tone: 'positive' },
      { label: 'Estabilidade', delta: '+3%', tone: 'positive' },
    ],
  },
  {
    id: 'prog-inf-3',
    seatId: 'seat-min-infra',
    ministryTitle: 'Ministério da Infraestrutura e Energia',
    code: 'MIE-03',
    title: 'Eixo Ferroviário Centro-Oeste – Atlântico',
    description:
      'Destrava trecho prioritário de trilhos de alta capacidade reduzindo frete agrícola e emissões rodoviárias.',
    politicalCost: 9,
    budgetCostBillions: 22,
    cooldownCycles: 1,
    executionsCount: 0,
    readinessDelta: 4,
    macroEffects: { pib: 0.38, inflacao: -0.1, 'divida-publica': 0.35 },
    indexEffects: { aprovacao: 4, estabilidade: 2, confiancaMercado: 3 },
    riskBpsDelta: -4,
    impactTags: [
      { label: 'PIB', delta: '+0,38 p.p.', tone: 'positive' },
      { label: 'Aprovação', delta: '+4%', tone: 'positive' },
    ],
  },
];

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function formatIndValue(id: IndicatorId, numeric: number): string {
  switch (id) {
    case 'pib':
    case 'inflacao':
    case 'taxa-juros':
      return `${numeric.toFixed(2).replace('.', ',')}%`;
    case 'divida-publica':
      return `${numeric.toFixed(2).replace('.', ',')}% do PIB`;
    case 'cotacao-moeda':
      return `R$ ${numeric.toFixed(2).replace('.', ',')} / US$ 1`;
    case 'arrecadacao-publica':
      return `R$ ${numeric.toFixed(2).replace('.', ',')} tri`;
    default:
      return `${numeric.toFixed(1).replace('.', ',')} mi`;
  }
}

function applyMacroEffects(
  indicators: MacroIndicator[],
  effects: Partial<Record<IndicatorId, number>>,
  cycleLabel: string,
  eventTitle: string,
  eventNote: string
): MacroIndicator[] {
  return indicators.map((ind) => {
    const delta = effects[ind.id];
    if (typeof delta !== 'number' || delta === 0) return ind;
    const rawNext = ind.numericValue + delta;
    const nextVal =
      ind.id === 'inflacao'
        ? clamp(rawNext, 1.5, 25)
        : ind.id === 'taxa-juros'
        ? clamp(rawNext, 2, 24)
        : ind.id === 'cotacao-moeda'
        ? clamp(rawNext, 3.4, 9.5)
        : ind.id === 'divida-publica'
        ? clamp(rawNext, 35, 130)
        : ind.id === 'arrecadacao-publica'
        ? clamp(rawNext, 1.2, 6.5)
        : clamp(rawNext, -4.5, 12);
    const formatted = formatIndValue(ind.id, nextVal);
    const sign = delta > 0 ? '+' : '';
    const lastSeries = ind.series.slice(-11);
    return {
      ...ind,
      numericValue: Number(nextVal.toFixed(2)),
      value: formatted,
      trendDelta: `${sign}${delta.toFixed(2).replace('.', ',')} (ato)`,
      trendDirection: delta > 0 ? 'up' : delta < 0 ? 'down' : 'neutral',
      series: [
        ...lastSeries,
        {
          period: `${cycleLabel.split('·')[0].trim()} · Ato`,
          value: Number(nextVal.toFixed(2)),
          formatted,
          eventTitle,
          eventNote,
        },
      ],
    };
  });
}

function applyIndexDeltas(
  indices: GovernmentIndex[],
  deltas: {
    aprovacao?: number;
    estabilidade?: number;
    baseCongresso?: number;
    confiancaMercado?: number;
  }
): GovernmentIndex[] {
  return indices.map((idx) => {
    const delta =
      idx.id === 'aprovacao'
        ? deltas.aprovacao ?? 0
        : idx.id === 'estabilidade'
        ? deltas.estabilidade ?? 0
        : idx.id === 'base-congresso'
        ? deltas.baseCongresso ?? 0
        : deltas.confiancaMercado ?? 0;
    if (delta === 0) return idx;
    const nextVal = clamp(Math.round(idx.valuePercent + delta), 5, 99);
    const sign = delta > 0 ? '+' : '';
    return {
      ...idx,
      valuePercent: nextVal,
      delta: `${sign}${delta} p.p.`,
    };
  });
}

export function getResolvedLaws(state: PresidentialState): NationalLawRecord[] {
  return state.laws && state.laws.length > 0 ? state.laws : INITIAL_NATIONAL_LAWS;
}

export function getResolvedMinistryPrograms(state: PresidentialState): MinistryProgram[] {
  return state.ministryPrograms && state.ministryPrograms.length > 0
    ? state.ministryPrograms
    : INITIAL_MINISTRY_PROGRAMS;
}

export function repealNationalLaw(params: {
  state: PresidentialState;
  seats: InstitutionalSeat[];
  indices: GovernmentIndex[];
  indicators: MacroIndicator[];
  blocs: LegislativeBloc[];
  profiles: CharacterProfile[];
  lawId: string;
  reason?: string;
  actorName: string;
}): {
  ok: boolean;
  error?: string;
  message?: string;
  state: PresidentialState;
  indices: GovernmentIndex[];
  indicators: MacroIndicator[];
  blocs: LegislativeBloc[];
  profiles: CharacterProfile[];
  bulletins: NewsArticle[];
} {
  const laws = getResolvedLaws(params.state);
  const target = laws.find((l) => l.id === params.lawId);
  if (!target) {
    return {
      ok: false,
      error: 'Lei não encontrada no registro oficial.',
      state: params.state,
      indices: params.indices,
      indicators: params.indicators,
      blocs: params.blocs,
      profiles: params.profiles,
      bulletins: [],
    };
  }
  if (target.status !== 'vigente') {
    return {
      ok: false,
      error: 'Somente leis atualmente vigentes podem ser revogadas.',
      state: params.state,
      indices: params.indices,
      indicators: params.indicators,
      blocs: params.blocs,
      profiles: params.profiles,
      bulletins: [],
    };
  }
  const politicalCost = 10;
  if (params.state.politicalCapital < politicalCost) {
    return {
      ok: false,
      error: `Capital político insuficiente (${params.state.politicalCapital} pts). Necessário ${politicalCost} pts para revogação.`,
      state: params.state,
      indices: params.indices,
      indicators: params.indicators,
      blocs: params.blocs,
      profiles: params.profiles,
      bulletins: [],
    };
  }

  const cleanReason =
    params.reason?.trim() || 'Decisão executiva de revisão do marco regulatório vigente.';
  const updatedLaws = laws.map((l) =>
    l.id === target.id
      ? {
          ...l,
          status: 'revogada' as const,
          stageLabel: 'Revogada pela Presidência',
          repealReason: cleanReason,
          repealedAtLabel: params.state.cycleLabel,
        }
      : l
  );

  // Reverse primary positive effects & apply institutional shock
  const reverseMacro: Partial<Record<IndicatorId, number>> = {};
  (Object.keys(target.macroEffects) as IndicatorId[]).forEach((k) => {
    const val = target.macroEffects[k];
    if (typeof val === 'number') {
      reverseMacro[k] = Number((-val * 1.15).toFixed(2));
    }
  });

  const nextIndicators = applyMacroEffects(
    params.indicators,
    reverseMacro,
    params.state.cycleLabel,
    `Revogação: ${target.code}`,
    cleanReason
  );

  const nextIndices = applyIndexDeltas(params.indices, {
    aprovacao: Math.round(-target.indexEffects.aprovacao - 2),
    estabilidade: Math.round(-target.indexEffects.estabilidade - 3),
    baseCongresso: Math.round(-target.indexEffects.baseCongresso - 2),
    confiancaMercado: Math.round(-target.indexEffects.confiancaMercado - 4),
  });

  const fin = getResolvedFinancialState(params.state);
  const nextRisk = clamp(fin.countryRiskBps + Math.max(15, Math.abs(target.riskBpsDelta) + 15), 90, 950);

  const nextBlocs = params.blocs.map((b) =>
    b.id === 'bloc-1'
      ? { ...b, seats: clamp(b.seats - 4, 150, 310) }
      : b.id === 'bloc-3'
      ? { ...b, seats: clamp(b.seats + 4, 90, 260) }
      : b
  );

  const nextState: PresidentialState = {
    ...params.state,
    politicalCapital: params.state.politicalCapital - politicalCost,
    laws: updatedLaws,
    financialSystem: {
      ...fin,
      countryRiskBps: nextRisk,
    },
  };

  const nextProfiles = recordCharacterHistoryEvent(params.profiles, {
    seatId: 'seat-presidencia',
    fallbackName: params.actorName,
    cycleLabel: params.state.cycleLabel,
    type: 'legislativo',
    title: `Revogou a lei vigente ${target.code} — ${target.title}`,
    summary: `Motivo: ${cleanReason}. ${target.repealConsequenceSummary}`,
    officeTitle: 'Presidência da República',
    impactNote: `Risco-país ${nextRisk} bps`,
    tone: 'negative',
    popularityDelta: -2,
  });

  const impacts: NewsImpactTag[] = [
    { label: 'Status Legal', delta: `${target.code} Revogada`, tone: 'negative' },
    { label: 'Risco-País', delta: `${nextRisk} bps`, tone: 'negative' },
    { label: 'Confiança', delta: `${nextIndices.find((i) => i.id === 'confianca-mercado')?.valuePercent ?? 60}%`, tone: 'negative' },
  ];

  const bulletin: NewsArticle = attachNewsImage({
    id: `news-repeal-${Date.now()}`,
    title: `Planalto revoga ${target.code} ("${target.title}") e provoca reprecificação imediata`,
    category: target.category === 'Economia' || target.category === 'Fiscal' ? 'Economia' : 'Institucional',
    publishedLabel: `${params.state.cycleLabel} · Diário Oficial`,
    sourceDesk: 'Caderno Jurídico & Econômico',
    storyArc: 'Leis & Reformas da República',
    origin: 'presidencia',
    actorLabel: `${params.actorName} · Revogação Legal`,
    affectedSystems: ['Leis & Marcos', 'Congresso Nacional', 'Índices do Governo'],
    impacts,
    summary: `${params.actorName} formalizou a revogação de ${target.code} alegando "${cleanReason}". ${target.repealConsequenceSummary}`,
    body: `Em edição extraordinária do Diário Oficial, o chefe do Executivo revogou os efeitos de ${target.code} (${target.title}). A decisão altera imediatamente a percepção de risco soberano para ${nextRisk} bps e exige recomposição de maioria no Congresso Nacional.`,
  });

  return {
    ok: true,
    message: `Lei ${target.code} revogada com sucesso. Consequências econômicas, políticas e edição jornalística registradas.`,
    state: nextState,
    indices: nextIndices,
    indicators: nextIndicators,
    blocs: nextBlocs,
    profiles: nextProfiles,
    bulletins: [bulletin],
  };
}

export type LawAction =
  | { type: 'avancar-tramitacao'; lawId: string }
  | { type: 'sancionar-lei'; lawId: string }
  | { type: 'vetar-lei'; lawId: string; reason?: string }
  | {
      type: 'protocolar-lei';
      title: string;
      category: NationalLawRecord['category'];
      summary: string;
    };

export function executeNationalLawAction(params: {
  state: PresidentialState;
  indices: GovernmentIndex[];
  indicators: MacroIndicator[];
  blocs: LegislativeBloc[];
  profiles: CharacterProfile[];
  action: LawAction;
  actorName: string;
}): {
  ok: boolean;
  error?: string;
  message?: string;
  state: PresidentialState;
  indices: GovernmentIndex[];
  indicators: MacroIndicator[];
  blocs: LegislativeBloc[];
  profiles: CharacterProfile[];
  bulletins: NewsArticle[];
} {
  const laws = getResolvedLaws(params.state);
  const fin = getResolvedFinancialState(params.state);

  if (params.action.type === 'protocolar-lei') {
    const cleanTitle = params.action.title.trim();
    const cleanSummary = params.action.summary.trim();
    if (cleanTitle.length < 4) {
      return {
        ok: false,
        error: 'Informe uma ementa clara com pelo menos 4 caracteres para protocolar o projeto.',
        state: params.state,
        indices: params.indices,
        indicators: params.indicators,
        blocs: params.blocs,
        profiles: params.profiles,
        bulletins: [],
      };
    }
    const cost = 6;
    if (params.state.politicalCapital < cost) {
      return {
        ok: false,
        error: `Capital político insuficiente (${params.state.politicalCapital} pts). Necessário ${cost} pts.`,
        state: params.state,
        indices: params.indices,
        indicators: params.indicators,
        blocs: params.blocs,
        profiles: params.profiles,
        bulletins: [],
      };
    }

    const num = 500 + laws.length * 17;
    const isEconomic = params.action.category === 'Economia' || params.action.category === 'Fiscal';
    const newLaw: NationalLawRecord = {
      id: `law-custom-${Date.now()}`,
      code: `PL ${num}/A1`,
      title: cleanTitle,
      category: params.action.category,
      status: 'em-tramitacao',
      progressPercent: 30,
      stageLabel: 'Em Tramitação · Protocolado pelo Planalto',
      authorLabel: params.actorName,
      enactedLabel: 'Em andamento',
      summary:
        cleanSummary ||
        `Proposta executiva protocolada por ${params.actorName} na área ${params.action.category}.`,
      effectsSummary: isEconomic
        ? 'Quando sancionada: estímulo produtivo (+0,25 p.p. PIB) e fortalecimento da base (+3 pts).'
        : 'Quando sancionada: consolidação institucional (+4 pts estabilidade) e aprovação (+3 pts).',
      macroEffects: isEconomic ? { pib: 0.25, 'arrecadacao-publica': 0.05 } : { pib: 0.12 },
      indexEffects: isEconomic
        ? { aprovacao: 2, estabilidade: 2, baseCongresso: 3, confiancaMercado: 4 }
        : { aprovacao: 3, estabilidade: 4, baseCongresso: 3, confiancaMercado: 2 },
      riskBpsDelta: isEconomic ? -14 : -8,
      repealConsequenceSummary:
        'A eventual revogação posterior desfaz os avanços regulatórios e reduz a previsibilidade da agenda.',
      canRepeal: true,
    };

    const nextState: PresidentialState = {
      ...params.state,
      politicalCapital: params.state.politicalCapital - cost,
      laws: [newLaw, ...laws],
    };

    const nextProfiles = recordCharacterHistoryEvent(params.profiles, {
      seatId: 'seat-presidencia',
      fallbackName: params.actorName,
      cycleLabel: params.state.cycleLabel,
      type: 'legislativo',
      title: `Protocolou ${newLaw.code} — ${newLaw.title}`,
      summary: newLaw.summary,
      officeTitle: 'Presidência da República',
      impactNote: 'Tramitação iniciada (30%)',
      tone: 'positive',
    });

    const bulletin = attachNewsImage({
      id: `news-law-new-${Date.now()}`,
      title: `Presidência envia ${newLaw.code} ("${newLaw.title}") para tramitação acelerada`,
      category: isEconomic ? 'Economia' : 'Institucional',
      publishedLabel: `${params.state.cycleLabel} · Pauta Legislativa`,
      sourceDesk: 'Cobertura do Congresso',
      storyArc: 'Leis & Reformas da República',
      origin: 'presidencia',
      actorLabel: `${params.actorName} · Proposição Legal`,
      affectedSystems: ['Leis & Marcos', 'Congresso Nacional'],
      impacts: [
        { label: 'Andamento', delta: '30% inicial', tone: 'neutral' },
        { label: 'Categoria', delta: newLaw.category, tone: 'positive' },
      ],
      summary: `${params.actorName} protocolou o projeto ${newLaw.code}, abrindo nova rodada de debates nas comissões parlamentares.`,
      body: newLaw.summary,
    });

    return {
      ok: true,
      message: `${newLaw.code} protocolado em 30% de andamento.`,
      state: nextState,
      indices: params.indices,
      indicators: params.indicators,
      blocs: params.blocs,
      profiles: nextProfiles,
      bulletins: [bulletin],
    };
  }

  const target = laws.find((l) => l.id === params.action.lawId);
  if (!target) {
    return {
      ok: false,
      error: 'Projeto de lei não localizado.',
      state: params.state,
      indices: params.indices,
      indicators: params.indicators,
      blocs: params.blocs,
      profiles: params.profiles,
      bulletins: [],
    };
  }

  if (params.action.type === 'avancar-tramitacao') {
    if (target.status !== 'em-tramitacao') {
      return {
        ok: false,
        error: 'Apenas matérias em tramitação podem avançar etapa.',
        state: params.state,
        indices: params.indices,
        indicators: params.indicators,
        blocs: params.blocs,
        profiles: params.profiles,
        bulletins: [],
      };
    }
    const cost = 5;
    if (params.state.politicalCapital < cost) {
      return {
        ok: false,
        error: `Capital político insuficiente (${params.state.politicalCapital} pts).`,
        state: params.state,
        indices: params.indices,
        indicators: params.indicators,
        blocs: params.blocs,
        profiles: params.profiles,
        bulletins: [],
      };
    }
    const nextProgress = Math.min(100, target.progressPercent + 35);
    const readyToSanction = nextProgress >= 100;
    const updatedLaws = laws.map((l) =>
      l.id === target.id
        ? {
            ...l,
            progressPercent: nextProgress,
            status: readyToSanction ? ('aguardando-sancao' as const) : ('em-tramitacao' as const),
            stageLabel: readyToSanction
              ? 'Aprovada em Plenário · Aguardando Sanção'
              : `Em Tramitação · ${nextProgress}% concluído`,
          }
        : l
    );

    const nextIndices = applyIndexDeltas(params.indices, {
      baseCongresso: readyToSanction ? 2 : 1,
    });
    const nextState: PresidentialState = {
      ...params.state,
      politicalCapital: params.state.politicalCapital - cost,
      laws: updatedLaws,
    };

    const bulletin = attachNewsImage({
      id: `news-law-step-${Date.now()}`,
      title: readyToSanction
        ? `Congresso aprova ${target.code} e envia texto à sanção presidencial`
        : `${target.code} avança para ${nextProgress}% de tramitação nas comissões`,
      category: target.category === 'Economia' || target.category === 'Fiscal' ? 'Economia' : 'Institucional',
      publishedLabel: `${params.state.cycleLabel} · Plenário`,
      sourceDesk: 'Cobertura do Congresso',
      storyArc: 'Leis & Reformas da República',
      origin: 'presidencia',
      actorLabel: `${params.actorName} · Articulação`,
      affectedSystems: ['Leis & Marcos', 'Congresso Nacional'],
      impacts: [
        { label: 'Andamento', delta: `${nextProgress}%`, tone: 'positive' },
        { label: 'Base', delta: readyToSanction ? '+2%' : '+1%', tone: 'positive' },
      ],
      summary: readyToSanction
        ? `${target.title} concluiu todas as votações legislativas e aguarda assinatura ou veto do Presidente.`
        : `A articulação do Executivo destravou a relatoria de ${target.code}, elevando seu andamento para ${nextProgress}%.`,
      body: target.summary,
    });

    return {
      ok: true,
      message: readyToSanction
        ? `${target.code} aprovado no Congresso e pronto para Sanção Presidencial!`
        : `${target.code} avançou para ${nextProgress}%.`,
      state: nextState,
      indices: nextIndices,
      indicators: params.indicators,
      blocs: params.blocs,
      profiles: params.profiles,
      bulletins: [bulletin],
    };
  }

  if (params.action.type === 'sancionar-lei') {
    if (target.status !== 'aguardando-sancao') {
      return {
        ok: false,
        error: 'Este projeto precisa alcançar 100% no Congresso antes da sanção.',
        state: params.state,
        indices: params.indices,
        indicators: params.indicators,
        blocs: params.blocs,
        profiles: params.profiles,
        bulletins: [],
      };
    }

    const updatedLaws = laws.map((l) =>
      l.id === target.id
        ? {
            ...l,
            status: 'vigente' as const,
            progressPercent: 100,
            stageLabel: 'Vigente · Sancionada pela Presidência',
            enactedLabel: params.state.cycleLabel,
            canRepeal: true,
          }
        : l
    );

    const nextIndicators = applyMacroEffects(
      params.indicators,
      target.macroEffects,
      params.state.cycleLabel,
      `Sanção: ${target.code}`,
      target.title
    );
    const nextIndices = applyIndexDeltas(params.indices, target.indexEffects);
    const nextRisk = clamp(fin.countryRiskBps + target.riskBpsDelta, 90, 950);

    const nextState: PresidentialState = {
      ...params.state,
      laws: updatedLaws,
      financialSystem: {
        ...fin,
        countryRiskBps: nextRisk,
      },
    };

    const nextProfiles = recordCharacterHistoryEvent(params.profiles, {
      seatId: 'seat-presidencia',
      fallbackName: params.actorName,
      cycleLabel: params.state.cycleLabel,
      type: 'legislativo',
      title: `Sancionou ${target.code} — ${target.title}`,
      summary: target.effectsSummary,
      officeTitle: 'Presidência da República',
      impactNote: 'Lei em vigor',
      tone: 'positive',
      competenceDelta: 2,
      popularityDelta: 2,
    });

    const bulletin = attachNewsImage({
      id: `news-law-sancao-${Date.now()}`,
      title: `Presidente sanciona ${target.code} ("${target.title}") e lei entra imediatamente em vigor`,
      category: target.category === 'Economia' || target.category === 'Fiscal' ? 'Economia' : 'Institucional',
      publishedLabel: `${params.state.cycleLabel} · Palácio do Planalto`,
      sourceDesk: 'Agência Institucional Sul-Americana',
      storyArc: 'Leis & Reformas da República',
      origin: 'presidencia',
      actorLabel: `${params.actorName} · Sanção Presidencial`,
      affectedSystems: ['Leis & Marcos', 'Panorama Nacional', 'Índices do Governo'],
      impacts: [
        { label: 'Vigência', delta: `${target.code} Ativa`, tone: 'positive' },
        { label: 'Risco-País', delta: `${target.riskBpsDelta} bps`, tone: 'positive' },
      ],
      summary: `Com a assinatura de ${params.actorName}, ${target.code} torna-se lei vigente em todo o território nacional. ${target.effectsSummary}`,
      body: `${target.summary} Os ministérios setoriais já receberam instrução para operacionalizar os dispositivos regulamentares a partir deste ciclo.`,
    });

    return {
      ok: true,
      message: `${target.code} sancionada e publicada no Diário Oficial!`,
      state: nextState,
      indices: nextIndices,
      indicators: nextIndicators,
      blocs: params.blocs,
      profiles: nextProfiles,
      bulletins: [bulletin],
    };
  }

  // Vetar lei aguardando sanção
  const vetoReason = params.action.reason?.trim() || 'Incompatibilidade com as metas do Executivo.';
  const updatedLaws = laws.map((l) =>
    l.id === target.id
      ? {
          ...l,
          status: 'vetada' as const,
          stageLabel: 'Vetada pela Presidência',
          repealReason: vetoReason,
          repealedAtLabel: params.state.cycleLabel,
        }
      : l
  );
  const nextIndices = applyIndexDeltas(params.indices, {
    baseCongresso: -3,
    aprovacao: -1,
  });
  const nextState: PresidentialState = {
    ...params.state,
    laws: updatedLaws,
  };
  const bulletin = attachNewsImage({
    id: `news-law-veto-${Date.now()}`,
    title: `Planalto aplica veto integral a ${target.code} sob justificativa técnica`,
    category: 'Institucional',
    publishedLabel: `${params.state.cycleLabel} · Diário Oficial`,
    sourceDesk: 'Cobertura do Congresso',
    storyArc: 'Leis & Reformas da República',
    origin: 'presidencia',
    actorLabel: `${params.actorName} · Veto Presidencial`,
    affectedSystems: ['Leis & Marcos', 'Congresso Nacional'],
    impacts: [
      { label: 'Status', delta: 'Vetada', tone: 'negative' },
      { label: 'Base Congresso', delta: '-3%', tone: 'negative' },
    ],
    summary: `O Presidente vetou ${target.code} citando "${vetoReason}". A decisão gera desgaste na base parlamentar.`,
    body: target.summary,
  });

  return {
    ok: true,
    message: `${target.code} vetada integralmente.`,
    state: nextState,
    indices: nextIndices,
    indicators: params.indicators,
    blocs: params.blocs,
    profiles: params.profiles,
    bulletins: [bulletin],
  };
}

export function executeMinistryProgram(params: {
  state: PresidentialState;
  seats: InstitutionalSeat[];
  indices: GovernmentIndex[];
  indicators: MacroIndicator[];
  profiles: CharacterProfile[];
  programId: string;
  actorName: string;
}): {
  ok: boolean;
  error?: string;
  message?: string;
  state: PresidentialState;
  indices: GovernmentIndex[];
  indicators: MacroIndicator[];
  profiles: CharacterProfile[];
  bulletins: NewsArticle[];
} {
  const programs = getResolvedMinistryPrograms(params.state);
  const target = programs.find((p) => p.id === params.programId);
  if (!target) {
    return {
      ok: false,
      error: 'Programa ministerial não encontrado.',
      state: params.state,
      indices: params.indices,
      indicators: params.indicators,
      profiles: params.profiles,
      bulletins: [],
    };
  }

  const config = params.state.ministryConfigs.find((m) => m.seatId === target.seatId);
  const seat = params.seats.find((s) => s.id === target.seatId);
  const autonomyDiscount = config?.autonomyMode === 'ia-autonoma' ? 2 : 0;
  const effectiveCost = Math.max(2, target.politicalCost - autonomyDiscount);

  if (params.state.politicalCapital < effectiveCost) {
    return {
      ok: false,
      error: `Capital político insuficiente (${params.state.politicalCapital} pts). Necessário ${effectiveCost} pts.`,
      state: params.state,
      indices: params.indices,
      indicators: params.indicators,
      profiles: params.profiles,
      bulletins: [],
    };
  }

  const nextIndicators = applyMacroEffects(
    params.indicators,
    target.macroEffects,
    params.state.cycleLabel,
    `${target.code}: ${target.title}`,
    target.ministryTitle
  );
  const nextIndices = applyIndexDeltas(params.indices, target.indexEffects);
  const fin = getResolvedFinancialState(params.state);
  const nextRisk = clamp(fin.countryRiskBps + target.riskBpsDelta, 90, 950);
  const nextExpenditure = clamp(fin.publicExpenditureBillions + target.budgetCostBillions, 1800, 3900);

  const updatedPrograms = programs.map((p) =>
    p.id === target.id ? { ...p, executionsCount: p.executionsCount + 1 } : p
  );

  const updatedConfigs = params.state.ministryConfigs.map((m) =>
    m.seatId === target.seatId
      ? { ...m, readinessScore: clamp(m.readinessScore + target.readinessDelta, 35, 100) }
      : m
  );

  const holderName = seat?.holderName ?? params.actorName;
  const opLog: MinistryOperationLog = {
    id: `minop-${Date.now()}`,
    programId: target.id,
    seatId: target.seatId,
    ministryTitle: target.ministryTitle,
    title: target.title,
    actorName: holderName,
    cycleLabel: params.state.cycleLabel,
    summary: target.description,
    impacts: target.impactTags,
  };

  const nextState: PresidentialState = {
    ...params.state,
    politicalCapital: params.state.politicalCapital - effectiveCost,
    ministryConfigs: updatedConfigs,
    ministryPrograms: updatedPrograms,
    ministryOperations: [opLog, ...(params.state.ministryOperations ?? [])].slice(0, 20),
    financialSystem: {
      ...fin,
      countryRiskBps: nextRisk,
      publicExpenditureBillions: nextExpenditure,
    },
  };

  let nextProfiles = recordCharacterHistoryEvent(params.profiles, {
    profileId: seat?.activeProfileId,
    seatId: target.seatId,
    fallbackName: holderName,
    cycleLabel: params.state.cycleLabel,
    type: 'decreto',
    title: `Executou programa ${target.code}: ${target.title}`,
    summary: target.description,
    officeTitle: target.ministryTitle,
    impactNote: target.impactTags.map((i) => `${i.label} ${i.delta}`).join(' · '),
    tone: 'positive',
    competenceDelta: 2,
    popularityDelta: 1,
  });
  nextProfiles = recordCharacterHistoryEvent(nextProfiles, {
    seatId: 'seat-presidencia',
    fallbackName: params.actorName,
    cycleLabel: params.state.cycleLabel,
    type: 'decreto',
    title: `Autorizou operação ministerial ${target.code}`,
    summary: `${target.ministryTitle} executou "${target.title}".`,
    officeTitle: 'Presidência da República',
    impactNote: `-${effectiveCost} cap. político`,
    tone: 'positive',
  });

  const bulletin = attachNewsImage({
    id: `news-minop-${Date.now()}`,
    title: `${target.ministryTitle} lança "${target.title}" com impacto imediato na economia`,
    category: target.seatId === 'seat-min-exterior' ? 'Diplomacia' : 'Economia',
    publishedLabel: `${params.state.cycleLabel} · Ação Ministerial`,
    sourceDesk: 'Caderno de Gestão Executiva',
    storyArc: 'Infraestrutura & Ministérios',
    origin: seat?.controllerType === 'ai' ? 'ia' : 'presidencia',
    actorLabel: `${holderName} · ${target.code}`,
    affectedSystems: ['Sistemas dos Ministérios', 'Panorama Nacional', 'Índices do Governo'],
    impacts: target.impactTags,
    summary: `Sob coordenação de ${holderName}, a pasta ativou o programa ${target.code}: ${target.description}`,
    body: `A execução de "${target.title}" eleva a prontidão operacional da pasta e altera imediatamente o balanço fiscal (${target.budgetCostBillions >= 0 ? '+' : ''}R$ ${target.budgetCostBillions} bi) e os indicadores nacionais.`,
  });

  return {
    ok: true,
    message: `Programa ${target.code} executado por ${holderName}!`,
    state: nextState,
    indices: nextIndices,
    indicators: nextIndicators,
    profiles: nextProfiles,
    bulletins: [bulletin],
  };
}
