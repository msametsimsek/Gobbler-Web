import { Pressable, View } from "../web/layout";
import { Svg, Circle } from "../web/layout";
import { ChevronRight } from "lucide-react";
import type { DashboardSummaryDto } from "../services/generated/models";
import {
  connectionSummary,
  countText,
  statusRows,
  eventBreakdown,
  topMachines,
  durationText,
  validCount,
  validId,
  type FleetFilter,
} from "../domain/fleetReports";
import { isTestSerial } from "../domain/livePresentation";
import { C, tones } from "../theme";
import { Card, Pill, Progress, Section, T, shared } from "./ui";

export function FleetConnectionCard({
  summary,
  onFilter,
}: {
  summary: DashboardSummaryDto;
  onFilter: (filter: FleetFilter) => void;
}) {
  const data = connectionSummary(summary);
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const colors = [C.green, C.accent, "#C8D2DA"];
  let offset = 0;
  return (
    <Card>
      <Section title="Filo bağlantı durumu" />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 15 }}>
        <View
          style={{
            width: 126,
            height: 126,
            position: "relative",
            flexShrink: 0,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <Svg
            width={126}
            height={126}
            viewBox="0 0 126 126"
            style={{ position: "absolute" }}
          >
            <Circle
              cx={63}
              cy={63}
              r={radius}
              fill="none"
              stroke={C.line}
              strokeWidth={12}
            />
            {data.complete && data.total
              ? data.rows.map((row, i) => {
                  const segment = (row.count! / data.total!) * circumference;
                  const start = offset;
                  offset += segment;
                  return segment > 0 ? (
                    <Circle
                      key={row.label}
                      cx={63}
                      cy={63}
                      r={radius}
                      fill="none"
                      stroke={colors[i]}
                      strokeWidth={12}
                      strokeDasharray={[
                        segment,
                        Math.max(0, circumference - segment),
                      ]}
                      strokeDashoffset={-start}
                      rotation={-90}
                      originX={63}
                      originY={63}
                    />
                  ) : null;
                })
              : null}
          </Svg>
          <T variant="value">
            {data.percent === undefined ? "—" : Math.round(data.percent) + "%"}
          </T>
          <T variant="caption">Çevrimiçi</T>
        </View>
        <View style={{ flex: 1, gap: 5 }}>
          {data.rows.map((row, i) => (
            <Pressable
              key={row.label}
              accessibilityRole="button"
              accessibilityLabel={row.label + " makineleri aç"}
              onPress={() => onFilter(row.filter)}
              style={[shared.between, { minHeight: 39 }]}
            >
              <View style={[shared.row, { flex: 1, minWidth: 0, gap: 6 }]}>
                <View
                  style={{
                    height: 8,
                    width: 8,
                    borderRadius: 4,
                    backgroundColor: colors[i],
                  }}
                />
                <T variant="small" style={{ flex: 1 }}>
                  {row.label}
                </T>
              </View>
              <T variant="h3">{countText(row.count)}</T>
              <ChevronRight color={C.soft} size={15} />
            </Pressable>
          ))}
        </View>
      </View>
      {data.percent === undefined ? (
        <T variant="caption">
          {data.total === 0 && data.complete
            ? "Kayıtlı makine yok."
            : "Bağlantı sayıları eksik veya toplamla uyuşmuyor; oran hesaplanmadı."}
        </T>
      ) : (
        <T variant="caption">
          {countText(summary.onlineCount)} / {countText(data.total)} makine ·
          anlık bağlantı, kullanım oranı değildir.
        </T>
      )}
    </Card>
  );
}

export function FleetStatusCard({ summary }: { summary: DashboardSummaryDto }) {
  const rows = statusRows(summary);
  const max = Math.max(0, ...(rows?.map((r) => r.count ?? 0) ?? []));
  return (
    <Card>
      <Section title="Makine durumları" />
      {rows?.length ? (
        rows.map((row) => (
          <View key={row.key} style={{ gap: 5 }}>
            <View style={shared.between}>
              <T variant="small" style={{ flex: 1 }}>
                {row.label}
              </T>
              <T variant="h3">{countText(row.count)}</T>
            </View>
            {row.count !== undefined && max > 0 ? (
              <Progress
                value={(row.count / max) * 100}
                tone={
                  row.key === "active"
                    ? "green"
                    : row.key === "service"
                      ? "amber"
                      : "blue"
                }
              />
            ) : null}
          </View>
        ))
      ) : (
        <T variant="small" color={C.muted}>
          {rows ? "Durum dağılımı boş." : "Durum dağılımı belirtilmemiş."}
        </T>
      )}
    </Card>
  );
}

