import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyPolicyLeverAdjustment,
  executeSupremePresidentialAction,
  getDirectiveCost,
  getLegislativeQuorumSummary,
  issueFreePresidentialAct,
  issuePresidentialDirective,
  normalizeMinistryBudgetShares,
  previewDirectiveConsequences,
  resolveCabinetDispatch,
  setPresidentialPlan,
  updateCustomDoctrine,
  updateMinistryConfig,
} from './presidentialEngine';
import { INITIAL_POLICY_LEVERS, interpretFreePresidentialAct } from './decreeInterpreter';
import { attachNewsImage, resolveNewsImage } from './newsImageHelper';
import {
  BRASIL_MACRO_INDICATORS,
  LEGISLATIVE_BLOCS,
  SOUTH_AMERICA_COUNTRIES,
} from '../data/southAmericaData';
import type {
  GovernmentIndex,
  InstitutionalSeat,
  PresidentialState,
} from '../types/simulation';

const BASE_INDICES: GovernmentIndex[] = [
  { id: 'aprovacao', label: 'Aprovação Popular', valuePercent: 56, delta: '+2% base', color: '#10B981' },
  { id: 'estabilidade', label: 'Estabilidade Institucional', valuePercent: 78, delta: 'Sólida', color: '#2563EB' },
  { id: 'base-congresso', label: 'Base no Congresso', valuePercent: 42, delta: '214 / 513', color: '#F59E0B' },
  { id: 'confianca-mercado', label: 'Confiança Econômica', valuePercent: 64, delta: '+1,4 p.p.', color: '#0EA5E9' },
];

const BASE_SEATS: InstitutionalSeat[] = [
  {
    id: 'seat-presidencia',
    officeTitle: 'Presidência da República',
    institutionLabel: 'Poder Executivo',
    scope: 'executivo',
    linkedPage: 'presidencia',
    controllerType: 'human',
    holderName: 'Henrique Vasconcelos',
    aiDefaultName: 'Conselho (IA)',
    aiProfileTitle: 'IA Executiva',
    aiPriority: 'Coordenação',
    updatedAtLabel: 'Fundador',
  },
  {
    id: 'seat-min-fazenda',
    officeTitle: 'Ministério da Fazenda e Planejamento',
    institutionLabel: 'Gabinete Ministerial',
    scope: 'executivo',
    linkedPage: 'presidencia',
    controllerType: 'human',
    holderName: 'Marina Costa',
    aiDefaultName: 'Eduardo Alencar (IA)',
    aiProfileTitle: 'IA Fiscalista',
    aiPriority: 'Equilíbrio fiscal',
    updatedAtLabel: 'Nomeada',
  },
  {
    id: 'seat-congresso',
    officeTitle: 'Presidência do Congresso Nacional',
    institutionLabel: 'Poder Legislativo',
    scope: 'instituicao',
    linkedPage: 'congresso',
    controllerType: 'ai',
    holderName: 'Sen. Rodrigo Magalhães (IA)',
    aiDefaultName: 'Sen. Rodrigo Magalhães (IA)',
    aiProfileTitle: 'IA Parlamentar',
    aiPriority: 'Pauta legislativa',
    updatedAtLabel: 'Ano 1',
  },
  {
    id: 'seat-bc',
    officeTitle: 'Presidência do Banco Central',
    institutionLabel: 'Autoridade Monetária',
    scope: 'instituicao',
    linkedPage: 'banco-central',
    controllerType: 'ai',
    holderName: 'Dr. Gustavo Meirelles (IA)',
    aiDefaultName: 'Dr. Gustavo Meirelles (IA)',
    aiProfileTitle: 'IA Monetária',
    aiPriority: 'Âncora de inflação',
    updatedAtLabel: 'Ano 1',
  },
  {
    id: 'seat-pais-argentina',
    officeTitle: 'Chefia de Estado — Argentina',
    institutionLabel: 'Cone Sul · Buenos Aires',
    scope: 'pais',
    linkedPage: 'paises',
    linkedCountryId: 'argentina',
    controllerType: 'ai',
    holderName: 'Mateo Álvarez (IA)',
    aiDefaultName: 'Mateo Álvarez (IA)',
    aiProfileTitle: 'IA Regional',
    aiPriority: 'Estabilização cambial',
    updatedAtLabel: 'Ano 1',
  },
];

