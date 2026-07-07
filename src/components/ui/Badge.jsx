import { statusCopy, statusTone } from '../../lib/store.js';

export function Badge({ children, tone = 'muted' }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function StatusBadge({ status }) {
  return <Badge tone={statusTone(status)}>{statusCopy[status] || status}</Badge>;
}
