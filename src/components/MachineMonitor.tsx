import React from "react";
import { View } from "../web/layout";
import {
  Activity,
  Battery,
  Boxes,
  Gauge,
  Thermometer,
  Radio,
  Wrench,
} from "lucide-react";
import type { ForkliftDto, TelemetryDto } from "../services/generated/models";
import { C, tones, type Tone } from "../theme";
import { finite, metricTones } from "../domain/livePresentation";
import {
  directionLabel,
  effectiveLimits,
  maintenanceProgress,
  meterRatio,
  observedFlag,
  orderedTelemetry,
  speedTone,
} from "../domain/machinePresentation";
import {
  Button,
  Card,
  IconTile,
  Pill,
  Progress,
  Section,
  T,
  shared,
  type Glyph,
} from "./ui";

const dark = C.nav;
const quiet = C.onDarkMuted;
const darkTones: Record<Tone, string> = {
  neutral: "#E5EBF0",
  green: "#75D8B2",
  red: "#FF9792",
  amber: "#FFD18A",
  blue: "#9EC9E8",
};
const format = (v: unknown, suffix = "") =>
  finite(v)
    ? v.toLocaleString("tr-TR", { maximumFractionDigits: 1 }) + suffix
    : "—";
const moment = (v?: string | null) => {
  if (!v) return "—";
  const t = new Date(v);
  return Number.isFinite(t.getTime())
    ? t.toLocaleString("tr-TR", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";
};
const date = (v?: string | null) => {
  if (!v) return "—";
  // Date-only API values must not be shifted by timezone conversion.
  const t = new Date(v);
  return Number.isFinite(t.getTime())
    ? t.toLocaleDateString("tr-TR", {
        day: "numeric",
        month: "short",
        year: "numeric",
        ...(/^\d{4}-\d{2}-\d{2}$/.test(v) ? { timeZone: "UTC" } : {}),
      })
    : "—";
};
function Meter({
  icon: Icon,
  label,
  value,
  unit,
  limit,
  tone,
  battery = false,
}: {
  icon: Glyph;
  label: string;
  value?: number | null;
  unit: string;
  limit?: number | null;
  tone: Tone;
  battery?: boolean;
}) {
  const invalid = battery && finite(value) && (value < 0 || value > 100);
  const shownTone = invalid ? "neutral" : tone;
  const ratio = invalid ? undefined : meterRatio(value, battery ? 100 : limit);
  const marker =
    battery && finite(limit) && limit >= 0 && limit <= 100 ? limit : undefined;
  const color = darkTones[shownTone];
  return (
    <View
      style={{
        flex: 1,
        minWidth: 0,
        padding: 10,
        backgroundColor: C.darkSurface,
        borderRadius: 9,
        gap: 7,
      }}
    >
      <View style={[shared.row, { gap: 6 }]}>
        <Icon color={quiet} size={15} />
        <T variant="caption" color={quiet}>
          {label}
        </T>
      </View>
      <T variant="h2" color={color} style={{ fontVariant: ["tabular-nums"] }}>
        {format(value, unit)}
      </T>
      {ratio !== undefined ? (
        <View
          style={{
            height: 7,
            position: "relative",
            borderRadius: 4,
            backgroundColor: "#3A4B59",
            overflow: "hidden",
          }}
        >
          <View
            style={{
              height: 7,
              width: (ratio + "%") as `${number}%`,
              backgroundColor: color,
              borderRadius: 4,
            }}
          />
          {marker !== undefined ? (
            <View
              style={{
                position: "absolute",
                left: (marker + "%") as `${number}%`,
                height: 7,
                width: 2,
                backgroundColor: "#FFFFFF",
              }}
            />
          ) : null}
        </View>
      ) : null}
      <T variant="caption" color={quiet}>
        {invalid
          ? "Geçersiz ölçüm"
          : finite(limit)
            ? (battery ? "Alt eşik " : "Üst sınır ") + format(limit, unit)
            : "Eşik verisi yok"}
      </T>
    </View>
  );
}
function DarkValue({
  icon: Icon,
  label,
  value,
}: {
  icon: Glyph;
  label: string;
  value: string;
}) {
  return (
    <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
      <View style={[shared.row, { gap: 5 }]}>
        <Icon color={quiet} size={14} />
        <T variant="caption" color={quiet}>
          {label}
        </T>
      </View>
      <T variant="h3" color="white" style={{ fontVariant: ["tabular-nums"] }}>
        {value}
      </T>
    </View>
  );
}
export function MachineMonitor({ machine: m }: { machine: ForkliftDto }) {
  const limits = effectiveLimits(m);
  const t = metricTones(m);
  const pro = m.displayType === "pro";
  return (
    <Card
      style={{ backgroundColor: dark, borderColor: dark, padding: 13, gap: 12 }}
    >
      <View style={shared.between}>
        <View style={{ flex: 1, gap: 2 }}>
          <T variant="h3" color="white">
            Dijital gösterge
          </T>
          <T variant="caption" color={quiet}>
            Son ölçüm · {moment(m.lastTelemetryAt)}
          </T>
        </View>
        <View style={[shared.row, { gap: 4 }]}>
          <Radio
            size={14}
            color={m.connectionStatus === "online" ? darkTones.green : quiet}
          />
          <T
            variant="caption"
            color={m.connectionStatus === "online" ? darkTones.green : quiet}
          >
            {m.connectionStatus === "online" ? "Bağlı cihaz" : "Son kayıt"}
          </T>
        </View>
      </View>
      <View style={shared.grid}>
        <Meter
          icon={Battery}
          label="Akü"
          value={m.lastBatteryPercent}
          unit="%"
          limit={limits.battery}
          tone={t.battery}
          battery
        />
        <Meter
          icon={Thermometer}
          label="Motor"
          value={m.lastMotorTemperatureC}
          unit=" °C"
          limit={limits.temperature}
          tone={t.motor}
        />
      </View>
      <View style={shared.grid}>
        <Meter
          icon={Gauge}
          label="Hız"
          value={m.lastSpeedKmh}
          unit=" km/sa"
          limit={limits.speed}
          tone={speedTone(m)}
        />
        {pro ? (
          <Meter
            icon={Boxes}
            label="Yük"
            value={m.lastLoadKg}
            unit=" kg"
            limit={limits.capacity}
            tone={t.load}
          />
        ) : null}
        {!pro ? (
          <View
            style={{
              flex: 1,
              minWidth: 0,
              justifyContent: "center",
              padding: 10,
            }}
          >
            <DarkValue
              icon={Activity}
              label="Çalışma süresi"
              value={format(m.operatingHours, " sa")}
            />
          </View>
        ) : null}
      </View>
      <View style={{ height: 1, backgroundColor: "#3A4B59" }} />
      <View style={shared.grid}>
        {pro ? (
          <DarkValue
            icon={Activity}
            label="Çalışma"
            value={format(m.operatingHours, " sa")}
          />
        ) : null}
        <DarkValue
          icon={Gauge}
          label="Yön"
          value={directionLabel(m.lastDirection)}
        />
        {pro ? (
          <>
            <DarkValue
              icon={Boxes}
              label="Mast"
              value={format(m.lastLiftHeightM, " m")}
            />
            <DarkValue
              icon={Gauge}
              label="Tilt"
              value={format(m.lastTiltAngleDeg, "°")}
            />
          </>
        ) : null}
      </View>
    </Card>
  );
}
function DetailLine({ label, value }: { label: string; value: string }) {
  return (
    <View style={shared.between}>
      <T variant="small" color={C.muted} style={{ flex: 1 }}>
        {label}
      </T>
      <T variant="small" style={{ flex: 1, textAlign: "right" }}>
        {value}
      </T>
    </View>
  );
}
export function MachineMaintenance({
  machine: m,
  onAdd,
}: {
  machine: ForkliftDto;
  onAdd?: () => void;
}) {
  const remaining = m.remainingMaintenanceHours;
  const progress = maintenanceProgress(m);
  const overdue = finite(remaining) && remaining <= 0;
  return (
    <Card>
      <View style={shared.row}>
        <IconTile icon={Wrench} tone={overdue ? "red" : "amber"} />
        <View style={{ flex: 1 }}>
          <T variant="h3">Periyodik bakım</T>
          <T variant="caption">
            Sonraki bakım: {format(m.nextMaintenanceHours, " sa")}
          </T>
        </View>
        {overdue ? <Pill label="Bakım zamanı" tone="red" /> : null}
      </View>
      <View style={shared.between}>
        <T variant="value" color={overdue ? C.red : C.ink}>
          {finite(remaining) ? format(Math.abs(remaining), " sa") : "—"}
        </T>
        <T variant="caption">
          {overdue
            ? remaining === 0
              ? "Bakım zamanı"
              : "Bakım gecikmesi"
            : "Bakıma kalan"}
        </T>
      </View>
      {finite(progress) ? (
        <Progress value={progress} tone={overdue ? "red" : "amber"} />
      ) : null}
      <DetailLine
        label="Son bakım tarihi"
        value={date(m.lastMaintenanceDate)}
      />
      <DetailLine
        label="Son bakım saati"
        value={format(m.lastMaintenanceHours, " sa")}
      />
      <DetailLine
        label="Bakım aralığı"
        value={format(effectiveLimits(m).interval, " sa")}
      />
      {onAdd ? (
        <Button label="Bakım kaydı ekle" kind="outline" onPress={onAdd} />
      ) : null}
    </Card>
  );
}
export function MachineIdentity({ machine: m }: { machine: ForkliftDto }) {
  return (
    <Card>
      <Section title="Makine ve garanti" />
      <DetailLine label="Filo numarası" value={m.fleetNumber || "—"} />
      <DetailLine
        label="Üretim yılı"
        value={finite(m.productionYear) ? String(m.productionYear) : "—"}
      />
      <DetailLine
        label="Tanımlı kapasite"
        value={format(effectiveLimits(m).capacity, " kg")}
      />
      <DetailLine
        label="Gösterge tipi"
        value={
          m.displayType === "pro"
            ? "Pro"
            : m.displayType === "standard"
              ? "Standart"
              : "—"
        }
      />
      <View style={shared.hairline} />
      <DetailLine label="Satış tarihi" value={date(m.saleDate)} />
      <DetailLine label="Teslim tarihi" value={date(m.deliveryDate)} />
      <DetailLine label="Garanti bitişi" value={date(m.warrantyEndDate)} />
      {m.isUnderWarranty === true ? (
        <Pill label="Garanti kapsamında" tone="green" />
      ) : m.isUnderWarranty === false ? (
        <Pill label="Garanti kapsamı dışında" />
      ) : (
        <T variant="caption">Garanti durumu belirtilmemiş.</T>
      )}
    </Card>
  );
}
export function MachineDevice({
  machine: m,
  history,
}: {
  machine: ForkliftDto;
  history: readonly TelemetryDto[];
}) {
  const latest = orderedTelemetry(history).at(-1);
  const s = latest?.sample;
  return (
    <Card>
      <Section title="Cihaz ve sensörler" />
      <DetailLine label="Cihaz kodu" value={m.deviceCode || "—"} />
      <DetailLine label="Firmware" value={m.device?.firmwareVersion || "—"} />
      <DetailLine label="Son görülme" value={moment(m.lastSeenAt)} />
      <DetailLine label="Arıza kodu" value={m.lastFaultCode || "—"} />
      {s ? (
        <>
          <View style={shared.hairline} />
          <T variant="caption">
            Son sensör kaydı ·{" "}
            {moment(new Date(latest!.timestamp).toISOString())}
          </T>
          <DetailLine
            label="Operatör"
            value={observedFlag(s.seatOccupied, "Koltuk dolu", "Koltuk boş")}
          />
          <DetailLine
            label="Emniyet kemeri"
            value={observedFlag(s.seatBeltFastened, "Takılı", "Takılı değil")}
          />
          <DetailLine
            label="Park freni"
            value={observedFlag(s.parkBrake, "Çekili", "Bırakılmış")}
          />
          <DetailLine
            label="Yavaş mod"
            value={observedFlag(s.turtleMode, "Açık", "Kapalı")}
          />
          <DetailLine
            label="Bakım göstergesi"
            value={observedFlag(s.maintenanceIndicator, "Açık", "Kapalı")}
          />
          <DetailLine label="Sinyal (RSSI)" value={format(s.rssi, " dBm")} />
        </>
      ) : null}
    </Card>
  );
}