const BASE_PRESIDENCY_STATE: PresidentialState = {
  activePlanId: 'estabilidade-fiscal',
  politicalCapital: 100,
  maxPoliticalCapital: 100,
  simulationEpochIso: '2026-11-27T00:00:00.000Z',
  lastProcessedMonthIndex: 0,
  cycleLabel: 'Ano 1 · Jan (T1)',
  directives: [],
  ministryConfigs: [
    {
      seatId: 'seat-min-fazenda',
      budgetSharePercent: 30,
      autonomyMode: 'ia-autonoma',
      strategicGoal: 'Meta primária equilibrada',
      readinessScore: 84,
    },
    {
      seatId: 'seat-min-exterior',
      budgetSharePercent: 18,
      autonomyMode: 'ia-autonoma',
      strategicGoal: 'Acordos no Cone Sul',
      readinessScore: 80,
    },
    {
      seatId: 'seat-min-justica',
      budgetSharePercent: 22,
      autonomyMode: 'ia-autonoma',
      strategicGoal: 'Segurança institucional',
      readinessScore: 79,
    },
    {
      seatId: 'seat-min-infra',
      budgetSharePercent: 30,
      autonomyMode: 'ia-autonoma',
      strategicGoal: 'Corredores ferroviários',
      readinessScore: 82,
    },
  ],
  policyLevers: INITIAL_POLICY_LEVERS,
  cabinetDispatches: [],
  extraSecretariats: [],
};

test('getLegislativeQuorumSummary calculates majority and PEC gaps accurately', () => {
  const summary = getLegislativeQuorumSummary(214, 513);
  assert.equal(summary.simpleMajority, 257);
  assert.equal(summary.constitutionalQuorum, 308);
  assert.equal(summary.votesNeededForMajority, 43);
  assert.equal(summary.votesNeededForPec, 94);
  assert.equal(summary.majorityStatus, 'Articulação necessária');
});

test('normalizeMinistryBudgetShares preserves 100% total across ministries', () => {
  const updated = normalizeMinistryBudgetShares(
    BASE_PRESIDENCY_STATE.ministryConfigs,
    'seat-min-fazenda',
    40
  );
  const sum = updated.reduce((acc, item) => acc + item.budgetSharePercent, 0);
  assert.equal(sum, 100);
  assert.equal(updated.find((m) => m.seatId === 'seat-min-fazenda')?.budgetSharePercent, 40);
});

test('decreto-executivo updates macro indicators series, indices, and emits illustrated Presidential + AI reaction news', () => {
  const res = issuePresidentialDirective({
    state: BASE_PRESIDENCY_STATE,
    seats: BASE_SEATS,
    indices: BASE_INDICES,
    indicators: BRASIL_MACRO_INDICATORS,
    blocs: LEGISLATIVE_BLOCS,
    countries: SOUTH_AMERICA_COUNTRIES,
    directive: {
      kind: 'decreto-executivo',
      decreeFocusId: 'desburocratizacao-portuaria',
      targetSeatId: 'seat-min-fazenda',
      title: 'Decreto de Desembaraço Portuário Rápido',
      summary: 'Reduz tempo de liberação aduaneira nos terminais.',
    },
    presidentName: 'Henrique Vasconcelos',
  });

  assert.equal(res.ok, true);
  assert.equal(res.state.politicalCapital, 80);
  const pib = res.indicators.find((i) => i.id === 'pib');
  assert.equal(pib?.series.length, BRASIL_MACRO_INDICATORS[0].series.length + 1);
  assert.equal(pib?.value, 'R$ 10,99 tri');
  assert.equal(res.bulletins.length, 2);
  assert.ok(res.bulletins.some((b) => b.origin === 'presidencia'));
  assert.ok(res.bulletins.some((b) => b.origin === 'ia'));
  assert.ok(res.bulletins.every((b) => Boolean(b.imageUrl) && (b.affectedSystems?.length ?? 0) >= 2));
});

