import { ChevronLeft, ChevronRight } from "lucide-react";

export default function Pagination({ page, pages, total, onPage, label = "results" }) {
  if (!pages || pages <= 1) {
    return total ? <p className="pagination-summary muted">{total} {label}</p> : null;
  }

  return (
    <div className="pagination">
      <span className="muted">
        Page {page} of {pages} · {total} {label}
      </span>
      <div className="pagination-actions">
        <button
          type="button"
          className="button button-ghost button-small"
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
        >
          <ChevronLeft size={15} /> Previous
        </button>
        <button
          type="button"
          className="button button-ghost button-small"
          disabled={page >= pages}
          onClick={() => onPage(page + 1)}
        >
          Next <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
}
