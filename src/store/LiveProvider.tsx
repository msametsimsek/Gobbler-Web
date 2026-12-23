import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { HubConnectionBuilder, LogLevel } from "@microsoft/signalr";
import axios from "axios";
import {
  getGobblerAuthDetail,
  postGobblerAuthLogin,
  postGobblerAuthRefreshToken,
  putGobblerAuthRevokeToken,
} from "../services/generated/gobbler";
import { API_BASE, configureAuth, errorText } from "../services/api/http";
import {
  parseLogin,
  readSession,
  writeSession,
  type Session,
} from "../services/api/session";
type Live = {
  session: Session | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  hub: "idle" | "connecting" | "connected" | "disconnected";
  revision: number;
  bump: () => void;
  storageWarning: boolean;
};
export const Context = createContext<Live | null>(null);
export function LiveProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const ref = useRef<Session | null>(null);
  const generation = useRef(0);
  const [loading, setLoading] = useState(true);
  const [hub, setHub] = useState<Live["hub"]>("idle");
  const [revision, setRevision] = useState(0);
  const [storageWarning, setStorageWarning] = useState(false);
  const bump = () => setRevision((x) => x + 1);
  const assign = async (s: Session | null) => {
    ref.current = s;
    setSession(s);
    try {
      await writeSession(s);
      setStorageWarning(false);
    } catch {
      setStorageWarning(true);
    }
  };
  const renew = async () => {
    const old = ref.current;
    if (!old) return false;
    const g = generation.current;
    try {
      const next = parseLogin(
        await postGobblerAuthRefreshToken({ refreshToken: old.refreshToken }),
      );
      if (g !== generation.current || ref.current?.user.id !== old.user.id)
        return false;
      await assign(next);
      return true;
    } catch (e) {
      if (
        g === generation.current &&
        axios.isAxiosError(e) &&
        [400, 401, 403].includes(e.response?.status || 0)
      ) {
        generation.current++;
        await assign(null);
      }
      return false;
    }
  };
  useEffect(() => {
    configureAuth(() => ref.current?.token || "", renew);
    let mounted = true;
    readSession()
      .then(async (s) => {
        if (!mounted || !s) return;
        ref.current = s;
        setSession(s);
        try {
          const user = await getGobblerAuthDetail();
          if (mounted && ref.current?.user.id === s.user.id) {
            if (
              user.id === s.user.id &&
              ["admin", "staff", "customer"].includes(user.role || "") &&
              user.status !== false
            ) {
              await assign({ ...ref.current, user: user as Session["user"] });
            } else {
              generation.current++;
              await assign(null);
            }
          }
        } catch {
          /* network failure shown on live screen; do not load fake data */
        }
      })
      .catch(() => {
        if (mounted) setStorageWarning(true);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
      configureAuth(
        () => "",
        async () => false,
      );
    };
  }, []);
  const login = async (email: string, password: string) => {
    const next = parseLogin(
      await postGobblerAuthLogin({ email: email.trim(), password }),
    );
    generation.current++;
    await assign(next);
  };
  const logout = async () => {
    const old = ref.current;
    generation.current++;
    try {
      if (old)
        await putGobblerAuthRevokeToken(
          { refreshToken: old.refreshToken },
          { timeout: 5000 },
        );
    } catch {
      /* local logout always succeeds even offline */
    } finally {
      await assign(null);
    }
  };
  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) {
      setHub("idle");
      return;
    }
    let disposed = false;
    let debounce: ReturnType<typeof setTimeout> | undefined;
    let retry: ReturnType<typeof setTimeout> | undefined;
    const connection = new HubConnectionBuilder()
      .withUrl(API_BASE + "/gobbler/forklift-hub", {
        accessTokenFactory: () => ref.current?.token || "",
      })
      .withAutomaticReconnect()
      .configureLogging(LogLevel.None)
      .build();
    const notify = () => {
      if (debounce) return;
      debounce = setTimeout(() => {
        debounce = undefined;
        if (!disposed) bump();
      }, 1600);
    };
    [
      "forklift.telemetry.updated",
      "forklift.event.opened",
      "forklift.event.closed",
    ].forEach((name) => connection.on(name, notify));
    connection.onreconnecting(() => {
      if (!disposed) setHub("connecting");
    });
    connection.onreconnected(() => {
      if (!disposed) {
        setHub("connected");
        notify();
      }
    });
    const start = async () => {
      if (disposed) return;
      setHub("connecting");
      try {
        await connection.start();
        if (!disposed) setHub("connected");
      } catch {
        if (!disposed) {
          setHub("disconnected");
          retry = setTimeout(start, 30000);
        }
      }
    };
    connection.onclose(() => {
      if (!disposed) {
        setHub("disconnected");
        retry = setTimeout(start, 30000);
      }
    });
    void start();
    return () => {
      disposed = true;
      if (debounce) clearTimeout(debounce);
      if (retry) clearTimeout(retry);
      void connection.stop();
    };
  }, [userId]);
  return (
    <Context.Provider
      value={{
        session,
        loading,
        login,
        logout,
        hub,
        revision,
        bump,
        storageWarning,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export const useLive = () => {
  const v = useContext(Context);
  if (!v) throw new Error("LiveProvider missing");
  return v;
};
export { errorText };
