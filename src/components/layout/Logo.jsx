export function Logo({ compact = false }) {
  return (
    <div className="logo-lockup">
      <div className="logo-mark">X</div>
      {!compact ? (
        <div>
          <strong>XClub</strong>
          <span>Digital Extracurricular LMS</span>
        </div>
      ) : null}
    </div>
  );
}
