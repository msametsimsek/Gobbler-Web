/// <reference types="node" />
import test from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '../src/domain/seed';
import { orderChecks, requestHistory, DEMO_PARTS } from '../src/domain/afterSales';
import {
  addRequest,
  createOrder,
  eventsFor,
  machinesFor,
  requestsFor,
  saveOrder,
  setRequestStatus,
  simulate,
  syncDemo,
  acknowledge,
  createOrderFromWarranty,
} from '../src/domain/operations';
test('demo tenant and role isolation', () => {
  const s = seed();
  assert.equal(machinesFor(s, 'customer').length, 4);
  assert.equal(machinesFor(s, 'dealer').length, 4);
  assert.equal(requestsFor(s, 'dealer').length, 2);
  assert.equal(requestsFor(s, 'customer').length, 0);
  assert.ok(
    eventsFor(s, 'customer').every((e) =>
      machinesFor(s, 'customer').some((m) => m.id === e.machineId),
    ),
  );
});
test('dealer request and warranty validation, managerial transition', () => {
  const s = seed();
  const r = {
    kind: 'Makine siparişi' as const,
    subject: 'CONVECTA 430',
    machineId: '',
    quantity: 2,
    note: '',
    details: {
      kind: 'Makine siparişi' as const,
      model: 'CONVECTA 430',
      deliverySite: 'Örnek Depo',
      requestedDate: '',
    },
  };
  let next = addRequest(s, 'dealer', r);
  assert.equal(next.requests.length, 4);
  assert.throws(() => addRequest(s, 'customer', r));
  assert.throws(() => addRequest(s, 'dealer', { ...r, quantity: 0 }));
  assert.throws(() => addRequest(s, 'dealer', { ...r, kind: 'Garanti talebi' }));
  assert.throws(() => setRequestStatus(next, 'dealer', next.requests[0].id, 'Onaylandı'));
  next = setRequestStatus(next, 'admin', next.requests[0].id, 'Onaylandı');
  assert.equal(next.requests[0].status, 'Onaylandı');
});
test('work order creation and role guards', () => {
  const s = seed();
  assert.equal(createOrder(s, 'admin', '1', 'Bakım', 'Periyodik bakım').orders.length, 3);
  assert.throws(() => createOrder(s, 'technician', '1', 'Bakım', 'Periyodik bakım'));
  assert.throws(() => createOrder(s, 'admin', 'x', 'Bakım', 'Arıza'));
});
test('offline queue avoids duplicate IDs and cannot sync while disconnected', () => {
  let s = seed();
  let r = {
    id: s.orders[0].id,
    status: 'Tamamlandı' as const,
    hours: 936,
    notes: 'Kontrol edildi',
    parts: '1 filtre',
    checks: orderChecks(s.orders[0].kind).map((c) => c.id),
    usedParts: [{ code: DEMO_PARTS[0].code, quantity: 1 }],
  };
  s = saveOrder(s, 'technician', r, true);
  s = saveOrder(s, 'technician', r, true);
  assert.equal(s.queue.length, 1);
  assert.equal(s.orders[0].sync, 'local');
  assert.equal(syncDemo(s, false).queue.length, 1);
  assert.equal(syncDemo({ ...s, forcedOffline: true }, true).queue.length, 1);
  s = syncDemo(s, true);
  assert.equal(s.queue.length, 0);
  assert.equal(s.orders[0].sync, 'demo-synced');
});
test('service closure checks note and actual hour', () => {
  const s = seed();
  const r = {
    id: s.orders[0].id,
    status: 'Tamamlandı' as const,
    hours: null,
    notes: '',
    parts: '',
  };
  assert.throws(() => saveOrder(s, 'technician', r, false));
  assert.throws(() => saveOrder(s, 'technician', { ...r, hours: -1, notes: 'ok' }, false));
  assert.throws(() => saveOrder(s, 'customer', { ...r, hours: 2, notes: 'ok' }, false));
});
test('telemetry event opens once, closes and records history', () => {
  let s = simulate(seed(), 'admin', '1', 'overload');
  s = simulate(s, 'admin', '1', 'overload');
  assert.equal(
    s.events.filter((e) => e.machineId === '1' && e.eventType === 'overload' && !e.closedAt).length,
    1,
  );
  s = simulate(s, 'admin', '1', 'normal');
  assert.equal(
    s.events.filter((e) => e.machineId === '1' && e.eventType === 'overload' && e.closedAt).length,
    1,
  );
  assert.equal(s.machines[0].history.length, 11);
  assert.throws(() => simulate(s, 'customer', '1', 'fault'));
});
test('event acknowledgement guarded', () => {
  const s = seed();
  assert.throws(() => acknowledge(s, 'customer', s.events[0].id));
  assert.equal(acknowledge(s, 'admin', s.events[0].id).events[0].acknowledged, true);
});
test('official example catalog capacities', () => {
  const s = seed();
  const modelCaps: Record<string, number> = {
    'CONVECTA 320': 2000,
    'CONVECTA 420': 2000,
    'CONVECTA 430': 3000,
    'CONVECTA 435': 3500,
  };
  assert.ok(s.machines.every((m) => m.capacity === modelCaps[m.model]));
});

