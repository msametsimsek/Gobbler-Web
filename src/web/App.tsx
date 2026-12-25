import { useState, type FormEvent, type ReactNode } from "react";
import {
  ArrowRight,
  Activity,
  ChartNoAxesCombined,
  ChevronDown,
  CircleUserRound,
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  Factory,
  Forklift,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Radio,
  Settings,
  ShieldCheck,
  Users,
  Wrench,
  X,
  AlertTriangle,
  ClipboardList,
} from "lucide-react";
import { LiveProvider, useLive, errorText } from "../store/LiveProvider";
import {
  DemoProvider,
  useDemo,
  EmbeddedDemoScope,
} from "../store/DemoProvider";
import { Router, useRouter } from "../navigation/router";
import { roleLabels } from "../domain/model";
import * as Live from "../screens/LiveScreens";
import * as Demo from "../screens/DemoScreens";
import { LiveReports } from "../screens/LiveReports";
import { LiveOperations } from "../screens/LiveOperations";
import { ActivityIndicator } from "./layout";
import { Message } from "../components/ui";
import { LoginShowcase } from "./LoginShowcase";
import "./login.css";
import icon from "../../assets/icon.png";
type Entry = {
  label: string;
  name: string;
  icon: typeof LayoutDashboard;
  params?: unknown;
  group: string;
  demo?: boolean;
};
function Brand() {
  return (
    <div className="brand">
      <img src={icon} alt="" />
      <div>
        <strong>GÖBBLER</strong>
        <span>Servis yönetimi</span>
      </div>
    </div>
  );
}
export function Login({ onDemo }: { onDemo: () => void }) {
  const { login } = useLive();
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [show, setShow] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await login(email, password);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="auth-layout">
      <LoginShowcase brand={<Brand />} />
      <section className="auth-side" aria-labelledby="auth-heading">
        <div className="auth-form">
          <header className="auth-intro">
            <h1 id="auth-heading">Hoş geldiniz</h1>
            <p>Göbbler Servis hesabınıza giriş yapın.</p>
          </header>
          <form onSubmit={submit} aria-busy={busy}>
            <div className="auth-field">
              <label htmlFor="auth-email">E-posta adresi</label>
              <span className="auth-input">
                <Mail size={19} aria-hidden="true" />
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  inputMode="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ornek@isletmeniz.com"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  disabled={busy}
                />
              </span>
            </div>
            <div className="auth-field">
              <label htmlFor="auth-password">Şifre</label>
              <span className="auth-input">
                <LockKeyhole size={19} aria-hidden="true" />
                <input
                  id="auth-password"
                  name="password"
                  type={show ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Şifreniz"
                  autoComplete="current-password"
                  required
                  disabled={busy}
                />
                <button
                  type="button"
                  className="auth-password-toggle"
                  onClick={() => setShow(!show)}
                  aria-label={show ? "Şifreyi gizle" : "Şifreyi göster"}
                  aria-pressed={show}
                  disabled={busy}
                >
                  {show ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </span>
            </div>
            {error && <Message text={error} tone="red" />}
            <button type="submit" className="auth-submit" disabled={busy}>
              {busy ? (
                <span className="auth-spinner" aria-hidden="true" />
              ) : null}
              <span>{busy ? "Giriş yapılıyor…" : "Giriş yap"}</span>
              {!busy && <ArrowRight size={20} aria-hidden="true" />}
            </button>
          </form>
          <button
            className="auth-demo"
            type="button"
            onClick={onDemo}
            disabled={busy}
          >
            <span className="auth-demo-icon">
              <ShieldCheck size={22} aria-hidden="true" />
            </span>
            <span className="auth-demo-copy">
              <strong>Demoyu aç</strong>
              <span>Örnek verilerle uygulamayı inceleyin.</span>
            </span>
            <ArrowRight size={19} aria-hidden="true" />
          </button>
          <p className="auth-footer">
            Yetkili personel girişi · Megriva altyapısı
          </p>
        </div>
      </section>
    </main>
  );
}
const liveEntries: Entry[] = [
  {
    name: "LiveDashboard",
    label: "Genel bakış",
    icon: LayoutDashboard,
    group: "OPERASYON",
  },
  {
    name: "LiveFleet",
    label: "Makine filosu",
    icon: Forklift,
    group: "OPERASYON",
  },
  {
    name: "LiveOperations",
    label: "Canlı operasyon",
    icon: Activity,
    group: "OPERASYON",
  },
  {
    name: "LiveEvents",
    label: "Olaylar",
    icon: AlertTriangle,
    group: "OPERASYON",
  },
  {
    name: "LiveMaintenance",
    label: "Bakım kayıtları",
    icon: Wrench,
    group: "OPERASYON",
  },
  {
    name: "LiveReports",
    label: "Raporlar ve analiz",
    icon: ChartNoAxesCombined,
    group: "OPERASYON",
  },
  {
    name: "LiveDealer",
    label: "Bayi talepleri",
    icon: Package,
    group: "SATIŞ SONRASI",
    demo: true,
  },
  {
    name: "LiveWorkOrders",
    label: "Saha iş emirleri",
    icon: ClipboardList,
    group: "SATIŞ SONRASI",
    demo: true,
  },
  {
    name: "LiveCatalog",
    params: { kind: "customer" },
    label: "Müşteriler",
    icon: Users,
    group: "YÖNETİM",
  },
  {
    name: "LiveCatalog",
    params: { kind: "model" },
    label: "Makine modelleri",
    icon: Factory,
    group: "YÖNETİM",
  },
  {
    name: "LiveCatalog",
    params: { kind: "device" },
    label: "Cihazlar",
    icon: Radio,
    group: "YÖNETİM",
  },
  {
    name: "LiveCatalog",
    params: { kind: "user" },
    label: "Kullanıcılar",
    icon: CircleUserRound,
    group: "YÖNETİM",
  },
];
const demoEntries: Entry[] = [
  {
    name: "Dashboard",
    label: "Genel bakış",
    icon: LayoutDashboard,
    group: "OPERASYON",
  },
  { name: "Fleet", label: "Makine filosu", icon: Forklift, group: "OPERASYON" },
  { name: "Events", label: "Olaylar", icon: AlertTriangle, group: "OPERASYON" },
  {
    name: "Dealer",
    label: "Bayi talepleri",
    icon: Package,
    group: "SATIŞ SONRASI",
  },
  {
    name: "Service",
    label: "Saha iş emirleri",
    icon: ClipboardList,
    group: "SATIŞ SONRASI",
  },
];
const commonDemoRoutes = [
  "RequestForm",
  "RequestDetail",
  "OrderForm",
  "OrderDetail",
];
export function Shell({
  mode,
  onDemo,
  onExit,
}: {
  mode: "live" | "demo";
  onDemo: () => void;
  onExit: () => void;
}) {
  const { session, hub, logout } = useLive();
  const demo = useDemo();
  const { route, navigate, goBack } = useRouter();
  const [menu, setMenu] = useState(false),
    [busy, setBusy] = useState(false);
  const isLive = mode === "live",
    role = isLive ? session?.user.role : demo.role;
  const entries = (isLive ? liveEntries : demoEntries).filter((e) => {
    if (isLive) {
      if (role === "customer" && (e.demo || e.group === "YÖNETİM"))
        return false;
      if (
        e.params &&
        "kind" in (e.params as object) &&
        (e.params as { kind: string }).kind === "user" &&
        role !== "admin"
      )
        return false;
      return !!session;
    }
    return (
      role === "admin" ||
      (role === "customer" &&
        ["Dashboard", "Fleet", "Events"].includes(e.name)) ||
      (role === "technician" &&
        ["Fleet", "Events", "Service"].includes(e.name)) ||
      (role === "dealer" && e.name === "Dealer")
    );
  });
  const kind = (route.params as { kind?: string } | undefined)?.kind;
  const active = (e: Entry) =>
    (e.name === route.name &&
      (e.name !== "LiveCatalog" ||
        (e.params as { kind: string }).kind === kind)) ||
    (e.name === (isLive ? "LiveFleet" : "Fleet") &&
      ["LiveMachine", "MachineDetail"].includes(route.name)) ||
    (e.name === (isLive ? "LiveEvents" : "Events") &&
      ["LiveEvent", "EventDetail"].includes(route.name)) ||
    (e.name === "LiveMaintenance" &&
      ["LiveMaintenanceDetail", "LiveMaintenanceForm"].includes(route.name)) ||
    (e.name === (isLive ? "LiveDealer" : "Dealer") &&
      ["RequestDetail", "RequestForm"].includes(route.name)) ||
    (e.name === (isLive ? "LiveWorkOrders" : "Service") &&
      ["OrderDetail", "OrderForm"].includes(route.name));
  const selected = entries.find(active);
  function open(e: Entry) {
    navigate(e.name, e.params);
    setMenu(false);
  }
  const user = isLive
    ? [session?.user.firstName, session?.user.lastName]
        .filter(Boolean)
        .join(" ") ||
      session?.user.email ||
      "Kullanıcı"
    : roleLabels[demo.role ?? "admin"];
  const exit = async () => {
    if (isLive) {
      setBusy(true);
      try {
        await logout();
      } finally {
        setBusy(false);
      }
    } else onExit();
  };
  // All route parameters originate from typed feature interactions and the in-memory router.
  const props = {
    route: { params: route.params },
    navigation: { navigate, goBack },
  };
  let body: ReactNode;
  if (isLive) {
    if (
      (role === "customer" &&
        [
          "LiveCatalog",
          "LiveCatalogForm",
          "LiveDealer",
          "LiveWorkOrders",
          ...commonDemoRoutes,
          "LiveMaintenanceForm",
        ].includes(route.name)) ||
      (role !== "admin" && kind === "user")
    )
      body = <Message text="Bu sayfa için yetkiniz bulunmuyor." tone="red" />;
    else
      switch (route.name) {
        case "LiveDashboard":
          body = <Live.LiveDashboard />;
          break;
        case "LiveFleet":
          body = (
            <Live.LiveFleet
              {...(props as Parameters<typeof Live.LiveFleet>[0])}
            />
          );
          break;
        case "LiveOperations":
          body = <LiveOperations />;
          break;
        case "LiveEvents":
          body = (
            <Live.LiveEvents
              {...(props as Parameters<typeof Live.LiveEvents>[0])}
            />
          );
          break;
        case "LiveMachine":
          body = (
            <Live.LiveMachine
              {...(props as Parameters<typeof Live.LiveMachine>[0])}
            />
          );
          break;
        case "LiveEvent":
          body = (
            <Live.LiveEvent
              {...(props as Parameters<typeof Live.LiveEvent>[0])}
            />
          );
          break;
        case "LiveMaintenance":
          body = <Live.LiveMaintenance />;
          break;
        case "LiveMaintenanceDetail":
          body = (
            <Live.LiveMaintenanceDetail
              {...(props as Parameters<typeof Live.LiveMaintenanceDetail>[0])}
            />
          );
          break;
        case "LiveMaintenanceForm":
          body = (
            <Live.LiveMaintenanceForm
              {...(props as Parameters<typeof Live.LiveMaintenanceForm>[0])}
            />
          );
          break;
        case "LiveReports":
          body = (
            <LiveReports {...(props as Parameters<typeof LiveReports>[0])} />
          );
          break;
        case "LiveCatalog":
          body = (
            <Live.LiveCatalog
              {...(props as Parameters<typeof Live.LiveCatalog>[0])}
            />
          );
          break;
        case "LiveCatalogForm":
          body = (
            <Live.LiveCatalogForm
              {...(props as Parameters<typeof Live.LiveCatalogForm>[0])}
            />
          );
          break;
        case "LivePassword":
          body = (
            <Live.LivePassword
              {...(props as Parameters<typeof Live.LivePassword>[0])}
            />
          );
          break;
        case "LiveMore":
        case "ProfileDetail":
          body = <Live.LiveMore onDemo={onDemo} />;
          break;
        case "LiveDealer":
          body = (
            <EmbeddedDemoScope>
              <Demo.DemoDealer />
            </EmbeddedDemoScope>
          );
          break;
        case "LiveWorkOrders":
          body = (
            <EmbeddedDemoScope>
              <Demo.DemoService />
            </EmbeddedDemoScope>
          );
          break;
        default:
          body = (
            <EmbeddedDemoScope>
              {demoPage(route.name, props, onExit)}
            </EmbeddedDemoScope>
          );
      }
  } else body = demoPage(route.name, props, onExit);
  return (
    <div className="app-shell">
      {menu && (
        <button
          className="nav-overlay"
          onClick={() => setMenu(false)}
          aria-label="Menüyü kapat"
        />
      )}
      <aside className={"sidebar" + (menu ? " open" : "")}>
        <Brand />
        <div className="workspace-label">
          <span className={isLive ? "live-dot" : "demo-dot"} />
          {isLive ? "Canlı ortam" : "Sunum ortamı"}
        </div>
        <nav aria-label="Ana menü">
          {[...new Set(entries.map((e) => e.group))].map((group) => (
            <div className="nav-group" key={group}>
              <h2>{group}</h2>
              {entries
                .filter((e) => e.group === group)
                .map((e) => (
                  <button
                    key={e.label}
                    type="button"
                    className={"nav-link" + (active(e) ? " active" : "")}
                    aria-current={active(e) ? "page" : undefined}
                    onClick={() => open(e)}
                  >
                    <e.icon size={19} strokeWidth={1.8} />
                    <span>{e.label}</span>
                    {e.demo && <small>DEMO</small>}
                  </button>
                ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-footer">
          <button
            className="nav-link"
            onClick={() => {
              navigate(isLive ? "LiveMore" : "ProfileDetail");
              setMenu(false);
            }}
          >
            <Settings size={18} />
            <span>Hesap ve ayarlar</span>
          </button>
          <button
            className="nav-link"
            onClick={() => void exit()}
            disabled={busy}
          >
            <LogOut size={18} />
            <span>{isLive ? "Çıkış yap" : "Demodan çık"}</span>
          </button>
          <span className="powered">MEGRIVA</span>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="bare-button menu-toggle"
              onClick={() => setMenu(!menu)}
              aria-label="Menüyü aç"
            >
              <Menu size={23} />
            </button>
            <span className="breadcrumb">
              Göbbler <span>/</span> {selected?.label ?? "Hesap ve ayrıntılar"}
            </span>
          </div>
          <div className="topbar-right">
            <span
              className={
                "session-indicator " +
                (isLive ? (hub === "connected" ? "online" : "pending") : "demo")
              }
            >
              <span />
              {isLive
                ? hub === "connected"
                  ? "Canlı kanal bağlı"
                  : hub === "connecting"
                    ? "Bağlanıyor"
                    : "Servis · otomatik yenileme"
                : "Demo ortamı"}
            </span>
            <button
              className="topbar-user"
              onClick={() => navigate(isLive ? "LiveMore" : "ProfileDetail")}
              aria-label="Hesap ve ayarlar"
            >
              <span className="avatar">
                {user.slice(0, 1).toLocaleUpperCase("tr-TR")}
              </span>
              <span className="user-copy">
                <strong>{user}</strong>
                <small>
                  {isLive
                    ? role === "admin"
                      ? "Sistem yöneticisi"
                      : role === "staff"
                        ? "Personel"
                        : "Müşteri"
                    : "Demo kullanıcı"}
                </small>
              </span>
              <ChevronDown size={16} />
            </button>
          </div>
        </header>
        <main className="main-content" key={route.key}>
          {body}
        </main>
        <footer className="workspace-footer">
          Göbbler Servis <span>Megriva teknolojisiyle</span>
        </footer>
      </div>
    </div>
  );
}
function demoPage(
  name: string,
  props: {
    route: { params: unknown };
    navigation: {
      navigate: (n: string, p?: unknown) => void;
      goBack: () => void;
    };
  },
  exit: () => void,
) {
  switch (name) {
    case "Dashboard":
      return <Demo.DemoDashboard />;
    case "Fleet":
      return <Demo.DemoFleet />;
    case "Events":
      return <Demo.DemoEvents />;
    case "Dealer":
      return <Demo.DemoDealer />;
    case "Service":
      return <Demo.DemoService />;
    case "MachineDetail":
      return (
        <Demo.DemoMachineDetail
          {...(props as Parameters<typeof Demo.DemoMachineDetail>[0])}
        />
      );
    case "EventDetail":
      return (
        <Demo.DemoEventDetail
          {...(props as Parameters<typeof Demo.DemoEventDetail>[0])}
        />
      );
    case "RequestForm":
      return (
        <Demo.DemoRequestForm
          {...(props as Parameters<typeof Demo.DemoRequestForm>[0])}
        />
      );
    case "RequestDetail":
      return (
        <Demo.DemoRequestDetail
          {...(props as Parameters<typeof Demo.DemoRequestDetail>[0])}
        />
      );
    case "OrderForm":
      return (
        <Demo.DemoOrderForm
          {...(props as Parameters<typeof Demo.DemoOrderForm>[0])}
        />
      );
    case "OrderDetail":
      return (
        <Demo.DemoOrderDetail
          {...(props as Parameters<typeof Demo.DemoOrderDetail>[0])}
        />
      );
    case "ProfileDetail":
    case "Profile":
      return (
        <Demo.DemoProfile onExit={exit} onBack={props.navigation.goBack} />
      );
    default:
      return <Message text="Ekran bulunamadı." tone="red" />;
  }
}
function Root() {
  const live = useLive(),
    demo = useDemo();
  const [mode, setMode] = useState<"live" | "choose" | "demo">("live");
  if (live.loading || demo.loading)
    return (
      <div className="loading-screen">
        <Brand />
        <ActivityIndicator />
      </div>
    );
  if (mode === "choose")
    return (
      <div className="choose-layout">
        <Demo.DemoEntry
          onBack={() => setMode("live")}
          onEnter={() => setMode("demo")}
        />
      </div>
    );
  if (mode === "demo" && demo.role)
    return (
      <Router
        key={"demo-" + demo.role}
        initial={
          demo.role === "dealer"
            ? "Dealer"
            : demo.role === "technician"
              ? "Service"
              : "Dashboard"
        }
      >
        <Shell
          mode="demo"
          onDemo={() => setMode("choose")}
          onExit={() => setMode("live")}
        />
      </Router>
    );
  if (!live.session) return <Login onDemo={() => setMode("choose")} />;
  return (
    <Router key={"live-" + live.session.user.id} initial="LiveDashboard">
      <Shell
        mode="live"
        onDemo={() => setMode("choose")}
        onExit={() => setMode("live")}
      />
    </Router>
  );
}
export default function App() {
  return (
    <LiveProvider>
      <DemoProvider>
        <Root />
      </DemoProvider>
    </LiveProvider>
  );
}
