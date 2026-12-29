import React, { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  Archive,
  ArrowDown,
  ArrowUp,
  CalendarClock,
  Check,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Monitor,
  Plus,
  RotateCcw,
  Save,
  Smartphone,
  Upload,
} from 'lucide-react';
import { canPerform } from '../permissions';
import {
  saveBanner,
  saveBannerListOrder,
  uploadValidatedImage,
} from '../api';

function toLocalDateTimeInput(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function getScheduleStatus(banner) {
  if (banner.archivedAt) return { label: 'Archived', cls: 'archived' };
  if (!banner.active) return { label: 'Disabled', cls: 'cancelled' };
  const now = Date.now();
  if (banner.publishAt && new Date(banner.publishAt).getTime() > now) {
    return { label: 'Scheduled', cls: 'pending' };
  }
  if (banner.unpublishAt && new Date(banner.unpublishAt).getTime() <= now) {
    return { label: 'Expired', cls: 'cancelled' };
  }
  return { label: 'Live', cls: 'completed' };
}

export default function BannersView({
  role,
  banners,
  showArchived,
  onToggleArchived,
  onToast,
}) {
  const queryClient = useQueryClient();
  const canWrite = canPerform(role, 'banners.write');

  const [previewMode, setPreviewMode] = useState('desktop');
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState(null);
  const [uploadingField, setUploadingField] = useState('');
  const [saving, setSaving] = useState(false);

  const visibleBanners = useMemo(() => {
    return [...banners].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  }, [banners]);

  const startEdit = (banner) => {
    setEditingId(banner.id);
    setDraft({
      ...banner,
      publishAt: toLocalDateTimeInput(banner.publishAt),
      unpublishAt: toLocalDateTimeInput(banner.unpublishAt),
    });
  };

  const startCreate = () => {
    const newId = `banner-${Date.now().toString(36)}`;
    setEditingId(newId);
    setDraft({
      id: newId,
      title: '',
      subtitle: '',
      ctaHint: 'Book Your Seat',
      imageSrc: '/images/banner-empower-club.jpg',
      mobileImageSrc: '',
      imageAlt: '',
      actionType: 'enquiry',
      enquiryContext: 'Hero Banner — Enquiry',
      externalUrl: '',
      active: true,
      sortOrder: visibleBanners.length,
      publishAt: '',
      unpublishAt: '',
      archivedAt: null,
    });
  };

  const handleUploadImage = async (file, field) => {
    if (!file || !canWrite) return;
    setUploadingField(field);
    try {
      const { publicUrl } = await uploadValidatedImage(file, {
        bucket: 'banners',
        folder: field === 'mobileImageSrc' ? 'mobile' : 'desktop',
        altText: draft?.title || 'Hero Banner',
      });
      setDraft((prev) => (prev ? { ...prev, [field]: publicUrl } : prev));
      queryClient.invalidateQueries({ queryKey: ['admin-media'] });
      onToast(
        field === 'mobileImageSrc'
          ? 'Mobile banner uploaded to Supabase Storage'
          : 'Desktop banner uploaded to Supabase Storage'
      );
    } catch (err) {
      onToast(err?.message || 'Image upload failed', true);
    } finally {
      setUploadingField('');
    }
  };

  const handleSaveDraft = async (e) => {
    e.preventDefault();
    if (!canWrite || !draft) return;
    if (!draft.title.trim()) {
      onToast('Banner title is required.', true);
      return;
    }
    if (!draft.imageSrc.trim()) {
      onToast('Desktop banner image is required.', true);
      return;
    }
    if (
      (draft.actionType === 'external-link' || draft.actionType === 'external') &&
      !draft.externalUrl.trim()
    ) {
      onToast('Please enter the destination URL for external CTA links.', true);
      return;
    }

    setSaving(true);
    try {
      await saveBanner(draft, draft.sortOrder ?? visibleBanners.length);
      queryClient.invalidateQueries({ queryKey: ['admin-banners'] });
      queryClient.invalidateQueries({ queryKey: ['public-banners'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
      queryClient.invalidateQueries({ queryKey: ['admin-notifications'] });
      onToast(`Banner "${draft.title}" saved and synced live.`);
      setEditingId(null);
      setDraft(null);
    } catch (err) {
      onToast(err?.message || 'Failed to save banner', true);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (banner) => {
    if (!canWrite) return;
    try {
      await saveBanner({ ...banner, active: !banner.active }, banner.sortOrder);
      queryClient.invalidateQueries({ queryKey: ['admin-banners'] });
      queryClient.invalidateQueries({ queryKey: ['public-banners'] });
      onToast(`Banner "${banner.title}" ${!banner.active ? 'enabled' : 'disabled'}.`);
    } catch (err) {
      onToast(err?.message || 'Failed to toggle banner', true);
    }
  };

  const handleArchiveToggle = async (banner) => {
    if (!canWrite) return;
    const isArchived = Boolean(banner.archivedAt);
    try {
      await saveBanner(
        {
          ...banner,
          archivedAt: isArchived ? null : new Date().toISOString(),
          active: isArchived ? true : false,
        },
        banner.sortOrder
      );
      queryClient.invalidateQueries({ queryKey: ['admin-banners'] });
      queryClient.invalidateQueries({ queryKey: ['public-banners'] });
      onToast(
        isArchived
          ? `Restored banner "${banner.title}".`
          : `Archived banner "${banner.title}".`
      );
    } catch (err) {
      onToast(err?.message || 'Failed to update banner archive status', true);
    }
  };

  const handleReorder = async (index, direction) => {
    if (!canWrite) return;
    const target = index + direction;
    if (target < 0 || target >= visibleBanners.length) return;
    const next = [...visibleBanners];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    try {
      await saveBannerListOrder(next);
      queryClient.invalidateQueries({ queryKey: ['admin-banners'] });
      queryClient.invalidateQueries({ queryKey: ['public-banners'] });
      onToast('Banner display order updated.');
    } catch (err) {
      onToast(err?.message || 'Failed to reorder banners', true);
    }
  };

  return (
    <div className="adm-stack">
      <div className="adm-card">
        <div className="adm-toolbar">
          <div>
            <h2 className="adm-card__title">Hero Carousel Banners</h2>
            <p className="adm-card__sub">
              Changes reflect immediately on the public homepage hero without redeployment.
            </p>
          </div>

          <div className="adm-toolbar__filters">
            <div className="adm-segmented">
              <button
                type="button"
                className={previewMode === 'desktop' ? 'is-active' : ''}
                onClick={() => setPreviewMode('desktop')}
              >
                <Monitor size={14} /> Desktop
              </button>
              <button
                type="button"
                className={previewMode === 'mobile' ? 'is-active' : ''}
                onClick={() => setPreviewMode('mobile')}
              >
                <Smartphone size={14} /> Mobile
              </button>
            </div>

            <button
              type="button"
              className={`adm-btn ${showArchived ? 'adm-btn--dark' : 'adm-btn--outline'}`}
              onClick={onToggleArchived}
            >
              <Archive size={14} />
              <span>{showArchived ? 'Showing Archived' : 'Show Archived'}</span>
            </button>

            {canWrite && (
              <button type="button" className="adm-btn adm-btn--gold" onClick={startCreate}>
                <Plus size={15} />
                <span>Add Banner</span>
              </button>
            )}
          </div>
        </div>

        {/* Banner Editor Panel */}
        {draft && (
          <form className="adm-editor-box" onSubmit={handleSaveDraft}>
            <div className="adm-editor-box__head">
              <div>
                <h3>{banners.some((b) => b.id === draft.id) ? 'Edit Banner' : 'Create New Banner'}</h3>
                <p>Upload desktop &amp; optional mobile artwork (JPG, PNG, WebP · max 5 MB)</p>
              </div>
              <button
                type="button"
                className="adm-btn adm-btn--outline"
                onClick={() => {
                  setEditingId(null);
                  setDraft(null);
                }}
              >
                Cancel
              </button>
            </div>

            <div className="adm-grid-2">
              <div className="adm-stack-sm">
                <div className="adm-field">
                  <label className="adm-label">Banner Title *</label>
                  <input
                    type="text"
                    className="adm-input"
                    value={draft.title}
                    onChange={(e) => setDraft((p) => ({ ...p, title: e.target.value }))}
                    placeholder="e.g. Empower Club or Chennai Live Event"
                  />
                </div>

                <div className="adm-field">
                  <label className="adm-label">Subtitle / Tagline</label>
                  <input
                    type="text"
                    className="adm-input"
                    value={draft.subtitle}
                    onChange={(e) => setDraft((p) => ({ ...p, subtitle: e.target.value }))}
                    placeholder="e.g. 26 Jan 2027 · Hotel Green Park, Chennai"
                  />
                </div>

                <div className="adm-field-grid">
                  <div className="adm-field">
                    <label className="adm-label">CTA Button Text</label>
                    <input
                      type="text"
                      className="adm-input"
                      value={draft.ctaHint}
                      onChange={(e) => setDraft((p) => ({ ...p, ctaHint: e.target.value }))}
                      placeholder="e.g. View Event Details"
                    />
                  </div>

                  <div className="adm-field">
                    <label className="adm-label">CTA Action Type</label>
                    <select
                      className="adm-input"
                      value={draft.actionType}
                      onChange={(e) => setDraft((p) => ({ ...p, actionType: e.target.value }))}
                    >
                      <option value="enquiry">Open Booking / Enquiry Modal</option>
                      <option value="event-modal">Open Live Event Modal</option>
                      <option value="external-link">Navigate to URL</option>
                    </select>
                  </div>
                </div>

                {draft.actionType === 'external-link' || draft.actionType === 'external' ? (
                  <div className="adm-field">
                    <label className="adm-label">CTA Destination URL *</label>
                    <input
                      type="url"
                      className="adm-input"
                      value={draft.externalUrl}
                      onChange={(e) => setDraft((p) => ({ ...p, externalUrl: e.target.value }))}
                      placeholder="https://... or /p/your-page-slug"
                    />
                  </div>
                ) : (
                  <div className="adm-field">
                    <label className="adm-label">Booking Context Label</label>
                    <input
                      type="text"
                      className="adm-input"
                      value={draft.enquiryContext}
                      onChange={(e) => setDraft((p) => ({ ...p, enquiryContext: e.target.value }))}
                      placeholder="Saved as booking source when clicked"
                    />
                  </div>
                )}

                <div className="adm-field-grid">
                  <div className="adm-field">
                    <label className="adm-label">Schedule Publish At (optional)</label>
                    <input
                      type="datetime-local"
                      className="adm-input"
                      value={draft.publishAt}
                      onChange={(e) => setDraft((p) => ({ ...p, publishAt: e.target.value }))}
                    />
                  </div>

                  <div className="adm-field">
                    <label className="adm-label">Schedule Unpublish At (optional)</label>
                    <input
                      type="datetime-local"
                      className="adm-input"
                      value={draft.unpublishAt}
                      onChange={(e) => setDraft((p) => ({ ...p, unpublishAt: e.target.value }))}
                    />
                  </div>
                </div>

                <label className="adm-checkbox">
                  <input
                    type="checkbox"
                    checked={draft.active}
                    onChange={(e) => setDraft((p) => ({ ...p, active: e.target.checked }))}
                  />
                  <span>Banner Enabled (visible on public homepage when within schedule)</span>
                </label>
              </div>

              <div className="adm-stack-sm">
                {/* Desktop Image */}
                <div className="adm-field">
                  <label className="adm-label">Desktop Banner Image (16:9 recommended) *</label>
                  <div className="adm-upload-row">
                    <input
                      type="text"
                      className="adm-input"
                      value={draft.imageSrc}
                      onChange={(e) => setDraft((p) => ({ ...p, imageSrc: e.target.value }))}
                      placeholder="https://... or /images/banner-empower-club.jpg"
                    />
                    <label className="adm-btn adm-btn--dark adm-upload-btn">
                      <Upload size={14} />
                      <span>{uploadingField === 'imageSrc' ? 'Uploading...' : 'Upload'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={Boolean(uploadingField)}
                        onChange={(e) => handleUploadImage(e.target.files?.[0], 'imageSrc')}
                      />
                    </label>
                  </div>
                </div>

                {/* Mobile Image */}
                <div className="adm-field">
                  <label className="adm-label">Mobile Banner Image (optional override)</label>
                  <div className="adm-upload-row">
                    <input
                      type="text"
                      className="adm-input"
                      value={draft.mobileImageSrc}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, mobileImageSrc: e.target.value }))
                      }
                      placeholder="Defaults to desktop image if left blank"
                    />
                    <label className="adm-btn adm-btn--outline adm-upload-btn">
                      <Upload size={14} />
                      <span>
                        {uploadingField === 'mobileImageSrc' ? 'Uploading...' : 'Upload'}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={Boolean(uploadingField)}
                        onChange={(e) =>
                          handleUploadImage(e.target.files?.[0], 'mobileImageSrc')
                        }
                      />
                    </label>
                  </div>
                </div>

                {/* Live Visual Preview */}
                <div className="adm-banner-preview-wrap">
                  <span className="adm-label">
                    Live Preview ({previewMode === 'mobile' ? 'Mobile' : 'Desktop'})
                  </span>
                  <div
                    className={`adm-banner-preview ${
                      previewMode === 'mobile' ? 'adm-banner-preview--mobile' : ''
                    }`}
                  >
                    <img
                      src={
                        previewMode === 'mobile' && draft.mobileImageSrc
                          ? draft.mobileImageSrc
                          : draft.imageSrc
                      }
                      alt={draft.title || 'Banner preview'}
                    />
                    <div className="adm-banner-preview__overlay">
                      <span className="adm-banner-preview__cta">{draft.ctaHint || 'CTA'}</span>
                      <strong>{draft.title || 'Banner Title'}</strong>
                      {draft.subtitle && <small>{draft.subtitle}</small>}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="adm-editor-box__foot">
              <button
                type="submit"
                className="adm-btn adm-btn--gold"
                disabled={saving || Boolean(uploadingField)}
              >
                <Save size={15} />
                <span>{saving ? 'Saving to Supabase...' : 'Save Banner'}</span>
              </button>
            </div>
          </form>
        )}

        {/* Banner Cards List */}
        {visibleBanners.length === 0 ? (
          <div className="adm-empty-compact">
            No banners found. Click <strong>Add Banner</strong> to publish your first hero slide.
          </div>
        ) : (
          <div className="adm-banner-grid">
            {visibleBanners.map((b, idx) => {
              const status = getScheduleStatus(b);
              const previewImg =
                previewMode === 'mobile' && b.mobileImageSrc ? b.mobileImageSrc : b.imageSrc;
              return (
                <article
                  key={b.id}
                  className={`adm-banner-card ${editingId === b.id ? 'is-editing' : ''}`}
                >
                  <div
                    className={`adm-banner-card__media ${
                      previewMode === 'mobile' ? 'is-mobile' : ''
                    }`}
                  >
                    {previewImg ? (
                      <img src={previewImg} alt={b.imageAlt || b.title} />
                    ) : (
                      <div className="adm-banner-card__placeholder">
                        <ImageIcon size={24} />
                      </div>
                    )}
                    <span className="adm-banner-card__order">#{idx + 1}</span>
                    <span className={`adm-badge adm-badge--${status.cls} adm-banner-card__status`}>
                      {status.label}
                    </span>
                  </div>

                  <div className="adm-banner-card__body">
                    <div className="adm-banner-card__head">
                      <div>
                        <h4>{b.title}</h4>
                        <p>{b.subtitle || b.ctaHint}</p>
                      </div>
                      {b.mobileImageSrc && (
                        <span className="adm-pill-subtle" title="Custom mobile banner configured">
                          <Smartphone size={12} /> Mobile set
                        </span>
                      )}
                    </div>

                    {(b.publishAt || b.unpublishAt) && (
                      <div className="adm-schedule-meta">
                        <CalendarClock size={12} />
                        <span>
                          {b.publishAt ? `From ${new Date(b.publishAt).toLocaleString('en-IN')}` : 'Immediate'}
                          {b.unpublishAt
                            ? ` → Until ${new Date(b.unpublishAt).toLocaleString('en-IN')}`
                            : ''}
                        </span>
                      </div>
                    )}

                    <div className="adm-banner-card__actions">
                      {canWrite ? (
                        <>
                          <button
                            type="button"
                            className="adm-btn adm-btn--dark adm-btn--sm"
                            onClick={() => startEdit(b)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="adm-btn adm-btn--outline adm-btn--sm"
                            onClick={() => handleToggleActive(b)}
                            title={b.active ? 'Disable banner' : 'Enable banner'}
                          >
                            {b.active ? <EyeOff size={13} /> : <Eye size={13} />}
                            <span>{b.active ? 'Disable' : 'Enable'}</span>
                          </button>
                          <button
                            type="button"
                            className="adm-icon-btn"
                            disabled={idx === 0}
                            onClick={() => handleReorder(idx, -1)}
                            title="Move earlier"
                          >
                            <ArrowUp size={14} />
                          </button>
                          <button
                            type="button"
                            className="adm-icon-btn"
                            disabled={idx === visibleBanners.length - 1}
                            onClick={() => handleReorder(idx, 1)}
                            title="Move later"
                          >
                            <ArrowDown size={14} />
                          </button>
                          <button
                            type="button"
                            className="adm-icon-btn"
                            onClick={() => handleArchiveToggle(b)}
                            title={b.archivedAt ? 'Restore banner' : 'Archive banner'}
                          >
                            {b.archivedAt ? <RotateCcw size={14} /> : <Archive size={14} />}
                          </button>
                        </>
                      ) : (
                        <span className="adm-muted-xs">
                          <Check size={12} /> Read-only access
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
