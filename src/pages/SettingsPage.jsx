import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bell, KeyRound, LogOut, ShieldAlert, User } from "lucide-react";
import usePageTitle from "../hooks/usePageTitle";
import { useAuth } from "../context/useAuth";
import { userService } from "../services/gateTix";
import { readErrorMessage } from "../services/api";

export default function SettingsPage() {
  usePageTitle("Settings");
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [passwords, setPasswords] = useState({ current: "", next: "", confirm: "" });
  const [saving, setSaving] = useState(false);
  const [eventEmailUpdates, setEventEmailUpdates] = useState(Boolean(user?.event_email_updates));
  const [savingEmailPreference, setSavingEmailPreference] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [deactivatePassword, setDeactivatePassword] = useState("");
  const [deactivating, setDeactivating] = useState(false);

  useEffect(() => {
    setEventEmailUpdates(Boolean(user?.event_email_updates));
  }, [user?.event_email_updates]);

  async function handleEventEmailPreferenceChange(event) {
    const enabled = event.target.checked;
    setError("");
    setSuccess("");
    setSavingEmailPreference(true);
    try {
      const updated = await userService.update({ event_email_updates: enabled });
      setEventEmailUpdates(Boolean(updated.event_email_updates));
      setSuccess(
        enabled
          ? "Event announcement emails are now enabled for events you register for."
          : "Event announcement emails are now switched off.",
      );
    } catch (err) {
      setEventEmailUpdates(!enabled);
      setError(readErrorMessage(err));
    } finally {
      setSavingEmailPreference(false);
    }
  }

  async function handlePasswordChange(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (passwords.next !== passwords.confirm) {
      setError("The new passwords do not match.");
      return;
    }
    setSaving(true);
    try {
      await userService.update({
        current_password: passwords.current,
        new_password: passwords.next,
      });
      setSuccess("Password updated. Use your new password the next time you sign in.");
      setPasswords({ current: "", next: "", confirm: "" });
    } catch (err) {
      setError(readErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleDeactivate(event) {
    event.preventDefault();
    if (!window.confirm("Deactivate your GateTix account? You will be signed out.")) return;
    setError("");
    setDeactivating(true);
    try {
      await userService.deactivate({ password: deactivatePassword });
      await logout();
      navigate("/");
    } catch (err) {
      setError(readErrorMessage(err));
    } finally {
      setDeactivating(false);
    }
  }

  return (
    <div className="dash-page">
      <header className="dash-page-head">
        <div>
          <span className="dash-eyebrow">YOUR ACCOUNT</span>
          <h1>Settings</h1>
          <p>Manage your password, notifications and account.</p>
        </div>
        <Link to="/profile" className="dash-outline-button">
          <User size={16} /> View profile
        </Link>
      </header>

      {error && (
        <div className="dash-alert dash-alert-error" role="alert">
          <div>
            <strong>That did not work.</strong>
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

      <div className="dash-settings-grid">
        <section className="dash-card dash-profile-form-card">
          <h2>
            <KeyRound size={18} /> Change password
          </h2>
          <p className="dash-muted">Use at least 8 characters with a letter and a number.</p>
          <form className="dash-form" onSubmit={handlePasswordChange}>
            <label className="dash-field">
              <span>Current password</span>
              <input
                className="dash-input"
                type="password"
                autoComplete="current-password"
                value={passwords.current}
                onChange={(event) => setPasswords({ ...passwords, current: event.target.value })}
                required
              />
            </label>
            <label className="dash-field">
              <span>New password</span>
              <input
                className="dash-input"
                type="password"
                autoComplete="new-password"
                minLength={8}
                value={passwords.next}
                onChange={(event) => setPasswords({ ...passwords, next: event.target.value })}
                required
              />
            </label>
            <label className="dash-field">
              <span>Confirm new password</span>
              <input
                className="dash-input"
                type="password"
                autoComplete="new-password"
                minLength={8}
                value={passwords.confirm}
                onChange={(event) => setPasswords({ ...passwords, confirm: event.target.value })}
                required
              />
            </label>
            <button type="submit" className="dash-primary-button" disabled={saving}>
              {saving ? "Updating…" : "Update password"}
            </button>
          </form>
        </section>

        <div className="dash-settings-side">
          <section className="dash-card">
            <h2>
              <Bell size={18} /> Notifications
            </h2>
            <p className="dash-muted">Ticket confirmations, payment receipts and event updates arrive in your GateTix inbox. Event announcement emails are optional.</p>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={eventEmailUpdates}
                disabled={savingEmailPreference}
                onChange={handleEventEmailPreferenceChange}
              />
              Receive event announcement emails for events I register for
            </label>
            <p className="dash-muted">Only organisers of events you have registered for can send these updates. You can switch email updates off here at any time; your in-app notifications remain available.</p>
            <Link to="/notifications" className="dash-outline-button">
              Open notification centre
            </Link>
          </section>

          <section className="dash-card dash-danger-card">
            <h2>
              <ShieldAlert size={18} /> Deactivate account
            </h2>
            <p className="dash-muted">
              Your account will be deactivated and sessions revoked. Orders, tickets and payment history are kept.
            </p>
            <form className="dash-form" onSubmit={handleDeactivate}>
              <label className="dash-field">
                <span>Confirm your password</span>
                <input
                  className="dash-input"
                  type="password"
                  autoComplete="current-password"
                  value={deactivatePassword}
                  onChange={(event) => setDeactivatePassword(event.target.value)}
                  required
                />
              </label>
              <button type="submit" className="dash-danger-button" disabled={deactivating}>
                <LogOut size={16} /> {deactivating ? "Deactivating…" : "Deactivate my account"}
              </button>
            </form>
          </section>

          <p className="dash-muted dash-settings-note">Signed in as {user?.email}</p>
        </div>
      </div>
    </div>
  );
}
