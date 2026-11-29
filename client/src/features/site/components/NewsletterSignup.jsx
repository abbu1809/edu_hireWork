import { useState } from "react";
import { Check } from "lucide-react";
import { useSubscribe } from "../hooks/useSite";
import { notify } from "@/shared/utils/notify";

/** Footer newsletter row (v3: subtle bordered strip above the footer columns). */
export default function NewsletterSignup() {
  const subscribe = useSubscribe();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("TEACHER");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return notify.error("Please enter a valid email address");
    subscribe.mutate(
      { email: email.trim(), role, source: "footer" },
      {
        onSuccess: (res) => {
          notify.success(res.message);
          setEmail("");
        },
        onError: (error) => notify.apiError(error, "Could not subscribe right now"),
      }
    );
  };

  return (
    <div
      style={{
        maxWidth: "var(--container)",
        margin: "0 auto",
        padding: "40px 20px 0",
      }}
    >
      <div
        style={{
          border: "1px solid var(--border-color)",
          borderRadius: 16,
          background: "#FAFAFA",
          padding: 20,
          display: "flex",
          flexWrap: "wrap",
          gap: "14px 24px",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 4, flex: "1 1 280px" }}>
          <span style={{ fontSize: 15, fontWeight: 600 }}>New vacancies and hiring news by email</span>
          <span style={{ fontSize: 13.5, color: "var(--text-muted)" }}>Salary trends, JEE and NEET hiring news and career guides. Unsubscribe anytime.</span>
        </div>

        {subscribe.isSuccess && !subscribe.data?.data?.alreadySubscribed ? (
          <p style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, fontWeight: 500 }} role="status">
            <span className="done-circle" style={{ width: 24, height: 24 }}><Check size={13} /></span> You&apos;re subscribed. Check your inbox.
          </p>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: "flex", gap: 6, flexWrap: "wrap", flex: "1 1 380px" }} aria-label="Newsletter subscription">
            <label htmlFor="nl-email" className="sr-only">Email address</label>
            <input
              id="nl-email"
              type="email"
              autoComplete="email"
              className="input-field"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{ flex: "2 1 200px", width: "auto" }}
              required
            />
            <label htmlFor="nl-role" className="sr-only">I am a</label>
            <select id="nl-role" className="input-select" value={role} onChange={(e) => setRole(e.target.value)} style={{ flex: "1 1 120px", width: "auto" }}>
              <option value="TEACHER">Teacher</option>
              <option value="INSTITUTE">Institute</option>
              <option value="OTHER">Other</option>
            </select>
            <button type="submit" className="btn btn-black" style={{ flex: "0 1 auto" }} disabled={subscribe.isPending}>
              {subscribe.isPending ? "Subscribing…" : "Subscribe"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
