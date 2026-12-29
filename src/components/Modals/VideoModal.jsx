import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Play,
  X,
} from 'lucide-react';
import { sanitizeSafeUrl, sanitizeYouTubeId } from '../../admin/security';
import './Modals.css';

export default function VideoModal({
  video,
  onClose,
  onOpenEnquiry,
  onPrev,
  onNext,
  counterText,
}) {
  useEffect(() => {
    if (!video) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
      if (e.key === 'ArrowLeft' && onPrev) onPrev();
      if (e.key === 'ArrowRight' && onNext) onNext();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [video, onClose, onPrev, onNext]);

  const safeVideoSrc = sanitizeSafeUrl(video?.videoSrc, { allowRelative: true });
  const safeYouTubeId = sanitizeYouTubeId(video?.youtubeId);
  const safeYouTubeUrl = sanitizeSafeUrl(video?.youtubeUrl, { allowRelative: false });
  const isLocalVideo = Boolean(safeVideoSrc);
  const isYouTubeEmbed = Boolean(safeYouTubeId);
  const isPortrait = video?.orientation === 'portrait';

  return (
    <AnimatePresence>
      {video && (
        <motion.div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="video-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose?.();
          }}
        >
          <motion.div
            className={`modal-card ${
              isLocalVideo && isPortrait ? 'modal-card--reel' : 'modal-card--wide'
            }`}
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="modal-card__obsidian-bar">
              <div>
                <span className="modal-card__eyebrow">
                  {video.eyebrow || 'AK — THE GAMECHANGER VIDEO'}
                  {counterText ? ` · ${counterText}` : ''}
                </span>
                <h2 id="video-modal-title" className="modal-card__obsidian-title">
                  {video.title}
                </h2>
              </div>
              <button
                type="button"
                className="modal-card__close modal-card__close--light"
                onClick={onClose}
                aria-label="Close video player"
              >
                <X size={20} strokeWidth={2} />
              </button>
            </div>

            <div className="modal-card__body modal-card__body--video">
              {isLocalVideo ? (
                <div
                  className={`video-modal__native-wrap ${
                    isPortrait
                      ? 'video-modal__native-wrap--portrait'
                      : 'video-modal__native-wrap--landscape'
                  }`}
                >
                  <video
                    key={safeVideoSrc}
                    src={safeVideoSrc}
                    className="video-modal__native-player"
                    controls
                    autoPlay
                    playsInline
                  />
                </div>
              ) : isYouTubeEmbed ? (
                <div className="video-modal__native-wrap video-modal__native-wrap--landscape">
                  <iframe
                    key={safeYouTubeId}
                    src={`https://www.youtube-nocookie.com/embed/${safeYouTubeId}?autoplay=1&rel=0`}
                    title={video.title}
                    className="video-modal__iframe"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                </div>
              ) : (
                <a
                  href={safeYouTubeUrl || '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="video-modal__stage"
                >
                  <img
                    src={video.thumbnail}
                    alt={video.title}
                    className="video-modal__thumb"
                  />
                  <div className="video-modal__scrim" aria-hidden="true" />
                  <div className="video-modal__play-center">
                    <span className="video-modal__play-btn" aria-hidden="true">
                      <Play size={26} fill="currentColor" strokeWidth={0} />
                    </span>
                    <span className="video-modal__watch-label">
                      <span>Watch Full Video on YouTube</span>
                      <ExternalLink size={14} strokeWidth={2} />
                    </span>
                  </div>
                </a>
              )}

              {video.subtitle && <p className="video-modal__summary">{video.subtitle}</p>}

              <div className="video-modal__footer">
                {(onPrev || onNext) && (
                  <div className="video-modal__nav">
                    <button
                      type="button"
                      className="video-modal__nav-btn"
                      onClick={onPrev}
                      aria-label="Previous testimonial video"
                    >
                      <ChevronLeft size={16} strokeWidth={2.2} />
                      <span>Prev</span>
                    </button>
                    <button
                      type="button"
                      className="video-modal__nav-btn"
                      onClick={onNext}
                      aria-label="Next testimonial video"
                    >
                      <span>Next</span>
                      <ChevronRight size={16} strokeWidth={2.2} />
                    </button>
                  </div>
                )}

                <div className="video-modal__actions-inline">
                  {!isLocalVideo && safeYouTubeUrl && (
                    <a
                      href={safeYouTubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="modal-obsidian-btn"
                    >
                      <span>Open on YouTube</span>
                      <ExternalLink size={14} strokeWidth={2} />
                    </a>
                  )}

                  <button
                    type="button"
                    className="modal-gold-btn"
                    onClick={() => {
                      onClose?.();
                      onOpenEnquiry?.(video.enquiryContext || 'Book a Call');
                    }}
                  >
                    <span>{video.actionLabel || 'Book a Call'}</span>
                    <ArrowRight size={15} strokeWidth={2.2} />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
