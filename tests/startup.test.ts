import assert from 'node:assert/strict';
import test from 'node:test';
import {
  SPLASH_COLUMNS,
  SPLASH_ROWS,
  SPLASH_FRAME_COUNT,
  SPLASH_FRAME_MS,
  SPLASH_MIN_MS,
  splashTile,
  mayDismissSplash,
} from '../src/domain/startup';

test('startup waits for both provider readiness and minimum display when motion is enabled', () => {
  assert.equal(mayDismissSplash(false, false, false), false);
  assert.equal(mayDismissSplash(false, true, false), false);
  assert.equal(mayDismissSplash(true, false, false), false);
  assert.equal(mayDismissSplash(true, true, false), true);
});
test('reduced motion skips optional delay but never bypasses provider readiness', () => {
  assert.equal(mayDismissSplash(false, true, true), false);
  assert.equal(mayDismissSplash(true, false, true), true);
});
test('all 20 sprite tiles are unique and bounded; looping wraps without overrun', () => {
  const seen = new Set<string>();
  for (let i = 0; i < SPLASH_FRAME_COUNT; i++) {
    const tile = splashTile(i);
    assert.ok(tile.column >= 0 && tile.column < SPLASH_COLUMNS);
    assert.ok(tile.row >= 0 && tile.row < SPLASH_ROWS);
    seen.add(JSON.stringify(tile));
  }
  assert.equal(seen.size, 20);
  assert.deepEqual(splashTile(0), splashTile(SPLASH_FRAME_COUNT));
  assert.deepEqual(splashTile(-1), splashTile(SPLASH_FRAME_COUNT - 1));
  assert.equal(SPLASH_MIN_MS, SPLASH_FRAME_COUNT * SPLASH_FRAME_MS);
});
