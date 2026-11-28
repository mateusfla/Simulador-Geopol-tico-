import test from 'node:test';
import assert from 'node:assert/strict';
import {
  executeCentralBankOperation,
  executeJudicialRuling,
  executeLegislativeFloorAction,
  executeTreasuryOperation,
  INITIAL_CONGRESSIONAL_BILLS,
  INITIAL_FINANCIAL_SYSTEM_STATE,
  INITIAL_JUDICIAL_CASES,
} from './financialSystemEngine';
import { INITIAL_POLICY_LEVERS } from './decreeInterpreter';
import {
  BRASIL_MACRO_INDICATORS,
  LEGISLATIVE_BLOCS,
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
    id: 'seat-tesouro',
    officeTitle: 'Secretaria do Tesouro Nacional',
    institutionLabel: 'Finanças Públicas',
    scope: 'instituicao',
    linkedPage: 'tesouro',
    controllerType: 'ai',
    holderName: 'Dra. Beatriz Monteiro (IA)',
    aiDefaultName: 'Dra. Beatriz Monteiro (IA)',
    aiProfileTitle: 'IA Fiscal',
    aiPriority: 'Sustentabilidade da dívida',
    updatedAtLabel: 'Ano 1',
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
    id: 'seat-judiciario',
    officeTitle: 'Presidência da Corte Constitucional',
    institutionLabel: 'Poder Judiciário',
    scope: 'instituicao',
    linkedPage: 'judiciario',
    controllerType: 'ai',
    holderName: 'Min. Cláudia Silveira (IA)',
    aiDefaultName: 'Min. Cláudia Silveira (IA)',
    aiProfileTitle: 'IA Constitucional',
    aiPriority: 'Previsibilidade jurídica',
    updatedAtLabel: 'Ano 1',
  },
];

const BASE_STATE: PresidentialState = {
  activePlanId: 'estabilidade-fiscal',
  politicalCapital: 100,
  maxPoliticalCapital: 100,
  simulationEpochIso: '2026-11-27T00:00:00.000Z',
  lastProcessedMonthIndex: 0,
  cycleLabel: 'Ano 1 · Jan (T1)',
  directives: [],
  ministryConfigs: [],
  policyLevers: INITIAL_POLICY_LEVERS,
  cabinetDispatches: [],
  extraSecretariats: [],
  financialSystem: INITIAL_FINANCIAL_SYSTEM_STATE,
  congressionalBills: INITIAL_CONGRESSIONAL_BILLS,
  judicialCases: INITIAL_JUDICIAL_CASES,
};

test('Central Bank Selic cut, FX swap, compulsory reserve, and monetary issuance update financial state and macro series', () => {
  const selicCut = executeCentralBankOperation({
    state: BASE_STATE,
    seats: BASE_SEATS,
    indices: BASE_INDICES,
    indicators: BRASIL_MACRO_INDICATORS,
    action: { type: 'selic-ajuste', deltaBps: -50 },
  });

  assert.equal(selicCut.ok, true);
  assert.equal(selicCut.state.financialSystem?.selicRatePercent, 10.0);
  assert.equal(selicCut.indicators.find((i) => i.id === 'taxa-juros')?.numericValue, 10.0);
  assert.equal(selicCut.bulletins.length, 2);

  const fxAuction = executeCentralBankOperation({
    state: selicCut.state,
    seats: BASE_SEATS,
    indices: selicCut.indices,
    indicators: selicCut.indicators,
    action: { type: 'leilao-cambial', direction: 'vender-dolares', amountBillionsUsd: 5 },
  });
  assert.equal(fxAuction.ok, true);
  assert.equal(fxAuction.state.financialSystem?.internationalReservesBillionsUsd, 350);

  const compOp = executeCentralBankOperation({
    state: fxAuction.state,
    seats: BASE_SEATS,
    indices: fxAuction.indices,
    indicators: fxAuction.indicators,
    action: { type: 'compulsorio', deltaPercent: -2 },
  });
  assert.equal(compOp.ok, true);
  assert.equal(compOp.state.financialSystem?.compulsoryReservePercent, 19);

  const qeOp = executeCentralBankOperation({
    state: compOp.state,
    seats: BASE_SEATS,
    indices: compOp.indices,
    indicators: compOp.indicators,
    action: { type: 'emissao-monetaria', amountBillions: 25 },
  });
  assert.equal(qeOp.ok, true);
  assert.equal(qeOp.state.financialSystem?.monetaryBaseBillions, 505);
  assert.ok((qeOp.indicators.find((i) => i.id === 'inflacao')?.numericValue ?? 0) > 4.5);
});

