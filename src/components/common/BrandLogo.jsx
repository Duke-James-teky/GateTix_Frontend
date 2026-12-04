import { Link } from "react-router-dom";
import { Ticket } from "lucide-react";
import "../../styles/brand.css";

/**
 * The GateTix logo: the violet ticket square with "Gate" in white and "Tix" in
 * lavender, as in the brand artwork.
 *
 * Every screen shows this exact lockup — navbar, footer, dashboard sidebar and
 * top bar, auth screens, printed tickets and the entrance — so the mark, the
 * wordmark and their colours stay identical wherever they appear.
 *
 * size: "sm" (compact bars), "md" (default), "lg" (the entrance)
 * to:   pass null where the lockup must not be a link
 */
export default function BrandLogo({
  to = "/",
  size = "md",
  className = "",
  label = "GateTix home",
}) {
  const classes = ["brand", size !== "md" ? `brand-${size}` : "", className]
    .filter(Boolean)
    .join(" ");

  const content = (
    <>
      <span className="brand-mark" aria-hidden="true">
        <Ticket strokeWidth={2} />
      </span>
      <span className="brand-word">
        Gate<span className="brand-accent">Tix</span>
      </span>
    </>
  );

  if (!to) {
    return (
      <span className={classes} role="img" aria-label={label}>
        {content}
      </span>
    );
  }

  return (
    <Link to={to} className={classes} aria-label={label}>
      {content}
    </Link>
  );
}
