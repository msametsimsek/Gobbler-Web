import test from 'node:test';
import assert from 'node:assert/strict';
import { createDemoCommitQueue } from '../src/services/demoCommitQueue';
test('failed storage write never publishes an unsaved update; next action uses persisted state', async () => {
  let state = 0;
  let fail = true;
  const published: number[] = [];
  const commit = createDemoCommitQueue(
    () => state,
    async () => {
      if (fail) {
        fail = false;
        throw new Error('Disk write failed');
      }
    },
    (next) => {
      state = next;
      published.push(next);
    },
  );
  await assert.rejects(commit((x) => x + 1));
  assert.equal(state, 0);
  await commit((x) => x + 1);
  assert.deepEqual(published, [1]);
});
test('concurrent local changes commit in order without lost updates', async () => {
  let state = 0;
  const writes: number[] = [];
  const commit = createDemoCommitQueue(
    () => state,
    async (next) => {
      writes.push(next);
    },
    (next) => {
      state = next;
    },
  );
  await Promise.all([commit((x) => x + 1), commit((x) => x + 2), commit((x) => x + 3)]);
  assert.deepEqual(writes, [1, 3, 6]);
  assert.equal(state, 6);
});

import { seed } from '../src/domain/seed';
import { decodeDemoState } from '../src/services/demoStateCodec';
test('existing version-one storage is retained byte-for-byte semantically; invalid storage is not seeded over', () => {
  const saved = seed();
  saved.orders[0].notes = 'Önceden kaydedilmiş not';
  saved.orders[0].sync = 'local';
  saved.queue.push(saved.orders[0].id);
  assert.deepEqual(decodeDemoState(JSON.stringify(saved)), saved);
  assert.throws(() => decodeDemoState('{broken'));
  assert.throws(() => decodeDemoState(JSON.stringify({ ...saved, version: 9 })));
  assert.equal(decodeDemoState(null).version, 1);
});
