import React, { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Calendar,
  Megaphone,
  Save,
  Shield,
  Trash2,
  Upload,
  UserPlus,
} from 'lucide-react';
import { ADMIN_ROLES, canPerform, getRoleLabel } from '../permissions';
import {
  removeAdminUser,
  saveSiteSetting,
  uploadValidatedImage,
  upsertAdminUser,
} from '../api';

export default function SettingsView({
  role,
  currentUserEmail,
  generalSettings,
  liveEvent,
  adminUsers,
  onToast,
}) {
  const queryClient = useQueryClient();
  const canWriteSettings = canPerform(role, 'settings.write');
  const canManageRoles = canPerform(role, 'roles.manage');

  const [siteDraft, setSiteDraft] = useState(generalSettings);
  const [eventDraft, setEventDraft] = useState(liveEvent);
  const [savingSite, setSavingSite] = useState(false);
  const [savingEvent, setSavingEvent] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  // Super Admin Role management form
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminRole, setNewAdminRole] = useState('editor');
  const [savingRole, setSavingRole] = useState(false);

  useEffect(() => {
    setSiteDraft(generalSettings);
  }, [generalSettings]);

  useEffect(() => {
    setEventDraft(liveEvent);
  }, [liveEvent]);

  const handleSaveGeneral = async (e) => {
    e.preventDefault();
    if (!canWriteSettings) return;
    setSavingSite(true);
    try {
      await saveSiteSetting('general_settings', siteDraft, 'General Website Settings');
      queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
      queryClient.invalidateQueries({ queryKey: ['public-settings'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
      queryClient.invalidateQueries({ queryKey: ['admin-notifications'] });
      onToast('General website settings saved and synced live.');
    } catch (err) {
      onToast(err?.message || 'Failed to save settings', true);
    } finally {
      setSavingSite(false);
    }
  };

  const handleSaveLiveEvent = async (e) => {
    e.preventDefault();
    if (!canWriteSettings) return;
    setSavingEvent(true);
    try {
      await saveSiteSetting('live_event', eventDraft, 'Chennai Live Event');
      queryClient.invalidateQueries({ queryKey: ['admin-live-event'] });
      queryClient.invalidateQueries({ queryKey: ['public-live-event'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
      onToast('Live event details updated across the public website.');
    } catch (err) {
      onToast(err?.message || 'Failed to save live event', true);
    } finally {
      setSavingEvent(false);
    }
  };

  const handleUploadBrandAsset = async (file, field) => {
    if (!file || !canWriteSettings) return;
    setUploadingLogo(true);
    try {
      const { publicUrl } = await uploadValidatedImage(file, {
        bucket: 'media',
        folder: 'homepage',
        altText: field,
      });
      setSiteDraft((p) => ({ ...p, [field]: publicUrl }));
      queryClient.invalidateQueries({ queryKey: ['admin-media'] });
      onToast('Brand image uploaded.');
    } catch (err) {
      onToast(err?.message || 'Upload failed', true);
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleAddOrUpdateAdmin = async (e) => {
    e.preventDefault();
    if (!canManageRoles) return;
    if (!newAdminEmail.trim()) {
      onToast('Admin email address is required.', true);
      return;
    }
    setSavingRole(true);
    try {
      await upsertAdminUser({
        email: newAdminEmail,
        fullName: newAdminName,
        role: newAdminRole,
        isActive: true,
      });
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
      onToast(`Authorized ${newAdminEmail.trim()} as ${getRoleLabel(newAdminRole)}.`);
      setNewAdminEmail('');
      setNewAdminName('');
      setNewAdminRole('editor');
    } catch (err) {
      onToast(err?.message || 'Failed to update admin role', true);
    } finally {
      setSavingRole(false);
    }
  };

  const handleChangeRole = async (member, nextRole) => {
    if (!canManageRoles) return;
    if (
      member.email.toLowerCase() === (currentUserEmail || '').toLowerCase() &&
      nextRole !== 'super_admin'
    ) {
      onToast('You cannot downgrade your own Super Admin role.', true);
      return;
    }
    try {
      await upsertAdminUser({
        email: member.email,
        fullName: member.full_name,
        role: nextRole,
        isActive: member.is_active !== false,
      });
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
      onToast(`Updated role for ${member.email} to ${getRoleLabel(nextRole)}.`);
    } catch (err) {
      onToast(err?.message || 'Failed to change role', true);
    }
  };

  const handleRemoveAdmin = async (member) => {
    if (!canManageRoles) return;
    if (member.email.toLowerCase() === (currentUserEmail || '').toLowerCase()) {
      onToast('You cannot remove your own active Super Admin account.', true);
      return;
    }
    if (!window.confirm(`Revoke admin access for ${member.email}?`)) return;
    try {
      await removeAdminUser(member.email);
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
      onToast(`Revoked admin access for ${member.email}.`);
    } catch (err) {
      onToast(err?.message || 'Failed to remove admin', true);
    }
  };

  return (
    <div className="adm-stack">
      {/* 1. General Website Settings */}
      <form className="adm-card" onSubmit={handleSaveGeneral}>
        <div className="adm-card__head">
          <div>
            <h2 className="adm-card__title">General Website Settings</h2>
            <p className="adm-card__sub">
              Brand identity, contact details, social URLs, announcement bar, and maintenance mode.
            </p>
          </div>
          {canWriteSettings && (
            <button type="submit" className="adm-btn adm-btn--gold" disabled={savingSite}>
              <Save size={15} />
              <span>{savingSite ? 'Saving...' : 'Save Settings'}</span>
            </button>
          )}
        </div>

        <div className="adm-grid-2">
          <div className="adm-field">
            <label className="adm-label">Website Name</label>
            <input
              type="text"
              disabled={!canWriteSettings}
              className="adm-input"
              value={siteDraft.siteName || ''}
              onChange={(e) => setSiteDraft((p) => ({ ...p, siteName: e.target.value }))}
            />
          </div>

          <div className="adm-field">
            <label className="adm-label">Business Hours</label>
            <input
              type="text"
              disabled={!canWriteSettings}
              className="adm-input"
              value={siteDraft.businessHours || ''}
              onChange={(e) => setSiteDraft((p) => ({ ...p, businessHours: e.target.value }))}
            />
          </div>

          <div className="adm-field">
            <label className="adm-label">Website Logo URL</label>
            <div className="adm-upload-row">
              <input
                type="text"
                disabled={!canWriteSettings}
                className="adm-input"
                value={siteDraft.logoUrl || ''}
                onChange={(e) => setSiteDraft((p) => ({ ...p, logoUrl: e.target.value }))}
              />
              {canWriteSettings && (
                <label className="adm-btn adm-btn--outline adm-upload-btn">
                  <Upload size={14} />
                  <span>{uploadingLogo ? '...' : 'Upload'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploadingLogo}
                    onChange={(e) => handleUploadBrandAsset(e.target.files?.[0], 'logoUrl')}
                  />
                </label>
              )}
            </div>
          </div>

          <div className="adm-field">
            <label className="adm-label">Favicon URL</label>
            <input
              type="text"
              disabled={!canWriteSettings}
              className="adm-input"
              value={siteDraft.faviconUrl || ''}
              onChange={(e) => setSiteDraft((p) => ({ ...p, faviconUrl: e.target.value }))}
            />
          </div>

          <div className="adm-field">
            <label className="adm-label">Contact Email</label>
            <input
              type="email"
              disabled={!canWriteSettings}
              className="adm-input"
              value={siteDraft.contactEmail || ''}
              onChange={(e) => setSiteDraft((p) => ({ ...p, contactEmail: e.target.value }))}
              placeholder="hello@akthegamechanger.com"
            />
          </div>

          <div className="adm-field">
            <label className="adm-label">Contact Phone</label>
            <input
              type="tel"
              disabled={!canWriteSettings}
              className="adm-input"
              value={siteDraft.contactPhone || ''}
              onChange={(e) => setSiteDraft((p) => ({ ...p, contactPhone: e.target.value }))}
              placeholder="+91 98765 43210"
            />
          </div>

          <div className="adm-field">
            <label className="adm-label">Business Address</label>
            <input
              type="text"
              disabled={!canWriteSettings}
              className="adm-input"
              value={siteDraft.businessAddress || ''}
              onChange={(e) => setSiteDraft((p) => ({ ...p, businessAddress: e.target.value }))}
            />
          </div>

          <div className="adm-field">
            <label className="adm-label">YouTube Channel URL</label>
            <input
              type="url"
              disabled={!canWriteSettings}
              className="adm-input"
              value={siteDraft.youtubeUrl || ''}
              onChange={(e) => setSiteDraft((p) => ({ ...p, youtubeUrl: e.target.value }))}
            />
          </div>

          <div className="adm-field">
            <label className="adm-label">Instagram URL</label>
            <input
              type="url"
              disabled={!canWriteSettings}
              className="adm-input"
              value={siteDraft.instagramUrl || ''}
              onChange={(e) => setSiteDraft((p) => ({ ...p, instagramUrl: e.target.value }))}
              placeholder="https://instagram.com/..."
            />
          </div>

          <div className="adm-field">
            <label className="adm-label">LinkedIn URL</label>
            <input
              type="url"
              disabled={!canWriteSettings}
              className="adm-input"
              value={siteDraft.linkedinUrl || ''}
              onChange={(e) => setSiteDraft((p) => ({ ...p, linkedinUrl: e.target.value }))}
              placeholder="https://linkedin.com/in/..."
            />
          </div>

          <div className="adm-field">
            <label className="adm-label">Footer Tagline</label>
            <input
              type="text"
              disabled={!canWriteSettings}
              className="adm-input"
              value={siteDraft.footerTagline || ''}
              onChange={(e) => setSiteDraft((p) => ({ ...p, footerTagline: e.target.value }))}
            />
          </div>

          <div className="adm-field">
            <label className="adm-label">Footer Copyright</label>
            <input
              type="text"
              disabled={!canWriteSettings}
              className="adm-input"
              value={siteDraft.copyright || ''}
              onChange={(e) => setSiteDraft((p) => ({ ...p, copyright: e.target.value }))}
            />
          </div>
        </div>

        <div className="adm-field" style={{ marginTop: 12 }}>
          <label className="adm-label">Footer Brand Vision</label>
          <textarea
            rows="2"
            disabled={!canWriteSettings}
            className="adm-input"
            value={siteDraft.footerVision || ''}
            onChange={(e) => setSiteDraft((p) => ({ ...p, footerVision: e.target.value }))}
          />
        </div>

        {/* Announcement & Maintenance Controls */}
        <div className="adm-grid-2" style={{ marginTop: 18 }}>
          <div className="adm-subcard">
            <div className="adm-row-gap-sm" style={{ marginBottom: 10 }}>
              <Megaphone size={16} className="adm-gold-icon" />
              <strong>Top Announcement Bar</strong>
            </div>
            <label className="adm-checkbox">
              <input
                type="checkbox"
                disabled={!canWriteSettings}
                checked={Boolean(siteDraft.announcementEnabled)}
                onChange={(e) =>
                  setSiteDraft((p) => ({ ...p, announcementEnabled: e.target.checked }))
                }
              />
              <span>Display live announcement banner above navigation</span>
            </label>
            <div className="adm-field" style={{ marginTop: 10 }}>
              <input
                type="text"
                disabled={!canWriteSettings}
                className="adm-input"
                value={siteDraft.announcementText || ''}
                onChange={(e) =>
                  setSiteDraft((p) => ({ ...p, announcementText: e.target.value }))
                }
                placeholder="e.g. Early-bird seats open for Chennai Live Event — 26 Jan 2027"
              />
            </div>
          </div>

          <div className="adm-subcard">
            <div className="adm-row-gap-sm" style={{ marginBottom: 10 }}>
              <AlertTriangle size={16} className="adm-gold-icon" />
              <strong>Website Maintenance Mode</strong>
            </div>
            <label className="adm-checkbox">
              <input
                type="checkbox"
                disabled={!canWriteSettings}
                checked={Boolean(siteDraft.maintenanceMode)}
                onChange={(e) =>
                  setSiteDraft((p) => ({ ...p, maintenanceMode: e.target.checked }))
                }
              />
              <span>Enable maintenance screen for public visitors (/admin stays accessible)</span>
            </label>
            <div className="adm-field" style={{ marginTop: 10 }}>
              <input
                type="text"
                disabled={!canWriteSettings}
                className="adm-input"
                value={siteDraft.maintenanceMessage || ''}
                onChange={(e) =>
                  setSiteDraft((p) => ({ ...p, maintenanceMessage: e.target.value }))
                }
              />
            </div>
          </div>
        </div>
      </form>

      {/* 2. Chennai Live Event Configuration */}
      <form className="adm-card" onSubmit={handleSaveLiveEvent}>
        <div className="adm-card__head">
          <div className="adm-row-gap-sm">
            <Calendar size={17} className="adm-gold-icon" />
            <div>
              <h2 className="adm-card__title">Live Event Details Modal</h2>
              <p className="adm-card__sub">Controls the live event popup details shown on the website.</p>
            </div>
          </div>
          {canWriteSettings && (
            <button type="submit" className="adm-btn adm-btn--dark" disabled={savingEvent}>
              <Save size={14} />
              <span>{savingEvent ? 'Saving...' : 'Save Event Details'}</span>
            </button>
          )}
        </div>

        <div className="adm-grid-2">
          <div className="adm-field">
            <label className="adm-label">Event Title</label>
            <input
              type="text"
              disabled={!canWriteSettings}
              className="adm-input"
              value={eventDraft.title || ''}
              onChange={(e) => setEventDraft((p) => ({ ...p, title: e.target.value }))}
            />
          </div>
          <div className="adm-field">
            <label className="adm-label">Edition / Badge</label>
            <input
              type="text"
              disabled={!canWriteSettings}
              className="adm-input"
              value={eventDraft.edition || ''}
              onChange={(e) => setEventDraft((p) => ({ ...p, edition: e.target.value }))}
            />
          </div>
          <div className="adm-field">
            <label className="adm-label">Date</label>
            <input
              type="text"
              disabled={!canWriteSettings}
              className="adm-input"
              value={eventDraft.dateDisplay || ''}
              onChange={(e) => setEventDraft((p) => ({ ...p, dateDisplay: e.target.value }))}
            />
          </div>
          <div className="adm-field">
            <label className="adm-label">Time</label>
            <input
              type="text"
              disabled={!canWriteSettings}
              className="adm-input"
              value={eventDraft.timeDisplay || ''}
              onChange={(e) => setEventDraft((p) => ({ ...p, timeDisplay: e.target.value }))}
            />
          </div>
          <div className="adm-field">
            <label className="adm-label">Language</label>
            <input
              type="text"
              disabled={!canWriteSettings}
              className="adm-input"
              value={eventDraft.language || ''}
              onChange={(e) => setEventDraft((p) => ({ ...p, language: e.target.value }))}
            />
          </div>
          <div className="adm-field">
            <label className="adm-label">Venue</label>
            <input
              type="text"
              disabled={!canWriteSettings}
              className="adm-input"
              value={eventDraft.venue || ''}
              onChange={(e) => setEventDraft((p) => ({ ...p, venue: e.target.value }))}
            />
          </div>
          <div className="adm-field">
            <label className="adm-label">CTA Button Label</label>
            <input
              type="text"
              disabled={!canWriteSettings}
              className="adm-input"
              value={eventDraft.ctaLabel || ''}
              onChange={(e) => setEventDraft((p) => ({ ...p, ctaLabel: e.target.value }))}
            />
          </div>
          <div className="adm-field">
            <label className="adm-label">Eyebrow Text</label>
            <input
              type="text"
              disabled={!canWriteSettings}
              className="adm-input"
              value={eventDraft.eyebrow || ''}
              onChange={(e) => setEventDraft((p) => ({ ...p, eyebrow: e.target.value }))}
            />
          </div>
        </div>
        <div className="adm-field" style={{ marginTop: 12 }}>
          <label className="adm-label">Event Description</label>
          <textarea
            rows="2"
            disabled={!canWriteSettings}
            className="adm-input"
            value={eventDraft.description || ''}
            onChange={(e) => setEventDraft((p) => ({ ...p, description: e.target.value }))}
          />
        </div>
      </form>

      {/* 3. Super Admin Role Management (RBAC) */}
      <div className="adm-card">
        <div className="adm-card__head">
          <div className="adm-row-gap-sm">
            <Shield size={17} className="adm-gold-icon" />
            <div>
              <h2 className="adm-card__title">Admin Team &amp; Role Permissions (RBAC)</h2>
              <p className="adm-card__sub">
                Enforced via Supabase PostgreSQL RLS. Authorized Google emails can sign in directly
                using Continue with Google.
              </p>
            </div>
          </div>
        </div>

        {canManageRoles && (
          <form className="adm-role-form" onSubmit={handleAddOrUpdateAdmin}>
            <input
              type="email"
              className="adm-input"
              placeholder="Authorized Google email address"
              value={newAdminEmail}
              onChange={(e) => setNewAdminEmail(e.target.value)}
            />
            <input
              type="text"
              className="adm-input"
              placeholder="Full Name"
              value={newAdminName}
              onChange={(e) => setNewAdminName(e.target.value)}
            />
            <select
              className="adm-select"
              value={newAdminRole}
              onChange={(e) => setNewAdminRole(e.target.value)}
            >
              {ADMIN_ROLES.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.label}
                </option>
              ))}
            </select>
            <button type="submit" className="adm-btn adm-btn--gold" disabled={savingRole}>
              <UserPlus size={14} />
              <span>{savingRole ? 'Saving...' : 'Grant Role'}</span>
            </button>
          </form>
        )}

        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Administrator</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                {canManageRoles && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {(adminUsers || []).map((m) => (
                <tr key={m.email}>
                  <td>
                    <strong>{m.full_name || '—'}</strong>
                  </td>
                  <td>{m.email}</td>
                  <td>
                    {canManageRoles ? (
                      <select
                        className="adm-select adm-select--sm"
                        value={m.role === 'owner' ? 'super_admin' : m.role}
                        onChange={(e) => handleChangeRole(m, e.target.value)}
                      >
                        {ADMIN_ROLES.map((r) => (
                          <option key={r.code} value={r.code}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="adm-pill-subtle">
                        {getRoleLabel(m.role === 'owner' ? 'super_admin' : m.role)}
                      </span>
                    )}
                  </td>
                  <td>
                    <span
                      className={`adm-badge adm-badge--${
                        m.is_active !== false ? 'completed' : 'cancelled'
                      }`}
                    >
                      {m.is_active !== false ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  {canManageRoles && (
                    <td>
                      <button
                        type="button"
                        className="adm-icon-btn adm-icon-btn--danger"
                        disabled={
                          m.email.toLowerCase() === (currentUserEmail || '').toLowerCase()
                        }
                        onClick={() => handleRemoveAdmin(m)}
                        title="Revoke admin access"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
