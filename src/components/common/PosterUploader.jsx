import { useRef, useState } from "react";
import { ImagePlus, Trash2, Upload } from "lucide-react";
import { Spinner } from "./States";
import Alert from "./Alert";

const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];

export default function PosterUploader({ imageUrl, onUpload, onRemove, disabled = false }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [preview, setPreview] = useState(null);

  function pick(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setError(null);
    if (!ACCEPTED.includes(file.type)) {
      setError("Choose a JPEG, PNG or WebP image.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("The image must be 5 MB or smaller.");
      return;
    }

    setPreview(URL.createObjectURL(file));
    upload(file);
  }

  async function upload(file) {
    setBusy(true);
    try {
      await onUpload(file);
      setPreview(null);
    } catch (err) {
      setPreview(null);
      setError(err?.userMessage || err?.message || "The image could not be uploaded.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    setError(null);
    try {
      await onRemove();
    } catch (err) {
      setError(err?.userMessage || err?.message || "The image could not be removed.");
    } finally {
      setBusy(false);
    }
  }

  const shown = preview || imageUrl;

  return (
    <div className="poster-uploader">
      <div className="poster-preview">
        {shown ? (
          <img src={shown} alt="Event poster preview" />
        ) : (
          <div className="poster-placeholder">
            <ImagePlus size={28} />
            <span>No poster yet</span>
          </div>
        )}
        {busy && (
          <div className="poster-busy">
            <Spinner size={22} />
            <span>Uploading…</span>
          </div>
        )}
      </div>

      <div className="poster-controls">
        <p className="field-hint">JPEG, PNG or WebP · up to 5 MB · portrait posters look best.</p>
        <div className="poster-buttons">
          <button
            type="button"
            className="button button-ghost button-small"
            onClick={() => inputRef.current?.click()}
            disabled={busy || disabled}
          >
            <Upload size={15} /> {imageUrl ? "Replace poster" : "Upload poster"}
          </button>
          {imageUrl && (
            <button
              type="button"
              className="button button-subtle button-small"
              onClick={remove}
              disabled={busy || disabled}
            >
              <Trash2 size={15} /> Remove
            </button>
          )}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={pick}
          hidden
        />
        {error && <Alert tone="error">{error}</Alert>}
      </div>
    </div>
  );
}
