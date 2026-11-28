import type {
  DirectiveIntensity,
  ExecutiveExecutionMode,
  InstitutionalSeat,
  LegislativeBloc,
  MacroIndicator,
  NationSnapshot,
  NewsArticle,
  NewsImpactTag,
  PolicyLever,
  PresidentialInstrument,
} from '../types/simulation';

export const PRESIDENTIAL_INSTRUMENTS: Array<{
  id: PresidentialInstrument;
  label: string;
  shortLabel: string;
  baseCost: number;
  description: string;
}> = [
  {
    id: 'decreto-autonomo',
    label: 'Decreto Presidencial',
    shortLabel: 'Decreto',
    baseCost: 16,
    description: 'Norma executiva imediata com interpretação automática para ministérios e órgãos.',
  },
  {
    id: 'medida-provisoria',
    label: 'Medida Provisória (MP)',
    shortLabel: 'Medida Prov.',
    baseCost: 22,
    description: 'Força de lei imediata por 120 dias e envio sequencial ao Congresso Nacional.',
  },
  {
    id: 'ordem-ministerial',
    label: 'Ordem Executiva a Pasta',
    shortLabel: 'Ordem Pasta',
    baseCost: 10,
    description: 'Comando direto para execução pela IA do ministério ou envio ao gabinete do titular.',
  },
  {
    id: 'projeto-lei',
    label: 'Projeto de Lei / PEC',
    shortLabel: 'PL / PEC',
    baseCost: 14,
    description: 'Encaminha reforma estrutural ao Congresso (sanciona na hora se houver maioria).',
  },
  {
    id: 'decreto-intervencao',
    label: 'Ato de Intervenção / Comando',
    shortLabel: 'Intervenção',
    baseCost: 20,
    description: 'Usa autoridade máxima do Chefe de Estado para intervir, reorganizar ou conter crises.',
  },
  {
    id: 'tratado-diplomatico',
    label: 'Ato Internacional / Mercosul',
    shortLabel: 'Tratado',
    baseCost: 15,
    description: 'Pacto comercial, aduaneiro ou energético com países sul-americanos.',
  },
  {
    id: 'pronunciamento-oficial',
    label: 'Cadeia Nacional / Mensagem',
    shortLabel: 'Pronunciamento',
    baseCost: 8,
    description: 'Discurso oficial à população com impacto direto de opinião pública e pressão política.',
  },
];

