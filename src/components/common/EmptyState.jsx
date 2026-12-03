export default function EmptyState({ icon: Icon, title, description, action, compact = false }) {
  return (
    <div className={`empty-state${compact ? " empty-state-compact" : ""}`}>
      {Icon && (
        <span className="empty-state-icon">
          <Icon size={26} />
        </span>
      )}
      <h2>{title}</h2>
      {description && <p className="muted">{description}</p>}
      {action && <div className="empty-state-action">{action}</div>}
    </div>
  );
}
