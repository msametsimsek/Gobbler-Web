/// <reference types="node" />
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  fleetFilterParams,
  eventFilterParams,
  reportParams,
  connectionSummary,
  eventBreakdown,
  statusRows,
  topMachines,
  durationText,
  validCount,
  countText,
  buildReportText,
} from '../src/domain/fleetReports';

test('dashboard drill-down filters use generated query keys only', () => {
  assert.deepEqual(fleetFilterParams('Tümü'), {});
  assert.deepEqual(fleetFilterParams('Çevrimiçi'), { ConnectionStatus: 'online' });
  assert.deepEqual(fleetFilterParams('Çevrimdışı'), { ConnectionStatus: 'offline' });
  assert.deepEqual(fleetFilterParams('Cihaz yok'), { ConnectionStatus: 'no_device' });
  assert.deepEqual(fleetFilterParams('Serviste'), { Status: 'service' });
  assert.deepEqual(fleetFilterParams('Bakım zamanı'), { MaintenanceDue: true });
  assert.deepEqual(fleetFilterParams('Açık olay'), { HasOpenEvents: true });
  assert.deepEqual(eventFilterParams('Açık'), { OnlyOpen: true });
  assert.deepEqual(eventFilterParams('Kritik'), { OnlyOpen: true, Severity: 'critical' });
  assert.deepEqual(eventFilterParams('Görülmedi'), { IsAcknowledged: false });
  assert.deepEqual(eventFilterParams('Tümü'), {});
});

test('report range is fixed UTC and scoped only to an explicit valid customer id', () => {
  const end = Date.parse('2026-12-21T14:00:00Z');
  assert.deepEqual(reportParams('24 saat', end, 9), {
    StartDate: '2026-12-20T14:00:00.000Z',
    EndDate: '2026-12-21T14:00:00.000Z',
    CustomerId: 9,
  });
  assert.deepEqual(reportParams('7 gün', end, 0), {
    StartDate: '2026-12-14T14:00:00.000Z',
    EndDate: '2026-12-21T14:00:00.000Z',
  });
  assert.equal(reportParams('30 gün', end).StartDate, '2026-11-21T14:00:00.000Z');
});

test('connection ratio requires a complete consistent positive total', () => {
  const data = connectionSummary({
    totalForklifts: 6,
    onlineCount: 4,
    offlineCount: 1,
    noDeviceCount: 1,
  });
  assert.equal(data.complete, true);
  assert.equal(Math.round(data.percent!), 67);
  assert.equal(
    connectionSummary({ totalForklifts: 6, onlineCount: 7, offlineCount: 0, noDeviceCount: 0 })
      .percent,
    undefined,
  );
  assert.equal(connectionSummary({ totalForklifts: 6, onlineCount: 6 }).percent, undefined);
  assert.equal(
    connectionSummary({ totalForklifts: 0, onlineCount: 0, offlineCount: 0, noDeviceCount: 0 })
      .percent,
    undefined,
  );
  assert.equal(
    connectionSummary({ totalForklifts: 6, onlineCount: 0, offlineCount: 6, noDeviceCount: 0 })
      .percent,
    0,
  );
  assert.equal(countText(undefined), '—');
  assert.equal(validCount(-1), false);
  assert.equal(validCount(0.5), false);
});

test('event totals describe returned groups only, missing counts remain unknown', () => {
  assert.equal(eventBreakdown({}), undefined);
  assert.equal(eventBreakdown({ eventsByType: [] })?.sum, 0);
  const result = eventBreakdown({
    eventsByType: [
      { label: 'Motor', count: 5, totalDurationSeconds: 3605 },
      { eventType: 'other', count: 2 },
      { label: 'Akü', count: 6, totalDurationSeconds: 0 },
    ],
  })!;
  assert.deepEqual(
    result.rows.map((r) => r.count),
    [6, 5, 2],
  );
  assert.equal(result.sum, 13);
  assert.equal(result.rows[0].duration, 0);
  assert.equal(result.rows[2].duration, undefined);
  assert.equal(
    eventBreakdown({ eventsByType: [{ count: 5 }, { label: 'unknown' }] })?.sum,
    undefined,
  );
  assert.equal(eventBreakdown({ eventsByType: [{ count: -3 }] })?.sum, undefined);
});

test('machine statuses and rankings preserve unknowns and original arrays', () => {
  assert.deepEqual(
    statusRows({ forkliftsByStatus: { active: 3, new_custom_state: 2, passive: 0 } })?.map(
      (r) => r.label,
    ),
    ['Aktif', 'new_custom_state', 'Pasif'],
  );
  assert.equal(statusRows({}), undefined);
  const data = {
    topForklifts: [
      { forkliftId: 1 },
      { forkliftId: 2, eventCount: 6 },
      { forkliftId: 3, eventCount: 0 },
    ],
  };
  assert.deepEqual(
    topMachines(data)?.map((m) => m.forkliftId),
    [2, 3, 1],
  );
  assert.equal(data.topForklifts[0].forkliftId, 1);
});

test('reported event durations are not downtime and export keeps scope and missing values', () => {
  assert.equal(durationText(0), '0 sn');
  assert.equal(durationText(3665), '1 sa 1 dk 5 sn');
  assert.equal(durationText(undefined), '—');
  assert.equal(durationText(-1), '—');
  const end = Date.parse('2026-12-21T14:00:00Z');
  const message = buildReportText(
    {
      eventsByType: [{ label: 'Arıza', count: 2 }],
      topForklifts: [{ serialNumber: 'DEMO-1', eventCount: 2 }],
    },
    reportParams('7 gün', end, 2),
    'Test müşterisi',
    end,
  );
  assert.match(message, /Kapsam: Test müşterisi/);
  assert.match(message, /Arıza: 2 olay · süre: —/);
  assert.match(message, /DEMO-1: 2 olay · — kritik/);
  assert.match(message, /duruşu anlamına gelmez/);
  assert.match(message, /Test|test/);
  assert.doesNotMatch(message, /Bearer|accessToken|deviceKey/);
});
