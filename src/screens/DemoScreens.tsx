import { useRef, useState, type ReactNode } from "react";
import { catalog } from "../domain/catalog";
import { MachineThumbnail, MachineHeroPhoto } from "../components/MachinePhoto";
import { View, Pressable, ActivityIndicator } from "../web/layout";
import { SafeAreaView } from "../web/layout";
import {
  Activity,
  AlertTriangle,
  Battery,
  Boxes,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  CloudOff,
  Forklift,
  Gauge,
  LayoutDashboard,
  LogOut,
  Package,
  Plus,
  Radio,
  RefreshCw,
  ShieldCheck,
  Thermometer,
  UserRound,
  Wifi,
  Wrench,
} from "lucide-react";
import type { NativeStackScreenProps } from "../navigation/router";
import { C, toneFor } from "../theme";
import { useDemo, useEmbeddedDemo } from "../store/DemoProvider";
import { useRootNav } from "../navigation/useRootNav";
import type { RootStackParamList } from "../navigation/types";
import {
  addRequest,
  acknowledge,
  createOrder,
  createOrderFromWarranty,
  eventsFor,
  machinesFor,
  ordersFor,
  requestsFor,
  saveOrder,
  setRequestStatus,
  simulate,
  syncDemo,
} from "../domain/operations";
import {
  dateText,
  eventLabels,
  machineLabels,
  num,
  openEvent,
  ORDER_KINDS,
  ORDER_STATUSES,
  REQUEST_KINDS,
  REQUEST_STATUSES,
  roleLabels,
  type OrderKind,
  type OrderStatus,
  type RequestKind,
  type RequestStatus,
  type RequestDetails,
  type Role,
  type Sample,
} from "../domain/model";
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
import {
  EventRow,
  MachineCard,
  OrderCard,
  RequestCard,
} from "../components/rows";
import {
  DEMO_PARTS,
  WARRANTY_COMPONENTS,
  demoPart,
  orderChecks,
  requestHistory,
  requestTransitions,
} from "../domain/afterSales";
type Params<K extends keyof RootStackParamList> = NativeStackScreenProps<
  RootStackParamList,
  K
>;
const roles: Role[] = ["admin", "dealer", "technician", "customer"];
const roleIcon = {
  admin: LayoutDashboard,
  dealer: Package,
  technician: Wrench,
  customer: Forklift,
};
const roleDescription = {
  admin: "Filo, bayi ve satış sonrası yönetimi",
  dealer: "Sipariş, parça ve garanti talepleri",
  technician: "Atanan iş emirleri ve çevrimdışı kayıt",
  customer: "Kendi firmanıza ait filo ve olaylar",
};
const matches = (query: string, ...values: (string | null | undefined)[]) =>
  values
    .join(" ")
    .toLocaleLowerCase("tr")
    .includes(query.trim().toLocaleLowerCase("tr"));
