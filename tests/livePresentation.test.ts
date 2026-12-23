/// <reference types="node" />
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isTestSerial,
  visibleModelName,
  metricTones,
  openLowBatteryIds,
  showPager,
} from '../src/domain/livePresentation';

test('only unique test serials lose the long seed suffix; test identity remains available', () => {
  assert.equal(
    visibleModelName('CONVECTA 430 [DEMO 2008EC]', 'GBL-DEMO-2008EC-430'),
    'CONVECTA 430',
  );
  assert.equal(
    visibleModelName('CONVECTA 430 [DEMO 2008EC]', 'ACTUAL-430'),
    'CONVECTA 430 [DEMO 2008EC]',
  );
  assert.equal(isTestSerial('GBL-DEMO-2008EC-430'), true);
  assert.equal(isTestSerial(undefined), false);
});
test('battery warnings use actual open events, not default thresholds or closed events', () => {
  const ids = openLowBatteryIds([
    { eventType: 'low_battery', isOpen: true, forkliftId: 2 },
    { eventType: 'low_battery', isOpen: false, forkliftId: 3 },
    { eventType: 'motor_overheat', isOpen: true, forkliftId: 4 },
    { eventType: 'low_battery', forkliftId: 5 },
  ]);
  assert.deepEqual([...ids], [2]);
  assert.deepEqual([...openLowBatteryIds(undefined)], []);
});
test('detail uses effective server thresholds including overrides; missing data stays neutral', () => {
  assert.deepEqual(
    metricTones({
      lastBatteryPercent: 15,
      lastMotorTemperatureC: 112,
      lastLoadKg: 3300,
      lowBatteryPercent: 10,
      thresholds: { lowBatteryPercent: 20, maxMotorTemperatureC: 100, ratedCapacityKg: 3000 },
    }),
    { battery: 'amber', motor: 'red', load: 'red' },
  );
  assert.deepEqual(
    metricTones({ lastBatteryPercent: 15, lastMotorTemperatureC: 112, lastLoadKg: 3300 }),
    { battery: 'neutral', motor: 'neutral', load: 'neutral' },
  );
  assert.equal(metricTones({ lastBatteryPercent: 21, lowBatteryPercent: 20 }).battery, 'green');
});
test('empty and single pages have no pager; later pages can go back', () => {
  assert.equal(showPager({ count: 0, pages: 0 }), false);
  assert.equal(showPager({ count: 3, pages: 1 }), false);
  assert.equal(showPager({ pages: 2, hasNext: true }), true);
  assert.equal(showPager({ pages: 0 }, 1), true);
});