test('articulacao-politica transfers Congressional seats across blocs and updates Base no Congresso', () => {
  const res = issuePresidentialDirective({
    state: BASE_PRESIDENCY_STATE,
    seats: BASE_SEATS,
    indices: BASE_INDICES,
    indicators: BRASIL_MACRO_INDICATORS,
    blocs: LEGISLATIVE_BLOCS,
    countries: SOUTH_AMERICA_COUNTRIES,
    directive: {
      kind: 'articulacao-politica',
      targetSeatId: 'seat-congresso',
      title: 'Pacto de Lideranças Regionais',
      summary: 'Amplia base governista para reformas econômicas.',
    },
    presidentName: 'Henrique Vasconcelos',
  });

  assert.equal(res.ok, true);
  const baseBloc = res.blocs.find((b) => b.id === 'bloc-1');
  assert.equal(baseBloc?.seats, 219);
  const baseIdx = res.indices.find((i) => i.id === 'base-congresso');
  assert.equal(baseIdx?.delta, '219 / 513');
  assert.equal(res.bulletins.length, 2);
});

test('setPresidentialPlan and updateMinistryConfig modify human seats directly with balanced consequences and news', () => {
  const planRes = setPresidentialPlan(
    BASE_PRESIDENCY_STATE,
    BASE_INDICES,
    BASE_SEATS,
    'pacto-social',
    'Henrique Vasconcelos'
  );
  assert.equal(planRes.state.activePlanId, 'pacto-social');
  assert.equal(planRes.indices.find((i) => i.id === 'aprovacao')?.valuePercent, 58);
  assert.equal(planRes.bulletins.length, 2);

  const minRes = updateMinistryConfig(
    planRes.state,
    BASE_SEATS,
    planRes.indices,
    'seat-min-fazenda',
    {
      autonomyMode: 'supervisao-presidencial',
      budgetSharePercent: 35,
      strategicGoal: 'Superávit com desoneração produtiva',
    },
    'Henrique Vasconcelos'
  );
  const updatedMin = minRes.state.ministryConfigs.find((m) => m.seatId === 'seat-min-fazenda');
  assert.equal(updatedMin?.autonomyMode, 'supervisao-presidencial');
  assert.equal(updatedMin?.strategicGoal, 'Superávit com desoneração produtiva');
  assert.equal(minRes.indices.find((i) => i.id === 'confianca-mercado')?.valuePercent, 65);
  assert.equal(minRes.indices.find((i) => i.id === 'estabilidade')?.valuePercent, 77);
  assert.ok(minRes.bulletins.length >= 2);
});

test('directive intensity scales costs and macro impacts while preview matches consequences', () => {
  assert.equal(getDirectiveCost('decreto-executivo', 'moderado'), 14);
  assert.equal(getDirectiveCost('decreto-executivo', 'estrategico'), 20);
  assert.equal(getDirectiveCost('decreto-executivo', 'estruturante'), 28);

  const preview = previewDirectiveConsequences({
    seats: BASE_SEATS,
    blocs: LEGISLATIVE_BLOCS,
    countries: SOUTH_AMERICA_COUNTRIES,
    directive: {
      kind: 'decreto-executivo',
      decreeFocusId: 'estabilizacao-cambial',
      intensity: 'estruturante',
      executionMode: 'intervencao-direta',
      targetSeatId: 'seat-min-fazenda',
    },
  });

  assert.equal(preview.cost, 28);
  assert.equal(preview.isHumanOverride, true);
  assert.ok(preview.estimatedImpacts.some((t) => t.label === 'Atrito Direto (Titular Real)'));

  const res = issuePresidentialDirective({
    state: BASE_PRESIDENCY_STATE,
    seats: BASE_SEATS,
    indices: BASE_INDICES,
    indicators: BRASIL_MACRO_INDICATORS,
    blocs: LEGISLATIVE_BLOCS,
    countries: SOUTH_AMERICA_COUNTRIES,
    directive: {
      kind: 'decreto-executivo',
      decreeFocusId: 'estabilizacao-cambial',
      intensity: 'estruturante',
      executionMode: 'intervencao-direta',
      targetSeatId: 'seat-min-fazenda',
      title: 'Blindagem Cambial de Emergência',
      summary: 'Intervenção direta estruturante no câmbio.',
    },
    presidentName: 'Henrique Vasconcelos',
  });

  assert.equal(res.ok, true);
  assert.equal(res.directive?.status, 'em-vigor');
  assert.equal(res.state.politicalCapital, 72);
  // Estabilidade had direct override friction (-2%)
  assert.equal(res.indices.find((i) => i.id === 'estabilidade')?.valuePercent, 76);
  const fx = res.indicators.find((i) => i.id === 'cotacao-moeda');
  assert.equal(fx?.value, 'R$ 4,88 / US$ 1');
});

