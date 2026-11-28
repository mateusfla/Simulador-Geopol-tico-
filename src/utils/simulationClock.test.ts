import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeGameClockSnapshot,
  processAutomaticClockProgression,
  REAL_MS_PER_GAME_MONTH,
  REAL_MS_PER_GAME_YEAR,
} from './simulationClock';
import {
  BRASIL_MACRO_INDICATORS,
  GOVERNMENT_INDICES,
  INITIAL_INSTITUTIONAL_SEATS,
  INITIAL_PRESIDENTIAL_STATE,
  LEGISLATIVE_BLOCS,
  SOUTH_AMERICA_COUNTRIES,
} from '../data/southAmericaData';

test('computeGameClockSnapshot maps 1 real month (30 days) to exactly 1 simulated year (12 months)', () => {
  const epochIso = '2026-11-01T00:00:00.000Z';
  const epochMs = Date.parse(epochIso);

  const atStart = computeGameClockSnapshot(epochIso, epochMs);
  assert.equal(atStart.simulatedYear, 1);
  assert.equal(atStart.simulatedMonthInYear, 1);
  assert.equal(atStart.quarter, 1);
  assert.equal(atStart.cycleLabel, 'Ano 1 · Jan (T1)');

  // 3 simulated months (7.5 real days) -> Month 4 (Apr, T2)
  const after3SimMonths = computeGameClockSnapshot(
    epochIso,
    epochMs + REAL_MS_PER_GAME_MONTH * 3 + 1000
  );
  assert.equal(after3SimMonths.simulatedYear, 1);
  assert.equal(after3SimMonths.simulatedMonthInYear, 4);
  assert.equal(after3SimMonths.quarter, 2);
  assert.equal(after3SimMonths.cycleLabel, 'Ano 1 · Abr (T2)');

  // 1 full real month (30 days) -> Ano 2 · Jan (T1)
  const afterOneRealMonth = computeGameClockSnapshot(
    epochIso,
    epochMs + REAL_MS_PER_GAME_YEAR
  );
  assert.equal(afterOneRealMonth.simulatedYear, 2);
  assert.equal(afterOneRealMonth.simulatedMonthInYear, 1);
  assert.equal(afterOneRealMonth.quarter, 1);
  assert.equal(afterOneRealMonth.cycleLabel, 'Ano 2 · Jan (T1)');
});

test('processAutomaticClockProgression regenerates capital and generates autonomous AI news when months elapse', () => {
  const epochIso = '2026-11-01T00:00:00.000Z';
  const epochMs = Date.parse(epochIso);
  const state = {
    ...INITIAL_PRESIDENTIAL_STATE,
    simulationEpochIso: epochIso,
    lastProcessedMonthIndex: 0,
    politicalCapital: 60,
  };

  const result = processAutomaticClockProgression({
    state,
    seats: INITIAL_INSTITUTIONAL_SEATS,
    indices: GOVERNMENT_INDICES,
    indicators: BRASIL_MACRO_INDICATORS,
    blocs: LEGISLATIVE_BLOCS,
    countries: SOUTH_AMERICA_COUNTRIES,
    nowMs: epochMs + REAL_MS_PER_GAME_MONTH * 1 + 5000,
  });

  assert.equal(result.changed, true);
  assert.equal(result.state.lastProcessedMonthIndex, 1);
  assert.equal(result.state.cycleLabel, 'Ano 1 · Fev (T1)');
  assert.equal(result.state.politicalCapital, 72);
  assert.equal(result.bulletins.length, 1);
  assert.equal(result.bulletins[0].origin, 'ia');
  assert.ok((result.bulletins[0].impacts?.length ?? 0) >= 2);
});
