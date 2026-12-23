import { useEffect, useState, type ReactNode } from "react";
import { View, ActivityIndicator, Pressable } from "../web/layout";
import {
  AlertTriangle,
  ChartNoAxesCombined,
  Clock,
  ChevronRight,
  Factory,
  Forklift,
  KeyRound,
  LogOut,
  Package,
  Plus,
  Radio,
  RefreshCw,
  UserRound,
  Users,
  Wrench,
} from "lucide-react";
import type { NativeStackScreenProps } from "../navigation/router";
import type { BottomTabScreenProps } from "../navigation/router";
import { useLive, errorText } from "../store/LiveProvider";
import { useLiveQuery } from "../services/api/useLiveQuery";
import * as api from "../services/generated/gobbler";
import type {
  ForkliftListDto,
  ForkliftEventDto,
  MaintenanceDto,
  ForkliftDto,
} from "../services/generated/models";
import { useLiveNav } from "../navigation/useLiveNav";
import type {
  LiveRootParamList,
  LiveTabsParamList,
  CatalogKind,
} from "../navigation/liveTypes";
import {
  Button,
  Card,
  DataTable,
  Choice,
  Chips,
  Empty,
  Field,
  FormScreen,
  Header,
  IconTile,
  Message,
  Pill,
  Progress,
  Screen,
  SearchBox,
  Section,
  Stat,
  T,
  shared,
} from "../components/ui";
import { C, tones, type Tone } from "../theme";
import { MachineThumbnail, MachineHeroPhoto } from "../components/MachinePhoto";
import {
  MachineMonitor,
  MachineMaintenance,
  MachineIdentity,
  MachineDevice,
} from "../components/MachineMonitor";
import { MachineTelemetryHistory } from "../components/MachineTelemetryHistory";
import {
  FleetConnectionCard,
  FleetStatusCard,
  EventBreakdownCard,
  TopMachinesCard,
} from "../components/FleetReportCards";
import {
  fleetFilters,
  eventFilters,
  fleetFilterParams,
  eventFilterParams,
  countText,
  reportDate,
  type FleetFilter,
  type EventFilter,
} from "../domain/fleetReports";
import {
  historyRanges,
  telemetryParams,
  type HistoryRange,
} from "../domain/telemetryAnalysis";
import {
  finite,
  isTestSerial,
  openLowBatteryIds,
  showPager,
  visibleModelName,
} from "../domain/livePresentation";
type Params<K extends keyof LiveRootParamList> = NativeStackScreenProps<
  LiveRootParamList,
  K
>;
const PAGE_SIZE = 20;
const pp = (page: number) => ({
  "PageRequest.Page": page,
  "PageRequest.PageSize": PAGE_SIZE,
});
const number = (v: number | null | undefined, suffix = "") =>
  typeof v === "number" && Number.isFinite(v)
    ? v.toLocaleString("tr-TR", { maximumFractionDigits: 1 }) + suffix
    : "—";
