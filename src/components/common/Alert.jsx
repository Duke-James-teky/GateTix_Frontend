import { AlertCircle, CheckCircle2, Info } from "lucide-react";

const ICONS = { error: AlertCircle, success: CheckCircle2, info: Info };

export default function Alert({ tone = "info", children, action }) {
  const Icon = ICONS[tone] || Info;
  return (
    <div className={`alert alert-${tone}`} role={tone === "error" ? "alert" : "status"}>
      <Icon size={17} />
      <div className="alert-content">{children}</div>
      {action}
    </div>
  );
}