test('Treasury bond issuance, contingency cut, and debt amortization mutate fiscal state and country risk', () => {
  const bondsRes = executeTreasuryOperation({
    state: BASE_STATE,
    seats: BASE_SEATS,
    indices: BASE_INDICES,
    indicators: BRASIL_MACRO_INDICATORS,
    action: { type: 'emitir-titulos', amountBillions: 25, purpose: 'infraestrutura' },
  });
  assert.equal(bondsRes.ok, true);
  assert.equal(bondsRes.state.financialSystem?.sovereignBondsIssuedBillions, 25);
  assert.equal(bondsRes.state.financialSystem?.publicExpenditureBillions, 2495);

  const cutRes = executeTreasuryOperation({
    state: bondsRes.state,
    seats: BASE_SEATS,
    indices: bondsRes.indices,
    indicators: bondsRes.indicators,
    action: { type: 'contingenciamento', deltaExpenditureBillions: -30 },
  });
  assert.equal(cutRes.ok, true);
  assert.equal(cutRes.state.financialSystem?.publicExpenditureBillions, 2465);

  const amortRes = executeTreasuryOperation({
    state: cutRes.state,
    seats: BASE_SEATS,
    indices: cutRes.indices,
    indicators: cutRes.indicators,
    action: { type: 'amortizacao-divida', amountBillions: 20 },
  });
  assert.equal(amortRes.ok, true);
  assert.ok((amortRes.state.financialSystem?.countryRiskBps ?? 999) < 185);
  assert.equal(amortRes.bulletins.length, 2);
});

test('Legislative floor session, custom bill filing, bill voting, and Judicial rulings operate live', () => {
  const sessionRes = executeLegislativeFloorAction({
    state: BASE_STATE,
    seats: BASE_SEATS,
    indices: BASE_INDICES,
    indicators: BRASIL_MACRO_INDICATORS,
    blocs: LEGISLATIVE_BLOCS,
    action: { type: 'convocar-sessao' },
  });
  assert.equal(sessionRes.ok, true);
  assert.equal(sessionRes.state.politicalCapital, 92);
  assert.equal(sessionRes.blocs.find((b) => b.id === 'bloc-1')?.seats, 220);

  const fileRes = executeLegislativeFloorAction({
    state: sessionRes.state,
    seats: BASE_SEATS,
    indices: sessionRes.indices,
    indicators: sessionRes.indicators,
    blocs: sessionRes.blocs,
    action: { type: 'propor-projeto', title: 'Marco de Crédito Cooperativo' },
  });
  assert.equal(fileRes.ok, true);
  assert.equal(fileRes.state.congressionalBills?.length, 4);

  const newBillId = fileRes.state.congressionalBills![0].id;
  const voteRes = executeLegislativeFloorAction({
    state: fileRes.state,
    seats: BASE_SEATS,
    indices: fileRes.indices,
    indicators: fileRes.indicators,
    blocs: fileRes.blocs,
    action: { type: 'votar-projeto', billId: newBillId, supportBoost: true },
  });
  assert.equal(voteRes.ok, true);
  assert.equal(voteRes.state.congressionalBills?.[0].stage, 'Aprovada em Plenário');

  const judRes = executeJudicialRuling({
    state: voteRes.state,
    seats: BASE_SEATS,
    indices: voteRes.indices,
    action: { type: 'julgar-caso', caseId: 'case-01', decision: 'constitucional' },
  });
  assert.equal(judRes.ok, true);
  assert.equal(judRes.state.judicialCases?.[0].status, 'Declarada Constitucional');
  assert.equal(judRes.indices.find((i) => i.id === 'estabilidade')?.valuePercent, 83);
});
