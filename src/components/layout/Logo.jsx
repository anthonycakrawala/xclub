export function Logo({ compact = false }) {
  return (
    <div className="logo-lockup">
      <div className="logo-mark">
        <span>X</span>
        <img src="/logo.png" alt="XClub logo" onError={(event) => { event.currentTarget.hidden = true; }} />
      </div>
      {!compact ? (
        <div>
          <strong>XClub</strong>
          <span>Digital Extracurricular LMS</span>
        </div>
      ) : null}
    </div>
  );
}
