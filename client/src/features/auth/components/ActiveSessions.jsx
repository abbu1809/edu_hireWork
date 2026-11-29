import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router";
import { Monitor, Smartphone, Tablet, LogOut, ShieldCheck } from "lucide-react";
import { authApi } from "../api/auth.api";
import { logoutAllDevices, logoutUser } from "../store/authSlice";
import { useConfirm } from "@/shared/components/ConfirmDialog";
import QueryState from "@/shared/components/QueryState";
import { notify } from "@/shared/utils/notify";
import { formatDateTime } from "@/shared/utils/format";

const SESSIONS_KEY = ["auth", "sessions"];

/** "Chrome on Windows" style label + device icon from a user-agent string. */
const describeDevice = (ua = "") => {
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /OPR\//.test(ua)
      ? "Opera"
      : /Chrome\//.test(ua)
        ? "Chrome"
        : /Firefox\//.test(ua)
          ? "Firefox"
          : /Safari\//.test(ua)
            ? "Safari"
            : "Browser";
  const os = /Windows/.test(ua)
    ? "Windows"
    : /Android/.test(ua)
      ? "Android"
      : /iPhone|iPad|iPod/.test(ua)
        ? "iOS"
        : /Mac OS X/.test(ua)
          ? "macOS"
          : /Linux/.test(ua)
            ? "Linux"
            : "Unknown OS";
  const icon = /iPad|Tablet/.test(ua) ? Tablet : /Mobile|Android|iPhone/.test(ua) ? Smartphone : Monitor;
  return { label: ua ? `${browser} on ${os}` : "Unknown device", icon };
};

/** Lists the user's signed-in devices with per-device and bulk sign-out. */
export default function ActiveSessions() {
  const queryClient = useQueryClient();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const query = useQuery({ queryKey: SESSIONS_KEY, queryFn: authApi.sessions });
  const sessions = query.data || [];
  const others = sessions.filter((s) => !s.current);

  const refetch = () => queryClient.invalidateQueries({ queryKey: SESSIONS_KEY });

  const revokeOne = useMutation({
    mutationFn: authApi.revokeSession,
    onSuccess: (res) => {
      notify.success(res.message);
      refetch();
    },
    onError: (error) => notify.apiError(error, "Could not sign out that session"),
  });

  const revokeOthers = useMutation({
    mutationFn: authApi.revokeOtherSessions,
    onSuccess: (res) => {
      notify.success(res.message);
      refetch();
    },
    onError: (error) => notify.apiError(error, "Could not sign out other sessions"),
  });

  const signOutCurrent = async () => {
    await dispatch(logoutUser());
    queryClient.clear();
    navigate("/");
  };

  const handleRevoke = async (session) => {
    if (session.current) {
      const ok = await confirm({ title: "Sign out of this device?", message: "You'll need to sign in again here.", confirmLabel: "Sign out", tone: "danger" });
      if (ok) await signOutCurrent();
      return;
    }
    const { label } = describeDevice(session.userAgent);
    const ok = await confirm({
      title: "Sign out this device?",
      message: `${label}${session.ipAddress ? ` (${session.ipAddress})` : ""} will be signed out immediately.`,
      confirmLabel: "Sign out device",
      tone: "danger",
    });
    if (ok) revokeOne.mutate(session.id);
  };

  const handleRevokeOthers = async () => {
    const ok = await confirm({
      title: "Sign out all other devices?",
      message: `${others.length} other session${others.length === 1 ? "" : "s"} will be signed out immediately. You'll stay signed in here.`,
      confirmLabel: "Sign out others",
      tone: "danger",
    });
    if (ok) revokeOthers.mutate();
  };

  const handleLogoutEverywhere = async () => {
    const ok = await confirm({
      title: "Sign out everywhere?",
      message: "Every device, including this one, will be signed out. Use this if you think someone else has access to your account.",
      confirmLabel: "Sign out everywhere",
      tone: "danger",
    });
    if (!ok) return;
    await dispatch(logoutAllDevices());
    queryClient.clear();
    notify.success("Signed out of all devices");
    navigate("/auth?mode=login");
  };

  const ordered = [...sessions].sort((x, y) => (y.current ? 1 : 0) - (x.current ? 1 : 0) || new Date(y.lastUsedAt) - new Date(x.lastUsedAt));

  return (
    <div className="card sessions-card">
      <div className="card-header">
        <h3 className="card-title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <ShieldCheck size={16} color="var(--color-brand-green)" aria-hidden="true" /> Active sessions
          {sessions.length > 0 && <span className="mono" style={{ fontSize: 11.5, color: "var(--text-faint)", fontWeight: 400 }}>{sessions.length}</span>}
        </h3>
        {others.length > 0 && (
          <button type="button" className="btn btn-sm btn-outline" onClick={handleRevokeOthers} disabled={revokeOthers.isPending}>
            Sign out others
          </button>
        )}
      </div>

      <QueryState query={query} loadingLabel="Loading sessions" skeleton="list">
        {/* Scrolls once there are more than ~4 devices, so the card keeps a fixed height. */}
        <ul className="sessions-list" aria-label="Signed-in devices">
          {ordered.map((s) => {
            const { label, icon: Icon } = describeDevice(s.userAgent);
            return (
              <li key={s.id} className={`session-row${s.current ? " is-current" : ""}`}>
                <span className="session-icon" aria-hidden="true">
                  <Icon size={16} />
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 500, fontSize: 13.5, display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                    {label}
                    {s.current && <span className="badge badge-verified" style={{ fontSize: 11 }}>This device</span>}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--text-muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {s.ipAddress ? `${s.ipAddress} · ` : ""}Active {formatDateTime(s.lastUsedAt)}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-icon"
                  style={{ width: 30, height: 30, color: "var(--color-error)" }}
                  onClick={() => handleRevoke(s)}
                  disabled={revokeOne.isPending}
                  aria-label={`Sign out ${label}${s.current ? " (this device)" : ""}`}
                  title="Sign out"
                >
                  <LogOut size={15} />
                </button>
              </li>
            );
          })}
        </ul>
      </QueryState>

      <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 14 }}>
        <button type="button" className="btn btn-sm btn-outline" style={{ alignSelf: "flex-start" }} onClick={handleLogoutEverywhere}>
          <LogOut size={14} aria-hidden="true" /> Sign out everywhere
        </button>
        <p style={{ fontSize: 12, color: "var(--text-muted)", margin: 0 }}>
          Sessions stay signed in for up to 30 days. Changing your password signs out all other devices.
        </p>
      </div>
    </div>
  );
}
