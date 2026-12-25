import type {
  ForkliftDto,
  ForkliftListDto,
  TelemetryDto,
} from "../services/generated/models";
import { finite, isTestSerial } from "./livePresentation";
import { effectiveLimits, telemetryTime } from "./machinePresentation";

export const OPERATION_HISTORY_SIZE = 24;
// Visual freshness only; the actual device connection is reported by the service.
export const VISUAL_FRESH_MS = 120_000;
const dateMs = (value?: string | null) => {
  const timestamp = Date.parse(value ?? "");
  return finite(timestamp) ? timestamp : undefined;
};
const nonnegative = (value: unknown) =>
  finite(value) && value >= 0 ? value : undefined;
const numeric = (value: unknown) => (finite(value) ? value : undefined);
const battery = (value: unknown) =>
  finite(value) && value >= 0 && value <= 100 ? value : undefined;

export type OperationFrame = {
  timestamp: number;
  battery?: number;
  speed?: number;
  load?: number;
  temperature?: number;
  lift?: number;
  steering?: number;
  hours?: number;
  direction?: string | null;
  fault?: string | null;
};

export function operationSamples(
  id: number,
  items: readonly TelemetryDto[] = [],
): OperationFrame[] {
  return items
    .flatMap((s) => {
      if (s.forkliftId !== id) return [];
      const timestamp = dateMs(s.serverTimestamp) ?? telemetryTime(s);
      if (timestamp === undefined) return [];
      return [
        {
          timestamp,
          battery: battery(s.batteryPercent),
          speed: nonnegative(s.speedKmh),
          load: nonnegative(s.loadKg),
          temperature: numeric(s.motorTemperatureC),
          lift: nonnegative(s.liftHeightM),
          steering: numeric(s.steeringAngleDeg),
          hours: nonnegative(s.operatingHours),
          direction: s.direction,
          fault: s.faultCode,
        },
      ];
    })
    .sort((a, b) => a.timestamp - b.timestamp)
    .slice(-OPERATION_HISTORY_SIZE);
}

// Do not fill missing sensor values from a different measurement.
export function liveOperationFrame(
  machine: ForkliftDto,
  samples: readonly OperationFrame[],
): OperationFrame | undefined {
  const latest = samples.at(-1);
  const timestamp = dateMs(machine.lastTelemetryAt);
  if (latest && (timestamp === undefined || latest.timestamp >= timestamp))
    return latest;
  if (timestamp === undefined) return undefined;
  return {
    timestamp,
    battery: battery(machine.lastBatteryPercent),
    speed: nonnegative(machine.lastSpeedKmh),
    load: nonnegative(machine.lastLoadKg),
    temperature: numeric(machine.lastMotorTemperatureC),
    lift: nonnegative(machine.lastLiftHeightM),
    hours: nonnegative(machine.operatingHours),
    direction: machine.lastDirection,
    fault: machine.lastFaultCode,
  };
}

export function freshOperationFrame(
  frame: OperationFrame | undefined,
  now: number,
) {
  if (!frame) return false;
  const age = now - frame.timestamp;
  return age >= -5000 && age <= VISUAL_FRESH_MS;
}

export function operationMotion(
  frame: OperationFrame | undefined,
  allow: boolean,
) {
  if (!allow || !frame || !finite(frame.speed) || frame.speed <= 0)
    return "stopped";
  return frame.direction === "F"
    ? "forward"
    : frame.direction === "R"
      ? "reverse"
      : "stopped";
}

export function operationAlert(
  kind: "battery" | "temperature" | "load" | "speed",
  value: number | undefined,
  m: ForkliftDto,
) {
  const limit = effectiveLimits(m)[kind === "load" ? "capacity" : kind];
  if (!finite(value) || !finite(limit) || limit <= 0) return false;
  return kind === "battery" ? value <= limit : value > limit;
}

export function preferredOperationId(
  items: readonly ForkliftListDto[],
  current?: number,
) {
  const valid = items.filter((m) => finite(m.id) && m.id > 0);
  if (valid.some((m) => m.id === current)) return current;
  return (
    valid.find(
      (m) =>
        isTestSerial(m.serialNumber) && /-SUNUM$/i.test(m.serialNumber ?? ""),
    ) ?? valid[0]
  )?.id;
}
