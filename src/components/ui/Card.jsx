export function Card({ children, className = '', tone = '', ...props }) {
  return (
    <section className={`card ${tone ? `card-${tone}` : ''} ${className}`} {...props}>
      {children}
    </section>
  );
}

export function CardHeader({ eyebrow, title, description, action }) {
  return (
    <div className="card-header">
      <div>
        {eyebrow ? <p className="eyebrow"><span />{eyebrow}</p> : null}
        {title ? <h2>{title}</h2> : null}
        {description ? <p className="muted">{description}</p> : null}
      </div>
      {action ? <div className="card-action">{action}</div> : null}
    </div>
  );
}
