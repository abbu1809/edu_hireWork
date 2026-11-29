import { useEffect, useState } from "react";
import { Provider, useDispatch, useSelector } from "react-redux";
import { QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, useLocation, useNavigate } from "react-router";
import { Toaster } from "react-hot-toast";
import { store } from "./store";
import { queryClient } from "./queryClient";
import AppRoutes from "./AppRoutes";
import ErrorBoundary from "@/shared/components/ErrorBoundary";
import { ConfirmProvider } from "@/shared/components/ConfirmDialog";
import { bootstrapSession, selectAuthReady } from "@/features/auth/store/authSlice";
import BootSplash from "@/shared/components/BootSplash";
import NetworkBanner from "@/shared/components/NetworkBanner";
import { readAuthHash } from "@/features/auth/components/AuthFormParts";

function SessionBootstrap() {
  const dispatch = useDispatch();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const hash = readAuthHash();
    const isCallback = location.pathname.startsWith("/auth/callback");
    const isReset = location.pathname.startsWith("/auth/reset-password");

    // If OAuth/recovery tokens landed on a fallback URL (e.g. "/"), route them to the callback handler.
    if (hash.accessToken && !isCallback && !isReset) {
      if (hash.type === "recovery") {
        navigate("/auth/reset-password", { replace: true });
      } else {
        navigate(`/auth/callback${location.search}`, {
          replace: true,
          state: { accessToken: hash.accessToken, refreshToken: hash.refreshToken },
        });
      }
      return;
    }

    // A Google PKCE code that landed on the Site URL fallback (e.g. "/") goes to the callback handler.
    const code = new URLSearchParams(location.search).get("code");
    if (code && !isCallback) {
      navigate(`/auth/callback${location.search}`, { replace: true });
      return;
    }

    // On /auth/callback with a code or tokens, let AuthCallbackPage finish without racing /auth/refresh.
    if (isCallback && (code || hash.accessToken || location.state?.accessToken)) {
      return;
    }

    dispatch(bootstrapSession());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

/**
 * Holds the app behind the opening screen until the session check (/auth/refresh, then /me) finishes,
 * so pages never render signed-out first and then jump. The callback and reset pages finish their own
 * flow, so they render straight away.
 */
function BootGate({ children }) {
  const ready = useSelector(selectAuthReady);
  const { pathname } = useLocation();
  const bypass = pathname.startsWith("/auth/callback") || pathname.startsWith("/auth/reset-password");
  const [splash, setSplash] = useState(!ready && !bypass);

  useEffect(() => {
    if (!splash || !(ready || bypass)) return undefined;
    const t = setTimeout(() => setSplash(false), 260); // matches the fade-out
    return () => clearTimeout(t);
  }, [ready, bypass, splash]);

  return (
    <>
      {(ready || bypass) && children}
      {splash && <BootSplash leaving={ready || bypass} />}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <Provider store={store}>
        <QueryClientProvider client={queryClient}>
          <BrowserRouter>
            <SessionBootstrap />
            <ConfirmProvider>
              <BootGate>
                <AppRoutes />
              </BootGate>
            </ConfirmProvider>
            <NetworkBanner />
            <Toaster position="top-right" containerStyle={{ top: 24, right: 24 }} gutter={12} />
          </BrowserRouter>
        </QueryClientProvider>
      </Provider>
    </ErrorBoundary>
  );
}
