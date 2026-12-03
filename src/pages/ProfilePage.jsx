import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BadgeCheck,
  Camera,
  Mail,
  Save,
  ShieldCheck,
  Ticket,
  User,
} from "lucide-react";
import usePageTitle from "../hooks/usePageTitle";
import { useAuth } from "../context/useAuth";
import { userService } from "../services/gateTix";
import { readErrorMessage } from "../services/api";
import { initials } from "../utils/format";

export default function ProfilePage() {
  usePageTitle("Profile");
  const { user, refreshUser } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [avatarPreview, setAvatarPreview] = useState("");
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarProgress, setAvatarProgress] = useState(0);
  const avatarInput = useRef(null);

  async function handleAvatar(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setError("");
    setSuccess("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Choose a JPEG, PNG or WebP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("The profile picture must be 5 MB or smaller.");
      return;
    }

    const preview = URL.createObjectURL(file);
    setAvatarPreview(preview);
    setAvatarBusy(true);
    setAvatarProgress(0);
    try {
      await userService.uploadAvatar(file, (progressEvent) => {
        if (progressEvent.total) {
          setAvatarProgress(Math.round((progressEvent.loaded / progressEvent.total) * 100));
        }
      });
      await refreshUser();
      setSuccess("Profile picture updated.");
    } catch (err) {
      setAvatarPreview("");
      setError(readErrorMessage(err));
    } finally {
      setAvatarBusy(false);
      setAvatarProgress(0);
      URL.revokeObjectURL(preview);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);
    try {
      await userService.update({ name: name.trim() });
      await refreshUser();
      setSuccess("Profile updated.");
    } catch (err) {
      setError(readErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="dash-page">
      <header className="dash-page-head">
        <div>
          <span className="dash-eyebrow">YOUR ACCOUNT</span>
          <h1>Profile</h1>
          <p>The details on your GateTix account.</p>
        </div>
        <Link to="/settings" className="dash-outline-button">
          Account settings <ArrowRight size={16} />
        </Link>
      </header>

      {error && (
        <div className="dash-alert dash-alert-error" role="alert">
          <div>
            <strong>Profile could not be saved.</strong>
            <span>{error}</span>
          </div>
        </div>
      )}
      {success && (
        <div className="dash-alert dash-alert-success" role="status">
          <div>
            <strong>{success}</strong>
          </div>
        </div>
      )}

      <div className="dash-profile-grid">
        <section className="dash-card dash-profile-card">
          <div className="dash-profile-head">
            <div className="dash-avatar-edit">
              {avatarPreview || user?.avatar_url ? (
                <img
                  src={avatarPreview || user.avatar_url}
                  alt={`${user?.name || "Your"} profile picture`}
                  className="dash-profile-avatar"
                />
              ) : (
                <span className="dash-profile-avatar dash-avatar-fallback">
                  {initials(user?.name)}
                </span>
              )}
              <button
                type="button"
                className="dash-avatar-edit-button"
                onClick={() => avatarInput.current?.click()}
                disabled={avatarBusy}
              >
                <Camera size={14} /> {avatarBusy ? "Uploading…" : "Change photo"}
              </button>
              <input
                ref={avatarInput}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatar}
                hidden
              />
              {avatarBusy && (
                <span className="dash-avatar-progress" aria-live="polite">
                  <span style={{ width: `${avatarProgress}%` }} />
                </span>
              )}
            </div>
            <div>
              <h2>{user?.name}</h2>
              <p>{user?.email}</p>
              <span className="dash-pill dash-pill-purple">
                {user?.role === "organiser" ? "Organiser" : user?.role === "admin" ? "Admin" : "Attendee"}
              </span>
            </div>
          </div>
          <p className="dash-avatar-hint">
            JPEG, PNG or WebP, up to 5 MB. Your picture appears across GateTix.
          </p>

          <dl className="dash-profile-list">
            <div>
              <dt>
                <Mail size={15} /> Email
              </dt>
              <dd>{user?.email}</dd>
            </div>
            <div>
              <dt>
                <ShieldCheck size={15} /> Email status
              </dt>
              <dd>
                {user?.is_email_verified ? (
                  <span className="dash-pill dash-pill-green">
                    <BadgeCheck size={13} /> Verified
                  </span>
                ) : (
                  <span className="dash-pill dash-pill-amber">Not verified</span>
                )}
              </dd>
            </div>
            <div>
              <dt>
                <User size={15} /> Account
              </dt>
              <dd>#{user?.id}</dd>
            </div>
          </dl>

          <div className="dash-profile-actions">
            <Link to="/my-tickets" className="dash-outline-button">
              <Ticket size={15} /> My tickets
            </Link>
            <Link to="/orders" className="dash-outline-button">
              Orders & payments <ArrowRight size={15} />
            </Link>
          </div>
        </section>

        <section className="dash-card dash-profile-form-card">
          <h2>Edit your details</h2>
          <p className="dash-muted">This name appears on your tickets at the gate.</p>
          <form className="dash-form" onSubmit={handleSubmit}>
            <label className="dash-field">
              <span>Full name</span>
              <input
                className="dash-input"
                value={name}
                onChange={(event) => setName(event.target.value)}
                minLength={2}
                maxLength={100}
                required
              />
            </label>
            <label className="dash-field">
              <span>Email address</span>
              <input className="dash-input" value={user?.email || ""} disabled />
              <small>Email changes are not available from the dashboard.</small>
            </label>
            <button type="submit" className="dash-primary-button" disabled={saving || name.trim() === user?.name}>
              <Save size={16} /> {saving ? "Saving…" : "Save changes"}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