test('coordinated execution waits for real player while direct execution applies immediately', () => {
  const coordRes = issuePresidentialDirective({
    state: BASE_PRESIDENCY_STATE,
    seats: BASE_SEATS,
    indices: BASE_INDICES,
    indicators: BRASIL_MACRO_INDICATORS,
    blocs: LEGISLATIVE_BLOCS,
    countries: SOUTH_AMERICA_COUNTRIES,
    directive: {
      kind: 'diretriz-ministerial',
      intensity: 'moderado',
      executionMode: 'coordenado',
      targetSeatId: 'seat-min-fazenda',
      title: 'Revisão de Despesas Discricionárias',
      summary: 'Aguardando despacho da ministra titular.',
    },
    presidentName: 'Henrique Vasconcelos',
  });

  assert.equal(coordRes.ok, true);
  assert.equal(coordRes.directive?.status, 'aguardando-titular');
  assert.equal(coordRes.indices.find((i) => i.id === 'estabilidade')?.valuePercent, 79);
});

test('proposta-congresso approves directly when Congressional majority is formed', () => {
  const majorityBlocs = LEGISLATIVE_BLOCS.map((bloc) => {
    if (bloc.id === 'bloc-1') return { ...bloc, seats: 262 };
    if (bloc.id === 'bloc-2') return { ...bloc, seats: 140 };
    return { ...bloc, seats: 111 };
  });

  const res = issuePresidentialDirective({
    state: BASE_PRESIDENCY_STATE,
    seats: BASE_SEATS,
    indices: BASE_INDICES,
    indicators: BRASIL_MACRO_INDICATORS,
    blocs: majorityBlocs,
    countries: SOUTH_AMERICA_COUNTRIES,
    directive: {
      kind: 'proposta-congresso',
      intensity: 'estrategico',
      executionMode: 'intervencao-direta',
      targetSeatId: 'seat-congresso',
      title: 'Marco de Concessões Ferroviárias',
      summary: 'Aprovação em plenário com maioria consolidada.',
    },
    presidentName: 'Henrique Vasconcelos',
  });

  assert.equal(res.ok, true);
  assert.equal(res.directive?.status, 'em-vigor');
  assert.equal(res.indices.find((i) => i.id === 'confianca-mercado')?.valuePercent, 66);
});

test('attachNewsImage resolves distinct editorial images for every news category', () => {
  const econ = attachNewsImage({
    id: 'n1',
    title: 'Portos registram recorde',
    category: 'Economia',
    publishedLabel: 'Hoje',
    sourceDesk: 'Tesouro',
    summary: 'Fluxo de cargas sobe.',
    body: 'Detalhes.',
  });
  const bcAi = resolveNewsImage({
    category: 'Institucional',
    origin: 'ia',
    title: 'Banco Central reage ao ajuste fiscal',
    actorLabel: 'Banco Central (IA)',
  });
  assert.ok(econ.imageUrl && econ.imageUrl.length > 0);
  assert.ok(bcAi.src.length > 0);
  assert.notEqual(econ.imageUrl, bcAi.src);
});

