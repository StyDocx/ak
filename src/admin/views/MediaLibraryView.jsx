import React, { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  Check,
  Copy,
  FolderOpen,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { canPerform } from '../permissions';
import { deleteMediaAsset, uploadValidatedImage } from '../api';

const FOLDERS = ['all', 'banners', 'desktop', 'mobile', 'homepage', 'pages', 'events', 'general'];

function formatBytes(bytes) {
  const n = Number(bytes || 0);
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export default function MediaLibraryView({ role, assets, onToast }) {
  const queryClient = useQueryClient();
  const canWrite = canPerform(role, 'media.write');

  const [search, setSearch] = useState('');
  const [folderFilter, setFolderFilter] = useState('all');
  const [uploadFolder, setUploadFolder] = useState('general');
  const [uploading, setUploading] = useState(false);
  const [copiedId, setCopiedId] = useState('');
  const [previewAsset, setPreviewAsset] = useState(null);
  const [deletingId, setDeletingId] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (assets || []).filter((a) => {
      if (folderFilter !== 'all' && a.folder !== folderFilter) return false;
      if (!q) return true;
      return [a.file_name, a.alt_text, a.folder, a.public_url]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [assets, search, folderFilter]);

  const handleUploadFiles = async (fileList) => {
    if (!canWrite || !fileList?.length) return;
    setUploading(true);
    let uploadedCount = 0;
    try {
      for (const file of Array.from(fileList)) {
        const bucket = uploadFolder === 'banners' ? 'banners' : 'media';
        await uploadValidatedImage(file, {
          bucket,
          folder: uploadFolder,
          altText: file.name,
        });
        uploadedCount += 1;
      }
      queryClient.invalidateQueries({ queryKey: ['admin-media'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
      onToast(
        uploadedCount === 1
          ? 'Image uploaded to Supabase Storage.'
          : `${uploadedCount} images uploaded to Supabase Storage.`
      );
    } catch (err) {
      onToast(err?.message || 'Image upload rejected', true);
    } finally {
      setUploading(false);
    }
  };

  const handleCopy = async (asset) => {
    try {
      await navigator.clipboard.writeText(asset.public_url);
      setCopiedId(asset.id);
      onToast('Public image URL copied to clipboard.');
      window.setTimeout(() => setCopiedId(''), 1800);
    } catch {
      onToast('Could not copy URL automatically.', true);
    }
  };

  const handleDelete = async (asset) => {
    if (!canWrite) return;
    if (!window.confirm(`Permanently delete "${asset.file_name}" from Supabase Storage?`)) {
      return;
    }
    setDeletingId(asset.id);
    try {
      await deleteMediaAsset(asset);
      queryClient.invalidateQueries({ queryKey: ['admin-media'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
      onToast(`Deleted "${asset.file_name}".`);
      if (previewAsset?.id === asset.id) setPreviewAsset(null);
    } catch (err) {
      onToast(err?.message || 'Failed to delete asset', true);
    } finally {
      setDeletingId('');
    }
  };

  return (
    <div className="adm-stack">
      <div className="adm-card">
        <div className="adm-toolbar">
          <div className="adm-search">
            <Search size={15} />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search uploaded images by filename or folder..."
            />
          </div>

          <div className="adm-toolbar__filters">
            <select
              value={folderFilter}
              onChange={(e) => setFolderFilter(e.target.value)}
              className="adm-select"
              aria-label="Filter by folder"
            >
              {FOLDERS.map((f) => (
                <option key={f} value={f}>
                  {f === 'all' ? 'All Folders' : `Folder: ${f}`}
                </option>
              ))}
            </select>

            {canWrite && (
              <>
                <select
                  value={uploadFolder}
                  onChange={(e) => setUploadFolder(e.target.value)}
                  className="adm-select"
                  aria-label="Target upload folder"
                >
                  <option value="banners">Upload to: banners</option>
                  <option value="homepage">Upload to: homepage</option>
                  <option value="pages">Upload to: pages</option>
                  <option value="events">Upload to: events</option>
                  <option value="general">Upload to: general</option>
                </select>

                <label className="adm-btn adm-btn--gold adm-upload-btn">
                  <Upload size={15} />
                  <span>{uploading ? 'Uploading...' : 'Upload Image'}</span>
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploading}
                    onChange={(e) => {
                      handleUploadFiles(e.target.files);
                      e.target.value = '';
                    }}
                  />
                </label>
              </>
            )}
          </div>
        </div>

        <p className="adm-muted-xs" style={{ marginBottom: 16 }}>
          Security policy: Only validated JPG, PNG, and WebP images up to 5 MB are accepted.
          Executable files and unverified SVGs are blocked at both client and Supabase Storage
          bucket layers.
        </p>

        {filtered.length === 0 ? (
          <div className="adm-empty-compact">
            <FolderOpen size={20} style={{ marginBottom: 6, opacity: 0.6 }} />
            <div>No media assets found in this folder yet.</div>
          </div>
        ) : (
          <div className="adm-media-grid">
            {filtered.map((asset) => (
              <article key={asset.id} className="adm-media-card">
                <button
                  type="button"
                  className="adm-media-card__thumb"
                  onClick={() => setPreviewAsset(asset)}
                >
                  <img src={asset.public_url} alt={asset.alt_text || asset.file_name} loading="lazy" />
                  <span className="adm-media-card__folder">{asset.folder}</span>
                </button>
                <div className="adm-media-card__meta">
                  <strong title={asset.file_name}>{asset.file_name}</strong>
                  <span>
                    {formatBytes(asset.file_size)}
                    {asset.width && asset.height ? ` · ${asset.width}×${asset.height}px` : ''}
                  </span>
                </div>
                <div className="adm-media-card__actions">
                  <button
                    type="button"
                    className="adm-btn adm-btn--outline adm-btn--sm"
                    onClick={() => handleCopy(asset)}
                  >
                    {copiedId === asset.id ? <Check size={13} /> : <Copy size={13} />}
                    <span>{copiedId === asset.id ? 'Copied' : 'Copy URL'}</span>
                  </button>
                  {canWrite && (
                    <button
                      type="button"
                      className="adm-icon-btn adm-icon-btn--danger"
                      disabled={deletingId === asset.id}
                      onClick={() => handleDelete(asset)}
                      title="Delete asset"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Preview Lightbox Modal */}
      {previewAsset && (
        <div
          className="adm-modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewAsset(null);
          }}
        >
          <div className="adm-modal adm-modal--lg" role="dialog" aria-label="Image preview">
            <div className="adm-modal__head">
              <div>
                <h3>{previewAsset.file_name}</h3>
                <span className="adm-muted-xs">
                  {previewAsset.mime_type} · {formatBytes(previewAsset.file_size)}
                  {previewAsset.width && previewAsset.height
                    ? ` · ${previewAsset.width}×${previewAsset.height}px`
                    : ''}
                </span>
              </div>
              <button
                type="button"
                className="adm-drawer__close"
                onClick={() => setPreviewAsset(null)}
              >
                <X size={20} />
              </button>
            </div>
            <div className="adm-modal__body">
              <div className="adm-lightbox-img">
                <img src={previewAsset.public_url} alt={previewAsset.alt_text || ''} />
              </div>
              <div className="adm-field" style={{ marginTop: 14 }}>
                <label className="adm-label">Public CDN URL</label>
                <div className="adm-upload-row">
                  <input
                    type="text"
                    readOnly
                    value={previewAsset.public_url}
                    className="adm-input"
                  />
                  <button
                    type="button"
                    className="adm-btn adm-btn--gold"
                    onClick={() => handleCopy(previewAsset)}
                  >
                    <Copy size={14} />
                    <span>Copy</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
