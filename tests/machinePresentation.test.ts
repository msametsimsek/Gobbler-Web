/// <reference types="node" />
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  matchCatalog,
  chartSamples,
  chartLimits,
  effectiveLimits,
  meterRatio,
  maintenanceProgress,
  observedFlag,
  directionLabel,
  orderedTelemetry,
  speedTone,
} from '../src/domain/machinePresentation';

test('exact official model mapping preserves custom production records', () => {
  assert.equal(
    matchCatalog('CONVECTA 430 [DEMO 2008EC]', 'GBL-DEMO-2008EC-430')?.name,
    'CONVECTA 430',
  );
  assert.equal(matchCatalog('CONVECTA 430 [DEMO 2008EC]', 'REAL-430'), undefined);
  assert.equal(matchCatalog('convecta rt -160')?.name, 'CONVECTA RT-160');
  assert.equal(matchCatalog('CONVECTA 430X'), undefined);
  assert.equal(matchCatalog('Unverified machine'), undefined);
});
test('chart samples use chronological timestamps, server fallback and preserve missing values', () => {
  const raw = [
    { batteryPercent: 20, deviceTimestamp: '2026-12-21T10:02:00Z' },
    { batteryPercent: undefined, deviceTimestamp: '2026-12-21T10:01:00Z' },
    { batteryPercent: 90, deviceTimestamp: 'invalid', serverTimestamp: '2026-12-21T10:00:00Z' },
    { batteryPercent: 140, serverTimestamp: '2026-12-21T10:03:00Z' },
    { batteryPercent: 55 },
  ];
  const points = chartSamples(raw, 'Akü');
  assert.deepEqual(
    points.map((p) => p.value),
    [90, undefined, 20, undefined],
  );
  assert.equal(points[2].timestamp - points[0].timestamp, 120000);
  assert.equal(orderedTelemetry(raw).length, 4);
  assert.deepEqual(chartLimits([90, 20], 'Akü', 15), { min: 0, max: 100 });
  assert.deepEqual(chartLimits([45, 50], 'Motor', 100), { min: 45, max: 100 });
  assert.equal(chartLimits([], 'Motor', 100), undefined);
});
test('meter ratios clamp visual fill but actual values and effective backend thresholds stay intact', () => {
  assert.equal(meterRatio(3300, 3000), 100);
  assert.equal(meterRatio(-1, 100), 0);
  assert.equal(meterRatio(null, 100), undefined);
  assert.equal(meterRatio(10, 0), undefined);
  assert.equal(effectiveLimits({ speedLimitKmh: 12, thresholds: { speedLimitKmh: 8 } }).speed, 8);
  assert.equal(speedTone({ lastSpeedKmh: 10, thresholds: { speedLimitKmh: 8 } }), 'amber');
  assert.equal(speedTone({ lastSpeedKmh: 10 }), 'neutral');
});
test('maintenance progress requires known next/remaining and a valid period', () => {
  assert.equal(
    maintenanceProgress({
      nextMaintenanceHours: 500,
      remainingMaintenanceHours: 5,
      maintenanceIntervalHours: 500,
    }),
    99,
  );
  assert.equal(
    maintenanceProgress({
      nextMaintenanceHours: 1000,
      remainingMaintenanceHours: 100,
      lastMaintenanceHours: 750,
    }),
    60,
  );
  assert.equal(
    maintenanceProgress({
      nextMaintenanceHours: 500,
      remainingMaintenanceHours: -10,
      maintenanceIntervalHours: 500,
    }),
    100,
  );
  assert.equal(
    maintenanceProgress({ nextMaintenanceHours: 500, remainingMaintenanceHours: 5 }),
    undefined,
  );
});
test('unknown operator flags and direction remain unknown', () => {
  assert.equal(observedFlag(undefined, 'Takılı', 'Takılı değil'), '—');
  assert.equal(observedFlag(false, 'Takılı', 'Takılı değil'), 'Takılı değil');
  assert.equal(directionLabel('F'), 'İleri');
  assert.equal(directionLabel(null), '—');
});
