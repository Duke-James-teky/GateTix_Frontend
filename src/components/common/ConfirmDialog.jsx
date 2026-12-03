import { useState } from "react";
import Modal from "./Modal";
import { Spinner } from "./States";

export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "danger",
  onConfirm,
  onClose,
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function handleConfirm() {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      setError(err?.userMessage || err?.message || "That action could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={busy ? () => {} : onClose}
      title={title}
      size="sm"
      footer={
        <>
          <button type="button" className="button button-ghost" onClick={onClose} disabled={busy}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`button ${tone === "danger" ? "button-danger" : "button-primary"}`}
            onClick={handleConfirm}
            disabled={busy}
          >
            {busy ? <Spinner size={15} /> : null} {confirmLabel}
          </button>
        </>
      }
    >
      <p className="muted confirm-copy">{description}</p>
      {error && <div className="alert alert-error">{error}</div>}
    </Modal>
  );
}
