/** Full-screen opening screen while the session (/auth/refresh + /me) resolves. Mirrors the static splash in index.html. */
export default function BootSplash({ leaving = false }) {
  return (
    <div className={`boot-splash${leaving ? " is-leaving" : ""}`} role="status" aria-label="Loading FacultyKart">
      <img src="/logo.png" alt="" className="boot-splash-logo" />
      <span className="boot-splash-bar"><span /></span>
    </div>
  );
}

