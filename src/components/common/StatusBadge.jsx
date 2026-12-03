import { statusLabel } from "../../utils/format";

const TONES = {
  published: "green",
  approved: "green",
  paid: "green",
  successful: "green",
  valid: "green",
  accepted: "green",
  active: "green",
  pending: "amber",
  processing: "amber",
  reserved: "amber",
  draft: "neutral",
  expired: "neutral",
  cancelled: "red",
  suspended: "red",
  rejected: "red",
  failed: "red",
  refunded: "red",
  used: "purple",
};

export default function StatusBadge({ status, label }) {
  if (!status) return null;
  const tone = TONES[String(status).toLowerCase()] || "neutral";
  return <span className={`badge badge-${tone}`}>{label || statusLabel(status)}</span>;
}
