import {
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
import {
  Activity,
  ArrowRight,
  AlertTriangle,
  BatteryMedium,
  ChevronLeft,
  ChevronRight,
  Clock,
  Gauge,
  History,
  Pause,
  Play,
  RefreshCw,
  Search,
  Thermometer,
  Weight,
} from "lucide-react";
import { MachineThumbnail } from "../components/MachinePhoto";
import { useRouter } from "../navigation/router";
import { useLive } from "../store/LiveProvider";
import { useLiveQuery } from "../services/api/useLiveQuery";
import * as api from "../services/generated/gobbler";
import type { ForkliftDto } from "../services/generated/models";
import {
  finite,
  isTestSerial,
  visibleModelName,
} from "../domain/livePresentation";
import { directionLabel } from "../domain/machinePresentation";
import {
  OPERATION_HISTORY_SIZE,
  freshOperationFrame,
  liveOperationFrame,
  operationAlert,
  operationMotion,
  operationSamples,
  preferredOperationId,
  type OperationFrame,
} from "../domain/liveOperations";
import "./liveOperations.css";

const fmt = (v?: number, unit = "") =>
  finite(v)
    ? v.toLocaleString("tr-TR", { maximumFractionDigits: 1 }) + unit
    : "—";
const when = (ts?: number) =>
  finite(ts)
    ? new Date(ts).toLocaleString("tr-TR", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : "—";
const connectionLabel = (s?: string) =>
  s === "online"
    ? "Çevrimiçi"
    : s === "offline"
      ? "Çevrimdışı"
      : s === "no_device"
        ? "Cihaz yok"
        : "Bağlantı bilinmiyor";
const severityLabel = (s?: string) =>
  s === "critical" ? "Kritik" : s === "warning" ? "Uyarı" : "Bilgi";

export function OperationScene({
  frame,
  allow,
}: {
  frame?: OperationFrame;
  allow: boolean;
}) {
  const motion = operationMotion(frame, allow);
  const lift = frame?.lift;
  // This is an illustrative mast travel, not a calibrated or position-tracked model.
  const vertical = finite(lift) ? Math.min(70, Math.max(0, lift * 12)) : 0;
  const speed = frame?.speed;
  const duration =
    finite(speed) && speed > 0 ? Math.min(3.5, Math.max(0.45, 8 / speed)) : 2;
  const style = {
    "--ops-speed": duration + "s",
    "--ops-lift": vertical + "px",
  } as CSSProperties;
  return (
    <div className="ops-scene" data-motion={motion} style={style}>
      <div className="ops-scene-label">
        <span className={allow ? "ops-dot active" : "ops-dot"} />
        {!frame
          ? "Ölçüm yok"
          : !allow
            ? "Hareket duraklatıldı"
            : motion === "forward"
              ? "İleri hareket"
              : motion === "reverse"
                ? "Geri hareket"
                : "Hareket gösterilmiyor"}
      </div>
      <div className="ops-scene-speed">
        <strong>{fmt(speed)}</strong>
        <span>km/sa</span>
      </div>
      <div className="ops-building" aria-hidden="true" />
      <div className="ops-floor" aria-hidden="true" />
      <div className="ops-vehicle" aria-hidden="true">
        <div className="ops-forklift">
          <div className="ops-shadow" />
          <div className="ops-mast">
            <i />
            <i />
          </div>
          <div className="ops-carriage">
            <span />
            <i />
          </div>
          <div className="ops-cabin">
            <i />
            <i />
            <i />
          </div>
          <div className="ops-seat" />
          <div className="ops-steering" />
          <div className="ops-body">
            <b>G</b>
            <span />
          </div>
          <div className="ops-wheel ops-wheel-rear">
            <i />
          </div>
          <div className="ops-wheel ops-wheel-front">
            <i />
          </div>
        </div>
      </div>
      <div className="ops-scene-foot">
        Temsili hareket · GPS konumu değildir
      </div>
    </div>
  );
}

export function OperationMetrics({
  frame,
  machine,
  historical,
}: {
  frame?: OperationFrame;
  machine: ForkliftDto;
  historical: boolean;
}) {
  const metrics = [
    {
      key: "battery",
      label: "Akü",
      value: frame?.battery,
      unit: "%",
      Icon: BatteryMedium,
    },
    {
      key: "temperature",
      label: "Motor sıcaklığı",
      value: frame?.temperature,
      unit: " °C",
      Icon: Thermometer,
    },
    {
      key: "load",
      label: "Yük",
      value: frame?.load,
      unit: " kg",
      Icon: Weight,
    },
    {
      key: "speed",
      label: "Hız",
      value: frame?.speed,
      unit: " km/sa",
      Icon: Gauge,
    },
  ] as const;
  return (
    <div className="ops-metrics">
      {metrics.map((m) => {
        const alert = !historical && operationAlert(m.key, m.value, machine);
        return (
          <div
            className={"ops-metric" + (alert ? " ops-metric-alert" : "")}
            key={m.key}
          >
            <div>
              <span>{m.label}</span>
              <m.Icon size={18} aria-hidden="true" />
            </div>
            <strong>{fmt(m.value, m.unit)}</strong>
            {m.key === "battery" && finite(m.value) && (
              <div className="ops-battery-track" aria-hidden="true">
                <i style={{ width: m.value + "%" }} />
              </div>
            )}
            {alert && <small>Eşik dışı</small>}
          </div>
        );
      })}
    </div>
  );
}

function MachineOperation({ id }: { id: number }) {
  const { navigate } = useRouter();
  const detail = useLiveQuery("operations-machine-" + id, (signal) =>
    api.getGobblerForkliftGetByIdId(id, { signal }),
  );
  const machine = detail.data?.id === id ? detail.data : undefined;
  const history = useLiveQuery(
    "operations-history-" + id,
    (signal) =>
      api.getGobblerTelemetryGetList(
        {
          ForkliftId: id,
          "PageRequest.Page": 0,
          "PageRequest.PageSize": OPERATION_HISTORY_SIZE,
        },
        { signal },
      ),
    { enabled: !!machine },
  );
  const samples = useMemo(
    () => operationSamples(id, history.data?.items),
    [id, history.data],
  );
  const [now, setNow] = useState(Date.now);
  const [replay, setReplay] = useState<OperationFrame[] | null>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 5000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!replay || !playing || index >= replay.length - 1) return;
    const timer = window.setTimeout(() => {
      setIndex(index + 1);
      if (index + 1 >= replay.length - 1) setPlaying(false);
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [replay, playing, index]);

  if (!machine)
    return (
      <div className="ops-card ops-empty" role="status">
        {detail.error ??
          (detail.data
            ? "Makine kaydı doğrulanamadı."
            : detail.busy
              ? "Makine bilgileri yükleniyor…"
              : "Makine bilgisi bulunamadı.")}
        <button className="ops-btn" onClick={detail.refresh}>
          Yenile
        </button>
      </div>
    );
  const liveFrame = liveOperationFrame(machine, samples);
  const frame = replay ? replay[index] : liveFrame;
  const fresh = freshOperationFrame(
    liveFrame,
    Math.max(now, detail.receivedAt ?? 0, history.receivedAt ?? 0),
  );
  const allow = replay
    ? playing
    : machine.connectionStatus === "online" &&
      fresh &&
      !detail.error &&
      !history.error;
  const errors = [detail.error, history.error].filter(Boolean);
  const events = (machine.openEvents ?? [])
    .filter(
      (e) =>
        e.isOpen === true &&
        (e.forkliftId === undefined || e.forkliftId === id),
    )
    .sort(
      (a, b) =>
        Number(b.severity === "critical") - Number(a.severity === "critical") ||
        (Date.parse(b.startedAt ?? "") || 0) -
          (Date.parse(a.startedAt ?? "") || 0),
    );
  const startReplay = () => {
    if (!samples.length) return;
    setReplay([...samples]);
    setIndex(0);
    setPlaying(samples.length > 1);
  };
  const returnLive = () => {
    setPlaying(false);
    setReplay(null);
    setIndex(0);
  };
  return (
    <>
      <div className="ops-card ops-machine">
        <MachineThumbnail
          model={machine.modelName}
          serial={machine.serialNumber}
        />
        <div className="ops-identity">
          <h2>{visibleModelName(machine.modelName, machine.serialNumber)}</h2>
          <p>
            {machine.serialNumber ?? "Seri no yok"}
            {machine.customerName ? " · " + machine.customerName : ""}
          </p>
          {isTestSerial(machine.serialNumber) && (
            <span className="ops-test">Test makinesi · simülasyon verisi</span>
          )}
        </div>
        <div className="ops-machine-actions">
          <span className="ops-connection">
            <span
              className={
                "ops-dot" +
                (machine.connectionStatus === "online" ? " active" : "")
              }
            />
            {connectionLabel(machine.connectionStatus)}
          </span>
          <button
            className="ops-btn"
            onClick={() => navigate("LiveMachine", { id })}
          >
            Makine detayı <ArrowRight size={16} />
          </button>
        </div>
      </div>
      {!!errors.length && (
        <p className="ops-notice" role="status">
          Veri yenilenemedi. Son alınan kayıtlar gösteriliyor.{" "}
          {errors.join(" · ")}
        </p>
      )}
      {!replay &&
        liveFrame &&
        (!fresh || machine.connectionStatus !== "online") && (
          <p className="ops-notice">
            Son ölçüm gösteriliyor; güncel hareket doğrulanamıyor.
          </p>
        )}
      <div className="ops-grid">
        <div className="ops-card ops-visual">
          <div className="ops-card-heading">
            <h2>Makine görünümü</h2>
            <span className={"ops-mode" + (replay ? " is-history" : "")}>
              {replay ? "Geçmiş" : allow ? "Canlı ölçüm" : "Son ölçüm"}
            </span>
          </div>
          <OperationScene frame={frame} allow={allow} />
          <div className="ops-reading-time">
            <Clock size={15} />
            <span>
              {replay ? "Kayıt zamanı" : "Son ölçüm"}: {when(frame?.timestamp)}
            </span>
          </div>
          <div className="ops-mini">
            <div>
              <span>Yön</span>
              <strong>{directionLabel(frame?.direction)}</strong>
            </div>
            <div>
              <span>Mast yüksekliği</span>
              <strong>{fmt(frame?.lift, " m")}</strong>
            </div>
            <div>
              <span>Direksiyon açısı</span>
              <strong>{fmt(frame?.steering, "°")}</strong>
            </div>
            <div>
              <span>Çalışma saati</span>
              <strong>{fmt(frame?.hours, " sa")}</strong>
            </div>
          </div>
        </div>
        <div className="ops-side">
          <div className="ops-card">
            <div className="ops-card-heading">
              <h2>{replay ? "Kayıttaki ölçümler" : "Ölçümler"}</h2>
              <Activity size={18} />
            </div>
            <OperationMetrics
              frame={frame}
              machine={machine}
              historical={!!replay}
            />
            {frame?.fault && (
              <p className="ops-fault">
                Arıza kodu: <strong>{frame.fault}</strong>
              </p>
            )}
          </div>
          <div className="ops-card">
            <div className="ops-card-heading">
              <h2>Güncel açık olaylar</h2>
              <span className="ops-count">
                {finite(machine.openEventCount)
                  ? machine.openEventCount
                  : machine.openEvents
                    ? events.length
                    : "—"}
              </span>
            </div>
            {events.length ? (
              <div className="ops-events">
                {events.slice(0, 3).map((e, i) => (
                  <div className="ops-event" key={e.id ?? i}>
                    <AlertTriangle
                      size={19}
                      className={
                        e.severity === "critical"
                          ? "ops-critical"
                          : "ops-warning"
                      }
                    />
                    <div>
                      <strong>{e.eventLabel || e.eventType || "Olay"}</strong>
                      <span>
                        {severityLabel(e.severity)}
                        {e.isAcknowledged === true
                          ? " · Görüldü"
                          : e.isAcknowledged === false
                            ? " · Görülmedi"
                            : ""}
                      </span>
                    </div>
                    {finite(e.id) && (
                      <button
                        className="ops-icon-btn"
                        aria-label={(e.eventLabel || "Olay") + " detayını aç"}
                        onClick={() => navigate("LiveEvent", { id: e.id })}
                      >
                        <ChevronRight size={20} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="ops-quiet">
                {machine.openEventCount === 0 ||
                (machine.openEvents && !machine.openEventCount)
                  ? "Açık olay yok."
                  : "Açık olay ayrıntısı mevcut değil."}
              </p>
            )}
            {((machine.openEventCount ?? events.length) > 3 ||
              (machine.openEventCount ?? 0) > events.length) && (
              <button
                className="ops-btn ops-link"
                onClick={() => navigate("LiveMachine", { id })}
              >
                Tüm olayları makinede gör <ArrowRight size={15} />
              </button>
            )}
          </div>
        </div>
      </div>
      <section className="ops-card ops-history">
        <div className="ops-card-heading">
          <h2>
            <History size={19} /> Kısa geçmiş
          </h2>
          {replay ? (
            <button className="ops-btn ops-primary" onClick={returnLive}>
              Canlıya dön
            </button>
          ) : (
            <button
              className="ops-btn"
              onClick={startReplay}
              disabled={!samples.length}
            >
              <Play size={16} /> Geçmişi oynat
            </button>
          )}
        </div>
        {replay ? (
          <div className="ops-replay">
            <button
              className="ops-icon-btn ops-replay-play"
              aria-label={playing ? "Duraklat" : "Oynat"}
              onClick={() => {
                if (playing) setPlaying(false);
                else {
                  if (index >= replay.length - 1) setIndex(0);
                  setPlaying(replay.length > 1);
                }
              }}
              disabled={replay.length < 2}
            >
              {playing ? <Pause size={22} /> : <Play size={22} />}
            </button>
            <div>
              <label htmlFor="ops-history-slider">
                Kayıt {index + 1} / {replay.length} · Hızlandırılmış
              </label>
              <input
                id="ops-history-slider"
                type="range"
                min={0}
                max={replay.length - 1}
                value={index}
                disabled={replay.length < 2}
                onChange={(e) => {
                  setPlaying(false);
                  setIndex(Number(e.target.value));
                }}
              />
            </div>
            <span>{when(frame?.timestamp)}</span>
          </div>
        ) : (
          <p className="ops-quiet">
            {history.busy && !history.data
              ? "Telemetri kayıtları yükleniyor…"
              : samples.length
                ? samples.length +
                  " son telemetri kaydı · " +
                  when(samples[0].timestamp) +
                  " – " +
                  when(samples.at(-1)?.timestamp)
                : "Oynatılabilir telemetri kaydı yok."}
          </p>
        )}
      </section>
      <div className="ops-refresh">
        <button
          className="ops-btn"
          disabled={detail.busy || history.busy}
          onClick={() => {
            detail.refresh();
            history.refresh();
          }}
        >
          <RefreshCw size={16} /> Ölçümleri yenile
        </button>
        <span>Son sorgu: {when(detail.receivedAt)}</span>
      </div>
    </>
  );
}

export function LiveOperations() {
  const { session } = useLive();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<number>();
  const list = useLiveQuery(
    "operations-fleet-" + JSON.stringify([page, filter]),
    (signal) =>
      api.getGobblerForkliftGetList(
        {
          ...(filter ? { SearchKey: filter } : {}),
          "PageRequest.Page": page,
          "PageRequest.PageSize": 30,
        },
        { signal },
      ),
    { enabled: !!session, live: false },
  );
  const items = (list.data?.items ?? []).filter(
    (m) => finite(m.id) && m.id > 0,
  );
  const id = preferredOperationId(items, selected);
  useEffect(() => {
    if (id !== undefined) setSelected(id);
  }, [id]);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setFilter(search.trim());
    setPage(0);
    setSelected(undefined);
    if (filter === search.trim() && page === 0) list.refresh();
  };
  return (
    <div className="ops-page">
      <header className="ops-header">
        <div>
          <h1>Canlı operasyon</h1>
          <p>
            Makineyi, ölçümlerini ve açık olaylarını tek ekrandan takip edin.
          </p>
        </div>
      </header>
      <section className="ops-card ops-toolbar" aria-label="Makine seçimi">
        <div className="ops-select">
          <label htmlFor="ops-machine-select">İzlenen makine</label>
          <select
            id="ops-machine-select"
            disabled={!items.length}
            value={id ?? ""}
            onChange={(e) => setSelected(Number(e.target.value))}
          >
            {!items.length && (
              <option value="">
                {list.busy ? "Makineler yükleniyor…" : "Makine bulunamadı"}
              </option>
            )}
            {items.map((m) => (
              <option key={m.id} value={m.id}>
                {visibleModelName(m.modelName, m.serialNumber)} ·{" "}
                {m.serialNumber ?? m.id}
              </option>
            ))}
          </select>
        </div>
        <form className="ops-search" onSubmit={submit}>
          <label htmlFor="ops-search">Makine ara</label>
          <div>
            <input
              id="ops-search"
              placeholder="Seri no veya model"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button className="ops-icon-btn" type="submit" aria-label="Ara">
              <Search size={20} />
            </button>
          </div>
        </form>
        <button
          className="ops-icon-btn ops-list-refresh"
          aria-label="Makine listesini yenile"
          onClick={list.refresh}
          disabled={list.busy}
        >
          <RefreshCw size={19} />
        </button>
        {(page > 0 || list.data?.hasNext || (list.data?.pages ?? 0) > 1) && (
          <div className="ops-pagination">
            <button
              className="ops-icon-btn"
              disabled={page === 0 || list.busy}
              aria-label="Önceki sayfa"
              onClick={() => {
                setPage((p) => p - 1);
                setSelected(undefined);
              }}
            >
              <ChevronLeft size={20} />
            </button>
            <span>
              Sayfa {page + 1}
              {list.data?.pages ? " / " + list.data.pages : ""}
            </span>
            <button
              className="ops-icon-btn"
              disabled={
                list.busy ||
                !(list.data?.hasNext ?? page + 1 < (list.data?.pages ?? 0))
              }
              aria-label="Sonraki sayfa"
              onClick={() => {
                setPage((p) => p + 1);
                setSelected(undefined);
              }}
            >
              <ChevronRight size={20} />
            </button>
          </div>
        )}
      </section>
      {list.error && (
        <p className="ops-notice" role="status">
          {list.error}
        </p>
      )}
      {id !== undefined ? (
        <MachineOperation key={id} id={id} />
      ) : (
        <div className="ops-card ops-empty" role="status">
          {list.busy
            ? "Makine listesi yükleniyor…"
            : "İzlenebilecek makine bulunamadı. Aramayı değiştirin veya listeyi yenileyin."}
        </div>
      )}
    </div>
  );
}
