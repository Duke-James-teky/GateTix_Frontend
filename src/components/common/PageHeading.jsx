import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

export default function PageHeading({ eyebrow, title, description, action, backTo, backLabel = "Back" }) {
  return (
    <div className="page-heading">
      <div>
        {backTo && (
          <Link to={backTo} className="back-link">
            <ArrowLeft size={15} /> {backLabel}
          </Link>
        )}
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className="muted page-description">{description}</p>}
      </div>
      {action && <div className="page-heading-action">{action}</div>}
    </div>
  );
}
