import { View } from "../web/layout";
import {
  AlertTriangle,
  Boxes,
  ChevronRight,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { C, toneFor, type Tone } from "../theme";
import {
  dateText,
  eventLabels,
  machineLabels,
  num,
  openEvent,
  type DealerRequest,
  type FleetEvent,
  type Machine,
  type WorkOrder,
} from "../domain/model";
import { Card, IconTile, Pill, Progress, T, shared } from "./ui";
import { MachineThumbnail } from "./MachinePhoto";
import { checkCount, orderChecks } from "../domain/afterSales";
export function MachineCard({
  machine: m,
  onPress,
}: {
  machine: Machine;
  onPress: () => void;
}) {
  const t = m.telemetry;
  return (
    <Card onPress={onPress} label={m.serial + " " + m.model}>
      <View style={shared.row}>
        <MachineThumbnail model={m.model} serial={m.serial} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <T variant="h3">{m.model}</T>
          <T variant="caption">
            {m.serial} · {m.site}
          </T>
        </View>
        <ChevronRight size={17} color={C.soft} />
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        <Pill
          label={
            m.status === "service"
              ? "Serviste"
              : m.online
                ? "Çevrimiçi"
                : "Çevrimdışı"
          }
          tone={
            m.status === "service" ? "amber" : m.online ? "green" : "neutral"
          }
        />
      </View>
      <View style={shared.hairline} />
      <View style={shared.grid}>
        <View style={shared.half}>
          <T variant="caption">Akü</T>
          <T variant="h3" color={t.batteryPercent <= 20 ? C.red : C.ink}>
            %{t.batteryPercent}
          </T>
          <Progress
            value={t.batteryPercent}
            tone={t.batteryPercent <= 20 ? "red" : "green"}
          />
        </View>
        <View style={shared.half}>
          <T variant="caption">Motor</T>
          <T variant="h3" color={t.motorTemperatureC >= 100 ? C.red : C.ink}>
            {t.motorTemperatureC} °C
          </T>
        </View>
        <View style={shared.half}>
          <T variant="caption">Çalışma</T>
          <T variant="h3">{num(t.operatingHours)} sa</T>
        </View>
      </View>
      <T variant="caption" color={C.muted}>
        {m.customer}
      </T>
    </Card>
  );
}
export function EventRow({
  event: e,
  serial,
  onPress,
}: {
  event: FleetEvent;
  serial: string;
  onPress: () => void;
}) {
  const tone: Tone =
    e.severity === "critical"
      ? "red"
      : e.severity === "warning"
        ? "amber"
        : "blue";
  return (
    <Card
      onPress={onPress}
      label={eventLabels[e.eventType] + " " + serial}
      style={{ padding: 13 }}
    >
      <View style={shared.row}>
        <IconTile icon={AlertTriangle} tone={tone} />
        <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
          <T variant="h3">{eventLabels[e.eventType]}</T>
          <T variant="caption">
            {serial} · {e.description}
          </T>
          <T variant="caption">{dateText(e.created)}</T>
        </View>
        <ChevronRight size={17} color={C.soft} />
      </View>
      <View style={shared.between}>
        <Pill
          label={
            openEvent(e)
              ? e.severity === "critical"
                ? "Kritik"
                : e.severity === "warning"
                  ? "Uyarı"
                  : "Bilgi"
              : "Kapalı"
          }
          tone={openEvent(e) ? tone : "green"}
        />
        <T variant="caption">{e.acknowledged ? "Görüldü" : "Görülmedi"}</T>
      </View>
    </Card>
  );
}
export function RequestCard({
  request: r,
  onPress,
}: {
  request: DealerRequest;
  onPress: () => void;
}) {
  return (
    <Card onPress={onPress} label={r.subject}>
      <View style={shared.row}>
        {r.kind === "Makine siparişi" ? (
          <MachineThumbnail model={r.subject} />
        ) : (
          <IconTile
            icon={r.kind === "Garanti talebi" ? ShieldCheck : Boxes}
            tone={r.kind === "Garanti talebi" ? "amber" : "blue"}
          />
        )}
        <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
          <T variant="caption">
            {r.id} · {r.kind}
          </T>
          <T variant="h3">{r.subject}</T>
          {r.details?.kind === "Yedek parça" ? (
            <T variant="caption">{r.details.partCode}</T>
          ) : null}
          {r.details?.kind === "Makine siparişi" ? (
            <T variant="caption" lines={1}>
              {r.details.deliverySite}
            </T>
          ) : null}
        </View>
        <ChevronRight color={C.soft} size={17} />
      </View>
      <T variant="caption">{r.dealer}</T>
      <View style={shared.hairline} />
      <View style={shared.between}>
        <Pill label={r.status} tone={toneFor(r.status)} />
        <T
          variant="caption"
          style={{ flex: 1, minWidth: 0, textAlign: "right" }}
        >
          {r.quantity} adet · {dateText(r.created)}
        </T>
      </View>
    </Card>
  );
}
export function OrderCard({
  order: w,
  serial,
  onPress,
}: {
  order: WorkOrder;
  serial: string;
  onPress: () => void;
}) {
  return (
    <Card onPress={onPress} label={w.title}>
      <View style={shared.row}>
        <IconTile icon={Wrench} tone="amber" />
        <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
          <T variant="caption">
            {w.id} · {w.kind}
          </T>
          <T variant="h3">{w.title}</T>
          <T variant="caption">
            {serial} · {w.assigned}
          </T>
          {w.requestId ? (
            <T variant="caption" color={C.blue}>
              Garanti: {w.requestId}
            </T>
          ) : null}
          {w.eventId ? (
            <T variant="caption" color={C.blue}>
              Olay: {w.eventId}
            </T>
          ) : null}
        </View>
        <ChevronRight color={C.soft} size={17} />
      </View>
      {w.checks?.length ? (
        <View style={{ gap: 5 }}>
          <View style={shared.between}>
            <T variant="caption">Kayıt kontrolleri</T>
            <T variant="caption">
              {checkCount(w)}/{orderChecks(w.kind).length}
            </T>
          </View>
          <Progress
            value={(checkCount(w) / orderChecks(w.kind).length) * 100}
          />
        </View>
      ) : null}
      <View style={shared.hairline} />
      <View style={shared.between}>
        <Pill label={w.status} tone={toneFor(w.status)} />
        <T
          variant="caption"
          color={w.sync === "local" ? C.accent : C.green}
          style={{ flex: 1, minWidth: 0, textAlign: "right" }}
        >
          {w.sync === "local" ? "Yerelde bekliyor" : "Demo kaydı"}
        </T>
      </View>
    </Card>
  );
}
