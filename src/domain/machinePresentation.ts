import { catalog } from './catalog';
import { finite, visibleModelName } from './livePresentation';
import type { ForkliftDto, TelemetryDto } from '../services/generated/models';
import type { Tone } from '../theme';

export type CatalogModel = (typeof catalog)[number];
const normalize = (v: string) =>
  v
    .trim()
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .replace(/\s*-\s*/g, '-');
export function matchCatalog(
  name?: string | null,
  serial?: string | null,
): CatalogModel | undefined {
  const normalized = normalize(visibleModelName(name, serial));
  // Exact model match only. Unknown or non-demo custom titles stay unillustrated.
  return catalog.find((item) => normalize(item.name) === normalized);
}

export type HistoryMetric = 'Akü' | 'Motor' | 'Hız' | 'Çalışma' | 'Yük' | 'Mast' | 'Eğim';
const metricFields = {
  Akü: 'batteryPercent',
  Motor: 'motorTemperatureC',
  Hız: 'speedKmh',
  Yük: 'loadKg',
  Çalışma: 'operatingHours',
  Mast: 'liftHeightM',
  Eğim: 'tiltAngleDeg',
} as const;
export const historyUnits: Record<HistoryMetric, string> = {
  Akü: '%',
  Motor: ' °C',
  Hız: ' km/sa',
  Yük: ' kg',
  Çalışma: ' sa',
  Mast: ' m',
  Eğim: '°',
};
export function telemetryTime(s: TelemetryDto) {
  const device = Date.parse(s.deviceTimestamp ?? '');
  if (Number.isFinite(device)) return device;
  const server = Date.parse(s.serverTimestamp ?? '');
  return Number.isFinite(server) ? server : undefined;
}
export function orderedTelemetry(history: readonly TelemetryDto[]) {
  return history
    .flatMap((sample) => {
      const timestamp = telemetryTime(sample);
      return timestamp === undefined ? [] : [{ sample, timestamp }];
    })
    .sort((a, b) => a.timestamp - b.timestamp);
}
export function chartSamples(history: readonly TelemetryDto[], metric: HistoryMetric, count = 12) {
  // Preserve missing measurements so graphs never join across missing samples.
  return orderedTelemetry(history)
    .slice(-count)
    .map(({ sample, timestamp }) => {
      const value = sample[metricFields[metric]];
      const valid =
        finite(value) &&
        (metric !== 'Akü' || (value >= 0 && value <= 100)) &&
        (metric !== 'Çalışma' || value >= 0);
      return { timestamp, value: valid ? value : undefined };
    });
}
export function chartLimits(
  values: readonly number[],
  metric: HistoryMetric,
  threshold?: number | null,
) {
  if (!values.length) return undefined;
  const candidates = finite(threshold) ? [...values, threshold] : [...values];
  if (metric === 'Akü')
    return { min: Math.min(0, ...candidates), max: Math.max(100, ...candidates) };
  const min = Math.min(...candidates);
  return { min, max: Math.max(min + 1, ...candidates) };
}
export function effectiveLimits(m: ForkliftDto) {
  return {
    battery: m.thresholds?.lowBatteryPercent ?? m.lowBatteryPercent,
    temperature: m.thresholds?.maxMotorTemperatureC ?? m.maxMotorTemperatureC,
    capacity: m.thresholds?.ratedCapacityKg ?? m.ratedCapacityKg,
    speed: m.thresholds?.speedLimitKmh ?? m.speedLimitKmh,
    interval: m.thresholds?.maintenanceIntervalHours ?? m.maintenanceIntervalHours,
  };
}
export function meterRatio(value: unknown, max: unknown) {
  if (!finite(value) || !finite(max) || max <= 0) return undefined;
  return Math.min(100, Math.max(0, (value / max) * 100));
}
export function speedTone(m: ForkliftDto): Tone {
  const max = effectiveLimits(m).speed;
  const speed = m.lastSpeedKmh;
  if (!finite(speed) || !finite(max) || max <= 0) return 'neutral';
  return speed > max ? 'amber' : 'green';
}
export function maintenanceProgress(m: ForkliftDto) {
  const next = m.nextMaintenanceHours;
  const remaining = m.remainingMaintenanceHours;
  if (!finite(next) || !finite(remaining)) return undefined;
  const last = m.lastMaintenanceHours;
  // Prefer an actual maintenance cycle; otherwise configured period only.
  const interval = finite(last) && next > last ? next - last : effectiveLimits(m).interval;
  if (!finite(interval) || interval <= 0) return undefined;
  return meterRatio(interval - remaining, interval);
}
export function directionLabel(direction?: string | null) {
  return direction === 'F'
    ? 'İleri'
    : direction === 'R'
      ? 'Geri'
      : direction === 'N'
        ? 'Boşta'
        : direction || '—';
}
export function observedFlag(value: boolean | null | undefined, yes: string, no: string) {
  return value === true ? yes : value === false ? no : '—';
}