test('interpretFreePresidentialAct auto-routes AI decrees and sequentially executes them', () => {
  const aiSeats = BASE_SEATS.map((s) =>
    s.id === 'seat-min-fazenda' ? { ...s, controllerType: 'ai' as const, holderName: 'Eduardo Alencar (IA)' } : s
  );

  const analysis = interpretFreePresidentialAct({
    title: 'Zerar tributo sobre alimentos e ferrovias',
    commandText: 'Reduz impostos da cesta básica e autoriza concessão de ferrovias portuárias.',
    instrument: 'decreto-autonomo',
    intensity: 'estruturante',
    executionMode: 'coordenado',
    requestedTargetSeatId: 'auto',
    seats: aiSeats,
    blocs: LEGISLATIVE_BLOCS,
    countries: SOUTH_AMERICA_COUNTRIES,
  });

  assert.ok(analysis.detectedDomains.includes('Fiscal & Tributário'));
  assert.ok(analysis.detectedDomains.includes('Infraestrutura & Logística'));
  assert.equal(analysis.awaitsHumanMinister, false);

  const issued = issueFreePresidentialAct({
    state: BASE_PRESIDENCY_STATE,
    seats: aiSeats,
    indices: BASE_INDICES,
    indicators: BRASIL_MACRO_INDICATORS,
    blocs: LEGISLATIVE_BLOCS,
    countries: SOUTH_AMERICA_COUNTRIES,
    act: {
      title: 'Zerar tributo sobre alimentos e ferrovias',
      commandText: 'Reduz impostos da cesta básica e autoriza concessão de ferrovias portuárias.',
      instrument: 'decreto-autonomo',
      intensity: 'estruturante',
      executionMode: 'coordenado',
      targetSeatId: 'auto',
    },
    presidentName: 'Henrique Vasconcelos',
  });

  assert.equal(issued.ok, true);
  assert.equal(issued.dispatchItem?.status, 'executado-ia');
  assert.ok((issued.dispatchItem?.aiSequentialSteps.length ?? 0) >= 3);
  assert.equal(issued.bulletins.length, 2);
});

test('free act routed to human minister awaits cabinet decision and supports execute or Planalto override', () => {
  const routed = issueFreePresidentialAct({
    state: BASE_PRESIDENCY_STATE,
    seats: BASE_SEATS, // seat-min-fazenda is human Marina Costa
    indices: BASE_INDICES,
    indicators: BRASIL_MACRO_INDICATORS,
    blocs: LEGISLATIVE_BLOCS,
    countries: SOUTH_AMERICA_COUNTRIES,
    act: {
      title: 'Pacote de Reforma Tributária Operacional',
      commandText: 'Reduz imposto industrial e simplifica alíquotas aduaneiras.',
      instrument: 'ordem-ministerial',
      intensity: 'estrategico',
      executionMode: 'coordenado',
      targetSeatId: 'seat-min-fazenda',
    },
    presidentName: 'Henrique Vasconcelos',
  });

  assert.equal(routed.ok, true);
  assert.equal(routed.directive?.status, 'aguardando-titular');
  assert.equal(routed.dispatchItem?.status, 'aguardando-titular');
  const pibBefore = routed.indicators.find((i) => i.id === 'pib')?.numericValue;
  assert.equal(pibBefore, 10850); // deferred until minister executes or Planalto overrides

  const resolved = resolveCabinetDispatch({
    state: routed.state,
    seats: BASE_SEATS,
    indices: routed.indices,
    indicators: routed.indicators,
    blocs: routed.blocs,
    countries: routed.countries,
    dispatchId: routed.dispatchItem!.id,
    action: 'avocar-planalto',
    presidentName: 'Henrique Vasconcelos',
  });

  assert.equal(resolved.ok, true);
  assert.equal(resolved.state.cabinetDispatches[0].status, 'avocado-planalto');
  assert.equal(resolved.state.directives[0].status, 'em-vigor');
  const pibAfter = resolved.indicators.find((i) => i.id === 'pib')?.numericValue ?? 0;
  assert.ok(pibAfter > 10850);
});

