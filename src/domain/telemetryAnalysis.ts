import type { GetGobblerTelemetryGetListParams, TelemetryDto } from '../services/generated/models';
import { finite } from './livePresentation';
import { orderedTelemetry } from './machinePresentation';

export const historyRanges = ['Son kayıtlar', '1 saat', '24 saat', '7 gün'] as const;
export type HistoryRange = (typeof historyRanges)[number];
const duration: Record<Exclude<HistoryRange, 'Son kayıtlar'>, number> = {
  '1 saat': 3600000,
  '24 saat': 86400000,
  '7 gün': 604800000,
};

// Range snapshots use exact UTC instants. No fabricated dates or new API fields.
export function telemetryParams(
  machineId: number,
  page: number,
  range: HistoryRange,
  anchor: number,
): GetGobblerTelemetryGetListParams {
  return {
    ForkliftId: machineId,
    'PageRequest.Page': page,
    'PageRequest.PageSize': 50,
    ...(range === 'Son kayıtlar'
      ? {}
      : {
          StartDate: new Date(anchor - duration[range]).toISOString(),
          EndDate: new Date(anchor).toISOString(),
        }),
  };
}
export type Measurement = { timestamp: number; value?: number };
export type ReadingBound = { value: number; direction: 'low' | 'high' };

export function readingBound(value: unknown, direction: 'low' | 'high'): ReadingBound | undefined {
  if (!finite(value)) return undefined;
  if (direction === 'low' && (value < 0 || value > 100)) return undefined;
  return { value, direction };
}

export function crossesBound(value: unknown, bound?: ReadingBound) {
  return (
    finite(value) &&
    !!bound &&
    (bound.direction === 'low' ? value <= bound.value : value > bound.value)
  );
}
export function describeMeasurements(samples: readonly Measurement[], bound?: ReadingBound) {
  const values = samples.flatMap((s) => (finite(s.value) ? [s.value] : []));
  const count = values.length;
  return {
    count,
    missing: samples.length - count,
    min: count ? Math.min(...values) : undefined,
    max: count ? Math.max(...values) : undefined,
    average: count ? values.reduce((sum, value) => sum + value, 0) / count : undefined,
    beyond: bound && count ? values.filter((v) => crossesBound(v, bound)).length : undefined,
  };
}

// Only estimate counter change on the displayed page, not utilization, uptime or shift hours.
// Counter reset, negative/missing values and conflicting duplicate timestamps make it unknown.
export function observedCounterChange(history: readonly TelemetryDto[]) {
  const rows = orderedTelemetry(history);
  if (rows.length < 2 || rows[0].timestamp === rows.at(-1)?.timestamp) return undefined;
  if (rows.some(({ sample }) => !finite(sample.operatingHours) || sample.operatingHours < 0))
    return undefined;
  for (let i = 1; i < rows.length; i++) {
    const prev = rows[i - 1];
    const curr = rows[i];
    if (curr.sample.operatingHours! < prev.sample.operatingHours!) return undefined;
    if (
      curr.timestamp === prev.timestamp &&
      curr.sample.operatingHours !== prev.sample.operatingHours
    )
      return undefined;
  }
  return rows.at(-1)!.sample.operatingHours! - rows[0].sample.operatingHours!;
}