test('new dealer requests validate catalog, delivery date, asset and warranty scope', () => {
  const s = seed();
  const machine = {
    kind: 'Makine siparişi' as const,
    subject: 'CONVECTA 430',
    machineId: '',
    quantity: 2,
    note: '',
    details: {
      kind: 'Makine siparişi' as const,
      model: 'CONVECTA 430',
      deliverySite: 'Depo',
      requestedDate: '2027-02-28',
    },
  };
  assert.equal(addRequest(s, 'dealer', machine).requests[0].details?.kind, 'Makine siparişi');
  assert.throws(() =>
    addRequest(s, 'dealer', {
      ...machine,
      details: { ...machine.details, requestedDate: '2027-02-30' },
    }),
  );
  assert.throws(() => addRequest(s, 'dealer', { ...machine, subject: 'Bilinmeyen model' }));
  assert.throws(() =>
    addRequest(s, 'dealer', { ...machine, details: { ...machine.details, deliverySite: '' } }),
  );
  const part = {
    kind: 'Yedek parça' as const,
    subject: DEMO_PARTS[0].name,
    machineId: '1',
    quantity: 2,
    note: '',
    details: { kind: 'Yedek parça' as const, partCode: DEMO_PARTS[0].code },
  };
  assert.equal(addRequest(s, 'dealer', part).requests[0].quantity, 2);
  assert.throws(() => addRequest(s, 'dealer', { ...part, machineId: '2' }));
  assert.throws(() =>
    addRequest(s, 'dealer', { ...part, details: { ...part.details, partCode: 'UNKNOWN' } }),
  );
  const warranty = {
    kind: 'Garanti talebi' as const,
    subject: 'Hidrolik',
    machineId: '1',
    quantity: 1,
    note: 'Örnek bildirim',
    details: { kind: 'Garanti talebi' as const, component: 'Hidrolik' },
  };
  assert.equal(addRequest(s, 'dealer', warranty).requests[0].machineId, '1');
  assert.throws(() => addRequest(s, 'dealer', { ...warranty, note: '' }));
  assert.throws(() => addRequest(s, 'dealer', { ...warranty, quantity: 2 }));
});
test('request timeline preserves old unknown dates; status transitions enforce reason and terminal states', () => {
  let s = seed();
  const old = s.requests[1];
  const history = requestHistory(old);
  assert.equal(history[1].at, null);
  assert.throws(() => setRequestStatus(s, 'admin', old.id, 'Reddedildi'));
  s = setRequestStatus(s, 'admin', old.id, 'Reddedildi', 'Demo gerekçesi');
  assert.equal(s.requests[1].history?.at(-1)?.note, 'Demo gerekçesi');
  assert.throws(() => setRequestStatus(s, 'admin', old.id, 'Onaylandı'));
  assert.equal(s.requests[1].created, old.created);
});
test('approved warranty -> unique local service order -> offline checkoff -> sync -> close claim', () => {
  let s = seed();
  const id = s.requests[0].id;
  assert.throws(() => createOrderFromWarranty(s, 'admin', id, false));
  s = setRequestStatus(s, 'admin', id, 'İnceleniyor');
  s = setRequestStatus(s, 'admin', id, 'Onaylandı');
  assert.throws(() => createOrderFromWarranty(s, 'dealer', id, false));
  s = createOrderFromWarranty(s, 'admin', id, true);
  const o = s.orders[0];
  assert.equal(o.requestId, id);
  assert.equal(o.kind, 'Garanti');
  assert.equal(o.sourceNote, s.requests[0].note);
  assert.equal(o.machineId, s.requests[0].machineId);
  assert.deepEqual(s.queue, [o.id]);
  assert.throws(() => createOrderFromWarranty(s, 'admin', id, true));
  assert.throws(() => setRequestStatus(s, 'admin', id, 'Tamamlandı'));
  const save = {
    id: o.id,
    status: 'Tamamlandı' as const,
    notes: 'Örnek inceleme',
    parts: '',
    hours: 936,
    checks: orderChecks(o.kind).map((c) => c.id),
    usedParts: [{ code: DEMO_PARTS[0].code, quantity: 2 }],
  };
  assert.throws(() => saveOrder(s, 'technician', { ...save, checks: [] }, true));
  assert.throws(() =>
    saveOrder(s, 'technician', { ...save, usedParts: [{ code: 'UNKNOWN', quantity: 1 }] }, true),
  );
  assert.throws(() =>
    saveOrder(
      s,
      'technician',
      { ...save, usedParts: [{ code: DEMO_PARTS[0].code, quantity: 0 }] },
      true,
    ),
  );
  s = saveOrder(s, 'technician', save, false);
  assert.equal(s.orders[0].sync, 'local'); // queued records remain queued until explicit demo sync
  assert.equal(s.queue.length, 1);
  assert.ok(s.orders[0].completedAt);
  assert.throws(() => saveOrder(s, 'technician', { ...save, notes: 'Sonradan değişiklik' }, true));
  assert.throws(() => setRequestStatus(s, 'admin', id, 'Tamamlandı'));
  s = syncDemo(s, true);
  assert.equal(s.orders[0].sync, 'demo-synced');
  s = setRequestStatus(s, 'admin', id, 'Tamamlandı');
  assert.equal(s.requests[0].status, 'Tamamlandı');
  assert.equal(s.requests[0].history?.length, 4);
});
test('event-linked order requires same machine and prevents duplicate open work', () => {
  let s = seed();
  const e = s.events[0];
  assert.throws(() => createOrder(s, 'admin', '1', 'İnceleme', 'Arıza', { eventId: e.id }));
  s = createOrder(s, 'admin', e.machineId, 'İnceleme', 'Arıza', { eventId: e.id, offline: true });
  assert.equal(s.orders[0].eventId, e.id);
  assert.equal(s.queue[0], s.orders[0].id);
  assert.throws(() => createOrder(s, 'admin', e.machineId, 'İnceleme', 'Arıza', { eventId: e.id }));
});
