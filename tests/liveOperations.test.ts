import test from "node:test";
import assert from "node:assert/strict";
import {
  freshOperationFrame,
  liveOperationFrame,
  operationAlert,
  operationMotion,
  operationSamples,
  preferredOperationId,
} from "../src/domain/liveOperations";
const ts = "2026-12-25T08:00:00Z";
const t = Date.parse(ts);

test("history is scoped to selected machine and ordered by server receipt; no invented measurements", () => {
  const frames = operationSamples(42, [
    {
      forkliftId: 42,
      serverTimestamp: ts,
      batteryPercent: 15,
      direction: "F",
      speedKmh: 3,
    },
    { forkliftId: 43, serverTimestamp: ts, batteryPercent: 100 },
    {
      forkliftId: 42,
      serverTimestamp: "2026-12-25T07:59:00Z",
      deviceTimestamp: "2026-12-25T09:00:00Z",
      batteryPercent: 75,
    },
    { forkliftId: 42, serverTimestamp: "bad" },
    { serverTimestamp: ts, batteryPercent: 50 },
  ]);
  assert.equal(frames.length, 2);
  assert.equal(frames[0].battery, 75);
  assert.equal(frames[1].battery, 15);
  assert.equal(frames[1].temperature, undefined);
  assert.equal(frames[1].load, undefined);
});
test("history preserves legitimate zeroes but rejects invalid battery/speed/lift", () => {
  const [a, b] = operationSamples(1, [
    {
      forkliftId: 1,
      serverTimestamp: ts,
      batteryPercent: 0,
      speedKmh: 0,
      liftHeightM: 0,
    },
    {
      forkliftId: 1,
      serverTimestamp: "2026-12-25T08:01:00Z",
      batteryPercent: 110,
      speedKmh: -1,
      liftHeightM: -1,
    },
  ]);
  assert.equal(a.battery, 0);
  assert.equal(a.speed, 0);
  assert.equal(a.lift, 0);
  assert.equal(b.battery, undefined);
  assert.equal(b.speed, undefined);
  assert.equal(b.lift, undefined);
});
test("newer fleet summary does not borrow historic measurements", () => {
  const frames = operationSamples(1, [
    {
      forkliftId: 1,
      serverTimestamp: ts,
      steeringAngleDeg: 12,
      batteryPercent: 50,
      liftHeightM: 2,
    },
  ]);
  const m = {
    id: 1,
    lastTelemetryAt: "2026-12-25T08:01:00Z",
    lastBatteryPercent: 8,
  };
  const f = liveOperationFrame(m, frames);
  assert.equal(f?.battery, 8);
  assert.equal(f?.steering, undefined);
  assert.equal(f?.lift, undefined);
  assert.equal(
    liveOperationFrame({ ...m, lastTelemetryAt: ts }, frames)?.steering,
    12,
  );
  assert.equal(
    liveOperationFrame({ id: 1, lastBatteryPercent: 32 }, []),
    undefined,
  );
});
test("visual motion is only active for allowed, observed directional movement", () => {
  const frame = { timestamp: t, speed: 4, direction: "F" };
  assert.equal(freshOperationFrame(frame, t + 10000), true);
  assert.equal(freshOperationFrame(frame, t + 121000), false);
  assert.equal(freshOperationFrame(frame, t - 6000), false);
  assert.equal(operationMotion(frame, true), "forward");
  assert.equal(operationMotion({ ...frame, direction: "R" }, true), "reverse");
  assert.equal(operationMotion(frame, false), "stopped");
  assert.equal(operationMotion({ ...frame, speed: 0 }, true), "stopped");
  assert.equal(operationMotion({ ...frame, direction: "N" }, true), "stopped");
  assert.equal(operationMotion(undefined, true), "stopped");
});
test("only service-defined effective thresholds drive warnings", () => {
  assert.equal(operationAlert("battery", 15, { lowBatteryPercent: 20 }), true);
  assert.equal(
    operationAlert("temperature", 105, {
      thresholds: { maxMotorTemperatureC: 110 },
      maxMotorTemperatureC: 90,
    }),
    false,
  );
  assert.equal(operationAlert("load", 3001, { ratedCapacityKg: 3000 }), true);
  assert.equal(operationAlert("speed", 15, { speedLimitKmh: 10 }), true);
  assert.equal(operationAlert("temperature", 105, {}), false);
  assert.equal(
    operationAlert("battery", undefined, { lowBatteryPercent: 20 }),
    false,
  );
});
test("presentation serial preferred without replacing an existing available selection", () => {
  const items = [
    { id: 1, serialNumber: "A" },
    { id: 2, serialNumber: "GBL-DEMO-123ABC-SUNUM" },
  ];
  assert.equal(preferredOperationId(items), 2);
  assert.equal(preferredOperationId(items, 1), 1);
  assert.equal(preferredOperationId(items, 3), 2);
  assert.equal(preferredOperationId([{ id: 0 }, {}]), undefined);
});