const time = (v: string | null | undefined) => {
  if (!v) return "—";
  const dt = new Date(v);
  return Number.isFinite(dt.getTime())
    ? dt.toLocaleString("tr-TR", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : v;
};
const status = (v?: string | null) =>
  ({
    active: "Aktif",
    service: "Serviste",
    stock: "Stokta",
    passive: "Pasif",
    online: "Çevrimiçi",
    offline: "Çevrimdışı",
    no_device: "Cihaz yok",
    critical: "Kritik",
    warning: "Uyarı",
    info: "Bilgi",
  })[v ?? ""] ??
  v ??
  "—";
const onlineTone = (v?: string): Tone =>
  v === "online" ? "green" : v === "offline" ? "amber" : "neutral";
const evtTone = (e: ForkliftEventDto): Tone =>
  e.isOpen === false
    ? "green"
    : e.severity === "critical"
      ? "red"
      : e.severity === "warning"
        ? "amber"
        : "blue";
function LivePill() {
  const { hub } = useLive();
  return (
    <Pill
      label={
        hub === "connected"
          ? "Canlı"
          : hub === "connecting"
            ? "Bağlanıyor"
            : "Servis"
      }
      tone={hub === "connected" ? "green" : "neutral"}
    />
  );
}
function LiveProfileButton() {
  const nav = useLiveNav();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Profil ve yönetim"
      onPress={() => nav.navigate("LiveMore")}
      hitSlop={5}
    >
      <IconTile icon={UserRound} size={40} />
    </Pressable>
  );
}
function QueryFeedback({
  busy,
  error,
  refresh,
  hasData,
  manualButton = false,
}: {
  busy: boolean;
  error: string | null;
  refresh: () => void;
  hasData: boolean;
  manualButton?: boolean;
}) {
  return (
    <>
      {error ? <Message text={error} tone="red" /> : null}
      {busy && !hasData ? (
        <ActivityIndicator color={C.blue} style={{ marginVertical: 18 }} />
      ) : null}
      {error || manualButton ? (
        <Button
          label={busy ? "Yenileniyor" : error ? "Tekrar dene" : "Yenile"}
          icon={RefreshCw}
          kind="outline"
          disabled={busy}
          onPress={refresh}
        />
      ) : null}
    </>
  );
}
function Pager({
  page,
  setPage,
  data,
}: {
  page: number;
  setPage: (p: number) => void;
  data?: {
    hasNext?: boolean;
    hasPrevious?: boolean;
    index?: number;
    pages?: number;
    count?: number;
  };
}) {
  return data && showPager(data, page) ? (
    <View style={shared.between}>
      <Button
        label="Önceki"
        kind="outline"
        disabled={!(data.hasPrevious ?? page > 0)}
        onPress={() => setPage(Math.max(0, page - 1))}
      />
      <T variant="caption">
        Sayfa {(data.index ?? page) + 1}
        {data.pages !== undefined ? " / " + data.pages : ""}
      </T>
      <Button
        label="Sonraki"
        kind="outline"
        disabled={!data.hasNext}
        onPress={() => setPage((data.index ?? page) + 1)}
      />
    </View>
  ) : null;
}
function ListState({
  items,
  hasData,
  empty = "Kayıt bulunamadı.",
}: {
  items: unknown[] | undefined;
  hasData: boolean;
  empty?: string;
}) {
  return hasData && !Array.isArray(items) ? (
    <Message text="Servis beklenen liste yapısını döndürmedi." tone="red" />
  ) : items?.length === 0 ? (
    <Empty text={empty} />
  ) : null;
}
function LiveFleetCard({
  m,
  lowBattery,
  onPress,
}: {
  m: ForkliftListDto;
  lowBattery: boolean;
  onPress: () => void;
}) {
  const batteryTone: Tone = lowBattery ? "amber" : "neutral";
  const model = visibleModelName(m.modelName, m.serialNumber);
  const maintenanceDelta =
    finite(m.nextMaintenanceHours) &&
    m.nextMaintenanceHours > 0 &&
    finite(m.operatingHours) &&
    m.operatingHours >= 0
      ? m.nextMaintenanceHours - m.operatingHours
      : undefined;
  return (
    <Card onPress={onPress} label={(m.serialNumber ?? "Makine") + " " + model}>
      <View style={shared.between}>
        <View style={[shared.row, { flex: 1, minWidth: 0 }]}>
          <MachineThumbnail model={m.modelName} serial={m.serialNumber} />
          <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
            <T variant="h3">{model}</T>
            <T variant="caption" lines={2}>
              {m.serialNumber ?? "—"}
            </T>
          </View>
        </View>
        <ChevronRight size={19} color={C.soft} />
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        <Pill
          label={status(m.connectionStatus)}
          tone={onlineTone(m.connectionStatus)}
        />
        {isTestSerial(m.serialNumber) ? <Pill label="Test kaydı" /> : null}
        {(m.openCriticalEventCount ?? 0) > 0 ? (
          <Pill
            label={number(m.openCriticalEventCount) + " kritik"}
            tone="red"
          />
        ) : null}
        {lowBattery ? <Pill label="Düşük akü" tone="amber" /> : null}
        {m.status === "service" ? <Pill label="Serviste" tone="amber" /> : null}
      </View>
      <View style={shared.hairline} />
      <View style={shared.grid}>
        <View style={shared.half}>
          <T variant="caption">Akü</T>
          <T variant="h3" color={lowBattery ? tones.amber.fg : C.ink}>
            {number(m.lastBatteryPercent, "%")}
          </T>
          {finite(m.lastBatteryPercent) ? (
            <Progress value={m.lastBatteryPercent} tone={batteryTone} />
          ) : null}
        </View>
        <View style={shared.half}>
          <T variant="caption">Çalışma</T>
          <T variant="h3">{number(m.operatingHours, " sa")}</T>
        </View>
        <View style={shared.half}>
          <T variant="caption">Açık olay</T>
          <T
            variant="h3"
            color={(m.openCriticalEventCount ?? 0) > 0 ? C.red : C.ink}
          >
            {number(m.openEventCount)}
          </T>
        </View>
      </View>
      {finite(maintenanceDelta) ? (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            paddingTop: 4,
          }}
        >
          <Wrench size={14} color={maintenanceDelta <= 0 ? C.red : C.muted} />
          <T
            variant="caption"
            color={maintenanceDelta <= 0 ? C.red : C.muted}
            style={{ flex: 1 }}
          >
            {maintenanceDelta < 0
              ? "Bakım sayacı " +
                number(Math.abs(maintenanceDelta), " sa") +
                " aşıldı"
              : maintenanceDelta === 0
                ? "Bakım sayacına ulaşıldı"
                : "Sonraki bakım sayacına " + number(maintenanceDelta, " sa")}
          </T>
        </View>
      ) : null}
      <T variant="caption" lines={2}>
        {[m.customerName, m.siteName].filter(Boolean).join(" · ") ||
          "Tesis belirtilmemiş"}
      </T>
    </Card>
  );
}
function LiveEventCard({
  e,
  onPress,
}: {
  e: ForkliftEventDto;
  onPress: () => void;
}) {
  return (
    <Card onPress={onPress} label={e.eventLabel ?? e.eventType ?? "Olay"}>
      <View style={shared.row}>
        <IconTile icon={AlertTriangle} tone={evtTone(e)} />
        <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
          <T variant="h3">{e.eventLabel ?? e.eventType ?? "Olay"}</T>
          <T variant="caption">
            {e.forkliftSerialNumber ?? "—"} · {time(e.startedAt)}
          </T>
          <T variant="caption" lines={2}>
            {e.message ?? e.faultCode ?? "—"}
          </T>
        </View>
        <ChevronRight size={17} color={C.soft} />
      </View>
      <View style={shared.between}>
        <Pill
          label={e.isOpen === false ? "Kapalı" : status(e.severity)}
          tone={evtTone(e)}
        />
        <T variant="caption">
          {e.isAcknowledged === true
            ? "Görüldü"
            : e.isAcknowledged === false
              ? "Görülmedi"
              : "—"}
        </T>
      </View>
      {finite(e.value) || finite(e.threshold) ? (
        <View
          style={[
            shared.between,
            { paddingTop: 8, borderTopWidth: 1, borderTopColor: C.line },
          ]}
        >
          <T variant="small" color={tones[evtTone(e)].fg}>
            Ölçüm {number(e.value, e.unit ? " " + e.unit : "")}
          </T>
          <T variant="caption">
            Eşik {number(e.threshold, e.unit ? " " + e.unit : "")}
          </T>
        </View>
      ) : null}
    </Card>
  );
}
function LiveMaintenanceCard({
  m,
  onPress,
}: {
  m: MaintenanceDto;
  onPress: () => void;
}) {
  return (
    <Card onPress={onPress}>
      <View style={shared.row}>
        <IconTile icon={Wrench} tone="amber" />
        <View style={{ flex: 1, gap: 3 }}>
          <T variant="h3">{m.maintenanceType ?? "Bakım"}</T>
          <T variant="caption">
            {m.forkliftSerialNumber ?? "—"} · {time(m.maintenanceDate)}
          </T>
          <T variant="caption">
            {m.technicianName ?? "Teknisyen belirtilmemiş"}
          </T>
        </View>
        <ChevronRight size={18} color={C.soft} />
      </View>
      <T variant="small" color={C.muted}>
        {m.description ?? "Açıklama yok"}
      </T>
    </Card>
  );
}
export function LiveDashboard() {
  const nav = useLiveNav();
  const { session, hub } = useLive();
  const q = useLiveQuery("summary", (signal) =>
    api.getGobblerDashboardGetSummary(undefined, { signal }),
  );
  const d = q.data;
  const openFleet = (filter: FleetFilter) =>
    nav.navigate("LiveTabs", {
      screen: "LiveFleet",
      params: { filter, filterAt: Date.now() },
    });
  const openEvents = (filter: EventFilter) =>
    nav.navigate("LiveTabs", {
      screen: "LiveEvents",
      params: { filter, filterAt: Date.now() },
    });
  return (
    <Screen onRefresh={q.refresh} refreshing={q.refreshing}>
      <Header
        title="Genel bakış"
        subtitle={
          session?.user.customerName ?? "Filo ve satış sonrası operasyonları"
        }
        action={
          <Button
            label="Raporlar"
            kind="outline"
            icon={ChartNoAxesCombined}
            onPress={() => nav.navigate("LiveReports")}
          />
        }
      />
      <div className="dashboard-title-row">
        <Pill
          label={
            hub === "connected"
              ? "Canlı bağlantı"
              : hub === "connecting"
                ? "Bağlanıyor"
                : "Otomatik yenileme"
          }
          tone={hub === "connected" ? "green" : "amber"}
        />
        <T variant="caption">
          Son sorgu:{" "}
          {q.receivedAt === undefined
            ? "—"
            : time(new Date(q.receivedAt).toISOString())}
        </T>
      </div>
      <QueryFeedback
        busy={q.busy}
        error={q.error}
        refresh={q.refresh}
        hasData={!!d}
      />
      {q.error && d ? (
        <Message text="Yenileme başarısız. Son alınan filo özeti gösteriliyor." />
      ) : null}
      {d && (
        <>
          <div className="dashboard-tiles">
            <Stat
              label="Toplam makine"
              value={countText(d.totalForklifts)}
              detail="Kayıtlı filo"
              icon={Forklift}
              onPress={() => openFleet("Tümü")}
            />
            <Stat
              label="Çevrimiçi"
              value={countText(d.onlineCount)}
              detail="Bağlı makineler"
              icon={Radio}
              tone="green"
              onPress={() => openFleet("Çevrimiçi")}
            />
            <Stat
              label="Kritik olay"
              value={countText(d.openCriticalEventCount)}
              detail={countText(d.openEventCount) + " açık olay"}
              icon={AlertTriangle}
              tone="red"
              onPress={() => openEvents("Kritik")}
            />
            <Stat
              label="Bakım zamanı"
              value={countText(d.maintenanceDueCount)}
              detail={countText(d.maintenanceApproachingCount) + " yaklaşan"}
              icon={Wrench}
              tone="amber"
              onPress={() => openFleet("Bakım zamanı")}
            />
          </div>
          <div className="dashboard-grid">
            <FleetConnectionCard summary={d} onFilter={openFleet} />
            <Card>
              <Section title="Takip edilmesi gerekenler" />
              <div className="dashboard-alerts">
                <Pressable
                  style={shared.row}
                  onPress={() => openEvents("Görülmedi")}
                >
                  <IconTile icon={AlertTriangle} tone="amber" />
                  <T style={{ flex: 1 }}>Görülmemiş olaylar</T>
                  <T variant="h2">{countText(d.unacknowledgedEventCount)}</T>
                  <ChevronRight size={17} />
                </Pressable>
                <Pressable
                  style={shared.row}
                  onPress={() => openFleet("Açık olay")}
                >
                  <IconTile icon={Forklift} tone="red" />
                  <T style={{ flex: 1 }}>Açık olayı olan makineler</T>
                  <ChevronRight size={17} />
                </Pressable>
                <Pressable
                  style={shared.row}
                  onPress={() =>
                    nav.navigate("LiveTabs", {
                      screen: "LiveMaintenance",
                      params: { showMaintenanceAt: Date.now() },
                    })
                  }
                >
                  <IconTile icon={Clock} />
                  <T style={{ flex: 1 }}>Bakım kayıtları</T>
                  <ChevronRight size={17} />
                </Pressable>
              </div>
            </Card>
          </div>
          {d.startDate && d.endDate ? (
            <T variant="caption">
              Olay özeti: {reportDate(d.startDate)} – {reportDate(d.endDate)}
            </T>
          ) : null}
          <div className="dashboard-grid">
            <EventBreakdownCard
              summary={d}
              title="Olay dağılımı"
              showDuration={false}
            />
            <FleetStatusCard summary={d} />
          </div>
          <TopMachinesCard
            summary={d}
            onMachine={(id) => nav.navigate("LiveMachine", { id })}
          />
        </>
      )}
    </Screen>
  );
}
export function LiveFleet({
  route,
}: BottomTabScreenProps<LiveTabsParamList, "LiveFleet">) {
  const nav = useLiveNav();
  const { session } = useLive();
  const [term, setTerm] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FleetFilter>(
    route.params?.filter ?? "Tümü",
  );
  const [page, setPage] = useState(0);
  useEffect(() => {
    if (route.params?.filterAt === undefined) return;
    setFilter(route.params.filter);
    setPage(0);
    setTerm("");
    setQuery("");
  }, [route.params?.filterAt, route.params?.filter]);
  useEffect(() => {
    if (term.trim() === query) return;
    const t = setTimeout(() => {
      setPage(0);
      setQuery(term.trim());
    }, 350);
    return () => clearTimeout(t);
  }, [term, query]);
  const q = useLiveQuery(
    "fleet-" + page + "-" + query + "-" + filter,
    async (signal) => {
      const data = await api.getGobblerForkliftGetList(
        {
          ...pp(page),
          ...(query ? { SearchKey: query } : {}),
          ...fleetFilterParams(filter),
        },
        { signal },
      );
      // Effective low-battery threshold is absent in ForkliftListDto.
      // Use only positive evidence from open low-battery events (one bounded query);
      // on failure or another page of events, no healthy/green claim is made.
      let lowBatteryIds = new Set<number>();
      if (data.items?.some((m) => (m.openEventCount ?? 0) > 0)) {
        try {
          const events = await api.getGobblerForkliftEventGetList(
            {
              OnlyOpen: true,
              EventType: "low_battery",
              "PageRequest.Page": 0,
              "PageRequest.PageSize": 50,
            },
            { signal },
          );
          lowBatteryIds = openLowBatteryIds(events.items);
        } catch (err) {
          if (signal.aborted) throw err;
        }
      }
      return { ...data, lowBatteryIds };
    },
  );
  const canWrite =
    session?.user.role === "admin" || session?.user.role === "staff";
  return (
    <Screen onRefresh={q.refresh} refreshing={q.refreshing}>
      <Header
        title="Makineler"
        subtitle={
          q.data?.count != null
            ? number(q.data.count) + " kayıt"
            : "Filo envanteri"
        }
      />
      <View style={shared.row}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <SearchBox
            value={term}
            onChange={setTerm}
            onSubmit={() => {
              setPage(0);
              setQuery(term.trim());
            }}
            placeholder="Seri no veya model"
          />
        </View>
        {canWrite ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Makine ekle"
            onPress={() =>
              nav.navigate("LiveCatalogForm", { kind: "forklift" })
            }
            style={{
              width: 48,
              height: 48,
              borderRadius: 10,
              backgroundColor: C.nav,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Plus size={24} color="white" />
          </Pressable>
        ) : null}
      </View>
      <Chips
        items={fleetFilters}
        value={filter}
        onChange={(v) => {
          setFilter(v);
          setPage(0);
        }}
      />
      {filter !== "Tümü" ? (
        <View style={shared.between}>
          <Pill label={filter} tone="blue" />
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setFilter("Tümü");
              setPage(0);
            }}
          >
            <T variant="small" color={C.blue}>
              Filtreyi kaldır
            </T>
          </Pressable>
        </View>
      ) : null}
      <QueryFeedback
        busy={q.busy}
        error={q.error}
        refresh={q.refresh}
        hasData={!!q.data}
      />
      <ListState
        items={q.data?.items}
        hasData={!!q.data}
        empty="Bu filtreye uygun makine bulunamadı."
      />
      {q.data && (
        <DataTable
          headers={[
            "Makine / Seri no",
            "Müşteri / Tesis",
            "Bağlantı",
            "Akü",
            "Çalışma",
            "Açık olay",
            "Durum",
          ]}
          rows={(q.data.items ?? []).map((m, i) => ({
            key: m.id ?? i,
            label: "Makine ayrıntısı " + (m.serialNumber ?? ""),
            onClick:
              m.id !== undefined
                ? () => nav.navigate("LiveMachine", { id: m.id! })
                : undefined,
            cells: [
              <div className="machine-cell">
                <MachineThumbnail model={m.modelName} serial={m.serialNumber} />
                <div className="table-primary">
                  <strong>
                    {visibleModelName(m.modelName, m.serialNumber)}
                  </strong>
                  <small>{m.serialNumber ?? "—"}</small>
                  {isTestSerial(m.serialNumber) && (
                    <Pill label="Test kaydı" tone="amber" />
                  )}
                </div>
              </div>,
              <div className="table-primary">
                <strong>{m.customerName ?? "—"}</strong>
                <small>{m.siteName ?? "—"}</small>
              </div>,
              <Pill
                label={status(m.connectionStatus)}
                tone={onlineTone(m.connectionStatus)}
              />,
              <div className="table-meter">
                <strong>{number(m.lastBatteryPercent, "%")}</strong>
                {finite(m.lastBatteryPercent) && (
                  <Progress
                    value={m.lastBatteryPercent}
                    tone={
                      m.id != null && q.data!.lowBatteryIds.has(m.id)
                        ? "red"
                        : "neutral"
                    }
                  />
                )}
              </div>,
              <span className="table-metric">
                {number(m.operatingHours, " sa")}
              </span>,
              <strong
                style={{
                  color:
                    (m.openCriticalEventCount ?? 0) > 0 ? C.red : undefined,
                }}
              >
                {countText(m.openEventCount)}
              </strong>,
              <Pill
                label={status(m.status)}
                tone={
                  m.status === "active"
                    ? "green"
                    : m.status === "service"
                      ? "amber"
                      : "neutral"
                }
              />,
            ],
          }))}
        />
      )}
      <Pager page={page} data={q.data} setPage={setPage} />
    </Screen>
  );
}
const machineSections = ["Genel", "Telemetri", "Olaylar", "Bakım"] as const;
export function LiveMachine({ route, navigation }: Params<"LiveMachine">) {
  const id = route.params.id;
  const { session } = useLive();
  const [section, setSection] =
    useState<(typeof machineSections)[number]>("Genel");
  const [range, setRange] = useState<HistoryRange>("Son kayıtlar");
  const [anchor, setAnchor] = useState(() => Date.now());
  const [telemetryPage, setTelemetryPage] = useState(0);
  const [eventPage, setEventPage] = useState(0);
  const [maintenancePage, setMaintenancePage] = useState(0);
  const [eventFilter, setEventFilter] = useState<"Tümü" | "Açık" | "Kritik">(
    "Tümü",
  );
  const q = useLiveQuery("machine-" + id, (signal) =>
    api.getGobblerForkliftGetByIdId(id, { signal }),
  );
  const m = q.data;
  // Only the visible sub-section fetches its own history. Past pages and fixed
  // date windows do not poll or re-query on every SignalR push.
  const sensors = useLiveQuery(
    "machine-sensors-" + id,
    (signal) =>
      api.getGobblerTelemetryGetList(
        { ForkliftId: id, "PageRequest.Page": 0, "PageRequest.PageSize": 24 },
        { signal },
      ),
    { enabled: !!m && section === "Genel" },
  );
  const params = telemetryParams(id, telemetryPage, range, anchor);
  const h = useLiveQuery(
    "telemetry-history-" + JSON.stringify(params),
    (signal) => api.getGobblerTelemetryGetList(params, { signal }),
    {
      enabled: !!m && section === "Telemetri",
      live: telemetryPage === 0 && range === "Son kayıtlar",
    },
  );
  const e = useLiveQuery(
    "machine-events-" + id + "-" + eventPage + "-" + eventFilter,
    (signal) =>
      api.getGobblerForkliftEventGetList(
        {
          ...pp(eventPage),
          ForkliftId: id,
          ...(eventFilter === "Açık"
            ? { OnlyOpen: true }
            : eventFilter === "Kritik"
              ? { Severity: "critical" }
              : {}),
        },
        { signal },
      ),
    { enabled: !!m && section === "Olaylar", live: eventPage === 0 },
  );
  const maintenance = useLiveQuery(
    "machine-maintenance-" + id + "-" + maintenancePage,
    (signal) =>
      api.getGobblerMaintenanceGetList(
        { ...pp(maintenancePage), ForkliftId: id },
        { signal },
      ),
    { enabled: !!m && section === "Bakım", live: false },
  );
  const history = Array.isArray(h.data?.items) ? h.data.items : [];
  const sensorHistory = Array.isArray(sensors.data?.items)
    ? sensors.data.items
    : [];
  const refresh = () => {
    q.refresh();
    if (section === "Genel") sensors.refresh();
    if (section === "Telemetri") h.refresh();
    if (section === "Olaylar") e.refresh();
    if (section === "Bakım") maintenance.refresh();
  };
  const canWrite =
    session?.user.role === "admin" || session?.user.role === "staff";
  const events = Array.isArray(m?.openEvents) ? m!.openEvents! : [];
  const action =
    section === "Telemetri"
      ? h
      : section === "Olaylar"
        ? e
        : section === "Bakım"
          ? maintenance
          : sensors;
  const selectRange = (value: HistoryRange) => {
    setRange(value);
    setTelemetryPage(0);
    setAnchor(Date.now());
  };
  const openEvent = (event: ForkliftEventDto) => {
    if (event.id !== undefined)
      navigation.navigate("LiveEvent", { id: event.id });
  };
  return (
    <Screen onRefresh={refresh} refreshing={q.refreshing || action.refreshing}>
      <Header
        title={
          m ? visibleModelName(m.modelName, m.serialNumber) : "Makine ayrıntısı"
        }
        subtitle={m?.serialNumber}
        onBack={navigation.goBack}
        action={<LivePill />}
      />
      <QueryFeedback
        busy={q.busy}
        error={q.error}
        refresh={refresh}
        hasData={!!m}
      />
      {m ? (
        <>
          <Chips
            items={machineSections}
            value={section}
            onChange={setSection}
          />
          {section === "Genel" ? (
            <>
              <Card style={{ padding: 12 }}>
                <View style={shared.between}>
                  <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                    <T variant="h3">{m.customerName ?? "—"}</T>
                    <T variant="caption">
                      {m.siteName ?? "Tesis belirtilmemiş"}
                    </T>
                  </View>
                  <Pill
                    label={status(m.connectionStatus)}
                    tone={onlineTone(m.connectionStatus)}
                  />
                </View>
                <View
                  style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}
                >
                  <Pill label={status(m.status)} />
                  {isTestSerial(m.serialNumber) ? (
                    <Pill label="Test kaydı" />
                  ) : null}
                  {m.displayType === "pro" || m.displayType === "standard" ? (
                    <Pill
                      label={
                        m.displayType === "pro"
                          ? "Pro gösterge"
                          : "Standart gösterge"
                      }
                    />
                  ) : null}
                </View>
              </Card>
              <MachineHeroPhoto model={m.modelName} serial={m.serialNumber} />
              <View style={shared.grid}>
                <View style={shared.half}>
                  <Stat
                    label="Açık olay"
                    detail={
                      finite(m.openCriticalEventCount)
                        ? number(m.openCriticalEventCount) + " kritik"
                        : "Kritik sayı belirtilmemiş"
                    }
                    value={number(m.openEventCount)}
                    icon={AlertTriangle}
                    tone={(m.openCriticalEventCount ?? 0) > 0 ? "red" : "blue"}
                    onPress={() => {
                      setEventFilter("Açık");
                      setEventPage(0);
                      setSection("Olaylar");
                    }}
                  />
                </View>
                <View style={shared.half}>
                  <Stat
                    label="Bakıma kalan"
                    detail={
                      finite(m.remainingMaintenanceHours) &&
                      m.remainingMaintenanceHours <= 0
                        ? "Bakım zamanı"
                        : "Periyodik bakım"
                    }
                    value={number(m.remainingMaintenanceHours, " sa")}
                    icon={Wrench}
                    tone={
                      finite(m.remainingMaintenanceHours) &&
                      m.remainingMaintenanceHours <= 0
                        ? "red"
                        : "amber"
                    }
                    onPress={() => setSection("Bakım")}
                  />
                </View>
              </View>
              {q.error ? (
                <Message
                  tone="amber"
                  text="Yenileme başarısız. Son alınan makine verileri gösteriliyor."
                />
              ) : null}
              <MachineMonitor machine={m} />
              <Button
                label="Telemetri geçmişini incele"
                kind="outline"
                onPress={() => setSection("Telemetri")}
              />
              <Section
                title="Açık olaylar"
                action="Tüm geçmiş"
                onAction={() => {
                  setEventFilter("Tümü");
                  setEventPage(0);
                  setSection("Olaylar");
                }}
              />
              {events.length ? (
                events.map((event, i) => (
                  <LiveEventCard
                    key={event.id ?? i}
                    e={event}
                    onPress={() => openEvent(event)}
                  />
                ))
              ) : (
                <Empty
                  text={
                    m.openEventCount === 0
                      ? "Açık olay bulunmuyor."
                      : "Açık olay ayrıntısı servisten alınamadı."
                  }
                />
              )}
              <QueryFeedback
                busy={sensors.busy}
                error={sensors.error}
                hasData={!!sensors.data}
                refresh={sensors.refresh}
              />
              <MachineDevice machine={m} history={sensorHistory} />
              <MachineIdentity machine={m} />
            </>
          ) : section === "Telemetri" ? (
            <>
              <Card>
                <Section title="Zaman aralığı" />
                <Chips
                  items={historyRanges}
                  value={range}
                  onChange={selectRange}
                />
                <T variant="caption">
                  {range === "Son kayıtlar"
                    ? telemetryPage === 0
                      ? "İlk sayfa otomatik yenilenir."
                      : "Geçmiş sayfa · otomatik yenileme kapalı."
                    : "Sabit aralık · bitiş: " +
                      time(new Date(anchor).toISOString())}
                </T>
                {range !== "Son kayıtlar" ? (
                  <Button
                    label="Aralığı şimdiye taşı"
                    kind="outline"
                    onPress={() => selectRange(range)}
                  />
                ) : null}
                {h.receivedAt !== undefined ? (
                  <T variant="caption">
                    Servisten alınma:{" "}
                    {time(new Date(h.receivedAt).toISOString())}
                  </T>
                ) : null}
              </Card>
              <QueryFeedback
                busy={h.busy}
                error={h.error}
                refresh={h.refresh}
                hasData={!!h.data}
              />
              {h.error && h.data ? (
                <Message
                  text="Yenileme başarısız; son alınan telemetri sayfası gösteriliyor."
                  tone="amber"
                />
              ) : null}
              <ListState
                items={h.data?.items}
                hasData={!!h.data}
                empty="Bu aralıkta telemetri kaydı bulunamadı."
              />
              {history.length ? (
                <>
                  <T variant="caption">
                    {history.length} kayıt bu sayfada
                    {finite(h.data?.count)
                      ? " · servis toplamı " + number(h.data.count)
                      : ""}
                    . Grafik yalnızca bu sayfayı gösterir.
                  </T>
                  <MachineTelemetryHistory
                    key={id + "-" + range + "-" + anchor + "-" + telemetryPage}
                    machine={m}
                    history={history}
                  />
                </>
              ) : null}
              <Pager
                data={h.data}
                page={telemetryPage}
                setPage={setTelemetryPage}
              />
            </>
          ) : section === "Olaylar" ? (
            <>
              <Section title="Makinenin olay geçmişi" />
              <Chips
                items={["Tümü", "Açık", "Kritik"] as const}
                value={eventFilter}
                onChange={(value) => {
                  setEventFilter(value);
                  setEventPage(0);
                }}
              />
              <QueryFeedback
                busy={e.busy}
                error={e.error}
                hasData={!!e.data}
                refresh={e.refresh}
              />
              <ListState
                items={e.data?.items}
                hasData={!!e.data}
                empty="Seçilen filtrede olay kaydı bulunamadı."
              />
              {Array.isArray(e.data?.items)
                ? e.data.items.map((event, i) => (
                    <LiveEventCard
                      key={event.id ?? i}
                      e={event}
                      onPress={() => openEvent(event)}
                    />
                  ))
                : null}
              <Pager data={e.data} page={eventPage} setPage={setEventPage} />
            </>
          ) : (
            <>
              <MachineMaintenance
                machine={m}
                onAdd={
                  canWrite
                    ? () =>
                        navigation.navigate("LiveMaintenanceForm", {
                          forkliftId: id,
                        })
                    : undefined
                }
              />
              <Section title="Bakım geçmişi" />
              <QueryFeedback
                busy={maintenance.busy}
                error={maintenance.error}
                hasData={!!maintenance.data}
                refresh={maintenance.refresh}
              />
              <ListState
                items={maintenance.data?.items}
                hasData={!!maintenance.data}
                empty="Bu makineye ait tamamlanmış bakım kaydı bulunamadı."
              />
              {Array.isArray(maintenance.data?.items)
                ? maintenance.data.items.map((record, i) => (
                    <LiveMaintenanceCard
                      key={record.id ?? i}
                      m={record}
                      onPress={() => {
                        if (record.id !== undefined)
                          navigation.navigate("LiveMaintenanceDetail", {
                            id: record.id,
                          });
                      }}
                    />
                  ))
                : null}
              <Pager
                data={maintenance.data}
                page={maintenancePage}
                setPage={setMaintenancePage}
              />
              <MachineIdentity machine={m} />
            </>
          )}
        </>
      ) : null}
    </Screen>
  );
}
export function LiveEvents({
  route,
}: BottomTabScreenProps<LiveTabsParamList, "LiveEvents">) {
  const nav = useLiveNav();
  const [filter, setFilter] = useState<EventFilter>(
    route.params?.filter ?? "Açık",
  );
  const [page, setPage] = useState(0);
  useEffect(() => {
    if (route.params?.filterAt === undefined) return;
    setFilter(route.params.filter);
    setPage(0);
  }, [route.params?.filterAt, route.params?.filter]);
  const q = useLiveQuery("events-" + page + "-" + filter, (s) =>
    api.getGobblerForkliftEventGetList(
      {
        ...pp(page),
        ...eventFilterParams(filter),
      },
      { signal: s },
    ),
  );
  return (
    <Screen onRefresh={q.refresh} refreshing={q.refreshing}>
      <Header title="Olaylar" subtitle="Arıza ve eşik bildirimleri" />
      <Chips
        items={eventFilters}
        value={filter}
        onChange={(v) => {
          setFilter(v);
          setPage(0);
        }}
      />
      <QueryFeedback
        busy={q.busy}
        error={q.error}
        refresh={q.refresh}
        hasData={!!q.data}
      />
      {q.data && (
        <DataTable
          headers={[
            "Olay",
            "Makine / Müşteri",
            "Başlangıç",
            "Önem",
            "Durum",
            "Görüldü",
          ]}
          rows={(q.data.items ?? []).map((e, i) => ({
            key: e.id ?? i,
            label: "Olay ayrıntısı " + (e.eventLabel ?? ""),
            onClick:
              e.id !== undefined
                ? () => nav.navigate("LiveEvent", { id: e.id! })
                : undefined,
            cells: [
              <div className="table-primary">
                <strong>{e.eventLabel ?? e.eventType ?? "—"}</strong>
                <small>{e.message ?? e.faultCode ?? "—"}</small>
              </div>,
              <div className="table-primary">
                <strong>{e.forkliftSerialNumber ?? "—"}</strong>
                <small>{e.forkliftCustomerName ?? "—"}</small>
              </div>,
              time(e.startedAt),
              <Pill label={status(e.severity)} tone={evtTone(e)} />,
              <Pill
                label={
                  e.isOpen === true
                    ? "Açık"
                    : e.isOpen === false
                      ? "Kapalı"
                      : "—"
                }
                tone={e.isOpen === true ? "amber" : "neutral"}
              />,
              e.isAcknowledged === true
                ? "Görüldü"
                : e.isAcknowledged === false
                  ? "Görülmedi"
                  : "—",
            ],
          }))}
        />
      )}
      <Pager page={page} setPage={setPage} data={q.data} />
    </Screen>
  );
}
export function LiveEvent({ route, navigation }: Params<"LiveEvent">) {
  const { session, bump } = useLive();
  const id = route.params.id;
  const q = useLiveQuery("event-" + id, (s) =>
    api.getGobblerForkliftEventGetByIdId(id, { signal: s }),
  );
  const e = q.data;
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const ack = async () => {
    setBusy(true);
    setMsg("");
    try {
      await api.putGobblerForkliftEventAcknowledge({
        id,
        note: note.trim() || null,
      });
      setMsg("Olay görüldü olarak kaydedildi.");
      bump();
      q.refresh();
    } catch (err) {
      setMsg(errorText(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <FormScreen>
      <Header
        title={e?.eventLabel ?? "Olay ayrıntısı"}
        subtitle={e?.forkliftSerialNumber}
        onBack={navigation.goBack}
        action={<LivePill />}
      />
      <QueryFeedback
        busy={q.busy}
        error={q.error}
        refresh={q.refresh}
        hasData={!!e}
        manualButton
      />
      {e ? (
        <>
          <Card>
            <Pill
              label={e.isOpen === false ? "Kapalı" : status(e.severity)}
              tone={evtTone(e)}
            />
            <T variant="h2">
              {e.message ?? e.faultCode ?? e.eventType ?? "Olay"}
            </T>
            {[
              ["Başlangıç", time(e.startedAt)],
              ["Bitiş", time(e.endedAt)],
              ["Süre", number(e.durationSeconds, " sn")],
              ["Değer", number(e.value, e.unit ? " " + e.unit : "")],
              ["Tepe değer", number(e.peakValue)],
              ["Eşik", number(e.threshold)],
              ["Kaynak", e.source ?? "—"],
              [
                "Görüldü",
                e.isAcknowledged === true
                  ? "Evet"
                  : e.isAcknowledged === false
                    ? "Hayır"
                    : "—",
              ],
            ].map(([k, v]) => (
              <View key={k} style={shared.between}>
                <T variant="small" color={C.muted}>
                  {k}
                </T>
                <T variant="small">{v}</T>
              </View>
            ))}
          </Card>
          {e.forkliftId != null ? (
            <Button
              label="Makineyi aç"
              kind="outline"
              onPress={() =>
                navigation.navigate("LiveMachine", { id: e.forkliftId! })
              }
            />
          ) : null}
          {session?.user.role !== "customer" && e.isAcknowledged !== true ? (
            <>
              <Field
                label="Görüldü notu (isteğe bağlı)"
                value={note}
                onChangeText={setNote}
                multiline
              />
              <Button
                label="Görüldü olarak işaretle"
                busy={busy}
                onPress={() => void ack()}
              />
            </>
          ) : null}
        </>
      ) : null}
      {msg ? <Message text={msg} tone="blue" /> : null}
    </FormScreen>
  );
}
export function LiveMaintenance({
  serviceSwitch,
}: { serviceSwitch?: ReactNode } = {}) {
  const nav = useLiveNav();
  const { session } = useLive();
  const [page, setPage] = useState(0);
  const q = useLiveQuery("maintenance-" + page, (s) =>
    api.getGobblerMaintenanceGetList(pp(page), { signal: s }),
  );
  return (
    <Screen onRefresh={q.refresh} refreshing={q.refreshing}>
      <Header title="Servis" subtitle="Bakım kayıtları" />
      {serviceSwitch}
      {session?.user.role !== "customer" ? (
        <Button
          label="Bakım kaydı ekle"
          icon={Plus}
          onPress={() => nav.navigate("LiveMaintenanceForm")}
        />
      ) : null}
      <QueryFeedback
        busy={q.busy}
        error={q.error}
        refresh={q.refresh}
        hasData={!!q.data}
      />
      <ListState
        items={q.data?.items}
        hasData={!!q.data}
        empty="Henüz tamamlanmış bakım kaydı yok. Yaklaşan bakım bilgilerini makine detayında görebilirsiniz."
      />
      {q.data && (
        <DataTable
          headers={[
            "Makine",
            "Bakım türü",
            "Tarih",
            "Teknisyen",
            "Çalışma saati",
            "Sonraki bakım",
          ]}
          rows={(q.data.items ?? []).map((m, i) => ({
            key: m.id ?? i,
            onClick:
              m.id !== undefined
                ? () => nav.navigate("LiveMaintenanceDetail", { id: m.id! })
                : undefined,
            cells: [
              m.forkliftSerialNumber ?? "—",
              m.maintenanceType ?? "—",
              time(m.maintenanceDate),
              m.technicianName ?? "—",
              number(m.operatingHours, " sa"),
              number(m.nextMaintenanceHours, " sa"),
            ],
          }))}
        />
      )}
      <Pager page={page} setPage={setPage} data={q.data} />
    </Screen>
  );
}
export function LiveMaintenanceDetail({
  route,
  navigation,
}: Params<"LiveMaintenanceDetail">) {
  const id = route.params.id;
  const q = useLiveQuery("maintenance-detail-" + id, (s) =>
    api.getGobblerMaintenanceGetByIdId(id, { signal: s }),
  );
  const m = q.data;
  return (
    <Screen onRefresh={q.refresh} refreshing={q.refreshing}>
      <Header
        title={m?.maintenanceType ?? "Bakım ayrıntısı"}
        subtitle={m?.forkliftSerialNumber}
        onBack={navigation.goBack}
        action={<LivePill />}
      />
      <QueryFeedback
        busy={q.busy}
        error={q.error}
        refresh={q.refresh}
        hasData={!!m}
      />
      {m ? (
        <Card>
          <T variant="h2">{m.maintenanceType ?? "Bakım"}</T>
          <T>{m.description ?? "Açıklama yok"}</T>
          {[
            ["Tarih", time(m.maintenanceDate)],
            ["Çalışma saati", number(m.operatingHours, " sa")],
            ["Teknisyen", m.technicianName ?? "—"],
            ["Maliyet", number(m.cost)],
            ["Sonraki bakım", number(m.nextMaintenanceHours, " sa")],
          ].map(([k, v]) => (
            <View key={k} style={shared.between}>
              <T variant="small" color={C.muted}>
                {k}
              </T>
              <T variant="small">{v}</T>
            </View>
          ))}
        </Card>
      ) : null}
    </Screen>
  );
}
function MachinePicker({
  id,
  onChange,
}: {
  id: number | null;
  onChange: (id: number) => void;
}) {
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(0);
  const q = useLiveQuery("machine-picker-" + term + "-" + page, (s) =>
    api.getGobblerForkliftGetList(
      { ...pp(page), ...(term ? { SearchKey: term } : {}) },
      { signal: s },
    ),
  );
  return (
    <View style={{ gap: 9 }}>
      <T variant="small" style={{ fontWeight: "700" }}>
        Makine seçin {id != null ? "(#" + id + ")" : ""}
      </T>
      <SearchBox
        value={search}
        onChange={setSearch}
        placeholder="Seri numarası"
      />
      <Button
        label="Makine ara"
        kind="outline"
        onPress={() => {
          setTerm(search.trim());
          setPage(0);
          q.refresh();
        }}
      />
      {q.error ? <Message text={q.error} tone="red" /> : null}
      {q.busy && !q.data ? <ActivityIndicator /> : null}
      {q.data?.items?.map((m, i) => (
        <Card
          key={m.id ?? i}
          onPress={() => {
            if (m.id != null) onChange(m.id);
          }}
          style={{ padding: 12, borderColor: id === m.id ? C.nav : C.line }}
        >
          <View style={shared.between}>
            <T variant="small">{m.serialNumber ?? "—"}</T>
            <T variant="caption">
              {m.modelName ?? "—"} {id === m.id ? "✓" : ""}
            </T>
          </View>
        </Card>
      ))}
      <Pager page={page} setPage={setPage} data={q.data} />
    </View>
  );
}
export function LiveMaintenanceForm({
  route,
  navigation,
}: Params<"LiveMaintenanceForm">) {
  const { session, bump } = useLive();
  const [id, setId] = useState<number | null>(route.params?.forkliftId ?? null);
  const [kind, setKind] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [hours, setHours] = useState("");
  const [tech, setTech] = useState("");
  const [description, setDescription] = useState("");
  const [next, setNext] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const send = async () => {
    if (
      id === null ||
      !kind.trim() ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(Date.parse(date))
    ) {
      setError("Makine, bakım türü ve YYYY-AA-GG tarihini doldurun.");
      return;
    }
    const h = hours.trim() ? Number(hours.replace(",", ".")) : null;
    const n = next.trim() ? Number(next.replace(",", ".")) : null;
    if (
      (h !== null && (!Number.isFinite(h) || h < 0)) ||
      (n !== null && (!Number.isFinite(n) || n < 0))
    ) {
      setError("Saatler geçerli ve pozitif olmalıdır.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await api.postGobblerMaintenanceAdd({
        forkliftId: id,
        maintenanceType: kind.trim(),
        maintenanceDate: new Date(date + "T12:00:00").toISOString(),
        operatingHours: h,
        technicianName: tech.trim() || null,
        description: description.trim() || null,
        nextMaintenanceHours: n,
      });
      bump();
      navigation.goBack();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
      setConfirm(false);
    }
  };
  if (session?.user.role === "customer")
    return (
      <Screen>
        <Header title="Bakım" onBack={navigation.goBack} />
        <Message text="Müşteri rolü salt okunurdur." />
      </Screen>
    );
  return (
    <FormScreen>
      <Header
        title="Bakım kaydı ekle"
        onBack={navigation.goBack}
        action={<LivePill />}
      />
      <Message
        text="Bu form gerçek GobblerService kaydı oluşturur. Demo iş emri formu değildir."
        tone="amber"
      />
      {route.params?.forkliftId != null ? (
        <T variant="small">Makine ID: {id}</T>
      ) : (
        <MachinePicker id={id} onChange={setId} />
      )}
      <Field
        label="Bakım türü (servis kodu)"
        value={kind}
        onChangeText={setKind}
        placeholder="Backend ekibinin tanımladığı değer"
      />
      <Field label="Tarih (YYYY-AA-GG)" value={date} onChangeText={setDate} />
      <Field
        label="Çalışma saati"
        value={hours}
        onChangeText={setHours}
        keyboardType="decimal-pad"
      />
      <Field label="Teknisyen adı" value={tech} onChangeText={setTech} />
      <Field
        label="Açıklama"
        value={description}
        onChangeText={setDescription}
        multiline
      />
      <Field
        label="Sonraki bakım saati"
        value={next}
        onChangeText={setNext}
        keyboardType="decimal-pad"
      />
      {error ? <Message text={error} tone="red" /> : null}
      {confirm ? (
        <>
          <Message text="Gerçek sunucuda yeni bakım kaydı oluşturulsun mu?" />
          <Button
            label="Onayla ve kaydet"
            busy={busy}
            onPress={() => void send()}
          />
          <Button
            label="Vazgeç"
            kind="outline"
            onPress={() => setConfirm(false)}
          />
        </>
      ) : (
        <Button label="Kaydı kontrol et" onPress={() => setConfirm(true)} />
      )}
    </FormScreen>
  );
}
const catalogLabels: Record<CatalogKind, string> = {
  customer: "Müşteriler",
  model: "Makine modelleri",
  device: "Cihazlar",
  user: "Kullanıcılar",
};
export function LiveMore({ onDemo }: { onDemo: () => void }) {
  const { session, logout, storageWarning } = useLive();
  const nav = useLiveNav();
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  return (
    <Screen>
      <Header
        title="Profil"
        subtitle="Hesap ve yönetim"
        onBack={nav.goBack}
        action={<LivePill />}
      />
      <Card>
        <View style={shared.row}>
          <IconTile icon={UserRound} size={46} />
          <View style={{ flex: 1, gap: 3 }}>
            <T variant="h3">
              {[session?.user.firstName, session?.user.lastName]
                .filter(Boolean)
                .join(" ") ||
                session?.user.email ||
                "Kullanıcı"}
            </T>
            <T variant="caption">
              {session?.user.role} · {session?.user.email}
            </T>
          </View>
        </View>
        <Button
          label="Parola değiştir"
          kind="outline"
          icon={KeyRound}
          onPress={() => nav.navigate("LivePassword")}
        />
      </Card>
      {storageWarning ? (
        <Message text="Güvenli oturum depolaması başarısız. Oturum kalıcı olmayabilir." />
      ) : null}
      {session?.user.role !== "customer" ? (
        <>
          <Section title="Servis katalogları" />
          {(Object.keys(catalogLabels) as CatalogKind[])
            .filter((k) => k !== "user" || session?.user.role === "admin")
            .map((kind) => (
              <Card
                onPress={() => nav.navigate("LiveCatalog", { kind })}
                key={kind}
              >
                <View style={shared.row}>
                  <IconTile
                    icon={
                      kind === "customer" || kind === "user"
                        ? Users
                        : kind === "device"
                          ? Radio
                          : Factory
                    }
                  />
                  <T variant="h3" style={{ flex: 1 }}>
                    {catalogLabels[kind]}
                  </T>
                  <ChevronRight size={18} color={C.soft} />
                </View>
              </Card>
            ))}
        </>
      ) : null}
      <Section title="Sunum modülleri" />
      <Card onPress={onDemo}>
        <View style={shared.row}>
          <IconTile icon={Package} tone="amber" />
          <View style={{ flex: 1 }}>
            <T variant="h3">Bayi ve saha servisi demosu</T>
            <T variant="caption">
              Gerçek kayıt ve oturumdan izole örnek veriler.
            </T>
          </View>
          <Pill label="Demo" tone="amber" />
        </View>
      </Card>
      {confirm ? (
        <>
          <Message text="Gerçek oturum kapatılsın mı?" />
          <Button
            label="Oturumu kapat"
            kind="danger"
            busy={busy}
            onPress={() => {
              setBusy(true);
              void logout().finally(() => setBusy(false));
            }}
          />
          <Button
            label="Vazgeç"
            kind="outline"
            onPress={() => setConfirm(false)}
          />
        </>
      ) : (
        <Button
          label="Çıkış yap"
          icon={LogOut}
          kind="outline"
          onPress={() => setConfirm(true)}
        />
      )}
    </Screen>
  );
}
export function LivePassword({ navigation }: Params<"LivePassword">) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [repeat, setRepeat] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const save = async () => {
    if (!current || !next || next !== repeat) {
      setMsg("Parolaları doldurun; yeni parola ve tekrarı aynı olmalı.");
      return;
    }
    setBusy(true);
    try {
      const result = await api.putGobblerAuthChangePassword({
        currentPassword: current,
        newPassword: next,
      });
      if (!result) throw new Error("Servis parola değişikliğini onaylamadı.");
      setCurrent("");
      setNext("");
      setRepeat("");
      setMsg("Parola değiştirildi.");
    } catch (e) {
      setMsg(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <FormScreen>
      <Header title="Parola değiştir" onBack={navigation.goBack} />
      <Field
        label="Mevcut parola"
        secureTextEntry
        value={current}
        onChangeText={setCurrent}
      />
      <Field
        label="Yeni parola"
        secureTextEntry
        value={next}
        onChangeText={setNext}
      />
      <Field
        label="Yeni parola tekrar"
        secureTextEntry
        value={repeat}
        onChangeText={setRepeat}
      />
      {msg ? <Message text={msg} tone="blue" /> : null}
      <Button
        label="Parolayı değiştir"
        busy={busy}
        onPress={() => void save()}
      />
    </FormScreen>
  );
}
export function LiveCatalog({ route, navigation }: Params<"LiveCatalog">) {
  const kind = route.params.kind;
  const { session } = useLive();
  const [page, setPage] = useState(0);
  type Row = { id?: number; title: string; detail: string };
  const authorized =
    session?.user.role !== "customer" &&
    (kind !== "user" || session?.user.role === "admin");
  const q = useLiveQuery(
    "catalog-" + kind + "-" + page,
    async (signal) => {
      const options = { signal };
      const p = pp(page);
      if (kind === "customer") {
        const x = await api.getGobblerCustomerGetList(p, options);
        return {
          ...x,
          items: x.items?.map(
            (r): Row => ({
              id: r.id,
              title: r.name ?? "—",
              detail: [r.city, r.phone].filter(Boolean).join(" · "),
            }),
          ),
        };
      }
      if (kind === "model") {
        const x = await api.getGobblerForkliftModelGetList(p, options);
        return {
          ...x,
          items: x.items?.map(
            (r): Row => ({
              id: r.id,
              title: r.name ?? "—",
              detail:
                number(r.ratedCapacityKg, " kg") +
                " · " +
                (r.displayType ?? "—"),
            }),
          ),
        };
      }
      if (kind === "device") {
        const x = await api.getGobblerDeviceGetList(p, options);
        return {
          ...x,
          items: x.items?.map(
            (r): Row => ({
              id: r.id,
              title: r.deviceCode ?? "—",
              detail:
                (r.forkliftSerialNumber ?? "Atanmamış") +
                " · " +
                status(r.connectionStatus),
            }),
          ),
        };
      }
      const x = await api.getGobblerUserGetList(p, options);
      return {
        ...x,
        items: x.items?.map(
          (r): Row => ({
            id: r.id,
            title: r.email ?? "—",
            detail: r.role ?? "—",
          }),
        ),
      };
    },
    { enabled: authorized },
  );
  if (!authorized)
    return (
      <Screen>
        <Header title="Yetki yok" onBack={navigation.goBack} />
      </Screen>
    );
  return (
    <Screen onRefresh={q.refresh} refreshing={q.refreshing}>
      <Header
        title={catalogLabels[kind]}
        subtitle="Kayıt yönetimi"
        action={<LivePill />}
        onBack={navigation.goBack}
      />
      <Button
        label="Yeni kayıt"
        icon={Plus}
        onPress={() => navigation.navigate("LiveCatalogForm", { kind })}
      />
      <QueryFeedback
        busy={q.busy}
        error={q.error}
        refresh={q.refresh}
        hasData={!!q.data}
      />
      {q.data && (
        <DataTable
          headers={["Kayıt no", catalogLabels[kind], "Ayrıntı"]}
          rows={(q.data.items ?? []).map((row, i) => ({
            key: row.id ?? i,
            cells: [
              row.id ?? "—",
              <strong>{row.title}</strong>,
              row.detail || "—",
            ],
          }))}
        />
      )}
      <Pager page={page} setPage={setPage} data={q.data} />
    </Screen>
  );
}
type FormKind = CatalogKind | "forklift";
function EntityPicker({
  kind,
  value,
  onChange,
  optional = false,
}: {
  kind: "model" | "customer";
  value: number | null;
  onChange: (id: number | null) => void;
  optional?: boolean;
}) {
  const [page, setPage] = useState(0);
  const [term, setTerm] = useState("");
  const [query, setQuery] = useState("");
  const q = useLiveQuery(
    "selector-" + kind + "-" + query + "-" + page,
    async (signal) => {
      const p = { ...pp(page), ...(query ? { SearchKey: query } : {}) };
      const x =
        kind === "model"
          ? await api.getGobblerForkliftModelGetList(p, { signal })
          : await api.getGobblerCustomerGetList(p, { signal });
      return {
        ...x,
        items: x.items?.map((m) => ({ id: m.id, title: m.name ?? "—" })),
      };
    },
  );
  return (
    <Card>
      <T variant="h3">
        {kind === "model" ? "Model" : "Müşteri"}{" "}
        {value !== null ? "(#" + value + ")" : ""}
      </T>
      {optional ? (
        <Button
          label="Atanmamış"
          kind="outline"
          onPress={() => onChange(null)}
        />
      ) : null}
      <SearchBox
        value={term}
        onChange={setTerm}
        placeholder={kind === "model" ? "Model ara" : "Müşteri ara"}
      />
      <Button
        label="Ara"
        kind="outline"
        onPress={() => {
          setPage(0);
          setQuery(term.trim());
          q.refresh();
        }}
      />
      {q.error ? <Message text={q.error} tone="red" /> : null}
      {q.busy && !q.data ? <ActivityIndicator /> : null}
      {q.data?.items?.map((x, i) => (
        <Card
          key={x.id ?? i}
          onPress={() => {
            if (x.id !== undefined) onChange(x.id);
          }}
          style={{ padding: 9, borderColor: x.id === value ? C.nav : C.line }}
        >
          <View style={shared.between}>
            <T variant="small">{x.title}</T>
            <T variant="caption">{x.id === value ? "Seçili" : "#" + x.id}</T>
          </View>
        </Card>
      ))}
      <Pager page={page} setPage={setPage} data={q.data} />
    </Card>
  );
}
export function LiveCatalogForm({
  route,
  navigation,
}: Params<"LiveCatalogForm">) {
  const kind = route.params.kind;
  const { session, bump } = useLive();
  const [form, setForm] = useState<Record<string, string>>({});
  const [modelId, setModelId] = useState<number | null>(null);
  const [customerId, setCustomerId] = useState<number | null>(null);
  const [forkliftId, setForkliftId] = useState<number | null>(null);
  const [display, setDisplay] = useState<"standard" | "pro">("standard");
  const [forkliftStatus, setForkliftStatus] = useState<
    "stock" | "active" | "service" | "passive"
  >("stock");
  const [userRole, setUserRole] = useState<"admin" | "staff" | "customer">(
    "staff",
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [deviceKey, setDeviceKey] = useState<{
    code: string;
    key: string;
  } | null>(null);
  const title =
    kind === "forklift"
      ? "Makine"
      : kind === "model"
        ? "Makine modeli"
        : kind === "customer"
          ? "Müşteri"
          : kind === "device"
            ? "Cihaz"
            : "Kullanıcı";
  const value = (k: string) => (form[k] ?? "").trim();
  const required = (k: string, label: string) => {
    const v = value(k);
    if (!v) throw new Error(label + " zorunlu.");
    return v;
  };
  const numeric = (k: string, label: string, integer = false) => {
    const v = Number(required(k, label).replace(",", "."));
    if (!Number.isFinite(v) || v <= 0 || (integer && !Number.isInteger(v)))
      throw new Error(label + " geçerli pozitif sayı olmalı.");
    return v;
  };
  const field = (
    key: string,
    label: string,
    extra: Partial<React.ComponentProps<typeof Field>> = {},
  ) => (
    <Field
      key={key}
      label={label}
      value={form[key] ?? ""}
      onChangeText={(v) => setForm((x) => ({ ...x, [key]: v }))}
      {...extra}
    />
  );
  const send = async () => {
    setBusy(true);
    setError("");
    try {
      if (kind === "customer")
        await api.postGobblerCustomerAdd({
          name: required("name", "Müşteri adı"),
          phone: value("phone") || null,
          email: value("email") || null,
          city: value("city") || null,
          contactName: value("contact") || null,
          status: true,
        });
      else if (kind === "model") {
        const battery = numeric("lowBattery", "Düşük akü eşiği", true);
        if (battery > 100)
          throw new Error("Düşük akü eşiği 100’den büyük olamaz.");
        await api.postGobblerForkliftModelAdd({
          name: required("name", "Model adı"),
          series: value("series") || null,
          ratedCapacityKg: numeric("capacity", "Taşıma kapasitesi", true),
          displayType: display,
          maxMotorTemperatureC: numeric("temp", "Motor sıcaklığı eşiği"),
          lowBatteryPercent: battery,
          maintenanceIntervalHours: numeric("interval", "Bakım aralığı", true),
          status: true,
        });
      } else if (kind === "forklift") {
        if (modelId === null) throw new Error("Model seçin.");
        await api.postGobblerForkliftAdd({
          serialNumber: required("serial", "Seri numarası"),
          modelId,
          customerId,
          siteName: value("site") || null,
          fleetNumber: value("fleet") || null,
          status: forkliftStatus,
        });
      } else if (kind === "device") {
        const created = await api.postGobblerDeviceAdd({
          deviceCode: required("code", "Cihaz kodu"),
          name: value("name") || null,
          forkliftId,
          macAddress: value("mac") || null,
          isActive: true,
        });
        if (created.deviceKey) {
          setDeviceKey({
            code: created.deviceCode ?? value("code"),
            key: created.deviceKey,
          });
          bump();
          return;
        }
      } else {
        if (userRole === "customer" && customerId === null)
          throw new Error("Müşteri seçin.");
        await api.postGobblerUserAdd({
          email: required("email", "E-posta"),
          password: form.password || required("password", "Parola"),
          firstName: value("first") || null,
          lastName: value("last") || null,
          role: userRole,
          customerId: userRole === "customer" ? customerId : null,
          status: true,
        });
      }
      bump();
      navigation.goBack();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
      setConfirm(false);
    }
  };
  if (
    session?.user.role === "customer" ||
    (kind === "user" && session?.user.role !== "admin")
  )
    return (
      <Screen>
        <Header title="Yetki yok" onBack={navigation.goBack} />
      </Screen>
    );
  if (deviceKey)
    return (
      <Screen>
        <Header title="Cihaz oluşturuldu" action={<LivePill />} />
        <Message text="Cihaz anahtarı tek seferlik gösterilir. Güvenli biçimde kaydedin; uygulama anahtarı saklamaz." />
        <Card>
          <T variant="small">Cihaz kodu</T>
          <T>{deviceKey.code}</T>
          <T variant="small">Cihaz anahtarı</T>
          <View>
            <Field
              label="Tek seferlik anahtar"
              value={deviceKey.key}
              editable={false}
              selectTextOnFocus
              multiline
            />
          </View>
        </Card>
        <Button
          label="Anahtarı güvenli sakladım"
          onPress={() => {
            setDeviceKey(null);
            navigation.goBack();
          }}
        />
      </Screen>
    );
  return (
    <FormScreen>
      <Header
        title={title + " ekle"}
        onBack={navigation.goBack}
        action={<LivePill />}
      />
      <Message text="Bu kayıt doğrudan gerçek sunucuya yazılacaktır." />
      {kind === "customer" ? (
        <>
          {field("name", "Müşteri adı")}
          {field("contact", "Yetkili adı")}
          {field("phone", "Telefon", { keyboardType: "phone-pad" })}
          {field("email", "E-posta", {
            keyboardType: "email-address",
            autoCapitalize: "none",
          })}
          {field("city", "Şehir")}
        </>
      ) : null}
      {kind === "model" ? (
        <>
          {field("name", "Model adı")}
          {field("series", "Seri")}
          {field("capacity", "Taşıma kapasitesi (kg)", {
            keyboardType: "number-pad",
          })}
          <Choice
            label="Gösterge tipi"
            items={["standard", "pro"] as const}
            value={display}
            onChange={setDisplay}
          />
          {field("temp", "Motor sıcaklığı eşiği (°C)", {
            keyboardType: "decimal-pad",
          })}
          {field("lowBattery", "Düşük akü eşiği (%)", {
            keyboardType: "number-pad",
          })}
          {field("interval", "Bakım aralığı (saat)", {
            keyboardType: "number-pad",
          })}
        </>
      ) : null}
      {kind === "forklift" ? (
        <>
          {field("serial", "Seri numarası")}
          {field("fleet", "Filo numarası")}
          {field("site", "Tesis adı")}
          <Choice
            label="Durum"
            items={["stock", "active", "service", "passive"] as const}
            value={forkliftStatus}
            onChange={setForkliftStatus}
          />
          <EntityPicker kind="model" value={modelId} onChange={setModelId} />
          <EntityPicker
            kind="customer"
            value={customerId}
            onChange={setCustomerId}
            optional
          />
        </>
      ) : null}
      {kind === "device" ? (
        <>
          {field("code", "Cihaz kodu")}
          {field("name", "Cihaz adı")}
          {field("mac", "MAC adresi")}
          <Button
            label="Makine bağlantısını temizle"
            kind="outline"
            onPress={() => setForkliftId(null)}
          />
          <MachinePicker id={forkliftId} onChange={setForkliftId} />
        </>
      ) : null}
      {kind === "user" ? (
        <>
          {field("email", "E-posta", {
            keyboardType: "email-address",
            autoCapitalize: "none",
          })}
          {field("password", "Parola", { secureTextEntry: true })}
          {field("first", "Ad")}
          {field("last", "Soyad")}
          <Choice
            label="Backend rolü"
            items={["admin", "staff", "customer"] as const}
            value={userRole}
            onChange={setUserRole}
          />
          {userRole === "customer" ? (
            <EntityPicker
              kind="customer"
              value={customerId}
              onChange={setCustomerId}
            />
          ) : null}
        </>
      ) : null}
      {error ? <Message text={error} tone="red" /> : null}
      {confirm ? (
        <>
          <Message text="Gerçek sunucu kaydını oluşturmayı onaylıyor musunuz?" />
          <Button
            label="Onayla ve oluştur"
            busy={busy}
            onPress={() => void send()}
          />
          <Button
            label="Vazgeç"
            kind="outline"
            onPress={() => setConfirm(false)}
          />
        </>
      ) : (
        <Button label="Kaydı kontrol et" onPress={() => setConfirm(true)} />
      )}
    </FormScreen>
  );
}