function useOps() {
  const store = useDemo();
  const embedded = useEmbeddedDemo();
  const role = embedded ? "admin" : (store.role ?? "admin");
  const s = store.state;
  return {
    ...store,
    role,
    machines: machinesFor(s, role),
    events: eventsFor(s, role),
    orders: ordersFor(s, role),
    requests: requestsFor(s, role),
    serial: (id: string) => s.machines.find((m) => m.id === id)?.serial ?? "—",
  };
}
function useAction() {
  const { mutate } = useDemo();
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const [message, setMessage] = useState("");
  const run = async (
    fn: Parameters<typeof mutate>[0],
    success: string,
    after?: () => void,
  ) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setMessage("");
    try {
      await mutate(fn);
      setMessage(success);
      after?.();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "İşlem tamamlanamadı.");
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };
  return { busy, message, run };
}
function DemoPill() {
  return <Pill label="Demo" tone="amber" />;
}
function ProfileButton() {
  const nav = useRootNav();
  const embedded = useEmbeddedDemo();
  if (embedded) return <DemoPill />;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Profil"
      onPress={() => nav.navigate("ProfileDetail")}
    >
      <IconTile icon={UserRound} size={40} />
    </Pressable>
  );
}
function MachineChoice({
  value,
  onChange,
  required = true,
  locked = false,
}: {
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  locked?: boolean;
}) {
  const { machines } = useOps();
  const [expanded, setExpanded] = useState(false);
  const selected = machines.find((m) => m.id === value);
  const choose = (v: string) => {
    onChange(v);
    setExpanded(false);
  };
  return (
    <View style={{ gap: 8 }}>
      <T variant="small" style={{ fontWeight: "700" }}>
        Makine {required ? "" : "(isteğe bağlı)"}
      </T>
      <Card
        onPress={locked ? undefined : () => setExpanded((x) => !x)}
        style={{ padding: 12 }}
      >
        <View style={shared.row}>
          {selected ? (
            <MachineThumbnail model={selected.model} serial={selected.serial} />
          ) : (
            <IconTile icon={Forklift} />
          )}
          <View style={{ flex: 1, minWidth: 0 }}>
            <T variant="h3">{selected?.model ?? "Makine seçin"}</T>
            <T variant="caption">
              {selected
                ? selected.serial + " · " + selected.site
                : required
                  ? "Seri numarasına göre seçin"
                  : "Makine belirtilmedi"}
            </T>
          </View>
          {!locked ? (
            <T variant="small" color={C.blue}>
              {expanded ? "Kapat" : "Seç"}
            </T>
          ) : null}
        </View>
      </Card>
      {expanded && !locked ? (
        <>
          {!required ? (
            <Card onPress={() => choose("")} style={{ padding: 10 }}>
              <T variant="small">Makine seçimini kaldır</T>
            </Card>
          ) : null}
          {machines.map((m) => (
            <Card
              key={m.id}
              onPress={() => choose(m.id)}
              style={{
                borderColor: m.id === value ? C.nav : C.line,
                padding: 10,
              }}
            >
              <View style={shared.row}>
                <MachineThumbnail model={m.model} serial={m.serial} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <T variant="small">{m.model}</T>
                  <T variant="caption">
                    {m.serial} · {m.site}
                  </T>
                </View>
                {value === m.id ? (
                  <CheckCircle2 size={18} color={C.green} />
                ) : (
                  <ChevronRight size={16} color={C.soft} />
                )}
              </View>
            </Card>
          ))}
        </>
      ) : null}
    </View>
  );
}
export function DemoEntry({
  onBack,
  onEnter,
}: {
  onBack: () => void;
  onEnter: () => void;
}) {
  const store = useDemo();
  const [selected, setSelected] = useState<Role>(store.role ?? "admin");
  return (
    <FormScreen>
      <Header
        title="Demo ortamı"
        subtitle="Gerçek servisle bağlantısız, örnek kayıtlar"
        onBack={onBack}
      />
      {roles.map((role) => (
        <Card
          key={role}
          onPress={() => setSelected(role)}
          selected={selected === role}
          style={{
            borderColor: selected === role ? C.blue : C.line,
            backgroundColor: selected === role ? C.blueBg : C.surface,
          }}
        >
          <View style={shared.row}>
            <IconTile icon={roleIcon[role]} tone="blue" />
            <View style={{ flex: 1, gap: 3 }}>
              <T variant="h3">{roleLabels[role]}</T>
              <T variant="small" color={C.muted}>
                {roleDescription[role]}
              </T>
            </View>
            {selected === role ? (
              <CheckCircle2 size={21} color={C.green} />
            ) : (
              <View
                style={{
                  width: 20,
                  height: 20,
                  borderWidth: 1,
                  borderColor: C.line,
                  borderRadius: 10,
                }}
              />
            )}
          </View>
        </Card>
      ))}
      <Button
        label="Demoyu başlat"
        onPress={() => {
          store.changeRole(selected);
          onEnter();
        }}
      />
      <Message
        text="Demo roller gerçek kullanıcı yetkisi değildir. Gerçek müşteri veya servis bilgisi girmeyin."
        tone="blue"
      />
    </FormScreen>
  );
}
export function DemoDashboard() {
  const { role, machines, events, orders, requests, state } = useOps();
  const nav = useRootNav();
  const online = machines.filter((m) => m.online).length;
  const critical = events.filter(
    (e) => openEvent(e) && e.severity === "critical",
  ).length;
  const due = machines.filter(
    (m) =>
      m.status !== "stock" &&
      m.maintenanceAt - m.telemetry.operatingHours <= 50,
  ).length;
  return (
    <Screen>
      <Header title="Genel bakış" subtitle={roleLabels[role]} />
      <div className="dashboard-title-row">
        <DemoPill />
        <T variant="caption">Yerel örnek veriler · gerçek sunucu kaydı değil</T>
      </div>
      <div className="dashboard-tiles">
        <Stat
          label="Makineler"
          value={String(machines.length)}
          detail="Demo envanter"
          icon={Forklift}
          onPress={() => nav.navigate("Tabs", { screen: "Fleet" })}
        />
        <Stat
          label="Çevrimiçi"
          value={online + " / " + machines.length}
          detail="Demo bağlantı"
          icon={Radio}
          tone="green"
          onPress={() => nav.navigate("Tabs", { screen: "Fleet" })}
        />
        <Stat
          label="Kritik olay"
          value={String(critical)}
          detail="Açık olaylar"
          icon={AlertTriangle}
          tone="red"
          onPress={() => nav.navigate("Tabs", { screen: "Events" })}
        />
        <Stat
          label="Bakım yaklaşıyor"
          value={String(due)}
          detail="50 saat içinde"
          icon={Wrench}
          tone="amber"
          onPress={() => nav.navigate("Tabs", { screen: "Fleet" })}
        />
      </div>
      <div className="dashboard-grid">
        <Card>
          <Section title="Filo bağlantı durumu" />
          <div className="demo-connection">
            <strong>
              {machines.length
                ? Math.round((online / machines.length) * 100)
                : 0}
              %
            </strong>
            <span>Çevrimiçi</span>
          </div>
          <Progress
            value={machines.length ? (online / machines.length) * 100 : 0}
          />
          <View style={shared.between}>
            <T variant="small">Çevrimiçi</T>
            <T variant="h3">{online}</T>
          </View>
          <View style={shared.between}>
            <T variant="small">Çevrimdışı</T>
            <T variant="h3">{machines.length - online}</T>
          </View>
        </Card>
        <Card>
          <Section
            title="Dikkat gerektiren olaylar"
            action="Tümü"
            onAction={() => nav.navigate("Tabs", { screen: "Events" })}
          />
          <div className="dashboard-alerts">
            {events
              .filter(openEvent)
              .slice(0, 3)
              .map((e) => (
                <Pressable
                  key={e.id}
                  onPress={() => nav.navigate("EventDetail", { eventId: e.id })}
                  style={shared.row}
                >
                  <IconTile
                    icon={AlertTriangle}
                    tone={e.severity === "critical" ? "red" : "amber"}
                  />
                  <div className="table-primary" style={{ flex: 1 }}>
                    <strong>{eventLabels[e.eventType]}</strong>
                    <small>
                      {machines.find((m) => m.id === e.machineId)?.serial ??
                        "—"}
                    </small>
                  </div>
                  <ChevronRight size={17} />
                </Pressable>
              ))}
            {!events.some(openEvent) && <Empty text="Açık olay yok." />}
          </div>
        </Card>
      </div>
      {role === "admin" && (
        <>
          <Section title="Satış sonrası" />
          <div className="dashboard-grid sales-grid">
            <Card onPress={() => nav.navigate("Tabs", { screen: "Dealer" })}>
              <View style={shared.row}>
                <IconTile icon={Package} />
                <View style={{ flex: 1 }}>
                  <T variant="h3">Bayi talepleri</T>
                  <T variant="caption">
                    {
                      requests.filter((r) =>
                        ["Yeni", "İnceleniyor"].includes(r.status),
                      ).length
                    }{" "}
                    açık talep
                  </T>
                </View>
                <ChevronRight size={18} />
              </View>
            </Card>
            <Card onPress={() => nav.navigate("Tabs", { screen: "Service" })}>
              <View style={shared.row}>
                <IconTile icon={Wrench} tone="amber" />
                <View style={{ flex: 1 }}>
                  <T variant="h3">Saha servisi</T>
                  <T variant="caption">
                    {orders.filter((w) => w.status !== "Tamamlandı").length}{" "}
                    açık iş emri · {state.queue.length} yerel kayıt
                  </T>
                </View>
                <ChevronRight size={18} />
              </View>
            </Card>
          </div>
        </>
      )}
      <Section
        title="Makine filosu"
        action="Tümü"
        onAction={() => nav.navigate("Tabs", { screen: "Fleet" })}
      />
      <DataTable
        headers={[
          "Makine / Seri no",
          "Müşteri",
          "Bağlantı",
          "Akü",
          "Çalışma",
          "Durum",
        ]}
        rows={machines.slice(0, 5).map((m) => ({
          key: m.id,
          onClick: () => nav.navigate("MachineDetail", { machineId: m.id }),
          cells: [
            <div className="machine-cell">
              <MachineThumbnail model={m.model} serial={m.serial} />
              <div className="table-primary">
                <strong>{m.model}</strong>
                <small>{m.serial}</small>
              </div>
            </div>,
            m.customer,
            <Pill
              label={m.online ? "Çevrimiçi" : "Çevrimdışı"}
              tone={m.online ? "green" : "amber"}
            />,
            m.telemetry.batteryPercent + "%",
            num(m.telemetry.operatingHours) + " sa",
            <Pill
              label={machineLabels[m.status]}
              tone={toneFor(machineLabels[m.status])}
            />,
          ],
        }))}
      />
    </Screen>
  );
}
export function DemoFleet() {
  const { machines } = useOps();
  const nav = useRootNav();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("Tümü");
  const filtered = machines.filter(
    (m) =>
      matches(q, m.serial, m.model, m.customer, m.site) &&
      (filter === "Tümü" ||
        (filter === "Çevrimiçi" && m.online) ||
        (filter === "Çevrimdışı" && !m.online) ||
        (filter === "Serviste" && m.status === "service")),
  );
  return (
    <Screen>
      <Header
        title="Makineler"
        subtitle={machines.length + " kayıtlı demo makine"}
      />
      <SearchBox
        value={q}
        onChange={setQ}
        placeholder="Seri no, model, müşteri"
      />
      <Chips
        items={["Tümü", "Çevrimiçi", "Çevrimdışı", "Serviste"]}
        value={filter}
        onChange={setFilter}
      />
      <DataTable
        headers={[
          "Makine / Seri no",
          "Müşteri / Tesis",
          "Bağlantı",
          "Akü",
          "Motor",
          "Çalışma",
          "Durum",
        ]}
        rows={filtered.map((m) => ({
          key: m.id,
          label: m.serial + " makine ayrıntısı",
          onClick: () => nav.navigate("MachineDetail", { machineId: m.id }),
          cells: [
            <div className="machine-cell">
              <MachineThumbnail model={m.model} serial={m.serial} />
              <div className="table-primary">
                <strong>{m.model}</strong>
                <small>{m.serial}</small>
              </div>
            </div>,
            <div className="table-primary">
              <strong>{m.customer}</strong>
              <small>{m.site}</small>
            </div>,
            <Pill
              label={m.online ? "Çevrimiçi" : "Çevrimdışı"}
              tone={m.online ? "green" : "amber"}
            />,
            <div className="table-meter">
              <strong>{m.telemetry.batteryPercent}%</strong>
              <Progress
                value={m.telemetry.batteryPercent}
                tone={m.telemetry.batteryPercent < 20 ? "red" : "green"}
              />
            </div>,
            m.telemetry.motorTemperatureC + " °C",
            num(m.telemetry.operatingHours) + " sa",
            <Pill
              label={machineLabels[m.status]}
              tone={toneFor(machineLabels[m.status])}
            />,
          ],
        }))}
      />
    </Screen>
  );
}
function SampleBars({ history }: { history: Sample[] }) {
  const [metric, setMetric] = useState<"Akü" | "Motor" | "Yük">("Akü");
  const values = history
    .slice(-12)
    .map((h) =>
      metric === "Akü"
        ? h.battery
        : metric === "Motor"
          ? h.temperature
          : (h.load ?? 0),
    );
  const max = Math.max(metric === "Akü" ? 100 : 1, ...values);
  return (
    <Card>
      <Section title="Telemetri geçmişi" />
      <Chips
        items={["Akü", "Motor", "Yük"] as const}
        value={metric}
        onChange={setMetric}
      />
      <View
        style={{
          flexDirection: "row",
          alignItems: "flex-end",
          height: 100,
          gap: 5,
        }}
      >
        {values.map((v, i) => (
          <View
            key={i}
            style={{
              flex: 1,
              height: Math.max(3, (v / max) * 94),
              borderRadius: 3,
              backgroundColor:
                metric === "Motor"
                  ? C.accent
                  : metric === "Yük"
                    ? C.blue
                    : C.green,
            }}
          />
        ))}
      </View>
      <View style={shared.between}>
        <T variant="caption">Önceki örnekler</T>
        <T variant="caption">
          Son: {values.at(-1) ?? "—"}{" "}
          {metric === "Akü" ? "%" : metric === "Motor" ? "°C" : "kg"}
        </T>
      </View>
      <T variant="caption">Örnek sensör verileri</T>
    </Card>
  );
}
export function DemoMachineDetail({
  route,
  navigation,
}: Params<"MachineDetail">) {
  const { machines, events, role } = useOps();
  const { busy, message, run } = useAction();
  const nav = useRootNav();
  const m = machines.find((x) => x.id === route.params.machineId);
  if (!m)
    return (
      <Screen>
        <Header title="Makine" onBack={navigation.goBack} />
        <Empty text="Makine bulunamadı." />
      </Screen>
    );
  const t = m.telemetry;
  return (
    <Screen>
      <Header
        title={m.model}
        subtitle={m.serial}
        onBack={navigation.goBack}
        action={<DemoPill />}
      />
      <MachineHeroPhoto model={m.model} serial={m.serial} />
      <Card>
        <View style={shared.row}>
          <IconTile icon={Forklift} tone="amber" size={54} />
          <View style={{ flex: 1, gap: 4 }}>
            <T variant="h3">{m.customer}</T>
            <T variant="small" color={C.muted}>
              {m.site}
            </T>
            <Pill
              label={m.online ? "Çevrimiçi" : "Çevrimdışı"}
              tone={m.online ? "green" : "neutral"}
            />
          </View>
          <Pill
            label={machineLabels[m.status]}
            tone={toneFor(machineLabels[m.status])}
          />
        </View>
        <T variant="caption">
          Son örnek: {dateText(new Date(t.timestamp * 1000).toISOString())}
        </T>
      </Card>
      <View style={shared.grid}>
        <View style={shared.half}>
          <Stat
            label="Akü seviyesi"
            value={t.batteryPercent + "%"}
            detail="Örnek ölçüm"
            icon={Battery}
            tone={t.batteryPercent <= 20 ? "red" : "green"}
          />
        </View>
        <View style={shared.half}>
          <Stat
            label="Motor sıcaklığı"
            value={t.motorTemperatureC + " °C"}
            detail="Örnek eşik 100 °C"
            icon={Thermometer}
            tone={t.motorTemperatureC >= 100 ? "red" : "blue"}
          />
        </View>
      </View>
      <View style={shared.grid}>
        <View style={shared.half}>
          <Stat
            label="Çalışma saati"
            value={num(t.operatingHours)}
            detail="Saat"
            icon={Gauge}
          />
        </View>
        <View style={shared.half}>
          <Stat
            label="Anlık yük"
            value={t.loadKg === null ? "—" : num(t.loadKg) + " kg"}
            detail={"Kapasite " + m.capacity + " kg"}
            icon={Boxes}
            tone={(t.loadKg ?? 0) > m.capacity ? "red" : "blue"}
          />
        </View>
      </View>
      <SampleBars history={m.history} />
      <Card>
        <Section title="Telemetri ayrıntıları" />
        {[
          ["Hız", t.speedKmh + " km/sa"],
          ["Yön", t.direction],
          ["Mast", t.liftHeightM + " m"],
          ["Tilt", t.tiltAngleDeg + "°"],
          ["Operatör", t.seatOccupied ? "Koltukta" : "Yok"],
          ["Emniyet kemeri", t.seatBeltFastened ? "Takılı" : "Takılı değil"],
          ["El freni", t.parkBrake ? "Aktif" : "Pasif"],
          ["Arıza kodu", t.faultCode || "Yok"],
          ["RSSI", t.rssi + " dBm"],
        ].map(([k, v]) => (
          <View key={k} style={shared.between}>
            <T variant="small" color={C.muted}>
              {k}
            </T>
            <T variant="small">{v}</T>
          </View>
        ))}
      </Card>
      <Card>
        <Section title="Bakım planı" />
        <T variant="value">{m.maintenanceAt} sa</T>
        <Progress
          value={(1 - (m.maintenanceAt - t.operatingHours) / 500) * 100}
          tone="amber"
        />
        <T variant="small" color={C.muted}>
          {num(Math.max(0, m.maintenanceAt - t.operatingHours))} saat kaldı
        </T>
        <T variant="caption">Örnek garanti bitişi: {m.warranty}</T>
        {role === "admin" ? (
          <Button
            label="Servis iş emri oluştur"
            icon={Plus}
            kind="outline"
            onPress={() => nav.navigate("OrderForm", { machineId: m.id })}
          />
        ) : null}
      </Card>
      {role === "admin" ? (
        <Card>
          <Section title="ESP32 simülasyonu" />
          <T variant="caption">Gerçek cihaz veya sunucuya paket gönderilmez.</T>
          {(
            [
              { mode: "normal", label: "Normal çalışma" },
              { mode: "overload", label: "Aşırı yük" },
              { mode: "overheat", label: "Motor ısınması" },
              { mode: "fault", label: "Arıza kodu" },
            ] as const
          ).map((b) => (
            <Button
              key={b.mode}
              label={b.label}
              kind="outline"
              disabled={busy}
              onPress={() =>
                void run(
                  (s) => simulate(s, role, m.id, b.mode),
                  "Demo paketi işlendi.",
                )
              }
            />
          ))}
          {message ? <Message text={message} tone="blue" /> : null}
        </Card>
      ) : null}
      <Section title="Olaylar" />
      {events
        .filter((e) => e.machineId === m.id)
        .map((e) => (
          <EventRow
            key={e.id}
            event={e}
            serial={m.serial}
            onPress={() => nav.navigate("EventDetail", { eventId: e.id })}
          />
        ))}
    </Screen>
  );
}
export function DemoEvents() {
  const { events, serial } = useOps();
  const nav = useRootNav();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("Tümü");
  const filtered = events.filter(
    (e) =>
      matches(
        q,
        serial(e.machineId),
        eventLabels[e.eventType],
        e.description,
      ) &&
      (filter === "Tümü" ||
        (filter === "Kritik" && openEvent(e) && e.severity === "critical") ||
        (filter === "Görülmedi" && openEvent(e) && !e.acknowledged) ||
        (filter === "Kapalı" && !openEvent(e))),
  );
  return (
    <Screen>
      <Header
        title="Olaylar"
        subtitle={events.filter(openEvent).length + " açık demo olay"}
      />
      <SearchBox
        placeholder="Makine, olay, arıza kodu"
        value={q}
        onChange={setQ}
      />
      <Chips
        items={["Tümü", "Kritik", "Görülmedi", "Kapalı"]}
        value={filter}
        onChange={setFilter}
      />
      <DataTable
        headers={["Olay", "Makine", "Başlangıç", "Önem", "Durum", "Görüldü"]}
        rows={filtered.map((e) => ({
          key: e.id,
          onClick: () => nav.navigate("EventDetail", { eventId: e.id }),
          cells: [
            <div className="table-primary">
              <strong>{eventLabels[e.eventType]}</strong>
              <small>{e.description}</small>
            </div>,
            serial(e.machineId),
            dateText(e.created),
            <Pill
              label={
                e.severity === "critical"
                  ? "Kritik"
                  : e.severity === "warning"
                    ? "Uyarı"
                    : "Bilgi"
              }
              tone={
                e.severity === "critical"
                  ? "red"
                  : e.severity === "warning"
                    ? "amber"
                    : "blue"
              }
            />,
            <Pill
              label={openEvent(e) ? "Açık" : "Kapalı"}
              tone={openEvent(e) ? "amber" : "green"}
            />,
            e.acknowledged ? "Görüldü" : "Görülmedi",
          ],
        }))}
      />
    </Screen>
  );
}
export function DemoEventDetail({ route, navigation }: Params<"EventDetail">) {
  const { events, serial, role, orders } = useOps();
  const { busy, message, run } = useAction();
  const e = events.find((x) => x.id === route.params.eventId);
  if (!e)
    return (
      <Screen>
        <Header title="Olay" onBack={navigation.goBack} />
        <Empty text="Olay bulunamadı." />
      </Screen>
    );
  const linked = orders.find(
    (o) => o.eventId === e.id && o.status !== "Tamamlandı",
  );
  return (
    <Screen>
      <Header
        title={eventLabels[e.eventType]}
        subtitle={e.id + " · " + serial(e.machineId)}
        onBack={navigation.goBack}
        action={<DemoPill />}
      />
      <Card>
        <View style={shared.between}>
          <IconTile
            icon={AlertTriangle}
            tone={e.severity === "critical" ? "red" : "amber"}
            size={48}
          />
          <Pill
            label={openEvent(e) ? "Açık" : "Kapalı"}
            tone={openEvent(e) ? "red" : "green"}
          />
        </View>
        <T variant="h2">{e.description}</T>
        <T variant="small" color={C.muted}>
          Başlangıç: {dateText(e.created)}
        </T>
        {e.closedAt ? (
          <T variant="small" color={C.muted}>
            Kapanış: {dateText(e.closedAt)}
          </T>
        ) : null}
        <T variant="small">{e.acknowledged ? "Görüldü" : "Henüz görülmedi"}</T>
      </Card>
      <Button
        label="Makine ayrıntısı"
        kind="outline"
        onPress={() =>
          navigation.navigate("MachineDetail", { machineId: e.machineId })
        }
      />
      {(role === "admin" || role === "technician") && !e.acknowledged ? (
        <Button
          label="Görüldü olarak işaretle"
          busy={busy}
          onPress={() =>
            void run(
              (s) => acknowledge(s, role, e.id),
              "Olay görüldü olarak kaydedildi.",
            )
          }
        />
      ) : null}
      {role === "admin" ? (
        <Button
          label={linked ? "Bağlı iş emrini aç" : "İş emri oluştur"}
          icon={linked ? Wrench : Plus}
          kind="outline"
          onPress={() =>
            linked
              ? navigation.navigate("OrderDetail", { orderId: linked.id })
              : navigation.navigate("OrderForm", {
                  machineId: e.machineId,
                  title: eventLabels[e.eventType],
                  eventId: e.id,
                })
          }
        />
      ) : null}
      {message ? <Message text={message} tone="blue" /> : null}
    </Screen>
  );
}
const requestIcons = {
  "Makine siparişi": Forklift,
  "Yedek parça": Boxes,
  "Garanti talebi": ShieldCheck,
};
export function DemoDealer() {
  const { requests, serial, storageError } = useOps();
  const nav = useRootNav();
  const [filter, setFilter] = useState("Tüm türler");
  const [status, setStatus] = useState("Tüm durumlar");
  const [q, setQ] = useState("");
  const active = requests.filter(
    (r) => !["Tamamlandı", "Reddedildi"].includes(r.status),
  );
  const rows = requests.filter(
    (r) =>
      matches(
        q,
        r.id,
        r.subject,
        r.dealer,
        r.machineId ? serial(r.machineId) : "",
        r.details?.kind === "Yedek parça" ? r.details.partCode : "",
      ) &&
      (filter === "Tüm türler" || r.kind === filter) &&
      (status === "Tüm durumlar" ||
        (status === "Açık"
          ? !["Tamamlandı", "Reddedildi"].includes(r.status)
          : r.status === status)),
  );
  return (
    <Screen>
      <Header
        title="Bayi portalı"
        subtitle="Sipariş ve satış sonrası talepler"
      />
      <View style={shared.between}>
        <DemoPill />
        <T variant="caption">Yerel örnek kayıtlar</T>
      </View>
      <Card style={{ padding: 14 }}>
        <View style={shared.grid}>
          <View style={shared.half}>
            <T variant="caption">Açık talep</T>
            <T variant="value">{active.length}</T>
          </View>
          <View style={shared.half}>
            <T variant="caption">Onay bekliyor</T>
            <T variant="value" color={C.accent}>
              {
                requests.filter((r) =>
                  ["Yeni", "İnceleniyor"].includes(r.status),
                ).length
              }
            </T>
          </View>
          <View style={shared.half}>
            <T variant="caption">Tamamlanan</T>
            <T variant="value" color={C.green}>
              {requests.filter((r) => r.status === "Tamamlandı").length}
            </T>
          </View>
        </View>
      </Card>
      {storageError ? (
        <Message text="Yerel depolama hatası var. Kayıt doğrulanmadan değişiklik yapılmaz." />
      ) : null}
      <Section title="Yeni talep" />
      <View style={{ flexDirection: "row", gap: 8 }}>
        {REQUEST_KINDS.map((kind) => (
          <View key={kind} style={{ flex: 1, minWidth: 0 }}>
            <Card
              stretch
              onPress={() => nav.navigate("RequestForm", { kind })}
              label={kind}
              style={{ padding: 10, minHeight: 103, gap: 8 }}
            >
              <IconTile
                icon={requestIcons[kind]}
                tone={kind === "Garanti talebi" ? "amber" : "blue"}
                size={34}
              />
              <T variant="small" style={{ fontWeight: "700" }}>
                {kind}
              </T>
            </Card>
          </View>
        ))}
      </View>
      <Section title="Talepler" />
      <SearchBox
        value={q}
        onChange={setQ}
        placeholder="Talep no, ürün, seri no"
      />
      <Chips
        items={["Tüm türler", ...REQUEST_KINDS]}
        value={filter}
        onChange={setFilter}
      />
      <Chips
        items={[
          "Tüm durumlar",
          "Açık",
          "Yeni",
          "İnceleniyor",
          "Onaylandı",
          "Tamamlandı",
          "Reddedildi",
        ]}
        value={status}
        onChange={setStatus}
      />
      <T variant="caption">{rows.length} talep</T>
      <DataTable
        headers={["Talep / Konu", "Tür", "Bayi", "Adet", "Tarih", "Durum"]}
        rows={rows.map((r) => ({
          key: r.id,
          onClick: () => nav.navigate("RequestDetail", { requestId: r.id }),
          cells: [
            <div className="table-primary">
              <strong>{r.subject}</strong>
              <small>{r.id}</small>
            </div>,
            r.kind,
            r.dealer,
            r.quantity,
            dateText(r.created),
            <Pill label={r.status} tone={toneFor(r.status)} />,
          ],
        }))}
      />
    </Screen>
  );
}

