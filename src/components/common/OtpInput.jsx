import { useEffect, useRef } from "react";

/**
 * Six single-digit boxes that behave like one code field.
 *
 * - Typing advances to the next box; Backspace steps back.
 * - Pasting anywhere fills every box with the digits in the clipboard.
 * - The first box advertises `one-time-code` so mobile keyboards offer the
 *   code from the notification.
 */
export default function OtpInput({
  value = "",
  onChange,
  onComplete,
  disabled = false,
  length = 6,
  label = "Six-digit verification code",
  autoFocus = false,
  id = "otp",
}) {
  const inputs = useRef([]);
  const digits = Array.from({ length }, (_, index) => value[index] || "");

  useEffect(() => {
    if (autoFocus && inputs.current[0]) {
      inputs.current[0].focus();
    }
  }, [autoFocus]);

  function commit(next) {
    const code = next.join("").slice(0, length);
    onChange?.(code);

    if (code.length === length) {
      onComplete?.(code);
    }
  }

  function handleChange(index, raw) {
    const typed = raw.replace(/\D/g, "");

    if (!typed) {
      const next = [...digits];
      next[index] = "";
      commit(next);
      return;
    }

    const next = [...digits];

    // A very fast paste can land in a single box; spread it out.
    typed.split("").forEach((digit, offset) => {
      const target = index + offset;
      if (target < length) next[target] = digit;
    });

    commit(next);

    const focusIndex = Math.min(index + typed.length, length - 1);
    inputs.current[focusIndex]?.focus();
  }

  function handlePaste(index, event) {
    const pasted = event.clipboardData?.getData("text") || "";
    const onlyDigits = pasted.replace(/\D/g, "");

    if (!onlyDigits) return;

    event.preventDefault();

    const next = [...digits];
    onlyDigits
      .slice(0, length)
      .split("")
      .forEach((digit, offset) => {
        const target = index + offset;
        if (target < length) next[target] = digit;
      });

    commit(next);
    inputs.current[Math.min(index + onlyDigits.length, length - 1)]?.focus();
  }

  function handleKeyDown(index, event) {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      event.preventDefault();
      const next = [...digits];
      next[index - 1] = "";
      commit(next);
      inputs.current[index - 1]?.focus();
    }

    if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      inputs.current[index - 1]?.focus();
    }

    if (event.key === "ArrowRight" && index < length - 1) {
      event.preventDefault();
      inputs.current[index + 1]?.focus();
    }
  }

  return (
    <div className="otp-field">
      <span className="otp-label" id={`${id}-label`}>
        {label}
      </span>
      <div
        className="otp-inputs"
        role="group"
        aria-labelledby={`${id}-label`}
        onPaste={(event) => handlePaste(0, event)}
      >
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(node) => {
              inputs.current[index] = node;
            }}
            className={`otp-digit${digit ? " is-filled" : ""}`}
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={1}
            autoComplete={index === 0 ? "one-time-code" : "off"}
            aria-label={`Digit ${index + 1} of ${length}`}
            value={digit}
            disabled={disabled}
            onChange={(event) => handleChange(index, event.target.value)}
            onKeyDown={(event) => handleKeyDown(index, event)}
            onFocus={(event) => event.target.select()}
          />
        ))}
      </div>
      <p className="otp-hint">
        Paste the whole code, or type it one digit at a time.
      </p>
    </div>
  );
}
