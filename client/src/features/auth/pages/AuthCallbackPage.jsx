import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import { useDispatch } from "react-redux";
import { completeOAuth, sessionExpired, setUser } from "../store/authSlice";
import { authApi } from "../api/auth.api";
import { RoleSelector, readAuthHash } from "../components/AuthFormParts";
import { applySession, getErrorMessage } from "@/shared/api/httpClient";
import { tokenStorage } from "@/shared/api/tokenStorage";
import { BrandMark } from "@/shared/components/layout/Navbar";
import LoadingState from "@/shared/components/LoadingState";
import { notify } from "@/shared/utils/notify";
import { homePathForRole } from "@/shared/utils/format";
import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";

const isAdmin = (role) => String(role || "").toLowerCase() === "admin";

/** Where to go after sign-in: onboarding for new accounts, else the page they came from, else their dashboard. */
const nextPath = (user, created) => {
  let from = null;
  try {
    from = sessionStorage.getItem("fk:after-login");
    sessionStorage.removeItem("fk:after-login");
  } catch {}
  if (created && !isAdmin(user?.role)) return "/onboarding";
  return from || homePathForRole(user?.role);
};

/**
 * Landing point after Google sign-in.
 * - Google (PKCE): `?code=` → the server exchanges it using the verifier in an
 *   httpOnly cookie, sets the refresh cookie and returns a short-lived access token.
 * - Email-confirmation links still arrive with tokens in the hash (Supabase), handled as before.
 * A brand-new Google account picks Teacher or Institute first.
 */
export default function AuthCallbackPage() {
  useDocumentTitle("Signing you in");
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const started = useRef(false);

  const [needsRole, setNeedsRole] = useState(null); // { email, name } when a role must be chosen
  const [role, setRole] = useState(searchParams.get("role") === "institute" ? "institute" : "teacher");
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [hashTokens, setHashTokens] = useState(null);

  const done = (user, created) => {
    notify.success(created ? `Your ${String(user?.role || "").toLowerCase()} account is ready` : "Signed in");
    navigate(nextPath(user, created), { replace: true });
  };

  /** Role picked (new Google account): the session already exists, so only the role is sent. */
  const finishWithRole = async (chosenRole) => {
    setSubmitting(true);
    const tokens = hashTokens || { accessToken: tokenStorage.getAccessToken() };
    const result = await dispatch(completeOAuth({ ...tokens, role: chosenRole }));
    setSubmitting(false);
    if (completeOAuth.fulfilled.match(result)) return done(result.payload.user, result.payload.created);
    if (result.payload?.details?.needsRole) return setNeedsRole({ email: result.payload.details.email, name: result.payload.details.name });
    setError(result.payload?.message || "Sign-in could not be completed.");
  };

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const code = searchParams.get("code");
    const providerError = searchParams.get("error_description") || searchParams.get("error");
    const hash = readAuthHash();
    // Remove the code / tokens from the address bar straight away.
    window.history.replaceState(null, "", location.pathname + (searchParams.get("role") ? `?role=${searchParams.get("role")}` : ""));

    if (providerError || hash.error) {
      setError(decodeURIComponent(String(providerError || hash.error).replace(/\+/g, " ")));
      return;
    }

    if (code) {
      (async () => {
        try {
          const data = await authApi.exchangeOAuth({ code, role: searchParams.get("role") || undefined });
          if (data.session) applySession(data.session);
          if (data.needsRole) {
            setNeedsRole({ email: data.email, name: data.name });
            return;
          }
          dispatch(setUser(data.user));
          done(data.user, data.created);
        } catch (err) {
          setError(getErrorMessage(err, "Google sign-in could not be completed. Please try again."));
        }
      })();
      return;
    }

    // Email-confirmation link (tokens in the hash) or role selection after a password login.
    const tokens = {
      accessToken: location.state?.accessToken || hash.accessToken || tokenStorage.getAccessToken(),
      refreshToken: location.state?.refreshToken || hash.refreshToken || undefined,
    };
    if (location.state?.needsRole && tokens.accessToken) {
      setHashTokens(tokens);
      setNeedsRole({});
      return;
    }
    if (!tokens.accessToken) {
      setError("This sign-in link is invalid or has expired. Please try again.");
      return;
    }
    setHashTokens(tokens);
    (async () => {
      const result = await dispatch(completeOAuth({ ...tokens, role: searchParams.get("role") || undefined }));
      if (completeOAuth.fulfilled.match(result)) return done(result.payload.user, result.payload.created);
      if (result.payload?.details?.needsRole) return setNeedsRole({ email: result.payload.details.email, name: result.payload.details.name });
      setError(result.payload?.message || "Sign-in could not be completed.");
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const shell = (children) => (
    <div className="auth-shell" style={{ gridTemplateColumns: "1fr" }}>
      <div className="auth-form-side">
        <div className="auth-topbar"><BrandMark /></div>
        <div className="auth-center">
          <div className="auth-col">{children}</div>
        </div>
      </div>
    </div>
  );

  // Session bootstrap is skipped on this page; mark auth as settled so the log-in page doesn't wait forever.
  useEffect(() => {
    if (error) dispatch(sessionExpired());
  }, [error, dispatch]);

  if (error) {
    return shell(
      <>
        <div style={{ display: "flex", flexDirection: "column", gap: 8, textAlign: "center" }}>
          <h1>Sign-in failed</h1>
          <p style={{ fontSize: 14.5, color: "var(--text-muted)" }}>{error}</p>
        </div>
        <Link to="/auth?mode=login" className="btn btn-black" style={{ minHeight: 44 }}>Back to log in</Link>
      </>
    );
  }

  if (!needsRole) return <LoadingState label="Signing you in" />;

  return shell(
    <>
      <div style={{ display: "flex", flexDirection: "column", gap: 8, textAlign: "center" }}>
        <h1>How will you use FacultyKart?</h1>
        <p style={{ fontSize: 14.5, color: "var(--text-muted)" }}>
          {needsRole.name ? `Hi ${needsRole.name}, c` : "C"}hoose your account type{needsRole.email ? ` for ${needsRole.email}` : ""}. This can&apos;t be changed later.
        </p>
      </div>
      <div className="auth-card">
        <RoleSelector value={role} onChange={setRole} />
        <button className="btn btn-black" style={{ width: "100%", minHeight: 44 }} disabled={submitting} onClick={() => finishWithRole(role)}>
          {submitting ? "Creating your account…" : `Continue as ${role === "teacher" ? "teacher" : "institute"}`}
        </button>
      </div>
    </>
  );
}
