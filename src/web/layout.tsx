/** Small DOM layout primitives for migrated domain/detail screens. No native runtime. */
import {
  useEffect,
  useState,
  type CSSProperties,
  type ReactNode,
  type KeyboardEvent,
} from "react";

export type LayoutStyle = Omit<CSSProperties, "fontVariant" | "transform"> & {
  paddingHorizontal?: number;
  paddingVertical?: number;
  marginHorizontal?: number;
  marginVertical?: number;
  fontVariant?: string | string[];
  transform?: string | Array<Record<string, string | number>>;
  textAlignVertical?: string;
  borderWidth?: number;
  borderTopWidth?: number;
  borderBottomWidth?: number;
  elevation?: number;
  shadowColor?: string;
  shadowOpacity?: number;
  shadowRadius?: number;
};
export type Style = LayoutStyle | false | null | undefined | readonly Style[];
export function css(style?: Style): CSSProperties {
  const flat: LayoutStyle = {};
  function collect(s?: Style) {
    if (Array.isArray(s)) s.forEach(collect);
    else if (s && typeof s === "object") Object.assign(flat, s);
  }
  collect(style);
  const {
    paddingHorizontal,
    paddingVertical,
    marginHorizontal,
    marginVertical,
    fontVariant,
    transform,
    textAlignVertical,
    elevation,
    shadowColor,
    shadowOpacity,
    shadowRadius,
    ...rest
  } = flat;
  const out: CSSProperties = { ...rest };
  if (paddingHorizontal !== undefined) {
    out.paddingLeft = paddingHorizontal;
    out.paddingRight = paddingHorizontal;
  }
  if (paddingVertical !== undefined) {
    out.paddingTop = paddingVertical;
    out.paddingBottom = paddingVertical;
  }
  if (marginHorizontal !== undefined) {
    out.marginLeft = marginHorizontal;
    out.marginRight = marginHorizontal;
  }
  if (marginVertical !== undefined) {
    out.marginTop = marginVertical;
    out.marginBottom = marginVertical;
  }
  if (typeof flat.lineHeight === "number")
    out.lineHeight = flat.lineHeight + "px";
  if (flat.borderWidth || flat.borderTopWidth || flat.borderBottomWidth)
    out.borderStyle = flat.borderStyle ?? "solid";
  if (fontVariant)
    out.fontVariant = Array.isArray(fontVariant)
      ? fontVariant.join(" ")
      : fontVariant;
  if (typeof transform === "string") out.transform = transform;
  else if (Array.isArray(transform))
    out.transform = transform
      .map((x) =>
        Object.entries(x)
          .map(
            ([k, v]) =>
              k +
              "(" +
              v +
              (typeof v === "number" && k.startsWith("translate") ? "px" : "") +
              ")",
          )
          .join(" "),
      )
      .join(" ");
  return out;
}
type BoxProps = {
  children?: ReactNode;
  style?: Style;
  className?: string;
  accessibilityLabel?: string;
  accessibilityRole?: string;
  accessibilityLiveRegion?: "polite" | "assertive" | "off";
  accessibilityElementsHidden?: boolean;
  importantForAccessibility?: string;
  edges?: readonly string[];
  pointerEvents?: string;
  testID?: string;
};
function layoutClasses(base: string, style: CSSProperties, extra?: string) {
  return [
    base,
    style.flexDirection === "row" && "dom-row",
    style.flexDirection === "row" &&
      style.justifyContent === "space-between" &&
      "dom-between",
    extra,
  ]
    .filter(Boolean)
    .join(" ");
}
export function View({
  children,
  style,
  className,
  accessibilityLabel,
  accessibilityRole,
  accessibilityLiveRegion,
  accessibilityElementsHidden,
  importantForAccessibility,
}: BoxProps) {
  const resolved = css(style);
  return (
    <div
      className={layoutClasses("dom-layout", resolved, className)}
      style={resolved}
      aria-label={accessibilityLabel}
      role={accessibilityRole}
      aria-live={accessibilityLiveRegion}
      aria-hidden={
        accessibilityElementsHidden ||
        importantForAccessibility === "no-hide-descendants" ||
        undefined
      }
    >
      {children}
    </div>
  );
}
export const SafeAreaView = View;
export function Pressable({
  children,
  style,
  onPress,
  disabled = false,
  accessibilityLabel,
  accessibilityState,
  className,
}: Omit<BoxProps, "style"> & {
  style?: Style | ((a: { pressed: boolean }) => Style);
  onPress?: () => void;
  disabled?: boolean;
  accessibilityState?: {
    selected?: boolean;
    disabled?: boolean;
    busy?: boolean;
    checked?: boolean;
  };
  hitSlop?: number;
}) {
  const resolved = css(
    typeof style === "function" ? style({ pressed: false }) : style,
  );
  return (
    <button
      type="button"
      className={layoutClasses("dom-pressable", resolved, className)}
      style={resolved}
      disabled={disabled || accessibilityState?.disabled}
      aria-label={accessibilityLabel}
      aria-pressed={accessibilityState?.selected ?? accessibilityState?.checked}
      aria-busy={accessibilityState?.busy}
      onClick={onPress}
    >
      {children}
    </button>
  );
}
export function ActivityIndicator({
  style,
  color,
}: {
  style?: Style;
  color?: string;
  size?: string | number;
}) {
  return (
    <div
      className="indicator"
      role="status"
      aria-label="Yükleniyor"
      style={css(style)}
    >
      <span className="spinner" style={{ borderTopColor: color }} />
    </div>
  );
}
export type ImageSourcePropType = { uri: string };
export function Image({
  source,
  style,
  accessibilityLabel,
  resizeMode = "contain",
}: {
  source: ImageSourcePropType;
  style?: Style;
  accessibilityLabel?: string;
  resizeMode?: "contain" | "cover" | "stretch";
  accessibilityElementsHidden?: boolean;
  importantForAccessibility?: string;
}) {
  return (
    <img
      src={source.uri}
      alt={accessibilityLabel ?? ""}
      style={{
        display: "block",
        objectFit: resizeMode === "stretch" ? "fill" : resizeMode,
        ...css(style),
      }}
    />
  );
}
export function useWindowDimensions() {
  const [d, setD] = useState(() => ({
    width: typeof window === "undefined" ? 1280 : window.innerWidth,
    height: typeof window === "undefined" ? 800 : window.innerHeight,
    fontScale: 1,
  }));
  useEffect(() => {
    const f = () =>
      setD({
        width: window.innerWidth,
        height: window.innerHeight,
        fontScale: 1,
      });
    window.addEventListener("resize", f);
    return () => window.removeEventListener("resize", f);
  }, []);
  return d;
}
export type SvgProps = React.SVGProps<SVGSVGElement> & {
  accessibilityLabel?: string;
};
export function Svg({ accessibilityLabel, ...props }: SvgProps) {
  return (
    <svg
      aria-label={accessibilityLabel}
      role={accessibilityLabel ? "img" : undefined}
      {...props}
    />
  );
}
export function Circle({
  rotation,
  originX,
  originY,
  strokeDasharray,
  ...props
}: Omit<React.SVGProps<SVGCircleElement>, "strokeDasharray"> & {
  rotation?: number;
  originX?: number;
  originY?: number;
  strokeDasharray?: string | number | number[];
}) {
  return (
    <circle
      {...props}
      strokeDasharray={
        Array.isArray(strokeDasharray)
          ? strokeDasharray.join(" ")
          : strokeDasharray
      }
      transform={
        rotation === undefined
          ? props.transform
          : `rotate(${rotation} ${originX ?? 0} ${originY ?? 0})`
      }
    />
  );
}
export function Line(props: React.SVGProps<SVGLineElement>) {
  return <line {...props} />;
}
export function Polyline(props: React.SVGProps<SVGPolylineElement>) {
  return <polyline {...props} />;
}
export function SvgText(props: React.SVGProps<SVGTextElement>) {
  return <text {...props} />;
}
