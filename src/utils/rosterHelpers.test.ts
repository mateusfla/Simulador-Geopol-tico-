import test from 'node:test';
import assert from 'node:assert/strict';
import {
  acceptInviteByCode,
  acceptInviteForSeat,
  appointPlayerToSeat,
  buildInviteShareUrl,
  computeRosterMetrics,
  filterSeats,
  generateInviteCode,
  revertSeatToAi,
} from './rosterHelpers';
import type { InstitutionalSeat, PlayerInvite } from '../types/simulation';

const SAMPLE_SEATS: InstitutionalSeat[] = [
  {
    id: 'seat-presidencia',
    officeTitle: 'Presidência da República',
    institutionLabel: 'Poder Executivo',
    scope: 'executivo',
    linkedPage: 'presidencia',
    controllerType: 'human',
    holderName: 'Henrique Vasconcelos',
    aiDefaultName: 'Presidente Interino (IA)',
    aiProfileTitle: 'IA Executiva · Estabilidade',
    aiPriority: 'Coordenação nacional',
    updatedAtLabel: 'Titular fundador',
  },
  {
    id: 'seat-min-fazenda',
    officeTitle: 'Fazenda e Planejamento',
    institutionLabel: 'Gabinete Ministerial',
    scope: 'executivo',
    linkedPage: 'presidencia',
    controllerType: 'ai',
    holderName: 'Eduardo Alencar (IA)',
    aiDefaultName: 'Eduardo Alencar (IA)',
    aiProfileTitle: 'IA Fiscalista · Equilíbrio',
    aiPriority: 'Equilíbrio fiscal e tributos',
    updatedAtLabel: 'Início do Ano 1 (IA)',
  },
  {
    id: 'seat-bc',
    officeTitle: 'Presidência do Banco Central',
    institutionLabel: 'Autoridade Monetária',
    scope: 'instituicao',
    linkedPage: 'banco-central',
    controllerType: 'ai',
    holderName: 'Gustavo Meirelles (IA)',
    aiDefaultName: 'Gustavo Meirelles (IA)',
    aiProfileTitle: 'IA Monetária · Meta de Inflação',
    aiPriority: 'Estabilidade de preços',
    updatedAtLabel: 'Início do Ano 1 (IA)',
  },
  {
    id: 'seat-pais-argentina',
    officeTitle: 'Chefia de Estado — Argentina',
    institutionLabel: 'Cone Sul',
    scope: 'pais',
    linkedPage: 'paises',
    linkedCountryId: 'argentina',
    controllerType: 'ai',
    holderName: 'Mateo Álvarez (IA)',
    aiDefaultName: 'Mateo Álvarez (IA)',
    aiProfileTitle: 'IA Diplomática · Cone Sul',
    aiPriority: 'Estabilização econômica',
    updatedAtLabel: 'Início do Ano 1 (IA)',
  },
];

test('computeRosterMetrics counts human, AI, and invited seats accurately', () => {
  const metrics = computeRosterMetrics(SAMPLE_SEATS);
  assert.equal(metrics.totalSeats, 4);
  assert.equal(metrics.humanCount, 1);
  assert.equal(metrics.aiCount, 3);
  assert.equal(metrics.invitedCount, 0);
  assert.equal(metrics.humanSharePercent, 25);
  assert.equal(metrics.institutionsHumanCount, 1);
  assert.equal(metrics.countriesHumanCount, 0);
});

test('appointPlayerToSeat supports immediate appointment and creates bulletin', () => {
  const result = appointPlayerToSeat(SAMPLE_SEATS, [], {
    seatId: 'seat-min-fazenda',
    playerName: 'Marina Costa',
    playerHandle: '@marina',
    mode: 'immediate',
    invitedBy: 'Henrique Vasconcelos',
  });

  const updated = result.seats.find((s) => s.id === 'seat-min-fazenda');
  assert.equal(updated?.controllerType, 'human');
  assert.equal(updated?.holderName, 'Marina Costa');
  assert.equal(updated?.holderHandle, '@marina');
  assert.equal(result.invites.length, 1);
  assert.equal(result.invites[0].status, 'accepted');
  assert.ok(result.bulletin?.title.includes('Marina Costa'));
});

test('pending invite flow transitions cleanly from invited -> human -> reverted to AI', () => {
  const invites: PlayerInvite[] = [];
  const step1 = appointPlayerToSeat(SAMPLE_SEATS, invites, {
    seatId: 'seat-pais-argentina',
    playerName: 'Lucas Ferreira',
    playerHandle: 'lucas@exemplo.com',
    mode: 'invite',
    invitedBy: 'Henrique Vasconcelos',
  });

  const invitedSeat = step1.seats.find((s) => s.id === 'seat-pais-argentina');
  assert.equal(invitedSeat?.controllerType, 'invited');
  assert.equal(step1.invites[0].status, 'pending');

  const step2 = acceptInviteForSeat(step1.seats, step1.invites, step1.invites[0].id);
  const humanSeat = step2.seats.find((s) => s.id === 'seat-pais-argentina');
  assert.equal(humanSeat?.controllerType, 'human');
  assert.equal(humanSeat?.holderName, 'Lucas Ferreira');
  assert.equal(step2.invites[0].status, 'accepted');

  const step3 = revertSeatToAi(step2.seats, step2.invites, 'seat-pais-argentina');
  const revertedSeat = step3.seats.find((s) => s.id === 'seat-pais-argentina');
  assert.equal(revertedSeat?.controllerType, 'ai');
  assert.equal(revertedSeat?.holderName, 'Mateo Álvarez (IA)');
});

test('acceptInviteByCode activates pending invite case-insensitively', () => {
  const step1 = appointPlayerToSeat(SAMPLE_SEATS, [], {
    seatId: 'seat-bc',
    playerName: 'Ana Ribeiro',
    mode: 'invite',
    invitedBy: 'Henrique Vasconcelos',
  });

  const code = step1.createdInvite!.code.toLowerCase();
  const redeemed = acceptInviteByCode(step1.seats, step1.invites, code);
  const bcSeat = redeemed.seats.find((s) => s.id === 'seat-bc');
  assert.equal(bcSeat?.controllerType, 'human');
  assert.equal(bcSeat?.holderName, 'Ana Ribeiro');
});

test('filterSeats filters by scope, controllerType, and search text', () => {
  assert.equal(filterSeats(SAMPLE_SEATS, 'ai', '').length, 3);
  assert.equal(filterSeats(SAMPLE_SEATS, 'human', '').length, 1);
  assert.equal(filterSeats(SAMPLE_SEATS, 'pais', '').length, 1);
  assert.equal(filterSeats(SAMPLE_SEATS, 'all', 'Banco Central').length, 1);
});

test('generateInviteCode and buildInviteShareUrl produce valid shareable query links', () => {
  const code = generateInviteCode('seat-min-fazenda', 7);
  assert.match(code, /^SG-[A-Z0-9]{3,4}-\d{3}$/);
  const url = buildInviteShareUrl('https://simulador.app/?foo=1', code);
  assert.equal(url, `https://simulador.app/?convite=${encodeURIComponent(code)}`);
});
