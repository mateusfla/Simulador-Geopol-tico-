import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BRASIL_MACRO_INDICATORS,
  GOVERNMENT_INDICES,
  INITIAL_CHARACTER_PROFILES,
  INITIAL_INSTITUTIONAL_SEATS,
  INITIAL_PRESIDENTIAL_STATE,
} from '../data/southAmericaData';
import {
  fireSeatHolder,
  generateAiCrisisScenario,
  hireCharacterToSeat,
  recordCharacterHistoryEvent,
  resolveCrisisScenario,
  upsertHumanPlayerProfileOnAppointment,
} from './crisisAndProfileEngine';

test('generateAiCrisisScenario hits macro indicators, indices, country risk, profile history, and news immediately', () => {
  const result = generateAiCrisisScenario({
    state: INITIAL_PRESIDENTIAL_STATE,
    seats: INITIAL_INSTITUTIONAL_SEATS,
    indices: GOVERNMENT_INDICES,
    indicators: BRASIL_MACRO_INDICATORS,
    profiles: INITIAL_CHARACTER_PROFILES,
    requestedCategory: 'greve',
  });

  assert.equal(result.crisis.category, 'greve');
  assert.equal(result.crisis.status, 'ativa');
  assert.equal(result.state.activeCrises?.length, 1);
  assert.ok(result.bulletins.length >= 2);
  assert.ok(result.bulletins.every((b) => Boolean(b.imageUrl)));

  const initialPib = BRASIL_MACRO_INDICATORS.find((i) => i.id === 'pib')?.numericValue ?? 0;
  const nextPib = result.indicators.find((i) => i.id === 'pib')?.numericValue ?? 0;
  assert.ok(nextPib < initialPib, 'Greve must reduce GDP immediately');

  const initialRisk = INITIAL_PRESIDENTIAL_STATE.financialSystem?.countryRiskBps ?? 185;
  const nextRisk = result.state.financialSystem?.countryRiskBps ?? 185;
  assert.ok(nextRisk > initialRisk, 'Crisis must increase countryRiskBps');

  const infraProfile = result.profiles.find((p) => p.currentSeatId === 'seat-min-infra');
  assert.ok(infraProfile?.history.some((h) => h.type === 'crise'));
});

test('resolveCrisisScenario deducts political capital, moves crisis to resolvedCrises, records history on player and minister, and emits news', () => {
  const generated = generateAiCrisisScenario({
    state: INITIAL_PRESIDENTIAL_STATE,
    seats: INITIAL_INSTITUTIONAL_SEATS,
    indices: GOVERNMENT_INDICES,
    indicators: BRASIL_MACRO_INDICATORS,
    profiles: INITIAL_CHARACTER_PROFILES,
    requestedCategory: 'desastre',
  });

  const crisis = generated.crisis;
  const emergencyOption = crisis.options.find((o) => o.budgetCostBillions && o.budgetCostBillions > 0)!;
  assert.ok(emergencyOption);

  const resolved = resolveCrisisScenario({
    state: generated.state,
    seats: INITIAL_INSTITUTIONAL_SEATS,
    indices: generated.indices,
    indicators: generated.indicators,
    profiles: generated.profiles,
    crisisId: crisis.id,
    optionId: emergencyOption.id,
    presidentName: 'Henrique Vasconcelos',
  });

  assert.equal(resolved.ok, true);
  assert.equal(resolved.state.activeCrises?.length, 0);
  assert.equal(resolved.state.resolvedCrises?.length, 1);
  assert.equal(resolved.state.resolvedCrises?.[0].chosenOptionLabel, emergencyOption.label);
  assert.ok(resolved.state.politicalCapital < INITIAL_PRESIDENTIAL_STATE.politicalCapital);
  assert.ok(resolved.bulletins.length >= 2);

  const hostProfile = resolved.profiles.find((p) => p.id === 'prof-player-host');
  assert.ok((hostProfile?.crisesResolvedCount ?? 0) >= 1);
  assert.ok(hostProfile?.history.some((h) => h.type === 'crise'));
});

test('hireCharacterToSeat and fireSeatHolder preserve evolutionary history, mutate seats, and publish bulletins', () => {
  const hired = hireCharacterToSeat({
    seats: INITIAL_INSTITUTIONAL_SEATS,
    profiles: INITIAL_CHARACTER_PROFILES,
    indices: GOVERNMENT_INDICES,
    candidateProfileId: 'prof-cand-beatriz-nogueira',
    targetSeatId: 'seat-min-fazenda',
    cycleLabel: 'Ano 1 · Jan (T1)',
    appointedBy: 'Henrique Vasconcelos',
  });

  assert.equal(hired.ok, true);
  const fazendaSeat = hired.seats.find((s) => s.id === 'seat-min-fazenda');
  assert.equal(fazendaSeat?.holderName, 'Dra. Beatriz Nogueira (IA)');
  assert.equal(fazendaSeat?.activeProfileId, 'prof-cand-beatriz-nogueira');

  const oldHolder = hired.profiles.find((p) => p.id === 'prof-seat-min-fazenda');
  assert.equal(oldHolder?.employmentStatus, 'demitido');
  assert.ok(oldHolder?.history.some((h) => h.type === 'demissao'));

  const fired = fireSeatHolder({
    seats: hired.seats,
    profiles: hired.profiles,
    indices: hired.indices,
    seatId: 'seat-min-fazenda',
    cycleLabel: 'Ano 1 · Fev (T1)',
    dismissedBy: 'Henrique Vasconcelos',
    reason: 'Divergência na política tributária',
  });

  assert.equal(fired.ok, true);
  const beatrizAfterFire = fired.profiles.find((p) => p.id === 'prof-cand-beatriz-nogueira');
  assert.equal(beatrizAfterFire?.employmentStatus, 'demitido');
  assert.ok(beatrizAfterFire?.history.some((h) => h.title.includes('Demitido')));
  assert.ok(fired.bulletins.length >= 1);
});

test('upsertHumanPlayerProfileOnAppointment and recordCharacterHistoryEvent track human invited players', () => {
  const synced = upsertHumanPlayerProfileOnAppointment({
    profiles: INITIAL_CHARACTER_PROFILES,
    seats: INITIAL_INSTITUTIONAL_SEATS,
    seatId: 'seat-min-exterior',
    playerName: 'Marina Costa',
    playerHandle: '@marina',
    cycleLabel: 'Ano 1 · Jan (T1)',
    appointedBy: 'Henrique Vasconcelos',
  });

  const marinaSeat = synced.seats.find((s) => s.id === 'seat-min-exterior');
  assert.ok(marinaSeat?.activeProfileId);

  const evolved = recordCharacterHistoryEvent(synced.profiles, {
    profileId: marinaSeat?.activeProfileId,
    cycleLabel: 'Ano 1 · Fev (T1)',
    type: 'decreto',
    title: 'Assinou Acordo Portuário Sul-Americano',
    summary: 'Integração aduaneira executada pela titular.',
    officeTitle: 'Ministério das Relações Exteriores',
    impactNote: '+2 p.p. Confiança',
    tone: 'positive',
    competenceDelta: 2,
  });

  const marinaProf = evolved.find((p) => p.name === 'Marina Costa');
  assert.ok(marinaProf);
  assert.equal(marinaProf?.isAi, false);
  assert.equal(marinaProf?.decisionsCount, 2);
  assert.ok(marinaProf?.history.some((h) => h.title.includes('Acordo Portuário')));
});
