import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
export type NavigatorScreenParams<T> = {
  [K in keyof T]: { screen: K; params?: T[K] };
}[keyof T];
export type Navigation<T> = {
  navigate: <K extends keyof T>(
    name: K,
    ...args: undefined extends T[K] ? [params?: T[K]] : [params: T[K]]
  ) => void;
  goBack: () => void;
};
export type NativeStackScreenProps<T, K extends keyof T> = {
  route: { params: T[K] };
  navigation: Navigation<T>;
};
export type BottomTabScreenProps<T, K extends keyof T> = NativeStackScreenProps<
  T,
  K
>;
export type Route = { name: string; params?: unknown; key: number };
type RouterValue = {
  route: Route;
  navigate: (name: string, params?: unknown) => void;
  goBack: () => void;
};
export const Context = createContext<RouterValue | null>(null);
export function useRouter() {
  const router = useContext(Context);
  if (!router) throw new Error("Router missing");
  return router;
}
export function useNavigation<T>() {
  return useRouter() as unknown as Navigation<T>;
}
export function Router({
  initial,
  children,
}: {
  initial: string;
  children: ReactNode;
}) {
  const initialRoute: Route = { name: initial, key: 0 };
  const [route, setRoute] = useState<Route>(initialRoute);
  const historyRef = useRef(new Map<number, Route>([[0, initialRoute]]));
  const sequence = useRef(0);
  const scope = useRef(
    "gobbler-" + Date.now() + "-" + Math.random().toString(36).slice(2),
  );
  useEffect(() => {
    window.history.replaceState(
      { gobbler: scope.current, key: 0 },
      "",
      window.location.pathname,
    );
    const onPop = (e: PopStateEvent) => {
      const previous =
        e.state?.gobbler === scope.current
          ? historyRef.current.get(e.state.key)
          : undefined;
      setRoute(previous ?? initialRoute);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  useEffect(() => {
    void window.scrollTo({ top: 0, behavior: "instant" });
  }, [route.key]);
  const navigate = (name: string, params?: unknown) => {
    const tab =
      (name === "Tabs" || name === "LiveTabs") &&
      params &&
      typeof params === "object" &&
      "screen" in params
        ? (params as { screen: string; params?: unknown })
        : null;
    const next: Route = {
      name: tab?.screen ?? name,
      params: tab?.params ?? params,
      key: ++sequence.current,
    };
    historyRef.current.set(next.key, next);
    setRoute(next);
    window.history.pushState(
      { gobbler: scope.current, key: next.key },
      "",
      window.location.pathname,
    );
  };
  const goBack = () => {
    if (route.key !== 0) window.history.back();
    else setRoute(initialRoute);
  };
  return (
    <Context.Provider value={{ route, navigate, goBack }}>
      {children}
    </Context.Provider>
  );
}
