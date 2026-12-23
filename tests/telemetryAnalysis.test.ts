/// <reference types="node" />
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  telemetryParams,
  readingBound,
  crossesBound,
  describeMeasurements,
  observedCounterChange,
} from '../src/domain/telemetryAnalysis';
import { chartSamples } from '../src/domain/machinePresentation';
import type { TelemetryDto } from '../src/services/generated/models';

const anchor = Date.parse('2026-12-21T14:00:00Z');
const sample = (minute: number, operatingHours?: number | null): TelemetryDto => ({
  deviceTimestamp: new Date(anchor + minute * 60000).toISOString(),
  operatingHours,
});

test('telemetry filters use exact Orval pagination fields and fixed UTC date bounds', () => {
  assert.deepEqual(telemetryParams(42, 3, 'Son kayıtlar', anchor), {
    ForkliftId: 42,
    'PageRequest.Page': 3,
    'PageRequest.PageSize': 50,
  });
  for (const [range, expected] of [
    ['1 saat', '2026-12-21T13:00:00.000Z'],
    ['24 saat', '2026-12-20T14:00:00.000Z'],
    ['7 gün', '2026-12-14T14:00:00.000Z'],
  ] as const) {
    assert.deepEqual(telemetryParams(42, 1, range, anchor), {
      ForkliftId: 42,
      'PageRequest.Page': 1,
      'PageRequest.PageSize': 50,
      StartDate: expected,
      EndDate: '2026-12-21T14:00:00.000Z',
    });
  }
});

test('sample statistics skip unavailable readings, do not use missing values as zero', () => {
  const values = [
    { timestamp: 1, value: 10 },
    { timestamp: 2 },
    { timestamp: 3, value: 20 },
    { timestamp: 4, value: 30 },
  ];
  assert.deepEqual(describeMeasurements(values, readingBound(20, 'low')), {
    count: 3,
    missing: 1,
    min: 10,
    max: 30,
    average: 20,
    beyond: 2,
  });
  assert.equal(describeMeasurements(values).beyond, undefined);
  assert.equal(describeMeasurements([{ timestamp: 1 }]).average, undefined);
  assert.equal(crossesBound(100, readingBound(100, 'high')), false);
  assert.equal(crossesBound(101, readingBound(100, 'high')), true);
  assert.equal(crossesBound(20, readingBound(20, 'low')), true);
  assert.equal(readingBound(120, 'low'), undefined);
  assert.equal(readingBound(null, 'high'), undefined);
});

test('counter difference is actual observed increasing counter change, never estimated shift hours', () => {
  assert.equal(observedCounterChange([sample(2, 12.5), sample(0, 10), sample(1, 11)]), 2.5);
  assert.equal(observedCounterChange([sample(0, 10), sample(2, 10)]), 0);
  assert.equal(observedCounterChange([sample(0, 10), sample(1, 2), sample(2, 11)]), undefined);
  assert.equal(observedCounterChange([sample(0, 10), sample(1, null), sample(2, 11)]), undefined);
  assert.equal(observedCounterChange([sample(0, -1), sample(1, 2)]), undefined);
  assert.equal(observedCounterChange([sample(0, 10)]), undefined);
  assert.equal(observedCounterChange([sample(0, 10), sample(0, 11)]), undefined);
  assert.equal(observedCounterChange([sample(0, 10), sample(0, 11), sample(2, 12)]), undefined);
});

test('additional metrics map only existing DTO fields and do not fill missing data', () => {
  const rows = [{ ...sample(0, 12), liftHeightM: 1.5, tiltAngleDeg: -3 }, sample(1, -1)];
  assert.deepEqual(
    chartSamples(rows, 'Çalışma').map((r) => r.value),
    [12, undefined],
  );
  assert.deepEqual(
    chartSamples(rows, 'Mast').map((r) => r.value),
    [1.5, undefined],
  );
  assert.deepEqual(
    chartSamples(rows, 'Eğim').map((r) => r.value),
    [-3, undefined],
  );
});