export function DemoRequestForm({
  route,
  navigation,
}: {
  route: Params<"RequestForm">["route"];
  navigation: Pick<Params<"RequestForm">["navigation"], "goBack">;
}) {
  const { role, machines } = useOps();
  const [kind, setKind] = useState<RequestKind>(
    route.params?.kind ?? "Makine siparişi",
  );
  const [model, setModel] = useState("");
  const [partCode, setPartCode] = useState("");
  const [component, setComponent] = useState<string>("");
  const [machineId, setMachineId] = useState("");
  const [qty, setQty] = useState("1");
  const [note, setNote] = useState("");
  const [site, setSite] = useState("");
  const [desiredDate, setDesiredDate] = useState("");
  const { busy, message, run } = useAction();
  const chosenModel = catalog.find((m) => m.name === model);
  const chosenPart = demoPart(partCode);
  const selectedMachine = machines.find((m) => m.id === machineId);
  const [showModels, setShowModels] = useState(false);
  const [showParts, setShowParts] = useState(false);
  const subject =
    kind === "Makine siparişi"
      ? model
      : kind === "Yedek parça"
        ? (chosenPart?.name ?? "")
        : component;
  const details: RequestDetails =
    kind === "Makine siparişi"
      ? {
          kind,
          model,
          deliverySite: site.trim(),
          requestedDate: desiredDate.trim(),
        }
      : kind === "Yedek parça"
        ? { kind, partCode }
        : { kind, component };
  return (
    <FormScreen>
      <Header
        title="Yeni talep"
        subtitle="Bayi portalı"
        onBack={navigation.goBack}
        action={<DemoPill />}
      />
      <Choice
        label="Talep türü"
        items={REQUEST_KINDS}
        value={kind}
        onChange={setKind}
      />
      {kind === "Makine siparişi" ? (
        <>
          <Section title="Makine modeli" />
          <Card onPress={() => setShowModels((v) => !v)}>
            <View style={shared.row}>
              {chosenModel ? (
                <MachineThumbnail model={chosenModel.name} />
              ) : (
                <IconTile icon={Forklift} />
              )}
              <View style={{ flex: 1, minWidth: 0 }}>
                <T variant="h3">
                  {chosenModel?.name ?? "Katalogdan model seçin"}
                </T>
                <T variant="caption">
                  {chosenModel
                    ? chosenModel.category +
                      " · " +
                      num(chosenModel.capacity) +
                      " kg · " +
                      num(chosenModel.lift) +
                      " m"
                    : "6 ürün modeli"}
                </T>
              </View>
              <T variant="small" color={C.blue}>
                {showModels ? "Kapat" : "Seç"}
              </T>
            </View>
          </Card>
          {showModels
            ? catalog.map((m) => (
                <Card
                  key={m.name}
                  onPress={() => {
                    setModel(m.name);
                    setShowModels(false);
                  }}
                  style={{
                    padding: 10,
                    borderColor: model === m.name ? C.nav : C.line,
                  }}
                >
                  <View style={shared.row}>
                    <MachineThumbnail model={m.name} />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <T variant="h3">{m.name}</T>
                      <T variant="caption">
                        {m.category} · {num(m.capacity)} kg · {num(m.lift)} m
                      </T>
                    </View>
                    {model === m.name ? (
                      <CheckCircle2 size={18} color={C.green} />
                    ) : null}
                  </View>
                </Card>
              ))
            : null}
          <Field
            label="Teslimat noktası"
            value={site}
            onChangeText={setSite}
            placeholder="Örn. Demo depo / şehir"
            maxLength={100}
          />
          <Field
            label="İstenen teslim tarihi (isteğe bağlı)"
            value={desiredDate}
            onChangeText={setDesiredDate}
            placeholder="YYYY-AA-GG"
            maxLength={10}
            autoCapitalize="none"
          />
          <T variant="caption">
            Talep gerçek fiyat veya teslim sözü oluşturmaz.
          </T>
        </>
      ) : kind === "Yedek parça" ? (
        <>
          <Section title="Örnek parça kataloğu" />
          <Card onPress={() => setShowParts((v) => !v)}>
            <View style={shared.row}>
              <IconTile icon={Boxes} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <T variant="h3">{chosenPart?.name ?? "Parça seçin"}</T>
                <T variant="caption">
                  {chosenPart?.code ?? "Demo ürün kodları"}
                </T>
              </View>
              <T variant="small" color={C.blue}>
                {showParts ? "Kapat" : "Seç"}
              </T>
            </View>
          </Card>
          {showParts
            ? DEMO_PARTS.map((p) => (
                <Card
                  key={p.code}
                  onPress={() => {
                    setPartCode(p.code);
                    setShowParts(false);
                  }}
                  style={{
                    padding: 12,
                    borderColor: partCode === p.code ? C.nav : C.line,
                  }}
                >
                  <View style={shared.row}>
                    <IconTile icon={Boxes} size={34} />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <T variant="h3">{p.name}</T>
                      <T variant="caption">
                        {p.code} · {p.group}
                      </T>
                    </View>
                    {partCode === p.code ? (
                      <CheckCircle2 size={18} color={C.green} />
                    ) : null}
                  </View>
                </Card>
              ))
            : null}
          <T variant="caption">
            Kodlar ve parça adları örnektir; stok, fiyat ve uyumluluk bilgisi
            doğrulanmış değildir.
          </T>
          <MachineChoice
            value={machineId}
            onChange={setMachineId}
            required={false}
          />
        </>
      ) : (
        <>
          <MachineChoice value={machineId} onChange={setMachineId} />
          {selectedMachine ? (
            <Card style={{ padding: 12 }}>
              <T variant="caption">Seçilen makinenin örnek garanti bitişi</T>
              <T variant="h3">{selectedMachine.warranty}</T>
              <T variant="caption">
                Garanti kapsamı yönetimin incelemesiyle belirlenir.
              </T>
            </Card>
          ) : null}
          <Choice
            label="Garanti konusu"
            items={WARRANTY_COMPONENTS}
            value={component}
            onChange={setComponent}
          />
        </>
      )}
      {kind !== "Garanti talebi" ? (
        <Field
          label="Adet"
          value={qty}
          onChangeText={setQty}
          keyboardType="number-pad"
          maxLength={3}
        />
      ) : null}
      <Field
        label={
          kind === "Garanti talebi"
            ? "Arıza / talep açıklaması (zorunlu)"
            : "Açıklama (isteğe bağlı)"
        }
        placeholder="Talep ayrıntıları"
        value={note}
        onChangeText={setNote}
        multiline
        maxLength={1000}
      />
      {message ? <Message text={message} /> : null}
      <Button
        label="Talep oluştur"
        busy={busy}
        onPress={() =>
          void run(
            (s) =>
              addRequest(s, role, {
                kind,
                subject,
                details,
                machineId: kind === "Makine siparişi" ? "" : machineId,
                quantity: kind === "Garanti talebi" ? 1 : Number(qty),
                note,
              }),
            "Talep oluşturuldu.",
            navigation.goBack,
          )
        }
      />
    </FormScreen>
  );
}