export const INITIAL_POLICY_LEVERS: PolicyLever[] = [
  {
    id: 'aliquota-corporativa',
    label: 'Tributação Corporativa & Industrial',
    pillar: 'economia',
    description: 'Peso tributário sobre lucro, produção industrial e investimentos privados.',
    valuePercent: 52,
    defaultPercent: 52,
    minLabel: 'Incentivo máximo',
    maxLabel: 'Carga máxima',
    affectedLabels: ['PIB', 'Arrecadação', 'Confiança'],
  },
  {
    id: 'imposto-consumo',
    label: 'Imposto sobre Consumo & Renda',
    pillar: 'economia',
    description: 'Alíquota incidente sobre varejo, serviços e poder de compra das famílias.',
    valuePercent: 55,
    defaultPercent: 55,
    minLabel: 'Isenção popular',
    maxLabel: 'Arrecadação alta',
    affectedLabels: ['Arrecadação', 'Aprovação', 'Inflação'],
  },
  {
    id: 'abertura-aduaneira',
    label: 'Desburocratização & Abertura Aduaneira',
    pillar: 'economia',
    description: 'Agilidade em portos, licenças empresariais e redução de entraves regulatórios.',
    valuePercent: 48,
    defaultPercent: 48,
    minLabel: 'Regulação rígida',
    maxLabel: 'Economia ágil',
    affectedLabels: ['PIB', 'Confiança', 'Estabilidade'],
  },
  {
    id: 'autonomia-bc',
    label: 'Autonomia Operacional do Banco Central',
    pillar: 'estado',
    description: 'Grau de independência da autoridade monetária diante de diretrizes do Planalto.',
    valuePercent: 72,
    defaultPercent: 72,
    minLabel: 'Controle direto',
    maxLabel: 'Autonomia plena',
    affectedLabels: ['Confiança', 'Inflação', 'Estabilidade'],
  },
  {
    id: 'controle-gastos',
    label: 'Disciplina Orçamentária & Teto Primário',
    pillar: 'estado',
    description: 'Rigor na contenção de despesas discricionárias e metas de resultado primário.',
    valuePercent: 56,
    defaultPercent: 56,
    minLabel: 'Expansão livre',
    maxLabel: 'Austeridade estrita',
    affectedLabels: ['Dívida Pública', 'Confiança', 'Aprovação'],
  },
  {
    id: 'seguranca-fronteiras',
    label: 'Segurança Pública & Defesa de Fronteiras',
    pillar: 'estado',
    description: 'Mobilização federativa de inteligência, forças policiais e proteção fronteiriça.',
    valuePercent: 50,
    defaultPercent: 50,
    minLabel: 'Contenção mínima',
    maxLabel: 'Prontidão máxima',
    affectedLabels: ['Estabilidade', 'Aprovação', 'Dívida Pública'],
  },
  {
    id: 'investimento-infra',
    label: 'Investimento em Ferrovias, Portos & Energia',
    pillar: 'sociedade',
    description: 'Aportes públicos e garantias em corredores logísticos e transição energética.',
    valuePercent: 54,
    defaultPercent: 54,
    minLabel: 'Baixo aporte',
    maxLabel: 'Obras em escala',
    affectedLabels: ['PIB', 'Dívida Pública', 'Estabilidade'],
  },
  {
    id: 'rede-social-saude',
    label: 'Frente Social, Saúde & Saneamento',
    pillar: 'sociedade',
    description: 'Cobertura hospitalar, saneamento básico e programas de transferência de renda.',
    valuePercent: 58,
    defaultPercent: 58,
    minLabel: 'Focalização estrita',
    maxLabel: 'Cobertura universal',
    affectedLabels: ['Aprovação', 'Dívida Pública', 'Inflação'],
  },
  {
    id: 'educacao-ciencia',
    label: 'Educação Técnica, Ciência & Inovação',
    pillar: 'sociedade',
    description: 'Ensino profissionalizante, pesquisa nacional e qualificação produtiva.',
    valuePercent: 50,
    defaultPercent: 50,
    minLabel: 'Orçamento base',
    maxLabel: 'Prioridade total',
    affectedLabels: ['PIB', 'Confiança', 'Aprovação'],
  },
  {
    id: 'integracao-mercosul',
    label: 'Integração Comercial Sul-Americana',
    pillar: 'diplomacia',
    description: 'Alinhamento tarifário, câmbio regional e rotas bioceânicas com vizinhos.',
    valuePercent: 55,
    defaultPercent: 55,
    minLabel: 'Bilateral restrito',
    maxLabel: 'Mercado integrado',
    affectedLabels: ['PIB', 'Parceiros', 'Confiança'],
  },
  {
    id: 'tarifas-importacao',
    label: 'Tarifas de Importação & Proteção Local',
    pillar: 'diplomacia',
    description: 'Barreiras aduaneiras para proteger manufatura doméstica ou baratear insumos.',
    valuePercent: 45,
    defaultPercent: 45,
    minLabel: 'Livre comércio',
    maxLabel: 'Protecionismo alto',
    affectedLabels: ['Arrecadação', 'Inflação', 'Parceiros'],
  },
  {
    id: 'diplomacia-verde',
    label: 'Soberania Ambiental & Créditos Verdes',
    pillar: 'diplomacia',
    description: 'Controle amazônico, acordos climáticos e atração de capital sustentável.',
    valuePercent: 52,
    defaultPercent: 52,
    minLabel: 'Exploração flexível',
    maxLabel: 'Pacto climático',
    affectedLabels: ['Confiança', 'Aprovação', 'Estabilidade'],
  },
  {
    id: 'credito-fomento-bndes',
    label: 'Crédito Produtivo & Linhas BNDES',
    pillar: 'economia',
    description: 'Volume de financiamento subsidiado e garantias federais para indústria, agro e PMEs.',
    valuePercent: 50,
    defaultPercent: 50,
    minLabel: 'Crédito restrito',
    maxLabel: 'Fomento amplo',
    affectedLabels: ['PIB', 'Dívida Pública', 'Inflação'],
  },
  {
    id: 'pacto-federativo-estados',
    label: 'Autonomia Federativa & Repasses',
    pillar: 'estado',
    description: 'Parcela de receitas compartilhada diretamente com estados e municípios.',
    valuePercent: 54,
    defaultPercent: 54,
    minLabel: 'Centralizado na União',
    maxLabel: 'Descentralizado',
    affectedLabels: ['Estabilidade', 'Base Congresso', 'Dívida Pública'],
  },
  {
    id: 'previdencia-assistencia',
    label: 'Previdência, Salário & Proteção Laboral',
    pillar: 'sociedade',
    description: 'Regra de reajuste salarial, aposentadorias e encargos trabalhistas formais.',
    valuePercent: 56,
    defaultPercent: 56,
    minLabel: 'Flexibilização',
    maxLabel: 'Valorização máxima',
    affectedLabels: ['Aprovação', 'Dívida Pública', 'PIB'],
  },
  {
    id: 'corredores-logisticos-sul',
    label: 'Aduana Integrada & Corredores Sul-Americanos',
    pillar: 'diplomacia',
    description: 'Integração física, compensação em moeda local e trânsito fronteiriço sem atritos.',
    valuePercent: 52,
    defaultPercent: 52,
    minLabel: 'Controle unilateral',
    maxLabel: 'Corredor aberto',
    affectedLabels: ['PIB', 'Câmbio', 'Parceiros'],
  },
];

