import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useQueryClient } from "@tanstack/react-query";
import { CloudOff, RotateCw, WifiOff } from "lucide-react";
import { http } from "@/shared/api/httpClient";
import { getNetworkState, setNetworkState, subscribeNetwork } from "@/shared/api/networkStatus";
import { bootstrapSession, selectCurrentUser } from "@/features/auth/store/authSlice";
import { notify } from "@/shared/utils/notify";

const COPY = {
  offline: { Icon: WifiOff, title: "You're offline", body: "Check your internet connection. We'll reconnect automatically." },
  unreachable: { Icon: CloudOff, title: "Can't reach FacultyKart", body: "Our servers aren't responding. Retrying automatically." },
};

/**
 * Floating notice when the internet drops or the API can't be reached.
 * While the API is unreachable it pings /health with backoff; on recovery it refetches visible data
 * and, if the session check failed during the outage, signs the user back in.
 */
export default function NetworkBanner() {
  const [state, setState] = useState(getNetworkState);
  const [checking, setChecking] = useState(false);
  const queryClient = useQueryClient();
  const dispatch = useDispatch();
  const user = useSelector(selectCurrentUser);
  const wasDown = useRef(state !== "ok");
  const delay = useRef(5000);

  useEffect(() => subscribeNetwork(setState), []);

  const ping = async () => {
    setChecking(true);
    try {
      await http.get("/health", { timeout: 8000 });
      setNetworkState("ok");
    } catch {
      // The interceptor keeps the state at "unreachable".
    } finally {
      setChecking(false);
    }
  };

  // Retry with backoff (5s → 30s) while unreachable.
  useEffect(() => {
    if (state !== "unreachable") {
      delay.current = 5000;
      return undefined;
    }
    const t = setTimeout(() => {
      ping();
      delay.current = Math.min(delay.current * 2, 30000);
    }, delay.current);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, checking]);

  // Recovery: refresh data and the session once.
  useEffect(() => {
    if (state !== "ok") {
      wasDown.current = true;
      return;
    }
    if (!wasDown.current) return;
    wasDown.current = false;
    queryClient.refetchQueries({ type: "active" });
    if (!user) dispatch(bootstrapSession());
    notify.success("Back online");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  if (state === "ok") return null;
  const { Icon, title, body } = COPY[state];
  return (
    <div className="net-banner" role="alert" aria-live="assertive">
      <span className="net-banner-icon" aria-hidden="true"><Icon size={18} /></span>
      <span className="net-banner-text">
        <strong>{title}</strong>
        <span>{body}</span>
      </span>
      <button type="button" className="btn btn-outline btn-sm" onClick={() => (state === "offline" ? window.location.reload() : ping())} disabled={checking}>
        <RotateCw size={14} aria-hidden="true" className={checking ? "spin" : undefined} /> {checking ? "Checking" : "Try again"}
      </button>
    </div>
  );
}
