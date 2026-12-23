import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { seed } from "../domain/seed";
import type { DemoState, Role } from "../domain/model";
import { hydrate, persistDemo, storeRole } from "../services/demoStorage";
import { createDemoCommitQueue } from "../services/demoCommitQueue";
type Store = {
  state: DemoState;
  role: Role | null;
  connected: boolean;
  offline: boolean;
  loading: boolean;
  storageError: boolean;
  changeRole: (role: Role | null) => void;
  mutate: (fn: (state: DemoState) => DemoState) => Promise<void>;
  reset: () => Promise<void>;
};
export const Context = createContext<Store | null>(null);
const EmbeddedDemo = createContext(false);
export function EmbeddedDemoScope({ children }: { children: ReactNode }) {
  return <EmbeddedDemo.Provider value={true}>{children}</EmbeddedDemo.Provider>;
}
export const useEmbeddedDemo = () => useContext(EmbeddedDemo);
export function DemoProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(seed);
  const [role, setRole] = useState<Role | null>(null);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [storageError, setStorageError] = useState(false);
  const current = useRef(state);
  const canWrite = useRef(false);
  const commit = useRef<ReturnType<
    typeof createDemoCommitQueue<DemoState>
  > | null>(null);
  if (!commit.current)
    commit.current = createDemoCommitQueue(
      () => current.current,
      async (next) => {
        if (!canWrite.current)
          throw new Error(
            "Demo deposu okunamadı. Eski veriyi korumak için kayıt durduruldu; uygulamayı yeniden açın.",
          );
        try {
          await persistDemo(next);
          setStorageError(false);
        } catch {
          setStorageError(true);
          throw new Error(
            "Kayıt cihaz depolamasına yazılamadı. Değişiklik uygulanmadı; yeniden deneyin.",
          );
        }
      },
      (next) => {
        current.current = next;
        setState(next);
      },
    );
  useEffect(() => {
    let mounted = true;
    hydrate()
      .then((r) => {
        if (mounted) {
          canWrite.current = true;
          current.current = r.state;
          setState(r.state);
          setRole(r.role);
        }
      })
      .catch(() => {
        if (mounted) setStorageError(true);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    const updateConnection = () => setConnected(navigator.onLine);
    updateConnection();
    window.addEventListener("online", updateConnection);
    window.addEventListener("offline", updateConnection);
    const unsubscribe = () => {
      window.removeEventListener("online", updateConnection);
      window.removeEventListener("offline", updateConnection);
    };
    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);
  const mutate = (fn: (s: DemoState) => DemoState) => commit.current!(fn);
  const changeRole = (r: Role | null) => {
    setRole(r);
    storeRole(r).catch(() => setStorageError(true));
  };
  const reset = () => mutate(() => seed());
  return (
    <Context.Provider
      value={{
        state,
        role,
        connected,
        offline: !connected || state.forcedOffline,
        loading,
        storageError,
        changeRole,
        mutate,
        reset,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useDemo() {
  const ctx = useContext(Context);
  if (!ctx) throw new Error("DemoProvider missing");
  return ctx;
}
