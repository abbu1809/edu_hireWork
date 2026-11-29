import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import { useDispatch } from "react-redux";
import { useQuery } from "@tanstack/react-query";
import { BrandMark } from "@/shared/components/layout/Navbar";
import { loginUser, registerUser } from "../store/authSlice";
import { authApi } from "../api/auth.api";
import { useAuth } from "../hooks/useAuth";
import { GoogleButton, PasswordInput, readAuthHash } from "../components/AuthFormParts";
import OtpStep from "../components/OtpStep";
import { notify } from "@/shared/utils/notify";
import { getErrorMessage } from "@/shared/api/httpClient";
import { homePathForRole } from "@/shared/utils/format";
import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";
import { SIGNUP_SUBJECTS } from "@/shared/constants/options";

const MODES = ["login", "signup", "forgot", "reset_password"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const HEADINGS = {
  login: ["Welcome back", "Log in to your FacultyKart account."],
  signup: ["Create your account", ""],
  forgot: ["Reset your password", "Enter your email and we'll send a reset link."],
  reset_password: ["Set a new password", "Choose a password with at least 6 characters."],
};

export default function AuthPage({ forcedMode }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const { isSubmitting } = useAuth();

  const modeParam = forcedMode || searchParams.get("mode");
  const authMode = MODES.includes(modeParam) ? modeParam : "login";
  const signupRole = searchParams.get("role") === "institute" ? "institute" : "teacher";
  useDocumentTitle(HEADINGS[authMode][0]);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [subject, setSubject] = useState(SIGNUP_SUBJECTS[0].value);
  const [recoveryToken, setRecoveryToken] = useState(null);
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [forgotNotFound, setForgotNotFound] = useState(false);
  // Sign-up email verification: { email, resendInSeconds } while the code step is shown.
  const [otpStage, setOtpStage] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const { data: authConfig } = useQuery({ queryKey: ["auth", "config"], queryFn: authApi.config, staleTime: 10 * 60 * 1000 });

  // Coming back via the browser's back button after leaving for Google: re-enable the button.
  useEffect(() => {
    const reset = () => {
      setBusy(false);
      setGoogleBusy(false);
    };
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  // Tokens in the URL hash: a password-recovery link, or an email-confirmation / OAuth return.
  useEffect(() => {
    const { accessToken, refreshToken, type, error } = readAuthHash();
    if (error) {
      notify.error(decodeURIComponent(error.replace(/\+/g, " ")));
      window.history.replaceState(null, "", location.pathname + location.search);
      return;
    }
    if (!accessToken) return;
    if (type === "recovery") {
      setRecoveryToken(accessToken);
      window.history.replaceState(null, "", "/auth/reset-password");
      if (!forcedMode) navigate("/auth/reset-password", { replace: true });
    } else {
      navigate(`/auth/callback${location.search}`, { replace: true, state: { accessToken, refreshToken } });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const switchMode = (mode) => setSearchParams({ mode, role: signupRole });
  const switchRole = (role) => setSearchParams({ mode: authMode, role });

  const validate = () => {
    if (authMode === "reset_password") {
      if (!recoveryToken) return "This reset link is invalid or has expired. Please request a new one.";
      if (password.length < 6) return "New password must be at least 6 characters.";
      if (password !== confirmPassword) return "Passwords do not match.";
      return null;
    }
    if (!EMAIL_RE.test(email.trim())) return "Please enter a valid email address.";
    if (authMode !== "forgot" && password.length < 6) return "Password must be at least 6 characters.";
    if (authMode === "signup") {
      if (name.trim().length < 2) return signupRole === "teacher" ? "Please enter your full name." : "Please enter institute name.";
      if (phone.replace(/\D/g, "").length !== 10) return "Please enter a valid 10-digit mobile number.";
    }
    return null;
  };

  const createAccount = async () => {
    const payload = { name, email, password, phone: `+91 ${phone.replace(/\D/g, "")}`, role: signupRole };
    if (signupRole === "teacher") Object.assign(payload, { city, subject });
    const result = await dispatch(registerUser(payload));
    if (registerUser.fulfilled.match(result)) {
      setOtpStage(null);
      if (result.payload.requiresVerification) {
        notify.success("Account created. Check your email to verify it");
        setPassword("");
        setConfirmPassword("");
        switchMode("login");
      } else {
        const newRole = String(result.payload.user?.role || signupRole).toLowerCase();
        notify.success(`Your ${newRole} account is ready`);
        navigate(newRole === "teacher" || newRole === "institute" ? "/onboarding" : homePathForRole(newRole), { replace: true });
      }
      return;
    }
    notify.error(result.payload?.message);
    if (result.payload?.details?.duplicate) {
      setOtpStage(null);
      switchMode("login");
    }
  };

  /** Emails a code and shows the verification step. Returns resend timing for the countdown. */
  const requestOtp = async () => {
    setBusy(true);
    try {
      const res = await authApi.sendOtp({ email: email.trim() });
      setOtpStage({ email: res.data.email, resendInSeconds: res.data.resendInSeconds });
      notify.success(res.message);
      return res.data;
    } catch (error) {
      const details = error?.response?.data?.details;
      notify.error(getErrorMessage(error, "Could not send the verification code."));
      if (details?.duplicate) switchMode("login");
      // Cooldown still running from an earlier send: show the code step anyway.
      if (error?.response?.status === 429 && details?.retryAfter && details.retryAfter <= 60) {
        setOtpStage((stage) => stage || { email: email.trim().toLowerCase(), resendInSeconds: details.retryAfter });
      }
      return { retryAfter: details?.retryAfter };
    } finally {
      setBusy(false);
    }
  };

  const verifyOtpAndCreate = async (code) => {
    setVerifying(true);
    try {
      await authApi.verifyOtp({ email: otpStage.email, code });
      await createAccount();
    } catch (error) {
      notify.error(getErrorMessage(error, "That code didn't work. Please try again."));
    } finally {
      setVerifying(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const problem = validate();
    if (problem) return notify.error(problem);

    if (authMode === "login") {
      const result = await dispatch(loginUser({ email, password }));
      if (loginUser.fulfilled.match(result)) {
        if (result.payload.needsRole) {
          navigate("/auth/callback", { state: { needsRole: true } });
          return;
        }
        notify.success("Signed in");
        navigate(location.state?.from || homePathForRole(result.payload.user?.role), { replace: true });
      } else {
        notify.error(result.payload?.message);
      }
      return;
    }

    if (authMode === "signup") {
      if (authConfig?.signupOtpRequired) await requestOtp();
      else await createAccount();
      return;
    }

    setBusy(true);
    try {
      if (authMode === "forgot") {
        setForgotNotFound(false);
        await authApi.forgotPassword(email.trim());
        notify.success("Password reset link sent to your registered email");
      } else {
        await authApi.resetPassword({ accessToken: recoveryToken, password });
        notify.success("Password updated. You can sign in now");
        setPassword("");
        setConfirmPassword("");
        navigate("/auth?mode=login", { replace: true });
      }
    } catch (error) {
      if (authMode === "forgot" && (error?.response?.status === 404 || error?.response?.data?.details?.code === "USER_NOT_FOUND")) {
        setForgotNotFound(true);
      }
      notify.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  /**
   * Google sign-in in the same window (PKCE). The server keeps the code verifier
   * in an httpOnly cookie; Google returns a one-time code to /auth/callback, which
   * the server exchanges. No tokens ever appear in the URL or pass between windows.
   */
  const handleGoogle = async () => {
    setGoogleBusy(true);
    try {
      // New sign-ups carry the chosen role; sign-ins keep the account's existing role.
      const role = authMode === "signup" ? signupRole : undefined;
      const result = await authApi.googleUrl({ role, intent: authMode });
      if (!result?.url) throw new Error("Google sign-in URL was not returned by the server.");
      try {
        if (location.state?.from) sessionStorage.setItem("fk:after-login", location.state.from);
      } catch {}
      window.location.assign(result.url);
    } catch (error) {
      notify.error(getErrorMessage(error, "Google sign-in is not available right now"));
      setGoogleBusy(false);
    }
  };

  const loading = isSubmitting || busy;
  const isInst = signupRole === "institute";
  const [title, subtitle] =
    authMode === "signup" ? [HEADINGS.signup[0], isInst ? "Start hiring verified faculty." : "Build your verified teaching profile."] : HEADINGS[authMode];
  const panel =
    authMode === "signup" && isInst
      ? ["Hire faculty you have already seen teach.", "Post vacancies, review demo lectures and manage every applicant in one pipeline."]
      : ["One verified profile. Every serious institute.", "KYC-verified teaching profiles for IIT-JEE, NEET, Foundation and K-12."];
  const showSwap = authMode === "login" || authMode === "signup";

  return (
    <div className="auth-shell">
      <div className="auth-form-side">
        <div
          className="dot-grid"
          style={{
            inset: 0,
            backgroundImage: "radial-gradient(#E4E4E7 1px, transparent 1px)",
            WebkitMaskImage: "radial-gradient(ellipse 60% 50% at 50% 40%, #000, transparent 75%)",
            maskImage: "radial-gradient(ellipse 60% 50% at 50% 40%, #000, transparent 75%)",
          }}
        />
        <div className="auth-topbar">
          <BrandMark />
          {showSwap ? (
            <button type="button" className="btn btn-outline btn-sm" onClick={() => switchMode(authMode === "signup" ? "login" : "signup")}>
              {authMode === "signup" ? "Log in" : "Create account"}
            </button>
          ) : (
            <button type="button" className="btn btn-outline btn-sm" onClick={() => navigate("/auth?mode=login")}>
              Back to log in
            </button>
          )}
        </div>

        <div className="auth-center">
          <div className="auth-col">
            <div style={{ display: "flex", flexDirection: "column", gap: 8, textAlign: "center" }}>
              <h1>{title}</h1>
              <p style={{ fontSize: 14.5, color: "var(--text-muted)" }}>{subtitle}</p>
            </div>

            {authMode === "signup" && !otpStage && (
              <div className="segmented is-block" role="tablist" aria-label="Account type" style={{ borderRadius: 11 }}>
                {[
                  ["teacher", "I’m a teacher"],
                  ["institute", "I’m hiring"],
                ].map(([r, label]) => (
                  <button key={r} type="button" role="tab" aria-selected={signupRole === r} style={{ padding: 8, fontSize: 13.5, borderRadius: 9 }} onClick={() => switchRole(r)}>
                    {label}
                  </button>
                ))}
              </div>
            )}

            <div className="auth-card">
              {authMode === "signup" && otpStage ? (
                <OtpStep
                  email={otpStage.email}
                  resendInSeconds={otpStage.resendInSeconds}
                  verifying={verifying || isSubmitting}
                  onVerify={verifyOtpAndCreate}
                  onResend={requestOtp}
                  onBack={() => setOtpStage(null)}
                />
              ) : (
                <>
                  {showSwap && (
                    <>
                      <GoogleButton onClick={handleGoogle} disabled={loading || googleBusy} loading={googleBusy} label="Continue with Google" />
                      <div className="or-divider">or</div>
                    </>
                  )}

                  <form onSubmit={handleSubmit} noValidate style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    {authMode === "signup" && (
                      <div className="form-group" style={{ margin: 0 }}>
                        <label className="form-label" htmlFor="auth-name">{isInst ? "Institute name" : "Full name"}</label>
                        <input id="auth-name" type="text" className="input-field" autoComplete={isInst ? "organization" : "name"} value={name} onChange={(e) => setName(e.target.value)} />
                      </div>
                    )}

                    {authMode === "signup" && (
                      <div className="form-group" style={{ margin: 0 }}>
                        <label className="form-label" htmlFor="auth-phone">Mobile number</label>
                        <div className="prefix-field">
                          <span className="prefix">+91</span>
                          <input
                            id="auth-phone"
                            type="tel"
                            inputMode="numeric"
                            className="input-field"
                            autoComplete="tel-national"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value.replace(/[^\d\s]/g, ""))}
                          />
                        </div>
                      </div>
                    )}

                    {authMode === "signup" && !isInst && (
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                        <div className="form-group" style={{ margin: 0 }}>
                          <label className="form-label" htmlFor="auth-subject">Subject</label>
                          <select id="auth-subject" className="input-select" value={subject} onChange={(e) => setSubject(e.target.value)}>
                            {SIGNUP_SUBJECTS.map((s) => (
                              <option key={s.value} value={s.value}>{s.label}</option>
                            ))}
                          </select>
                        </div>
                        <div className="form-group" style={{ margin: 0 }}>
                          <label className="form-label" htmlFor="auth-city">City</label>
                          <input id="auth-city" type="text" className="input-field" autoComplete="address-level2" value={city} onChange={(e) => setCity(e.target.value)} />
                        </div>
                      </div>
                    )}

                    {authMode !== "reset_password" && (
                      <div className="form-group" style={{ margin: 0 }}>
                        <label className="form-label" htmlFor="auth-email">Email</label>
                        <input id="auth-email" type="email" className="input-field" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
                      </div>
                    )}

                    {authMode !== "forgot" && (
                      <div className="form-group" style={{ margin: 0 }}>
                        <span style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <label className="form-label" htmlFor="auth-password">{authMode === "reset_password" ? "New password" : "Password"}</label>
                          {authMode === "login" && (
                            <button type="button" onClick={() => switchMode("forgot")} style={{ background: "none", border: "none", color: "var(--text-muted)", fontSize: 13, cursor: "pointer", padding: 0 }}>
                              Forgot?
                            </button>
                          )}
                        </span>
                        <PasswordInput id="auth-password" value={password} onChange={setPassword} autoComplete={authMode === "login" ? "current-password" : "new-password"} placeholder="" />
                      </div>
                    )}

                    {authMode === "reset_password" && (
                      <div className="form-group" style={{ margin: 0 }}>
                        <label className="form-label" htmlFor="auth-confirm">Confirm new password</label>
                        <PasswordInput id="auth-confirm" value={confirmPassword} onChange={setConfirmPassword} autoComplete="new-password" placeholder="" />
                      </div>
                    )}

                    {authMode === "forgot" && forgotNotFound && (
                      <div
                        role="alert"
                        style={{ background: "var(--color-error-bg)", border: "1px solid #FECACA", borderRadius: 10, padding: "10px 12px", fontSize: 13.5, color: "#B91C1C", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}
                      >
                        <span>No account found for <strong>{email}</strong></span>
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => { setForgotNotFound(false); navigate("/auth?mode=signup"); }}>
                          Create account
                        </button>
                      </div>
                    )}

                    <button type="submit" className="btn btn-black" style={{ minHeight: 44, marginTop: 4, fontSize: 14.5 }} disabled={loading}>
                      {loading
                        ? "Working…"
                        : {
                            login: "Log in",
                            signup: authConfig?.signupOtpRequired ? "Continue" : "Create account",
                            forgot: "Send reset link",
                            reset_password: "Update password",
                          }[authMode]}
                    </button>
                  </form>
                </>
              )}
            </div>

            <span style={{ fontSize: 12.5, lineHeight: 1.55, color: "var(--text-faint)", textAlign: "center" }}>
              By continuing you agree to the{" "}
              <Link to="/terms" style={{ color: "var(--text-muted)", textDecoration: "underline" }}>Terms</Link> and{" "}
              <Link to="/privacy" style={{ color: "var(--text-muted)", textDecoration: "underline" }}>Privacy policy</Link>.
            </span>
          </div>
        </div>
      </div>

      <aside className="auth-visual" aria-hidden="true">
        <div className="dark-panel">
          <div className="glass-card">
            {[
              ["Physics · IIT-JEE", "Verified"],
              ["Chemistry · NEET", "Demo ready"],
              ["Mathematics · JEE", "Interview"],
            ].map(([t, st]) => (
              <div key={t} className="glass-row">
                <span style={{ width: 28, height: 28, borderRadius: "50%", background: "rgba(255,255,255,0.1)", display: "grid", placeItems: "center", fontSize: 11, fontWeight: 600 }}>
                  {t.slice(0, 2).toUpperCase()}
                </span>
                <span style={{ flex: 1, fontSize: 13, color: "#D1FAE5" }}>{t}</span>
                <span className="mint-pill">{st}</span>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <span style={{ fontSize: 26, fontWeight: 600, letterSpacing: "-0.035em", lineHeight: 1.15 }}>{panel[0]}</span>
            <p style={{ fontSize: 14.5, lineHeight: 1.6, maxWidth: 420 }}>{panel[1]}</p>
          </div>
        </div>
      </aside>
    </div>
  );
}