test('Democracy 4 policy lever adjustment and supreme presidential actions mutate state and generate news', () => {
  const leverRes = applyPolicyLeverAdjustment({
    state: BASE_PRESIDENCY_STATE,
    seats: BASE_SEATS,
    indices: BASE_INDICES,
    indicators: BRASIL_MACRO_INDICATORS,
    leverId: 'controle-gastos',
    targetPercent: 74,
    presidentName: 'Henrique Vasconcelos',
  });

  assert.equal(leverRes.ok, true);
  assert.equal(
    leverRes.state.policyLevers.find((l) => l.id === 'controle-gastos')?.valuePercent,
    74
  );
  assert.equal(leverRes.bulletins.length, 2);

  const supremeRes = executeSupremePresidentialAction({
    state: leverRes.state,
    seats: BASE_SEATS,
    indices: leverRes.indices,
    indicators: leverRes.indicators,
    blocs: LEGISLATIVE_BLOCS,
    actionId: 'criar-secretaria',
    customLabel: 'Secretaria de Defesa Cibernética Nacional',
    presidentName: 'Henrique Vasconcelos',
  });

  assert.equal(supremeRes.ok, true);
  assert.ok(
    supremeRes.state.extraSecretariats?.includes('Secretaria de Defesa Cibernética Nacional')
  );
  assert.equal(supremeRes.bulletins.length, 2);
});

test('open custom doctrine, all-cabinet routing with budget/deadline, new policy levers, and new supreme prerogatives work end-to-end', () => {
  const doctrineRes = updateCustomDoctrine({
    state: BASE_PRESIDENCY_STATE,
    indices: BASE_INDICES,
    seats: BASE_SEATS,
    title: 'Soberania Produtiva & Crédito Aberto',
    notes: 'Rumo aberto focado em infraestrutura logística e energia limpa.',
    presidentName: 'Henrique Vasconcelos',
  });
  assert.equal(doctrineRes.state.customDoctrineTitle, 'Soberania Produtiva & Crédito Aberto');
  assert.equal(doctrineRes.bulletins.length, 2);

  const multiCabinetAct = issueFreePresidentialAct({
    state: doctrineRes.state,
    seats: BASE_SEATS,
    indices: doctrineRes.indices,
    indicators: BRASIL_MACRO_INDICATORS,
    blocs: LEGISLATIVE_BLOCS,
    countries: SOUTH_AMERICA_COUNTRIES,
    act: {
      title: 'Plano Nacional Integrado de Ferrovias e Crédito',
      commandText: 'Autoriza corredores ferroviários e linhas produtivas em todos os ministérios.',
      instrument: 'decreto-autonomo',
      intensity: 'estrategico',
      executionMode: 'intervencao-direta',
      targetSeatId: 'all-cabinet',
      budgetAmountBillions: 40,
      deadlineMonths: 18,
    },
    presidentName: 'Henrique Vasconcelos',
  });
  assert.equal(multiCabinetAct.ok, true);
  assert.equal(multiCabinetAct.state.directives[0]?.budgetAmountBillions, 40);
  assert.equal(multiCabinetAct.state.directives[0]?.deadlineMonths, 18);
  assert.equal(
    multiCabinetAct.state.directives[0]?.targetLabel,
    'Conselho de Ministros & Instituições (Ato Global)'
  );

  const bndesLever = applyPolicyLeverAdjustment({
    state: multiCabinetAct.state,
    seats: BASE_SEATS,
    indices: multiCabinetAct.indices,
    indicators: multiCabinetAct.indicators,
    leverId: 'credito-fomento-bndes',
    targetPercent: 72,
    presidentName: 'Henrique Vasconcelos',
  });
  assert.equal(bndesLever.ok, true);
  assert.equal(
    bndesLever.state.policyLevers.find((l) => l.id === 'credito-fomento-bndes')?.valuePercent,
    72
  );

  const speechRes = executeSupremePresidentialAction({
    state: bndesLever.state,
    seats: BASE_SEATS,
    indices: bndesLever.indices,
    indicators: bndesLever.indicators,
    blocs: LEGISLATIVE_BLOCS,
    actionId: 'pronunciamento-cadeia',
    customLabel: 'Pacto pela Reindustrialização e Estabilidade',
    presidentName: 'Henrique Vasconcelos',
  });
  assert.equal(speechRes.ok, true);
  assert.equal(speechRes.bulletins.length, 2);

  const creditRes = executeSupremePresidentialAction({
    state: speechRes.state,
    seats: BASE_SEATS,
    indices: speechRes.indices,
    indicators: speechRes.indicators,
    blocs: LEGISLATIVE_BLOCS,
    actionId: 'credito-emergencial',
    presidentName: 'Henrique Vasconcelos',
  });
  assert.equal(creditRes.ok, true);
  assert.equal(creditRes.bulletins.length, 2);
});

