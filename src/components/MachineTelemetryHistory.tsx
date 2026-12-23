import { useState } from "react";
import { View } from "../web/layout";
import { Svg, Circle, Line, Polyline, SvgText } from "../web/layout";
import type { ForkliftDto, TelemetryDto } from "../services/generated/models";
import { C } from "../theme";
import { finite } from "../domain/livePresentation";
import {
  chartLimits,
  chartSamples,
  effectiveLimits,
  historyUnits,
  observedFlag,
  orderedTelemetry,
  directionLabel,
  type HistoryMetric,
} from "../domain/machinePresentation";
import {
  describeMeasurements,
  crossesBound,
  observedCounterChange,
  readingBound,
} from "../domain/telemetryAnalysis";
import { Button, Card, Chips, Pill, Section, T, shared } from "./ui";

const format = (value: unknown, unit = "") =>
  finite(value)
    ? value.toLocaleString("tr-TR", { maximumFractionDigits: 2 }) + unit
    : "—";
const clock = (ts: number | undefined) =>
  ts === undefined
    ? "—"
    : new Date(ts).toLocaleString("tr-TR", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });

function Reading({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
      <T variant="caption">{label}</T>
      <T variant="h3" style={{ fontVariant: ["tabular-nums"] }}>
        {value}
      </T>
    </View>
  );
}