export function DemoRequestDetail({
  route,
  navigation,
}: {
  route: Params<"RequestDetail">["route"];
  navigation: Pick<Params<"RequestDetail">["navigation"], "goBack">;
}) {
  const { requests, role, serial, state, offline } = useOps();
  const nav = useRootNav();
  const r = requests.find((x) => x.id === route.params.requestId);
  const { busy, message, run } = useAction();
  const [status, setStatus] = useState<RequestStatus | "">("");
  const [statusNote, setStatusNote] = useState("");
  if (!r)
    return (
      <Screen>
        <Header title="Talep" onBack={navigation.goBack} />
        <Empty text="Talep bulunamadı." />
      </Screen>
    );
  const transitions = requestTransitions[r.status] ?? [];
  const linked = state.orders.find((o) => o.requestId === r.id);
  const history = requestHistory(r);
  return (
    <FormScreen>
      <Header
        title={r.subject}
        subtitle={r.id}
        onBack={navigation.goBack}
        action={<DemoPill />}
      />
      <Card>
        <View style={shared.row}>
          {r.kind === "Makine siparişi" ? (
            <MachineThumbnail model={r.subject} />
          ) : (
            <IconTile icon={requestIcons[r.kind]} size={44} />
          )}
          <View style={{ flex: 1, minWidth: 0 }}>
            <T variant="h3">{r.kind}</T>
            <T variant="caption">
              {r.dealer} · {r.quantity} adet
            </T>
          </View>
          <Pill label={r.status} tone={toneFor(r.status)} />
        </View>
        <View style={shared.hairline} />
        {r.machineId ? (
          <T variant="small">Makine: {serial(r.machineId)}</T>
        ) : null}
        {r.details?.kind === "Makine siparişi" ? (
          <>
            <T variant="small">Teslimat: {r.details.deliverySite}</T>
            <T variant="small">
              İstenen tarih: {r.details.requestedDate || "Belirtilmedi"}
            </T>
          </>
        ) : null}
        {r.details?.kind === "Yedek parça" ? (
          <T variant="small">Örnek kod: {r.details.partCode}</T>
        ) : null}
        <T variant="caption">{dateText(r.created)}</T>
        <T>{r.note || "Açıklama yok"}</T>
      </Card>
      <Section title="Talep geçmişi" />
      <Card style={{ gap: 14 }}>
        {history.map((item, i) => (
          <View
            key={i}
            style={{ flexDirection: "row", gap: 12, alignItems: "flex-start" }}
          >
            <View style={{ width: 22, alignItems: "center", paddingTop: 4 }}>
              <View
                style={{
                  height: 12,
                  width: 12,
                  borderRadius: 6,
                  backgroundColor: i === history.length - 1 ? C.green : C.soft,
                }}
              />
              {i < history.length - 1 ? (
                <View
                  style={{
                    width: 1,
                    minHeight: 32,
                    flex: 1,
                    backgroundColor: C.line,
                  }}
                />
              ) : null}
            </View>
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <T variant="h3">{item.status}</T>
              <T variant="caption">
                {item.at ? dateText(item.at) : "Geçiş tarihi kaydedilmemiş"}
              </T>
              {item.note ? <T variant="small">{item.note}</T> : null}
            </View>
          </View>
        ))}
      </Card>
      {r.kind === "Garanti talebi" &&
      ((role === "admin" && r.status === "Onaylandı") || linked) ? (
        <>
          <Section title="Saha servisi" />
          {linked ? (
            <Card
              onPress={
                role === "admin"
                  ? () => nav.navigate("OrderDetail", { orderId: linked.id })
                  : undefined
              }
            >
              <View style={shared.row}>
                <IconTile icon={Wrench} tone="amber" />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <T variant="h3">{linked.id}</T>
                  <T variant="caption">{linked.title}</T>
                </View>
                <Pill label={linked.status} tone={toneFor(linked.status)} />
                {role === "admin" ? (
                  <ChevronRight size={16} color={C.soft} />
                ) : null}
              </View>
            </Card>
          ) : (
            <Button
              label="Servis iş emri oluştur"
              icon={Wrench}
              busy={busy}
              onPress={() =>
                void run(
                  (s) => createOrderFromWarranty(s, role, r.id, offline),
                  "İş emri oluşturuldu.",
                )
              }
            />
          )}
          {r.status === "Onaylandı" &&
          (linked?.status !== "Tamamlandı" || linked?.sync === "local") ? (
            <T variant="caption">
              Garanti talebi, bağlı servis kaydı tamamlanıp demo kuyruğu
              işlendiğinde kapatılabilir.
            </T>
          ) : null}
        </>
      ) : null}
      {role === "admin" && transitions.length ? (
        <>
          <Section title="Durumu güncelle" />
          <Choice
            label="Yeni durum"
            items={transitions}
            value={status as RequestStatus}
            onChange={setStatus}
          />
          <Field
            label={
              status === "Reddedildi"
                ? "Ret gerekçesi (zorunlu)"
                : "Durum notu (isteğe bağlı)"
            }
            value={statusNote}
            onChangeText={setStatusNote}
            multiline
            maxLength={500}
          />
          <Button
            label="Durumu kaydet"
            disabled={!status || !transitions.includes(status)}
            busy={busy}
            onPress={() => {
              if (status)
                void run(
                  (s) => setRequestStatus(s, role, r.id, status, statusNote),
                  "Durum güncellendi.",
                  () => {
                    setStatus("");
                    setStatusNote("");
                  },
                );
            }}
          />
        </>
      ) : null}
      {message ? <Message text={message} tone="blue" /> : null}
    </FormScreen>
  );
}

