import { seed } from '../domain/seed';
import type { DemoState } from '../domain/model';

/** Preserve version-one records. Only absent storage gets a fresh seed.
 * Malformed or unsupported saved data is never silently replaced. */
export function decodeDemoState(raw: string | null): DemoState {
  if (raw === null) return seed();
  try {
    const x = JSON.parse(raw);
    if (
      x &&
      x.version === 1 &&
      Number.isInteger(x.sequence) &&
      Array.isArray(x.machines) &&
      Array.isArray(x.events) &&
      Array.isArray(x.requests) &&
      Array.isArray(x.orders) &&
      Array.isArray(x.queue) &&
      typeof x.forcedOffline === 'boolean'
    )
      return x as DemoState;
  } catch {
    /* leave stored bytes intact */
  }
  throw new Error('Demo deposu okunamadı; mevcut kayıtlar korunuyor.');
}