export function MachineTelemetryHistory({
  machine,
  history,
}: {
  machine: ForkliftDto;
  history: TelemetryDto[];
}) {
  const [selected, setSelected] = useState<HistoryMetric>("Akü");
  const [selectedReading, setSelectedReading] = useState<string | null>(null);
  const pro = machine.displayType === "pro";
  const items: readonly HistoryMetric[] = pro
    ? ["Akü", "Motor", "Hız", "Çalışma", "Yük", "Mast", "Eğim"]
    : ["Akü", "Motor", "Hız", "Çalışma"];
  const metric = items.includes(selected) ? selected : "Akü";
  const limits = effectiveLimits(machine);
  const threshold =
    metric === "Akü"
      ? limits.battery
      : metric === "Motor"
        ? limits.temperature
        : metric === "Hız"
          ? limits.speed
          : metric === "Yük"
            ? limits.capacity
            : undefined;
  const bound = readingBound(threshold, metric === "Akü" ? "low" : "high");
  // The displayed graph and statistics use every timestamped record in this server page.
  const rows = orderedTelemetry(history);
  const samples = chartSamples(history, metric, Math.max(1, history.length));
  const stats = describeMeasurements(samples, bound);
  const domain = chartLimits(
    samples.flatMap((s) => (finite(s.value) ? [s.value] : [])),
    metric,
    bound?.value,
  );
  const unit = historyUnits[metric];
  const start = samples[0]?.timestamp;
  const end = samples.at(-1)?.timestamp;
  const keys = rows.map((row, i) =>
    row.sample.id !== undefined
      ? "id:" + row.sample.id
      : "time:" +
        row.timestamp +
        ":" +
        rows.slice(0, i).filter((r) => r.timestamp === row.timestamp).length,
  );
  const selectedIndex =
    selectedReading === null ? -1 : keys.indexOf(selectedReading);
  const index = selectedIndex >= 0 ? selectedIndex : rows.length - 1;
  const moveTo = (next: number) => {
    if (next >= 0 && next < rows.length)
      setSelectedReading(next === rows.length - 1 ? null : keys[next]);
  };
  const point = samples[index];
  const reading = rows[index]?.sample;
  const min = domain?.min ?? 0,
    max = domain?.max ?? 1;
  const x = (ts: number) =>
    start === undefined || end === undefined || start === end
      ? 168
      : 42 + ((ts - start) / (end - start)) * 268;
  const y = (v: number) => 110 - ((v - min) / Math.max(1, max - min)) * 96;
  const color = metric === "Motor" ? C.accent : C.blue;
  const segments: string[][] = [];
  let segment: string[] = [];
  samples.forEach((s) => {
    if (finite(s.value)) segment.push(x(s.timestamp) + "," + y(s.value));
    else if (segment.length) {
      segments.push(segment);
      segment = [];
    }
  });
  if (segment.length) segments.push(segment);
  const counterChange = observedCounterChange(history);
  return (
    <>
      <Card>
        <Section title="Ölçüm grafiği" />
        <Chips
          items={items}
          value={metric}
          onChange={(value) => {
            setSelected(value);
            setSelectedReading(null);
          }}
        />
        {domain && stats.count ? (
          <>
            <View style={shared.between}>
              <View style={{ flex: 1, gap: 2 }}>
                <T variant="caption">
                  {selectedIndex < 0
                    ? "Son zaman damgalı kayıt"
                    : "Seçili ölçüm"}
                </T>
                <T
                  variant="value"
                  color={crossesBound(point?.value, bound) ? C.red : C.ink}
                >
                  {format(point?.value, unit)}
                </T>
              </View>
              <Pill label={stats.count + " geçerli ölçüm"} tone="blue" />
            </View>
            <Svg
              width="100%"
              height={160}
              viewBox="0 0 320 126"
              accessibilityLabel={metric + " zaman damgalı telemetri grafiği"}
            >
              {[min, (min + max) / 2, max].map((v, i) => (
                <ReactGridLine key={i} text={format(v)} y={y(v)} />
              ))}
              {bound ? (
                <Line
                  x1={42}
                  x2={312}
                  y1={y(bound.value)}
                  y2={y(bound.value)}
                  stroke={C.red}
                  strokeWidth={1.2}
                  strokeDasharray="5 4"
                />
              ) : null}
              {segments.map((points, i) =>
                points.length > 1 ? (
                  <Polyline
                    key={i}
                    points={points.join(" ")}
                    fill="none"
                    stroke={color}
                    strokeWidth={2.5}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                ) : null,
              )}
              {point ? (
                <Line
                  x1={x(point.timestamp)}
                  x2={x(point.timestamp)}
                  y1={10}
                  y2={114}
                  stroke={C.muted}
                  strokeDasharray="3 3"
                />
              ) : null}
              {samples.map((s, i) =>
                finite(s.value) ? (
                  <Circle
                    key={i}
                    cx={x(s.timestamp)}
                    cy={y(s.value)}
                    r={i === index ? 5 : 2.8}
                    fill={crossesBound(s.value, bound) ? C.red : color}
                    stroke={i === index ? C.surface : undefined}
                    strokeWidth={i === index ? 1.8 : 0}
                  />
                ) : null,
              )}
            </Svg>
            <View style={shared.between}>
              <T variant="caption" style={{ flex: 1 }}>
                {clock(start)}
              </T>
              <T variant="caption" style={{ flex: 1, textAlign: "right" }}>
                {clock(end)}
              </T>
            </View>
            <View style={shared.hairline} />
            <View style={shared.grid}>
              <Reading label="En düşük" value={format(stats.min, unit)} />
              <Reading label="Ortalama" value={format(stats.average, unit)} />
              <Reading label="En yüksek" value={format(stats.max, unit)} />
            </View>
            <T variant="caption">
              Ortalama, bu sayfadaki ölçümlerin aritmetik ortalamasıdır.
            </T>
            {bound ? (
              <View
                style={{
                  gap: 3,
                  backgroundColor: stats.beyond ? C.redBg : C.neutralBg,
                  borderRadius: 8,
                  padding: 10,
                }}
              >
                <T variant="small" color={stats.beyond ? C.red : C.ink}>
                  {bound.direction === "low"
                    ? "Tanımlı alt eşik: "
                    : "Tanımlı üst sınır: "}
                  {format(bound.value, unit)}
                </T>
                <T variant="caption" color={stats.beyond ? C.red : C.muted}>
                  {stats.beyond} / {stats.count} ölçüm{" "}
                  {bound.direction === "low"
                    ? "alt eşikte veya altında"
                    : "üst sınırın üzerinde"}
                </T>
              </View>
            ) : null}
          </>
        ) : (
          <T variant="small" color={C.muted}>
            Bu ölçüm için zaman damgalı geçerli veri yok.
          </T>
        )}
        {stats.missing || history.length !== rows.length ? (
          <T variant="caption">
            Bu metrik için {stats.missing} eksik/geçersiz ölçüm
            {history.length !== rows.length
              ? " · " +
                (history.length - rows.length) +
                " geçersiz zaman damgalı kayıt"
              : ""}
            .
          </T>
        ) : null}
      </Card>
      {reading && point ? (
        <Card>
          <Section title="Ölçüm ayrıntısı" />
          <View style={shared.between}>
            <T variant="small" style={{ flex: 1 }}>
              {clock(point.timestamp)}
            </T>
            <T variant="caption">
              {index + 1} / {rows.length}
            </T>
          </View>
          <View style={shared.grid}>
            <Button
              label="Önceki ölçüm"
              kind="outline"
              style={{ flex: 1, paddingHorizontal: 5 }}
              disabled={index <= 0}
              onPress={() => moveTo(index - 1)}
            />
            <Button
              label="Sonraki ölçüm"
              kind="outline"
              style={{ flex: 1, paddingHorizontal: 5 }}
              disabled={index >= rows.length - 1}
              onPress={() => moveTo(index + 1)}
            />
          </View>
          <View style={shared.hairline} />
          <View style={shared.grid}>
            <Reading label="Akü" value={format(reading.batteryPercent, "%")} />
            <Reading
              label="Motor"
              value={format(reading.motorTemperatureC, " °C")}
            />
            <Reading label="Hız" value={format(reading.speedKmh, " km/sa")} />
          </View>
          <View style={shared.grid}>
            <Reading
              label="Çalışma"
              value={format(reading.operatingHours, " sa")}
            />
            <Reading label="Yön" value={directionLabel(reading.direction)} />
            <Reading label="Sinyal" value={format(reading.rssi, " dBm")} />
          </View>
          {pro ? (
            <View style={shared.grid}>
              <Reading label="Yük" value={format(reading.loadKg, " kg")} />
              <Reading label="Mast" value={format(reading.liftHeightM, " m")} />
              <Reading label="Eğim" value={format(reading.tiltAngleDeg, "°")} />
            </View>
          ) : null}
          <View style={shared.hairline} />
          <View style={shared.grid}>
            <Reading
              label="Operatör"
              value={observedFlag(
                reading.seatOccupied,
                "Koltuk dolu",
                "Koltuk boş",
              )}
            />
            <Reading
              label="Emniyet kemeri"
              value={observedFlag(
                reading.seatBeltFastened,
                "Takılı",
                "Takılı değil",
              )}
            />
          </View>
          {reading.faultCode ? (
            <T variant="small">Arıza kodu: {reading.faultCode}</T>
          ) : null}
        </Card>
      ) : null}
      {rows.length >= 2 ? (
        <Card>
          <Section title="Çalışma sayacı değişimi" />
          <T variant="value">{format(counterChange, " sa")}</T>
          <T variant="caption">
            {counterChange === undefined
              ? "Sayaç eksik, sıfırlanmış veya tutarsız; değişim hesaplanamadı."
              : "Bu sayfadaki ilk ve son zaman damgalı sayaç arasındaki fark. Vardiya performansı veya toplam dönem süresi değildir."}
          </T>
        </Card>
      ) : null}
    </>
  );
}
function ReactGridLine({ text, y }: { text: string; y: number }) {
  return (
    <>
      <Line
        x1={42}
        x2={312}
        y1={y}
        y2={y}
        stroke={C.line}
        strokeDasharray="3 3"
      />
      <SvgText x={38} y={y + 3} fill={C.muted} fontSize={9} textAnchor="end">
        {text}
      </SvgText>
    </>
  );
}
