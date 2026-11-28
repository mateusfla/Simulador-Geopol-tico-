import test from 'node:test';
import assert from 'node:assert/strict';
import {
  appendHistoryPoint,
  buildCubicSplinePath,
  buildSmoothSvgPath,
  calculateFiscalBalance,
  computeChartCoordinates,
  filterCountries,
  filterHistoryByRange,
  filterNewsByCategory,
  formatPercentBr,
  formatPopulationMillions,
  getRegionalGdpTotal,
} from './simulationHelpers';
import type { NationSnapshot, NewsArticle } from '../types/simulation';

const sampleCountries: NationSnapshot[] = [
  {
    id: 'brasil',
    name: 'Brasil',
    capital: 'Brasília',
    statusLabel: 'País recém-fundado',
    simulatedYear: 1,
    governmentType: 'República Federativa Constitucional',
    fictionalLeader: 'Henrique Vasconcelos',
    rulingCoalition: 'Frente Institucional de Reconstrução',
    currencyName: 'Real Brasileiro',
    currencyCode: 'BRL',
    populationMillions: 212.6,
    gdpBillionsUsd: 2170,
    inflationRate: 4.5,
    interestRate: 10.5,
    publicDebtPercentGdp: 74.2,
    subregion: 'Amazônia e Atlântico',
    diplomaticStanding: 'Aliado Estratégico',
    summary: 'Economia em estruturação institucional no Ano 1.',
  },
  {
    id: 'argentina',
    name: 'Argentina',
    capital: 'Buenos Aires',
    statusLabel: 'Transição Monetária',
    simulatedYear: 1,
    governmentType: 'República Federal',
    fictionalLeader: 'Mateo Álvarez',
    rulingCoalition: 'Acordo do Prata',
    currencyName: 'Peso Australiano',
    currencyCode: 'ARS',
    populationMillions: 46.2,
    gdpBillionsUsd: 620,
    inflationRate: 18.4,
    interestRate: 22.0,
    publicDebtPercentGdp: 81.5,
    subregion: 'Cone Sul',
    diplomaticStanding: 'Parceiro Comercial',
    summary: 'Foco em pacto fiscal e comércio regional.',
  },
];

const sampleNews: NewsArticle[] = [
  {
    id: 'n1',
    title: 'Brasil inaugura Ano 1 com marco fiscal inicial',
    category: 'Economia',
    publishedLabel: 'Ano 1 · Edição 01',
    sourceDesk: 'Agência Sul-Americana',
    summary: 'Resumo econômico',
    body: 'Corpo da notícia econômica.',
  },
  {
    id: 'n2',
    title: 'Congresso instala comissões permanentes',
    category: 'Institucional',
    publishedLabel: 'Ano 1 · Edição 02',
    sourceDesk: 'Diário Legislativo',
    summary: 'Resumo institucional',
    body: 'Corpo da notícia institucional.',
  },
];

test('formatPercentBr and formatPopulationMillions format numbers with pt-BR conventions', () => {
  assert.equal(formatPercentBr(4.5), '4,50%');
  assert.equal(formatPopulationMillions(212.6), '212,6 mi');
});

test('calculateFiscalBalance returns correct balance and status', () => {
  assert.deepEqual(calculateFiscalBalance(120.5, 110.0), {
    balanceBillions: 10.5,
    statusLabel: 'Superávit',
  });
  assert.deepEqual(calculateFiscalBalance(95.0, 102.25), {
    balanceBillions: -7.25,
    statusLabel: 'Déficit',
  });
  assert.deepEqual(calculateFiscalBalance(100, 100), {
    balanceBillions: 0,
    statusLabel: 'Equilíbrio',
  });
});

test('filterCountries filters by search query and subregion', () => {
  assert.equal(filterCountries(sampleCountries, 'brasil').length, 1);
  assert.equal(filterCountries(sampleCountries, '', 'Cone Sul')[0]?.id, 'argentina');
  assert.equal(filterCountries(sampleCountries, 'Mateo', 'Todas')[0]?.id, 'argentina');
  assert.equal(filterCountries(sampleCountries, 'Chile', 'Todas').length, 0);
});

test('filterNewsByCategory filters articles cleanly', () => {
  assert.equal(filterNewsByCategory(sampleNews, 'Todas').length, 2);
  assert.equal(filterNewsByCategory(sampleNews, 'Economia').length, 1);
  assert.equal(filterNewsByCategory(sampleNews, 'Diplomacia').length, 0);
});

test('getRegionalGdpTotal sums country GDPs accurately', () => {
  assert.equal(getRegionalGdpTotal(sampleCountries), 2790);
});

test('computeChartCoordinates and buildSmoothSvgPath map points within bounds', () => {
  const coords = computeChartCoordinates(
    [
      { period: 'M1', value: 10, formatted: '10' },
      { period: 'M2', value: 20, formatted: '20' },
      { period: 'M3', value: 15, formatted: '15' },
    ],
    100,
    50,
    10,
    5
  );
  assert.equal(coords.length, 3);
  assert.equal(coords[0]?.x, 10);
  assert.equal(coords[0]?.y, 45);
  assert.equal(coords[1]?.x, 50);
  assert.equal(coords[1]?.y, 5);
  assert.equal(coords[2]?.x, 90);
  assert.equal(coords[2]?.y, 25);

  const svgPath = buildSmoothSvgPath(coords);
  assert.equal(svgPath, 'M 10 45 L 50 5 L 90 25');

  const splinePath = buildCubicSplinePath(coords);
  assert.ok(splinePath.startsWith('M 10 45 C '));
  assert.ok(splinePath.includes('90 25'));
});

test('filterHistoryByRange and appendHistoryPoint preserve full immutable history', () => {
  const full = ['Fund', 'T0', 'M1', 'M2', 'M3', 'M4', 'M5', 'M6'];
  assert.deepEqual(filterHistoryByRange(full, 'cycle'), ['M1', 'M2', 'M3', 'M4', 'M5', 'M6']);
  assert.deepEqual(filterHistoryByRange(full, 'all'), full);

  const extended = appendHistoryPoint(full, 'M7');
  assert.equal(full.length, 8);
  assert.equal(extended.length, 9);
  assert.equal(extended[8], 'M7');
});

