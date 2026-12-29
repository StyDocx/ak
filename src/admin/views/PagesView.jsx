import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  Archive,
  ExternalLink,
  Eye,
  FileText,
  Plus,
  Save,
  Upload,
} from 'lucide-react';
import { canPerform } from '../permissions';
import {
  archiveWebsitePage,
  saveWebsitePage,
  uploadValidatedImage,
} from '../api';

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export default function PagesView({ role, pages, onToast }) {
  const queryClient = useQueryClient();
  const canWrite = canPerform(role, 'pages.write');

  const [draft, setDraft] = useState(null);
  const [showPreview, setShowPreview] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const startCreate = () => {
    setDraft({
      id: null,
      title: '',
      slug: '',
      subtitle: '',
      hero_image: '',
      body_content:
        '## Overview\n\nWrite your page content here. Use blank lines between paragraphs and ## for section headings.',
      seo_title: '',
      seo_description: '',
      published: false,
    });
  };

  const startEdit = (page) => {
    setDraft({ ...page });
  };

  const handleImageUpload = async (file) => {
    if (!file || !canWrite) return;
    setUploading(true);
    try {
      const { publicUrl } = await uploadValidatedImage(file, {
        bucket: 'media',
        folder: 'pages',
        altText: draft?.title || 'Page Hero',
      });
      setDraft((p) => (p ? { ...p, hero_image: publicUrl } : p));
      queryClient.invalidateQueries({ queryKey: ['admin-media'] });
      onToast('Page hero image uploaded.');
    } catch (err) {
      onToast(err?.message || 'Upload failed', true);
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!canWrite || !draft) return;
    if (!draft.title.trim()) {
      onToast('Page title is required.', true);
      return;
    }
    const finalSlug = slugify(draft.slug || draft.title);
    if (!finalSlug) {
      onToast('A valid URL slug is required.', true);
      return;
    }

    setSaving(true);
    try {
      const saved = await saveWebsitePage({ ...draft, slug: finalSlug });
      queryClient.invalidateQueries({ queryKey: ['admin-pages'] });
      queryClient.invalidateQueries({ queryKey: ['public-pages'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
      queryClient.invalidateQueries({ queryKey: ['admin-notifications'] });
      onToast(
        saved.published
          ? `Published page "/p/${saved.slug}"`
          : `Saved draft page "/p/${saved.slug}"`
      );
      setDraft(null);
    } catch (err) {
      onToast(err?.message || 'Failed to save page', true);
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async (page) => {
    if (!canWrite) return;
    try {
      await archiveWebsitePage(page);
      queryClient.invalidateQueries({ queryKey: ['admin-pages'] });
      queryClient.invalidateQueries({ queryKey: ['public-pages'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
      onToast(`Archived page "${page.title}".`);
      if (draft?.id === page.id) setDraft(null);
    } catch (err) {
      onToast(err?.message || 'Failed to archive page', true);
    }
  };

  return (
    <div className="adm-stack">
      <div className="adm-card">
        <div className="adm-toolbar">
          <div>
            <h2 className="adm-card__title">Website Pages CMS</h2>
            <p className="adm-card__sub">
              Create SEO-ready dynamic pages served automatically at <code>/p/:slug</code>.
              Unpublished drafts are never visible to public visitors.
            </p>
          </div>
          {canWrite && (
            <button type="button" className="adm-btn adm-btn--gold" onClick={startCreate}>
              <Plus size={15} />
              <span>Create Page</span>
            </button>
          )}
        </div>

        {/* Editor + Live Preview */}
        {draft && (
          <form className="adm-editor-box" onSubmit={handleSave}>
            <div className="adm-editor-box__head">
              <div>
                <h3>{draft.id ? `Editing: ${draft.title}` : 'New Dynamic Page'}</h3>
                <p>Live URL: /p/{slugify(draft.slug || draft.title) || 'page-slug'}</p>
              </div>
              <div className="adm-row-gap-sm">
                <button
                  type="button"
                  className="adm-btn adm-btn--outline adm-btn--sm"
                  onClick={() => setShowPreview((p) => !p)}
                >
                  <Eye size={14} />
                  <span>{showPreview ? 'Hide Preview' : 'Show Preview'}</span>
                </button>
                <button
                  type="button"
                  className="adm-btn adm-btn--outline adm-btn--sm"
                  onClick={() => setDraft(null)}
                >
                  Close
                </button>
              </div>
            </div>

            <div className={showPreview ? 'adm-grid-2' : 'adm-stack-sm'}>
              {/* Editor Column */}
              <div className="adm-stack-sm">
                <div className="adm-field-grid">
                  <div className="adm-field">
                    <label className="adm-label">Page Title *</label>
                    <input
                      type="text"
                      className="adm-input"
                      value={draft.title}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraft((p) => ({
                          ...p,
                          title: val,
                          slug: p.id ? p.slug : slugify(val),
                        }));
                      }}
                      placeholder="e.g. Franchise Blueprint"
                    />
                  </div>
                  <div className="adm-field">
                    <label className="adm-label">URL Slug *</label>
                    <input
                      type="text"
                      className="adm-input"
                      value={draft.slug}
                      onChange={(e) => setDraft((p) => ({ ...p, slug: slugify(e.target.value) }))}
                      placeholder="franchise-blueprint"
                    />
                  </div>
                </div>

                <div className="adm-field">
                  <label className="adm-label">Subtitle</label>
                  <input
                    type="text"
                    className="adm-input"
                    value={draft.subtitle || ''}
                    onChange={(e) => setDraft((p) => ({ ...p, subtitle: e.target.value }))}
                    placeholder="Concise page introduction"
                  />
                </div>

                <div className="adm-field">
                  <label className="adm-label">Hero Cover Image (optional)</label>
                  <div className="adm-upload-row">
                    <input
                      type="text"
                      className="adm-input"
                      value={draft.hero_image || ''}
                      onChange={(e) => setDraft((p) => ({ ...p, hero_image: e.target.value }))}
                      placeholder="Paste URL or upload image"
                    />
                    <label className="adm-btn adm-btn--dark adm-upload-btn">
                      <Upload size={14} />
                      <span>{uploading ? 'Uploading...' : 'Upload'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={uploading}
                        onChange={(e) => handleImageUpload(e.target.files?.[0])}
                      />
                    </label>
                  </div>
                </div>

                <div className="adm-field">
                  <label className="adm-label">Page Body Content (Supports ## Headings &amp; Paragraphs)</label>
                  <textarea
                    rows="9"
                    className="adm-input adm-textarea-code"
                    value={draft.body_content || ''}
                    onChange={(e) => setDraft((p) => ({ ...p, body_content: e.target.value }))}
                  />
                </div>

                <div className="adm-field-grid">
                  <div className="adm-field">
                    <label className="adm-label">SEO Meta Title</label>
                    <input
                      type="text"
                      className="adm-input"
                      value={draft.seo_title || ''}
                      onChange={(e) => setDraft((p) => ({ ...p, seo_title: e.target.value }))}
                      placeholder="Defaults to page title"
                    />
                  </div>
                  <div className="adm-field">
                    <label className="adm-label">SEO Meta Description</label>
                    <input
                      type="text"
                      className="adm-input"
                      value={draft.seo_description || ''}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, seo_description: e.target.value }))
                      }
                      placeholder="Search engine snippet description"
                    />
                  </div>
                </div>

                <label className="adm-checkbox">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.published)}
                    onChange={(e) => setDraft((p) => ({ ...p, published: e.target.checked }))}
                  />
                  <span>Publish publicly at /p/{slugify(draft.slug || draft.title) || 'slug'}</span>
                </label>
              </div>

              {/* Live Preview Column */}
              {showPreview && (
                <div className="adm-page-preview">
                  <span className="adm-page-preview__tag">LIVE PAGE PREVIEW</span>
                  {draft.hero_image && (
                    <img
                      src={draft.hero_image}
                      alt={draft.title || 'Preview'}
                      className="adm-page-preview__hero"
                    />
                  )}
                  <h2>{draft.title || 'Untitled Page'}</h2>
                  {draft.subtitle && <p className="adm-page-preview__sub">{draft.subtitle}</p>}
                  <div className="adm-page-preview__body">
                    {(draft.body_content || '')
                      .split(/\n{2,}/)
                      .filter(Boolean)
                      .map((block, i) => {
                        const trimmed = block.trim();
                        if (trimmed.startsWith('## ')) {
                          return <h4 key={i}>{trimmed.slice(3)}</h4>;
                        }
                        if (trimmed.startsWith('# ')) {
                          return <h3 key={i}>{trimmed.slice(2)}</h3>;
                        }
                        return <p key={i}>{trimmed}</p>;
                      })}
                  </div>
                </div>
              )}
            </div>

            <div className="adm-editor-box__foot">
              <button
                type="submit"
                className="adm-btn adm-btn--gold"
                disabled={saving || uploading}
              >
                <Save size={15} />
                <span>{saving ? 'Saving...' : draft.published ? 'Save & Publish' : 'Save Draft'}</span>
              </button>
            </div>
          </form>
        )}

        {/* Pages Table */}
        {pages.length === 0 ? (
          <div className="adm-empty-compact">
            No custom CMS pages yet. Create a page (e.g., Terms, Franchise Info, Event FAQ) to
            publish it dynamically.
          </div>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Page</th>
                  <th>Slug</th>
                  <th>SEO Title</th>
                  <th>Status</th>
                  <th>Updated</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pages.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="adm-row-gap-sm">
                        <FileText size={15} className="adm-gold-icon" />
                        <div>
                          <strong>{p.title}</strong>
                          {p.subtitle && <div className="adm-muted-xs">{p.subtitle}</div>}
                        </div>
                      </div>
                    </td>
                    <td>
                      <code className="adm-mono-id">/p/{p.slug}</code>
                    </td>
                    <td>{p.seo_title || p.title}</td>
                    <td>
                      <span
                        className={`adm-badge adm-badge--${
                          p.published ? 'completed' : 'pending'
                        }`}
                      >
                        {p.published ? 'Published' : 'Draft'}
                      </span>
                    </td>
                    <td>
                      {p.updated_at
                        ? new Date(p.updated_at).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })
                        : '—'}
                    </td>
                    <td>
                      <div className="adm-row-gap-sm">
                        {p.published && (
                          <a
                            href={`/p/${p.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="adm-icon-btn"
                            title="Open live page"
                          >
                            <ExternalLink size={14} />
                          </a>
                        )}
                        {canWrite && (
                          <>
                            <button
                              type="button"
                              className="adm-btn adm-btn--outline adm-btn--sm"
                              onClick={() => startEdit(p)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="adm-icon-btn"
                              onClick={() => handleArchive(p)}
                              title="Archive page"
                            >
                              <Archive size={14} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
