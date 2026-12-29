import React, { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff, Globe, Save } from 'lucide-react';
import { canPerform } from '../permissions';
import { saveWebsiteSection } from '../api';

export default function WebsiteCmsView({ role, sections, onToast }) {
  const queryClient = useQueryClient();
  const canWrite = canPerform(role, 'cms.write');

  const [drafts, setDrafts] = useState([]);
  const [savingKey, setSavingKey] = useState('');

  useEffect(() => {
    setDrafts(
      (sections || []).map((s) => ({
        ...s,
        content: JSON.parse(JSON.stringify(s.content || {})),
      }))
    );
  }, [sections]);

  const updateField = (sectionKey, field, value) => {
    setDrafts((prev) =>
      prev.map((s) =>
        s.sectionKey === sectionKey
          ? { ...s, content: { ...s.content, [field]: value } }
          : s
      )
    );
  };

  const updateMetric = (sectionKey, idx, field, value) => {
    setDrafts((prev) =>
      prev.map((s) => {
        if (s.sectionKey !== sectionKey) return s;
        const metrics = [...(s.content.metrics || [])];
        metrics[idx] = { ...metrics[idx], [field]: value };
        return { ...s, content: { ...s.content, metrics } };
      })
    );
  };

  const togglePublished = (sectionKey) => {
    setDrafts((prev) =>
      prev.map((s) =>
        s.sectionKey === sectionKey ? { ...s, published: !s.published } : s
      )
    );
  };

  const handleSave = async (section) => {
    if (!canWrite) return;
    setSavingKey(section.sectionKey);
    try {
      await saveWebsiteSection(section);
      queryClient.invalidateQueries({ queryKey: ['admin-sections'] });
      queryClient.invalidateQueries({ queryKey: ['public-sections'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
      queryClient.invalidateQueries({ queryKey: ['admin-notifications'] });
      onToast(`Saved "${section.title}" to live website.`);
    } catch (err) {
      onToast(err?.message || 'Failed to save section', true);
    } finally {
      setSavingKey('');
    }
  };

  return (
    <div className="adm-stack">
      <div className="adm-card">
        <div className="adm-card__head">
          <div>
            <h2 className="adm-card__title">Homepage Content Management</h2>
            <p className="adm-card__sub">
              Update headings, subheadings, trust numbers, and call-to-action buttons live on the
              public website without editing code.
            </p>
          </div>
          <a href="/" target="_blank" rel="noopener noreferrer" className="adm-btn adm-btn--outline">
            <Globe size={14} />
            <span>View Live Homepage</span>
          </a>
        </div>
      </div>

      {drafts.map((section) => (
        <div key={section.sectionKey} className="adm-card">
          <div className="adm-card__head">
            <div>
              <div className="adm-row-gap-sm">
                <h3 className="adm-card__title">{section.title}</h3>
                <span
                  className={`adm-badge adm-badge--${
                    section.published ? 'completed' : 'cancelled'
                  }`}
                >
                  {section.published ? 'Published' : 'Hidden'}
                </span>
              </div>
              <p className="adm-card__sub">Section Key: {section.sectionKey}</p>
            </div>

            {canWrite && (
              <div className="adm-row-gap-sm">
                <button
                  type="button"
                  className="adm-btn adm-btn--outline adm-btn--sm"
                  onClick={() => togglePublished(section.sectionKey)}
                >
                  {section.published ? <EyeOff size={14} /> : <Eye size={14} />}
                  <span>{section.published ? 'Unpublish' : 'Publish'}</span>
                </button>
                <button
                  type="button"
                  className="adm-btn adm-btn--gold adm-btn--sm"
                  disabled={savingKey === section.sectionKey}
                  onClick={() => handleSave(section)}
                >
                  <Save size={14} />
                  <span>
                    {savingKey === section.sectionKey ? 'Saving...' : 'Publish Changes'}
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* Section-Specific Structured Form Fields */}
          {section.sectionKey === 'hero' && (
            <div className="adm-field-grid">
              <div className="adm-field">
                <label className="adm-label">Headline Line 1</label>
                <input
                  type="text"
                  disabled={!canWrite}
                  className="adm-input"
                  value={section.content.headlineLine1 || ''}
                  onChange={(e) => updateField('hero', 'headlineLine1', e.target.value)}
                />
              </div>
              <div className="adm-field">
                <label className="adm-label">Headline Line 2</label>
                <input
                  type="text"
                  disabled={!canWrite}
                  className="adm-input"
                  value={section.content.headlineLine2 || ''}
                  onChange={(e) => updateField('hero', 'headlineLine2', e.target.value)}
                />
              </div>
              <div className="adm-field">
                <label className="adm-label">Subheading / Tagline</label>
                <input
                  type="text"
                  disabled={!canWrite}
                  className="adm-input"
                  value={section.content.tagline || ''}
                  onChange={(e) => updateField('hero', 'tagline', e.target.value)}
                />
              </div>
              <div className="adm-field">
                <label className="adm-label">Primary CTA Button Text</label>
                <input
                  type="text"
                  disabled={!canWrite}
                  className="adm-input"
                  value={section.content.primaryCta || ''}
                  onChange={(e) => updateField('hero', 'primaryCta', e.target.value)}
                />
              </div>
            </div>
          )}

          {section.sectionKey === 'trust_metrics' && (
            <div className="adm-stack-sm">
              <div className="adm-field" style={{ maxWidth: 360 }}>
                <label className="adm-label">Founder Button Label</label>
                <input
                  type="text"
                  disabled={!canWrite}
                  className="adm-input"
                  value={section.content.buttonLabel || ''}
                  onChange={(e) => updateField('trust_metrics', 'buttonLabel', e.target.value)}
                />
              </div>
              <div className="adm-grid-2">
                {(section.content.metrics || []).map((m, idx) => (
                  <div key={idx} className="adm-subcard">
                    <div className="adm-field-grid">
                      <div className="adm-field">
                        <label className="adm-label">Metric #{idx + 1} Value</label>
                        <input
                          type="text"
                          disabled={!canWrite}
                          className="adm-input"
                          value={m.value || ''}
                          onChange={(e) =>
                            updateMetric('trust_metrics', idx, 'value', e.target.value)
                          }
                        />
                      </div>
                      <div className="adm-field">
                        <label className="adm-label">Label</label>
                        <input
                          type="text"
                          disabled={!canWrite}
                          className="adm-input"
                          value={m.label || ''}
                          onChange={(e) =>
                            updateMetric('trust_metrics', idx, 'label', e.target.value)
                          }
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {section.sectionKey === 'free_sessions' && (
            <div className="adm-field-grid">
              <div className="adm-field">
                <label className="adm-label">Section Heading</label>
                <input
                  type="text"
                  disabled={!canWrite}
                  className="adm-input"
                  value={section.content.heading || ''}
                  onChange={(e) => updateField('free_sessions', 'heading', e.target.value)}
                />
              </div>
              <div className="adm-field">
                <label className="adm-label">Registration Button Text</label>
                <input
                  type="text"
                  disabled={!canWrite}
                  className="adm-input"
                  value={section.content.ctaLabel || ''}
                  onChange={(e) => updateField('free_sessions', 'ctaLabel', e.target.value)}
                />
              </div>
            </div>
          )}

          {section.sectionKey === 'consultation_banner' && (
            <div className="adm-field-grid">
              <div className="adm-field">
                <label className="adm-label">Promotional Headline</label>
                <input
                  type="text"
                  disabled={!canWrite}
                  className="adm-input"
                  value={section.content.headline || ''}
                  onChange={(e) =>
                    updateField('consultation_banner', 'headline', e.target.value)
                  }
                />
              </div>
              <div className="adm-field">
                <label className="adm-label">CTA Button Label</label>
                <input
                  type="text"
                  disabled={!canWrite}
                  className="adm-input"
                  value={section.content.ctaLabel || ''}
                  onChange={(e) =>
                    updateField('consultation_banner', 'ctaLabel', e.target.value)
                  }
                />
              </div>
            </div>
          )}

          {section.sectionKey === 'final_cta' && (
            <div className="adm-grid-3">
              <div className="adm-field">
                <label className="adm-label">Headline Prefix</label>
                <input
                  type="text"
                  disabled={!canWrite}
                  className="adm-input"
                  value={section.content.headlinePrefix || ''}
                  onChange={(e) => updateField('final_cta', 'headlinePrefix', e.target.value)}
                />
              </div>
              <div className="adm-field">
                <label className="adm-label">Gold Highlight Text</label>
                <input
                  type="text"
                  disabled={!canWrite}
                  className="adm-input"
                  value={section.content.headlineAccent || ''}
                  onChange={(e) => updateField('final_cta', 'headlineAccent', e.target.value)}
                />
              </div>
              <div className="adm-field">
                <label className="adm-label">CTA Button Label</label>
                <input
                  type="text"
                  disabled={!canWrite}
                  className="adm-input"
                  value={section.content.ctaLabel || ''}
                  onChange={(e) => updateField('final_cta', 'ctaLabel', e.target.value)}
                />
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