export function EventBreakdownCard({
  summary,
  title = "Olay türleri",
  showDuration = true,
}: {
  summary: DashboardSummaryDto;
  title?: string;
  showDuration?: boolean;
}) {
  const data = eventBreakdown(summary);
  return (
    <Card>
      <Section title={title} />
      {data?.rows.length ? (
        <>
          <View style={shared.between}>
            <T variant="caption" style={{ flex: 1 }}>
              Dönen gruplardaki olay toplamı
            </T>
            <T variant="h2">{countText(data.sum)}</T>
          </View>
          {data.rows.map((row) => (
            <View key={row.key} style={{ gap: 5 }}>
              <View style={shared.between}>
                <T variant="small" style={{ flex: 1 }}>
                  {row.label}
                </T>
                <T variant="h3">{countText(row.count)}</T>
              </View>
              {validCount(row.count) && data.max > 0 ? (
                <Progress value={(row.count / data.max) * 100} tone="blue" />
              ) : null}
              {showDuration ? (
                <T variant="caption">
                  Bildirilen olay süresi: {durationText(row.duration)}
                </T>
              ) : null}
            </View>
          ))}
          {showDuration ? (
            <T variant="caption">
              Bildirilen olay süreleri makinenin duruş süresi anlamına gelmez.
            </T>
          ) : null}
        </>
      ) : (
        <T variant="small" color={C.muted}>
          {data ? "Olay grubu dönmedi." : "Olay dağılımı belirtilmemiş."}
        </T>
      )}
    </Card>
  );
}

export function TopMachinesCard({
  summary,
  onMachine,
}: {
  summary: DashboardSummaryDto;
  onMachine: (id: number) => void;
}) {
  const machines = topMachines(summary);
  return (
    <Card>
      <Section title="Olay yoğunluğu yüksek makineler" />
      {machines?.length ? (
        machines.map((machine, i) => (
          <Pressable
            key={(machine.forkliftId ?? "row") + ":" + i}
            disabled={!validId(machine.forkliftId)}
            accessibilityRole={
              validId(machine.forkliftId) ? "button" : undefined
            }
            accessibilityLabel={
              (machine.serialNumber || "Makine") + " detayını aç"
            }
            onPress={() => {
              if (validId(machine.forkliftId)) onMachine(machine.forkliftId);
            }}
            style={{
              paddingVertical: 7,
              gap: 6,
              borderBottomWidth: i < machines.length - 1 ? 1 : 0,
              borderBottomColor: C.line,
            }}
          >
            <View style={shared.between}>
              <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                <T variant="h3">
                  {machine.serialNumber || "Seri no belirtilmemiş"}
                </T>
                {machine.customerName ? (
                  <T variant="caption">{machine.customerName}</T>
                ) : null}
                <View
                  style={{ flexDirection: "row", flexWrap: "wrap", gap: 5 }}
                >
                  {isTestSerial(machine.serialNumber) ? (
                    <Pill label="Test kaydı" />
                  ) : null}
                  {validCount(machine.criticalEventCount) &&
                  machine.criticalEventCount > 0 ? (
                    <Pill
                      tone="red"
                      label={countText(machine.criticalEventCount) + " kritik"}
                    />
                  ) : null}
                </View>
              </View>
              <View style={{ alignItems: "flex-end", gap: 2 }}>
                <T variant="h2" color={tones.blue.fg}>
                  {countText(machine.eventCount)}
                </T>
                <T variant="caption">olay</T>
              </View>
              {validId(machine.forkliftId) ? (
                <ChevronRight size={18} color={C.soft} />
              ) : null}
            </View>
          </Pressable>
        ))
      ) : (
        <T variant="small" color={C.muted}>
          {machines ? "Makine dönmedi." : "Makine dağılımı belirtilmemiş."}
        </T>
      )}
    </Card>
  );
}
