export function Spinner({ size = 18 }) {
  return <span className="spinner" style={{ width: size, height: size }} aria-hidden="true" />;
}

export function CardSkeleton() {
  return (
    <div className="skeleton-card" aria-hidden="true">
      <div className="skeleton skeleton-media" />
      <div className="skeleton-body">
        <div className="skeleton skeleton-line w-30" />
        <div className="skeleton skeleton-line w-80" />
        <div className="skeleton skeleton-line w-60" />
      </div>
    </div>
  );
}

export function EventGridSkeleton({ count = 6 }) {
  return (
    <div className="event-grid" aria-label="Loading events">
      {Array.from({ length: count }).map((_, index) => (
        <CardSkeleton key={index} />
      ))}
    </div>
  );
}

export function PageSkeleton({ rows = 5 }) {
  return (
    <div className="panel" aria-label="Loading">
      <div className="skeleton skeleton-line w-40" />
      <div className="skeleton skeleton-line w-70" />
      {Array.from({ length: rows }).map((_, index) => (
        <div className="skeleton skeleton-row" key={index} />
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 6, columns = 4 }) {
  return (
    <div className="table-skeleton" aria-label="Loading table">
      {Array.from({ length: rows }).map((_, index) => (
        <div className="table-skeleton-row" key={index}>
          {Array.from({ length: columns }).map((__, cell) => (
            <span className="skeleton" key={cell} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function ErrorState({ error, onRetry, title = "Something went wrong" }) {
  return (
    <div className="empty-state">
      <h2>{title}</h2>
      <p className="muted">{error?.userMessage || error?.message || "Please try again."}</p>
      {onRetry && (
        <button type="button" className="button button-ghost" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}