export interface PresidentialInspiration {
  id: string;
  label: string;
  instrument: PresidentialInstrument;
  title: string;
  commandText: string;
}

export const PRESIDENTIAL_INSPIRATIONS: PresidentialInspiration[] = [
  {
    id: 'insp-desoneracao',
    label: 'Zerar imposto sobre alimentos e energia',
    instrument: 'medida-provisoria',
    title: 'MP de Alívio Tributário na Cesta Básica e Energia',
    commandText:
      'Reduz a zero alíquotas federais sobre alimentos essenciais e tarifa elétrica industrial por 12 meses para conter inflação e aquecer consumo.',
  },
  {
    id: 'insp-ferrovias',
    label: 'Pacote de ferrovias e portos bioceânicos',
    instrument: 'decreto-autonomo',
    title: 'Decreto de Concessão Ferroviária e Corredor Portuário',
    commandText:
      'Autoriza licitações expressas de ferrovias de carga, amplia investimento em portos e reduz burocracia aduaneira para exportação agrícola.',
  },
  {
    id: 'insp-austeridade',
    label: 'Corte de gastos e âncora fiscal rígida',
    instrument: 'decreto-autonomo',
    title: 'Decreto de Contenção de Despesas e Superávit Primário',
    commandText:
      'Determina corte imediato de 15% nas despesas discricionárias de custeio, auditoria de contratos e meta fiscal rígida junto ao Tesouro.',
  },
  {
    id: 'insp-seguranca',
    label: 'Operação integrada de fronteiras e segurança',
    instrument: 'decreto-intervencao',
    title: 'Ato de Mobilização Nacional de Fronteiras e Segurança',
    commandText:
      'Determina coordenação federal imediata nas fronteiras sul-americanas, reforço policial e combate ao contrabando em cooperação com Justiça.',
  },
  {
    id: 'insp-mercosul',
    label: 'Acordo monetário e comercial com Argentina e Chile',
    instrument: 'tratado-diplomatico',
    title: 'Pacto Comercial e Compensação em Moedas Locais no Cone Sul',
    commandText:
      'Estabelece mecanismo de comércio bilateral com Argentina e Chile sem dependência exclusiva de dólar e reduz tarifas de máquinas e energia.',
  },
  {
    id: 'insp-salario',
    label: 'Valorização do salário mínimo e saneamento',
    instrument: 'projeto-lei',
    title: 'PL de Ganho Real do Salário e Frente Nacional de Saneamento',
    commandText:
      'Institui regra de ganho real para o salário mínimo e redireciona orçamento para obras de saúde básica e saneamento nos municípios.',
  },
];

export interface InterpretedActAnalysis {
  instrument: PresidentialInstrument;
  instrumentLabel: string;
  resolvedTargetSeatId: string;
  resolvedTargetOffice: string;
  resolvedHolderName: string;
  resolvedHolderType: InstitutionalSeat['controllerType'];
  secondarySystems: string[];
  detectedDomains: string[];
  constitutionalRisk: 'Baixo' | 'Moderado' | 'Elevado';
  aiInterpretationSummary: string;
  aiSequentialSteps: string[];
  newsCategory: NewsArticle['category'];
  macroDeltas: Partial<Record<MacroIndicator['id'], number>>;
  indexDeltas: {
    aprovacao: number;
    estabilidade: number;
    confianca: number;
  };
  congressSeatShift: number;
  countryIdToUpgrade?: string;
  policyDeltas: Record<string, number>;
  estimatedImpacts: NewsImpactTag[];
  requiresCongress: boolean;
  awaitsHumanMinister: boolean;
}

