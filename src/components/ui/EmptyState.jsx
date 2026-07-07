export function EmptyState({ title = 'Belum ada data', description = 'Data akan muncul di sini setelah aktivitas dibuat.' }) {
  return (
    <div className="empty-state">
      <div className="empty-dot" />
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );
}
