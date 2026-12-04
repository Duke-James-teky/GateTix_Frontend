import { useCallback, useEffect, useRef, useState } from "react";
import { Ticket } from "lucide-react";
import "../../styles/splash.css";

/**
 * The GateTix entrance.
 *
 * 0–2s  the brand lockup assembles out of the dark
 * 2–4s  "Your event world, in one place."
 * 4–6s  "Discover. Book. Experience." and the promises that rotate under it
 *
 * Every colour comes from the site brand tokens (violet, deep violet,
 * lavender, white) and the logo is the shared lockup, so the entrance is
 * unmistakably the same brand as the navbar and the rest of the product.
 *
 * It is a fixed overlay, so the app keeps loading underneath and nothing
 * waits on it. It plays once per browser session, never on internal
 * navigation, and reduced-motion visitors get the finished composition held
 * still instead of the animation.
 */

const SESSION_KEY = "gatetix.intro.seen";
const PHASE_MS = 2000;
const PROMISE_MS = 1500;
const EXIT_MS = 620;
const STATIC_MS = 4600;

const WORDMARK = "GateTix".split("");
const ACCENT_FROM = 4; // "Gate" is white, "Tix" is lavender, as in the logo

const PROMISES = [
  "Concerts in Lagos",
  "Festivals in Port Harcourt",
  "Marathons on Bonny Island",
  "Comedy in Abuja",
  "Community in Enugu",
];

function introAllowed() {
  if (typeof window === "undefined") return false;

  try {
    if (window.sessionStorage.getItem(SESSION_KEY)) return false;
  } catch {
    /* private mode: fall through and show it */
  }

  return true;
}

function prefersReducedMotion() {
  if (typeof window === "undefined") return false;
  return Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
}

function rememberSeen() {
  try {
    window.sessionStorage.setItem(SESSION_KEY, "1");
  } catch {
    /* nothing to do */
  }
}

export default function SplashScreen() {
  const [visible, setVisible] = useState(introAllowed);
  const [phase, setPhase] = useState(0);
  const [promise, setPromise] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [reduced] = useState(prefersReducedMotion);
  const timers = useRef([]);

  const finish = useCallback(() => {
    setLeaving(true);
    timers.current.push(window.setTimeout(() => setVisible(false), EXIT_MS));
  }, []);

  useEffect(() => {
    if (!visible) return undefined;

    rememberSeen();

    if (reduced) {
      // Reduced motion still gets the entrance, just held still for a moment:
      // the finished composition and a quick exit.
      timers.current.push(window.setTimeout(finish, STATIC_MS));
    } else {
      timers.current.push(
        window.setTimeout(() => setPhase(1), PHASE_MS),
        window.setTimeout(() => setPhase(2), PHASE_MS * 2),
        window.setTimeout(finish, PHASE_MS * 3),
      );
    }

    return () => {
      timers.current.forEach((timer) => window.clearTimeout(timer));
      timers.current = [];
    };
  }, [visible, finish, reduced]);

  useEffect(() => {
    if (!visible || reduced) return undefined;

    const timer = window.setInterval(() => {
      setPromise((index) => (index + 1) % PROMISES.length);
    }, PROMISE_MS);

    return () => window.clearInterval(timer);
  }, [visible, reduced]);

  function handleSkip() {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div
      className={`splash splash-phase-${phase}${leaving ? " is-leaving" : ""}${
        reduced ? " is-static" : ""
      }`}
      role="presentation"
      aria-live="polite"
    >
      <div className="splash-aurora" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>

      <div className="splash-stars" aria-hidden="true">
        {Array.from({ length: 22 }).map((_, index) => (
          <span key={index} style={{ "--i": index }} />
        ))}
      </div>

      <div className="splash-halo" aria-hidden="true" />

      <div className="splash-orbit splash-orbit-a" aria-hidden="true">
        <span />
      </div>
      <div className="splash-orbit splash-orbit-b" aria-hidden="true">
        <span />
      </div>

      <div className="splash-stage">
        <div className="brand brand-lg splash-brand">
          <span className="brand-mark splash-mark" aria-hidden="true">
            <Ticket strokeWidth={2} />
          </span>
          <span className="splash-wordmark" role="img" aria-label="GateTix">
            {WORDMARK.map((letter, index) => (
              <span
                key={`${letter}-${index}`}
                className={`splash-letter${index >= ACCENT_FROM ? " is-accent" : ""}`}
                style={{ "--i": index }}
                aria-hidden="true"
              >
                {letter}
              </span>
            ))}
          </span>
        </div>

        <span className="splash-rule" aria-hidden="true" />

        <p className={`splash-line${phase >= 1 ? " is-in" : ""}`}>
          Your event world, <em>in one place.</em>
        </p>

        <p className={`splash-tagline${phase >= 2 ? " is-in" : ""}`}>
          <span>Discover.</span>
          <span>Book.</span>
          <span>Experience.</span>
        </p>

        <p
          className={`splash-promise${phase >= 1 ? " is-in" : ""}`}
          key={PROMISES[promise]}
        >
          <span className="splash-promise-dot" aria-hidden="true" />
          {PROMISES[promise]}
        </p>
      </div>

      <div className="splash-progress" aria-hidden="true">
        <span />
      </div>

      <button type="button" className="splash-skip" onClick={handleSkip}>
        Skip intro
      </button>
    </div>
  );
}
