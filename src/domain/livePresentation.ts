import type { ForkliftDto, ForkliftEventDto } from '../services/generated/models';
import type { Tone } from '../theme';

export const isTestSerial = (serial?: string | null) => /^GBL-DEMO-/i.test(serial ?? '');
export const visibleModelName = (name?: string | null, serial?: string | null) =>
  isTestSerial(serial)
    ? (name ?? 'Makine').replace(/\s*\[DEMO [A-F0-9]{6}\]$/i, '')
    : (name ?? 'Makine');

export function finite(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

// On the list DTO no effective battery threshold exists. Only a real, open
// low-battery event can mark the list item amber; otherwise keep it neutral.
export function openLowBatteryIds(events: readonly ForkliftEventDto[] | undefined): Set<number> {
  return new Set(
    (events ?? [])
      .filter((e) => e.eventType === 'low_battery' && e.isOpen === true && finite(e.forkliftId))
      .map((e) => e.forkliftId!),
  );
}

function metricTone(value: unknown, threshold: unknown, low: boolean): Tone {
  if (!finite(value) || !finite(threshold)) return 'neutral';
  return (low ? value <= threshold : value > threshold) ? (low ? 'amber' : 'red') : 'green';
}
export function metricTones(m: ForkliftDto) {
  return {
    battery: metricTone(
      m.lastBatteryPercent,
      m.thresholds?.lowBatteryPercent ?? m.lowBatteryPercent,
      true,
    ),
    motor: metricTone(
      m.lastMotorTemperatureC,
      m.thresholds?.maxMotorTemperatureC ?? m.maxMotorTemperatureC,
      false,
    ),
    load: metricTone(m.lastLoadKg, m.thresholds?.ratedCapacityKg ?? m.ratedCapacityKg, false),
  };
}

export function showPager(
  data?: { pages?: number; count?: number; hasPrevious?: boolean; hasNext?: boolean },
  page = 0,
) {
  if (!data) return false;
  return page > 0 || !!data.hasPrevious || !!data.hasNext || (data.pages ?? 0) > 1;
}
