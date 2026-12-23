import {
  createContext,
  useContext,
  type ReactNode,
  type ComponentType,
} from "react";
import {
  ArrowLeft,
  ChevronRight,
  RefreshCw,
  Search,
  X,
  Inbox,
  AlertCircle,
  Info,
  Check,
} from "lucide-react";
import { C, tones, type Tone } from "../theme";
import { css, View, type Style, type LayoutStyle } from "../web/layout";
type IconProps = {
  size?: number | string;
  color?: string;
  strokeWidth?: number | string;
  className?: string;
};
export type Glyph = ComponentType<IconProps>;
export const RefreshContext = createContext<{
  refresh?: () => void;
  refreshing?: boolean;
}>({});
export function T({
  children,
  variant = "body",
  color,
  style,
  lines,
}: {
  children: ReactNode;
  variant?:
    | "title"
    | "h1"
    | "h2"
    | "h3"
    | "body"
    | "small"
    | "caption"
    | "value";
  color?: string;
  style?: Style;
  lines?: number;
}) {
  return (
    <span
      className={"typography text-" + variant}
      style={{
        ...css(style),
        color: color ?? css(style).color,
        ...(lines
          ? {
              display: "-webkit-box",
              WebkitLineClamp: lines,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }
          : {}),
      }}
    >
      {children}
    </span>
  );
}
export function Screen({
  children,
  onRefresh,
  refreshing = false,
}: {
  children: ReactNode;
  scroll?: boolean;
  onRefresh?: () => void;
  refreshing?: boolean;
}) {
  return (
    <RefreshContext.Provider value={{ refresh: onRefresh, refreshing }}>
      <section className="page-content">{children}</section>
    </RefreshContext.Provider>
  );
}
export function Header({
  title,
  subtitle,
  action,
  onBack,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  onBack?: () => void;
}) {
  const { refresh, refreshing } = useContext(RefreshContext);
  return (
    <header className="page-heading">
      <div className="heading-left">
        {onBack && (
          <button
            className="btn btn-outline icon-button"
            aria-label="Geri"
            onClick={onBack}
          >
            <ArrowLeft size={19} />
          </button>
        )}
        <div>
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
      </div>
      <div className="heading-actions">
        {refresh && (
          <Button
            label="Yenile"
            kind="outline"
            icon={RefreshCw}
            busy={refreshing}
            onPress={refresh}
          />
        )}
        {action}
      </div>
    </header>
  );
}
export function Card({
  children,
  style,
  onPress,
  label,
  stretch = false,
  selected,
}: {
  children: ReactNode;
  style?: Style;
  onPress?: () => void;
  label?: string;
  stretch?: boolean;
  selected?: boolean;
}) {
  return onPress ? (
    <button
      type="button"
      className={"panel panel-click" + (selected ? " selected" : "")}
      style={{ ...css(style), ...(stretch ? { flex: 1 } : {}) }}
      onClick={onPress}
      aria-label={label}
      aria-pressed={selected}
    >
      {children}
    </button>
  ) : (
    <section
      className="panel"
      style={{ ...css(style), ...(stretch ? { flex: 1 } : {}) }}
    >
      {children}
    </section>
  );
}
export function Section({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="section-heading">
      <h2>{title}</h2>
      {action && onAction && (
        <button type="button" className="text-button" onClick={onAction}>
          {action}
          <ChevronRight size={16} />
        </button>
      )}
    </div>
  );
}
export function Pill({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: Tone;
}) {
  return (
    <span className={"pill pill-" + tone}>
      <span className="pill-dot" aria-hidden="true" />
      <span className="pill-label">{label}</span>
    </span>
  );
}
export function IconTile({
  icon: Icon,
  tone = "blue",
  size = 38,
}: {
  icon: Glyph;
  tone?: Tone;
  size?: number;
}) {
  return (
    <span
      className={"icon-tile tile-" + tone}
      style={{ width: size, height: size }}
    >
      <Icon size={Math.round(size * 0.52)} strokeWidth={1.8} />
    </span>
  );
}
export function Button({
  label,
  onPress,
  icon: Icon,
  kind = "primary",
  disabled = false,
  busy = false,
  style,
}: {
  label: string;
  onPress: () => void;
  icon?: Glyph;
  kind?: "primary" | "outline" | "danger";
  disabled?: boolean;
  busy?: boolean;
  style?: Style;
}) {
  return (
    <button
      className={"btn btn-" + kind}
      type="button"
      onClick={onPress}
      disabled={disabled || busy}
      aria-busy={busy}
      style={css(style)}
    >
      {busy ? (
        <span className="spinner small" />
      ) : Icon ? (
        <Icon size={17} />
      ) : null}
      <span>{label}</span>
    </button>
  );
}
export function Stat({
  label,
  value,
  detail,
  icon,
  tone = "blue",
  onPress,
  valueColor,
}: {
  label: string;
  value: string;
  detail: string;
  icon: Glyph;
  tone?: Tone;
  onPress?: () => void;
  valueColor?: string;
}) {
  return (
    <Card onPress={onPress} label={label} stretch style={{ minHeight: 132 }}>
      <div className="metric-top">
        <span>{label}</span>
        <IconTile icon={icon} tone={tone} size={38} />
      </div>
      <strong
        className="metric-number"
        style={{
          color:
            valueColor ??
            (tone === "red" && Number(value) > 0 ? C.red : undefined),
        }}
      >
        {value}
      </strong>
      <span className="muted metric-detail">{detail}</span>
    </Card>
  );
}
export function Progress({
  value,
  tone = "green",
}: {
  value: number;
  tone?: Tone;
}) {
  return (
    <div className="progress">
      <div
        style={{
          width:
            Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0)) +
            "%",
          background: tones[tone].fg,
        }}
      />
    </div>
  );
}
export function SearchBox({
  value,
  onChange,
  placeholder,
  onSubmit,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  onSubmit?: () => void;
}) {
  return (
    <div className="search-field">
      <Search size={18} />
      <input
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") onSubmit?.();
        }}
      />
      {value && (
        <button
          type="button"
          aria-label="Aramayı temizle"
          onClick={() => onChange("")}
          className="bare-button"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}
export function Chips<TValue extends string>({
  items,
  value,
  onChange,
}: {
  items: readonly TValue[];
  value: TValue;
  onChange: (v: TValue) => void;
}) {
  return (
    <div className="chips" role="group">
      {items.map((item) => (
        <button
          type="button"
          key={item}
          className={"chip" + (value === item ? " active" : "")}
          aria-pressed={value === item}
          onClick={() => onChange(item)}
        >
          {item}
        </button>
      ))}
    </div>
  );
}
export function Choice<TValue extends string>({
  label,
  items,
  value,
  onChange,
}: {
  label: string;
  items: readonly TValue[];
  value: TValue;
  onChange: (v: TValue) => void;
}) {
  return (
    <label className="field-label">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as TValue)}
      >
        {items.map((x) => (
          <option key={x} value={x}>
            {x}
          </option>
        ))}
      </select>
    </label>
  );
}
export type FieldProps = {
  label: string;
  value?: string;
  onChangeText?: (v: string) => void;
  placeholder?: string;
  keyboardType?: string;
  secureTextEntry?: boolean;
  editable?: boolean;
  multiline?: boolean;
  selectTextOnFocus?: boolean;
  autoCapitalize?: string;
  autoCorrect?: boolean;
  accessory?: ReactNode;
  style?: Style;
  maxLength?: number;
};
export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  secureTextEntry,
  editable = true,
  multiline,
  selectTextOnFocus,
  accessory,
  style,
  maxLength,
}: FieldProps) {
  const common = {
    value: value ?? "",
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      onChangeText?.(e.target.value),
    placeholder,
    readOnly: !editable,
    onFocus: (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      if (selectTextOnFocus) e.target.select();
    },
    maxLength,
  };
  return (
    <label className="field-label" style={css(style)}>
      {label}
      <span className="field-control">
        {multiline ? (
          <textarea {...common} rows={4} />
        ) : (
          <input
            {...common}
            type={
              secureTextEntry
                ? "password"
                : keyboardType === "email-address"
                  ? "email"
                  : "text"
            }
            inputMode={
              keyboardType === "number-pad"
                ? "numeric"
                : keyboardType === "decimal-pad"
                  ? "decimal"
                  : keyboardType === "phone-pad"
                    ? "tel"
                    : undefined
            }
          />
        )}
        {accessory}
      </span>
    </label>
  );
}
export function FormScreen({ children }: { children: ReactNode }) {
  return <section className="page-content form-content">{children}</section>;
}
export function Message({
  text,
  tone = "amber",
}: {
  text: string;
  tone?: Tone;
}) {
  const Icon = tone === "red" || tone === "amber" ? AlertCircle : Info;
  return (
    <div
      role={tone === "red" ? "alert" : "status"}
      className={"notice notice-" + tone}
    >
      <Icon size={18} />
      <span>{text}</span>
    </div>
  );
}
export function Empty({ text }: { text: string }) {
  return (
    <div className="empty">
      <Inbox size={29} />
      <span>{text}</span>
    </div>
  );
}
export const shared = {
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  between: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  grid: { flexDirection: "row", gap: 14 },
  half: { flex: 1, minWidth: 0 },
  hairline: { height: 1, backgroundColor: C.line },
  stack: { gap: 12 },
} satisfies Record<string, LayoutStyle>;
export function DataTable({
  headers,
  rows,
  empty = "Kayıt bulunamadı.",
}: {
  headers: string[];
  rows: {
    key: string | number;
    cells: ReactNode[];
    onClick?: () => void;
    label?: string;
  }[];
  empty?: string;
}) {
  return (
    <div className="table-panel">
      <div className="table-scroll">
        <table className="responsive-table" role="table">
          <thead role="rowgroup">
            <tr role="row">
              {headers.map((h, i) => (
                <th key={i} scope="col" role="columnheader">
                  {h}
                </th>
              ))}
              <th scope="col" role="columnheader">
                <span className="sr-only">İşlem</span>
              </th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {rows.map((row) => (
              <tr
                key={row.key}
                role="row"
                onClick={row.onClick}
                className={row.onClick ? "click-row" : undefined}
              >
                {row.cells.map((x, i) => {
                  const heading = headers[i] ?? "";
                  const wide =
                    i === 0 ||
                    heading.includes("/") ||
                    ["Müşteri", "Makine", "Ayrıntı", "Bayi", "Atanan"].includes(
                      heading,
                    );
                  return (
                    <td
                      key={i}
                      role="cell"
                      className={"table-cell" + (wide ? " mobile-wide" : "")}
                    >
                      <span className="table-mobile-label" aria-hidden="true">
                        {heading}
                      </span>
                      <div className="table-cell-value">{x}</div>
                    </td>
                  );
                })}
                <td
                  role="cell"
                  className={"table-action" + (row.onClick ? "" : " no-action")}
                >
                  {row.onClick && (
                    <button
                      type="button"
                      className="bare-button"
                      aria-label={row.label ?? "Detayı aç"}
                      onClick={(e) => {
                        e.stopPropagation();
                        row.onClick?.();
                      }}
                    >
                      <span className="mobile-action-label" aria-hidden="true">
                        Detayı aç
                      </span>
                      <ChevronRight size={18} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!rows.length && <Empty text={empty} />}
    </div>
  );
}