export function DemoService({
  serviceSwitch,
}: { serviceSwitch?: ReactNode } = {}) {
  const embedded = useEmbeddedDemo();
  const { state, orders, role, serial, offline, connected, storageError } =
    useOps();
  const nav = useRootNav();
  const { busy, message, run } = useAction();
  const [filter, setFilter] = useState("Tümü");
  const [q, setQ] = useState("");
  const rows = orders.filter(
    (o) =>
      matches(q, o.id, o.title, serial(o.machineId), o.requestId, o.eventId) &&
      (filter === "Tümü" ||
        (filter === "Bekleyen kayıtlar"
          ? state.queue.includes(o.id)
          : o.status === filter)),
  );
  return (
    <Screen>
      <Header
        title={embedded ? "Servis" : "Saha servisi"}
        subtitle="İş emirleri ve servis kayıtları"
      />
      {serviceSwitch}
      {storageError ? (
        <Message text="Yerel depolama hatası var. Kayıt doğrulanmadan değişiklik yapılmaz." />
      ) : null}
      <Card>
        <View style={shared.row}>
          <IconTile
            icon={offline ? CloudOff : Wifi}
            tone={offline ? "amber" : "green"}
            size={43}
          />
          <View style={{ flex: 1, gap: 4 }}>
            <T variant="h3">
              {offline ? "Çevrimdışı çalışma" : "Çevrimiçi demo"}
            </T>
            <T variant="caption">{state.queue.length} bekleyen yerel kayıt</T>
          </View>
          <DemoPill />
        </View>
        <View style={shared.hairline} />
        <View style={shared.grid}>
          <View style={shared.half}>
            <T variant="caption">Açık iş</T>
            <T variant="h2">
              {orders.filter((x) => x.status !== "Tamamlandı").length}
            </T>
          </View>
          <View style={shared.half}>
            <T variant="caption">Tamamlanan</T>
            <T variant="h2">
              {orders.filter((x) => x.status === "Tamamlandı").length}
            </T>
          </View>
          <View style={shared.half}>
            <T variant="caption">Yerel kuyruk</T>
            <T variant="h2" color={state.queue.length ? C.accent : C.ink}>
              {state.queue.length}
            </T>
          </View>
        </View>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Button
              label={state.forcedOffline ? "Bağlantıyı aç" : "Çevrimdışı dene"}
              kind="outline"
              busy={busy}
              onPress={() =>
                void run(
                  (s) => ({ ...s, forcedOffline: !s.forcedOffline }),
                  "Demo bağlantı durumu değişti.",
                )
              }
            />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              label="Demo eşitle"
              icon={RefreshCw}
              disabled={offline || !state.queue.length}
              busy={busy}
              onPress={() =>
                void run(
                  (s) => syncDemo(s, connected),
                  "Yerel demo kuyruğu işlendi.",
                )
              }
            />
          </View>
        </View>
        <T variant="caption">
          Kayıtlar cihazda saklanır. Demo eşitleme gerçek sunucuya veri
          göndermez.
        </T>
      </Card>
      {message ? <Message text={message} tone="blue" /> : null}
      {role === "admin" ? (
        <Button
          label="Yeni iş emri"
          icon={Plus}
          onPress={() => nav.navigate("OrderForm")}
        />
      ) : null}
      <SearchBox
        value={q}
        onChange={setQ}
        placeholder="İş emri no, makine, konu"
      />
      <Chips
        items={["Tümü", ...ORDER_STATUSES, "Bekleyen kayıtlar"]}
        value={filter}
        onChange={setFilter}
      />
      <T variant="caption">{rows.length} iş emri</T>
      <DataTable
        headers={[
          "İş emri / Konu",
          "Tür",
          "Makine",
          "Atanan",
          "Durum",
          "Yerel kayıt",
        ]}
        rows={rows.map((o) => ({
          key: o.id,
          onClick: () => nav.navigate("OrderDetail", { orderId: o.id }),
          cells: [
            <div className="table-primary">
              <strong>{o.title}</strong>
              <small>{o.id}</small>
            </div>,
            o.kind,
            serial(o.machineId),
            o.assigned,
            <Pill label={o.status} tone={toneFor(o.status)} />,
            <Pill
              label={state.queue.includes(o.id) ? "Bekliyor" : "Demo kaydı"}
              tone={state.queue.includes(o.id) ? "amber" : "green"}
            />,
          ],
        }))}
      />
    </Screen>
  );
}
export function DemoOrderForm({
  route,
  navigation,
}: {
  route: Params<"OrderForm">["route"];
  navigation: Pick<Params<"OrderForm">["navigation"], "goBack">;
}) {
  const { role, offline } = useOps();
  const [machineId, setMachineId] = useState(route.params?.machineId ?? "");
  const [title, setTitle] = useState(route.params?.title ?? "");
  const [kind, setKind] = useState<OrderKind>("Arıza");
  const { busy, message, run } = useAction();
  return (
    <FormScreen>
      <Header
        title="Yeni iş emri"
        onBack={navigation.goBack}
        action={<DemoPill />}
      />
      {route.params?.eventId ? (
        <Message text={"Kaynak olay: " + route.params.eventId} tone="blue" />
      ) : null}
      <Field
        label="İş emri başlığı"
        value={title}
        onChangeText={setTitle}
        maxLength={100}
      />
      <Choice
        label="İş türü"
        items={ORDER_KINDS}
        value={kind}
        onChange={setKind}
      />
      <MachineChoice
        value={machineId}
        onChange={setMachineId}
        locked={!!route.params?.eventId}
      />
      <Card>
        <View style={shared.row}>
          <IconTile icon={UserRound} />
          <View style={{ flex: 1 }}>
            <T variant="h3">Demo teknisyen</T>
            <T variant="caption">Atanan saha görevlisi</T>
          </View>
        </View>
      </Card>
      {offline ? (
        <Message
          text="İş emri cihazda kaydedilir ve demo kuyruğunda bekler."
          tone="amber"
        />
      ) : null}
      {message ? <Message text={message} /> : null}
      <Button
        label="İş emri oluştur"
        busy={busy}
        onPress={() =>
          void run(
            (s) =>
              createOrder(s, role, machineId, title, kind, {
                offline,
                eventId: route.params?.eventId,
              }),
            "İş emri oluşturuldu.",
            navigation.goBack,
          )
        }
      />
    </FormScreen>
  );
}
export function DemoOrderDetail({
  route,
  navigation,
}: {
  route: Params<"OrderDetail">["route"];
  navigation: Pick<Params<"OrderDetail">["navigation"], "goBack">;
}) {
  const { orders, role, offline, serial, machines, requests } = useOps();
  const nav = useRootNav();
  const o = orders.find((x) => x.id === route.params.orderId);
  const [status, setStatus] = useState<OrderStatus>(o?.status ?? "Atandı");
  const [hours, setHours] = useState(o?.hours == null ? "" : String(o.hours));
  const [notes, setNotes] = useState(o?.notes ?? "");
  const [legacyParts, setLegacyParts] = useState(o?.parts ?? "");
  const [checks, setChecks] = useState<string[]>(o?.checks ?? []);
  const [parts, setParts] = useState<{ code: string; qty: string }[]>(
    (o?.usedParts ?? []).map((p) => ({
      code: p.code,
      qty: String(p.quantity),
    })),
  );
  const [showParts, setShowParts] = useState(false);
  const { busy, message, run } = useAction();
  if (!o)
    return (
      <Screen>
        <Header title="İş emri" onBack={navigation.goBack} />
        <Empty text="İş emri bulunamadı." />
      </Screen>
    );
  const completed = o.status === "Tamamlandı";
  const checklist = orderChecks(o.kind);
  const machine = machines.find((m) => m.id === o.machineId);
  const linkedRequest = requests.find((r) => r.id === o.requestId);
  const statusOptions = ORDER_STATUSES.slice(ORDER_STATUSES.indexOf(o.status));
  return (
    <FormScreen>
      <Header
        title="Servis kaydı"
        subtitle={o.id + " · " + serial(o.machineId)}
        onBack={navigation.goBack}
        action={<DemoPill />}
      />
      <Card>
        <View style={shared.between}>
          <Pill label={o.status} tone={toneFor(o.status)} />
          <Pill
            label={o.sync === "local" ? "Yerel kuyruk" : "Demo kaydı"}
            tone={o.sync === "local" ? "amber" : "green"}
          />
        </View>
        <T variant="h2">{o.title}</T>
        <T variant="caption">
          {o.kind} · {o.assigned}
        </T>
        {machine ? (
          <View style={shared.row}>
            <MachineThumbnail model={machine.model} serial={machine.serial} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <T variant="h3">{machine.model}</T>
              <T variant="caption">
                {machine.serial} · {machine.site}
              </T>
              <T variant="caption">
                Son örnek sayaç: {num(machine.telemetry.operatingHours)} sa
              </T>
            </View>
          </View>
        ) : null}
        {o.requestId ? (
          <T variant="small" color={C.blue}>
            Garanti talebi: {o.requestId}
          </T>
        ) : null}
        {o.eventId ? (
          <T variant="small" color={C.blue}>
            Kaynak olay: {o.eventId}
          </T>
        ) : null}
        {linkedRequest && role === "admin" ? (
          <Button
            label="Garanti talebini görüntüle"
            kind="outline"
            onPress={() =>
              nav.navigate("RequestDetail", { requestId: linkedRequest.id })
            }
          />
        ) : null}
      </Card>
      {!completed ? (
        <Message
          text={
            offline
              ? "Bağlantı yok: kayıt cihazda saklanır ve demo eşitleme bekler."
              : "Kayıt yalnızca cihazdaki demo verilerini değiştirir."
          }
          tone={offline ? "amber" : "blue"}
        />
      ) : null}
      {!completed ? (
        <Choice
          label="Durum"
          items={statusOptions}
          value={status}
          onChange={setStatus}
        />
      ) : null}
      {o.sourceNote ? (
        <Card>
          <T variant="caption">Kaynak talep / olay açıklaması</T>
          <T>{o.sourceNote}</T>
        </Card>
      ) : null}
      <Section title="Sayaç ve servis notu" />
      {completed ? (
        <Card>
          <T variant="caption">Çalışma saati</T>
          <T variant="h3">{o.hours == null ? "—" : num(o.hours) + " sa"}</T>
          <View style={shared.hairline} />
          <T>{o.notes || "Not yok"}</T>
          {o.completedAt ? (
            <T variant="caption">Tamamlandı: {dateText(o.completedAt)}</T>
          ) : null}
        </Card>
      ) : (
        <>
          <Field
            label="Makine çalışma saati"
            value={hours}
            onChangeText={setHours}
            keyboardType="decimal-pad"
            placeholder="Saat sayacı"
          />
          <Field
            label="Servis / arıza notu"
            value={notes}
            onChangeText={setNotes}
            multiline
            maxLength={1500}
          />
        </>
      )}
      <Section title="Kayıt kontrol listesi" />
      <Card>
        <View style={shared.between}>
          <T variant="small">Tamamlanan kontroller</T>
          <T variant="h3">
            {checks.length}/{checklist.length}
          </T>
        </View>
        <Progress value={(checks.length / checklist.length) * 100} />
        {checklist.map((item) => (
          <Pressable
            key={item.id}
            accessibilityRole="checkbox"
            accessibilityState={{
              checked: checks.includes(item.id),
              disabled: completed,
            }}
            disabled={completed}
            onPress={() =>
              setChecks((old) =>
                old.includes(item.id)
                  ? old.filter((id) => id !== item.id)
                  : [...old, item.id],
              )
            }
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
              paddingVertical: 10,
              borderBottomWidth: 1,
              borderColor: C.line,
            }}
          >
            <View
              style={{
                width: 24,
                height: 24,
                borderRadius: 6,
                borderWidth: 1,
                borderColor: checks.includes(item.id) ? C.green : C.line,
                backgroundColor: checks.includes(item.id)
                  ? C.greenBg
                  : C.surface,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {checks.includes(item.id) ? (
                <CheckCircle2 size={17} color={C.green} />
              ) : null}
            </View>
            <T variant="small" style={{ flex: 1 }}>
              {item.label}
            </T>
          </Pressable>
        ))}
        <T variant="caption">
          Demo kayıt kontrolüdür; teknik güvenlik veya makine uygunluk onayı
          değildir.
        </T>
      </Card>
      <Section title="Kullanılan parçalar" />
      <Card>
        {parts.length ? (
          parts.map((item) => {
            const part = demoPart(item.code);
            return (
              <View
                key={item.code}
                style={{
                  gap: 6,
                  borderBottomWidth: 1,
                  borderColor: C.line,
                  paddingBottom: 10,
                }}
              >
                <View style={shared.row}>
                  <IconTile icon={Boxes} size={34} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <T variant="h3">{part?.name ?? item.code}</T>
                    <T variant="caption">{item.code}</T>
                  </View>
                  {completed ? (
                    <T variant="h3">{item.qty} adet</T>
                  ) : (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() =>
                        setParts((old) =>
                          old.filter((x) => x.code !== item.code),
                        )
                      }
                      style={{ padding: 8 }}
                    >
                      <T variant="small" color={C.red}>
                        Kaldır
                      </T>
                    </Pressable>
                  )}
                </View>
                {!completed ? (
                  <Field
                    label="Kullanılan adet"
                    value={item.qty}
                    keyboardType="number-pad"
                    maxLength={3}
                    onChangeText={(qty) =>
                      setParts((old) =>
                        old.map((x) =>
                          x.code === item.code ? { ...x, qty } : x,
                        ),
                      )
                    }
                  />
                ) : null}
              </View>
            );
          })
        ) : (
          <T variant="small" color={C.muted}>
            Parça eklenmedi.
          </T>
        )}
        {!completed ? (
          <Button
            label={showParts ? "Listeyi kapat" : "Örnek parça ekle"}
            icon={Plus}
            kind="outline"
            onPress={() => setShowParts((x) => !x)}
          />
        ) : null}
        {showParts && !completed
          ? DEMO_PARTS.filter((p) => !parts.some((x) => x.code === p.code)).map(
              (p) => (
                <Pressable
                  key={p.code}
                  accessibilityRole="button"
                  onPress={() => {
                    setParts((old) => [...old, { code: p.code, qty: "1" }]);
                    setShowParts(false);
                  }}
                  style={{
                    flexDirection: "row",
                    gap: 10,
                    alignItems: "center",
                    padding: 10,
                    borderWidth: 1,
                    borderColor: C.line,
                    borderRadius: 10,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <T variant="small">{p.name}</T>
                    <T variant="caption">{p.code}</T>
                  </View>
                  <Plus size={17} color={C.blue} />
                </Pressable>
              ),
            )
          : null}
        <T variant="caption">
          Örnek parça kodları; gerçek stok düşümü yapılmaz.
        </T>
      </Card>
      {completed ? (
        o.parts ? (
          <Card>
            <T variant="caption">Diğer / eski parça notu</T>
            <T>{o.parts}</T>
          </Card>
        ) : null
      ) : (
        <Field
          label="Ek parça notu (isteğe bağlı)"
          value={legacyParts}
          onChangeText={setLegacyParts}
          multiline
          maxLength={1000}
        />
      )}
      {message ? <Message text={message} /> : null}
      {!completed ? (
        <Button
          label={
            offline
              ? "Cihaza kaydet"
              : status === "Tamamlandı"
                ? "Servis kaydını tamamla"
                : "Kaydı kaydet"
          }
          busy={busy}
          onPress={() =>
            void run(
              (s) =>
                saveOrder(
                  s,
                  role,
                  {
                    id: o.id,
                    status,
                    notes,
                    parts: legacyParts,
                    hours:
                      hours.trim() === ""
                        ? null
                        : Number(hours.replace(",", ".")),
                    checks,
                    usedParts: parts.map((p) => ({
                      code: p.code,
                      quantity: Number(p.qty),
                    })),
                  },
                  offline,
                ),
              "Kayıt kaydedildi.",
              navigation.goBack,
            )
          }
        />
      ) : null}
    </FormScreen>
  );
}
export function DemoProfile({
  onExit,
  onBack,
}: {
  onExit: () => void;
  onBack?: () => void;
}) {
  const { role, changeRole, reset, storageError } = useOps();
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState("");
  return (
    <Screen>
      <Header
        title="Profil"
        subtitle="Yerel demo ortamı"
        onBack={onBack}
        action={<DemoPill />}
      />
      <Card>
        <View style={shared.row}>
          <IconTile icon={UserRound} size={48} />
          <View style={{ flex: 1 }}>
            <T variant="h3">{roleLabels[role]}</T>
            <T variant="caption">Örnek oturum · gerçek hesabınız değil</T>
          </View>
        </View>
      </Card>
      <Section title="Demo rolünü değiştir" />
      {roles.map((r) => (
        <Card key={r} onPress={() => changeRole(r)}>
          <View style={shared.row}>
            <IconTile icon={roleIcon[r]} />
            <View style={{ flex: 1 }}>
              <T variant="h3">{roleLabels[r]}</T>
              <T variant="caption">{roleDescription[r]}</T>
            </View>
            {role === r ? (
              <CheckCircle2 size={20} color={C.green} />
            ) : (
              <ChevronRight size={18} color={C.soft} />
            )}
          </View>
        </Card>
      ))}
      {storageError ? (
        <Message text="Yerel depolama hatası. Kayıtlar yeniden açılışta korunamayabilir." />
      ) : null}
      {msg ? <Message text={msg} tone="blue" /> : null}
      {confirm ? (
        <Card>
          <T>Örnek kayıtlar sıfırlanacaktır. Emin misiniz?</T>
          <Button
            label="Evet, demo verisini sıfırla"
            kind="danger"
            onPress={() => {
              void reset()
                .then(() => {
                  setMsg("Demo sıfırlandı.");
                  setConfirm(false);
                })
                .catch(() => setMsg("Depolama hatası."));
            }}
          />
          <Button
            label="Vazgeç"
            kind="outline"
            onPress={() => setConfirm(false)}
          />
        </Card>
      ) : (
        <Button
          label="Demo verisini sıfırla"
          kind="outline"
          onPress={() => setConfirm(true)}
        />
      )}
      <Button label="Gerçek girişe dön" icon={LogOut} onPress={onExit} />
    </Screen>
  );
}