function normalizePt(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function hasAny(text: string, words: string[]): boolean {
  return words.some((w) => text.includes(w));
}

function roundTo(val: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(val * factor) / factor;
}

function formatBrSigned(value: number, decimals: number, suffix = ''): string {
  const sign = value > 0 ? '+' : value < 0 ? '-' : '';
  const absFormatted = Math.abs(value).toLocaleString('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${sign}${absFormatted}${suffix}`;
}

export function getInstrumentMeta(instrument: PresidentialInstrument) {
  return (
    PRESIDENTIAL_INSTRUMENTS.find((item) => item.id === instrument) ?? PRESIDENTIAL_INSTRUMENTS[0]
  );
}

export function getFreeActCost(
  instrument: PresidentialInstrument,
  intensity: DirectiveIntensity = 'estrategico'
): number {
  const base = getInstrumentMeta(instrument).baseCost;
  const mult = intensity === 'moderado' ? 0.75 : intensity === 'estruturante' ? 1.4 : 1;
  return Math.max(5, Math.round(base * mult));
}

export function interpretFreePresidentialAct(params: {
  title: string;
  commandText: string;
  instrument: PresidentialInstrument;
  intensity: DirectiveIntensity;
  executionMode: ExecutiveExecutionMode;
  requestedTargetSeatId: string; // 'auto', 'all-cabinet', or explicit seat id
  seats: InstitutionalSeat[];
  blocs: LegislativeBloc[];
  countries: NationSnapshot[];
  budgetAmountBillions?: number;
  deadlineMonths?: number;
}): InterpretedActAnalysis {
  const combinedRaw = `${params.title} ${params.commandText}`.trim();
  const text = normalizePt(combinedRaw);
  const baseScale =
    params.intensity === 'moderado' ? 0.75 : params.intensity === 'estruturante' ? 1.45 : 1;
  const budgetBoost =
    params.budgetAmountBillions && params.budgetAmountBillions > 0
      ? Math.min(1.5, 1 + params.budgetAmountBillions / 120)
      : 1;
  const scale = baseScale * budgetBoost;

  // 1. Detect domains & intent
  const isReduction = hasAny(text, [
    'reduz',
    'corta',
    'cortar',
    'zera',
    'zerar',
    'isencao',
    'isentar',
    'alivio',
    'desoner',
    'diminui',
    'baixar',
    'abate',
  ]);
  const isExpansion = hasAny(text, [
    'aument',
    'amplia',
    'cria',
    'criar',
    'invest',
    'subsid',
    'bolsa',
    'auxilio',
    'obra',
    'pacote',
    'financi',
    'credito',
    'reindustrial',
    'constru',
    'salario',
  ]);

  const hitTax = hasAny(text, [
    'imposto',
    'tributo',
    'aliquota',
    'icms',
    'ipi',
    'pis',
    'cofins',
    'tarifa',
    'cesta',
    'desoner',
    'isencao',
    'arrecad',
  ]);
  const hitAusterity = hasAny(text, [
    'contingencia',
    'corte de gasto',
    'despesa',
    'austeridade',
    'superavit',
    'teto',
    'meta fiscal',
    'auditoria',
    'privatiz',
    'enxug',
  ]);
  const hitInfra = hasAny(text, [
    'porto',
    'aduana',
    'ferrovia',
    'rodovia',
    'estrada',
    'energia',
    'eletric',
    'petroleo',
    'gas',
    'concessao',
    'logistic',
    'infraestrut',
    'obra',
  ]);
  const hitSocial = hasAny(text, [
    'salario',
    'emprego',
    'renda',
    'bolsa',
    'auxilio',
    'saneamento',
    'saude',
    'hospital',
    'sus',
    'educacao',
    'escola',
    'universidade',
    'moradia',
    'habitacao',
    'social',
    'trabalh',
  ]);
  const hitMonetary = hasAny(text, [
    'juros',
    'selic',
    'cambio',
    'dolar',
    'moeda',
    'banco central',
    'reserva',
    'credito',
    'inflacao',
    'liquidez',
  ]);
  const hitSecurityJustice = hasAny(text, [
    'seguranca',
    'policia',
    'fronteira',
    'crime',
    'intervencao',
    'emergencia',
    'justica',
    'stf',
    'corte',
    'constituc',
    'exoner',
    'demit',
    'garantia',
  ]);
  const hitDiplomacy = hasAny(text, [
    'mercosul',
    'acordo',
    'tratado',
    'diplomac',
    'exterior',
    'exporta',
    'importa',
    'comercio exterior',
    'parceir',
    'uniao',
    'cupula',
  ]);
  const hitEnvironmentTech = hasAny(text, [
    'amazonia',
    'floresta',
    'clima',
    'carbono',
    'desmat',
    'meio ambiente',
    'agro',
    'safra',
    'agricult',
    'tecnolog',
    'inteligencia artificial',
    'digital',
    'ciencia',
    'inovacao',
  ]);

  // Match country mention if any
  const mentionedCountry = params.countries.find(
    (c) => c.id !== 'brasil' && text.includes(normalizePt(c.name))
  );

  const detectedDomains: string[] = [];
  if (hitTax) detectedDomains.push('Fiscal & Tributário');
  if (hitAusterity) detectedDomains.push('Disciplina Orçamentária');
  if (hitInfra) detectedDomains.push('Infraestrutura & Logística');
  if (hitSocial) detectedDomains.push('Social, Saúde & Renda');
  if (hitMonetary) detectedDomains.push('Monetário & Câmbio');
  if (hitSecurityJustice) detectedDomains.push('Justiça, Segurança & Poderes');
  if (hitDiplomacy || mentionedCountry) detectedDomains.push('Diplomacia & Comércio');
  if (hitEnvironmentTech) detectedDomains.push('Agro, Clima & Inovação');
  if (detectedDomains.length === 0) {
    detectedDomains.push(
      params.instrument === 'tratado-diplomatico'
        ? 'Diplomacia & Comércio'
        : params.instrument === 'decreto-intervencao'
        ? 'Gestão Executiva & Comando'
        : 'Administração Federal'
    );
  }

  // 2. Auto-resolve target seat when 'auto'
  let autoSeatId = 'seat-min-fazenda';
  if (mentionedCountry) {
    autoSeatId = `seat-pais-${mentionedCountry.id}`;
  } else if (
    params.instrument === 'projeto-lei' ||
    hasAny(text, ['congresso', 'senado', 'camara', 'bancada', 'pec', 'parlamento'])
  ) {
    autoSeatId = 'seat-congresso';
  } else if (hitMonetary && !hitTax) {
    autoSeatId = 'seat-bc';
  } else if (hitAusterity && !hitInfra && !hitSocial) {
    autoSeatId = 'seat-tesouro';
  } else if (hitDiplomacy || params.instrument === 'tratado-diplomatico') {
    autoSeatId = 'seat-min-exterior';
  } else if (hitSecurityJustice || params.instrument === 'decreto-intervencao') {
    autoSeatId = 'seat-min-justica';
  } else if (hitInfra) {
    autoSeatId = 'seat-min-infra';
  }

  const isAllCabinet = params.requestedTargetSeatId === 'all-cabinet';
  const resolvedSeatId =
    params.requestedTargetSeatId &&
    params.requestedTargetSeatId !== 'auto' &&
    params.requestedTargetSeatId !== 'all-cabinet'
      ? params.requestedTargetSeatId
      : autoSeatId;

  const targetSeat =
    params.seats.find((s) => s.id === resolvedSeatId) ??
    params.seats.find((s) => s.id === 'seat-min-fazenda') ??
    params.seats[0];

  const resolvedOfficeTitle = isAllCabinet
    ? 'Conselho de Ministros & Instituições (Ato Global)'
    : targetSeat.officeTitle;
  const resolvedHolderDisplay = isAllCabinet
    ? 'Todo o Gabinete Ministerial (Execução Conjunta)'
    : targetSeat.holderName;

  const isHumanTarget =
    !isAllCabinet &&
    targetSeat.controllerType === 'human' &&
    targetSeat.id !== 'seat-presidencia';
  const awaitsHumanMinister =
    isHumanTarget &&
    params.executionMode === 'coordenado' &&
    params.instrument !== 'projeto-lei' &&
    params.instrument !== 'pronunciamento-oficial';
  const isHumanOverride = isHumanTarget && params.executionMode === 'intervencao-direta';

  // 3. Calculate Democracy 4 policy vectors + macro/index deltas
  const macroDeltas: Partial<Record<MacroIndicator['id'], number>> = {};
  const policyDeltas: Record<string, number> = {};
  let aprovacao = 0;
  let estabilidade = 0;
  let confianca = 0;
  let congressSeatShift = 0;
  let constitutionalRisk: InterpretedActAnalysis['constitutionalRisk'] = 'Baixo';

  const addMacro = (id: MacroIndicator['id'], val: number) => {
    macroDeltas[id] = roundTo((macroDeltas[id] ?? 0) + val, 2);
  };
  const addPolicy = (id: string, val: number) => {
    policyDeltas[id] = Math.round((policyDeltas[id] ?? 0) + val);
  };

  if (hitTax) {
    if (isReduction || !hasAny(text, ['aument', 'eleva', 'novos tribut', 'taxa adicional'])) {
      addMacro('pib', 0.12 * scale);
      addMacro('arrecadacao-publica', -0.06 * scale);
      addMacro('inflacao', -0.08 * scale);
      aprovacao += 3 * scale;
      confianca += 1 * scale;
      addPolicy('imposto-consumo', -6 * scale);
      addPolicy('aliquota-corporativa', -5 * scale);
    } else {
      addMacro('arrecadacao-publica', 0.09 * scale);
      addMacro('pib', -0.06 * scale);
      aprovacao -= 3 * scale;
      confianca -= 1 * scale;
      addPolicy('imposto-consumo', 5 * scale);
      addPolicy('aliquota-corporativa', 5 * scale);
    }
  }

  if (hitAusterity) {
    addMacro('divida-publica', -0.42 * scale);
    addMacro('inflacao', -0.14 * scale);
    confianca += 4 * scale;
    estabilidade += 1 * scale;
    aprovacao -= 1 * scale;
    addPolicy('controle-gastos', 8 * scale);
  }

  if (hitInfra) {
    addMacro('pib', 0.16 * scale);
    addMacro('divida-publica', 0.24 * scale);
    confianca += 2 * scale;
    estabilidade += 1 * scale;
    addPolicy('investimento-infra', 7 * scale);
    if (hasAny(text, ['aduana', 'desburocrat', 'concessao', 'porto'])) {
      addMacro('arrecadacao-publica', 0.05 * scale);
      addPolicy('abertura-aduaneira', 6 * scale);
    }
  }

  if (hitSocial) {
    addMacro('pib', 0.07 * scale);
    addMacro('divida-publica', 0.26 * scale);
    addMacro('inflacao', 0.08 * scale);
    aprovacao += 4 * scale;
    estabilidade += 1 * scale;
    addPolicy('rede-social-saude', 7 * scale);
    if (hasAny(text, ['educac', 'escola', 'universidade', 'tecnic', 'ciencia'])) {
      addPolicy('educacao-ciencia', 6 * scale);
      confianca += 1 * scale;
    }
  }

  if (hitMonetary) {
    if (hasAny(text, ['corte de juros', 'reduzir juros', 'baixar juros', 'reduz selic', 'forcar'])) {
      addMacro('taxa-juros', -0.35 * scale);
      addMacro('pib', 0.09 * scale);
      addMacro('inflacao', 0.16 * scale);
      confianca -= 2 * scale;
      constitutionalRisk = 'Moderado';
      addPolicy('autonomia-bc', -8 * scale);
    } else if (hasAny(text, ['blind', 'reserva', 'valoriz', 'estabiliz', 'cambio', 'dolar'])) {
      addMacro('cotacao-moeda', -0.09 * scale);
      addMacro('inflacao', -0.11 * scale);
      confianca += 3 * scale;
    } else {
      addMacro('cotacao-moeda', -0.05 * scale);
      confianca += 2 * scale;
    }
  }

  if (hitSecurityJustice) {
    estabilidade += 2 * scale;
    aprovacao += 1 * scale;
    addMacro('divida-publica', 0.14 * scale);
    addPolicy('seguranca-fronteiras', 7 * scale);
    if (
      params.instrument === 'decreto-intervencao' ||
      hasAny(text, ['intervencao', 'exoner', 'emergencia', 'estado de sitio'])
    ) {
      constitutionalRisk = 'Elevado';
      estabilidade -= 2 * scale;
      confianca -= 1 * scale;
    }
  }

  if (hitDiplomacy || mentionedCountry || params.instrument === 'tratado-diplomatico') {
    addMacro('pib', 0.09 * scale);
    confianca += 2 * scale;
    addPolicy('integracao-mercosul', 6 * scale);
    if (hasAny(text, ['tarifa de importacao', 'protecion', 'sobretaxa'])) {
      addMacro('arrecadacao-publica', 0.04 * scale);
      addPolicy('tarifas-importacao', 6 * scale);
    }
  }

  if (hitEnvironmentTech) {
    addMacro('pib', 0.08 * scale);
    confianca += 2 * scale;
    aprovacao += 1 * scale;
    addPolicy('diplomacia-verde', 6 * scale);
    addPolicy('educacao-ciencia', 4 * scale);
  }

  // Fallback for totally novel creative commands that didn't hit standard keywords
  if (Object.keys(macroDeltas).length === 0 && aprovacao === 0 && estabilidade === 0) {
    if (params.instrument === 'pronunciamento-oficial') {
      aprovacao += 2.5 * scale;
      estabilidade += 1 * scale;
    } else if (params.instrument === 'projeto-lei') {
      estabilidade += 2 * scale;
      confianca += 1.5 * scale;
      congressSeatShift = Math.max(2, Math.round(3 * scale));
    } else {
      addMacro('pib', 0.07 * scale);
      estabilidade += 1.5 * scale;
      aprovacao += 1.5 * scale;
    }
  }

  if (params.instrument === 'medida-provisoria') {
    constitutionalRisk = constitutionalRisk === 'Elevado' ? 'Elevado' : 'Moderado';
    congressSeatShift += hasAny(text, ['acordo', 'lideranca', 'pacto']) ? 4 : 0;
  }
  if (hasAny(text, ['articul', 'coaliz', 'lideranca', 'base', 'bancada', 'acordo politico'])) {
    congressSeatShift = Math.max(congressSeatShift, Math.round(6 * scale));
  }

  if (isHumanOverride) {
    estabilidade -= 2;
    constitutionalRisk = 'Elevado';
  }

  const roundInt = (val: number) => (val === 0 ? 0 : val > 0 ? Math.max(1, Math.round(val)) : Math.min(-1, Math.round(val)));

  const roundedIndices = {
    aprovacao: roundInt(aprovacao),
    estabilidade: roundInt(estabilidade),
    confianca: roundInt(confianca),
  };

  // News category selection
  const newsCategory: NewsArticle['category'] =
    hitDiplomacy || mentionedCountry || params.instrument === 'tratado-diplomatico'
      ? 'Diplomacia'
      : hitTax || hitAusterity || hitInfra || hitMonetary
      ? 'Economia'
      : hitSocial || params.instrument === 'pronunciamento-oficial'
      ? 'Sociedade'
      : 'Institucional';

  const secondarySystems = Array.from(
    new Set([
      'Presidência',
      targetSeat.institutionLabel,
      ...(Object.keys(macroDeltas).length > 0 ? ['Economia', 'Panorama Nacional'] : []),
      ...(hitMonetary ? ['Banco Central'] : []),
      ...(hitTax || hitAusterity ? ['Tesouro Nacional'] : []),
      ...(params.instrument === 'medida-provisoria' ||
      params.instrument === 'projeto-lei' ||
      congressSeatShift > 0
        ? ['Congresso Nacional']
        : []),
      ...(constitutionalRisk !== 'Baixo' ? ['Poder Judiciário'] : []),
      ...(mentionedCountry || params.instrument === 'tratado-diplomatico' ? ['Países'] : []),
      'Notícias',
    ])
  );

  // Build readable Impact tags
  const estimatedImpacts: NewsImpactTag[] = [];
  if (macroDeltas.pib) {
    estimatedImpacts.push({
      label: 'PIB',
      delta: formatBrSigned(macroDeltas.pib, 2, ' tri'),
      tone: macroDeltas.pib > 0 ? 'positive' : 'negative',
    });
  }
  if (macroDeltas.inflacao) {
    estimatedImpacts.push({
      label: 'Inflação',
      delta: formatBrSigned(macroDeltas.inflacao, 2, '%'),
      tone: macroDeltas.inflacao < 0 ? 'positive' : 'negative',
    });
  }
  if (macroDeltas['divida-publica']) {
    estimatedImpacts.push({
      label: 'Dívida Pública',
      delta: formatBrSigned(macroDeltas['divida-publica'], 2, ' p.p.'),
      tone: macroDeltas['divida-publica'] < 0 ? 'positive' : 'negative',
    });
  }
  if (macroDeltas['arrecadacao-publica']) {
    estimatedImpacts.push({
      label: 'Arrecadação',
      delta: formatBrSigned(macroDeltas['arrecadacao-publica'], 2, ' tri'),
      tone: macroDeltas['arrecadacao-publica'] > 0 ? 'positive' : 'negative',
    });
  }
  if (macroDeltas['cotacao-moeda']) {
    estimatedImpacts.push({
      label: 'Câmbio',
      delta: formatBrSigned(macroDeltas['cotacao-moeda'], 2),
      tone: macroDeltas['cotacao-moeda'] < 0 ? 'positive' : 'negative',
    });
  }
  if (macroDeltas['taxa-juros']) {
    estimatedImpacts.push({
      label: 'Juros',
      delta: formatBrSigned(macroDeltas['taxa-juros'], 2, ' p.p.'),
      tone: macroDeltas['taxa-juros'] < 0 ? 'positive' : 'neutral',
    });
  }
  if (roundedIndices.aprovacao !== 0) {
    estimatedImpacts.push({
      label: 'Aprovação',
      delta: `${roundedIndices.aprovacao > 0 ? '+' : ''}${roundedIndices.aprovacao}%`,
      tone: roundedIndices.aprovacao > 0 ? 'positive' : 'negative',
    });
  }
  if (roundedIndices.confianca !== 0) {
    estimatedImpacts.push({
      label: 'Confiança',
      delta: `${roundedIndices.confianca > 0 ? '+' : ''}${roundedIndices.confianca} p.p.`,
      tone: roundedIndices.confianca > 0 ? 'positive' : 'negative',
    });
  }
  if (roundedIndices.estabilidade !== 0) {
    estimatedImpacts.push({
      label: 'Estabilidade',
      delta: `${roundedIndices.estabilidade > 0 ? '+' : ''}${roundedIndices.estabilidade}%`,
      tone: roundedIndices.estabilidade > 0 ? 'positive' : 'negative',
    });
  }
  if (congressSeatShift > 0) {
    estimatedImpacts.push({
      label: 'Base Congresso',
      delta: `+${congressSeatShift} cadeiras`,
      tone: 'positive',
    });
  }

  const instrumentMeta = getInstrumentMeta(params.instrument);
  const domainText = detectedDomains.join(' + ');

  const clauseSuffix = [
    params.budgetAmountBillions && params.budgetAmountBillions > 0
      ? `com dotação de R$ ${params.budgetAmountBillions} bi`
      : null,
    params.deadlineMonths && params.deadlineMonths > 0
      ? `prazo de ${params.deadlineMonths} meses`
      : null,
  ]
    .filter(Boolean)
    .join(' e ');

  const aiInterpretationSummary = awaitsHumanMinister
    ? `A IA classificou o ato (${instrumentMeta.shortLabel}) no eixo ${domainText}${
        clauseSuffix ? ` (${clauseSuffix})` : ''
      } e preparou o parecer técnico para despacho presencial de ${targetSeat.holderName} (jogador real) em ${targetSeat.officeTitle}.`
    : isHumanOverride
    ? `A IA enquadrou o ato em ${domainText}${
        clauseSuffix ? ` (${clauseSuffix})` : ''
      } sob autoridade máxima do Planalto: vigência imediata sobre ${targetSeat.officeTitle}, sobrepondo a autonomia de ${targetSeat.holderName} (-2% Estabilidade).`
    : isAllCabinet
    ? `A IA interpretou "${params.title || 'Diretriz Global'}" nos vetores de ${domainText}${
        clauseSuffix ? ` (${clauseSuffix})` : ''
      } e disparou execução coordenada simultânea para todos os ministérios e órgãos econômicos.`
    : `A IA interpretou "${params.title || 'Diretriz Presidencial'}" nos vetores de ${domainText}${
        clauseSuffix ? ` (${clauseSuffix})` : ''
      }, assumiu a execução sequencial em ${targetSeat.officeTitle} (${targetSeat.holderName}) e propagou os reflexos aos indicadores nacionais.`;

  const aiSequentialSteps: string[] = awaitsHumanMinister
    ? [
        `1. Planalto assina ${instrumentMeta.label} no Diário Oficial.`,
        `2. IA Jurídica e Econômica interpreta os efeitos em ${domainText} (risco constitucional: ${constitutionalRisk}).`,
        `3. Minuta encaminhada à Caixa de Despachos de ${targetSeat.holderName} (Jogador Real) para execução ou ressalva.`,
      ]
    : isHumanOverride
    ? [
        `1. Presidência invoca autoridade direta suprema (${instrumentMeta.shortLabel}).`,
        `2. IA converte os comandos em vetores imediatos (${domainText}) sem aguardar parecer do titular.`,
        `3. Gabinete de ${targetSeat.holderName} é notificado e imprensa repercute o atrito institucional.`,
      ]
    : [
        `1. Presidência publica ${instrumentMeta.label} em ${domainText}${
          clauseSuffix ? ` (${clauseSuffix})` : ''
        }.`,
        `2. ${resolvedHolderDisplay} interpreta os termos e edita portaria operacional imediata.`,
        Object.keys(policyDeltas).length > 0
          ? `3. Alavancas de Estado (${Object.keys(policyDeltas).length} políticas) e gráficos macroeconômicos são recalibrados.`
          : `3. Indicadores nacionais e bancadas reagem automaticamente ao novo rumo executivo.`,
        `4. Imprensa e órgãos de controle (BC/Tesouro/Congresso) publicam boletins ilustrados de consequência.`,
      ];

  const baseSeats = params.blocs.find((b) => b.id === 'bloc-1')?.seats ?? 214;
  const totalSeats = params.blocs.reduce((sum, b) => sum + b.seats, 0) || 513;
  const simpleMajority = Math.floor(totalSeats / 2) + 1;
  const requiresCongress =
    params.instrument === 'projeto-lei' && baseSeats < simpleMajority;

  return {
    instrument: params.instrument,
    instrumentLabel: instrumentMeta.label,
    resolvedTargetSeatId: isAllCabinet ? 'all-cabinet' : targetSeat.id,
    resolvedTargetOffice: resolvedOfficeTitle,
    resolvedHolderName: resolvedHolderDisplay,
    resolvedHolderType: isAllCabinet ? 'ai' : targetSeat.controllerType,
    secondarySystems,
    detectedDomains,
    constitutionalRisk,
    aiInterpretationSummary,
    aiSequentialSteps,
    newsCategory,
    macroDeltas,
    indexDeltas: roundedIndices,
    congressSeatShift,
    countryIdToUpgrade: mentionedCountry?.id,
    policyDeltas,
    estimatedImpacts,
    requiresCongress,
    awaitsHumanMinister,
  };
}
