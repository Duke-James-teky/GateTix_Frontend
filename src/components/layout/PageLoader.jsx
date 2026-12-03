import { Spinner } from "../common/States";

export function PageLoader({ label = "Loading…" }) {
  return (
    <div className="page-loader">
      <Spinner size={22} />
      <span className="muted">{label}</span>
    </div>
  );
}
